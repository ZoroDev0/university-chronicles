// Basic COCOMO (Boehm, 1981) estimation engine for BinBot (Case Study No. 22).
// Given project size: 38 KLOC.

export const COCOMO_MODES = {
  semiDetached: {
    id: 'semiDetached',
    label: 'Semi-Detached',
    a: 3.0,
    b: 1.12,
    c: 2.5,
    d: 0.35,
  },
  embedded: {
    id: 'embedded',
    label: 'Embedded',
    a: 3.6,
    b: 1.20,
    c: 2.5,
    d: 0.32,
  },
}

/**
 * Compute Basic COCOMO metrics for a given KLOC and mode.
 * @param {number} kloc
 * @param {'semiDetached' | 'embedded'} modeKey
 */
export function computeCocomo(kloc = 38, modeKey = 'embedded') {
  const mode = COCOMO_MODES[modeKey]
  if (!mode) throw new Error(`Unknown COCOMO mode: ${modeKey}`)
  const effortPM = mode.a * Math.pow(kloc, mode.b)
  const durationMonths = mode.c * Math.pow(effortPM, mode.d)
  const avgStaffing = effortPM / durationMonths
  const productivity = kloc / effortPM

  return {
    mode: mode.label,
    kloc,
    coefficients: { a: mode.a, b: mode.b, c: mode.c, d: mode.d },
    effortPM: Number(effortPM.toFixed(2)),
    durationMonths: Number(durationMonths.toFixed(2)),
    avgStaffing: Number(avgStaffing.toFixed(2)),
    recommendedHeadcount: Math.ceil(avgStaffing),
    productivityKlocPerPM: Number(productivity.toFixed(4)),
  }
}

/**
 * Side-by-side comparison for Case Study 22 (38 KLOC).
 */
export function compareBinBotCocomo(kloc = 38) {
  const semiDetached = computeCocomo(kloc, 'semiDetached')
  const embedded = computeCocomo(kloc, 'embedded')
  const effortDeltaPM = Number((embedded.effortPM - semiDetached.effortPM).toFixed(2))
  const effortDeltaPct = Number(((effortDeltaPM / semiDetached.effortPM) * 100).toFixed(1))

  return {
    kloc,
    semiDetached,
    embedded,
    effortDeltaPM,
    effortDeltaPct,
    recommendation: 'Embedded',
    rationale:
      'BinBot enforces hard real-time human-safety braking (<= 75 ms target / 100 ms ceiling at 1.5 m/s within 400 mm), hardware/LiDAR/PLC coupling, and deadlock-free floor locking. Semi-Detached underestimates effort by 106.78 PM (37.7% shortfall vs Embedded), risking skipped safety verification.',
  }
}
