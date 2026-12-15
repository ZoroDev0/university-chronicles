// Deadlock-free Aisle-Segment Locking Manager (Case Study No. 22).
//
// Deadlock Freedom Argument (Coffman's 4 Necessary Conditions):
//   1. Mutual Exclusion: Required (at most one robot per aisle segment).
//   2. Hold and Wait: Robots hold current segment while requesting next segment.
//   3. No Preemption: Physical robots cannot be teleported out of a segment.
//   4. Circular Wait: ELIMINATED by enforcing Strict Total Ordering (Resource Hierarchy)
//      on canonical segment indices (A01 < A02 < ... < A24) for all multi-segment
//      batch reservations, plus atomic All-or-Nothing tryAcquireBatch with rollback.
//
// Additionally, Lease-Based Watchdog Expiration guarantees Liveness when a robot
// goes offline mid-task: once heartbeat lease expires (default 3000 ms) and the
// robot enters Fault, its unentered forward reservations are released immediately
// while its physically occupied segment is marked QUARANTINED until Recovery clears it.

export const DEFAULT_SEGMENTS = Array.from({ length: 24 }, (_, i) => {
  const num = i + 1
  const aisle = Math.floor(i / 4) + 1
  const slot = (i % 4) + 1
  return {
    id: `SEG-${String(num).padStart(2, '0')}`,
    order: num,
    aisle: `Aisle-${aisle}`,
    slot,
    hasWalkwayCrossing: slot === 2 || slot === 3,
  }
})

export class AisleLockManager {
  constructor(segments = DEFAULT_SEGMENTS, leaseDurationMs = 3000) {
    this.leaseDurationMs = leaseDurationMs
    this.segments = new Map()
    for (const seg of segments) {
      this.segments.set(seg.id, {
        ...seg,
        owner: null,        // robotId holding exclusive lock
        status: 'FREE',     // 'FREE' | 'LOCKED' | 'QUARANTINED'
        leaseExpiresAt: 0,
        acquiredAt: 0,
      })
    }
    this.metrics = {
      grants: 0,
      conflicts: 0,
      orderRejections: 0,
      leaseExpirations: 0,
      quarantines: 0,
    }
  }

  /**
   * Atomically acquire a set of aisle segments in strict canonical order.
   * Sorting internally enforces total ordering (breaks Circular Wait), while
   * rejecting unsorted caller requests when `strictOrderCheck` is enabled
   * catches protocol bugs during testing.
   */
  acquireBatch(robotId, segmentIds, nowMs = Date.now(), { strictOrderCheck = false } = {}) {
    if (!Array.isArray(segmentIds) || segmentIds.length === 0) {
      return { ok: false, reason: 'Empty segment request' }
    }

    const uniqueIds = [...new Set(segmentIds)]
    for (const id of uniqueIds) {
      if (!this.segments.has(id)) {
        return { ok: false, reason: `Unknown segment ${id}` }
      }
    }

    const orders = uniqueIds.map((id) => this.segments.get(id).order)
    const isSorted = orders.every((o, i) => i === 0 || o > orders[i - 1])
    if (strictOrderCheck && !isSorted) {
      this.metrics.orderRejections += 1
      return {
        ok: false,
        reason: 'Total-order locking violation: segment IDs must be requested in ascending canonical order',
      }
    }

    const orderedIds = [...uniqueIds].sort(
      (a, b) => this.segments.get(a).order - this.segments.get(b).order,
    )

    // Phase 1: Validate availability (all-or-nothing prevents partial-hold deadlocks)
    for (const id of orderedIds) {
      const seg = this.segments.get(id)
      if (seg.status === 'QUARANTINED' && seg.owner !== robotId) {
        this.metrics.conflicts += 1
        return { ok: false, reason: `Segment ${id} is QUARANTINED by faulted robot ${seg.owner}`, blockedBy: id }
      }
      if (seg.status === 'LOCKED' && seg.owner !== robotId) {
        this.metrics.conflicts += 1
        return { ok: false, reason: `Segment ${id} is LOCKED by ${seg.owner}`, blockedBy: id }
      }
    }

    // Phase 2: Commit locks in ascending order
    for (const id of orderedIds) {
      const seg = this.segments.get(id)
      seg.owner = robotId
      seg.status = 'LOCKED'
      seg.acquiredAt = nowMs
      seg.leaseExpiresAt = nowMs + this.leaseDurationMs
    }
    this.metrics.grants += 1
    return { ok: true, granted: orderedIds }
  }

  /** Renew heartbeat lease for all segments currently owned by robotId. */
  renewLease(robotId, nowMs = Date.now()) {
    let renewed = 0
    for (const seg of this.segments.values()) {
      if (seg.owner === robotId && seg.status === 'LOCKED') {
        seg.leaseExpiresAt = nowMs + this.leaseDurationMs
        renewed += 1
      }
    }
    return renewed
  }

  /** Release a specific segment or all segments owned by robotId. */
  release(robotId, segmentId = null) {
    let released = 0
    for (const seg of this.segments.values()) {
      if (seg.owner === robotId && (!segmentId || seg.id === segmentId)) {
        seg.owner = null
        seg.status = 'FREE'
        seg.leaseExpiresAt = 0
        released += 1
      }
    }
    return released
  }

  /**
   * Handle robot going offline/faulted mid-task:
   *  - Physical occupied segment is QUARANTINED so no other robot collides with it.
   *  - All forward reserved segments are released immediately so traffic can reroute.
   */
  handleRobotFault(robotId, occupiedSegmentId = null) {
    let freed = 0
    let quarantined = null
    for (const seg of this.segments.values()) {
      if (seg.owner !== robotId) continue
      if (occupiedSegmentId && seg.id === occupiedSegmentId) {
        seg.status = 'QUARANTINED'
        seg.leaseExpiresAt = Infinity
        quarantined = seg.id
        this.metrics.quarantines += 1
      } else {
        seg.owner = null
        seg.status = 'FREE'
        seg.leaseExpiresAt = 0
        freed += 1
      }
    }
    return { freed, quarantined }
  }

  /** Reclaim expired leases from silent/offline robots. */
  sweepExpiredLeases(nowMs = Date.now()) {
    const expiredRobots = new Set()
    for (const seg of this.segments.values()) {
      if (seg.status === 'LOCKED' && nowMs > seg.leaseExpiresAt) {
        expiredRobots.add(seg.owner)
        seg.owner = null
        seg.status = 'FREE'
        seg.leaseExpiresAt = 0
        this.metrics.leaseExpirations += 1
      }
    }
    return [...expiredRobots]
  }

  getSnapshot() {
    const list = [...this.segments.values()]
    return {
      total: list.length,
      free: list.filter((s) => s.status === 'FREE').length,
      locked: list.filter((s) => s.status === 'LOCKED').length,
      quarantined: list.filter((s) => s.status === 'QUARANTINED').length,
      segments: list,
      metrics: { ...this.metrics },
    }
  }
}
