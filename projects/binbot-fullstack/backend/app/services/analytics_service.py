"""Real database-derived analytics and operational KPI computation."""
from collections import Counter

from sqlalchemy.orm import Session

from app.config import settings
from app.models import (
    AisleSegment,
    FaultIncident,
    HumanPicker,
    Robot,
    RobotEvent,
    RobotState,
    SafetyEvent,
    SafetyInterlockState,
    SegmentStatus,
    SimulationState,
    Task,
    TaskStatus,
)


def compute_overview_and_analytics(db: Session) -> dict:
    """
    Derive all dashboard KPIs, charts, and analytics exclusively from persisted DB records.
    Distinguishes zero, unavailable, and not-yet-measured values.
    Never fakes actual throughput as 900 picks/hour.
    """
    sim = db.query(SimulationState).filter(SimulationState.id == 1).first()
    sim_time_sec = sim.sim_time_seconds if sim else 0.0

    robots = db.query(Robot).all()
    active_robots = [r for r in robots if r.is_active_in_sim]
    tasks = db.query(Task).all()
    segments = db.query(AisleSegment).all()
    pickers_count = db.query(HumanPicker).count()
    safety_events = db.query(SafetyEvent).order_by(SafetyEvent.detection_timestamp.desc()).all()
    faults = db.query(FaultIncident).all()
    recent_events = db.query(RobotEvent).order_by(RobotEvent.timestamp.desc()).limit(20).all()

    total_robots = len(robots)
    active_sim_robots = len(active_robots)

    # Robot state counts (both full fleet and active simulation fleet)
    state_counts_all = Counter(r.status for r in robots)
    state_counts_active = Counter(r.status for r in active_robots)

    idle_robots = state_counts_active.get(RobotState.IDLE.value, 0)
    moving_robots = (
        state_counts_active.get(RobotState.MOVING.value, 0)
        + state_counts_active.get(RobotState.TRANSPORTING.value, 0)
    )
    working_robots = sum(
        1
        for r in active_robots
        if r.status
        in {
            RobotState.ASSIGNED.value,
            RobotState.MOVING.value,
            RobotState.LIFTING.value,
            RobotState.TRANSPORTING.value,
            RobotState.DELIVERING.value,
        }
    )
    faulted_robots = state_counts_all.get(RobotState.FAULT.value, 0)
    emergency_stops = sum(
        1
        for r in robots
        if r.safety_interlock
        in {
            SafetyInterlockState.STOPPED.value,
            SafetyInterlockState.STOP_REQUESTED.value,
        }
    )
    online_healthy = sum(
        1 for r in active_robots if r.is_online and r.status != RobotState.FAULT.value
    )

    # Task counts
    completed_tasks = [t for t in tasks if t.status == TaskStatus.COMPLETED.value]
    pending_tasks = [t for t in tasks if t.status == TaskStatus.QUEUED.value]
    active_tasks = [
        t for t in tasks if t.status in {TaskStatus.ASSIGNED.value, TaskStatus.IN_PROGRESS.value}
    ]
    interrupted_tasks = [t for t in tasks if t.status == TaskStatus.INTERRUPTED.value]
    cancelled_tasks = [t for t in tasks if t.status == TaskStatus.CANCELLED.value]

    completed_picks = len(completed_tasks)
    pending_picks = len(pending_tasks)

    # Actual picks/hour: computed strictly from completed picks and active (non-paused) sim_time_seconds
    if sim_time_sec > 0:
        actual_picks_per_hour: float | None = round(completed_picks / (sim_time_sec / 3600.0), 2)
        throughput_status = "measured"
    else:
        actual_picks_per_hour = None
        throughput_status = "not_yet_measured"

    # Average task duration (seconds) across completed tasks with both started_at and completed_at
    durations = [
        max(0.0, (t.completed_at - t.started_at).total_seconds())
        for t in completed_tasks
        if t.started_at and t.completed_at
    ]
    avg_task_duration_sec: float | None = (
        round(sum(durations) / len(durations), 2) if durations else None
    )

    # Aisle utilization: percentage of segments currently reserved, occupied, or pending reconciliation
    total_segments = len(segments)
    busy_segments = sum(
        1 for s in segments if s.status != SegmentStatus.AVAILABLE.value
    )
    aisle_utilization_pct = (
        round((busy_segments / total_segments) * 100.0, 2) if total_segments > 0 else 0.0
    )

    # Active robot utilization & availability
    robot_utilization_pct = (
        round((working_robots / active_sim_robots) * 100.0, 2) if active_sim_robots > 0 else 0.0
    )
    robot_availability_pct = (
        round((online_healthy / active_sim_robots) * 100.0, 2) if active_sim_robots > 0 else 0.0
    )

    # State distribution chart data (active fleet)
    robot_state_distribution = [
        {
            "state": st.value,
            "active_count": state_counts_active.get(st.value, 0),
            "fleet_count": state_counts_all.get(st.value, 0),
        }
        for st in RobotState
    ]

    # Safety incident breakdown chart data
    safety_type_counts = Counter(ev.event_type for ev in safety_events)
    safety_incident_chart = [
        {"event_type": etype, "count": cnt}
        for etype, cnt in sorted(safety_type_counts.items())
    ]

    # Picking performance series grouped by completion order / minute buckets from real completed tasks
    bucket_counts: dict[str, int] = {}
    for t in sorted(completed_tasks, key=lambda x: x.completed_at or x.created_at):
        ts = t.completed_at or t.created_at
        label = ts.strftime("%H:%M")
        bucket_counts[label] = bucket_counts.get(label, 0) + 1
    hourly_picking_chart = [
        {
            "bucket": bucket,
            "completed_picks": count,
            "target_per_hour": settings.case_study_target_picks_per_hour,
        }
        for bucket, count in bucket_counts.items()
    ]

    # Latency stats from real safety events with measured_latency_ms
    latencies = [
        ev.measured_latency_ms
        for ev in safety_events
        if ev.measured_latency_ms is not None and ev.event_type in {"HUMAN_CROSSING", "DELAYED_DETECTION"}
    ]
    avg_stop_latency_ms = round(sum(latencies) / len(latencies), 3) if latencies else None
    max_stop_latency_ms = round(max(latencies), 3) if latencies else None

    return {
        "fleet": {
            "total_robots": total_robots,
            "active_simulation_robots": active_sim_robots,
            "human_pickers": pickers_count,
            "idle_robots": idle_robots,
            "moving_robots": moving_robots,
            "working_robots": working_robots,
            "faulted_robots": faulted_robots,
            "emergency_stops": emergency_stops,
            "robot_utilization_pct": robot_utilization_pct,
            "robot_availability_pct": robot_availability_pct,
        },
        "tasks": {
            "total_tasks": len(tasks),
            "completed_picks": completed_picks,
            "pending_picks": pending_picks,
            "active_tasks": len(active_tasks),
            "interrupted_tasks": len(interrupted_tasks),
            "cancelled_tasks": len(cancelled_tasks),
            "average_task_duration_seconds": avg_task_duration_sec,
        },
        "throughput": {
            "actual_picks_per_hour": actual_picks_per_hour,
            "target_picks_per_hour": settings.case_study_target_picks_per_hour,
            "status": throughput_status,
            "measured_sim_time_seconds": round(sim_time_sec, 2),
            "paused_time_excluded": True,
        },
        "warehouse": {
            "total_segments": total_segments,
            "busy_segments": busy_segments,
            "aisle_utilization_pct": aisle_utilization_pct,
        },
        "safety_and_faults": {
            "safety_event_count": len(safety_events),
            "robot_fault_count": len(faults),
            "open_fault_count": sum(1 for f in faults if f.status != "RESOLVED"),
            "avg_detection_to_stop_command_latency_ms": avg_stop_latency_ms,
            "max_detection_to_stop_command_latency_ms": max_stop_latency_ms,
            "idealized_response_budget_ms": settings.idealized_stop_budget_ms,
            "safety_veto_active": bool(sim and sim.safety_veto_active),
        },
        "charts": {
            "robot_state_distribution": robot_state_distribution,
            "hourly_picking_performance": hourly_picking_chart,
            "safety_incidents": safety_incident_chart,
        },
        "recent_activity": [
            {
                "id": ev.id,
                "robot_id": ev.robot_id,
                "previous_state": ev.previous_state,
                "new_state": ev.new_state,
                "event_type": ev.event_type,
                "accepted": ev.accepted,
                "timestamp": ev.timestamp.isoformat(),
                "description": ev.description,
            }
            for ev in recent_events
        ],
        "metric_definitions": {
            "actual_picks_per_hour": "completed_picks / (sim_time_seconds / 3600); excludes paused simulation time; null until sim_time_seconds > 0.",
            "target_picks_per_hour": "Case-study objective (900 picks/hour); never overrides safety constraints.",
            "robot_utilization_pct": "(working active robots / active simulation robots) * 100.",
            "robot_availability_pct": "(online non-faulted active robots / active simulation robots) * 100.",
            "aisle_utilization_pct": "(non-available segments / total segments) * 100.",
            "average_task_duration_seconds": "Mean (completed_at - started_at) over completed tasks; null if 0 completed tasks.",
        },
    }
