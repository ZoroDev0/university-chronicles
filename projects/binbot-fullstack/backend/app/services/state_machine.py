"""Centralized robot operational state machine and transition validator."""
from sqlalchemy.orm import Session

from app.models import (
    Robot,
    RobotEvent,
    RobotState,
    SafetyInterlockState,
    SimulationState,
    utcnow,
)


ALL_STATES: list[str] = [s.value for s in RobotState]

OPERATIONAL_STATES: set[str] = {
    RobotState.IDLE.value,
    RobotState.ASSIGNED.value,
    RobotState.MOVING.value,
    RobotState.LIFTING.value,
    RobotState.TRANSPORTING.value,
    RobotState.DELIVERING.value,
}

MOVEMENT_BLOCKED_BY_INTERLOCK_STATES: set[str] = {
    RobotState.MOVING.value,
    RobotState.LIFTING.value,
    RobotState.TRANSPORTING.value,
    RobotState.DELIVERING.value,
}

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    RobotState.IDLE.value: {RobotState.ASSIGNED.value, RobotState.FAULT.value},
    RobotState.ASSIGNED.value: {RobotState.MOVING.value, RobotState.FAULT.value},
    RobotState.MOVING.value: {RobotState.LIFTING.value, RobotState.FAULT.value},
    RobotState.LIFTING.value: {RobotState.TRANSPORTING.value, RobotState.FAULT.value},
    RobotState.TRANSPORTING.value: {RobotState.DELIVERING.value, RobotState.FAULT.value},
    RobotState.DELIVERING.value: {RobotState.IDLE.value, RobotState.FAULT.value},
    RobotState.FAULT.value: {RobotState.RECOVERY.value},
    RobotState.RECOVERY.value: {RobotState.IDLE.value, RobotState.FAULT.value},
}


class InvalidTransitionError(Exception):
    """Raised when a robot state transition violates state-machine or safety rules."""

    def __init__(self, robot_id: str, current_state: str, target_state: str, reason: str):
        self.robot_id = robot_id
        self.current_state = current_state
        self.target_state = target_state
        self.reason = reason
        super().__init__(f"Robot {robot_id}: invalid transition {current_state} -> {target_state}: {reason}")


def get_transition_matrix() -> list[dict]:
    """
    Build the complete 8x8 ordered-pair state transition matrix.
    Used for documentation, API inspection, and exhaustive automated testing.
    """
    matrix: list[dict] = []
    idx = 1
    for src in ALL_STATES:
        for dst in ALL_STATES:
            is_self = src == dst
            allowed = (not is_self) and (dst in ALLOWED_TRANSITIONS.get(src, set()))
            if is_self:
                category = "self_transition_rejected"
                expected = "REJECT"
                note = "Self-transitions are rejected and logged without mutating state."
            elif allowed:
                if dst == RobotState.FAULT.value:
                    category = "fault_entry"
                elif src == RobotState.FAULT.value and dst == RobotState.RECOVERY.value:
                    category = "recovery_start"
                elif src == RobotState.RECOVERY.value and dst == RobotState.IDLE.value:
                    category = "recovery_complete"
                else:
                    category = "normal_cycle"
                expected = "ALLOW"
                note = (
                    "Allowed only after recovery validation passes."
                    if src == RobotState.RECOVERY.value and dst == RobotState.IDLE.value
                    else "Allowed by canonical state machine."
                )
            else:
                category = "invalid_transition_rejected"
                expected = "REJECT"
                note = "Disallowed by canonical state machine."

            matrix.append(
                {
                    "test_id": f"STM-{idx:03d}",
                    "from_state": src,
                    "to_state": dst,
                    "expected": expected,
                    "category": category,
                    "note": note,
                }
            )
            idx += 1
    return matrix


def is_safety_veto_active(db: Session) -> bool:
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    return bool(sim and sim.safety_veto_active)


def validate_and_apply_transition(
    db: Session,
    robot: Robot,
    target_state: str | RobotState,
    reason: str = "",
    recovery_validated: bool = False,
    event_type: str = "STATE_TRANSITION",
) -> RobotEvent:
    """
    Single centralized state-transition validator and applier.
    - Rejects self-transitions and logs the rejected attempt without changing state.
    - Rejects disallowed transitions and logs the rejected attempt without changing state.
    - Enforces recovery validation for Recovery -> Idle.
    - Enforces safety interlock & safety officer veto for movement/active operational transitions.
    - Records every accepted and rejected transition in RobotEvent.
    """
    target = target_state.value if isinstance(target_state, RobotState) else str(target_state)
    current = robot.status
    now = utcnow()

    def _reject(msg: str) -> None:
        ev = RobotEvent(
            robot_id=robot.id,
            previous_state=current,
            new_state=target,
            event_type="TRANSITION_REJECTED",
            accepted=False,
            timestamp=now,
            description=msg,
        )
        db.add(ev)
        db.flush()
        raise InvalidTransitionError(robot.id, current, target, msg)

    if target not in ALL_STATES:
        _reject(f"Unknown target state '{target}'.")

    # 1. Explicitly reject self-transitions
    if current == target:
        _reject("Self-transitions are not permitted; state unchanged.")

    # 2. Validate against canonical transition graph
    if target not in ALLOWED_TRANSITIONS.get(current, set()):
        _reject(f"Transition from {current} to {target} is not permitted by the state machine.")

    # 3. Recovery -> Idle requires validated recovery checks
    if current == RobotState.RECOVERY.value and target == RobotState.IDLE.value:
        if not recovery_validated:
            _reject("Recovery -> Idle requires passing recovery validation checks.")
        if not robot.is_online:
            _reject("Cannot complete recovery while robot is offline.")

    # 4. Safety interlock and Safety Officer veto check (never overridden by task/movement)
    if target in MOVEMENT_BLOCKED_BY_INTERLOCK_STATES:
        if robot.safety_interlock != SafetyInterlockState.CLEAR.value:
            _reject(
                f"Blocked by active safety interlock ({robot.safety_interlock}). "
                "Safety interlock takes priority over movement and task execution."
            )
        if is_safety_veto_active(db):
            _reject("Blocked by Safety Officer global veto.")

    if target == RobotState.ASSIGNED.value:
        if not robot.is_online:
            _reject("Cannot assign task to an offline robot.")
        if robot.safety_interlock != SafetyInterlockState.CLEAR.value:
            _reject(
                f"Cannot assign task while safety interlock is active ({robot.safety_interlock})."
            )

    # Apply validated transition
    robot.status = target
    robot.last_seen = now
    if target in {RobotState.IDLE.value, RobotState.FAULT.value, RobotState.RECOVERY.value}:
        robot.speed_mps = 0.0

    event = RobotEvent(
        robot_id=robot.id,
        previous_state=current,
        new_state=target,
        event_type=event_type,
        accepted=True,
        timestamp=now,
        description=reason or f"Transitioned {current} -> {target}",
    )
    db.add(event)
    db.flush()
    return event
