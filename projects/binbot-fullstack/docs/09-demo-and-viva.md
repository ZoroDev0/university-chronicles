# 09 — Application Walkthrough, Demonstration Scenarios & Viva Guide

**Project:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  

---

## 1. Application Walkthrough

1. **Overview:** Displays real-time KPIs derived from SQLite (120 total robots, 3 active initially, 200 human pickers, completed/pending picks, actual picks/hour vs 900 target, aisle utilization, robot availability), Recharts state/picking/safety charts, and recent operational activity.
2. **Live Warehouse:** Interactive 2D SVG floor map with 60 aisle segments (`A-01`..`A-36`, `V-01`..`V-24`), storage racks, pickup stations (`P-01`..`P-06`), delivery stations (`D-01`..`D-04`), Row-4 human walkway corridor (`W-01`..`W-04`), live robot markers, selected robot inspector, human-crossing controls, fault injection, and one-click Demo Scenarios `S1`–`S5`.
3. **Robot Fleet:** Full 120-robot searchable & filterable roster with active/staged toggling, fault injection, validated recovery, and per-robot accepted/rejected state-transition history.
4. **Task Manager:** Create picking tasks, trigger deterministic explainable assignment, start, complete, cancel, and safely reassign interrupted tasks.
5. **Safety Centre:** Displays the `1.5 m/s` / `400 mm` / `~267 ms` engineering limitation notice, Safety Officer global veto control, human-crossing simulator (single/multiple humans, delayed detection, communication failure), controlled interlock reset with confirmation, and `detection_to_stop_command_latency` log.
6. **Fault Management:** Inject any of 6 fault types, inspect `RECONCILIATION_REQUIRED` segments, confirm clearance, execute validated recovery checks, and review persisted recovery logs.
7. **Analytics:** Actual vs 900 picks/hour target comparison, fleet vs active breakdown, and transparent metric formulas.
8. **Event Logs:** Filterable persisted audit tables for robot state transitions (including rejected attempts), aisle reservation audits, and safety events.
9. **System Settings:** Scale active simulation fleet from 1 to 120 robots, adjust tick interval, inspect 200-picker roster, launch demo scenarios, or perform confirmed demo database reset.

---

## 2. Five Live Demonstration Scenarios

| Scenario | Trigger | Expected Observable Behavior |
| :--- | :--- | :--- |
| **S1: Normal Operation** | Click `S1` on Live Warehouse (or `POST /api/simulation/scenario/1`) | `RB-001`, `RB-002`, `RB-003` are assigned 3 separate tasks and advance along their grid routes, acquiring and releasing segments cleanly. |
| **S2: Aisle Conflict (`A-01`)** | Click `S2` | `RB-001` reserves & occupies `A-01`; `RB-002` requests `A-01`, is denied atomically, and turns **yellow** (`Waiting (A-01)`) until `RB-001` exits and releases `A-01`. |
| **S3: Human Crossing** | Click `S3` | `HP-001` enters walkway `W-01`; `RB-001` engages safety interlock (`STOPPED`, red ring) while preserving operational state `Moving`; `detection_to_stop_command_latency` is logged (≤ 267 ms). Reset is blocked until crossing clears and confirmation is provided. |
| **S4: Robot Failure** | Click `S4` | `RB-003` goes offline (`ROBOT_OFFLINE`) on `A-07`; active task is marked `interrupted`; `A-07` is marked `RECONCILIATION_REQUIRED` (red line). Reassignment is blocked until `A-07` is reconciled; then an eligible idle robot takes over and `RB-003` recovers `Fault → Recovery → Idle`. |
| **S5: 3-Robot Commissioning** | Click `S5` | Exercises `RB-001..RB-003` simultaneously with an `A-01` reservation conflict and a `COMM_TIMEOUT` fault on `RB-003` to demonstrate Phase-2 commissioning verification before scaling fleet size. |

---

## 3. Architecture & Algorithms Summary

- **Frontend:** React 18, Vite 5, TypeScript, Tailwind CSS, Lucide icons, Recharts, native SVG map, custom `useFleetSocket` hook with exponential-backoff reconnect and stale-data warning.
- **Backend:** FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn, WebSocket broadcast hub.
- **Database:** SQLite with `WAL` mode and `PRAGMA foreign_keys=ON`, 9 relational tables with indexes and check constraints.
- **DSA & Algorithms Used:**
  - **Graph Representation & BFS Shortest Path (`warehouse_layout.py`):** Adjacency-list graph of 60 segments with deterministic neighbor sorting for reproducible shortest-path routing ($O(V + E)$).
  - **Finite State Machine (`state_machine.py`):** Explicit adjacency-set transition table validating all 64 ordered pairs in $O(1)$ time.
  - **Deadlock-Free Resource Ordering (`aisle_lock.py`):** Lexicographical sorting of segment IDs ($O(k \log k)$) + atomic all-or-nothing transactional acquisition.
  - **Deterministic Task Allocation (`task_service.py`):** Candidate filtering + shortest-path distance scoring with deterministic tie-breaking by `(distance, robot_id)`.

---

## 4. Likely External Viva Questions & Answers

**Q1: Why did you separate the Safety Interlock from the `Fault` state?**  
**A:** A human stepping onto a walkway is a normal operational safety stop, not a hardware failure. Separating `safety_interlock` (`CLEAR`, `STOP_REQUESTED`, `STOPPED`, `RESET_PENDING`) from operational `status` preserves the robot's task context so it can resume cleanly once the walkway clears and a controlled reset is confirmed—while ensuring a safety reset can *never* clear an unresolved hardware `Fault`.

**Q2: Does passing the 267 ms test prove the robot will physically stop within 400 mm?**  
**A:** **No.** $0.4\text{ m} / 1.5\text{ m/s} = 266.67\text{ ms}$ is an idealized reaction-travel upper bound assuming zero braking distance. Real stopping distance is $d_{\text{total}} = v \cdot t_{\text{reaction}} + \frac{v^2}{2a}$. Our simulation verifies software `detection_to_stop_command_latency` only; physical braking deceleration, sensor uncertainty, payload mass, and floor friction must be validated on physical hardware during Phase 1 commissioning.

**Q3: How do you prevent two robots from entering segment `A-01` simultaneously or deadlocking?**  
**A:** Multi-segment requests are sorted lexicographically by segment ID (breaking circular wait) and acquired all-or-nothing inside a synchronized critical section using conditional SQL `UPDATE ... WHERE reserved_by IS NULL AND occupied_by IS NULL AND status = 'AVAILABLE'` (breaking hold-and-wait). We proved mutual exclusion with a multi-threaded `ThreadPoolExecutor` concurrency test (`test_concurrent_requests_for_same_segment_a01`).

**Q4: Why not turn all 120 robots on at once?**  
**A:** Simultaneous activation amplifies unverified congestion, network load, and safety hazards across 200 human pickers. Our 6-phase commissioning plan (`docs/08-commissioning-plan.md`) starts with offline verification (Phase 0), 1-robot physical braking validation (Phase 1), 3-robot conflict/fault trials (Phase 2), and staged expansion with strict rollback gates.

**Q5: Why did you choose Embedded COCOMO over Semi-Detached for safety-critical modules?**  
**A:** At 38 KLOC, Embedded mode yields `283.17 PM` (~18.6 engineers) vs Semi-Detached's `176.39 PM` (~11.5 engineers). Floor-control modules (safety interlocks, aisle locking, fault reconciliation) have strict real-time and safety constraints that require the extra verification and QA effort captured by Embedded mode, whereas management UI/analytics layers fit Semi-Detached mode.

**Q6: How would you scale locking beyond a single-process SQLite server?**  
**A:** Replace SQLite + `threading.RLock` with PostgreSQL transactional row-level locking (`SELECT ... FROM aisle_segments WHERE id = ANY(:ids) ORDER BY id FOR UPDATE`) with unique ownership constraints and distributed lease reconciliation.
