"""Pydantic request and response schemas for BinBot API."""
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class RobotCreateRequest(BaseModel):
    id: str = Field(..., min_length=3, max_length=24, pattern=r"^[A-Z0-9\-]+$")
    name: str = Field(..., min_length=2, max_length=64)
    current_node: str = "N-0-0"
    battery: float = Field(default=100.0, ge=0.0, le=100.0)
    is_active_in_sim: bool = True


class RobotActiveToggleRequest(BaseModel):
    is_active_in_sim: bool


class RobotTransitionRequest(BaseModel):
    target_state: str
    reason: str = ""
    recovery_validated: bool = False


class RobotFaultRequest(BaseModel):
    fault_type: str = Field(
        default="ROBOT_OFFLINE",
        description="One of ROBOT_OFFLINE, COMM_TIMEOUT, BATTERY_CRITICAL, MOTOR_FAILURE, INVALID_SENSOR_DATA, TASK_INTERRUPTION",
    )
    description: str = ""


class RobotRecoverRequest(BaseModel):
    verify_occupancy: bool = True
    restore_online: bool = True
    recharge_battery: bool = True
    recovery_checks_passed: bool = True
    operator_note: str = "Operator verified fault resolution and clearance"


class RobotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    status: str
    safety_interlock: str
    x_position: float
    y_position: float
    current_node: str
    target_node: str | None
    speed_mps: float
    battery: float
    current_task_id: str | None
    current_segment_id: str | None
    waiting_for_segment_id: str | None
    is_online: bool
    is_active_in_sim: bool
    last_seen: datetime
    created_at: datetime


class TaskCreateRequest(BaseModel):
    pickup_location: str = Field(..., min_length=2, max_length=32)
    delivery_location: str = Field(..., min_length=2, max_length=32)
    priority: int = Field(default=2, ge=1, le=5)
    picker_id: str | None = None


class TaskAssignRequest(BaseModel):
    preferred_robot_id: str | None = None


class TaskCancelRequest(BaseModel):
    reason: str = "Cancelled by operator"


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    pickup_location: str
    delivery_location: str
    priority: int
    status: str
    robot_id: str | None
    picker_id: str | None
    allocation_reason: str | None
    created_at: datetime
    started_at: datetime | None
    completed_at: datetime | None
    updated_at: datetime


class SegmentReserveRequest(BaseModel):
    robot_id: str
    additional_segment_ids: list[str] = Field(default_factory=list)


class SegmentReleaseRequest(BaseModel):
    robot_id: str
    verified_exit: bool = True


class SegmentReconcileRequest(BaseModel):
    operator_note: str = "Physical clearance confirmed by operator"


class AisleSegmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    start_node: str
    end_node: str
    reserved_by: str | None
    occupied_by: str | None
    status: str
    direction: str
    is_walkway_crossing: bool
    reserved_at: datetime | None
    updated_at: datetime


class ReservationAuditResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    segment_id: str
    robot_id: str | None
    action: str
    outcome: str
    reason: str
    timestamp: datetime


class PickerCreateRequest(BaseModel):
    id: str = Field(..., min_length=3, max_length=24, pattern=r"^[A-Z0-9\-]+$")
    name: str = Field(..., min_length=2, max_length=64)
    current_location: str = "W-01"
    status: str = "ACTIVE"


class PickerUpdateRequest(BaseModel):
    status: str | None = None
    current_location: str | None = None
    in_crossing_zone: bool | None = None


class PickerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    status: str
    current_location: str
    x_position: float
    y_position: float
    in_crossing_zone: bool
    updated_at: datetime


class HumanCrossingRequest(BaseModel):
    robot_id: str | None = None
    picker_ids: list[str] = Field(default_factory=lambda: ["HP-001"])
    walkway_id: str = "W-01"
    segment_id: str | None = None
    distance_mm: float = Field(default=400.0, gt=0.0, le=5000.0)
    simulated_delay_ms: float = Field(default=0.0, ge=0.0, le=2000.0)
    simulate_comm_failure: bool = False


class ClearCrossingRequest(BaseModel):
    walkway_id: str | None = None
    picker_id: str | None = None


class SafetyResetRequest(BaseModel):
    robot_id: str | None = None
    confirmed: bool = False
    clear_walkway_first: bool = False
    operator_note: str = "Controlled safety reset verified"


class SafetyVetoRequest(BaseModel):
    active: bool
    reason: str = ""


class SafetyEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    robot_id: str | None
    picker_id: str | None
    segment_id: str | None
    event_type: str
    distance_mm: float
    robot_speed_mps: float
    detection_timestamp: datetime
    stop_command_timestamp: datetime | None
    measured_latency_ms: float | None
    within_idealized_budget: bool | None
    interlock_state: str
    status: str
    description: str


class RobotEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    robot_id: str
    previous_state: str
    new_state: str
    event_type: str
    accepted: bool
    timestamp: datetime
    description: str


class FaultIncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    robot_id: str
    task_id: str | None
    fault_type: str
    status: str
    affected_segments_json: str
    occupancy_verified: bool
    recovery_action: str
    recovery_log_json: str
    created_at: datetime
    resolved_at: datetime | None


class SimulationConfigRequest(BaseModel):
    active_robot_limit: int | None = Field(default=None, ge=1, le=120)
    tick_interval_ms: int | None = Field(default=None, ge=200, le=5000)


class SimulationResetRequest(BaseModel):
    confirmed: bool = False


class SimulationStepRequest(BaseModel):
    steps: int = Field(default=1, ge=1, le=50)


class SimulationStatusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    is_running: bool
    is_paused: bool
    sim_time_seconds: float
    tick_count: int
    tick_interval_ms: int
    active_robot_limit: int
    safety_veto_active: bool
    last_updated_at: datetime


class GenericMessageResponse(BaseModel):
    ok: bool = True
    message: str
    data: Any = None
