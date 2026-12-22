"""SQLAlchemy ORM models for BinBot Warehouse Management System."""
from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class RobotState(str, Enum):
    IDLE = "Idle"
    ASSIGNED = "Assigned"
    MOVING = "Moving"
    LIFTING = "Lifting"
    TRANSPORTING = "Transporting"
    DELIVERING = "Delivering"
    FAULT = "Fault"
    RECOVERY = "Recovery"


class SafetyInterlockState(str, Enum):
    CLEAR = "CLEAR"
    STOP_REQUESTED = "STOP_REQUESTED"
    STOPPED = "STOPPED"
    RESET_PENDING = "RESET_PENDING"


class TaskStatus(str, Enum):
    QUEUED = "queued"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    INTERRUPTED = "interrupted"


class SegmentStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    RESERVED = "RESERVED"
    OCCUPIED = "OCCUPIED"
    RECONCILIATION_REQUIRED = "RECONCILIATION_REQUIRED"
    BLOCKED_BY_HUMAN = "BLOCKED_BY_HUMAN"


class FaultType(str, Enum):
    ROBOT_OFFLINE = "ROBOT_OFFLINE"
    COMM_TIMEOUT = "COMM_TIMEOUT"
    BATTERY_CRITICAL = "BATTERY_CRITICAL"
    MOTOR_FAILURE = "MOTOR_FAILURE"
    INVALID_SENSOR_DATA = "INVALID_SENSOR_DATA"
    TASK_INTERRUPTION = "TASK_INTERRUPTION"


class FaultStatus(str, Enum):
    OPEN = "OPEN"
    RECONCILING = "RECONCILING"
    RECOVERING = "RECOVERING"
    RESOLVED = "RESOLVED"


class PickerStatus(str, Enum):
    ACTIVE = "ACTIVE"
    CROSSING = "CROSSING"
    IDLE = "IDLE"
    OFF_DUTY = "OFF_DUTY"


class Robot(Base):
    __tablename__ = "robots"

    id: Mapped[str] = mapped_column(String(24), primary_key=True)
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default=RobotState.IDLE.value, index=True)
    safety_interlock: Mapped[str] = mapped_column(
        String(24), nullable=False, default=SafetyInterlockState.CLEAR.value, index=True
    )
    x_position: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    y_position: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    current_node: Mapped[str] = mapped_column(String(24), nullable=False, default="N-0-0")
    target_node: Mapped[str | None] = mapped_column(String(24), nullable=True)
    route_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    speed_mps: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    battery: Mapped[float] = mapped_column(Float, nullable=False, default=100.0)
    current_task_id: Mapped[str | None] = mapped_column(
        String(32), ForeignKey("tasks.id", ondelete="SET NULL", use_alter=True, name="fk_robot_current_task"), nullable=True
    )
    current_segment_id: Mapped[str | None] = mapped_column(
        String(24),
        ForeignKey("aisle_segments.id", ondelete="SET NULL", use_alter=True, name="fk_robot_current_segment"),
        nullable=True,
    )
    waiting_for_segment_id: Mapped[str | None] = mapped_column(String(24), nullable=True)
    phase_ticks_remaining: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_online: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    is_active_in_sim: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    last_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    events: Mapped[list["RobotEvent"]] = relationship(back_populates="robot", cascade="all, delete-orphan")
    faults: Mapped[list["FaultIncident"]] = relationship(back_populates="robot", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("battery >= 0.0 AND battery <= 100.0", name="ck_robot_battery_range"),
        CheckConstraint("speed_mps >= 0.0", name="ck_robot_speed_non_negative"),
    )


class HumanPicker(Base):
    __tablename__ = "human_pickers"

    id: Mapped[str] = mapped_column(String(24), primary_key=True)
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default=PickerStatus.ACTIVE.value, index=True)
    current_location: Mapped[str] = mapped_column(String(32), nullable=False, default="W-01")
    x_position: Mapped[float] = mapped_column(Float, nullable=False, default=3.0)
    y_position: Mapped[float] = mapped_column(Float, nullable=False, default=4.0)
    in_crossing_zone: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    pickup_location: Mapped[str] = mapped_column(String(32), nullable=False)
    delivery_location: Mapped[str] = mapped_column(String(32), nullable=False)
    priority: Mapped[int] = mapped_column(Integer, nullable=False, default=2, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default=TaskStatus.QUEUED.value, index=True)
    robot_id: Mapped[str | None] = mapped_column(String(24), ForeignKey("robots.id", ondelete="SET NULL"), nullable=True, index=True)
    picker_id: Mapped[str | None] = mapped_column(
        String(24), ForeignKey("human_pickers.id", ondelete="SET NULL"), nullable=True
    )
    allocation_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (
        CheckConstraint("priority >= 1 AND priority <= 5", name="ck_task_priority_range"),
    )


class AisleSegment(Base):
    __tablename__ = "aisle_segments"

    id: Mapped[str] = mapped_column(String(24), primary_key=True)
    start_node: Mapped[str] = mapped_column(String(24), nullable=False)
    end_node: Mapped[str] = mapped_column(String(24), nullable=False)
    reserved_by: Mapped[str | None] = mapped_column(String(24), ForeignKey("robots.id", ondelete="SET NULL"), nullable=True, index=True)
    occupied_by: Mapped[str | None] = mapped_column(String(24), ForeignKey("robots.id", ondelete="SET NULL"), nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default=SegmentStatus.AVAILABLE.value, index=True)
    direction: Mapped[str] = mapped_column(String(24), nullable=False, default="BIDIRECTIONAL")
    is_walkway_crossing: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    reserved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class ReservationAudit(Base):
    __tablename__ = "reservation_audits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    segment_id: Mapped[str] = mapped_column(String(24), ForeignKey("aisle_segments.id", ondelete="CASCADE"), nullable=False, index=True)
    robot_id: Mapped[str | None] = mapped_column(String(24), ForeignKey("robots.id", ondelete="SET NULL"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    outcome: Mapped[str] = mapped_column(String(24), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False, default="")
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)


class SafetyEvent(Base):
    __tablename__ = "safety_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    robot_id: Mapped[str | None] = mapped_column(String(24), ForeignKey("robots.id", ondelete="SET NULL"), nullable=True, index=True)
    picker_id: Mapped[str | None] = mapped_column(String(24), ForeignKey("human_pickers.id", ondelete="SET NULL"), nullable=True)
    segment_id: Mapped[str | None] = mapped_column(String(24), nullable=True)
    event_type: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    distance_mm: Mapped[float] = mapped_column(Float, nullable=False, default=400.0)
    robot_speed_mps: Mapped[float] = mapped_column(Float, nullable=False, default=1.5)
    detection_timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    stop_command_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    measured_latency_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    within_idealized_budget: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    interlock_state: Mapped[str] = mapped_column(String(24), nullable=False, default=SafetyInterlockState.STOPPED.value)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="STOPPED", index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")


class RobotEvent(Base):
    __tablename__ = "robot_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    robot_id: Mapped[str] = mapped_column(String(24), ForeignKey("robots.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_state: Mapped[str] = mapped_column(String(32), nullable=False)
    new_state: Mapped[str] = mapped_column(String(32), nullable=False)
    event_type: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    accepted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")

    robot: Mapped["Robot"] = relationship(back_populates="events")

    __table_args__ = (
        Index("ix_robot_events_robot_ts", "robot_id", "timestamp"),
    )


class FaultIncident(Base):
    __tablename__ = "fault_incidents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    robot_id: Mapped[str] = mapped_column(String(24), ForeignKey("robots.id", ondelete="CASCADE"), nullable=False, index=True)
    task_id: Mapped[str | None] = mapped_column(String(32), ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True, index=True)
    fault_type: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default=FaultStatus.OPEN.value, index=True)
    affected_segments_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    occupancy_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    recovery_action: Mapped[str] = mapped_column(Text, nullable=False, default="Pending inspection")
    recovery_log_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    robot: Mapped["Robot"] = relationship(back_populates="faults")


class SimulationState(Base):
    __tablename__ = "simulation_state"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    is_running: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_paused: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sim_time_seconds: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    tick_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    tick_interval_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=800)
    active_robot_limit: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    safety_veto_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
