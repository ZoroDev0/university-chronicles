"""FastAPI application entrypoint, REST routes, background simulation loop, and WebSocket hub."""
import asyncio
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal, get_db, init_db
from app.models import (
    AisleSegment,
    FaultIncident,
    HumanPicker,
    ReservationAudit,
    Robot,
    RobotEvent,
    SafetyEvent,
    SafetyInterlockState,
    SimulationState,
    Task,
    utcnow,
)
from app.schemas import (
    AisleSegmentResponse,
    ClearCrossingRequest,
    FaultIncidentResponse,
    HumanCrossingRequest,
    PickerCreateRequest,
    PickerResponse,
    PickerUpdateRequest,
    ReservationAuditResponse,
    RobotActiveToggleRequest,
    RobotCreateRequest,
    RobotEventResponse,
    RobotFaultRequest,
    RobotRecoverRequest,
    RobotResponse,
    RobotTransitionRequest,
    SafetyEventResponse,
    SafetyResetRequest,
    SafetyVetoRequest,
    SegmentReconcileRequest,
    SegmentReleaseRequest,
    SegmentReserveRequest,
    SimulationConfigRequest,
    SimulationResetRequest,
    SimulationStatusResponse,
    SimulationStepRequest,
    TaskAssignRequest,
    TaskCancelRequest,
    TaskCreateRequest,
    TaskResponse,
)
from app.seed import seed_database
from app.services.aisle_lock import (
    clear_reconciled_segment,
    release_segment,
    reserve_segments_atomic,
)
from app.services.analytics_service import compute_overview_and_analytics
from app.services.fault_service import FaultRecoveryError, inject_fault, recover_robot
from app.services.safety_service import (
    SafetyOperationError,
    clear_crossing_zone,
    get_safety_parameters,
    reset_safety_interlock,
    set_safety_officer_veto,
    trigger_human_crossing,
)
from app.services.simulation_engine import (
    configure_active_robot_count,
    run_demo_scenario,
    step_simulation,
)
from app.services.state_machine import (
    InvalidTransitionError,
    get_transition_matrix,
    validate_and_apply_transition,
)
from app.services.task_service import (
    TaskLifecycleError,
    assign_task,
    cancel_task,
    complete_task,
    create_task,
    reassign_task,
    start_task,
)
from app.warehouse_layout import NODES, WALKWAY_ZONES, get_static_map_metadata
from app.ws_manager import ws_manager


def _build_live_snapshot(db: Session) -> dict[str, Any]:
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    active_robots = (
        db.query(Robot)
        .filter(Robot.is_active_in_sim.is_(True))
        .order_by(Robot.id.asc())
        .all()
    )
    segments = db.query(AisleSegment).order_by(AisleSegment.id.asc()).all()
    crossing_pickers = (
        db.query(HumanPicker)
        .filter((HumanPicker.in_crossing_zone.is_(True)) | (HumanPicker.id.in_(["HP-001", "HP-002", "HP-003", "HP-004"])))
        .order_by(HumanPicker.id.asc())
        .all()
    )
    return {
        "timestamp": utcnow().isoformat(),
        "simulation": SimulationStatusResponse.model_validate(sim).model_dump(mode="json") if sim else None,
        "active_robots": [RobotResponse.model_validate(r).model_dump(mode="json") for r in active_robots],
        "segments": [AisleSegmentResponse.model_validate(s).model_dump(mode="json") for s in segments],
        "visible_pickers": [PickerResponse.model_validate(p).model_dump(mode="json") for p in crossing_pickers],
        "overview": compute_overview_and_analytics(db),
    }


async def _broadcast_snapshot(db: Session, event_type: str = "fleet_snapshot") -> None:
    try:
        snapshot = _build_live_snapshot(db)
        await ws_manager.broadcast(event_type, snapshot)
    except Exception:
        # Never fail a REST operation because of a dropped WebSocket client
        pass


async def _simulation_loop() -> None:
    """Background ticker that advances the simulation only when is_running=True and is_paused=False."""
    while True:
        sleep_sec = settings.sim_tick_interval_ms / 1000.0
        try:
            with SessionLocal() as db:
                sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
                if sim:
                    sleep_sec = max(0.2, sim.tick_interval_ms / 1000.0)
                    if sim.is_running and not sim.is_paused:
                        step_simulation(db, dt_seconds=round(sleep_sec, 2))
                        db.commit()
                        await _broadcast_snapshot(db, "simulation_tick")
        except asyncio.CancelledError:
            raise
        except Exception:
            pass
        await asyncio.sleep(sleep_sec)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with SessionLocal() as db:
        seed_database(db, force_reset=False)
    task = asyncio.create_task(_simulation_loop())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="BinBot Warehouse Management API",
    description="Warehouse Management System for a Robotic Fulfilment Centre (B.Tech CSE Case Study 22)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Health & Dashboard Overview / Analytics
# ---------------------------------------------------------------------------

@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    robot_count = db.query(Robot).count()
    picker_count = db.query(HumanPicker).count()
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    return {
        "status": "ok",
        "service": "binbot-backend",
        "database": "connected",
        "robots_seeded": robot_count,
        "pickers_seeded": picker_count,
        "simulation_running": bool(sim and sim.is_running and not sim.is_paused),
        "ws_clients": ws_manager.connection_count,
        "timestamp": utcnow().isoformat(),
    }


@app.get("/api/dashboard/overview")
def get_dashboard_overview(db: Session = Depends(get_db)):
    return compute_overview_and_analytics(db)


@app.get("/api/analytics")
def get_analytics(db: Session = Depends(get_db)):
    return compute_overview_and_analytics(db)


# ---------------------------------------------------------------------------
# Robot Fleet Management
# ---------------------------------------------------------------------------

@app.get("/api/robots/state-matrix")
def get_robot_state_matrix():
    return {
        "states": ["Idle", "Assigned", "Moving", "Lifting", "Transporting", "Delivering", "Fault", "Recovery"],
        "matrix": get_transition_matrix(),
    }


@app.get("/api/robots", response_model=list[RobotResponse])
def list_robots(
    active_only: bool = Query(default=False),
    status_filter: str | None = Query(default=None, alias="status"),
    is_online: bool | None = Query(default=None),
    safety_interlock: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(Robot)
    if active_only:
        q = q.filter(Robot.is_active_in_sim.is_(True))
    if status_filter:
        q = q.filter(Robot.status == status_filter)
    if is_online is not None:
        q = q.filter(Robot.is_online.is_(is_online))
    if safety_interlock:
        q = q.filter(Robot.safety_interlock == safety_interlock)
    return q.order_by(Robot.id.asc()).all()


@app.get("/api/robots/{robot_id}", response_model=RobotResponse)
def get_robot(robot_id: str, db: Session = Depends(get_db)):
    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Robot '{robot_id}' not found.")
    return robot


@app.post("/api/robots", response_model=RobotResponse, status_code=status.HTTP_201_CREATED)
async def create_robot(payload: RobotCreateRequest, db: Session = Depends(get_db)):
    if db.query(Robot).filter(Robot.id == payload.id).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Robot '{payload.id}' already exists.")
    if payload.current_node not in NODES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown node '{payload.current_node}'.")
    node = NODES[payload.current_node]
    now = utcnow()
    robot = Robot(
        id=payload.id,
        name=payload.name,
        status="Idle",
        safety_interlock=SafetyInterlockState.CLEAR.value,
        x_position=float(node.x),
        y_position=float(node.y),
        current_node=node.id,
        battery=payload.battery,
        is_online=True,
        is_active_in_sim=payload.is_active_in_sim,
        last_seen=now,
        created_at=now,
    )
    db.add(robot)
    db.commit()
    db.refresh(robot)
    await _broadcast_snapshot(db, "robot_created")
    return robot


@app.patch("/api/robots/{robot_id}/active", response_model=RobotResponse)
async def toggle_robot_active(robot_id: str, payload: RobotActiveToggleRequest, db: Session = Depends(get_db)):
    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Robot '{robot_id}' not found.")
    if not payload.is_active_in_sim and robot.current_task_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot deactivate robot '{robot_id}' while assigned to task '{robot.current_task_id}'.",
        )
    robot.is_active_in_sim = payload.is_active_in_sim
    db.commit()
    db.refresh(robot)
    await _broadcast_snapshot(db, "robot_updated")
    return robot


@app.post("/api/robots/{robot_id}/transition")
async def transition_robot(robot_id: str, payload: RobotTransitionRequest, db: Session = Depends(get_db)):
    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Robot '{robot_id}' not found.")
    try:
        event = validate_and_apply_transition(
            db,
            robot,
            payload.target_state,
            reason=payload.reason,
            recovery_validated=payload.recovery_validated,
        )
        db.commit()
        await _broadcast_snapshot(db, "robot_state_changed")
        return {
            "accepted": True,
            "robot": RobotResponse.model_validate(robot).model_dump(mode="json"),
            "event": RobotEventResponse.model_validate(event).model_dump(mode="json"),
        }
    except InvalidTransitionError as exc:
        db.commit()  # persist rejected audit event while robot state remains unchanged
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@app.get("/api/robots/{robot_id}/events", response_model=list[RobotEventResponse])
def get_robot_events(robot_id: str, limit: int = Query(default=50, ge=1, le=500), db: Session = Depends(get_db)):
    if not db.query(Robot).filter(Robot.id == robot_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Robot '{robot_id}' not found.")
    return (
        db.query(RobotEvent)
        .filter(RobotEvent.robot_id == robot_id)
        .order_by(RobotEvent.timestamp.desc(), RobotEvent.id.desc())
        .limit(limit)
        .all()
    )


@app.post("/api/robots/{robot_id}/fault")
async def fault_robot(robot_id: str, payload: RobotFaultRequest, db: Session = Depends(get_db)):
    try:
        incident, reconcile_result = inject_fault(db, robot_id, payload.fault_type, payload.description)
        db.commit()
        db.refresh(incident)
        await _broadcast_snapshot(db, "robot_faulted")
        return {
            "incident": FaultIncidentResponse.model_validate(incident).model_dump(mode="json"),
            "reconciliation": reconcile_result,
        }
    except (FaultRecoveryError, InvalidTransitionError) as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@app.post("/api/robots/{robot_id}/recover")
async def recover_faulted_robot(robot_id: str, payload: RobotRecoverRequest, db: Session = Depends(get_db)):
    try:
        result = recover_robot(
            db,
            robot_id=robot_id,
            verify_occupancy=payload.verify_occupancy,
            restore_online=payload.restore_online,
            recharge_battery=payload.recharge_battery,
            recovery_checks_passed=payload.recovery_checks_passed,
            operator_note=payload.operator_note,
        )
        db.commit()
        await _broadcast_snapshot(db, "robot_recovered")
        return result
    except (FaultRecoveryError, InvalidTransitionError) as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


# ---------------------------------------------------------------------------
# Task Manager
# ---------------------------------------------------------------------------

@app.get("/api/tasks", response_model=list[TaskResponse])
def list_tasks(status_filter: str | None = Query(default=None, alias="status"), db: Session = Depends(get_db)):
    q = db.query(Task)
    if status_filter:
        q = q.filter(Task.status == status_filter)
    return q.order_by(Task.created_at.desc(), Task.id.desc()).all()


@app.post("/api/tasks", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_new_task(payload: TaskCreateRequest, db: Session = Depends(get_db)):
    try:
        task = create_task(
            db,
            pickup_location=payload.pickup_location,
            delivery_location=payload.delivery_location,
            priority=payload.priority,
            picker_id=payload.picker_id,
        )
        db.commit()
        db.refresh(task)
        await _broadcast_snapshot(db, "task_created")
        return task
    except TaskLifecycleError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@app.post("/api/tasks/{task_id}/assign")
async def assign_picking_task(task_id: str, payload: TaskAssignRequest | None = None, db: Session = Depends(get_db)):
    try:
        preferred = payload.preferred_robot_id if payload else None
        task, decision = assign_task(db, task_id, preferred_robot_id=preferred)
        db.commit()
        db.refresh(task)
        await _broadcast_snapshot(db, "task_assigned")
        return {
            "task": TaskResponse.model_validate(task).model_dump(mode="json"),
            "allocation_decision": decision,
        }
    except (TaskLifecycleError, InvalidTransitionError) as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@app.post("/api/tasks/{task_id}/start", response_model=TaskResponse)
async def start_picking_task(task_id: str, db: Session = Depends(get_db)):
    try:
        task = start_task(db, task_id)
        db.commit()
        db.refresh(task)
        await _broadcast_snapshot(db, "task_started")
        return task
    except (TaskLifecycleError, InvalidTransitionError) as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@app.post("/api/tasks/{task_id}/complete", response_model=TaskResponse)
async def complete_picking_task(task_id: str, db: Session = Depends(get_db)):
    try:
        task = complete_task(db, task_id)
        db.commit()
        db.refresh(task)
        await _broadcast_snapshot(db, "task_completed")
        return task
    except (TaskLifecycleError, InvalidTransitionError) as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@app.post("/api/tasks/{task_id}/cancel", response_model=TaskResponse)
async def cancel_picking_task(task_id: str, payload: TaskCancelRequest | None = None, db: Session = Depends(get_db)):
    try:
        reason = payload.reason if payload else "Cancelled by operator"
        task = cancel_task(db, task_id, reason=reason)
        db.commit()
        db.refresh(task)
        await _broadcast_snapshot(db, "task_cancelled")
        return task
    except (TaskLifecycleError, InvalidTransitionError) as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@app.post("/api/tasks/{task_id}/reassign")
async def reassign_interrupted_task(
    task_id: str, payload: TaskAssignRequest | None = None, db: Session = Depends(get_db)
):
    try:
        preferred = payload.preferred_robot_id if payload else None
        task, decision = reassign_task(db, task_id, preferred_robot_id=preferred)
        db.commit()
        db.refresh(task)
        await _broadcast_snapshot(db, "task_reassigned")
        return {
            "task": TaskResponse.model_validate(task).model_dump(mode="json"),
            "allocation_decision": decision,
        }
    except (TaskLifecycleError, InvalidTransitionError) as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


# ---------------------------------------------------------------------------
# Warehouse Map & Aisle Segment Locking
# ---------------------------------------------------------------------------

@app.get("/api/warehouse/map")
def get_warehouse_map(db: Session = Depends(get_db)):
    meta = get_static_map_metadata()
    segments = db.query(AisleSegment).order_by(AisleSegment.id.asc()).all()
    active_robots = (
        db.query(Robot)
        .filter(Robot.is_active_in_sim.is_(True))
        .order_by(Robot.id.asc())
        .all()
    )
    visible_pickers = (
        db.query(HumanPicker)
        .filter((HumanPicker.in_crossing_zone.is_(True)) | (HumanPicker.id.in_(["HP-001", "HP-002", "HP-003", "HP-004"])))
        .order_by(HumanPicker.id.asc())
        .all()
    )
    return {
        **meta,
        "segments": [AisleSegmentResponse.model_validate(s).model_dump(mode="json") for s in segments],
        "active_robots": [RobotResponse.model_validate(r).model_dump(mode="json") for r in active_robots],
        "visible_pickers": [PickerResponse.model_validate(p).model_dump(mode="json") for p in visible_pickers],
    }


@app.get("/api/warehouse/segments", response_model=list[AisleSegmentResponse])
def list_warehouse_segments(db: Session = Depends(get_db)):
    return db.query(AisleSegment).order_by(AisleSegment.id.asc()).all()


@app.post("/api/warehouse/segments/{segment_id}/reserve")
async def reserve_warehouse_segment(
    segment_id: str, payload: SegmentReserveRequest, db: Session = Depends(get_db)
):
    seg_ids = [segment_id] + list(payload.additional_segment_ids)
    result = reserve_segments_atomic(db, payload.robot_id, seg_ids)
    db.commit()
    await _broadcast_snapshot(db, "segment_reservation")
    if not result.granted:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "message": result.reason,
                "requested_segments": result.segment_ids,
                "denied_segments": result.denied_segments,
            },
        )
    return {
        "granted": True,
        "robot_id": payload.robot_id,
        "reserved_segments": result.segment_ids,
        "message": result.reason,
    }


@app.post("/api/warehouse/segments/{segment_id}/release")
async def release_warehouse_segment(
    segment_id: str, payload: SegmentReleaseRequest, db: Session = Depends(get_db)
):
    ok, msg = release_segment(db, payload.robot_id, segment_id, verified_exit=payload.verified_exit)
    db.commit()
    await _broadcast_snapshot(db, "segment_released")
    if not ok:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=msg)
    return {"released": True, "segment_id": segment_id, "message": msg}


@app.post("/api/warehouse/segments/{segment_id}/reconcile")
async def reconcile_warehouse_segment(
    segment_id: str, payload: SegmentReconcileRequest | None = None, db: Session = Depends(get_db)
):
    note = payload.operator_note if payload else "Operator verified clearance"
    ok, msg = clear_reconciled_segment(db, segment_id, note=note)
    db.commit()
    await _broadcast_snapshot(db, "segment_reconciled")
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=msg)
    return {"reconciled": True, "segment_id": segment_id, "message": msg}


@app.get("/api/warehouse/reservations/audit", response_model=list[ReservationAuditResponse])
def list_reservation_audits(limit: int = Query(default=100, ge=1, le=500), db: Session = Depends(get_db)):
    return (
        db.query(ReservationAudit)
        .order_by(ReservationAudit.timestamp.desc(), ReservationAudit.id.desc())
        .limit(limit)
        .all()
    )


# ---------------------------------------------------------------------------
# Human Pickers
# ---------------------------------------------------------------------------

@app.get("/api/pickers", response_model=list[PickerResponse])
def list_pickers(
    crossing_only: bool = Query(default=False),
    limit: int = Query(default=200, ge=1, le=500),
    db: Session = Depends(get_db),
):
    q = db.query(HumanPicker)
    if crossing_only:
        q = q.filter(HumanPicker.in_crossing_zone.is_(True))
    return q.order_by(HumanPicker.id.asc()).limit(limit).all()


@app.post("/api/pickers", response_model=PickerResponse, status_code=status.HTTP_201_CREATED)
async def create_picker(payload: PickerCreateRequest, db: Session = Depends(get_db)):
    if db.query(HumanPicker).filter(HumanPicker.id == payload.id).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Picker '{payload.id}' already exists.")
    w = WALKWAY_ZONES.get(payload.current_location, WALKWAY_ZONES["W-01"])
    picker = HumanPicker(
        id=payload.id,
        name=payload.name,
        status=payload.status,
        current_location=w.id,
        x_position=float(w.x),
        y_position=float(w.y),
        in_crossing_zone=False,
        updated_at=utcnow(),
    )
    db.add(picker)
    db.commit()
    db.refresh(picker)
    await _broadcast_snapshot(db, "picker_created")
    return picker


@app.patch("/api/pickers/{picker_id}", response_model=PickerResponse)
async def update_picker(picker_id: str, payload: PickerUpdateRequest, db: Session = Depends(get_db)):
    picker = db.query(HumanPicker).filter(HumanPicker.id == picker_id).first()
    if not picker:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Picker '{picker_id}' not found.")
    if payload.status is not None:
        picker.status = payload.status
    if payload.current_location is not None:
        w = WALKWAY_ZONES.get(payload.current_location)
        if not w:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unknown walkway location '{payload.current_location}'.",
            )
        picker.current_location = w.id
        picker.x_position = float(w.x)
        picker.y_position = float(w.y)
    if payload.in_crossing_zone is not None:
        picker.in_crossing_zone = payload.in_crossing_zone
        if payload.in_crossing_zone:
            picker.status = "CROSSING"
        elif picker.status == "CROSSING":
            picker.status = "ACTIVE"
    picker.updated_at = utcnow()
    db.commit()
    db.refresh(picker)
    await _broadcast_snapshot(db, "picker_updated")
    return picker


# ---------------------------------------------------------------------------
# Human Safety Centre
# ---------------------------------------------------------------------------

@app.get("/api/safety/status")
def get_safety_status(db: Session = Depends(get_db)):
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    active_robots = (
        db.query(Robot)
        .filter(Robot.is_active_in_sim.is_(True))
        .order_by(Robot.id.asc())
        .all()
    )
    crossing_humans = db.query(HumanPicker).filter(HumanPicker.in_crossing_zone.is_(True)).all()
    return {
        "parameters": get_safety_parameters(),
        "safety_veto_active": bool(sim and sim.safety_veto_active),
        "humans_in_crossing_zone": [PickerResponse.model_validate(h).model_dump(mode="json") for h in crossing_humans],
        "robot_interlocks": [
            {
                "robot_id": r.id,
                "operational_state": r.status,
                "safety_interlock": r.safety_interlock,
                "speed_mps": r.speed_mps,
                "is_online": r.is_online,
            }
            for r in active_robots
        ],
    }


@app.get("/api/safety/events", response_model=list[SafetyEventResponse])
def list_safety_events(limit: int = Query(default=100, ge=1, le=500), db: Session = Depends(get_db)):
    return (
        db.query(SafetyEvent)
        .order_by(SafetyEvent.detection_timestamp.desc(), SafetyEvent.id.desc())
        .limit(limit)
        .all()
    )


@app.post("/api/safety/human-crossing")
async def post_human_crossing(payload: HumanCrossingRequest, db: Session = Depends(get_db)):
    try:
        events = trigger_human_crossing(
            db,
            robot_id=payload.robot_id,
            picker_ids=payload.picker_ids,
            walkway_id=payload.walkway_id,
            segment_id=payload.segment_id,
            distance_mm=payload.distance_mm,
            simulated_delay_ms=payload.simulated_delay_ms,
            simulate_comm_failure=payload.simulate_comm_failure,
        )
        db.commit()
        for ev in events:
            db.refresh(ev)
        await _broadcast_snapshot(db, "safety_event")
        return {
            "triggered": True,
            "events": [SafetyEventResponse.model_validate(ev).model_dump(mode="json") for ev in events],
        }
    except (SafetyOperationError, InvalidTransitionError) as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@app.post("/api/safety/clear-crossing")
async def post_clear_crossing(payload: ClearCrossingRequest | None = None, db: Session = Depends(get_db)):
    res = clear_crossing_zone(
        db,
        walkway_id=payload.walkway_id if payload else None,
        picker_id=payload.picker_id if payload else None,
    )
    db.commit()
    await _broadcast_snapshot(db, "crossing_cleared")
    return res


@app.post("/api/safety/reset")
async def post_safety_reset(payload: SafetyResetRequest, db: Session = Depends(get_db)):
    try:
        res = reset_safety_interlock(
            db,
            robot_id=payload.robot_id,
            confirmed=payload.confirmed,
            clear_walkway_first=payload.clear_walkway_first,
            operator_note=payload.operator_note,
        )
        db.commit()
        await _broadcast_snapshot(db, "safety_reset")
        return res
    except SafetyOperationError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@app.post("/api/safety/veto")
async def post_safety_veto(payload: SafetyVetoRequest, db: Session = Depends(get_db)):
    try:
        res = set_safety_officer_veto(db, active=payload.active, reason=payload.reason)
        db.commit()
        await _broadcast_snapshot(db, "safety_veto")
        return res
    except SafetyOperationError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


# ---------------------------------------------------------------------------
# Faults & Unified Event Logs
# ---------------------------------------------------------------------------

@app.get("/api/faults", response_model=list[FaultIncidentResponse])
def list_faults(status_filter: str | None = Query(default=None, alias="status"), db: Session = Depends(get_db)):
    q = db.query(FaultIncident)
    if status_filter:
        q = q.filter(FaultIncident.status == status_filter)
    return q.order_by(FaultIncident.created_at.desc(), FaultIncident.id.desc()).all()


@app.get("/api/faults/{fault_id}", response_model=FaultIncidentResponse)
def get_fault(fault_id: int, db: Session = Depends(get_db)):
    fault = db.query(FaultIncident).filter(FaultIncident.id == fault_id).first()
    if not fault:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Fault incident #{fault_id} not found.")
    return fault


@app.get("/api/events", response_model=list[RobotEventResponse])
def list_events(
    robot_id: str | None = Query(default=None),
    event_type: str | None = Query(default=None),
    accepted: bool | None = Query(default=None),
    limit: int = Query(default=150, ge=1, le=500),
    db: Session = Depends(get_db),
):
    q = db.query(RobotEvent)
    if robot_id:
        q = q.filter(RobotEvent.robot_id == robot_id)
    if event_type:
        q = q.filter(RobotEvent.event_type == event_type)
    if accepted is not None:
        q = q.filter(RobotEvent.accepted.is_(accepted))
    return q.order_by(RobotEvent.timestamp.desc(), RobotEvent.id.desc()).limit(limit).all()


# ---------------------------------------------------------------------------
# Simulation Control & Demo Scenarios
# ---------------------------------------------------------------------------

@app.get("/api/simulation/status", response_model=SimulationStatusResponse)
def get_simulation_status(db: Session = Depends(get_db)):
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    if not sim:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Simulation state missing.")
    return sim


@app.post("/api/simulation/start", response_model=SimulationStatusResponse)
async def start_simulation(db: Session = Depends(get_db)):
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    sim.is_running = True
    sim.is_paused = False
    sim.last_updated_at = utcnow()
    db.commit()
    db.refresh(sim)
    await _broadcast_snapshot(db, "simulation_started")
    return sim


@app.post("/api/simulation/pause", response_model=SimulationStatusResponse)
async def pause_simulation(db: Session = Depends(get_db)):
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    sim.is_paused = True
    sim.is_running = False
    sim.last_updated_at = utcnow()
    db.commit()
    db.refresh(sim)
    await _broadcast_snapshot(db, "simulation_paused")
    return sim


@app.post("/api/simulation/step")
async def step_simulation_endpoint(payload: SimulationStepRequest | None = None, db: Session = Depends(get_db)):
    steps = payload.steps if payload else 1
    results = []
    for _ in range(steps):
        results.append(step_simulation(db, dt_seconds=1.0))
    db.commit()
    await _broadcast_snapshot(db, "simulation_step")
    return {
        "steps_executed": steps,
        "last_tick": results[-1] if results else None,
        "history": results,
    }


@app.post("/api/simulation/reset")
async def reset_simulation_endpoint(payload: SimulationResetRequest | None = None, db: Session = Depends(get_db)):
    # Deliberate reset requires confirmed=true (or explicit call)
    if payload is not None and not payload.confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Simulation reset requires confirmed=true.",
        )
    res = seed_database(db, force_reset=True)
    await _broadcast_snapshot(db, "simulation_reset")
    return {"reset": True, "seed_summary": res}


@app.post("/api/simulation/configure")
async def configure_simulation_endpoint(payload: SimulationConfigRequest, db: Session = Depends(get_db)):
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    result: dict[str, Any] = {}
    if payload.active_robot_limit is not None:
        result["fleet_scaling"] = configure_active_robot_count(db, payload.active_robot_limit)
    if payload.tick_interval_ms is not None:
        sim.tick_interval_ms = payload.tick_interval_ms
        sim.last_updated_at = utcnow()
        result["tick_interval_ms"] = sim.tick_interval_ms
    db.commit()
    db.refresh(sim)
    await _broadcast_snapshot(db, "simulation_configured")
    return {
        "simulation": SimulationStatusResponse.model_validate(sim).model_dump(mode="json"),
        **result,
    }


@app.post("/api/simulation/scenario/{scenario_id}")
async def run_scenario_endpoint(scenario_id: int, db: Session = Depends(get_db)):
    try:
        res = run_demo_scenario(db, scenario_id)
        db.commit()
        await _broadcast_snapshot(db, "scenario_loaded")
        return res
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


# ---------------------------------------------------------------------------
# WebSocket Live Fleet Feed
# ---------------------------------------------------------------------------

@app.websocket("/ws/fleet")
async def websocket_fleet(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        with SessionLocal() as db:
            initial = _build_live_snapshot(db)
        await websocket.send_json({"type": "initial_snapshot", "payload": initial})
        while True:
            # Keep connection alive and respond to client pings
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"type": "pong", "payload": {"timestamp": utcnow().isoformat()}})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)
