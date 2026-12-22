"""Deterministic, controllable warehouse robotics simulation engine and demo scenarios."""
import json

from sqlalchemy.orm import Session

from app.models import (
    AisleSegment,
    FaultType,
    HumanPicker,
    Robot,
    RobotEvent,
    RobotState,
    SafetyInterlockState,
    SegmentStatus,
    SimulationState,
    Task,
    TaskStatus,
    utcnow,
)
from app.seed import seed_database
from app.services.aisle_lock import (
    enter_segment,
    release_segment,
    reserve_segment,
)
from app.services.fault_service import inject_fault
from app.services.safety_service import trigger_human_crossing
from app.services.state_machine import validate_and_apply_transition
from app.services.task_service import assign_task, complete_task, create_task, start_task
from app.warehouse_layout import (
    NODES,
    find_segment_between,
    find_shortest_path,
    resolve_location_to_node,
)


def _get_sim_state(db: Session) -> SimulationState:
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    if not sim:
        sim = SimulationState(id=1)
        db.add(sim)
        db.flush()
    return sim


def configure_active_robot_count(db: Session, count: int) -> dict:
    """Scale active simulation robots between 1 and 120."""
    clamped = max(1, min(120, count))
    sim = _get_sim_state(db)
    sim.active_robot_limit = clamped
    sim.last_updated_at = utcnow()

    robots = db.query(Robot).order_by(Robot.id.asc()).all()
    for idx, r in enumerate(robots, start=1):
        should_be_active = idx <= clamped
        if should_be_active:
            r.is_active_in_sim = True
        else:
            # Only deactivate idle robots with no active task/segment
            if r.status == RobotState.IDLE.value and r.current_task_id is None and r.current_segment_id is None:
                r.is_active_in_sim = False

    db.flush()
    active_now = db.query(Robot).filter(Robot.is_active_in_sim.is_(True)).count()
    return {"requested_limit": clamped, "active_simulation_robots": active_now}


def _check_human_on_segment(db: Session, segment_id: str) -> list[HumanPicker]:
    seg = db.query(AisleSegment).filter(AisleSegment.id == segment_id).first()
    if not seg or not seg.is_walkway_crossing:
        return []
    crossing_humans = db.query(HumanPicker).filter(HumanPicker.in_crossing_zone.is_(True)).all()
    if not crossing_humans:
        return []
    # Match humans whose walkway node matches start_node or end_node
    u_node = NODES.get(seg.start_node)
    v_node = NODES.get(seg.end_node)
    matched = []
    for h in crossing_humans:
        if (u_node and int(h.x_position) == u_node.x and int(h.y_position) == u_node.y) or (
            v_node and int(h.x_position) == v_node.x and int(h.y_position) == v_node.y
        ):
            matched.append(h)
    return matched


def step_simulation(db: Session, dt_seconds: float = 1.0) -> dict:
    """
    Execute one deterministic simulation tick:
    1. Advance sim_time_seconds and tick_count (paused ticks do not call this).
    2. If Safety Officer veto is active, halt all movement and return immediately.
    3. Deterministically assign queued tasks to eligible idle active robots.
    4. Advance each active, online, CLEAR-interlock robot by one step along its route,
       acquiring next aisle segment atomically, checking human crossings, and transitioning
       states strictly through the centralized state machine.
    """
    sim = _get_sim_state(db)
    now = utcnow()
    sim.tick_count += 1
    sim.sim_time_seconds = round(sim.sim_time_seconds + dt_seconds, 2)
    sim.last_updated_at = now

    actions: list[str] = []

    if sim.safety_veto_active:
        db.flush()
        return {
            "tick": sim.tick_count,
            "sim_time_seconds": sim.sim_time_seconds,
            "actions": ["Movement halted: Safety Officer global veto is active."],
        }

    # 1. Deterministically assign queued tasks (highest priority first, then oldest)
    queued_tasks = (
        db.query(Task)
        .filter(Task.status == TaskStatus.QUEUED.value)
        .order_by(Task.priority.asc(), Task.created_at.asc())
        .all()
    )
    for task in queued_tasks:
        _t, decision = assign_task(db, task.id)
        if decision.get("allocated"):
            actions.append(f"Assigned {task.id} -> {decision['selected_robot_id']}")

    # 2. Step each active robot in deterministic ID order
    active_robots = (
        db.query(Robot)
        .filter(Robot.is_active_in_sim.is_(True))
        .order_by(Robot.id.asc())
        .all()
    )

    for robot in active_robots:
        if not robot.is_online:
            robot.speed_mps = 0.0
            continue
        if robot.status in {RobotState.FAULT.value, RobotState.RECOVERY.value, RobotState.IDLE.value}:
            robot.speed_mps = 0.0
            continue
        if robot.safety_interlock != SafetyInterlockState.CLEAR.value:
            robot.speed_mps = 0.0
            actions.append(f"{robot.id} held by safety interlock ({robot.safety_interlock})")
            continue

        task = db.query(Task).filter(Task.id == robot.current_task_id).first() if robot.current_task_id else None

        # Assigned -> Moving
        if robot.status == RobotState.ASSIGNED.value:
            if task:
                start_task(db, task.id)
                actions.append(f"{robot.id} started {task.id} (Assigned -> Moving)")
            continue

        # Lifting -> Transporting
        if robot.status == RobotState.LIFTING.value:
            if robot.phase_ticks_remaining > 0:
                robot.phase_ticks_remaining -= 1
                continue
            if task:
                delivery_nodes, _segs = find_shortest_path(robot.current_node, task.delivery_location)
                robot.target_node = resolve_location_to_node(task.delivery_location)
                robot.route_json = json.dumps(delivery_nodes[1:])
                validate_and_apply_transition(
                    db,
                    robot,
                    RobotState.TRANSPORTING,
                    reason=f"Shelf lifted at {task.pickup_location}; transporting to {task.delivery_location}.",
                    event_type="TASK_EVENT",
                )
                robot.speed_mps = 1.5
                actions.append(f"{robot.id} Lifting -> Transporting to {task.delivery_location}")
            continue

        # Delivering -> Idle (Complete task)
        if robot.status == RobotState.DELIVERING.value:
            if robot.phase_ticks_remaining > 0:
                robot.phase_ticks_remaining -= 1
                continue
            if task:
                complete_task(db, task.id)
                actions.append(f"{robot.id} completed {task.id} (Delivering -> Idle)")
            continue

        # Moving or Transporting along route_json
        if robot.status in {RobotState.MOVING.value, RobotState.TRANSPORTING.value}:
            route: list[str] = json.loads(robot.route_json or "[]")
            if not route:
                # Reached destination node
                if robot.current_segment_id:
                    release_segment(db, robot.id, robot.current_segment_id, verified_exit=True)
                if robot.status == RobotState.MOVING.value:
                    validate_and_apply_transition(
                        db,
                        robot,
                        RobotState.LIFTING,
                        reason=f"Arrived at pickup {task.pickup_location if task else robot.current_node}; lifting shelf.",
                        event_type="TASK_EVENT",
                    )
                    robot.speed_mps = 0.0
                    robot.phase_ticks_remaining = 1
                    actions.append(f"{robot.id} arrived at pickup -> Lifting")
                else:
                    validate_and_apply_transition(
                        db,
                        robot,
                        RobotState.DELIVERING,
                        reason=f"Arrived at delivery {task.delivery_location if task else robot.current_node}; delivering shelf.",
                        event_type="TASK_EVENT",
                    )
                    robot.speed_mps = 0.0
                    robot.phase_ticks_remaining = 1
                    actions.append(f"{robot.id} arrived at delivery -> Delivering")
                continue

            next_node_id = route[0]
            seg_id = find_segment_between(robot.current_node, next_node_id)
            if not seg_id:
                # Recompute route if topology drift
                if robot.target_node:
                    re_nodes, _ = find_shortest_path(robot.current_node, robot.target_node)
                    robot.route_json = json.dumps(re_nodes[1:])
                continue

            # Safety check: human in crossing zone on next segment
            humans_on_seg = _check_human_on_segment(db, seg_id)
            if humans_on_seg:
                trigger_human_crossing(
                    db,
                    robot_id=robot.id,
                    picker_ids=[h.id for h in humans_on_seg],
                    walkway_id=humans_on_seg[0].current_location,
                    segment_id=seg_id,
                    distance_mm=400.0,
                )
                actions.append(f"SAFETY STOP: {robot.id} halted before crossing segment {seg_id}")
                continue

            # Request atomic reservation on next segment (if not already owned)
            seg_obj = db.query(AisleSegment).filter(AisleSegment.id == seg_id).first()
            already_owned = seg_obj and seg_obj.reserved_by == robot.id
            if not already_owned:
                res = reserve_segment(db, robot.id, seg_id)
                if not res.granted:
                    robot.waiting_for_segment_id = seg_id
                    robot.speed_mps = 0.0
                    actions.append(f"{robot.id} waiting for segment {seg_id} ({res.reason})")
                    continue

            # Reservation acquired -> enter new segment, release previous segment after verified exit
            prev_seg = robot.current_segment_id
            enter_segment(db, robot.id, seg_id)
            if prev_seg and prev_seg != seg_id:
                release_segment(db, robot.id, prev_seg, verified_exit=True)

            next_node = NODES[next_node_id]
            robot.current_node = next_node_id
            robot.x_position = float(next_node.x)
            robot.y_position = float(next_node.y)
            robot.waiting_for_segment_id = None
            robot.speed_mps = 1.5
            robot.battery = max(0.0, round(robot.battery - 0.15, 2))
            robot.route_json = json.dumps(route[1:])
            robot.last_seen = now
            actions.append(f"{robot.id} moved to {next_node_id} via {seg_id}")

    db.flush()
    return {
        "tick": sim.tick_count,
        "sim_time_seconds": sim.sim_time_seconds,
        "actions": actions,
    }


def run_demo_scenario(db: Session, scenario_id: int) -> dict:
    """
    Execute one of the 5 documented case-study demonstration scenarios deterministically:
    1: Normal Operation (3 robots assigned separate tasks and moving)
    2: Aisle Conflict (RB-001 reserves A-01, RB-002 requests A-01 and waits)
    3: Human Crossing (RB-001 approaches walkway, human crosses, emergency stop engaged)
    4: Robot Failure (RB-003 receives task, goes offline, task interrupted, reservations reconciled)
    5: Three-Robot Commissioning (conflict + fault + safety verification on RB-001..RB-003)
    """
    seed_database(db, force_reset=True)
    sim = _get_sim_state(db)
    sim.is_running = False
    sim.is_paused = True

    if scenario_id == 1:
        # Scenario 1: Normal Operation
        step_simulation(db)
        step_simulation(db)
        step_simulation(db)
        return {
            "scenario_id": 1,
            "name": "Normal Operation",
            "summary": "RB-001, RB-002, and RB-003 assigned separate picking tasks and actively navigating their routes.",
        }

    if scenario_id == 2:
        # Scenario 2: Aisle Conflict on A-01
        rb1 = db.query(Robot).filter(Robot.id == "RB-001").first()
        rb2 = db.query(Robot).filter(Robot.id == "RB-002").first()
        rb1.current_node, rb1.x_position, rb1.y_position = "N-0-0", 0.0, 0.0
        rb2.current_node, rb2.x_position, rb2.y_position = "N-1-0", 1.0, 0.0
        db.flush()
        res1 = reserve_segment(db, "RB-001", "A-01")
        enter_segment(db, "RB-001", "A-01")
        res2 = reserve_segment(db, "RB-002", "A-01")
        rb2.waiting_for_segment_id = "A-01"
        db.flush()
        return {
            "scenario_id": 2,
            "name": "Aisle Conflict (A-01)",
            "summary": (
                f"RB-001 acquired A-01 (granted={res1.granted}); "
                f"RB-002 requested A-01 (granted={res2.granted}, reason='{res2.reason}') and is waiting safely."
            ),
        }

    if scenario_id == 3:
        # Scenario 3: Human Crossing Emergency Stop
        rb1 = db.query(Robot).filter(Robot.id == "RB-001").first()
        rb1.current_node, rb1.x_position, rb1.y_position = "N-3-3", 3.0, 3.0
        db.flush()
        t = create_task(db, "P-01", "D-02", priority=1, picker_id="HP-001")
        assign_task(db, t.id, preferred_robot_id="RB-001")
        start_task(db, t.id)
        events = trigger_human_crossing(
            db,
            robot_id="RB-001",
            picker_ids=["HP-001"],
            walkway_id="W-01",
            segment_id="V-10",
            distance_mm=400.0,
        )
        ev = events[0]
        return {
            "scenario_id": 3,
            "name": "Human Crossing Emergency Stop",
            "summary": (
                f"HP-001 entered walkway W-01; RB-001 safety interlock set to {ev.interlock_state} "
                f"(detection_to_stop_command_latency={ev.measured_latency_ms} ms; operational state '{rb1.status}' preserved)."
            ),
        }

    if scenario_id == 4:
        # Scenario 4: Robot Failure & Safe Task Interruption
        t = create_task(db, "P-03", "D-03", priority=1, picker_id="HP-003")
        assign_task(db, t.id, preferred_robot_id="RB-003")
        start_task(db, t.id)
        reserve_segment(db, "RB-003", "A-07")
        enter_segment(db, "RB-003", "A-07")
        incident, rec = inject_fault(
            db,
            robot_id="RB-003",
            fault_type=FaultType.ROBOT_OFFLINE,
            description="Scenario 4: RB-003 went offline mid-task on A-07.",
        )
        return {
            "scenario_id": 4,
            "name": "Robot Failure & Reservation Reconciliation",
            "summary": (
                f"RB-003 faulted ({incident.fault_type}); task {t.id} interrupted; "
                f"segment(s) pending reconciliation: {rec['reconciliation_required_segments']}."
            ),
        }

    if scenario_id == 5:
        # Scenario 5: Three-Robot Commissioning Trial
        step_simulation(db)
        step_simulation(db)
        # Create conflict on A-01 and fault on RB-003
        reserve_segment(db, "RB-001", "A-01")
        res_conflict = reserve_segment(db, "RB-002", "A-01")
        if not res_conflict.granted:
            rb2 = db.query(Robot).filter(Robot.id == "RB-002").first()
            rb2.waiting_for_segment_id = "A-01"
        incident, _rec = inject_fault(
            db,
            robot_id="RB-003",
            fault_type=FaultType.COMM_TIMEOUT,
            description="Scenario 5 commissioning fault injection on RB-003.",
        )
        return {
            "scenario_id": 5,
            "name": "Three-Robot Commissioning Verification",
            "summary": (
                f"3-robot commissioning active (RB-001..RB-003). Aisle conflict verified on A-01; "
                f"fault #{incident.id} injected on RB-003 for safe reconciliation before scaling fleet."
            ),
        }

    raise ValueError(f"Unknown scenario_id '{scenario_id}'. Valid scenarios are 1..5.")
