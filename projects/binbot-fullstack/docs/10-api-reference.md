# 10 — Complete Backend REST & WebSocket API Reference

**Base URL (Local):** `http://127.0.0.1:8000`  
**WebSocket URL:** `ws://127.0.0.1:8000/ws/fleet`  
**Validation:** All request payloads are validated with Pydantic v2 (`backend/app/schemas.py`).  
**Error Format:** Standard FastAPI JSON `{"detail": "..."}` with semantic HTTP status codes (`400`, `404`, `409`, `422`).

---

## 1. Health, Overview & Analytics

| Method | Path | Description | Success Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service & DB connectivity health check, seeded counts, WS client count. | `200 OK` `{status, robots_seeded, pickers_seeded, simulation_running, ws_clients, timestamp}` |
| `GET` | `/api/dashboard/overview` | Full database-derived KPIs, charts, recent activity, and metric definitions. | `200 OK` Overview payload |
| `GET` | `/api/analytics` | Full real-data analytics payload (actual picks/hr vs 900 target, utilization, durations). | `200 OK` Overview/Analytics payload |

---

## 2. Robot Fleet & Centralized State Machine

| Method | Path | Request Body / Query | Description | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/robots` | `?active_only=bool&status=...&is_online=bool&safety_interlock=...` | List robots (all 120 or filtered). | — |
| `GET` | `/api/robots/state-matrix` | — | Return canonical 8×8 state-transition matrix (64 ordered pairs). | — |
| `GET` | `/api/robots/{robot_id}` | — | Fetch single robot telemetry. | `404` Not found |
| `POST` | `/api/robots` | `{id, name, current_node, battery, is_active_in_sim}` | Create a new robot record. | `400` Unknown node, `409` Duplicate ID |
| `PATCH` | `/api/robots/{robot_id}/active` | `{is_active_in_sim: bool}` | Activate or stage a robot in simulation. | `404`, `409` Assigned to task |
| `POST` | `/api/robots/{robot_id}/transition` | `{target_state, reason, recovery_validated}` | Execute a state transition through the centralized validator. | `404`, `409` Invalid/self/interlock-blocked transition (logged as rejected) |
| `GET` | `/api/robots/{robot_id}/events` | `?limit=50` | Fetch robot's accepted & rejected transition history. | `404` Not found |
| `POST` | `/api/robots/{robot_id}/fault` | `{fault_type, description}` | Inject fault, interrupt active task, reconcile reservations. | `400` Invalid fault type or robot |
| `POST` | `/api/robots/{robot_id}/recover` | `{verify_occupancy, restore_online, recharge_battery, recovery_checks_passed, operator_note}` | Run validated recovery (`Fault → Recovery → Idle`). | `409` Invalid state or failed preconditions |

---

## 3. Task Manager

| Method | Path | Request Body / Query | Description | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks` | `?status=queued\|assigned\|in_progress\|completed\|cancelled\|interrupted` | List picking tasks. | — |
| `POST` | `/api/tasks` | `{pickup_location, delivery_location, priority, picker_id}` | Create a new `queued` picking task. | `400` Invalid station/priority/picker |
| `POST` | `/api/tasks/{task_id}/assign` | `{preferred_robot_id?}` | Deterministically allocate task to eligible robot and record explainable decision. | `409` Invalid status or veto active |
| `POST` | `/api/tasks/{task_id}/start` | — | Transition task `assigned → in_progress` and robot `Assigned → Moving`. | `409` Invalid status or interlock active |
| `POST` | `/api/tasks/{task_id}/complete` | — | Complete an `in_progress` task (rejected for `interrupted` tasks). | `409` Invalid status or robot faulted |
| `POST` | `/api/tasks/{task_id}/cancel` | `{reason}` | Cancel a non-terminal task. | `409` Already completed/cancelled |
| `POST` | `/api/tasks/{task_id}/reassign` | `{preferred_robot_id?}` | Reassign an `interrupted` task after segment reconciliation. | `409` Unreconciled segments or invalid status |

---

## 4. Warehouse Map & Atomic Aisle Locking

| Method | Path | Request Body / Query | Description | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/warehouse/map` | — | Static grid/racks/stations/walkways + live segments, active robots, visible pickers. | — |
| `GET` | `/api/warehouse/segments` | — | List all 60 aisle segments with `reserved_by`, `occupied_by`, and `status`. | — |
| `POST` | `/api/warehouse/segments/{segment_id}/reserve` | `{robot_id, additional_segment_ids}` | Atomically reserve one or more segments in deterministic global ID order. | `409` Contention / duplicate / reconciliation lock |
| `POST` | `/api/warehouse/segments/{segment_id}/release` | `{robot_id, verified_exit}` | Release reservation after verified exit (unverified marks `RECONCILIATION_REQUIRED`). | `409` Not owner or unverified exit |
| `POST` | `/api/warehouse/segments/{segment_id}/reconcile` | `{operator_note}` | Clear a `RECONCILIATION_REQUIRED` segment after physical verification. | `404` Segment not found |
| `GET` | `/api/warehouse/reservations/audit` | `?limit=100` | List persisted reservation request/grant/deny/release/reconcile audit trail. | — |

---

## 5. Human Pickers

| Method | Path | Request Body / Query | Description | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/pickers` | `?crossing_only=bool&limit=200` | List human pickers (200 seeded). | — |
| `POST` | `/api/pickers` | `{id, name, current_location, status}` | Add a human picker record. | `409` Duplicate ID |
| `PATCH` | `/api/pickers/{picker_id}` | `{status?, current_location?, in_crossing_zone?}` | Update picker walkway location or crossing status. | `400` Unknown walkway, `404` Not found |

---

## 6. Human Safety Centre

| Method | Path | Request Body / Query | Description | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/safety/status` | — | Safety parameters (1.5 m/s, 400 mm, 266.67 ms), veto status, active crossers, robot interlocks. | — |
| `GET` | `/api/safety/events` | `?limit=100` | List persisted safety events & `detection_to_stop_command_latency` records. | — |
| `POST` | `/api/safety/human-crossing` | `{robot_id?, picker_ids, walkway_id, segment_id?, distance_mm, simulated_delay_ms, simulate_comm_failure}` | Trigger human-crossing safety stop (engages independent safety interlock). | `400` Unknown robot |
| `POST` | `/api/safety/clear-crossing` | `{walkway_id?, picker_id?}` | Mark humans clear of crossing zone and transition stopped robots to `RESET_PENDING`. | — |
| `POST` | `/api/safety/reset` | `{robot_id?, confirmed, clear_walkway_first, operator_note}` | Controlled safety-interlock reset (never clears unresolved `Fault`). | `409` Unconfirmed, veto active, or humans still in zone |
| `POST` | `/api/safety/veto` | `{active: bool, reason}` | Activate or lift Safety Officer absolute global veto. | `400` Invalid state |

---

## 7. Faults, Unified Event Logs & Simulation Control

| Method | Path | Request Body / Query | Description | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/faults` | `?status=OPEN\|RECONCILING\|RECOVERING\|RESOLVED` | List persisted fault incidents and recovery logs. | — |
| `GET` | `/api/faults/{fault_id}` | — | Fetch single fault incident detail. | `404` Not found |
| `GET` | `/api/events` | `?robot_id=&event_type=&accepted=&limit=150` | Filterable robot state-transition & interlock audit log. | — |
| `GET` | `/api/simulation/status` | — | Current simulation running/paused state, active `sim_time_seconds`, tick count, active limit. | — |
| `POST` | `/api/simulation/start` | — | Start / resume background simulation loop. | — |
| `POST` | `/api/simulation/pause` | — | Pause simulation (freezes `sim_time_seconds`). | — |
| `POST` | `/api/simulation/step` | `{steps: 1..50}` | Execute deterministic simulation tick(s) on demand. | `422` Out of range |
| `POST` | `/api/simulation/reset` | `{confirmed: true}` | Deliberate demo database reset back to canonical 120-robot (3 active), 200-picker seed. | `400` `confirmed=false` |
| `POST` | `/api/simulation/configure` | `{active_robot_limit?: 1..120, tick_interval_ms?: 200..5000}` | Scale active robot count or adjust simulation tick interval. | `422` Out of range |
| `POST` | `/api/simulation/scenario/{scenario_id}` | Path `1..5` | Deterministically load & execute Demonstration Scenario 1–5. | `400` Invalid scenario ID |

---

## 8. WebSocket Protocol (`/ws/fleet`)

- **On Connect:** Server immediately pushes `{"type": "initial_snapshot", "payload": {timestamp, simulation, active_robots, segments, visible_pickers, overview}}`.
- **Live Updates:** Server broadcasts updated snapshots on `simulation_tick`, `simulation_step`, `robot_state_changed`, `robot_faulted`, `robot_recovered`, `task_created`, `task_assigned`, `task_started`, `task_completed`, `segment_reservation`, `safety_event`, `safety_reset`, `safety_veto`, and `scenario_loaded`.
- **Keepalive:** Client sends `"ping"`; server responds `{"type": "pong", "payload": {"timestamp": "..."}}`.
