# 01 — Project Overview

**Project Title:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  
**Course:** B.Tech CSE Semester III — Software Engineering & Project Management  
**Case Study:** No. 22  

---

## 1. Abstract

BinBot is a full-stack academic software engineering simulation of a Warehouse Management System (WMS) designed for a robotic e-commerce fulfilment centre operating **120 autonomous shelf-moving robots** alongside **200 human warehouse pickers**. The system coordinates deterministic picking task allocation, graph-based navigation with atomic aisle-segment locking, human-crossing emergency braking via an independent safety interlock, and structured fault injection and recovery. While the facility targets **900 picks per hour**, BinBot enforces an architectural invariant in which **human safety and the Safety Officer's absolute veto supersede throughput optimization at all times**.

## 2. Introduction

Modern fulfilment centres combine autonomous mobile robots (AMRs) with human order pickers in shared indoor environments. Coordinating high-density robotic traffic introduces severe software engineering challenges:
- **Resource contention and deadlock** when multiple robots traverse narrow bi-directional aisles.
- **Safety-critical human-robot interaction** at shared pedestrian walkways.
- **Partial failures and state divergence** when robots lose communication, suffer motor/battery faults, or fail mid-task while holding aisle reservations.
- **State integrity** across concurrent API requests, simulation ticks, and operator interventions.

BinBot addresses these challenges through a cohesive Python/FastAPI backend, SQLite relational persistence, a deterministic simulation engine, real-time WebSocket telemetry, and a dark industrial React/TypeScript control-room dashboard.

## 3. Problem Statement

An e-commerce warehouse deploying 120 shelf-moving robots and 200 human pickers requires a management platform capable of:
1. Allocating picking tasks deterministically to eligible idle robots.
2. Preventing two robots from occupying or reserving the same aisle segment simultaneously.
3. Detecting robot failures, interrupting incomplete tasks safely, reconciling aisle reservations, and reassigning work only after safety checks pass.
4. Stopping robots via a separate safety interlock whenever humans enter crossing zones.
5. Providing real-time visibility, auditability, and measured operational analytics without fabricating throughput or safety certifications.

## 4. Objectives

| Objective ID | Objective |
| :--- | :--- |
| OBJ-01 | Model a 120-robot, 200-picker fulfilment centre with a 3-robot active commissioning baseline (`RB-001`, `RB-002`, `RB-003`) scalable up to 120 units. |
| OBJ-02 | Enforce a canonical 8-state robot operational state machine (`Idle`, `Assigned`, `Moving`, `Lifting`, `Transporting`, `Delivering`, `Fault`, `Recovery`) through a single centralized validator. |
| OBJ-03 | Separate the **safety interlock** (`CLEAR`, `STOP_REQUESTED`, `STOPPED`, `RESET_PENDING`) from hardware faults so emergency stops preserve task context while blocking movement. |
| OBJ-04 | Prevent aisle collisions and deadlocks using deterministic global segment ordering and atomic all-or-nothing reservations. |
| OBJ-05 | Measure and record software `detection_to_stop_command_latency` against the idealized ~267 ms reaction-travel budget (1.5 m/s, 400 mm separation) while explicitly documenting physical braking limitations. |
| OBJ-06 | Persist all operational state, task lifecycles, fault incidents, reservation audits, and safety events in SQLite. |

## 5. Scope

### In Scope
- Full-stack local web application (React + Vite + TypeScript + Tailwind CSS + Recharts + SVG map; FastAPI + SQLAlchemy + SQLite + WebSockets).
- Deterministic grid-graph routing, atomic aisle locking, task allocation, safety interlock simulation, fault injection/recovery, and 5 reproducible demo scenarios.
- Automated unit, state-matrix, concurrency, safety, persistence, API, and frontend component tests.
- Complete SEPM academic documentation (COCOMO, SRS, SDD, QA/Testing, Risk/RMMM, Project Management, Commissioning Plan, Demo/Viva, API Reference).

### Out of Scope
- Physical robot hardware control, ROS/PLC drivers, or real LiDAR/light-curtain sensor integration.
- Physical safety certification (e.g., ISO 3691-4, IEC 61508, ISO 13849).
- Multi-host distributed database clustering (SQLite single-process deployment is used locally; PostgreSQL production migration is documented in `04-software-design.md`).

## 6. Stakeholders

| Stakeholder | Role & Interest | Authority |
| :--- | :--- | :--- |
| **Safety Officer** | Ensures zero human collisions; validates walkway interlocks and commissioning gates. | **Absolute veto power** over fleet movement and task allocation. |
| **Warehouse Operations Manager** | Tracks picks/hour toward 900 picks/hr target, fleet utilization, and task completion. | Operational scheduling within safety constraints. |
| **Human Warehouse Pickers (200)** | Pick and pack items at stations; cross shared walkways safely. | Protected by safety interlocks. |
| **Robotics & Maintenance Engineers** | Diagnose faults, verify physical aisle clearance, and execute robot recovery. | Fault reconciliation & recovery sign-off. |
| **Software Engineering Team (4 Members)** | Designs, builds, tests, and documents BinBot across frontend, backend, simulation, and QA. | System implementation & verification. |

## 7. System Boundaries

- **Internal System:** Control-room frontend, FastAPI REST/WebSocket server, centralized state machine, aisle-lock manager, safety interlock engine, fault recovery service, deterministic simulation engine, SQLite database.
- **External Actors / Simulated Interfaces:** Human operators (browser), simulated robot fleet telemetry, simulated walkway human-detection triggers.

## 8. Engineering Assumptions

1. **Grid Abstraction:** Warehouse aisles are modelled as an unweighted connected graph of 60 bidirectional segments (`A-01`..`A-36`, `V-01`..`V-24`) over a 10×7 coordinate grid.
2. **Single-Process Local Locking:** Local development runs FastAPI as a single process using SQLite WAL mode + a synchronized critical section (`threading.RLock`) with conditional SQL `UPDATE` statements.
3. **Idealized Timing Input:** Robot speed is fixed at `1.5 m/s` and separation at `400 mm` as specified in Case Study 22, yielding `0.4 / 1.5 = 266.67 ms` idealized reaction-travel budget.
4. **Paused Simulation Time:** Elapsed simulation time (`sim_time_seconds`) pauses whenever the simulation is paused so throughput calculations (`completed_picks / active_hours`) are not artificially diluted.

## 9. Limitations

1. **Not Physically Safety-Certified:** The ~267 ms calculation assumes zero braking distance. Real stopping distance follows $d_{\text{total}} = v \cdot t_{\text{reaction}} + \frac{v^2}{2a}$. Braking deceleration ($a$), sensor latency, floor friction, and payload mass are missing validation dependencies.
2. **Single-Process SQLite:** SQLite is suitable for local academic demonstration only; multi-node production deployments require PostgreSQL with row-level locking (`SELECT ... FOR UPDATE`).
3. **Discrete Simulation Ticks:** Robot movement advances node-to-node per tick rather than continuous kinematic physics.
