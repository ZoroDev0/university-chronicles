"""Human safety centre, safety interlock separation, latency budget, and reset tests."""
import pytest

from app.config import settings
from app.models import FaultType, HumanPicker, Robot, RobotState, SafetyInterlockState
from app.services.aisle_lock import reserve_segment
from app.services.fault_service import inject_fault
from app.services.safety_service import (
    SafetyOperationError,
    clear_crossing_zone,
    get_safety_parameters,
    reset_safety_interlock,
    set_safety_officer_veto,
    trigger_human_crossing,
)
from app.services.task_service import assign_task, create_task, start_task


def test_idealized_safety_budget_calculation():
    params = get_safety_parameters()
    assert params["robot_speed_mps"] == 1.5
    assert params["separation_mm"] == 400.0
    assert params["idealized_response_budget_ms"] == pytest.approx(266.67, abs=0.01)
    assert params["metric_label"] == "detection_to_stop_command_latency"


def test_human_crossing_moving_robot_preserves_state_and_measures_latency(db_session):
    task = create_task(db_session, "P-01", "D-01", priority=1)
    assign_task(db_session, task.id, preferred_robot_id="RB-001")
    start_task(db_session, task.id)

    events = trigger_human_crossing(
        db_session,
        robot_id="RB-001",
        picker_ids=["HP-001"],
        walkway_id="W-01",
        distance_mm=400.0,
    )
    assert len(events) == 1
    ev = events[0]
    assert ev.measured_latency_ms is not None
    assert ev.measured_latency_ms <= settings.idealized_stop_budget_ms
    assert ev.within_idealized_budget is True
    assert ev.interlock_state == SafetyInterlockState.STOPPED.value

    rb1 = db_session.query(Robot).filter(Robot.id == "RB-001").first()
    # Operational state preserved, interlock is separate!
    assert rb1.status == RobotState.MOVING.value
    assert rb1.safety_interlock == SafetyInterlockState.STOPPED.value
    assert rb1.speed_mps == 0.0


def test_human_crossing_near_reserved_aisle_and_multiple_humans(db_session):
    assert reserve_segment(db_session, "RB-001", "A-21").granted is True
    events = trigger_human_crossing(
        db_session,
        robot_id="RB-001",
        picker_ids=["HP-001", "HP-002", "HP-003"],
        walkway_id="W-01",
        segment_id="A-21",
    )
    assert len(events) == 1
    assert "HP-001, HP-002, HP-003" in events[0].description
    crossing_count = db_session.query(HumanPicker).filter(HumanPicker.in_crossing_zone.is_(True)).count()
    assert crossing_count == 3


def test_delayed_detection_exceeds_idealized_budget(db_session):
    events = trigger_human_crossing(
        db_session,
        robot_id="RB-001",
        picker_ids=["HP-001"],
        walkway_id="W-01",
        simulated_delay_ms=320.0,
    )
    ev = events[0]
    assert ev.event_type == "DELAYED_DETECTION"
    assert ev.measured_latency_ms >= 320.0
    assert ev.within_idealized_budget is False


def test_comm_failure_during_crossing_triggers_failsafe_fault(db_session):
    events = trigger_human_crossing(
        db_session,
        robot_id="RB-002",
        picker_ids=["HP-002"],
        walkway_id="W-02",
        simulate_comm_failure=True,
    )
    ev = events[0]
    assert ev.event_type == "COMM_FAILURE_CROSSING"
    assert ev.status == "FAILED_COMM"
    rb2 = db_session.query(Robot).filter(Robot.id == "RB-002").first()
    assert rb2.status == RobotState.FAULT.value
    assert rb2.is_online is False
    assert rb2.safety_interlock == SafetyInterlockState.STOP_REQUESTED.value


def test_robot_already_stopped_and_controlled_reset_workflow(db_session):
    # Robot starts Idle (stopped)
    events = trigger_human_crossing(db_session, robot_id="RB-001", picker_ids=["HP-001"], walkway_id="W-01")
    assert "already stopped" in events[0].description.lower()

    # Reset must fail while human is still in crossing zone
    with pytest.raises(SafetyOperationError, match="still in crossing zone"):
        reset_safety_interlock(db_session, robot_id="RB-001", confirmed=True)

    # Clear crossing zone -> RB-001 becomes RESET_PENDING
    clear_res = clear_crossing_zone(db_session)
    assert clear_res["remaining_humans_in_crossing"] == 0
    rb1 = db_session.query(Robot).filter(Robot.id == "RB-001").first()
    assert rb1.safety_interlock == SafetyInterlockState.RESET_PENDING.value

    # Reset without confirmation fails
    with pytest.raises(SafetyOperationError, match="confirmation"):
        reset_safety_interlock(db_session, robot_id="RB-001", confirmed=False)

    # Confirmed reset succeeds
    res = reset_safety_interlock(db_session, robot_id="RB-001", confirmed=True)
    assert "RB-001" in res["reset_robots"]
    db_session.refresh(rb1)
    assert rb1.safety_interlock == SafetyInterlockState.CLEAR.value


def test_safety_reset_never_clears_unresolved_hardware_fault(db_session):
    inject_fault(db_session, "RB-003", FaultType.MOTOR_FAILURE, "Motor fault")
    rb3 = db_session.query(Robot).filter(Robot.id == "RB-003").first()
    rb3.safety_interlock = SafetyInterlockState.STOPPED.value
    db_session.commit()

    res = reset_safety_interlock(db_session, robot_id="RB-003", confirmed=True)
    assert "RB-003" in res["skipped_faulted_robots"]
    db_session.refresh(rb3)
    assert rb3.status == RobotState.FAULT.value


def test_safety_officer_veto_blocks_reset_until_lifted(db_session):
    set_safety_officer_veto(db_session, True, "Emergency floor audit")
    with pytest.raises(SafetyOperationError, match="veto"):
        reset_safety_interlock(db_session, confirmed=True)
    set_safety_officer_veto(db_session, False, "Audit complete")
    res = reset_safety_interlock(db_session, confirmed=True)
    assert len(res["reset_robots"]) >= 3
