# Deliverable 2: Software Requirements Specification (SRS) — BinBot

**System:** BinBot — Warehouse Management for a Robotic Fulfilment Centre  
**Fleet Scale:** 120 Shelf-Moving Robots, 200 Human Pickers  
**Targets:** 900 picks/hour (Site Director) vs. Absolute Human Safety Veto (Safety Officer)

---

## 1. Explicit Resolution of the Throughput-vs-Safety Conflict

### 1.1 The Stakeholder Tension
- **Site Director:** Requires **$\ge 900\text{ picks/hour}$** to meet e-commerce fulfilment SLAs.
- **Safety Officer:** Holds **absolute veto power** and does not trade human safety for picks/hour.
- **Core Paradox:** The safest system moves nothing ($0\text{ picks/hr}$); an unconstrained high-speed system risks human injury and triggers a veto ($0\text{ picks/hr}$ anyway).

### 1.2 Architectural & Requirements Resolution: *Safety-Bounded Optimization (Lexicographic Priority)*
Rather than treating throughput and safety as a tunable weighted average, BinBot resolves the conflict **explicitly in the requirements** using a **two-tier lexicographic hierarchy**:

1. **Tier 1 — Hard Safety Invariants (Non-Negotiable Constraints):**
   - Safety requirements (`REQ-SAF-*`) are enforced in an independent, fail-safe onboard Safety PLC + LiDAR safety zone. No fleet-management or throughput optimizer command can override, delay, or weaken a safety halt.
   - If any safety invariant is violated (e.g., stopping distance $> 400\text{ mm}$, brake self-test failure, safety-channel loss), the affected robot (or zone) executes a Category-1 / Category-0 stop immediately.
2. **Tier 2 — Throughput Optimization *Within* the Safe Envelope:**
   - The 900 picks/hour target is achieved **without increasing robot speed above safe limits** by:
     - **Spatial Zoning:** Separating high-speed storage aisles ($1.5\text{ m/s}$, robot-only) from human-shared walkway crossings (adaptive speed cap **$1.0\text{ m/s}$** within $2.0\text{ m}$ of crosswalks).
     - **Fleet Sizing & Utilization:** With 120 robots, 900 picks/hour requires only **$7.5\text{ picks/robot/hour}$** (one pick cycle every **8.0 minutes** per robot), which is comfortably achievable at $1.5\text{ m/s}$ cruising and $1.0\text{ m/s}$ at crossings, leaving a **~12% fleet capacity reserve** for charging, rerouting, and human-crossing pauses.
     - **Deadlock-Free Aisle Locking & Batch Task Allocation:** Eliminating aisle deadlocks and assigning nearby pods to pick stations maximizes picks/hour without sacrificing braking margins.

> **Justification:** Both stakeholders succeed simultaneously. The Safety Officer gets mathematically guaranteed, hardware-enforced stopping distances ($\le 400\text{ mm}$) with zero software bypasses; the Site Director gets $\ge 900\text{ picks/hour}$ through smart zoning, low cycle demand ($7.5\text{ picks/robot/hr}$), and deadlock-free scheduling rather than unsafe speed.

---

## 2. Derivation of the Detection-to-Brake Latency Requirement

### 2.1 Given Safety Rule
> A robot travelling at $v = 1.5\text{ m/s}$ must come to a complete halt within $d_{\max} = 400\text{ mm} = 0.40\text{ m}$ of a detected human.

### 2.2 Kinematic Derivation
Total stopping distance is the sum of distance travelled during detection-to-brake latency ($d_{\text{latency}}$) and mechanical braking distance ($d_{\text{braking}}$):

$$d_{\text{total}} = d_{\text{latency}} + d_{\text{braking}} = v \cdot t_{\text{latency}} + \frac{v^2}{2a} \le d_{\max}$$

Solving for the maximum allowable detection-to-brake latency $t_{\text{latency}}$:

$$t_{\text{latency}} \le \frac{d_{\max} - \frac{v^2}{2a}}{v}$$

1. **Physical Minimum Deceleration (Zero-Latency Limit):**
   $$a_{\min} = \frac{v^2}{2 d_{\max}} = \frac{1.5^2}{2 \times 0.40} = 2.8125\text{ m/s}^2$$
   Any brake deceleration below $2.8125\text{ m/s}^2$ makes halting within $400\text{ mm}$ physically impossible regardless of software speed.

2. **Sensitivity Analysis Across Realistic AMR Emergency Decelerations:**

| Emergency Deceleration $a$ | Braking Distance $d_{\text{brake}}$ | Latency Distance Budget $d_{\text{latency}}$ | Max Latency $t_{\text{latency, max}}$ | Feasibility / Notes |
|---:|---:|---:|---:|---|
| $3.5\text{ m/s}^2$ | 321.43 mm | 78.57 mm | 52.38 ms | Tight; high risk of latency overrun |
| $4.0\text{ m/s}^2$ (Degraded floor) | 281.25 mm | 118.75 mm | **79.17 ms** | Worst-case dusty concrete |
| **$4.5\text{ m/s}^2$ (Nominal design)** | **250.00 mm** | **150.00 mm** | **100.00 ms** | **Pod-stable ($0.46g$), dry concrete** |
| $5.0\text{ m/s}^2$ | 225.00 mm | 175.00 mm | 116.67 ms | Higher shelf-tipping risk |
| $\infty$ (Theoretical ceiling) | 0.00 mm | 400.00 mm | 266.67 ms | Unphysical (instantaneous stop) |

3. **Selected Design Requirement & Latency Budget Breakdown:**
   - **Hard Physical Ceiling (at $a = 4.5\text{ m/s}^2$):** $t_{\text{latency}} \le \mathbf{100\text{ ms}}$ ($\implies d_{\text{total}} = 150 + 250 = 400\text{ mm}$).
   - **Testable Operational Requirement (with 25% safety margin for degraded friction down to $a = 4.0\text{ m/s}^2$):**
     $$t_{\text{latency}} \le \mathbf{75\text{ ms}} \quad (99.99\text{th percentile})$$
     At $t_{\text{latency}} = 75\text{ ms}$:
     - Nominal floor ($4.5\text{ m/s}^2$): $d_{\text{total}} = 112.5 + 250.0 = \mathbf{362.5\text{ mm}}$ ($37.5\text{ mm}$ margin).
     - Degraded floor ($4.0\text{ m/s}^2$): $d_{\text{total}} = 112.5 + 281.25 = \mathbf{393.75\text{ mm}} < 400\text{ mm}$ ($6.25\text{ mm}$ margin).

   - **75 ms End-to-End Budget Allocation:**
     - Safety LiDAR scan acquisition (40 Hz): `25 ms`
     - Onboard object/human classification & safety-zone check: `20 ms`
     - Safety PLC trip & STO (Safe Torque Off) command: `10 ms`
     - Electromechanical brake engagement delay: `15 ms`
     - Jitter / margin reserve: `5 ms`
     - **Total:** `75 ms` (executed **100% locally on the robot**, never dependent on Wi-Fi/WMS).

---

## 3. Functional & Safety Requirements

### 3.1 Safety Requirements (`REQ-SAF`)
- **REQ-SAF-01 (Testable Latency & Stopping Distance):** When travelling at $v \le 1.5\text{ m/s}$ with emergency braking deceleration $a \ge 4.5\text{ m/s}^2$ (nominal) or $a \ge 4.0\text{ m/s}^2$ (degraded), the onboard safety subsystem **shall** detect a human entering the protective field and engage full electromechanical braking within **$\le 75\text{ ms}$** (99.99th percentile; hard ceiling $100\text{ ms}$), bringing the robot to $0\text{ m/s}$ within **$\le 400\text{ mm}$** of the detection point.
- **REQ-SAF-02 (Local Autonomy):** Human-crossing emergency braking **shall** execute onboard the robot's safety controller without waiting for any message from the central WMS or floor Wi-Fi network.
- **REQ-SAF-03 (Walkway Speed Cap):** Within $2.0\text{ m}$ of any marked human walkway crossing, BinBot **shall** enforce an automatic speed cap of **$1.0\text{ m/s}$**, providing $> 160\text{ mm}$ of extra stopping margin even under worst-case friction.
- **REQ-SAF-04 (Safety Officer Veto):** If fleet-wide telemetry detects any robot exceeding $75\text{ ms}$ p99.99 braking latency or failing a periodic brake self-test, the Safety Officer console **shall** allow an immediate one-click Zone or Floor Veto Halt that transitions active robots to `Fault` (safe stop) within $500\text{ ms}$.

### 3.2 Task Allocation & Throughput Requirements (`REQ-TSK`)
- **REQ-TSK-01:** BinBot **shall** dynamically allocate picking tasks across up to 120 robots and 200 human pickers to sustain **$\ge 900\text{ picks/hour}$** during Phase 4 normal operations while respecting all `REQ-SAF` constraints.
- **REQ-TSK-02:** Only robots in the `Idle` state with battery $\ge 25\%$ and valid safety self-test certification **shall** be eligible for `Idle -> Assigned` task dispatch.

### 3.3 Aisle-Segment Locking Requirements (`REQ-LCK`)
- **REQ-LCK-01 (Mutual Exclusion):** At most **one** robot **shall** hold an exclusive lock on any aisle segment (`SEG-01`..`SEG-24`) at any instant.
- **REQ-LCK-02 (Deadlock Freedom):** All multi-segment path reservations **shall** be acquired atomically in strict ascending canonical segment-ID order (`SEG-01 < SEG-02 < ... < SEG-24`) so circular wait is structurally impossible.
- **REQ-LCK-03 (Bounded Lease):** Every segment lock **shall** carry a $3000\text{ ms}$ heartbeat lease; failure to renew transitions the robot to `Fault`.

### 3.4 Fault Handling & Offline Mid-Task Requirements (`REQ-FLT`)
- **REQ-FLT-01 (Offline Detection):** If a robot misses 3 consecutive heartbeats ($3 \times 500\text{ ms} = 1500\text{ ms}$), the WMS **shall** declare the robot offline, transition its twin to `Fault`, and trigger onboard autonomous safe-stop on the robot upon watchdog expiry ($1500\text{ ms}$).
- **REQ-FLT-02 (Quarantine & Re-routing):** When a robot enters `Fault` mid-task, its physically occupied segment **shall** be marked `QUARANTINED` (preventing collisions), while all unentered forward segment locks **shall** be released immediately so other robots reroute around the faulted unit.
- **REQ-FLT-03 (Task Reassignment):** Any uncompleted pick task held by a faulted robot **shall** be returned to the dispatch queue within $2000\text{ ms}$ unless the pod is physically carried on the faulted robot, in which case an operator recovery ticket is raised.
- **REQ-FLT-04 (Controlled Recovery):** A faulted robot **shall** only leave `Fault` via `Fault -> Recovery -> Idle` after diagnostics pass, physical clearance is verified, and all locks/quarantines are released.
