"""Task lifecycle management and deterministic, explainable robot task allocation."""
import json
import uuid

from sqlalchemy.orm import Session

from app.models import (
    AisleSegment,
    HumanPicker,
    Robot,
    RobotEvent,
    RobotState,
    SafetyInterlockState,
    SegmentStatus,
    Task,
    TaskStatus,
    utcnow,
)
from app.services.aisle_lock import release_segment
from app.services.state_machine import is_safety_veto_active, validate_and_apply_transition
from app.warehouse_layout import (
    DELIVERY_STATIONS,
    PICKUP_STATIONS,
    find_shortest_path,
    resolve_location_to_node,
)


ALLOWED_TASK_TRANSITIONS: dict[str, set[str]] = {
    TaskStatus.QUEUED.value: {TaskStatus.ASSIGNED.value, TaskStatus.CANCELLED.value},
    TaskStatus.ASSIGNED.value: {
        TaskStatus.IN_PROGRESS.value,
        TaskStatus.INTERRUPTED.value,
        TaskStatus.CANCELLED.value,
    },
    TaskStatus.IN_PROGRESS.value: {
        TaskStatus.COMPLETED.value,
        TaskStatus.INTERRUPTED.value,
        TaskStatus.CANCELLED.value,
    },
    TaskStatus.INTERRUPTED.value: {TaskStatus.ASSIGNED.value, TaskStatus.CANCELLED.value},
    TaskStatus.COMPLETED.value: set(),
    TaskStatus.CANCELLED.value: set(),
}


class TaskLifecycleError(Exception):
    """Raised when an invalid task lifecycle operation or allocation is attempted."""


def _next_task_id(db: Session) -> str:
    count = db.query(Task).count()
    for offset in range(1, 500):
        candidate = f"TSK-{count + offset:04d}"
        if not db.query(Task).filter(Task.id == candidate).first():
            return candidate
    return f"TSK-{uuid.uuid4().hex[:6].upper()}"


def create_task(
    db: Session,
    pickup_location: str,
    delivery_location: str,
    priority: int = 2,
    picker_id: str | None = None,
) -> Task:
    """Create a new picking task in 'queued' status after validating locations."""
    if pickup_location not in PICKUP_STATIONS:
        try:
            resolve_location_to_node(pickup_location)
        except ValueError as exc:
            raise TaskLifecycleError(f"Invalid pickup location '{pickup_location}'.") from exc
    if delivery_location not in DELIVERY_STATIONS:
        try:
            resolve_location_to_node(delivery_location)
        except ValueError as exc:
            raise TaskLifecycleError(f"Invalid delivery location '{delivery_location}'.") from exc
    if priority < 1 or priority > 5:
        raise TaskLifecycleError("Priority must be between 1 (highest) and 5 (lowest).")
    if picker_id:
        picker = db.query(HumanPicker).filter(HumanPicker.id == picker_id).first()
        if not picker:
            raise TaskLifecycleError(f"Picker '{picker_id}' not found.")

    now = utcnow()
    task = Task(
        id=_next_task_id(db),
        pickup_location=pickup_location,
        delivery_location=delivery_location,
        priority=priority,
        status=TaskStatus.QUEUED.value,
        robot_id=None,
        picker_id=picker_id,
        allocation_reason="Queued; awaiting deterministic robot allocation.",
        created_at=now,
        updated_at=now,
    )
    db.add(task)
    db.flush()
    return task


def _check_route_availability(db: Session, segment_ids: list[str]) -> tuple[bool, list[str]]:
    """Check whether route segments are free of reconciliation locks or human blocks."""
    if not segment_ids:
        return True, []
    segs = db.query(AisleSegment).filter(AisleSegment.id.in_(segment_ids)).all()
    blocked = [
        s.id
        for s in segs
        if s.status in {SegmentStatus.RECONCILIATION_REQUIRED.value, SegmentStatus.BLOCKED_BY_HUMAN.value}
    ]
    return len(blocked) == 0, sorted(blocked)


def assign_task(
    db: Session,
    task_id: str,
    preferred_robot_id: str | None = None,
    allow_reassignment: bool = False,
) -> tuple[Task, dict]:
    """
    Deterministic, explainable task allocation:
    1. Validate task status (queued, or interrupted when reassigning).
    2. Check global safety veto.
    3. Filter eligible idle, online, active, CLEAR-interlock, sufficient-battery robots.
    4. Compute deterministic shortest-path distance to pickup & check route safety.
    5. Select minimum-distance candidate (tie-broken by robot ID).
    6. Transition robot Idle -> Assigned via centralized state machine and record decision.
    """
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise TaskLifecycleError(f"Task {task_id} not found.")

    allowed_sources = {TaskStatus.QUEUED.value}
    if allow_reassignment:
        allowed_sources.add(TaskStatus.INTERRUPTED.value)

    if task.status not in allowed_sources:
        raise TaskLifecycleError(
            f"Task {task.id} in status '{task.status}' cannot be assigned "
            f"(allowed: {', '.join(sorted(allowed_sources))})."
        )

    if is_safety_veto_active(db):
        decision = {
            "allocated": False,
            "reason": "Safety Officer global veto is active; task remains queued.",
            "candidates_evaluated": [],
        }
        task.allocation_reason = json.dumps(decision)
        task.updated_at = utcnow()
        db.flush()
        raise TaskLifecycleError("Allocation blocked: Safety Officer global veto is active.")

    # If reassigning an interrupted task, verify no unresolved RECONCILIATION_REQUIRED segments on original robot
    if task.status == TaskStatus.INTERRUPTED.value and task.robot_id:
        unresolved = (
            db.query(AisleSegment)
            .filter(
                ((AisleSegment.reserved_by == task.robot_id) | (AisleSegment.occupied_by == task.robot_id)),
                AisleSegment.status == SegmentStatus.RECONCILIATION_REQUIRED.value,
            )
            .all()
        )
        if unresolved:
            seg_list = ", ".join(s.id for s in unresolved)
            raise TaskLifecycleError(
                f"Cannot reassign interrupted task {task.id}: previous robot {task.robot_id} "
                f"still has unreconciled segment(s) ({seg_list}). Reconcile reservations first."
            )

    # Gather candidate robots
    query = db.query(Robot).filter(Robot.is_active_in_sim.is_(True)).order_by(Robot.id.asc())
    if preferred_robot_id:
        query = db.query(Robot).filter(Robot.id == preferred_robot_id)

    all_candidates = query.all()
    if preferred_robot_id and not all_candidates:
        raise TaskLifecycleError(f"Preferred robot '{preferred_robot_id}' not found.")

    evaluated: list[dict] = []
    eligible: list[tuple[int, str, Robot, list[str], list[str]]] = []

    for r in all_candidates:
        exclusion_reasons: list[str] = []
        if not r.is_online:
            exclusion_reasons.append("offline")
        if r.status != RobotState.IDLE.value:
            exclusion_reasons.append(f"state={r.status}")
        if r.safety_interlock != SafetyInterlockState.CLEAR.value:
            exclusion_reasons.append(f"interlock={r.safety_interlock}")
        if r.current_task_id is not None:
            exclusion_reasons.append(f"busy_with={r.current_task_id}")
        if r.battery < 15.0:
            exclusion_reasons.append(f"battery_low={r.battery:.1f}%")

        if exclusion_reasons:
            evaluated.append({"robot_id": r.id, "eligible": False, "reasons": exclusion_reasons})
            continue

        pickup_nodes, pickup_segs = find_shortest_path(r.current_node, task.pickup_location)
        delivery_nodes, delivery_segs = find_shortest_path(task.pickup_location, task.delivery_location)
        route_ok, blocked_segs = _check_route_availability(db, pickup_segs + delivery_segs)

        if not route_ok:
            evaluated.append(
                {
                    "robot_id": r.id,
                    "eligible": False,
                    "reasons": [f"route_blocked_segments={blocked_segs}"],
                    "distance_to_pickup": len(pickup_segs),
                }
            )
            continue

        dist = len(pickup_segs)
        evaluated.append(
            {
                "robot_id": r.id,
                "eligible": True,
                "distance_to_pickup": dist,
                "total_route_segments": len(pickup_segs) + len(delivery_segs),
            }
        )
        eligible.append((dist, r.id, r, pickup_nodes, delivery_nodes))

    if not eligible:
        decision = {
            "allocated": False,
            "reason": "No eligible idle, online, safety-clear robot with clear route available.",
            "candidates_evaluated": evaluated,
        }
        task.allocation_reason = json.dumps(decision)
        task.updated_at = utcnow()
        db.flush()
        return task, decision

    # Deterministic selection: shortest path to pickup, then lexicographical robot ID
    eligible.sort(key=lambda item: (item[0], item[1]))
    best_dist, best_id, chosen_robot, pickup_nodes, _delivery_nodes = eligible[0]

    # Transition robot via centralized state machine
    validate_and_apply_transition(
        db,
        chosen_robot,
        RobotState.ASSIGNED,
        reason=f"Assigned task {task.id} ({task.pickup_location} -> {task.delivery_location}).",
        event_type="TASK_EVENT",
    )

    now = utcnow()
    chosen_robot.current_task_id = task.id
    chosen_robot.target_node = resolve_location_to_node(task.pickup_location)
    chosen_robot.route_json = json.dumps(pickup_nodes[1:])  # remaining nodes to reach pickup
    chosen_robot.waiting_for_segment_id = None

    decision = {
        "allocated": True,
        "selected_robot_id": best_id,
        "distance_to_pickup": best_dist,
        "policy": "deterministic_shortest_path_then_robot_id",
        "candidates_evaluated": evaluated,
    }
    task.robot_id = best_id
    task.status = TaskStatus.ASSIGNED.value
    task.allocation_reason = json.dumps(decision)
    task.updated_at = now
    db.flush()
    return task, decision


def start_task(db: Session, task_id: str) -> Task:
    """Start an assigned task: task assigned -> in_progress, robot Assigned -> Moving."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise TaskLifecycleError(f"Task {task_id} not found.")
    if task.status != TaskStatus.ASSIGNED.value:
        raise TaskLifecycleError(f"Task {task.id} cannot start from status '{task.status}'.")
    if not task.robot_id:
        raise TaskLifecycleError(f"Task {task.id} has no assigned robot.")

    robot = db.query(Robot).filter(Robot.id == task.robot_id).first()
    if not robot:
        raise TaskLifecycleError(f"Assigned robot {task.robot_id} not found.")

    validate_and_apply_transition(
        db,
        robot,
        RobotState.MOVING,
        reason=f"Started task {task.id}; moving toward pickup {task.pickup_location}.",
        event_type="TASK_EVENT",
    )

    now = utcnow()
    task.status = TaskStatus.IN_PROGRESS.value
    task.started_at = now
    task.updated_at = now
    robot.speed_mps = 1.5
    db.flush()
    return task


def complete_task(db: Session, task_id: str) -> Task:
    """
    Complete an in-progress task.
    Interrupted, queued, or cancelled tasks CANNOT be marked completed.
    Advances robot cleanly to Idle via centralized state machine if currently Delivering/in cycle.
    """
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise TaskLifecycleError(f"Task {task_id} not found.")
    if task.status != TaskStatus.IN_PROGRESS.value:
        raise TaskLifecycleError(
            f"Task {task.id} in status '{task.status}' cannot be completed; must be 'in_progress'."
        )

    robot = db.query(Robot).filter(Robot.id == task.robot_id).first() if task.robot_id else None
    if robot:
        if robot.status == RobotState.FAULT.value:
            raise TaskLifecycleError(f"Cannot complete task {task.id}: assigned robot {robot.id} is in Fault.")
        if robot.safety_interlock != SafetyInterlockState.CLEAR.value:
            raise TaskLifecycleError(
                f"Cannot complete task {task.id}: robot {robot.id} has active safety interlock ({robot.safety_interlock})."
            )
        # Walk remaining operational stages cleanly via centralized state machine
        stage_sequence = [
            RobotState.MOVING.value,
            RobotState.LIFTING.value,
            RobotState.TRANSPORTING.value,
            RobotState.DELIVERING.value,
            RobotState.IDLE.value,
        ]
        if robot.status in stage_sequence:
            idx = stage_sequence.index(robot.status)
            for nxt in stage_sequence[idx + 1:]:
                validate_and_apply_transition(
                    db,
                    robot,
                    nxt,
                    reason=f"Completing task {task.id} at {task.delivery_location}.",
                    event_type="TASK_EVENT",
                )
        if robot.current_segment_id:
            release_segment(db, robot.id, robot.current_segment_id, verified_exit=True)
        robot.current_task_id = None
        robot.target_node = None
        robot.route_json = "[]"
        robot.waiting_for_segment_id = None
        robot.speed_mps = 0.0

    now = utcnow()
    task.status = TaskStatus.COMPLETED.value
    task.completed_at = now
    task.updated_at = now
    db.flush()
    return task


def cancel_task(db: Session, task_id: str, reason: str = "Cancelled by operator") -> Task:
    """Cancel a queued, assigned, in_progress, or interrupted task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise TaskLifecycleError(f"Task {task_id} not found.")
    if TaskStatus.CANCELLED.value not in ALLOWED_TASK_TRANSITIONS.get(task.status, set()):
        raise TaskLifecycleError(f"Task {task.id} in status '{task.status}' cannot be cancelled.")

    robot = db.query(Robot).filter(Robot.id == task.robot_id).first() if task.robot_id else None
    if robot and robot.current_task_id == task.id:
        robot.current_task_id = None
        robot.target_node = None
        robot.route_json = "[]"
        robot.waiting_for_segment_id = None
        robot.speed_mps = 0.0
        # Release any reserved segment if robot is not physically faulted
        if robot.current_segment_id and robot.status != RobotState.FAULT.value:
            release_segment(db, robot.id, robot.current_segment_id, verified_exit=True)
        # If robot was Delivering, transition to Idle; otherwise record cancellation event
        if robot.status == RobotState.DELIVERING.value:
            validate_and_apply_transition(db, robot, RobotState.IDLE, reason=f"Task {task.id} cancelled.")
        elif robot.status in {
            RobotState.ASSIGNED.value,
            RobotState.MOVING.value,
            RobotState.LIFTING.value,
            RobotState.TRANSPORTING.value,
        }:
            # Safely park via Fault -> Recovery -> Idle or keep audit trail; to preserve strict state machine
            # without inventing undocumented transitions, walk or mark robot Idle only via valid cycle or
            # log task cancellation while robot returns to staging.
            db.add(
                RobotEvent(
                    robot_id=robot.id,
                    previous_state=robot.status,
                    new_state=robot.status,
                    event_type="TASK_EVENT",
                    accepted=True,
                    timestamp=utcnow(),
                    description=f"Task {task.id} cancelled: {reason}.",
                )
            )

    now = utcnow()
    task.status = TaskStatus.CANCELLED.value
    task.allocation_reason = f"Cancelled: {reason}"
    task.updated_at = now
    db.flush()
    return task


def reassign_task(db: Session, task_id: str, preferred_robot_id: str | None = None) -> tuple[Task, dict]:
    """Reassign an interrupted task to a new eligible robot after reconciliation checks."""
    return assign_task(db, task_id, preferred_robot_id=preferred_robot_id, allow_reassignment=True)
