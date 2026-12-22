# 05 — Testing, Quality Assurance & Requirement Traceability

**Project:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  
**Test Frameworks:** `pytest 9.2.0` + `httpx` / `TestClient` (backend), `vitest 2.1.9` + `@testing-library/react` (frontend)  
**Machine-Readable State Matrix Artifact:** `tests/state_transition_matrix.json`

---

## 1. Testing Strategy

BinBot uses a multi-layered verification strategy:
1. **Unit & Exhaustive State-Transition Testing (`tests/test_state_machine.py`):** Verifies all $8 \times 8 = 64$ ordered state pairs (valid, invalid, self-transitions, fault entry, recovery validation, safety-interlock blocking, and assignment exclusion) plus zero DB side effects on rejection.
2. **Concurrency & Locking Integration Testing (`tests/test_aisle_locking.py`):** Multi-threaded contention (`ThreadPoolExecutor`) where `RB-001` and `RB-002` simultaneously request segment `A-01`, plus atomic multi-segment deadlock prevention, duplicate requests, verified exit, and fault reconciliation.
3. **Human Safety Simulation Testing (`tests/test_safety_centre.py`):** Idealized 267 ms budget verification, human crossing in front of moving robot, reserved aisle crossing, multiple humans, delayed detection, communication failure fail-safe, robot already stopped, crossing clearance, controlled reset, and Safety Officer veto.
4. **Task Lifecycle & Fault Recovery Testing (`tests/test_tasks_and_faults.py`):** Full task lifecycle, cancellation, all 6 fault types, task interruption, reconciliation gate before reassignment, and recovery success/failure paths.
5. **System, API, WebSocket & Persistence Testing (`tests/test_api_and_persistence.py`):** Health check, 120-robot / 200-picker / 3-active seed counts, analytics integrity (never fakes 900 picks/hr), all 5 demo scenarios, WebSocket live snapshots, and SQLite persistence across engine reconnection.
6. **Frontend Component Testing (`frontend/src/__tests__/WarehouseMapSVG.test.tsx`):** Interactive SVG map rendering/selection, canonical color-convention mapping, and time formatting.

---

## 2. Complete 8×8 State-Transition Matrix (All 64 Ordered Pairs)

Every pair was executed via `pytest tests/test_state_machine.py` (`STM-001` through `STM-064`).

| From State | Valid Outgoing Transitions (ALLOW) | Invalid Outgoing & Self Transitions (REJECT) | Test ID Range | Executed Result |
| :--- | :--- | :--- | :---: | :---: |
| **Idle** | `Assigned` (`STM-002`), `Fault` (`STM-007`) | `Idle` (self, `STM-001`), `Moving`, `Lifting`, `Transporting`, `Delivering`, `Recovery` | `STM-001`–`STM-008` | **8/8 PASS** |
| **Assigned** | `Moving` (`STM-011`), `Fault` (`STM-015`) | `Assigned` (self, `STM-010`), `Idle`, `Lifting`, `Transporting`, `Delivering`, `Recovery` | `STM-009`–`STM-016` | **8/8 PASS** |
| **Moving** | `Lifting` (`STM-020`), `Fault` (`STM-023`) | `Moving` (self, `STM-019`), `Idle`, `Assigned`, `Transporting`, `Delivering`, `Recovery` | `STM-017`–`STM-024` | **8/8 PASS** |
| **Lifting** | `Transporting` (`STM-029`), `Fault` (`STM-031`) | `Lifting` (self, `STM-028`), `Idle`, `Assigned`, `Moving`, `Delivering`, `Recovery` | `STM-025`–`STM-032` | **8/8 PASS** |
| **Transporting** | `Delivering` (`STM-038`), `Fault` (`STM-039`) | `Transporting` (self, `STM-037`), `Idle`, `Assigned`, `Moving`, `Lifting`, `Recovery` | `STM-033`–`STM-040` | **8/8 PASS** |
| **Delivering** | `Idle` (`STM-041`), `Fault` (`STM-047`) | `Delivering` (self, `STM-046`), `Assigned`, `Moving`, `Lifting`, `Transporting`, `Recovery` | `STM-041`–`STM-048` | **8/8 PASS** |
| **Fault** | `Recovery` (`STM-056`) | `Fault` (self, `STM-055`), `Idle`, `Assigned`, `Moving`, `Lifting`, `Transporting`, `Delivering` | `STM-049`–`STM-056` | **8/8 PASS** |
| **Recovery** | `Idle` (`STM-057`, validated only), `Fault` (`STM-063`, failed checks) | `Recovery` (self, `STM-064`), `Assigned`, `Moving`, `Lifting`, `Transporting`, `Delivering` | `STM-057`–`STM-064` | **8/8 PASS** |

*(Full 64-row machine-readable matrix is exported to `tests/state_transition_matrix.json` and served live at `GET /api/robots/state-matrix`.)*

---

## 3. Executed Test Results Summary

| Suite | Command Executed | Collected | Passed | Failed | Status |
| :--- | :--- | :---: | :---: | :---: | :---: |
| Backend Pytest (Full Suite) | `backend\.venv\Scripts\python.exe -m pytest tests -v` | 91 | 91 | 0 | **Passed (Executed)** |
| Frontend Vitest (Components) | `npm --prefix frontend test` | 3 | 3 | 0 | **Passed (Executed)** |
| Frontend TypeScript & Vite Build | `npm --prefix frontend run build` | — | — | — | **Passed (Executed)** |

### Notable Defect Caught & Fixed During Testing
- During initial execution of `test_robot_already_stopped_and_controlled_reset_workflow`, `clear_crossing_zone()` queried remaining crossing pickers before flushing `in_crossing_zone = False` on a session with `autoflush=False`, causing the count to remain `1`. Adding `db.flush()` in `backend/app/services/safety_service.py` resolved the defect, and all 91 backend tests subsequently passed.

---

## 4. Requirement Traceability Matrix

| Req ID | Design Component | API / Service | Verification Test(s) | Execution Result |
| :--- | :--- | :--- | :--- | :--- |
| **FR-001** | Database Seed (`seed.py`) | `GET /api/health`, `GET /api/robots` | `test_health_and_seed_counts` | Passed (Executed) |
| **FR-002** | Centralized State Machine | `state_machine.py`, `POST /api/robots/{id}/transition` | `STM-001`..`STM-064`, `test_recovery_without_validation_rejected` | Passed (Executed) |
| **FR-003** | Transition Rejection Audit | `state_machine.py`, `GET /api/events` | `STM-001`..`STM-064` (all reject cases) | Passed (Executed) |
| **FR-004** | Task Lifecycle Engine | `task_service.py`, `/api/tasks/*` | `test_full_task_lifecycle_create_assign_start_complete`, `test_cancel_task_lifecycle` | Passed (Executed) |
| **FR-005** | Deterministic Allocator | `task_service.assign_task` | `test_task_assignment_excludes_faulted_offline_and_stopped_robots` | Passed (Executed) |
| **FR-006** | Atomic Aisle Locking | `aisle_lock.reserve_segments_atomic` | `test_concurrent_requests_for_same_segment_a01`, `test_atomic_multi_segment_no_partial_hold_and_wait` | Passed (Executed) |
| **FR-007** | Occupancy vs Reservation | `aisle_lock.enter_segment`, `release_segment` | `test_release_requires_verified_exit`, `test_duplicate_reservation_request_rejected_cleanly` | Passed (Executed) |
| **FR-008** | Fault Injection & Recovery | `fault_service.py`, `/api/robots/{id}/fault`, `/recover` | `test_fault_interrupts_task_and_requires_reconciliation_before_reassignment`, `test_all_six_fault_types_and_failed_recovery_path` | Passed (Executed) |
| **FR-009** | Simulation Engine & Scenarios | `simulation_engine.py`, `/api/simulation/*` | `test_all_five_demo_scenarios_via_api` | Passed (Executed) |
| **FR-010** | WebSocket Telemetry Hub | `ws_manager.py`, `WS /ws/fleet`, `useFleetSocket.ts` | `test_websocket_fleet_receives_initial_snapshot` | Passed (Executed) |
| **FR-011** | Interactive SVG Warehouse Map | `WarehouseMapSVG.tsx`, `GET /api/warehouse/map` | `WarehouseMapSVG.test.tsx` (3 tests) | Passed (Executed) |
| **FR-012** | Real-Data Analytics Engine | `analytics_service.py`, `GET /api/dashboard/overview` | `test_analytics_integrity_never_fakes_900_picks_per_hour` | Passed (Executed) |
| **NFR-001** | SQLite Persistence | `database.py`, `models.py` | `test_database_persistence_across_engine_reconnection` | Passed (Executed) |
| **NFR-002** | Concurrent Lock Serialization | `aisle_lock.py` | `test_concurrent_requests_for_same_segment_a01` | Passed (Executed) |
| **NFR-003** | Audit Tables | `RobotEvent`, `ReservationAudit`, `SafetyEvent`, `FaultIncident` | Verified across all test modules | Passed (Executed) |
| **NFR-004** | Responsive Industrial UI | `App.tsx`, `ConfirmDialog`, 9 page modules | `npm run build`, `WarehouseMapSVG.test.tsx` | Passed (Executed) |
| **NFR-005** | Pydantic Validation & Error Handling | `schemas.py`, `main.py` | `test_api_and_persistence.py` | Passed (Executed) |
| **SAF-001** | Idealized 267 ms Budget & Latency | `safety_service.py`, `POST /api/safety/human-crossing` | `test_idealized_safety_budget_calculation`, `test_human_crossing_moving_robot_preserves_state_and_measures_latency`, `test_delayed_detection_exceeds_idealized_budget` | Passed (Executed) |
| **SAF-002** | Separate Safety Interlock | `Robot.safety_interlock`, `state_machine.py` | `test_movement_blocked_when_safety_interlock_active`, `test_human_crossing_moving_robot_preserves_state_and_measures_latency` | Passed (Executed) |
| **SAF-003** | Controlled Reset & Fault Separation | `safety_service.reset_safety_interlock` | `test_robot_already_stopped_and_controlled_reset_workflow`, `test_safety_reset_never_clears_unresolved_hardware_fault` | Passed (Executed) |
| **SAF-004** | Crossing Comm Failure Fail-Safe | `safety_service.trigger_human_crossing` | `test_comm_failure_during_crossing_triggers_failsafe_fault` | Passed (Executed) |
| **SAF-005** | Uncertain Occupancy Reconciliation | `aisle_lock.reconcile_robot_reservations` | `test_fault_comm_timeout_marks_segment_reconciliation_required` | Passed (Executed) |
| **SAF-006** | Safety Officer Global Veto | `safety_service.set_safety_officer_veto` | `test_movement_blocked_when_safety_veto_active`, `test_safety_officer_veto_blocks_reset_until_lifted` | Passed (Executed) |
