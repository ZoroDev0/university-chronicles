export type RobotState =
  | 'Idle'
  | 'Assigned'
  | 'Moving'
  | 'Lifting'
  | 'Transporting'
  | 'Delivering'
  | 'Fault'
  | 'Recovery'

export type SafetyInterlockState = 'CLEAR' | 'STOP_REQUESTED' | 'STOPPED' | 'RESET_PENDING'

export type TaskStatus =
  | 'queued'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'interrupted'

export interface Robot {
  id: string
  name: string
  status: RobotState
  safety_interlock: SafetyInterlockState
  x_position: number
  y_position: number
  current_node: string
  target_node: string | null
  speed_mps: number
  battery: number
  current_task_id: string | null
  current_segment_id: string | null
  waiting_for_segment_id: string | null
  is_online: boolean
  is_active_in_sim: boolean
  last_seen: string
  created_at: string
}

export interface Task {
  id: string
  pickup_location: string
  delivery_location: string
  priority: number
  status: TaskStatus
  robot_id: string | null
  picker_id: string | null
  allocation_reason: string | null
  created_at: string
  started_at: string | null
  completed_at: string | null
  updated_at: string
}

export interface AisleSegment {
  id: string
  start_node: string
  end_node: string
  reserved_by: string | null
  occupied_by: string | null
  status: 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'RECONCILIATION_REQUIRED' | 'BLOCKED_BY_HUMAN'
  direction: string
  is_walkway_crossing: boolean
  reserved_at: string | null
  updated_at: string
}

export interface HumanPicker {
  id: string
  name: string
  status: string
  current_location: string
  x_position: number
  y_position: number
  in_crossing_zone: boolean
  updated_at: string
}

export interface SafetyEvent {
  id: number
  robot_id: string | null
  picker_id: string | null
  segment_id: string | null
  event_type: string
  distance_mm: number
  robot_speed_mps: number
  detection_timestamp: string
  stop_command_timestamp: string | null
  measured_latency_ms: number | null
  within_idealized_budget: boolean | null
  interlock_state: string
  status: string
  description: string
}

export interface RobotEvent {
  id: number
  robot_id: string
  previous_state: string
  new_state: string
  event_type: string
  accepted: boolean
  timestamp: string
  description: string
}

export interface ReservationAudit {
  id: number
  segment_id: string
  robot_id: string | null
  action: string
  outcome: string
  reason: string
  timestamp: string
}

export interface FaultIncident {
  id: number
  robot_id: string
  task_id: string | null
  fault_type: string
  status: 'OPEN' | 'RECONCILING' | 'RECOVERING' | 'RESOLVED'
  affected_segments_json: string
  occupancy_verified: boolean
  recovery_action: string
  recovery_log_json: string
  created_at: string
  resolved_at: string | null
}

export interface SimulationStatus {
  is_running: boolean
  is_paused: boolean
  sim_time_seconds: number
  tick_count: number
  tick_interval_ms: number
  active_robot_limit: number
  safety_veto_active: boolean
  last_updated_at: string
}

export interface WarehouseMapData {
  grid_width: number
  grid_height: number
  nodes: { id: string; x: number; y: number; kind: string }[]
  racks: { id: string; x: number; y: number; width: number; height: number }[]
  pickup_stations: { id: string; label: string; node_id: string; x: number; y: number }[]
  delivery_stations: { id: string; label: string; node_id: string; x: number; y: number }[]
  walkways: { id: string; label: string; node_id: string; x: number; y: number }[]
  segments: AisleSegment[]
  active_robots: Robot[]
  visible_pickers: HumanPicker[]
}

export interface OverviewData {
  fleet: {
    total_robots: number
    active_simulation_robots: number
    human_pickers: number
    idle_robots: number
    moving_robots: number
    working_robots: number
    faulted_robots: number
    emergency_stops: number
    robot_utilization_pct: number
    robot_availability_pct: number
  }
  tasks: {
    total_tasks: number
    completed_picks: number
    pending_picks: number
    active_tasks: number
    interrupted_tasks: number
    cancelled_tasks: number
    average_task_duration_seconds: number | null
  }
  throughput: {
    actual_picks_per_hour: number | null
    target_picks_per_hour: number
    status: 'measured' | 'not_yet_measured'
    measured_sim_time_seconds: number
    paused_time_excluded: boolean
  }
  warehouse: {
    total_segments: number
    busy_segments: number
    aisle_utilization_pct: number
  }
  safety_and_faults: {
    safety_event_count: number
    robot_fault_count: number
    open_fault_count: number
    avg_detection_to_stop_command_latency_ms: number | null
    max_detection_to_stop_command_latency_ms: number | null
    idealized_response_budget_ms: number
    safety_veto_active: boolean
  }
  charts: {
    robot_state_distribution: { state: string; active_count: number; fleet_count: number }[]
    hourly_picking_performance: { bucket: string; completed_picks: number; target_per_hour: number }[]
    safety_incidents: { event_type: string; count: number }[]
  }
  recent_activity: RobotEvent[]
  metric_definitions: Record<string, string>
}

export interface SafetyStatusData {
  parameters: {
    robot_speed_mps: number
    separation_mm: number
    idealized_response_budget_ms: number
    metric_label: string
    engineering_limitation: string
  }
  safety_veto_active: boolean
  humans_in_crossing_zone: HumanPicker[]
  robot_interlocks: {
    robot_id: string
    operational_state: string
    safety_interlock: SafetyInterlockState
    speed_mps: number
    is_online: boolean
  }[]
}

export interface LiveSnapshot {
  timestamp: string
  simulation: SimulationStatus | null
  active_robots: Robot[]
  segments: AisleSegment[]
  visible_pickers: HumanPicker[]
  overview: OverviewData
}
