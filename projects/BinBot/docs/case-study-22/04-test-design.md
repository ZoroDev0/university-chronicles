# Deliverable 4: Test Design & Quality Assurance — BinBot

**System:** BinBot — Warehouse Management for a Robotic Fulfilment Centre  
**Automated Implementation:** [`src/core/robotStateMachine.js`](../../src/core/robotStateMachine.js), [`src/core/safetyMonitor.js`](../../src/core/safetyMonitor.js), [`tests/binbot.test.js`](../../tests/binbot.test.js)

---

## 1. Complete $8 \times 8$ State-Transition Test Matrix (64 Cases)

The BinBot robot lifecycle has **8 states**: `Idle`, `Assigned`, `Moving`, `Lifting`, `Transporting`, `Delivering`, `Fault`, and `Recovery`.  
Testing only the "happy path" misses where real safety defects hide: **invalid transitions** (e.g., jumping directly from `Fault` to `Moving`, or skipping `Lifting` to `Delivering`, or returning to `Idle` while carrying a shelf pod in `Transporting`).

### 1.1 Compact $8 \times 8$ Transition Truth Matrix
Legend: **V** = Valid Transition (15 cases) | **X** = Invalid Transition — Must Be Rejected & State Preserved (49 cases)

| From \ To | Idle | Assigned | Moving | Lifting | Transporting | Delivering | Fault | Recovery |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Idle** | X | **V** | X | X | X | X | **V** | X |
| **Assigned** | X | X | **V** | X | X | X | **V** | X |
| **Moving** | X | X | X | **V** | X | X | **V** | X |
| **Lifting** | X | X | X | X | **V** | X | **V** | X |
| **Transporting** | X | X | X | X | X | **V** | **V** | X |
| **Delivering** | **V** | X | X | X | X | X | **V** | X |
| **Fault** | X | X | X | X | X | X | X | **V** |
| **Recovery** | **V** | X | X | X | X | X | **V** | X |

- **Total Matrix Cases:** $8 \times 8 = \mathbf{64}$
- **Valid Transitions:** **15** (6 nominal lifecycle + 7 fault entries + 2 recovery transitions)
- **Invalid Transitions:** **49** (8 self-loops + 41 illegal state jumps)

### 1.2 High-Severity Invalid Transition Test Cases (Where Real Defects Hide)

| Test ID | Attempted Transition | Trigger Injected | Expected Outcome | Real-World Failure Prevented |
|---|---|---|---|---|
| `TC-ST-51` | `Fault -> Moving` | Stale dispatch command arrives after E-Stop | **REJECT**, remain in `Fault` | Robot resumes driving before human/obstacle cleared |
| `TC-ST-49` | `Fault -> Idle` | Operator UI bypasses diagnostics | **REJECT**, remain in `Fault` | Unverified damaged robot re-allocated to live aisles |
| `TC-ST-33` | `Transporting -> Idle` | Premature task cancel mid-aisle | **REJECT**, remain in `Transporting` | Robot drops pod or orphans aisle locks mid-corridor |
| `TC-ST-19` | `Moving -> Transporting` | Sensor glitch skips `Lifting` | **REJECT**, remain in `Moving` | Robot drives to pick station with empty/unsecured pod |
| `TC-ST-25` | `Lifting -> Idle` | Cancel while lift actuator is extended | **REJECT**, remain in `Lifting` | Shelf pod destabilizes or tips during uncommanded drive |
| `TC-ST-08` | `Idle -> Recovery` | Spurious recovery broadcast | **REJECT**, remain in `Idle` | Unnecessary homing cycle disrupts aisle availability |
| `TC-ST-60` | `Recovery -> Moving` | Immediate dispatch during homing | **REJECT**, remain in `Recovery` | Robot enters aisle without valid localization/locks |
| `TC-ST-55` | `Fault -> Fault` | Duplicate fault packet | **REJECT** (idempotent latch) | Prevents infinite fault-log storm / alarm flooding |

All **64 transitions** are automatically executed by `runStateTransitionTestSuite()` in [`src/core/robotStateMachine.js`](../../src/core/robotStateMachine.js) and verified via `npm test`.

---

## 2. Simulation-Based Test Plan — Human-Crossing Case

### 2.1 Objective
Verify `REQ-SAF-01` (robot travelling at $1.5\text{ m/s}$ halts within $\le 400\text{ mm}$ of a detected human) across nominal, boundary, degraded-friction, and fault-injected latency conditions **before** any physical robot enters a human-shared walkway.

### 2.2 Simulation Environment
- **Physics & Kinematics Engine:** [`src/core/safetyMonitor.js`](../../src/core/safetyMonitor.js) (`simulateHumanCrossing`) integrated into the BinBot Control Panel (`Safety 400mm` tab).
- **Kinematic Formula:** $d_{\text{total}} = v \cdot (t_{\text{latency}} + t_{\text{jitter}}) + \frac{v^2}{2a}$.
- **Acceptance Oracle:** `PASS` iff $d_{\text{total}} \le 400.0\text{ mm}$; otherwise `FAIL` and Safety Officer Veto must assert.

### 2.3 Simulation Test Scenarios

| Case ID | Scenario Description | Speed $v$ | Latency $t$ | Decel $a$ | Reaction Dist | Braking Dist | Total Stop Dist | Expected Outcome |
|---|---|---:|---:|---:|---:|---:|---:|---|
| `SIM-HC-01` | Nominal design target (dry concrete) | 1.5 m/s | 68 ms | 4.5 m/s² | 102.00 mm | 250.00 mm | **352.00 mm** | **PASS** (+48.0 mm margin) |
| `SIM-HC-02` | Design latency ceiling (`REQ-SAF-01`) | 1.5 m/s | 75 ms | 4.5 m/s² | 112.50 mm | 250.00 mm | **362.50 mm** | **PASS** (+37.5 mm margin) |
| `SIM-HC-03` | Degraded dusty floor friction | 1.5 m/s | 75 ms | 4.0 m/s² | 112.50 mm | 281.25 mm | **393.75 mm** | **PASS** (+6.25 mm margin) |
| `SIM-HC-04` | Exact physical boundary | 1.5 m/s | 100 ms | 4.5 m/s² | 150.00 mm | 250.00 mm | **400.00 mm** | **PASS** (0.0 mm margin) |
| `SIM-HC-05` | Latency overrun fault injection | 1.5 m/s | 115 ms | 4.5 m/s² | 172.50 mm | 250.00 mm | **422.50 mm** | **FAIL -> SAFETY VETO** |
| `SIM-HC-06` | Walkway speed-cap mitigation (`REQ-SAF-03`) | 1.0 m/s | 115 ms | 4.0 m/s² | 115.00 mm | 125.00 mm | **240.00 mm** | **PASS** (+160.0 mm margin) |

### 2.4 Hardware-in-the-Loop (HIL) & Monte Carlo Extension
Prior to Phase 1 floor commissioning (3 robots), run **10,000 Monte Carlo crossing trials** varying human entry angle ($0^\circ\text{–}180^\circ$), sensor jitter ($\pm 8\text{ ms}$), pod payload mass ($0\text{–}500\text{ kg}$), and floor friction ($\mu \in [0.45, 0.70]$). Release Gate requires **0 violations out of 10,000 trials** ($100\%$ compliance with $\le 400\text{ mm}$).
