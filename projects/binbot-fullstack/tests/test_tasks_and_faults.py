"""Task lifecycle, deterministic allocation, fault injection, and safe recovery tests."""
import pytest

from app.models import FaultType, Robot, RobotState, Task, TaskStatus
from app.services.aisle_lock import clear_reconciled_segment, enter_segment, reserve_segment
from app.services.fault_service import inject_fault, recover_robot
from app.services.task_service import (
    TaskLifecycleError,
    assign_task,
    cancel_task,
    complete_task,
    create_task,
    reassign_task,
    start_task,
)


def test_full_task_lifecycle_create_assign_start_complete(db_session):
    task = create_task(db_session, "P-01", "D-01", priority=1, picker_id="HP-001")
    assert task.status == TaskStatus.QUEUED.value

    task, decision = assign_task(db_session, task.id)
    assert decision["allocated"] is True
    assert task.status == TaskStatus.ASSIGNED.value
    assert task.robot_id == "RB-001"  # RB-001 at N-0-0 is closest to P-01 (N-1-0)

    task = start_task(db_session, task.id)
    assert task.status == TaskStatus.IN_PROGRESS.value
    assert task.started_at is not None

    task = complete_task(db_session, task.id)
    assert task.status == TaskStatus.COMPLETED.value
    assert task.completed_at is not None

    rb1 = db_session.query(Robot).filter(Robot.id == "RB-001").first()
    assert rb1.status == RobotState.IDLE.value
    assert rb1.current_task_id is None


def test_cancel_task_lifecycle(db_session):
    task = create_task(db_session, "P-02", "D-02", priority=3)
    task = cancel_task(db_session, task.id, reason="Order cancelled")
    assert task.status == TaskStatus.CANCELLED.value

    with pytest.raises(TaskLifecycleError):
        assign_task(db_session, task.id)


def test_fault_interrupts_task_and_requires_reconciliation_before_reassignment(db_session):
    task = create_task(db_session, "P-03", "D-03", priority=1)
    assign_task(db_session, task.id, preferred_robot_id="RB-003")
    start_task(db_session, task.id)

    reserve_segment(db_session, "RB-003", "A-07")
    enter_segment(db_session, "RB-003", "A-07")

    incident, rec = inject_fault(db_session, "RB-003", FaultType.ROBOT_OFFLINE, "Power lost")
    assert incident.task_id == task.id
    assert "A-07" in rec["reconciliation_required_segments"]

    db_session.refresh(task)
    assert task.status == TaskStatus.INTERRUPTED.value

    # Interrupted task must NEVER be marked completed directly
    with pytest.raises(TaskLifecycleError):
        complete_task(db_session, task.id)

    # Reassignment blocked while A-07 is unreconciled
    with pytest.raises(TaskLifecycleError, match="unreconciled"):
        reassign_task(db_session, task.id)

    # Reconcile segment A-07 -> reassignment to another eligible robot succeeds
    clear_reconciled_segment(db_session, "A-07")
    task, decision = reassign_task(db_session, task.id)
    assert decision["allocated"] is True
    assert task.status == TaskStatus.ASSIGNED.value
    assert task.robot_id in {"RB-001", "RB-002"}

    # Recover RB-003 -> Fault -> Recovery -> Idle
    rec_res = recover_robot(db_session, "RB-003")
    assert rec_res["recovered"] is True
    rb3 = db_session.query(Robot).filter(Robot.id == "RB-003").first()
    assert rb3.status == RobotState.IDLE.value
    assert rb3.is_online is True


def test_all_six_fault_types_and_failed_recovery_path(db_session):
    for ft in FaultType:
        rb = db_session.query(Robot).filter(Robot.id == "RB-002").first()
        if rb.status == RobotState.FAULT.value:
            recover_robot(db_session, "RB-002")
        inc, _ = inject_fault(db_session, "RB-002", ft, f"Testing {ft.value}")
        assert inc.fault_type == ft.value
        assert rb.status == RobotState.FAULT.value

    # Failed recovery check returns robot to Fault
    fail_res = recover_robot(db_session, "RB-002", recovery_checks_passed=False)
    assert fail_res["recovered"] is False
    rb2 = db_session.query(Robot).filter(Robot.id == "RB-002").first()
    assert rb2.status == RobotState.FAULT.value
