# 03 — Software Requirements Specification (SRS)

**Project:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  
**Standard Alignment:** Structured per IEEE 830 / ISO/IEC/IEEE 29148 conventions  

---

## 1. Purpose & Scope

This specification defines the functional requirements (`FR`), non-functional requirements (`NFR`), and safety requirements (`SAF`) for BinBot, a robotic fulfilment centre management system supporting 120 autonomous robots (3 active initially) and 200 human pickers, with a target throughput of 900 picks/hour subject to absolute safety constraints.

## 2. Definitions & Acronyms

| Term | Definition |
| :--- | :--- |
| **AMR** | Autonomous Mobile Robot (`RB-001`..`RB-120`). |
| **Operational State** | One of `Idle`, `Assigned`, `Moving`, `Lifting`, `Transporting`, `Delivering`, `Fault`, `Recovery`. |
| **Safety Interlock** | Independent safety state (`CLEAR`, `STOP_REQUESTED`, `STOPPED`, `RESET_PENDING`) that blocks robot movement without conflating E-stops with hardware faults. |
| **Aisle Segment** | Directed/bidirectional graph edge (`A-01`..`A-36`, `V-01`..`V-24`) connecting two warehouse grid nodes. |
| **Reconciliation** | Safety verification step required when a faulted or offline robot's physical segment occupancy is uncertain. |
| **detection_to_stop_command_latency** | Measured software elapsed time (ms) between human crossing detection and stop-command issuance in simulation. |

---

## 3. Explicit Throughput-vs-Safety Conflict Resolution

The business target of **900 picks per hour** creates inherent tension with safety constraints (e.g., slowing or halting robots at human walkways, holding segments pending fault reconciliation, enforcing Safety Officer vetoes).

**Mandatory Architectural Rule:**
- **Safety always takes strict precedence over throughput.**
- The Safety Officer possesses **absolute veto power** (`POST /api/safety/veto`) that immediately halts all active robot movement and blocks new task allocations.
- No task allocation, scheduling optimization, or API command may bypass an active safety interlock, a `RECONCILIATION_REQUIRED` segment lock, or a `Fault` state.

---

## 4. Functional Requirements

| Req ID | Description | Priority |
| :--- | :--- | :---: |
| **FR-001** | The system shall seed and persist 120 robot records (`RB-001`..`RB-120`), 200 human picker records (`HP-001`..`HP-200`), and 60 warehouse aisle segments, with exactly 3 robots (`RB-001`..`RB-003`) active in the initial demonstration. | Must |
| **FR-002** | The system shall enforce the canonical robot operational state machine (`Idle → Assigned → Moving → Lifting → Transporting → Delivering → Idle`, `Any Operational → Fault`, `Fault → Recovery → Idle`) via a single centralized transition validator. | Must |
| **FR-003** | The system shall reject invalid state transitions and self-transitions without mutating robot state, and persist rejected attempts in the event audit log. | Must |
| **FR-004** | The system shall support full picking task lifecycle management: create (`queued`), deterministic assign (`assigned`), start (`in_progress`), complete (`completed`), cancel (`cancelled`), interrupt on fault (`interrupted`), and safe reassign. | Must |
| **FR-005** | The deterministic task allocator shall exclude offline, faulted, busy, low-battery, and safety-interlock-blocked robots, select the minimum shortest-path candidate (tie-broken by robot ID), and record an explainable allocation decision. | Must |
| **FR-006** | The system shall implement atomic aisle-segment reservation using deterministic global segment ordering and all-or-nothing acquisition so at most one robot can own or occupy any segment and partial hold-and-wait never occurs. | Must |
| **FR-007** | The system shall track segment reservation ownership separately from physical occupancy and require verified exit before releasing a segment. | Must |
| **FR-008** | The system shall support injecting 6 fault types (`ROBOT_OFFLINE`, `COMM_TIMEOUT`, `BATTERY_CRITICAL`, `MOTOR_FAILURE`, `INVALID_SENSOR_DATA`, `TASK_INTERRUPTION`), interrupting active tasks, reconciling reservations, and running validated recovery checks (`Fault → Recovery → Idle`). | Must |
| **FR-009** | The system shall provide a deterministic, controllable simulation engine supporting start, pause, single/multi-step execution, confirmed reset, fleet scaling (1–120 robots), and 5 built-in demonstration scenarios. | Must |
| **FR-010** | The system shall broadcast live robot positions, state changes, segment locks, and overview metrics over WebSocket (`/ws/fleet`) and display clear reconnect/stale-data indicators in the UI when disconnected. | Must |
| **FR-011** | The system shall render an interactive 2D SVG warehouse map with storage racks, aisles, pickup/delivery stations, human walkways, color-coded robot markers, human markers, and a live robot inspector. | Must |
| **FR-012** | The system shall compute real operational analytics (completed/pending picks, actual picks/hour excluding paused time vs 900 target, robot/aisle utilization, availability, average task duration, fault/safety counts) strictly from persisted database records. | Must |

---

## 5. Non-Functional Requirements

| Req ID | Category | Description |
| :--- | :--- | :--- |
| **NFR-001** | Persistence | All robots, tasks, segments, pickers, safety events, robot events, reservation audits, and fault incidents shall persist in SQLite across backend restarts. |
| **NFR-002** | Concurrency | Concurrent reservation requests for the same aisle segment shall be serialized atomically so strictly at most one robot succeeds. |
| **NFR-003** | Auditability | Every accepted/rejected state transition, reservation request/grant/denial/release/reconciliation, safety stop/reset, and fault recovery step shall be timestamped and persisted. |
| **NFR-004** | Usability & Responsiveness | The control-room UI shall provide a dark industrial layout responsive across desktop and tablet viewports, with confirmation dialogs for destructive reset and safety reset operations. |
| **NFR-005** | Error Handling | All API inputs shall be validated with Pydantic and invalid operations shall return meaningful HTTP 4xx status codes without leaking internal stack traces. |

---

## 6. Safety Requirements

| Req ID | Description |
| :--- | :--- |
| **SAF-001** | The simulated robot must issue a stop command within the idealized calculated response-time budget of approximately **267 ms** (`266.67 ms`) after human detection, under the specified `1.5 m/s` speed and `400 mm` separation assumption. *(Clarification: This verifies software `detection_to_stop_command_latency` in simulation only; real-world certification requires braking-distance $v^2/(2a)$, sensor, and hardware validation.)* |
| **SAF-002** | Emergency stops from human crossings shall operate via a **separate safety interlock** (`CLEAR`, `STOP_REQUESTED`, `STOPPED`, `RESET_PENDING`) that blocks all movement while preserving operational state and task context. |
| **SAF-003** | A controlled safety reset shall require explicit operator confirmation, an inactive Safety Officer veto, and a verified-clear crossing zone, and shall **never** clear an unresolved hardware `Fault`. |
| **SAF-004** | On communication failure during a human-crossing event, the system shall fail safe by latching `STOP_REQUESTED`, marking the robot offline, and transitioning it to `Fault`. |
| **SAF-005** | When a robot faults or goes offline with uncertain physical position, affected aisle segments shall be marked `RECONCILIATION_REQUIRED` and held unavailable to all other robots until clearance is verified. |
| **SAF-006** | The Safety Officer global veto shall immediately stop all active robots and prevent any movement or task allocation until explicitly lifted. |

---

## 7. Interfaces & Database Requirements

- **REST API:** JSON over HTTP/1.1 (`backend/app/main.py`, documented in `docs/10-api-reference.md`).
- **WebSocket:** `/ws/fleet` pushing JSON snapshots (`initial_snapshot`, `simulation_tick`, `safety_event`, `robot_faulted`, etc.).
- **Database:** SQLite with `PRAGMA foreign_keys=ON` and `PRAGMA journal_mode=WAL`, containing 9 tables (`robots`, `tasks`, `aisle_segments`, `reservation_audits`, `human_pickers`, `safety_events`, `robot_events`, `fault_incidents`, `simulation_state`).

## 8. Acceptance Criteria

1. Backend starts cleanly, initializes SQLite, passes `/api/health`, and persists data across restarts.
2. Frontend builds cleanly (`npm run build`), connects via REST + WebSocket, and operates all 9 dashboard modules without fake state.
3. All 64 ordered state-transition pairs, concurrency tests, safety-interlock tests, fault-recovery tests, and API/persistence tests pass via `pytest` and `vitest`.
