<div align="center">

# BinBot

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/Vite-30363d?style=flat-square" alt="Vite">
  <img src="https://img.shields.io/badge/Three.js-30363d?style=flat-square" alt="Three.js">
</p>

<p align="center"><a href="https://web-production-e40f9cef.up.railway.app/"><b>Open the live site</b></a> · <a href="docs/case-study-22/pdf/00_BinBot_Complete_Case_Study_22_Report.pdf">Report</a> · <a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


**Robotic Fulfilment Centre Control Tower — 3D Warehouse Management System & SEPM Engineering Suite**
<br>120 Shelf-Moving Robots · 200 Human Pickers · 900 Picks/Hour · 400 mm / ≤ 75 ms Safety Halo · 5 Indian Fulfilment Hubs

Three.js · Vite 8 · Vanilla JS (ESM) · Node Test Runner · Embedded COCOMO (38 KLOC) · ISO 3691-4 / SIL-2

![Course](https://img.shields.io/badge/B.Tech%20CSE-Sem%20III%20%C2%B7%20Case%20Study%2022-2f5bea?style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-0.186-0b0f19?style=flat-square&logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white)
![COCOMO](https://img.shields.io/badge/COCOMO-Embedded%20283.17%20PM-1d4ed8?style=flat-square)
![Safety](https://img.shields.io/badge/Safety-%E2%89%A4%20400mm%20%2F%2075ms-16a34a?style=flat-square)
![Tests](https://img.shields.io/badge/tests-64%20FSM%20%2B%206%20suites%20passing-22C55E?style=flat-square)

<p align="center">
  <a href="#visual-walkthrough--indian-hubs"><b>▶ Walkthrough</b></a> ·
  <a href="docs/case-study-22/BinBot_Case_Study_22_Report.docx"><b>📄 Full Report (Word)</b></a> ·
  <a href="docs/case-study-22/pdf/00_BinBot_Complete_Case_Study_22_Report.pdf"><b>📕 Full Report (PDF)</b></a> ·
  <a href="#sepm-deliverables-6-standalone-word--pdf-reports"><b>📁 6 Standalone Docs</b></a> ·
  <a href="#uml--engineering-diagrams"><b>📊 UML & Diagrams</b></a> ·
  <a href="#quick-start-windows-powershell"><b>🚀 Quick Start</b></a>
</p>

<img src="docs/media/binbot-walkthrough.gif" width="860" alt="BinBot 3D Control Tower walkthrough: 5 Indian hubs, 400 mm safety curve, and 8-state UML FSM" />

<sub>Automated visual walkthrough across BinBot's 5 Indian fulfilment hubs, 400 mm safety physics curve, and 64-case robot state machine.</sub>

</div>

---

> **Academic project:** **B.Tech CSE (2025–29) · Software Engineering & Project Management (Semester III) · Case Study No. 22**
> **Operator / Author:** **Sasanka (Zoro)** · zorodev.exe@gmail.com
> **Full combined report:** [BinBot_Case_Study_22_Report.docx](docs/case-study-22/BinBot_Case_Study_22_Report.docx) · **Master Markdown Index:** [docs/case-study-22/README.md](docs/case-study-22/README.md)

> [!TIP]
> **Throughput-vs-Safety Resolution (Lexicographic Priority):** Tier-1 safety ($\le 400\text{ mm}$ stop at $1.5\text{ m/s}$ via $\le 75\text{ ms}$ local SIL-2 PLC braking) is hardware-enforced and can never be overridden by fleet software. Across 120 robots, **900 picks/hour** requires only **7.5 picks/robot/hour**, achieved cleanly through spatial zoning ($1.0\text{ m/s}$ at walkways) and deadlock-free total-order aisle locking.

> [!CAUTION]
> **Explicit Unacceptable-Risk Policy (`RSK-01`):** BinBot will **never** accept, defer, or trade away any operating condition where a robot cannot guarantee a complete halt within **$\le 400\text{ mm}$** of a detected human. If the $400\text{ mm} / 75\text{ ms}$ safety envelope cannot be verified, the Safety Officer Veto halts the affected robots immediately.

---

## Contents

- [Why BinBot](#why-binbot)
- [Visual Walkthrough & Indian Hubs](#visual-walkthrough--indian-hubs)
- [UML & Engineering Diagrams](#uml--engineering-diagrams)
- [SEPM Deliverables (6 Standalone Word Reports)](#sepm-deliverables-6-standalone-word-reports)
- [Key Verified Figures (Case Study 22)](#key-verified-figures-case-study-22)
- [How It Works](#how-it-works)
- [5-Minute Demo & Viva Script](#5-minute-demo--viva-script)
- [Quick Start (Windows PowerShell)](#quick-start-windows-powershell)
- [Automated Tests](#automated-tests)
- [Repository Structure](#repository-structure)

---

## Why BinBot

Deploying **120 autonomous shelf-moving robots** alongside **200 human pickers** puts throughput and physical safety in direct tension: the safest system moves nothing, while an unconstrained high-speed fleet risks human injury and triggers an immediate Safety Officer shutdown. BinBot resolves this tension in both **requirements** and **running software**:

- **Safety-First Hardware Autonomy:** Emergency braking executes 100% locally on each robot's SIL-2 Safety PLC + 40 Hz LiDAR within **$\le 75\text{ ms}$** (p99.99; `100 ms` physical ceiling at $4.5\text{ m/s}^2$) — zero Wi-Fi or WMS dependency.
- **Provably Deadlock-Free Locking:** `AisleLockManager` breaks Coffman's Circular Wait using **Strict Total Ordering** (`SEG-01 < ... < SEG-24`) + atomic all-or-nothing batch reservation + `3000 ms` heartbeat leases.
- **Exhaustive State-Transition Guards:** All **64** `(from, to)` transitions across the 8-state robot lifecycle (**15 valid**, **49 invalid**) are verified automatically so defects like `Fault → Moving` can never slip onto the floor.
- **Phased Commissioning (`3 → 15 → 60 → 120`):** The first live floor failure involves at most **3 pilot robots** at $1.0\text{ m/s}$, never 120.

---

## Visual Walkthrough & Indian Hubs

<table>
  <tr>
    <td width="50%"><img src="public/assets/ref/01_wh01_overview.jpg" alt="WH-01 Bhiwandi Logistics Hub Mumbai" /><br /><sub><b>WH-01 · Bhiwandi Logistics Hub (Mumbai, MH):</b> Live 3D depot overview, yard staging, and dock bays.</sub></td>
    <td width="50%"><img src="public/assets/ref/15_wh02_overview.jpg" alt="WH-02 Whitefield Distribution Centre Bengaluru" /><br /><sub><b>WH-02 · Whitefield Distribution Centre (Bengaluru, KA):</b> High-volume distribution centre with 4 automated bays.</sub></td>
  </tr>
  <tr>
    <td><img src="public/assets/ref/17_wh03_overview.jpg" alt="WH-03 Sriperumbudur Cold Chain Chennai" /><br /><sub><b>WH-03 · Sriperumbudur Cold Chain (Chennai, TN):</b> Insulated cold-store bays with reefer fleet telemetry.</sub></td>
    <td><img src="public/assets/ref/23_wh05_overview.jpg" alt="WH-05 Shamshabad Robotics Hub Hyderabad" /><br /><sub><b>WH-05 · Shamshabad Robotics Hub (Hyderabad, TS):</b> Full-scale Phase 4 automated fulfilment hub.</sub></td>
  </tr>
</table>

<details>
<summary><b>More 3D screens</b> (Kundli Delhi NCR Cross-Dock, Fleet Selection, Docking Paths, Fault & Charger Telemetry)</summary>

<table>
  <tr>
    <td width="50%"><img src="public/assets/ref/21_wh04_overview.jpg" alt="WH-04 Kundli Cross-Dock Hub Delhi NCR" /><br /><sub><b>WH-04 · Kundli Cross-Dock Hub (Delhi NCR)</b></sub></td>
    <td width="50%"><img src="public/assets/ref/02_wh01_forklift_selected.jpg" alt="Fleet unit selected" /><br /><sub><b>Live Fleet Inspection &amp; Camera Follow</b></sub></td>
  </tr>
  <tr>
    <td><img src="public/assets/ref/12_wh04_truck_docking_path.jpg" alt="Docking path overlay" /><br /><sub><b>Live Inbound/Outbound Docking Trajectory</b></sub></td>
    <td><img src="public/assets/ref/08_wh04_charger_panel.jpg" alt="Charger and fault telemetry" /><br /><sub><b>Battery &amp; Fault Quarantine Telemetry</b></sub></td>
  </tr>
</table>

</details>

---

## UML & Engineering Diagrams

<table>
  <tr>
    <td width="50%"><img src="docs/case-study-22/diagrams/01_cocomo_comparison.png" alt="Basic COCOMO Comparison" /><br /><sub><b>COCOMO (38 KLOC):</b> Semi-Detached (176.39 PM) vs Recommended Embedded (283.17 PM) in the same ~15.2-month schedule.</sub></td>
    <td width="50%"><img src="docs/case-study-22/diagrams/02_safety_stopping_curve.png" alt="Safety Stopping Distance Curve" /><br /><sub><b>Safety Kinematics:</b> Stopping distance vs latency at 1.5 m/s with 400 mm veto line and ≤ 75 ms safe zone.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/case-study-22/diagrams/03_uml_state_diagram.png" alt="UML State Diagram" /><br /><sub><b>UML State Diagram:</b> 8 states, 15 valid transitions, Fault from any operational state, Recovery → Idle.</sub></td>
    <td><img src="docs/case-study-22/diagrams/04_uml_sequence_fault_recovery.png" alt="UML Fault Recovery Sequence Diagram" /><br /><sub><b>UML Sequence Diagram:</b> Mid-task heartbeat loss, ≤ 75 ms STO brake, segment quarantine, and recovery.</sub></td>
  </tr>
</table>

<details>
<summary><b>More engineering diagrams</b> (Floor Network Deployment Diagram, 5×5 Risk Heatmap, 15.23-Month Gantt &amp; Phased Rollout)</summary>

<table>
  <tr>
    <td width="50%"><img src="docs/case-study-22/diagrams/05_uml_deployment_network.png" alt="UML Deployment Diagram" /><br /><sub><b>UML Deployment Diagram:</b> 120 Robot Nodes, Dual Wi-Fi 6E/5G, Raft HA Cluster &amp; Independent SIL-2 Interlock.</sub></td>
    <td width="50%"><img src="docs/case-study-22/diagrams/06_risk_heatmap.png" alt="Risk Exposure Matrix" /><br /><sub><b>5×5 Risk Exposure Matrix:</b> Highlighting RSK-01 Unacceptable Safety Risk.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/case-study-22/diagrams/07_gantt_commissioning.png" width="85%" alt="Gantt and Phased Commissioning Chart" /><br />
  <sub><b>15.23-Month Embedded Schedule &amp; Phased Rollout:</b> 0 → 3 → 15 → 60 → 120 robots with joint Safety/Director gates.</sub>
</p>

</details>

---

## SEPM Deliverables (6 Standalone Word & PDF Reports)

| # | Deliverable | Word (`.docx`) | PDF (`.pdf`) | Markdown | Linked Code |
|---|---|---|---|---|---|
| 1 | **Estimation Report** | [01_Estimation.docx](docs/case-study-22/docx/01_BinBot_Estimation_Report.docx) | [01_Estimation.pdf](docs/case-study-22/pdf/01_BinBot_Estimation_Report.pdf) | [01-estimation-report.md](docs/case-study-22/01-estimation-report.md) | [`cocomo.js`](src/core/cocomo.js) |
| 2 | **SRS** | [02_SRS.docx](docs/case-study-22/docx/02_BinBot_SRS.docx) | [02_SRS.pdf](docs/case-study-22/pdf/02_BinBot_SRS.pdf) | [02-srs.md](docs/case-study-22/02-srs.md) | [`safetyMonitor.js`](src/core/safetyMonitor.js) |
| 3 | **Design Pack (UML)** | [03_Design_Pack.docx](docs/case-study-22/docx/03_BinBot_Design_Pack.docx) | [03_Design_Pack.pdf](docs/case-study-22/pdf/03_BinBot_Design_Pack.pdf) | [03-design-pack.md](docs/case-study-22/03-design-pack.md) | [`aisleLockManager.js`](src/core/aisleLockManager.js) |
| 4 | **Test Design & QA** | [04_Test_Design.docx](docs/case-study-22/docx/04_BinBot_Test_Design.docx) | [04_Test_Design.pdf](docs/case-study-22/pdf/04_BinBot_Test_Design.pdf) | [04-test-design.md](docs/case-study-22/04-test-design.md) | [`robotStateMachine.js`](src/core/robotStateMachine.js) |
| 5 | **Risk Register** | [05_Risk_Register.docx](docs/case-study-22/docx/05_BinBot_Risk_Register.docx) | [05_Risk_Register.pdf](docs/case-study-22/pdf/05_BinBot_Risk_Register.pdf) | [05-risk-register.md](docs/case-study-22/05-risk-register.md) | [`fleetCoordinator.js`](src/core/fleetCoordinator.js) |
| 6 | **Commissioning Plan** | [06_Commissioning.docx](docs/case-study-22/docx/06_BinBot_Commissioning_Plan.docx) | [06_Commissioning.pdf](docs/case-study-22/pdf/06_BinBot_Commissioning_Plan.pdf) | [06-commissioning-plan.md](docs/case-study-22/06-commissioning-plan.md) | [`binbotPanel.js`](src/ui/components/binbotPanel.js) |

---

## Key Verified Figures (Case Study 22)

| Engineering Dimension | Result |
|---|---|
| **COCOMO Semi-Detached (38 KLOC)** | `176.39 PM` · `15.28 months` · `11.54` (~12 engineers) · `0.2154 KLOC/PM` |
| **COCOMO Embedded (38 KLOC — Recommended)** | **`283.17 PM`** (+60.5%) · **`15.23 months`** · **`18.60`** (~19 engineers) · `0.1342 KLOC/PM` |
| **Human-Crossing Braking Rule (`1.5 m/s`, `400 mm`)** | Nominal $a = 4.5\text{ m/s}^2 \implies d_{\text{brake}} = 250\text{ mm}$, **$100\text{ ms}$ physical ceiling**, **$\le 75\text{ ms}$ p99.99 SLA** ($362.5\text{ mm}$ nominal / $393.75\text{ mm}$ degraded $4.0\text{ m/s}^2$) |
| **State-Transition Verification** | **64 / 64 PASS** (`15` valid transitions + `49` invalid transitions rejected with state preserved) |
| **Deadlock Freedom** | Eliminates Circular Wait via strict ascending total ordering (`SEG-01 < ... < SEG-24`) + atomic batch locks + `3000 ms` lease watchdog |
| **Commissioning Ramp** | `Phase 0 (Sim) → Phase 1 (3 robots) → Phase 2 (15) → Phase 3 (60) → Phase 4 (120 robots, 900 picks/hr)` |

---

## How It Works

```text
Landing Page (3D paused = 0% GPU) ─▶ Operator Sign In (Sasanka) ─▶ Live 3D Pan-India Control Tower (Three.js)
                                                                      ├─▶ OperationsSim (Trucks, Docks, Forklifts, Pallets @ 4 Hz)
                                                                      ├─▶ BinBot FleetCoordinator (120 Robots · 200 Pickers · Phases 1–4)
                                                                      │     ├─▶ RobotFSM (8 states, 64-case transition guard)
                                                                      │     ├─▶ AisleLockManager (Total-order atomic locks + quarantine)
                                                                      │     └─▶ SafetyMonitor (400 mm / <= 75 ms Safety Officer Veto)
                                                                      └─▶ Control Tower UI (Topbar, Profile, Settings, BinBot CS-22 Drawer)
```

---

## 5-Minute Demo & Viva Script

| Time | Action | Highlight |
|---|---|---|
| `0:00` | Open `http://localhost:5173` (Landing Page) | Smooth neo-brutalist landing page; click **Login** as **Sasanka** and pick an Indian hub. |
| `0:45` | Orbit the 3D hub + switch `WH-01` → `WH-05` | Show live 3D trucks, forklifts, pallets, working **Profile** & **Settings** (speed `1× → 2×`). |
| `1:30` | Click **BinBot · CS-22** → `Fleet & Locks` | Switch to **Phase 1: Pilot (3 Robots)**, click **Inject Mid-Task Fault** (segment turns `QUARANTINED`, forward locks free), then **Recover -> Idle**. |
| `2:30` | Switch to `Safety 400mm` tab | Drag latency slider past `100 ms` → watch **Safety Officer Veto** trigger and halt throughput to `0 picks/hr`. |
| `3:30` | Switch to `FSM Tests (64)` & `COCOMO 38K` | Re-run all 64 transitions (`64/64 PASS`) and compare Semi-Detached vs Embedded effort. |
| `4:30` | Run `npm test` in terminal | All 6 automated Node.js verification suites pass in ~200 ms. |

---

## Quick Start (Windows PowerShell)

You need **Node.js 18+** (`npm` included).

```powershell
npm install
npm test        # Runs COCOMO, 64-case FSM, deadlock-free locking, 400 mm safety & commissioning tests
npm run dev     # Launches BinBot at http://localhost:5173
npm run build   # Builds production bundle into dist/
```

---

## Automated Tests

```powershell
npm test
```

Verifies:
1. `COCOMO`: 38 KLOC Semi-Detached (`176.39 PM`) & Embedded (`283.17 PM`) exact match to Boehm (1981).
2. `RobotFSM (64 cases)`: All 15 valid transitions pass and all 49 invalid transitions reject while preserving state.
3. `RobotFSM (guards)`: Dangerous shortcuts (`Fault -> Moving`, `Fault -> Idle`, `Moving -> Idle`) rejected.
4. `AisleLockManager`: Mutual exclusion, strict ascending order check, atomic rollback, fault quarantine, and lease expiration sweep.
5. `SafetyMonitor`: `400 mm` at `1.5 m/s` physics derivation (`100 ms` ceiling at `4.5 m/s²`) + 6-scenario crossing simulation suite.
6. `BinBotFleet`: Phased commissioning starting at 3 robots (`Phase 1`) and full-fleet Safety Officer Veto halt (`0 picks/hr`).

---

## Repository Structure

```text
BinBot/
├── index.html                           # Application entry page
├── package.json                         # Project metadata & scripts (binbot-wms)
├── vite.config.js                       # Vite build config
├── public/assets/ref/                   # 3D warehouse showcase images for landing page & reports
├── src/
│   ├── main.js                          # App bootstrap (pauses 3D on landing, starts on login)
│   ├── core/                            # BinBot Case Study 22 engineering engine
│   │   ├── aisleLockManager.js          # Deadlock-free total-order segment locking + quarantine
│   │   ├── cocomo.js                    # Basic COCOMO (38 KLOC Semi-Detached & Embedded)
│   │   ├── fleetCoordinator.js          # 120-robot / 200-picker phased commissioning engine
│   │   ├── robotStateMachine.js         # 8-state Robot FSM + 64-case test matrix runner
│   │   └── safetyMonitor.js             # 400 mm / 1.5 m/s stopping kinematics & sim suite
│   ├── data/                            # Pan-India hub dataset (hubData.js), layout & selectors
│   ├── state/                           # Reactive store & 3D yard operationsSim.js
│   ├── scene/                           # Three.js 3D warehouse world, lighting & procedural models
│   └── ui/                              # pages/landingPage, modals/accountModals, components/, styles/, assets/
├── tests/
│   └── binbot.test.js                   # Automated Node.js test suite (6 suites / 64+ cases)
└── docs/
    ├── media/binbot-walkthrough.gif     # Animated walkthrough reel
    └── case-study-22/                   # Markdown deliverables, 7 PNG diagrams, combined & 6 standalone .docx reports
```

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
