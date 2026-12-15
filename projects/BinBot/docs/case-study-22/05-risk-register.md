# Deliverable 5: Risk Register, RMMM Plans & Unacceptable-Risk Statement — BinBot

**System:** BinBot — Warehouse Management for a Robotic Fulfilment Centre  
**Scoring Scale:** Probability $P \in [1..5]$, Impact $I \in [1..5]$, Risk Exposure $R = P \times I$ (Max 25).

---

## 1. Scored Risk Register

| Risk ID | Risk Event | Category | Prob ($P$) | Impact ($I$) | Score ($P \times I$) | Priority |
|---|---|---|---:|---:|---:|---|
| **RSK-01** | **Human-Robot Collision at Walkway Crossing** (braking distance $> 400\text{ mm}$ due to latency overrun or degraded brake/floor friction) | Safety / Physical | 2 | **5** | **10** | **CRITICAL (UNACCEPTABLE)** |
| **RSK-02** | **Floor Network Partition / Split-Brain** (Wi-Fi/5G outage isolates robots from central AisleLockManager, risking dual entry or fleet stall) | Network / Safety | 3 | **5** | **15** | **HIGH** |
| **RSK-03** | **Aisle-Segment Deadlock** (multi-robot circular wait halts fulfilment aisles and collapses picks/hr) | Concurrency / Ops | 2 | **4** | **8** | **MEDIUM-HIGH** |
| **RSK-04** | **Robot Offline Mid-Task Carrying Pod** (battery failure / crash blocks aisle segment and strands order) | Reliability / Ops | 4 | **3** | **12** | **HIGH** |
| **RSK-05** | **Throughput Shortfall ($< 900\text{ picks/hr}$)** (excessive safety slowdowns or inefficient task allocation misses Site Director SLA) | Business / SLA | 3 | **3** | **9** | **MEDIUM** |
| **RSK-06** | **Invalid State Transition Defect** (race condition lets a `Fault` robot accept `Moving` command) | Software / Safety | 2 | **5** | **10** | **CRITICAL** |

---

## 2. RMMM Plans (Mitigation, Monitoring, Management)

### RSK-01: Human-Robot Collision at Walkway Crossing
- **Mitigation:** Execute LiDAR-to-brake stopping **100% locally** on an independent SIL-2 Safety PLC ($\le 75\text{ ms}$ p99.99 budget); enforce a $1.0\text{ m/s}$ adaptive speed cap within $2\text{ m}$ of human walkways; run daily automated brake-friction self-tests before `Idle` clearance.
- **Monitoring:** Continuous onboard telemetry of p99/p99.99 perception-to-brake latency, LiDAR occlusion alerts, and wheel-slip deceleration readings streamed to the Safety Officer console.
- **Management (Contingency):** If any robot records latency $> 75\text{ ms}$ or deceleration $< 4.0\text{ m/s}^2$, it is immediately latched into `Fault` (hard stop) and quarantined from service; if $\ge 2$ robots show degraded friction in the same zone, the Safety Officer triggers an immediate Zone Veto Halt and floor-cleaning/inspection protocol.

### RSK-02: Floor Network Partition / Split-Brain
- **Mitigation:** Deploy dual-path redundant floor networking (Wi-Fi 6E + Private 5G fallback) and Active-Standby Raft consensus for `AisleLockManager`. Crucially, robots operate **fail-safe on partition**: if a robot misses 3 heartbeats ($1500\text{ ms}$), its onboard watchdog halts the robot *in place* inside its currently owned segment—it **never** enters an unlocked segment during a partition.
- **Monitoring:** Per-AP packet loss, round-trip latency, Raft leader heartbeat health, and count of simultaneous heartbeat timeouts across the 120-robot fleet.
- **Management (Contingency):** On partition detection, WMS freezes new dispatches, holds all occupied segments in `QUARANTINED` state until link recovery, and executes staggered `Fault -> Recovery -> Idle` re-synchronization (10 robots/batch) so no split-brain dual-lock can occur.

### RSK-03: Aisle-Segment Deadlock
- **Mitigation:** Eliminate Circular Wait structurally using **Strict Total Ordering** (`SEG-01 < ... < SEG-24`) + **Atomic All-or-Nothing Batch Acquisition** (`AisleLockManager.acquireBatch`) + $3000\text{ ms}$ bounded lease watchdogs.
- **Monitoring:** Track lock conflict rate, wait-queue depth per aisle, and zero-tolerance alert on any lock held $> 15\text{ s}$ without robot motion.
- **Management (Contingency):** If a physical obstruction (e.g., dropped carton) causes a non-lock livelock, WMS quarantines the obstructed segment, releases forward reservations, and reroutes waiting robots via alternate perimeter lanes.

### RSK-04: Robot Offline Mid-Task Carrying Pod
- **Mitigation:** Enforce $\ge 25\%$ battery floor for task dispatch (`REQ-TSK-02`), dual-cell power telemetry, and immediate `handleRobotFault()` quarantine of only the physically occupied segment while freeing all forward reserved segments.
- **Monitoring:** Live fault counter in BinBot Control Tower, battery drain rate anomalies, and Mean Time To Recovery (MTTR).
- **Management (Contingency):** Automatically re-queue unpicked orders within $2\text{ s}$; dispatch floor technician with mobile recovery tablet to inspect pod, clear fault, and authorize `Fault -> Recovery -> Idle`.

---

## 3. Explicit Unacceptable-Risk Statement

> **Unacceptable Risk: `RSK-01` — Any Operating Condition Where a Robot Cannot Guarantee a Complete Halt Within $\le 400\text{ mm}$ of a Detected Human (and `RSK-06` — Unverified Recovery From `Fault` to `Moving`).**
>
> **Policy:** BinBot **will NEVER accept, defer, or trade away `RSK-01`** for throughput, schedule compression, or cost savings. Unlike throughput shortfall (`RSK-05`, which is a recoverable business risk) or single-robot downtime (`RSK-04`, which is an operational nuisance), a human collision carries irreversible physical harm, legal liability, and immediate facility shutdown. Even if probability is low ($P=2$), the catastrophic impact ($I=5$) places `RSK-01` strictly outside the acceptable risk appetite. Consequently, the Safety Officer's Veto is an unconditional architectural invariant: **if the 400 mm / 75 ms safety envelope cannot be verified, the affected robots do not move.**
