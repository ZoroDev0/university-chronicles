# 08 — Phased Commissioning & Rollback Plan

**Project:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  
**Target Fleet:** 120 Autonomous Shelf-Moving Robots & 200 Human Pickers  

> **Mandatory Commissioning Principle:** **Never switch all 120 robots on simultaneously.** Fleet activation must progress through six gated phases with explicit entry gates, exit gates, and mandatory rollback triggers. These phases represent a proposed engineering commissioning framework and **do not constitute physical safety certification**.

---

## Phased Commissioning Matrix

### Phase 0: Offline Simulation & Software Verification
- **Scope:** Zero physical robots on floor; full software simulation (`BinBot` local environment).
- **Entry Gate:** Codebase builds cleanly; database schema initialized; requirements frozen in SRS.
- **Exit Gate:** 100% pass rate on all 64 state-transition tests, concurrent aisle-lock tests, safety-interlock latency tests (`detection_to_stop_command_latency <= 267 ms` under idealized sim conditions), fault reconciliation tests, and all 5 demo scenarios.
- **Rollback Condition:** Any failed safety test, state-machine violation, or unresolved deadlock stops progression to Phase 1.

### Phase 1: One-Robot Controlled Validation (`RB-001`)
- **Scope:** Single robot (`RB-001`) operating in a cordoned test zone with zero human pickers in active aisles; physical braking distance $d_{\text{total}} = v \cdot t_{\text{reaction}} + v^2/(2a)$ measured empirically.
- **Entry Gate:** Phase 0 exit gate signed off by Safety Officer; physical E-stop hardware tested.
- **Exit Gate:** Verified physical stopping within `400 mm` at `1.5 m/s` under full payload; verified sensor accuracy and heartbeat timeout fail-safe.
- **Rollback Condition:** Any physical stopping overshoot, uncommanded movement, or failed E-stop immediately halts hardware and reverts to Phase 0.

### Phase 2: Three-Robot Controlled Trial (`RB-001`, `RB-002`, `RB-003`)
- **Scope:** Three active robots (matching BinBot's default active commissioning configuration) executing conflicting routes (`A-01`), planned fault injection (`RB-003`), and supervised walkway crossing drills.
- **Entry Gate:** Phase 1 empirical braking & sensor validation approved by Safety Officer.
- **Exit Gate:** Zero dual-occupancy incidents; 100% deterministic conflict resolution on shared segments; safe fault reconciliation and task reassignment verified over continuous trial shift.
- **Rollback Condition:** Any dual segment entry, missed crossing stop, or unverified reservation release immediately halts trial and reverts to Phase 1.

### Phase 3: Small Staged Fleet Expansion (10–25 Robots)
- **Scope:** Expand active fleet to 10–25 robots across a bounded warehouse quadrant with supervised human pickers at dedicated stations.
- **Entry Gate:** Phase 2 sign-off; PostgreSQL production lock store validated under load; operator training completed.
- **Exit Gate:** Stable aisle utilization, zero safety interlock bypasses, mean fault recovery time within SLA, zero WebSocket/telemetry stalls.
- **Rollback Condition:** Congestion deadlocks, repeated communication timeouts, or any safety near-miss triggers immediate rollback to Phase 2 (3 robots).

### Phase 4: Larger Staged Fleet Expansion (50–80 Robots)
- **Scope:** Multi-zone operation with 50–80 active robots and majority of human picker stations staffed.
- **Entry Gate:** Phase 3 sign-off; throughput and latency telemetry reviewed by Safety Officer and Operations Manager.
- **Exit Gate:** Sustained safe multi-zone traffic flow, validated fault isolation at scale, confirmed Safety Officer global veto latency across all active units.
- **Rollback Condition:** Elevated stop-command latency, network partition events, or safety officer veto triggers immediate reduction to Phase 3 fleet cap.

### Phase 5: Full 120-Robot Operational Readiness Assessment
- **Scope:** Full 120-robot fleet with 200 human pickers; throughput evaluated against the `900 picks/hour` business objective **without relaxing any safety gate**.
- **Entry Gate:** Phase 4 sign-off; independent physical safety audit complete.
- **Exit Gate:** Formal Operational Readiness Review (ORR) approval by Safety Officer and Operations Manager.
- **Rollback Condition:** Any safety protection degradation, unmitigated collision hazard (`RSK-001`), or Safety Officer veto triggers immediate fleet cap rollback to Phase 4 or full floor halt.
