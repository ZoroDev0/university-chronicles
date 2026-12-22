import type {
  AisleSegment,
  FaultIncident,
  HumanPicker,
  OverviewData,
  ReservationAudit,
  Robot,
  RobotEvent,
  SafetyEvent,
  SafetyStatusData,
  SimulationStatus,
  Task,
  WarehouseMapData,
} from '@/types/binbot'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const data = await res.json()
      if (typeof data.detail === 'string') {
        message = data.detail
      } else if (data.detail && typeof data.detail.message === 'string') {
        message = data.detail.message
      }
    } catch {
      // keep default error message
    }
    throw new Error(message)
  }
  return res.json() as Promise<T>
}

export const api = {
  // Overview & Analytics
  getHealth: () => request<{ status: string; robots_seeded: number; pickers_seeded: number }>('/api/health'),
  getOverview: () => request<OverviewData>('/api/dashboard/overview'),
  getAnalytics: () => request<OverviewData>('/api/analytics'),

  // Warehouse Map & Segments
  getWarehouseMap: () => request<WarehouseMapData>('/api/warehouse/map'),
  getSegments: () => request<AisleSegment[]>('/api/warehouse/segments'),
  reserveSegment: (segmentId: string, robotId: string, additional: string[] = []) =>
    request(`/api/warehouse/segments/${segmentId}/reserve`, {
      method: 'POST',
      body: JSON.stringify({ robot_id: robotId, additional_segment_ids: additional }),
    }),
  releaseSegment: (segmentId: string, robotId: string, verifiedExit = true) =>
    request(`/api/warehouse/segments/${segmentId}/release`, {
      method: 'POST',
      body: JSON.stringify({ robot_id: robotId, verified_exit: verifiedExit }),
    }),
  reconcileSegment: (segmentId: string, note = 'Operator verified physical clearance') =>
    request(`/api/warehouse/segments/${segmentId}/reconcile`, {
      method: 'POST',
      body: JSON.stringify({ operator_note: note }),
    }),
  getReservationAudits: (limit = 100) =>
    request<ReservationAudit[]>(`/api/warehouse/reservations/audit?limit=${limit}`),

  // Robots
  getRobots: (params?: { active_only?: boolean; status?: string }) => {
    const sp = new URLSearchParams()
    if (params?.active_only) sp.set('active_only', 'true')
    if (params?.status) sp.set('status', params.status)
    const qs = sp.toString()
    return request<Robot[]>(`/api/robots${qs ? `?${qs}` : ''}`)
  },
  getRobotEvents: (robotId: string, limit = 50) =>
    request<RobotEvent[]>(`/api/robots/${robotId}/events?limit=${limit}`),
  toggleRobotActive: (robotId: string, isActive: boolean) =>
    request<Robot>(`/api/robots/${robotId}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active_in_sim: isActive }),
    }),
  faultRobot: (robotId: string, faultType: string, description = '') =>
    request(`/api/robots/${robotId}/fault`, {
      method: 'POST',
      body: JSON.stringify({ fault_type: faultType, description }),
    }),
  recoverRobot: (robotId: string, operatorNote = 'Diagnostics & clearance verified') =>
    request<{ recovered: boolean; message: string }>(`/api/robots/${robotId}/recover`, {
      method: 'POST',
      body: JSON.stringify({
        verify_occupancy: true,
        restore_online: true,
        recharge_battery: true,
        recovery_checks_passed: true,
        operator_note: operatorNote,
      }),
    }),

  // Tasks
  getTasks: () => request<Task[]>('/api/tasks'),
  createTask: (pickup: string, delivery: string, priority: number, pickerId?: string) =>
    request<Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        pickup_location: pickup,
        delivery_location: delivery,
        priority,
        picker_id: pickerId || null,
      }),
    }),
  assignTask: (taskId: string, preferredRobotId?: string) =>
    request<{ task: Task; allocation_decision: Record<string, unknown> }>(`/api/tasks/${taskId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ preferred_robot_id: preferredRobotId || null }),
    }),
  startTask: (taskId: string) =>
    request<Task>(`/api/tasks/${taskId}/start`, { method: 'POST' }),
  completeTask: (taskId: string) =>
    request<Task>(`/api/tasks/${taskId}/complete`, { method: 'POST' }),
  cancelTask: (taskId: string, reason = 'Cancelled by operator') =>
    request<Task>(`/api/tasks/${taskId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  reassignTask: (taskId: string, preferredRobotId?: string) =>
    request<{ task: Task; allocation_decision: Record<string, unknown> }>(`/api/tasks/${taskId}/reassign`, {
      method: 'POST',
      body: JSON.stringify({ preferred_robot_id: preferredRobotId || null }),
    }),

  // Safety Centre
  getSafetyStatus: () => request<SafetyStatusData>('/api/safety/status'),
  getSafetyEvents: (limit = 100) => request<SafetyEvent[]>(`/api/safety/events?limit=${limit}`),
  triggerHumanCrossing: (payload: {
    robot_id?: string | null
    picker_ids?: string[]
    walkway_id?: string
    segment_id?: string | null
    distance_mm?: number
    simulated_delay_ms?: number
    simulate_comm_failure?: boolean
  }) =>
    request<{ triggered: boolean; events: SafetyEvent[] }>('/api/safety/human-crossing', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  clearCrossing: (walkwayId?: string) =>
    request('/api/safety/clear-crossing', {
      method: 'POST',
      body: JSON.stringify({ walkway_id: walkwayId || null }),
    }),
  resetSafety: (payload: {
    robot_id?: string | null
    confirmed: boolean
    clear_walkway_first?: boolean
    operator_note?: string
  }) =>
    request<{ reset_robots: string[]; skipped_faulted_robots: string[]; message: string }>('/api/safety/reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  setSafetyVeto: (active: boolean, reason: string) =>
    request<{ safety_veto_active: boolean; stopped_robots: string[] }>('/api/safety/veto', {
      method: 'POST',
      body: JSON.stringify({ active, reason }),
    }),

  // Pickers
  getPickers: (limit = 50) => request<HumanPicker[]>(`/api/pickers?limit=${limit}`),
  createPicker: (id: string, name: string, location: string) =>
    request<HumanPicker>('/api/pickers', {
      method: 'POST',
      body: JSON.stringify({ id, name, current_location: location }),
    }),
  updatePicker: (id: string, payload: { status?: string; current_location?: string; in_crossing_zone?: boolean }) =>
    request<HumanPicker>(`/api/pickers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Faults & Events
  getFaults: () => request<FaultIncident[]>('/api/faults'),
  getEvents: (params?: { robot_id?: string; event_type?: string; limit?: number }) => {
    const sp = new URLSearchParams()
    if (params?.robot_id) sp.set('robot_id', params.robot_id)
    if (params?.event_type) sp.set('event_type', params.event_type)
    if (params?.limit) sp.set('limit', String(params.limit))
    const qs = sp.toString()
    return request<RobotEvent[]>(`/api/events${qs ? `?${qs}` : ''}`)
  },

  // Simulation
  getSimulationStatus: () => request<SimulationStatus>('/api/simulation/status'),
  startSimulation: () => request<SimulationStatus>('/api/simulation/start', { method: 'POST' }),
  pauseSimulation: () => request<SimulationStatus>('/api/simulation/pause', { method: 'POST' }),
  stepSimulation: (steps = 1) =>
    request('/api/simulation/step', { method: 'POST', body: JSON.stringify({ steps }) }),
  resetSimulation: (confirmed: boolean) =>
    request('/api/simulation/reset', { method: 'POST', body: JSON.stringify({ confirmed }) }),
  configureSimulation: (payload: { active_robot_limit?: number; tick_interval_ms?: number }) =>
    request('/api/simulation/configure', { method: 'POST', body: JSON.stringify(payload) }),
  runScenario: (scenarioId: number) =>
    request<{ scenario_id: number; name: string; summary: string }>(
      `/api/simulation/scenario/${scenarioId}`,
      { method: 'POST' }
    ),
}
