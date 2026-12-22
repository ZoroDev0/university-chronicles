"""Database initialization and deterministic seed data for BinBot."""
from sqlalchemy.orm import Session

from app.config import settings
from app.database import init_db
from app.models import (
    AisleSegment,
    FaultIncident,
    HumanPicker,
    PickerStatus,
    ReservationAudit,
    Robot,
    RobotEvent,
    RobotState,
    SafetyEvent,
    SafetyInterlockState,
    SegmentStatus,
    SimulationState,
    Task,
    TaskStatus,
    utcnow,
)
from app.warehouse_layout import NODES, SEGMENTS, WALKWAY_ZONES


INITIAL_ACTIVE_ROBOT_POSITIONS = {
    "RB-001": ("N-0-0", 0.0, 0.0, 96.0),
    "RB-002": ("N-0-2", 0.0, 2.0, 92.0),
    "RB-003": ("N-6-0", 6.0, 0.0, 89.0),
}

STAGING_NODES = ["N-9-0", "N-9-2", "N-9-6", "N-0-6", "N-3-6", "N-6-6"]


def seed_database(db: Session, force_reset: bool = False) -> dict:
    """
    Initialize and seed the database with:
    - 120 robots (RB-001..RB-120), with exactly 3 active in simulation initially
    - 200 human pickers (HP-001..HP-200)
    - All warehouse aisle segments
    - Initial demonstration queued tasks (3 tasks)
    - Singleton SimulationState row
    """
    init_db()

    if force_reset:
        # Clear tables in FK-safe order
        db.query(Robot).update(
            {Robot.current_task_id: None, Robot.current_segment_id: None},
            synchronize_session=False,
        )
        db.query(AisleSegment).update(
            {AisleSegment.reserved_by: None, AisleSegment.occupied_by: None},
            synchronize_session=False,
        )
        db.flush()
        db.query(ReservationAudit).delete(synchronize_session=False)
        db.query(SafetyEvent).delete(synchronize_session=False)
        db.query(FaultIncident).delete(synchronize_session=False)
        db.query(RobotEvent).delete(synchronize_session=False)
        db.query(Task).delete(synchronize_session=False)
        db.query(AisleSegment).delete(synchronize_session=False)
        db.query(HumanPicker).delete(synchronize_session=False)
        db.query(Robot).delete(synchronize_session=False)
        db.query(SimulationState).delete(synchronize_session=False)
        db.flush()

    existing_robots = db.query(Robot).count()
    if existing_robots > 0 and not force_reset:
        return {
            "seeded": False,
            "robots": existing_robots,
            "pickers": db.query(HumanPicker).count(),
            "segments": db.query(AisleSegment).count(),
        }

    now = utcnow()

    # 1. Seed aisle segments
    for seg_id, seg_def in SEGMENTS.items():
        db.add(
            AisleSegment(
                id=seg_id,
                start_node=seg_def.start_node,
                end_node=seg_def.end_node,
                reserved_by=None,
                occupied_by=None,
                status=SegmentStatus.AVAILABLE.value,
                direction=seg_def.direction,
                is_walkway_crossing=seg_def.is_walkway_crossing,
                updated_at=now,
            )
        )

    # 2. Seed 120 robots (exact case-study figure)
    for i in range(1, settings.case_study_total_robots + 1):
        rid = f"RB-{i:03d}"
        if rid in INITIAL_ACTIVE_ROBOT_POSITIONS:
            node_id, x, y, battery = INITIAL_ACTIVE_ROBOT_POSITIONS[rid]
            is_active = True
        else:
            node_id = STAGING_NODES[(i - 4) % len(STAGING_NODES)]
            node_obj = NODES[node_id]
            x, y = float(node_obj.x), float(node_obj.y)
            battery = float(75 + (i % 25))
            is_active = False

        db.add(
            Robot(
                id=rid,
                name=f"BinBot Unit {i:03d}",
                status=RobotState.IDLE.value,
                safety_interlock=SafetyInterlockState.CLEAR.value,
                x_position=x,
                y_position=y,
                current_node=node_id,
                target_node=None,
                route_json="[]",
                speed_mps=0.0,
                battery=battery,
                current_task_id=None,
                current_segment_id=None,
                waiting_for_segment_id=None,
                phase_ticks_remaining=0,
                is_online=True,
                is_active_in_sim=is_active,
                last_seen=now,
                created_at=now,
            )
        )

    # 3. Seed 200 human pickers (exact case-study figure)
    walkway_list = list(WALKWAY_ZONES.values())
    for i in range(1, settings.case_study_total_pickers + 1):
        pid = f"HP-{i:03d}"
        w = walkway_list[(i - 1) % len(walkway_list)]
        # First 4 pickers are active near walkways; others are active/idle in stations
        status = PickerStatus.ACTIVE.value if i <= 160 else PickerStatus.IDLE.value
        db.add(
            HumanPicker(
                id=pid,
                name=f"Picker {i:03d}",
                status=status,
                current_location=w.id,
                x_position=float(w.x),
                y_position=float(w.y),
                in_crossing_zone=False,
                updated_at=now,
            )
        )

    db.flush()

    # 4. Seed 3 initial picking tasks for the 3 active robots
    initial_tasks = [
        ("TSK-0001", "P-01", "D-01", 1, "HP-001"),
        ("TSK-0002", "P-04", "D-02", 2, "HP-002"),
        ("TSK-0003", "P-03", "D-03", 1, "HP-003"),
    ]
    for tid, pickup, delivery, priority, picker_id in initial_tasks:
        db.add(
            Task(
                id=tid,
                pickup_location=pickup,
                delivery_location=delivery,
                priority=priority,
                status=TaskStatus.QUEUED.value,
                robot_id=None,
                picker_id=picker_id,
                allocation_reason="Initial demonstration task queued for allocation.",
                created_at=now,
                updated_at=now,
            )
        )

    # 5. Seed initial robot events for active commissioning units
    for rid in INITIAL_ACTIVE_ROBOT_POSITIONS:
        db.add(
            RobotEvent(
                robot_id=rid,
                previous_state=RobotState.IDLE.value,
                new_state=RobotState.IDLE.value,
                event_type="SYSTEM_INIT",
                accepted=True,
                timestamp=now,
                description=f"{rid} initialized in commissioning active fleet (3 of 120 units active).",
            )
        )

    # 6. Singleton SimulationState
    db.add(
        SimulationState(
            id=1,
            is_running=False,
            is_paused=True,
            sim_time_seconds=0.0,
            tick_count=0,
            tick_interval_ms=settings.sim_tick_interval_ms,
            active_robot_limit=settings.case_study_initial_active_robots,
            safety_veto_active=False,
            last_updated_at=now,
        )
    )

    db.commit()
    return {
        "seeded": True,
        "robots": settings.case_study_total_robots,
        "active_robots": settings.case_study_initial_active_robots,
        "pickers": settings.case_study_total_pickers,
        "segments": len(SEGMENTS),
        "tasks": len(initial_tasks),
    }


if __name__ == "__main__":
    from app.database import SessionLocal
    init_db()
    with SessionLocal() as session:
        result = seed_database(session, force_reset=False)
        print("BinBot DB seed result:", result)
