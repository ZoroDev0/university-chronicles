# 06 — Risk Management & RMMM Plan

**Project:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  
**Scoring Scale:** Probability (`1–5`) × Impact (`1–5`) = Risk Score (`1–25`)

---

## 1. RMMM Framework

BinBot applies the **RMMM (Risk Mitigation, Monitoring, and Management)** methodology:
- **Risk Mitigation (Proactive):** Architectural and engineering controls implemented *before* a hazard materializes (e.g., separate safety interlock, global lock ordering, phased 3-robot commissioning).
- **Risk Monitoring (Continuous):** Real-time indicators tracked via telemetry, event logs, and audits (e.g., `detection_to_stop_command_latency`, `RECONCILIATION_REQUIRED` segment counts, WebSocket disconnect indicators, open fault incidents).
- **Risk Management / Contingency (Reactive):** Pre-defined fallback procedures executed immediately when a risk triggers (e.g., Safety Officer global veto, fail-safe Fault transition on communication loss, rollback to previous commissioning phase).

---

## 2. Unacceptable Risk Declaration

> **UNACCEPTABLE RISK:** A **human collision caused by a failure of the safety protection system** (`RSK-001`) is explicitly classified as an **unacceptable risk**. No throughput optimization, SLA pressure, or 900 picks/hour productivity goal may ever be used to justify bypassing safety interlocks, disabling walkway detection, or accelerating commissioning without verified safety sign-off.

---

## 3. Quantitative Risk Register

| Risk ID | Risk Event | Prob (1–5) | Impact (1–5) | Score | Mitigation | Monitoring | Contingency | Owner |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- |
| **RSK-001** | **Human collision due to safety system failure** *(Unacceptable Risk)* | 2 | 5 | **10 (Critical / Unacceptable)** | Independent safety interlock separate from hardware Fault; fail-safe Fault on crossing comm loss; Safety Officer global veto; physical braking validation required before real deployment. | Continuous logging of `detection_to_stop_command_latency` vs 267 ms budget; crossing-zone occupancy alerts in Safety Centre. | Immediate global Safety Officer veto; full floor halt; incident investigation; rollback commissioning to Phase 0. | Safety Officer & Member 3 |
| **RSK-002** | **Robot hardware/software fault mid-task** | 4 | 4 | **16 (High)** | Centralized state machine allowing `Any Operational → Fault`; immediate task interruption; automated reservation reconciliation. | Real-time Fault Management console; open incident counter in top bar; battery and heartbeat telemetry. | Hold affected segments in `RECONCILIATION_REQUIRED`; verify physical clearance; reassign task only after reconciliation. | Member 3 & Maintenance |
| **RSK-003** | **Aisle deadlock / head-on segment collision** | 3 | 4 | **12 (High)** | Deterministic global segment ID ordering (`A-01 < ... < V-24`); atomic all-or-nothing acquisition; zero partial hold-and-wait. | `ReservationAudit` table tracking denied/waiting robots; yellow waiting indicators on SVG map. | Abort provisional lock batch; queue retry; operator manual reconciliation if needed. | Member 3 |
| **RSK-004** | **Network partition / communication timeout** | 3 | 4 | **12 (High)** | Fail-safe `COMM_TIMEOUT` fault injection & handling; WebSocket auto-reconnect with explicit `DISCONNECTED (STALE)` UI banner. | WebSocket connection indicator & last-sync timestamp; robot `last_seen` heartbeat checks. | Transition unreachable robots to `Fault`; mark held segments `RECONCILIATION_REQUIRED`; halt affected crossings. | Member 2 & Member 1 |
| **RSK-005** | **Sensor failure / invalid sensor data** | 2 | 5 | **10 (High)** | Explicit `INVALID_SENSOR_DATA` fault class; uncertain-occupancy protection prevents blind segment release. | Sensor fault logs in `fault_incidents`; anomaly checks on detection latency. | Immediately transition robot to `Fault`; lock affected segment until physical verification; inspect hardware before recovery. | Member 3 & Safety Officer |
| **RSK-006** | **Task allocation failure / starvation** | 3 | 3 | **9 (Medium)** | Deterministic shortest-path policy with explainable JSON decision records; graceful queuing when no eligible robot is available. | Pending queue count on Overview; `allocation_reason` visibility in Task Manager. | Keep task safely queued; alert operations; allow manual operator reassignment once eligible robots return to `Idle`. | Member 2 & Member 3 |
| **RSK-007** | **Database failure / transaction corruption** | 2 | 4 | **8 (Medium)** | SQLite WAL mode, `PRAGMA foreign_keys=ON`, explicit transaction rollbacks on exceptions, automated persistence tests; PostgreSQL migration path for production. | `/api/health` DB check; structured HTTP 4xx/5xx error handling without silent data loss. | Roll back active transaction; restore from verified backup; re-verify segment occupancy before resuming fleet. | Member 2 |
