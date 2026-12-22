"""
Human Safety Centre and Safety Interlock Engine.

Case-Study Safety Parameters:
- Robot speed: 1.5 m/s
- Maximum separation: 400 mm (0.4 m)
- Idealized reaction-travel budget: 0.4 / 1.5 = 0.2667 s (~267 ms)

Engineering Limitation:
- The 267 ms budget assumes the entire 400 mm is available for reaction travel (zero braking distance).
- Real stopping distance is d_total = v * t_reaction + v^2 / (2 * a).
- Deceleration (a), sensor uncertainty, actuator delay, floor friction, and payload are NOT provided
  in the case study and are explicitly recorded as physical validation dependencies.
- This engine measures `detection_to_stop_command_latency` in software simulation and does NOT certify
  physical stopping performance.
"""
import time
from datetime import timedelta

from sqlalchemy.orm import Session

from app.config import settings
from app.models import (
    AisleSegment,
    HumanPicker,
    PickerStatus,
    Robot,
    RobotEvent,
    RobotState,
    SafetyEvent,
    SafetyInterlockState,
    SegmentStatus,
    SimulationState,
    utcnow,
)
from app.services.state_machine import validate_and_apply_transition
from app.warehouse_layout import WALKWAY_ZONES


class SafetyOperationError(Exception):
    """Raised when a safety reset or interlock operation violates safety preconditions."""


def get_safety_parameters() -> dict:
    return {
        "robot_speed_mps": settings.case_study_robot_speed_mps,
        "separation_mm": settings.case_study_separation_mm,
        "idealized_response_budget_ms": settings.idealized_stop_budget_ms,
        "metric_label": "detection_to_stop_command_latency",
        "engineering_limitation": (
            "The ~267 ms figure is an idealized reaction-travel upper bound (0.4 m / 1.5 m/s) "
            "that assumes zero braking distance. Actual stopping distance obeys "
            "d_total = v * t_reaction + v^2 / (2 * a). Physical deceleration, sensor uncertainty, "
            "actuator latency, payload mass, and floor friction are validation dependencies "
            "not certified by this academic simulation."
        ),
    }


def set_safety_officer_veto(db: Session, active: bool, reason: str = "") -> dict:
    """
    Safety Officer absolute veto control.
    When activated, immediately stops all active moving robots via the safety interlock.
    """
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    if not sim:
        raise SafetyOperationError("Simulation state not initialized.")
    now = utcnow()
    sim.safety_veto_active = active
    sim.last_updated_at = now

    stopped_robots: list[str] = []
    if active:
        active_robots = db.query(Robot).filter(Robot.is_active_in_sim.is_(True)).all()
        for r in active_robots:
            r.safety_interlock = SafetyInterlockState.STOPPED.value
            r.speed_mps = 0.0
            stopped_robots.append(r.id)
            db.add(
                RobotEvent(
                    robot_id=r.id,
                    previous_state=r.status,
                    new_state=r.status,
                    event_type="INTERLOCK_CHANGE",
                    accepted=True,
                    timestamp=now,
                    description=f"Safety Officer VETO activated: {reason or 'All movement halted.'}",
                )
            )

    db.add(
        SafetyEvent(
            robot_id=None,
            event_type="SAFETY_VETO",
            distance_mm=settings.case_study_separation_mm,
            robot_speed_mps=0.0,
            detection_timestamp=now,
            stop_command_timestamp=now,
            measured_latency_ms=0.0,
            within_idealized_budget=True,
            interlock_state=SafetyInterlockState.STOPPED.value if active else SafetyInterlockState.CLEAR.value,
            status="ACTIVE" if active else "CLEARED",
            description=f"Safety Officer veto {'ACTIVATED' if active else 'LIFTED'}: {reason or 'Manual override'}",
        )
    )
    db.flush()
    return {
        "safety_veto_active": active,
        "stopped_robots": stopped_robots,
    }


def trigger_human_crossing(
    db: Session,
    robot_id: str | None = None,
    picker_ids: list[str] | None = None,
    walkway_id: str = "W-01",
    segment_id: str | None = None,
    distance_mm: float = 400.0,
    simulated_delay_ms: float = 0.0,
    simulate_comm_failure: bool = False,
) -> list[SafetyEvent]:
    """
    Simulate a human crossing event and engage the separate safety interlock.
    Preserves the robot's operational state and task context (does NOT equate E-stop with hardware Fault,
    unless communication failure prevents stop acknowledgement, in which case fail-safe Fault is raised).
    Supports:
    - Single or multiple humans crossing
    - Crossing near a reserved aisle segment
    - Delayed detection (simulated_delay_ms)
    - Communication failure during crossing (simulate_comm_failure)
    - Robot already stopped
    """
    t0_perf = time.perf_counter()
    detection_ts = utcnow()

    walkway = WALKWAY_ZONES.get(walkway_id, WALKWAY_ZONES["W-01"])

    # Mark pickers as crossing
    target_picker_ids = picker_ids if picker_ids else ["HP-001"]
    pickers = db.query(HumanPicker).filter(HumanPicker.id.in_(target_picker_ids)).all()
    if not pickers:
        first_picker = db.query(HumanPicker).order_by(HumanPicker.id.asc()).first()
        if first_picker:
            pickers = [first_picker]

    for p in pickers:
        p.status = PickerStatus.CROSSING.value
        p.current_location = walkway.id
        p.x_position = float(walkway.x)
        p.y_position = float(walkway.y)
        p.in_crossing_zone = True
        p.updated_at = detection_ts

    # Optionally mark walkway segment as blocked by human
    if segment_id:
        seg = db.query(AisleSegment).filter(AisleSegment.id == segment_id).first()
        if seg and seg.status == SegmentStatus.AVAILABLE.value:
            seg.status = SegmentStatus.BLOCKED_BY_HUMAN.value
            seg.updated_at = detection_ts

    # Identify affected robots
    if robot_id:
        robots = db.query(Robot).filter(Robot.id == robot_id).all()
        if not robots:
            raise SafetyOperationError(f"Robot '{robot_id}' not found.")
    else:
        robots = (
            db.query(Robot)
            .filter(Robot.is_active_in_sim.is_(True))
            .order_by(Robot.id.asc())
            .all()
        )

    events: list[SafetyEvent] = []
    primary_picker_id = pickers[0].id if pickers else None
    picker_summary = ", ".join(p.id for p in pickers)

    for r in robots:
        robot_speed = r.speed_mps if r.speed_mps > 0 else (
            settings.case_study_robot_speed_mps
            if r.status in {RobotState.MOVING.value, RobotState.TRANSPORTING.value}
            else 0.0
        )
        already_stopped = (
            r.safety_interlock == SafetyInterlockState.STOPPED.value
            or r.status in {RobotState.IDLE.value, RobotState.FAULT.value, RobotState.RECOVERY.value}
        )

        # Simulate optional detection delay (capped at 50ms real sleep to keep API responsive,
        # while recording exact simulated_delay_ms in measured_latency_ms)
        real_elapsed_ms = (time.perf_counter() - t0_perf) * 1000.0
        measured_latency_ms = round(real_elapsed_ms + max(0.0, simulated_delay_ms), 3)
        stop_ts = detection_ts + timedelta(milliseconds=measured_latency_ms)
        within_budget = measured_latency_ms <= settings.idealized_stop_budget_ms

        if simulate_comm_failure:
            # Fail-safe: interlock enters STOP_REQUESTED, robot marked offline/Fault if operational
            r.safety_interlock = SafetyInterlockState.STOP_REQUESTED.value
            r.speed_mps = 0.0
            r.is_online = False
            if r.status not in {RobotState.FAULT.value, RobotState.RECOVERY.value}:
                validate_and_apply_transition(
                    db,
                    r,
                    RobotState.FAULT,
                    reason=(
                        f"Communication failure during human crossing ({picker_summary}) at {walkway.id}; "
                        "fail-safe Fault engaged."
                    ),
                    event_type="FAULT",
                )
            ev = SafetyEvent(
                robot_id=r.id,
                picker_id=primary_picker_id,
                segment_id=segment_id or r.current_segment_id,
                event_type="COMM_FAILURE_CROSSING",
                distance_mm=distance_mm,
                robot_speed_mps=robot_speed,
                detection_timestamp=detection_ts,
                stop_command_timestamp=stop_ts,
                measured_latency_ms=measured_latency_ms,
                within_idealized_budget=False,
                interlock_state=SafetyInterlockState.STOP_REQUESTED.value,
                status="FAILED_COMM",
                description=(
                    f"Communication failure during crossing by {picker_summary} at {walkway.id}. "
                    "Fail-safe interlock STOP_REQUESTED and robot transitioned to Fault."
                ),
            )
            db.add(ev)
            events.append(ev)
            continue

        # Standard / delayed / already-stopped human crossing: engage separate safety interlock
        r.safety_interlock = SafetyInterlockState.STOPPED.value
        r.speed_mps = 0.0
        r.last_seen = stop_ts

        event_type = "DELAYED_DETECTION" if simulated_delay_ms > 0 else "HUMAN_CROSSING"
        desc = (
            f"Human crossing ({picker_summary}) at {walkway.id} ({distance_mm:.0f} mm). "
            f"{'Robot was already stopped; interlock latched. ' if already_stopped else 'Emergency stop command issued. '}"
            f"detection_to_stop_command_latency={measured_latency_ms:.3f} ms "
            f"(idealized budget: {settings.idealized_stop_budget_ms} ms; operational state '{r.status}' preserved)."
        )

        ev = SafetyEvent(
            robot_id=r.id,
            picker_id=primary_picker_id,
            segment_id=segment_id or r.current_segment_id,
            event_type=event_type,
            distance_mm=distance_mm,
            robot_speed_mps=robot_speed,
            detection_timestamp=detection_ts,
            stop_command_timestamp=stop_ts,
            measured_latency_ms=measured_latency_ms,
            within_idealized_budget=within_budget,
            interlock_state=SafetyInterlockState.STOPPED.value,
            status="STOPPED",
            description=desc,
        )
        db.add(ev)
        db.add(
            RobotEvent(
                robot_id=r.id,
                previous_state=r.status,
                new_state=r.status,
                event_type="INTERLOCK_CHANGE",
                accepted=True,
                timestamp=stop_ts,
                description=desc,
            )
        )
        events.append(ev)

    db.flush()
    return events


def clear_crossing_zone(db: Session, walkway_id: str | None = None, picker_id: str | None = None) -> dict:
    """Mark humans as having exited the crossing zone and unblock human-blocked segments."""
    now = utcnow()
    query = db.query(HumanPicker).filter(HumanPicker.in_crossing_zone.is_(True))
    if walkway_id:
        query = query.filter(HumanPicker.current_location == walkway_id)
    if picker_id:
        query = query.filter(HumanPicker.id == picker_id)

    cleared_pickers: list[str] = []
    for p in query.all():
        p.in_crossing_zone = False
        p.status = PickerStatus.ACTIVE.value
        p.updated_at = now
        cleared_pickers.append(p.id)

    db.flush()

    # Unblock segments that were only blocked by human crossing
    blocked_segs = db.query(AisleSegment).filter(AisleSegment.status == SegmentStatus.BLOCKED_BY_HUMAN.value).all()
    unblocked_segs: list[str] = []
    remaining_crossing = db.query(HumanPicker).filter(HumanPicker.in_crossing_zone.is_(True)).count()
    if remaining_crossing == 0:
        for seg in blocked_segs:
            if seg.reserved_by is None and seg.occupied_by is None:
                seg.status = SegmentStatus.AVAILABLE.value
                seg.updated_at = now
                unblocked_segs.append(seg.id)

    # Move STOPPED robots to RESET_PENDING if crossing is clear
    if remaining_crossing == 0:
        stopped_robots = (
            db.query(Robot)
            .filter(Robot.safety_interlock == SafetyInterlockState.STOPPED.value)
            .all()
        )
        for r in stopped_robots:
            r.safety_interlock = SafetyInterlockState.RESET_PENDING.value

    db.flush()
    return {
        "cleared_pickers": cleared_pickers,
        "unblocked_segments": unblocked_segs,
        "remaining_humans_in_crossing": remaining_crossing,
    }


def reset_safety_interlock(
    db: Session,
    robot_id: str | None = None,
    confirmed: bool = False,
    clear_walkway_first: bool = False,
    operator_note: str = "Controlled safety reset verified",
) -> dict:
    """
    Controlled safety-interlock reset.
    Preconditions:
    1. Explicit confirmation (`confirmed=True`).
    2. Safety Officer veto must NOT be active.
    3. Crossing zone must be clear (no humans still in crossing zone).
    4. NEVER clears an unresolved hardware Fault (robot remains in Fault even if interlock resets or stays locked).
    """
    if not confirmed:
        raise SafetyOperationError("Safety reset requires explicit confirmation (confirmed=true).")

    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    if sim and sim.safety_veto_active:
        raise SafetyOperationError("Cannot reset safety interlock while Safety Officer global veto is active.")

    if clear_walkway_first:
        clear_crossing_zone(db)

    active_crossers = db.query(HumanPicker).filter(HumanPicker.in_crossing_zone.is_(True)).all()
    if active_crossers:
        ids = ", ".join(p.id for p in active_crossers[:5])
        raise SafetyOperationError(
            f"Cannot reset safety interlock: human(s) still in crossing zone ({ids}). Clear crossing first."
        )

    now = utcnow()
    if robot_id:
        robots = db.query(Robot).filter(Robot.id == robot_id).all()
        if not robots:
            raise SafetyOperationError(f"Robot '{robot_id}' not found.")
    else:
        robots = (
            db.query(Robot)
            .filter(Robot.safety_interlock != SafetyInterlockState.CLEAR.value)
            .all()
        )

    reset_robots: list[str] = []
    skipped_faulted: list[str] = []

    for r in robots:
        # NEVER allow a safety reset to clear an unresolved hardware fault
        if r.status == RobotState.FAULT.value:
            skipped_faulted.append(r.id)
            db.add(
                RobotEvent(
                    robot_id=r.id,
                    previous_state=r.status,
                    new_state=r.status,
                    event_type="INTERLOCK_CHANGE",
                    accepted=False,
                    timestamp=now,
                    description=(
                        "Safety reset rejected for faulted robot: safety reset cannot clear an unresolved Fault."
                    ),
                )
            )
            continue

        r.safety_interlock = SafetyInterlockState.CLEAR.value
        r.last_seen = now
        reset_robots.append(r.id)
        db.add(
            RobotEvent(
                robot_id=r.id,
                previous_state=r.status,
                new_state=r.status,
                event_type="INTERLOCK_CHANGE",
                accepted=True,
                timestamp=now,
                description=f"Safety interlock reset to CLEAR: {operator_note}",
            )
        )

    # Update open safety events to RESET
    open_events = db.query(SafetyEvent).filter(SafetyEvent.status.in_(["STOPPED", "ACTIVE"])).all()
    for ev in open_events:
        if ev.robot_id is None or ev.robot_id in reset_robots:
            ev.status = "RESET"

    db.add(
        SafetyEvent(
            robot_id=robot_id,
            event_type="SAFETY_RESET",
            distance_mm=settings.case_study_separation_mm,
            robot_speed_mps=0.0,
            detection_timestamp=now,
            stop_command_timestamp=now,
            measured_latency_ms=0.0,
            within_idealized_budget=True,
            interlock_state=SafetyInterlockState.CLEAR.value,
            status="RESET",
            description=(
                f"Controlled safety reset completed for {len(reset_robots)} robot(s). "
                f"Skipped faulted robot(s): {skipped_faulted or 'none'}."
            ),
        )
    )
    db.flush()
    return {
        "reset_robots": reset_robots,
        "skipped_faulted_robots": skipped_faulted,
        "message": (
            f"Safety interlock cleared for {len(reset_robots)} robot(s)."
            + (f" Faulted robots unchanged: {', '.join(skipped_faulted)}." if skipped_faulted else "")
        ),
    }
