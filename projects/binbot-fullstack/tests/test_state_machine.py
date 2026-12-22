"""Exhaustive 8x8 state-transition matrix, interlock, and assignment-exclusion tests."""
import json
from pathlib import Path

import pytest

from app.models import Robot, RobotEvent, RobotState, SafetyInterlockState
from app.services.safety_service import set_safety_officer_veto
from app.services.state_machine import (
    ALL_STATES,
    ALLOWED_TRANSITIONS,
    InvalidTransitionError,
    get_transition_matrix,
    validate_and_apply_transition,
)
from app.services.task_service import assign_task, create_task


MATRIX_PAIRS = get_transition_matrix()


@pytest.mark.parametrize("entry", MATRIX_PAIRS, ids=[e["test_id"] for e in MATRIX_PAIRS])
def test_exhaustive_state_transition_matrix(db_session, entry):
    """
    Tests every ordered pair (from_state, to_state) across all 8 states (64 pairs):
    - Every valid transition succeeds and logs an accepted RobotEvent.
    - Every invalid transition and every self-transition raises InvalidTransitionError,
      leaves Robot.status unchanged in DB, and logs an accepted=False RobotEvent.
    """
    src = entry["from_state"]
    dst = entry["to_state"]
    expected = entry["expected"]

    robot = db_session.query(Robot).filter(Robot.id == "RB-001").first()
    robot.status = src
    robot.is_online = True
    robot.safety_interlock = SafetyInterlockState.CLEAR.value
    db_session.commit()

    before_events = db_session.query(RobotEvent).filter(RobotEvent.robot_id == "RB-001").count()

    if expected == "ALLOW":
        recovery_ok = src == RobotState.RECOVERY.value and dst == RobotState.IDLE.value
        ev = validate_and_apply_transition(
            db_session, robot, dst, reason=f"Matrix test {entry['test_id']}", recovery_validated=recovery_ok
        )
        db_session.commit()
        db_session.refresh(robot)
        assert robot.status == dst
        assert ev.accepted is True
        assert ev.previous_state == src
        assert ev.new_state == dst
    else:
        with pytest.raises(InvalidTransitionError):
            validate_and_apply_transition(
                db_session, robot, dst, reason=f"Matrix test {entry['test_id']}", recovery_validated=True
            )
        db_session.commit()
        db_session.refresh(robot)
        # Assert NO unintended state mutation
        assert robot.status == src
        after_events = db_session.query(RobotEvent).filter(RobotEvent.robot_id == "RB-001").count()
        assert after_events == before_events + 1
        latest = (
            db_session.query(RobotEvent)
            .filter(RobotEvent.robot_id == "RB-001")
            .order_by(RobotEvent.id.desc())
            .first()
        )
        assert latest.accepted is False
        assert latest.event_type == "TRANSITION_REJECTED"


def test_recovery_without_validation_rejected(db_session):
    robot = db_session.query(Robot).filter(Robot.id == "RB-001").first()
    robot.status = RobotState.RECOVERY.value
    db_session.commit()

    with pytest.raises(InvalidTransitionError):
        validate_and_apply_transition(db_session, robot, RobotState.IDLE, recovery_validated=False)
    db_session.refresh(robot)
    assert robot.status == RobotState.RECOVERY.value


def test_movement_blocked_when_safety_interlock_active(db_session):
    robot = db_session.query(Robot).filter(Robot.id == "RB-001").first()
    robot.status = RobotState.ASSIGNED.value
    robot.safety_interlock = SafetyInterlockState.STOPPED.value
    db_session.commit()

    with pytest.raises(InvalidTransitionError, match="safety interlock"):
        validate_and_apply_transition(db_session, robot, RobotState.MOVING)
    db_session.refresh(robot)
    assert robot.status == RobotState.ASSIGNED.value


def test_movement_blocked_when_safety_veto_active(db_session):
    set_safety_officer_veto(db_session, True, "Test veto")
    robot = db_session.query(Robot).filter(Robot.id == "RB-001").first()
    robot.status = RobotState.ASSIGNED.value
    robot.safety_interlock = SafetyInterlockState.CLEAR.value
    db_session.commit()

    with pytest.raises(InvalidTransitionError, match="veto"):
        validate_and_apply_transition(db_session, robot, RobotState.MOVING)
    db_session.refresh(robot)
    assert robot.status == RobotState.ASSIGNED.value


def test_task_assignment_excludes_faulted_offline_and_stopped_robots(db_session):
    rb1 = db_session.query(Robot).filter(Robot.id == "RB-001").first()
    rb2 = db_session.query(Robot).filter(Robot.id == "RB-002").first()
    rb3 = db_session.query(Robot).filter(Robot.id == "RB-003").first()

    rb1.status = RobotState.FAULT.value
    rb2.is_online = False
    rb3.safety_interlock = SafetyInterlockState.STOPPED.value
    db_session.commit()

    task = create_task(db_session, "P-01", "D-01", priority=1)
    task, decision = assign_task(db_session, task.id)
    assert decision["allocated"] is False
    assert task.status == "queued"
    assert task.robot_id is None


def test_export_machine_readable_transition_matrix():
    """Verify matrix has all 64 ordered pairs and write machine-readable JSON artifact."""
    matrix = get_transition_matrix()
    assert len(matrix) == len(ALL_STATES) * len(ALL_STATES) == 64
    out_path = Path(__file__).resolve().parent / "state_transition_matrix.json"
    out_path.write_text(json.dumps({"states": ALL_STATES, "matrix": matrix}, indent=2), encoding="utf-8")
    assert out_path.exists()
