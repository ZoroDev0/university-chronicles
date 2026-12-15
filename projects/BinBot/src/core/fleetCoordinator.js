// BinBot Robotic Fulfilment Centre Fleet Coordinator (Case Study No. 22).
//
// Models 120 shelf-moving robots + 200 human pickers with:
//   - Phased commissioning (Phase 1: 3 robots -> Phase 2: 15 -> Phase 3: 60 -> Phase 4: 120)
//   - Explicit Safety Officer Veto (hard floor on safety over throughput)
//   - Deadlock-free AisleLockManager integration
//   - RobotFSM enforcement (Idle -> Assigned -> Moving -> Lifting -> Transporting -> Delivering -> Idle)
//   - Mid-task offline fault injection & automated Recovery -> Idle

import { RobotFSM } from './robotStateMachine.js'
import { AisleLockManager } from './aisleLockManager.js'
import { simulateHumanCrossing, SAFETY_CONSTANTS } from './safetyMonitor.js'

export const COMMISSIONING_PHASES = Object.freeze([
  { id: 'phase-1', label: 'Phase 1: Pilot (3 Robots)', activeRobots: 3, activePickers: 10, targetPicksHr: 25, maxSpeedMps: 1.0 },
  { id: 'phase-2', label: 'Phase 2: Single Zone (15 Robots)', activeRobots: 15, activePickers: 35, targetPicksHr: 120, maxSpeedMps: 1.2 },
  { id: 'phase-3', label: 'Phase 3: Half Floor (60 Robots)', activeRobots: 60, activePickers: 100, targetPicksHr: 460, maxSpeedMps: 1.5 },
  { id: 'phase-4', label: 'Phase 4: Full Fleet (120 Robots)', activeRobots: 120, activePickers: 200, targetPicksHr: 900, maxSpeedMps: 1.5 },
])

const NORMAL_CYCLE = ['Idle', 'Assigned', 'Moving', 'Lifting', 'Transporting', 'Delivering', 'Idle']

export function createBinBotFleet() {
  const lockManager = new AisleLockManager()
  const robots = Array.from({ length: 120 }, (_, i) => {
    const id = `BB-${String(i + 1).padStart(3, '0')}`
    return {
      id,
      fsm: new RobotFSM(id, 'Idle'),
      active: false,
      segmentId: null,
      targetSegments: [],
      stepTimer: (i * 0.37) % 2.4,
      batteryPct: 68 + ((i * 13) % 32),
      picksCompleted: 0,
      faultReason: null,
    }
  })

  let phaseIndex = 3 // Default to Phase 4 (120 robots) for full overview; user can switch to Phase 1 (3 robots)
  let safetyVetoActive = false
  let safetyLatencyMs = 68
  let safetyDecelMps2 = SAFETY_CONSTANTS.NOMINAL_DECEL_MPS2
  let safetyMode = 'BALANCED_SAFE' // 'BALANCED_SAFE' (walkway speed cap + 75ms SLA) | 'E_STOP_VETO'
  let elapsedSec = 0
  let totalPicks = 0
  let eventLog = []

  function logEvent(severity, text) {
    eventLog.unshift({
      time: new Date().toLocaleTimeString([], { hour12: false }),
      severity, // 'info' | 'warn' | 'crit' | 'ok'
      text,
    })
    if (eventLog.length > 25) eventLog.pop()
  }

  function applyPhase(index) {
    phaseIndex = Math.max(0, Math.min(COMMISSIONING_PHASES.length - 1, index))
    const phase = COMMISSIONING_PHASES[phaseIndex]
    robots.forEach((bot, idx) => {
      const shouldBeActive = idx < phase.activeRobots
      if (!shouldBeActive && bot.active) {
        lockManager.release(bot.id)
        bot.segmentId = null
        bot.targetSegments = []
        if (bot.fsm.state !== 'Idle') {
          if (bot.fsm.state !== 'Fault') bot.fsm.transition('Fault', 'phase_scale_down')
          bot.fsm.transition('Recovery', 'safe_park')
          bot.fsm.transition('Idle', 'standby')
        }
      }
      bot.active = shouldBeActive
    })
    logEvent('info', `Commissioning switched to ${phase.label} (${phase.activePickers} pickers)`)
  }

  applyPhase(phaseIndex)

  function injectMidTaskFault() {
    const candidates = robots.filter(
      (b) => b.active && ['Moving', 'Lifting', 'Transporting', 'Delivering'].includes(b.fsm.state),
    )
    const bot = candidates[0] || robots.find((b) => b.active && b.fsm.state !== 'Fault')
    if (!bot) return null

    const prevState = bot.fsm.state
    bot.fsm.transition('Fault', 'offline_mid_task_heartbeat_lost')
    bot.faultReason = `Offline mid-task from ${prevState}`
    const { freed, quarantined } = lockManager.handleRobotFault(bot.id, bot.segmentId)
    logEvent(
      'crit',
      `${bot.id} went offline in ${prevState} -> FAULT. Quarantined ${quarantined ?? 'none'}, freed ${freed} forward lock(s).`,
    )
    return { robotId: bot.id, prevState, freed, quarantined }
  }

  function recoverFaultedRobots() {
    let recovered = 0
    for (const bot of robots) {
      if (bot.fsm.state === 'Fault') {
        bot.fsm.transition('Recovery', 'diagnostics_passed')
        lockManager.release(bot.id)
        bot.segmentId = null
        bot.targetSegments = []
        bot.fsm.transition('Idle', 'homing_complete')
        bot.faultReason = null
        recovered += 1
      }
    }
    if (recovered > 0) {
      logEvent('ok', `Recovered ${recovered} faulted robot(s) via Fault -> Recovery -> Idle; quarantined segments cleared.`)
    }
    return recovered
  }

  function setSafetyParams({ latencyMs, decelMps2 } = {}) {
    if (typeof latencyMs === 'number') safetyLatencyMs = latencyMs
    if (typeof decelMps2 === 'number') safetyDecelMps2 = decelMps2
    const phase = COMMISSIONING_PHASES[phaseIndex]
    const check = simulateHumanCrossing({
      speedMps: phase.maxSpeedMps,
      latencyMs: safetyLatencyMs,
      decelMps2: safetyDecelMps2,
    })
    safetyVetoActive = check.vetoTriggered
    safetyMode = safetyVetoActive ? 'E_STOP_VETO' : 'BALANCED_SAFE'
    if (safetyVetoActive) {
      logEvent(
        'crit',
        `SAFETY OFFICER VETO: Stopping distance ${check.totalStoppingDistanceMm} mm > 400 mm at ${phase.maxSpeedMps} m/s. Floor halted!`,
      )
    } else {
      logEvent(
        'ok',
        `Safety check PASS: ${check.totalStoppingDistanceMm} mm <= 400 mm (${check.marginMm} mm margin). Floor cleared.`,
      )
    }
    return check
  }

  function step(dtSec) {
    elapsedSec += dtSec
    const phase = COMMISSIONING_PHASES[phaseIndex]
    const nowMs = Date.now()
    lockManager.sweepExpiredLeases(nowMs)

    if (safetyVetoActive) return

    for (const bot of robots) {
      if (!bot.active) continue
      if (bot.fsm.state === 'Fault' || bot.fsm.state === 'Recovery') continue

      bot.stepTimer -= dtSec
      if (bot.stepTimer > 0) {
        lockManager.renewLease(bot.id, nowMs)
        continue
      }

      bot.stepTimer = 1.4 + ((parseInt(bot.id.slice(3), 10) * 17) % 10) * 0.15
      const curIdx = NORMAL_CYCLE.indexOf(bot.fsm.state)
      const nextState = NORMAL_CYCLE[(curIdx + 1) % (NORMAL_CYCLE.length - 1)]

      if (bot.fsm.state === 'Idle') {
        bot.fsm.transition('Assigned')
      } else if (bot.fsm.state === 'Assigned') {
        // Reserve two ascending aisle segments atomically
        const seed = (parseInt(bot.id.slice(3), 10) + Math.floor(elapsedSec)) % 23
        const segA = `SEG-${String(seed + 1).padStart(2, '0')}`
        const segB = `SEG-${String(seed + 2).padStart(2, '0')}`
        const res = lockManager.acquireBatch(bot.id, [segA, segB], nowMs, { strictOrderCheck: true })
        if (res.ok) {
          bot.segmentId = segA
          bot.targetSegments = [segA, segB]
          bot.fsm.transition('Moving')
        }
      } else if (bot.fsm.state === 'Delivering') {
        lockManager.release(bot.id)
        bot.segmentId = null
        bot.targetSegments = []
        bot.fsm.transition('Idle')
        bot.picksCompleted += 1
        totalPicks += 1
      } else {
        bot.fsm.transition(nextState)
      }
    }
  }

  function getSnapshot() {
    const phase = COMMISSIONING_PHASES[phaseIndex]
    const activeBots = robots.filter((b) => b.active)
    const stateCounts = {
      Idle: 0,
      Assigned: 0,
      Moving: 0,
      Lifting: 0,
      Transporting: 0,
      Delivering: 0,
      Fault: 0,
      Recovery: 0,
    }
    for (const b of activeBots) stateCounts[b.fsm.state] += 1

    const safetyCheck = simulateHumanCrossing({
      speedMps: phase.maxSpeedMps,
      latencyMs: safetyLatencyMs,
      decelMps2: safetyDecelMps2,
    })

    // Effective picks/hr scales with active healthy robots (7.75 picks/robot-hr nominal -> 930 picks/hr at 120 robots, >= 900 target)
    const healthyActive = activeBots.length - stateCounts.Fault - stateCounts.Recovery
    const effectivePicksPerHour = safetyVetoActive
      ? 0
      : Math.round(healthyActive * (phase.maxSpeedMps / 1.5) * 7.75)

    return {
      phase,
      phaseIndex,
      totalRobots: 120,
      activeRobots: activeBots.length,
      activePickers: phase.activePickers,
      stateCounts,
      effectivePicksPerHour,
      directorTargetPicksHr: 900,
      safetyVetoActive,
      safetyMode,
      safetyCheck,
      locks: lockManager.getSnapshot(),
      totalPicks,
      eventLog: [...eventLog],
    }
  }

  return {
    step,
    applyPhase,
    injectMidTaskFault,
    recoverFaultedRobots,
    setSafetyParams,
    getSnapshot,
    lockManager,
    robots,
  }
}
