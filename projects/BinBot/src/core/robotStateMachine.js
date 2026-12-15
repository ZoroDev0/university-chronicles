// BinBot Robot Finite State Machine (Case Study No. 22).
//
// Model:
//   Idle -> Assigned -> Moving -> Lifting -> Transporting -> Delivering -> Idle
//   Fault is reachable from ANY state (including Fault self-latch/re-fault handling)
//   Recovery is reachable ONLY from Fault, and returns strictly to Idle.

export const ROBOT_STATES = Object.freeze([
  'Idle',
  'Assigned',
  'Moving',
  'Lifting',
  'Transporting',
  'Delivering',
  'Fault',
  'Recovery',
])

/**
 * Canonical valid transition table: Map<fromState, Set<toState>>.
 * Note: Fault is reachable from every operational state (and Recovery if recovery fails).
 * Fault -> Fault is disallowed as a distinct state transition (already faulted; must enter Recovery).
 */
export const VALID_TRANSITIONS = Object.freeze({
  Idle: ['Assigned', 'Fault'],
  Assigned: ['Moving', 'Fault'],
  Moving: ['Lifting', 'Fault'],
  Lifting: ['Transporting', 'Fault'],
  Transporting: ['Delivering', 'Fault'],
  Delivering: ['Idle', 'Fault'],
  Fault: ['Recovery'],
  Recovery: ['Idle', 'Fault'],
})

/**
 * Trigger / event names for each valid transition.
 */
export const TRANSITION_TRIGGERS = Object.freeze({
  'Idle->Assigned': 'task_allocated',
  'Assigned->Moving': 'path_locked_and_dispatched',
  'Moving->Lifting': 'arrived_at_pod',
  'Lifting->Transporting': 'pod_lifted_and_secured',
  'Transporting->Delivering': 'arrived_at_pick_station',
  'Delivering->Idle': 'pick_confirmed_and_pod_stowed',
  'Idle->Fault': 'heartbeat_loss_or_hw_fault',
  'Assigned->Fault': 'comms_loss_or_lock_timeout',
  'Moving->Fault': 'estop_or_offline_mid_transit',
  'Lifting->Fault': 'lift_actuator_fault_or_overload',
  'Transporting->Fault': 'estop_or_offline_with_pod',
  'Delivering->Fault': 'station_interlock_or_offline',
  'Fault->Recovery': 'diagnostics_passed_and_cleared',
  'Recovery->Idle': 'homing_complete_locks_released',
  'Recovery->Fault': 'recovery_self_test_failed',
})

export function isValidTransition(fromState, toState) {
  const allowed = VALID_TRANSITIONS[fromState]
  return Array.isArray(allowed) && allowed.includes(toState)
}

export class RobotFSM {
  constructor(robotId, initialState = 'Idle') {
    if (!ROBOT_STATES.includes(initialState)) {
      throw new Error(`Invalid initial state: ${initialState}`)
    }
    this.robotId = robotId
    this.state = initialState
    this.history = [{ state: initialState, event: 'init', timestamp: Date.now() }]
    this.rejectedCount = 0
  }

  /**
   * Attempt a state transition. Invalid transitions are strictly rejected,
   * leaving state unchanged and returning { ok: false, reason }.
   */
  transition(toState, reason = '') {
    const fromState = this.state
    if (!ROBOT_STATES.includes(toState)) {
      this.rejectedCount += 1
      return {
        ok: false,
        robotId: this.robotId,
        from: fromState,
        to: toState,
        error: `Unknown target state "${toState}"`,
      }
    }

    if (!isValidTransition(fromState, toState)) {
      this.rejectedCount += 1
      return {
        ok: false,
        robotId: this.robotId,
        from: fromState,
        to: toState,
        error: `Invalid transition ${fromState} -> ${toState} rejected (safety invariant preserved)`,
      }
    }

    this.state = toState
    const key = `${fromState}->${toState}`
    const event = reason || TRANSITION_TRIGGERS[key] || 'transition'
    this.history.push({ from: fromState, state: toState, event, timestamp: Date.now() })
    if (this.history.length > 50) this.history.shift()

    return {
      ok: true,
      robotId: this.robotId,
      from: fromState,
      to: toState,
      event,
    }
  }
}

/**
 * Generates the complete 8x8 (64-case) state-transition test matrix covering
 * all 15 valid transitions and all 49 invalid transitions.
 */
export function buildStateTransitionMatrix() {
  const cases = []
  let idx = 1
  for (const from of ROBOT_STATES) {
    for (const to of ROBOT_STATES) {
      const expectedValid = isValidTransition(from, to)
      const key = `${from}->${to}`
      cases.push({
        id: `TC-ST-${String(idx).padStart(2, '0')}`,
        from,
        to,
        expectedValid,
        trigger: expectedValid ? TRANSITION_TRIGGERS[key] : 'invalid_command_injection',
        category: expectedValid ? 'valid' : from === to ? 'invalid_self_loop' : 'invalid_transition',
      })
      idx += 1
    }
  }
  return cases
}

/**
 * Executes all 64 state-transition test cases against fresh RobotFSM instances.
 */
export function runStateTransitionTestSuite() {
  const matrix = buildStateTransitionMatrix()
  let passed = 0
  let failed = 0
  let validCount = 0
  let invalidCount = 0

  const results = matrix.map((tc) => {
    const fsm = new RobotFSM('TEST-BOT', tc.from)
    const outcome = fsm.transition(tc.to)
    const statePreservedOnReject = tc.expectedValid ? fsm.state === tc.to : fsm.state === tc.from
    const pass = outcome.ok === tc.expectedValid && statePreservedOnReject

    if (tc.expectedValid) validCount += 1
    else invalidCount += 1
    if (pass) passed += 1
    else failed += 1

    return { ...tc, actualValid: outcome.ok, resultingState: fsm.state, pass }
  })

  return {
    total: matrix.length,
    validCount,
    invalidCount,
    passed,
    failed,
    allPassed: failed === 0,
    results,
  }
}
