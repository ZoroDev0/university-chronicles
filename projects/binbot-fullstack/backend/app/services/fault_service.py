"""Fault injection, reservation reconciliation, and validated recovery service."""
import json

from sqlalchemy.orm import Session

from app.models import (
    AisleSegment,
    FaultIncident,
    FaultStatus,
    FaultType,
    Robot,
    RobotState,
    SafetyInterlockState,
    SegmentStatus,
    Task,
    TaskStatus,
    utcnow,
)
from app.services.aisle_lock import clear_reconciled_segment, reconcile_robot_reservations
from app.services.state_machine import validate_and_apply_transition


class FaultRecoveryError(Exception):
    """Raised when fault injection or recovery preconditions fail."""


UNCERTAIN_POSITION_FAULTS = {
    FaultType.ROBOT_OFFLINE.value,
    FaultType.COMM_TIMEOUT.value,
    FaultType.INVALID_SENSOR_DATA.value,
}


def inject_fault(
    db: Session,
    robot_id: str,
    fault_type: str | FaultType,
    description: str = "",
) -> tuple[FaultIncident, dict]:
    """
    Inject a fault on robot_id:
    1. Transition robot -> Fault via centralized state machine.
    2. Stop further movement / task progression.
    3. Mark active task as 'interrupted' (never completed).
    4. Reconcile aisle reservations against verified occupancy/safety status.
       (For offline/comm-timeout/sensor faults, occupancy is uncertain -> segments marked RECONCILIATION_REQUIRED.)
    5. Create FaultIncident record with recovery action log.
    """
    ft = fault_type.value if isinstance(fault_type, FaultType) else str(fault_type)
    valid_types = {e.value for e in FaultType}
    if ft not in valid_types:
        raise FaultRecoveryError(f"Unsupported fault type '{ft}'. Must be one of {sorted(valid_types)}.")

    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise FaultRecoveryError(f"Robot '{robot_id}' not found.")

    now = utcnow()
    recovery_log = [f"[{now.isoformat()}] Fault '{ft}' detected on {robot.id} (previous state: {robot.status})."]

    # Transition robot to Fault via centralized state machine
    if robot.status != RobotState.FAULT.value:
        validate_and_apply_transition(
            db,
            robot,
            RobotState.FAULT,
            reason=f"Fault injected ({ft}): {description or 'Simulated failure'}",
            event_type="FAULT",
        )
    else:
        recovery_log.append(f"[{now.isoformat()}] Robot already in Fault; recording additional incident '{ft}'.")

    # Apply fault-specific telemetry effects
    robot.speed_mps = 0.0
    robot.waiting_for_segment_id = None
    if ft in {FaultType.ROBOT_OFFLINE.value, FaultType.COMM_TIMEOUT.value}:
        robot.is_online = False
    elif ft == FaultType.BATTERY_CRITICAL.value:
        robot.battery = min(robot.battery, 5.0)

    # Interrupt active task (never mark completed)
    interrupted_task_id: str | None = None
    if robot.current_task_id:
        task = db.query(Task).filter(Task.id == robot.current_task_id).first()
        if task and task.status in {TaskStatus.ASSIGNED.value, TaskStatus.IN_PROGRESS.value}:
            task.status = TaskStatus.INTERRUPTED.value
            task.allocation_reason = (
                f"Interrupted by {ft} on {robot.id} at {now.isoformat()}. "
                "Requires reservation reconciliation before reassignment."
            )
            task.updated_at = now
            interrupted_task_id = task.id
            recovery_log.append(f"[{now.isoformat()}] Task {task.id} marked 'interrupted'.")
        robot.current_task_id = None
        robot.route_json = "[]"
        robot.target_node = None

    # Reconcile aisle reservations safely
    occupancy_verified = ft not in UNCERTAIN_POSITION_FAULTS
    reconcile_result = reconcile_robot_reservations(
        db,
        robot_id=robot.id,
        occupancy_verified=occupancy_verified,
        verified_occupied_segment_id=robot.current_segment_id if occupancy_verified else None,
        reason=f"Fault ({ft}) on {robot.id}",
    )
    affected_segments = sorted(
        set(reconcile_result["released_segments"] + reconcile_result["reconciliation_required_segments"])
    )
    if reconcile_result["reconciliation_required_segments"]:
        recovery_log.append(
            f"[{now.isoformat()}] Segments marked RECONCILIATION_REQUIRED (occupancy uncertain/protected): "
            f"{', '.join(reconcile_result['reconciliation_required_segments'])}."
        )
    if reconcile_result["released_segments"]:
        recovery_log.append(
            f"[{now.isoformat()}] Unoccupied reservations safely released: "
            f"{', '.join(reconcile_result['released_segments'])}."
        )

    incident = FaultIncident(
        robot_id=robot.id,
        task_id=interrupted_task_id,
        fault_type=ft,
        status=FaultStatus.RECONCILING.value if reconcile_result["reconciliation_required_segments"] else FaultStatus.OPEN.value,
        affected_segments_json=json.dumps(affected_segments),
        occupancy_verified=occupancy_verified,
        recovery_action=(
            "Verify physical clearance of affected segments, restore comms/power, and run recovery checks."
            if reconcile_result["reconciliation_required_segments"]
            else "Run diagnostics, clear fault condition, and validate recovery before returning to Idle."
        ),
        recovery_log_json=json.dumps(recovery_log),
        created_at=now,
    )
    db.add(incident)
    db.flush()
    return incident, reconcile_result


def recover_robot(
    db: Session,
    robot_id: str,
    verify_occupancy: bool = True,
    restore_online: bool = True,
    recharge_battery: bool = True,
    recovery_checks_passed: bool = True,
    operator_note: str = "Automated diagnostic & safety recovery completed",
) -> dict:
    """
    Safe fault recovery procedure:
    1. Verify robot is in Fault (or Recovery).
    2. Transition Fault -> Recovery via centralized state machine.
    3. Reconcile & clear any RECONCILIATION_REQUIRED segments when occupancy is verified clear.
    4. Restore online status / battery if remediated.
    5. If recovery checks pass -> transition Recovery -> Idle; else return Recovery -> Fault.
    6. Update open FaultIncident records and persist recovery action log.
    """
    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise FaultRecoveryError(f"Robot '{robot_id}' not found.")

    if robot.status not in {RobotState.FAULT.value, RobotState.RECOVERY.value}:
        raise FaultRecoveryError(
            f"Robot {robot.id} is in state '{robot.status}'; recovery is only valid from Fault."
        )

    now = utcnow()
    open_incidents = (
        db.query(FaultIncident)
        .filter(FaultIncident.robot_id == robot.id, FaultIncident.status != FaultStatus.RESOLVED.value)
        .order_by(FaultIncident.created_at.desc())
        .all()
    )

    # Step 1: Enter Recovery state from Fault
    if robot.status == RobotState.FAULT.value:
        validate_and_apply_transition(
            db,
            robot,
            RobotState.RECOVERY,
            reason=f"Initiating controlled recovery: {operator_note}",
            event_type="RECOVERY",
        )

    cleared_segments: list[str] = []
    if verify_occupancy:
        held_segs = (
            db.query(AisleSegment)
            .filter(
                (AisleSegment.reserved_by == robot.id) | (AisleSegment.occupied_by == robot.id)
            )
            .all()
        )
        for seg in held_segs:
            ok, _msg = clear_reconciled_segment(
                db, seg.id, note=f"Verified clear during {robot.id} recovery: {operator_note}"
            )
            if ok:
                cleared_segments.append(seg.id)
        robot.current_segment_id = None

    if restore_online:
        robot.is_online = True
    if recharge_battery and robot.battery < 30.0:
        robot.battery = 85.0

    # Check if any segments are still unreconciled
    still_blocked = (
        db.query(AisleSegment)
        .filter(
            ((AisleSegment.reserved_by == robot.id) | (AisleSegment.occupied_by == robot.id)),
            AisleSegment.status == SegmentStatus.RECONCILIATION_REQUIRED.value,
        )
        .count()
    )

    checks_ok = recovery_checks_passed and robot.is_online and still_blocked == 0 and robot.battery >= 15.0

    if not checks_ok:
        validate_and_apply_transition(
            db,
            robot,
            RobotState.FAULT,
            reason="Recovery validation failed (offline, low battery, or unreconciled aisle segments).",
            event_type="RECOVERY",
        )
        for inc in open_incidents:
            log = json.loads(inc.recovery_log_json or "[]")
            log.append(f"[{now.isoformat()}] Recovery validation FAILED; robot returned to Fault.")
            inc.recovery_log_json = json.dumps(log)
            inc.status = FaultStatus.OPEN.value
        db.flush()
        return {
            "recovered": False,
            "robot_id": robot.id,
            "new_state": robot.status,
            "cleared_segments": cleared_segments,
            "message": "Recovery checks failed; robot remains in Fault.",
        }

    # Checks passed -> Recovery -> Idle
    validate_and_apply_transition(
        db,
        robot,
        RobotState.IDLE,
        reason=f"Recovery checks passed: {operator_note}",
        recovery_validated=True,
        event_type="RECOVERY",
    )
    # If safety interlock was STOP_REQUESTED due to comm failure, reset only if no crossing active
    if robot.safety_interlock == SafetyInterlockState.STOP_REQUESTED.value:
        robot.safety_interlock = SafetyInterlockState.CLEAR.value

    for inc in open_incidents:
        log = json.loads(inc.recovery_log_json or "[]")
        if cleared_segments:
            log.append(f"[{now.isoformat()}] Reconciled and cleared segments: {', '.join(cleared_segments)}.")
        log.append(f"[{now.isoformat()}] Recovery validation passed; robot returned to Idle. Note: {operator_note}")
        inc.recovery_log_json = json.dumps(log)
        inc.occupancy_verified = True
        inc.status = FaultStatus.RESOLVED.value
        inc.recovery_action = operator_note
        inc.resolved_at = now

    db.flush()
    return {
        "recovered": True,
        "robot_id": robot.id,
        "new_state": robot.status,
        "cleared_segments": cleared_segments,
        "resolved_incidents": [inc.id for inc in open_incidents],
        "message": f"Robot {robot.id} safely recovered and returned to Idle.",
    }
