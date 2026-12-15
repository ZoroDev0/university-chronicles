// BinBot Human-Crossing Safety Physics & Latency Verifier (Case Study No. 22).
//
// Safety Rule:
//   A robot travelling at v = 1.5 m/s MUST come to a complete halt within
//   d_max = 400 mm (0.40 m) of a detected human crossing its path.
//
// Kinematic equation:
//   d_total = d_reaction + d_braking = v * t_latency + (v^2) / (2 * a) <= d_max
//   => t_latency_max = (d_max - v^2 / (2 * a)) / v
//
// At nominal emergency braking deceleration a = 4.5 m/s^2 (0.46g, pod-stable):
//   d_braking = 1.5^2 / (2 * 4.5) = 0.250 m = 250 mm
//   d_reaction_budget = 400 mm - 250 mm = 150 mm
//   t_latency_max = 0.150 / 1.5 = 0.100 s = 100 ms (absolute ceiling)
//   Operational requirement with 25% safety margin (also safe at degraded a = 4.0 m/s^2):
//   t_latency_target <= 75 ms (99.99th percentile end-to-end detection-to-brake).

export const SAFETY_CONSTANTS = Object.freeze({
  MAX_SPEED_MPS: 1.5,
  MAX_STOPPING_DISTANCE_MM: 400,
  NOMINAL_DECEL_MPS2: 4.5,
  DEGRADED_DECEL_MPS2: 4.0,
  ABSOLUTE_MIN_DECEL_MPS2: (1.5 * 1.5) / (2 * 0.4), // 2.8125 m/s^2
  HARD_LATENCY_CEILING_MS: 100,
  DESIGN_LATENCY_TARGET_MS: 75,
  WALKWAY_SPEED_CAP_MPS: 1.0, // Adaptive speed cap in walkway crossing zones
})

/**
 * Compute required max detection-to-brake latency for a given speed, max stopping
 * distance, and braking deceleration.
 */
export function computeLatencyBudget({
  speedMps = SAFETY_CONSTANTS.MAX_SPEED_MPS,
  maxDistanceMm = SAFETY_CONSTANTS.MAX_STOPPING_DISTANCE_MM,
  decelMps2 = SAFETY_CONSTANTS.NOMINAL_DECEL_MPS2,
} = {}) {
  const maxDistanceM = maxDistanceMm / 1000
  const brakingDistanceM = decelMps2 === Infinity ? 0 : (speedMps * speedMps) / (2 * decelMps2)
  const reactionDistanceM = maxDistanceM - brakingDistanceM
  const maxLatencySec = reactionDistanceM / speedMps

  return {
    speedMps,
    maxDistanceMm,
    decelMps2,
    brakingDistanceMm: Number((brakingDistanceM * 1000).toFixed(2)),
    reactionDistanceMm: Number((reactionDistanceM * 1000).toFixed(2)),
    maxLatencyMs: Number((maxLatencySec * 1000).toFixed(2)),
    feasible: maxLatencySec > 0,
  }
}

/**
 * Simulate a single human-crossing emergency stop event and evaluate PASS/FAIL
 * against the 400 mm safety officer veto threshold.
 */
export function simulateHumanCrossing({
  speedMps = SAFETY_CONSTANTS.MAX_SPEED_MPS,
  latencyMs = 68,
  decelMps2 = SAFETY_CONSTANTS.NOMINAL_DECEL_MPS2,
  maxDistanceMm = SAFETY_CONSTANTS.MAX_STOPPING_DISTANCE_MM,
  sensorJitterMs = 0,
} = {}) {
  const effectiveLatencyMs = Math.max(0, latencyMs + sensorJitterMs)
  const reactionDistanceMm = speedMps * (effectiveLatencyMs / 1000) * 1000
  const brakingDistanceMm = ((speedMps * speedMps) / (2 * decelMps2)) * 1000
  const totalStoppingDistanceMm = reactionDistanceMm + brakingDistanceMm
  const marginMm = maxDistanceMm - totalStoppingDistanceMm
  const pass = totalStoppingDistanceMm <= maxDistanceMm

  return {
    speedMps,
    latencyMs: effectiveLatencyMs,
    decelMps2,
    reactionDistanceMm: Number(reactionDistanceMm.toFixed(2)),
    brakingDistanceMm: Number(brakingDistanceMm.toFixed(2)),
    totalStoppingDistanceMm: Number(totalStoppingDistanceMm.toFixed(2)),
    maxDistanceMm,
    marginMm: Number(marginMm.toFixed(2)),
    pass,
    vetoTriggered: !pass,
  }
}

/**
 * Standard simulation test suite for the human-crossing case (nominal, boundary,
 * degraded friction, walkway speed cap, and latency violation).
 */
export function runHumanCrossingSimSuite() {
  const scenarios = [
    { id: 'SIM-HC-01', name: 'Nominal design target (68 ms, dry concrete 4.5 m/s^2)', speedMps: 1.5, latencyMs: 68, decelMps2: 4.5, expectPass: true },
    { id: 'SIM-HC-02', name: 'Design ceiling (75 ms, dry concrete 4.5 m/s^2)', speedMps: 1.5, latencyMs: 75, decelMps2: 4.5, expectPass: true },
    { id: 'SIM-HC-03', name: 'Degraded floor friction (75 ms, dusty floor 4.0 m/s^2)', speedMps: 1.5, latencyMs: 75, decelMps2: 4.0, expectPass: true },
    { id: 'SIM-HC-04', name: 'Exact physical boundary (100 ms, 4.5 m/s^2 -> 400 mm)', speedMps: 1.5, latencyMs: 100, decelMps2: 4.5, expectPass: true },
    { id: 'SIM-HC-05', name: 'Latency overrun violation (115 ms, 4.5 m/s^2 -> >400 mm)', speedMps: 1.5, latencyMs: 115, decelMps2: 4.5, expectPass: false },
    { id: 'SIM-HC-06', name: 'Walkway speed-capped mitigation (1.0 m/s, 115 ms, 4.0 m/s^2)', speedMps: 1.0, latencyMs: 115, decelMps2: 4.0, expectPass: true },
  ]

  const results = scenarios.map((sc) => {
    const out = simulateHumanCrossing(sc)
    return {
      ...sc,
      ...out,
      testPassed: out.pass === sc.expectPass,
    }
  })

  return {
    total: results.length,
    passed: results.filter((r) => r.testPassed).length,
    failed: results.filter((r) => !r.testPassed).length,
    allPassed: results.every((r) => r.testPassed),
    results,
  }
}
