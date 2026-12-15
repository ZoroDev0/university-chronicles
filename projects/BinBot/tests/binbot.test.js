import test from 'node:test'
import assert from 'node:assert/strict'

import { compareBinBotCocomo } from '../src/core/cocomo.js'
import {
  ROBOT_STATES,
  RobotFSM,
  runStateTransitionTestSuite,
} from '../src/core/robotStateMachine.js'
import { AisleLockManager } from '../src/core/aisleLockManager.js'
import {
  computeLatencyBudget,
  simulateHumanCrossing,
  runHumanCrossingSimSuite,
} from '../src/core/safetyMonitor.js'
import { createBinBotFleet } from '../src/core/fleetCoordinator.js'

test('COCOMO: 38 KLOC Semi-Detached and Embedded calculations match Boehm (1981)', () => {
  const res = compareBinBotCocomo(38)
  assert.equal(res.semiDetached.effortPM, 176.39)
  assert.equal(res.semiDetached.durationMonths, 15.28)
  assert.equal(res.semiDetached.avgStaffing, 11.54)

  assert.equal(res.embedded.effortPM, 283.17)
  assert.equal(res.embedded.durationMonths, 15.23)
  assert.equal(res.embedded.avgStaffing, 18.6)
  assert.equal(res.recommendation, 'Embedded')
})

test('RobotFSM: complete 8x8 (64-case) state-transition matrix passes (15 valid, 49 invalid)', () => {
  assert.equal(ROBOT_STATES.length, 8)
  const suite = runStateTransitionTestSuite()
  assert.equal(suite.total, 64)
  assert.equal(suite.validCount, 15)
  assert.equal(suite.invalidCount, 49)
  assert.equal(suite.passed, 64)
  assert.equal(suite.failed, 0)
  assert.equal(suite.allPassed, true)
})

test('RobotFSM: rejects dangerous shortcuts like Moving -> Idle or Fault -> Moving', () => {
  const bot = new RobotFSM('BB-001', 'Moving')
  assert.equal(bot.transition('Idle').ok, false)
  assert.equal(bot.state, 'Moving')

  assert.equal(bot.transition('Fault').ok, true)
  assert.equal(bot.transition('Moving').ok, false)
  assert.equal(bot.transition('Idle').ok, false)
  assert.equal(bot.transition('Recovery').ok, true)
  assert.equal(bot.transition('Idle').ok, true)
})

test('AisleLockManager: enforces mutual exclusion, strict total ordering, and fault quarantine', () => {
  const lm = new AisleLockManager()

  // Reject unsorted batch under strict order check (breaks circular wait)
  const badOrder = lm.acquireBatch('BB-001', ['SEG-05', 'SEG-02'], 1000, { strictOrderCheck: true })
  assert.equal(badOrder.ok, false)

  // Valid ascending batch
  const ok1 = lm.acquireBatch('BB-001', ['SEG-02', 'SEG-03'], 1000, { strictOrderCheck: true })
  assert.equal(ok1.ok, true)

  // Mutual exclusion: BB-002 cannot enter SEG-03 (atomic reject leaves SEG-04 free)
  const conflict = lm.acquireBatch('BB-002', ['SEG-03', 'SEG-04'], 1100, { strictOrderCheck: true })
  assert.equal(conflict.ok, false)
  assert.equal(lm.segments.get('SEG-04').status, 'FREE')

  // Offline mid-task fault: SEG-02 quarantined, forward SEG-03 freed immediately
  const faultRes = lm.handleRobotFault('BB-001', 'SEG-02')
  assert.equal(faultRes.quarantined, 'SEG-02')
  assert.equal(faultRes.freed, 1)
  assert.equal(lm.segments.get('SEG-02').status, 'QUARANTINED')
  assert.equal(lm.segments.get('SEG-03').status, 'FREE')

  // Lease expiration sweep reclaims silent robots
  lm.acquireBatch('BB-003', ['SEG-05'], 2000)
  const expired = lm.sweepExpiredLeases(6000)
  assert.deepEqual(expired, ['BB-003'])
  assert.equal(lm.segments.get('SEG-05').status, 'FREE')
})

test('SafetyMonitor: 400 mm halt rule at 1.5 m/s derives 100 ms ceiling at 4.5 m/s^2 and passes sim suite', () => {
  const budget = computeLatencyBudget({ speedMps: 1.5, maxDistanceMm: 400, decelMps2: 4.5 })
  assert.equal(budget.brakingDistanceMm, 250)
  assert.equal(budget.reactionDistanceMm, 150)
  assert.equal(budget.maxLatencyMs, 100)

  const simSuite = runHumanCrossingSimSuite()
  assert.equal(simSuite.allPassed, true)

  // Exceeding 100 ms triggers Safety Officer Veto
  const violation = simulateHumanCrossing({ speedMps: 1.5, latencyMs: 110, decelMps2: 4.5 })
  assert.equal(violation.pass, false)
  assert.equal(violation.vetoTriggered, true)
})

test('BinBotFleet: supports phased commissioning starting at 3 robots and Safety Veto halt', () => {
  const fleet = createBinBotFleet()
  fleet.applyPhase(0) // Phase 1: 3 robots at 1.0 m/s
  const snap1 = fleet.getSnapshot()
  assert.equal(snap1.activeRobots, 3)

  // Switch to Phase 4 (120 robots at 1.5 m/s) and trigger Safety Officer Veto via excessive latency
  fleet.applyPhase(3)
  assert.equal(fleet.getSnapshot().activeRobots, 120)
  fleet.setSafetyParams({ latencyMs: 140, decelMps2: 4.5 })
  const vetoSnap = fleet.getSnapshot()
  assert.equal(vetoSnap.safetyVetoActive, true)
  assert.equal(vetoSnap.effectivePicksPerHour, 0)
})
