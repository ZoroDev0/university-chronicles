# 04 — Software Design Document (SDD)

**Project:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  

---

## 1. System Architecture

BinBot follows a clean layered architecture separating presentation, API transport, domain services, and relational persistence:

- **Presentation Layer (`frontend/`):** React 18 + TypeScript + Tailwind CSS industrial control-room SPA with 9 modules, Recharts analytics, interactive 2D SVG warehouse map, and a reconnecting WebSocket client (`useFleetSocket`).
- **API & Real-Time Transport Layer (`backend/app/main.py`, `schemas.py`, `ws_manager.py`):** FastAPI REST endpoints with strict Pydantic validation and a `/ws/fleet` WebSocket hub broadcasting live state snapshots.
- **Domain Services Layer (`backend/app/services/`):**
  - `state_machine.py` — Single centralized operational state-transition validator.
  - `aisle_lock.py` — Atomic aisle reservation, occupancy tracking, deadlock prevention, and fault reconciliation.
  - `task_service.py` — Task lifecycle and deterministic, explainable shortest-path allocation.
  - `safety_service.py` — Human-crossing safety interlock, latency measurement, and Safety Officer veto.
  - `fault_service.py` — 6-mode fault injection, task interruption, and validated recovery.
  - `simulation_engine.py` — Deterministic tick engine and 5 reproducible demonstration scenarios.
  - `analytics_service.py` — Real database-derived KPIs and chart series.
- **Persistence Layer (`backend/app/database.py`, `models.py`):** SQLAlchemy 2.0 ORM over SQLite (`WAL` mode, foreign keys enforced, indexed timestamps and statuses).

---

## 2. Database Architecture

| Table | Primary Key | Key Relationships & Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `robots` | `id` (`RB-001`..`RB-120`) | FK `current_task_id`, FK `current_segment_id`; indexed `status`, `safety_interlock`, `is_online`, `is_active_in_sim` | Canonical robot state, interlock, grid coordinates, battery, route. |
| `tasks` | `id` (`TSK-0001`...) | FK `robot_id`, FK `picker_id`; indexed `status`, `priority`, `created_at`, `completed_at` | Picking task lifecycle and explainable allocation decision JSON. |
| `aisle_segments` | `id` (`A-01`..`V-24`) | FK `reserved_by`, FK `occupied_by`; indexed `status` | Separate reservation ownership vs physical occupancy tracking. |
| `reservation_audits` | `id` (auto) | FK `segment_id`, FK `robot_id`; indexed `action`, `timestamp` | Immutable audit trail of lock requests, grants, denials, releases, reconciliations. |
| `human_pickers` | `id` (`HP-001`..`HP-200`) | Indexed `status`, `in_crossing_zone` | Human workforce positions and walkway crossing state. |
| `safety_events` | `id` (auto) | FK `robot_id`, FK `picker_id`; indexed `event_type`, `detection_timestamp` | Crossing events, interlock states, and `detection_to_stop_command_latency`. |
| `robot_events` | `id` (auto) | FK `robot_id`; composite index `(robot_id, timestamp)` | Every accepted and rejected state transition and interlock event. |
| `fault_incidents` | `id` (auto) | FK `robot_id`, FK `task_id`; indexed `fault_type`, `status` | Fault records, affected segments, and timestamped recovery logs. |
| `simulation_state` | `id=1` | Singleton | Persisted running/paused flag, active `sim_time_seconds`, tick count, active limit, safety veto. |

---

## 3. Aisle Locking Design & Deadlock Prevention Argument

### Separation of Reservation vs Physical Occupancy
Each `AisleSegment` tracks `reserved_by` and `occupied_by` independently:
- **Reservation (`RESERVED`):** Exclusive permission granted before entering.
- **Occupancy (`OCCUPIED`):** Physical presence set only when the reservation owner enters the segment.
- **Reconciliation (`RECONCILIATION_REQUIRED`):** Protective lock applied whenever exit is unverified or a robot faults with uncertain position.

### Why Circular Wait (Deadlock) Is Prevented
Recall Coffman's four necessary conditions for deadlock: (1) Mutual Exclusion, (2) Hold and Wait, (3) No Preemption, (4) Circular Wait.
BinBot breaks **both** *Circular Wait* and *Hold and Wait*:
1. **Deterministic Global Ordering:** In `reserve_segments_atomic()`, requested segment IDs are sorted lexicographically (`sorted(set(segment_ids))`, e.g., `A-01 < A-02 < ... < V-24`). No two robots can ever request resources in opposing cyclic orders.
2. **Atomic All-or-Nothing Acquisition:** All segments in a request batch are validated and conditionally updated inside a synchronized critical section (`_AISLE_LOCK` + conditional SQL `UPDATE ... WHERE reserved_by IS NULL AND occupied_by IS NULL AND status = 'AVAILABLE'`). If any segment is unavailable, any provisional acquisitions are immediately rolled back so no robot holds a partial lock set while waiting.

### Production Scaling Note
For single-process local development, SQLite + `threading.RLock` + conditional SQL updates guarantees mutual exclusion. For multi-process or multi-host production deployments, a process-local mutex is insufficient; production must migrate to **PostgreSQL** with row-level locking (`SELECT ... FROM aisle_segments WHERE id = ANY(:ids) ORDER BY id FOR UPDATE`) inside explicit transaction boundaries and unique ownership constraints.

---

## 4. Required Architecture Diagrams

### A. Robot Operational State Machine Diagram

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Assigned : Task allocated
    Assigned --> Moving : Task started (interlock CLEAR)
    Moving --> Lifting : Arrived at pickup station
    Lifting --> Transporting : Shelf lifted
    Transporting --> Delivering : Arrived at delivery station
    Delivering --> Idle : Task completed

    Idle --> Fault : Fault injected / detected
    Assigned --> Fault : Fault injected / detected
    Moving --> Fault : Fault injected / detected
    Lifting --> Fault : Fault injected / detected
    Transporting --> Fault : Fault injected / detected
    Delivering --> Fault : Fault injected / detected

    Fault --> Recovery : Initiate controlled recovery
    Recovery --> Idle : Recovery checks PASSED
    Recovery --> Fault : Recovery checks FAILED

    note right of Moving
        Safety Interlock (separate state):
        CLEAR | STOP_REQUESTED | STOPPED | RESET_PENDING
        Blocks movement without altering operational state.
    end note
```

### B. Fault Detection, Reconciliation & Task Reassignment Sequence Diagram

```mermaid
sequenceDiagram
    participant Op as Operator / Telemetry
    participant API as FastAPI Backend
    participant FS as Fault Service
    participant SM as State Machine
    participant AL as Aisle Lock Service
    participant TS as Task Service
    participant DB as SQLite DB

    Op->>API: POST /api/robots/RB-003/fault (ROBOT_OFFLINE)
    API->>FS: inject_fault("RB-003", ROBOT_OFFLINE)
    FS->>SM: validate_and_apply_transition(RB-003 -> Fault)
    SM->>DB: Persist Robot.status=Fault & RobotEvent
    FS->>DB: Mark active Task as 'interrupted' (never completed)
    FS->>AL: reconcile_robot_reservations(RB-003, occupancy_verified=False)
    AL->>DB: Mark held segment A-07 as RECONCILIATION_REQUIRED
    AL->>DB: Log ReservationAudit (MARK_UNAVAILABLE)
    FS->>DB: Persist FaultIncident & recovery log
    API-->>Op: 200 OK (incident + unreconciled segments)

    Op->>API: POST /api/warehouse/segments/A-07/reconcile
    API->>AL: clear_reconciled_segment("A-07")
    AL->>DB: Mark A-07 AVAILABLE & log audit

    Op->>API: POST /api/tasks/{task_id}/reassign
    API->>TS: reassign_task(task_id)
    TS->>SM: Transition eligible robot (e.g. RB-001) Idle -> Assigned
    TS->>DB: Persist new assignment & explainable reason

    Op->>API: POST /api/robots/RB-003/recover
    API->>FS: recover_robot("RB-003")
    FS->>SM: Fault -> Recovery -> Idle (checks passed)
    FS->>DB: Mark FaultIncident RESOLVED
```

### C. System Deployment Diagram

```mermaid
flowchart TB
    subgraph Workstation["Control-Room Workstation (Browser)"]
        UI["React + Vite + TypeScript SPA\n(SVG Map, Recharts, 9 Modules)"]
    end

    subgraph AppServer["Backend Application Server (FastAPI / Uvicorn)"]
        REST["REST API Layer\n(/api/*)"]
        WS["WebSocket Hub\n(/ws/fleet)"]
        SIM["Deterministic Simulation Engine"]
        SAFE["Safety Interlock & Veto Monitor"]
        LOCK["Atomic Aisle Lock Manager"]
        SM["Centralized State Machine"]
    end

    subgraph Storage["Persistence Layer"]
        SQLITE[("SQLite DB\n(WAL + FK Enforced)\nbinbot.db")]
    end

    subgraph WarehouseNet["Simulated Warehouse Network (Logical Boundary)"]
        GW["Robot Fleet Gateways\n(RB-001..RB-120)"]
        WALK["Walkway Crossing Sensors\n(W-01..W-04 / HP-001..HP-200)"]
    end

    UI <-->|HTTP/JSON| REST
    UI <-->|Live Telemetry WS| WS
    REST --> SM
    REST --> LOCK
    REST --> SAFE
    SIM --> SM
    SIM --> LOCK
    SIM --> SAFE
    SM --> SQLITE
    LOCK --> SQLITE
    SAFE --> SQLITE
    SIM -.->|Simulated Commands| GW
    WALK -.->|Simulated Crossing Events| SAFE
```
