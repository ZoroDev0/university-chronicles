# Deliverable 6: Project Management & Phased Commissioning Plan — BinBot

**Schedule Baseline:** Embedded COCOMO — **15.23 Months** (~66 Weeks), **283.17 PM**, **19 Engineers**  
**Core Principle:** *The first failure on the warehouse floor must involve **3 robots**, never **120**.*

---

## 1. Work Breakdown Structure (WBS)

```text
1.0 BinBot Robotic Fulfilment Programme (283.17 PM)
├── 1.1 Inception & Safety Requirements Engineering (32 PM)
│   ├── 1.1.1 Stakeholder Conflict Resolution (Director vs Safety Officer)
│   ├── 1.1.2 Safety Kinematics & 75ms/400mm SRS Baseline
│   └── 1.1.3 Hazard Analysis (ISO 3691-4 / SIL-2) & Risk Register
├── 1.2 Architecture & Safety-Critical Design (46 PM)
│   ├── 1.2.1 Deadlock-Free Total-Order AisleLockManager Design
│   ├── 1.2.2 8-State Robot FSM & Fault/Recovery Protocol
│   └── 1.2.3 Floor Network (Wi-Fi 6E / 5G HA) & Safety PLC Interlock Design
├── 1.3 Core Software & Embedded Implementation (95 PM)
│   ├── 1.3.1 Onboard Safety PLC & LiDAR Braking Firmware (<= 75 ms)
│   ├── 1.3.2 Fleet Coordinator, Task Allocator & AisleLockManager
│   └── 1.3.3 BinBot · WareTrack 3D Control Tower & Safety Veto UI
├── 1.4 Verification, Simulation & Formal QA (62 PM)
│   ├── 1.4.1 64-Case State-Transition Automated Test Suite
│   ├── 1.4.2 10,000-Trial Human-Crossing Monte Carlo Simulation
│   └── 1.4.3 Hardware-in-the-Loop (HIL) Braking & Partition Chaos Testing
└── 1.5 Phased Floor Commissioning & Handover (48.17 PM)
    ├── 1.5.1 Phase 0: Digital Twin & Shadow Dry-Run (0 live robots)
    ├── 1.5.2 Phase 1: Isolated Pilot (3 Robots, 10 Pickers)
    ├── 1.5.3 Phase 2: Single Zone Expansion (15 Robots, 35 Pickers)
    ├── 1.5.4 Phase 3: Half-Floor Operations (60 Robots, 100 Pickers)
    └── 1.5.5 Phase 4: Full Fleet Production (120 Robots, 200 Pickers)
```

---

## 2. Project Schedule (15.2-Month Embedded COCOMO Timeline)

```mermaid
flowchart LR
    M1["M1-M2: SRS, Safety Spec & Risk Baseline"] --> M3["M3-M5: Architecture, Locking Proof & Network Design"]
    M3 --> M6["M6-M10: Core Firmware, LockMgr, Task Engine & 3D UI"]
    M6 --> M11["M11-M12: 64-Case FSM QA, 10k Human-Crossing Sim & HIL"]
    M11 --> M13["M13: Phase 1 Pilot (3 Robots) -> Phase 2 (15 Robots)"]
    M13 --> M14["M14: Phase 3 Half-Floor (60 Robots)"]
    M14 --> M15["M15-M15.2: Phase 4 Full Fleet (120 Robots) & Sign-off"]
```

| WBS Package | Start | End | Duration | Staffing (Avg) | Key Milestone |
|---|---|---|---:|---:|---|
| 1.1 Inception & SRS | Month 1 | Month 2 | 2.0 mo | 16 | Safety Officer signs off SRS (`REQ-SAF-01`) |
| 1.2 Architecture & Design | Month 3 | Month 5 | 3.0 mo | 15 | Deadlock proof & UML Design Pack approved |
| 1.3 Implementation | Month 6 | Month 10 | 5.0 mo | 19 | Feature-complete 38 KLOC build |
| 1.4 Verification & HIL QA | Month 11 | Month 12 | 2.0 mo | 24 | 64/64 FSM + 10,000/10,000 Sim PASS |
| 1.5 Phased Commissioning | Month 13 | Month 15.2 | 3.2 mo | 18 | 900 picks/hr sustained with 0 safety vetoes |

---

## 3. Phased Robot Commissioning Plan (3 → 15 → 60 → 120)

Switching all 120 robots on at once turns a minor wireless or locking bug into a warehouse-wide safety incident. BinBot introduces robots in **five gated phases** (selectable live in the **BinBot · WareTrack 3D** panel):

| Phase | Robots | Pickers | Speed Cap | Duration | Objective |
|---|---:|---:|---:|---|---|
| **Phase 0: Shadow Sim** | 0 live (120 sim) | 0 | 1.5 m/s (sim) | 2 weeks | Replay live warehouse orders in digital twin; verify 0 deadlocks |
| **Phase 1: Pilot** | **3** | 10 | 1.0 m/s | 2 weeks | First live floor test in 1 barricaded aisle; **first failure hits only 3 bots** |
| **Phase 2: Single Zone** | **15** | 35 | 1.2 m/s | 3 weeks | Validate multi-aisle locking, walkway crossings, and mid-task fault recovery |
| **Phase 3: Half Floor** | **60** | 100 | 1.5 m/s | 3 weeks | Stress-test Wi-Fi/5G roaming, Raft lock throughput, and 450+ picks/hr |
| **Phase 4: Full Fleet** | **120** | 200 | 1.5 m/s | 3 weeks+ | Full SLA validation: **$\ge 900\text{ picks/hr}$** with 0 safety violations |

---

## 4. Quantitative Acceptance Gates (Joint Sign-Off Required)

Advancing from Phase $N$ to Phase $N+1$ requires **both** the Safety Officer and Site Director to sign off **every** gate criterion:

1. **Safety Gate (Safety Officer Veto Authority):**
   - **0** human-crossing stopping distances $> 400\text{ mm}$ across all physical dummy-crossing tests and live floor runs.
   - **99.99th percentile** onboard detection-to-brake latency $\le 75\text{ ms}$.
   - **100%** pass rate on unannounced mid-task offline fault drills (quarantine engaged within $1500\text{ ms}$, forward locks freed immediately).
2. **Reliability & Concurrency Gate (Lead Systems Engineer):**
   - **0** aisle-segment deadlocks and **0** invalid state transitions logged over 72 continuous hours of operation.
   - Mean Time To Recovery (MTTR) for a faulted robot $\le 5\text{ minutes}$.
3. **Throughput Gate (Site Director):**
   - Phase 1: $\ge 22\text{ picks/hr}$ | Phase 2: $\ge 115\text{ picks/hr}$ | Phase 3: $\ge 450\text{ picks/hr}$ | Phase 4: **$\ge 900\text{ picks/hr}$** sustained over 3 consecutive 8-hour shifts.

---

## 5. Rollback Procedure

If any Acceptance Gate fails or a Safety Officer Veto is triggered during Phase $N$:

1. **Immediate Containment ($t < 500\text{ ms}$):** Trigger Safety Officer Zone/Floor Veto Halt. All active robots transition to `Fault` (safe stop) and hold their occupied segment in `QUARANTINED`.
2. **Safe Evacuation & Stabilization ($t < 5\text{ min}$):** Human pickers clear robotic aisles; technicians inspect any faulted robot and preserve onboard black-box logs (LiDAR frames, PLC timestamps, FSM history).
3. **Phase Step-Down:** Roll back fleet allocation to **Phase $N-1$** (e.g., Phase 3 $\to$ Phase 2: 60 $\to$ 15 robots; or Phase 1 $\to$ Phase 0 manual picking) via the Commissioning Phase selector, parking excess robots in charging bays.
4. **Root-Cause & Regression Lock:** No re-promotion to Phase $N$ is permitted until the root cause is reproduced in the `tests/binbot.test.js` / simulation suite, patched, and re-verified through the full 64-case FSM + 10,000-trial human-crossing regression gate with fresh Safety Officer sign-off.
