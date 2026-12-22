# 07 — Project Management Plan (4-Member Team)

**Project:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  
**Team Size:** 4 Members (Academic SEPM Structure)

---

## 1. Team Structure & Ownership

| Member | Primary Role | Owned Directories / Modules | Core Responsibilities |
| :--- | :--- | :--- | :--- |
| **Member 1** | Frontend & UI/UX Engineer | `frontend/` | Industrial control-room dashboard, 9 navigation modules, interactive SVG map, Recharts analytics, WebSocket reconnect/stale UI, confirmation dialogs, Vitest component tests. |
| **Member 2** | Backend & Database Architect | `backend/app/main.py`, `models.py`, `database.py`, `schemas.py`, `seed.py`, `ws_manager.py` | Canonical REST/WebSocket API contract, SQLAlchemy schema, constraints/indexes, persistence, error handling, database initialization scripts. |
| **Member 3** | Simulation, Algorithms & Safety Lead | `backend/app/services/*`, `warehouse_layout.py`, `tests/` | Centralized state machine, graph BFS routing, atomic aisle locking, deterministic task allocation, safety interlock engine, fault injection & recovery, concurrency tests. |
| **Member 4** | Documentation, QA & Commissioning Lead | `docs/`, `README.md`, traceability & viva prep | COCOMO analysis, SRS, SDD with Mermaid diagrams, complete state-transition matrix, risk register/RMMM, commissioning plan, acceptance testing & viva guide. |

---

## 2. Work Breakdown Structure (WBS)

- **1.0 Initiation & Architecture**
  - 1.1 Environment setup, repository scaffolding, canonical API/schema contract (`M2`, `All`)
  - 1.2 COCOMO estimation & SRS baseline (`M4`)
- **2.0 Backend & Persistence Core**
  - 2.1 SQLAlchemy models, constraints, indexes, and 120-robot/200-picker seed (`M2`)
  - 2.2 FastAPI REST endpoints & `/ws/fleet` WebSocket hub (`M2`)
- **3.0 Robotics, Locking & Safety Engines**
  - 3.1 Centralized 8-state machine & transition validator (`M3`)
  - 3.2 Warehouse graph & atomic aisle-segment locking (`M3`)
  - 3.3 Human-crossing safety interlock & Safety Officer veto (`M3`)
  - 3.4 Fault injection, reconciliation, recovery & deterministic simulation (`M3`)
- **4.0 Control-Room Frontend**
  - 4.1 Dashboard shell, navigation, top bar, WebSocket live sync (`M1`)
  - 4.2 Interactive SVG warehouse map & Robot Fleet / Task Manager (`M1`)
  - 4.3 Safety Centre, Fault Management, Analytics, Event Logs & Settings (`M1`)
- **5.0 Verification, Documentation & Commissioning**
  - 5.1 Exhaustive 64-pair state matrix, concurrency, safety, persistence & UI tests (`M3`, `M1`, `M4`)
  - 5.2 Complete 10-document engineering suite, traceability matrix & demo rehearsal (`M4`, `All`)

---

## 3. Project Milestones & Dependencies

| Milestone | Deliverable | Prerequisite | Target Week |
| :---: | :--- | :--- | :---: |
| **M1** | Repo scaffold, agreed API/schema contract, SRS draft | None | Week 1 |
| **M2** | SQLite schema, 120-robot/200-picker seed, `/api/health`, Frontend shell | M1 | Week 2 |
| **M3** | Centralized state machine, task CRUD & deterministic allocation | M2 | Week 3 |
| **M4** | Atomic aisle locking, concurrency tests & interactive SVG map | M3 | Week 4 |
| **M5** | Human-crossing safety interlock, latency tracking & Safety Centre UI | M4 | Week 5 |
| **M6** | Fault injection, reservation reconciliation, recovery & Fault UI | M5 | Week 6 |
| **M7** | Real-data analytics, event logs, all 5 demo scenarios & full QA suite | M6 | Week 7 |
| **M8** | Complete 10-doc package, traceability audit & final viva demonstration | M7 | Week 8 |

---

## 4. Project Schedule (Mermaid Gantt Chart)

```mermaid
gantt
    title BinBot 8-Week Academic Delivery & Integration Schedule
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d

    section Phase 1: Foundation
    Repo Setup & API Contract (All)          :done, p1, 2026-08-03, 5d
    COCOMO & SRS Baseline (M4)               :done, p2, 2026-08-05, 5d

    section Phase 2: Backend & Core Engines
    DB Models & 120/200 Seed (M2)            :done, b1, after p1, 5d
    State Machine & Task Allocation (M3)     :done, b2, after b1, 7d
    Atomic Aisle Locking & Graph (M3)        :done, b3, after b2, 6d
    Safety Interlock & Fault Recovery (M3)   :done, b4, after b3, 7d
    REST & WebSocket Integration (M2)        :done, b5, after b2, 12d

    section Phase 3: Frontend Control Room
    Shell, Top Bar & WS Hook (M1)            :done, f1, after b1, 6d
    SVG Map, Fleet & Tasks UI (M1)           :done, f2, after f1, 8d
    Safety, Faults, Analytics & Logs (M1)    :done, f3, after f2, 8d

    section Phase 4: QA & Documentation
    Exhaustive 64-Pair & Concurrency QA (M3) :done, q1, after b4, 6d
    Frontend Vitest & E2E Checks (M1, M4)    :done, q2, after f3, 5d
    10 Engineering Docs & Viva Prep (M4)     :done, q3, after q1, 7d
```

---

## 5. Git Branching & Integration Workflow

- Feature branches: `feature/frontend-dashboard` (M1), `feature/backend-api` (M2), `feature/robot-simulation` (M3), `feature/documentation-testing` (M4).
- All merges into `main` require passing `pytest tests` and `npm --prefix frontend run build` so `main` remains continuously runnable.
