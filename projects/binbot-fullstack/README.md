# BINBOT — Warehouse Management System for a Robotic Fulfilment Centre

**B.Tech CSE Semester III — Software Engineering & Project Management (Case Study No. 22)**

BinBot is a complete, locally runnable full-stack academic simulation of a Warehouse Management System coordinating **120 autonomous shelf-moving robots** (3 active in initial commissioning, scalable to 120) and **200 human warehouse pickers**, targeting **900 picks per hour** under strict, non-negotiable human-safety invariants.

> **Engineering Notice:** This is an academic simulation. It verifies software `detection_to_stop_command_latency` against the idealized ~267 ms reaction-travel budget (`1.5 m/s`, `400 mm` separation) and **does not** certify physical braking distance, hardware sensors, or industrial safety compliance.

---

## Project Structure

```text
BinBot/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI REST API + WebSocket /ws/fleet + sim loop
│   │   ├── config.py                # Settings & case-study constants
│   │   ├── database.py              # SQLAlchemy engine, WAL & FK pragmas
│   │   ├── models.py                # 9 ORM tables with constraints & indexes
│   │   ├── schemas.py               # Pydantic v2 validation schemas
│   │   ├── seed.py                  # 120 robots (3 active), 200 pickers, 60 segments
│   │   ├── warehouse_layout.py      # 10x7 warehouse graph & deterministic BFS router
│   │   ├── ws_manager.py            # WebSocket broadcast manager
│   │   └── services/
│   │       ├── state_machine.py     # Single centralized 8-state transition validator
│   │       ├── aisle_lock.py        # Atomic global-order aisle locking & reconciliation
│   │       ├── task_service.py      # Full task lifecycle & explainable allocator
│   │       ├── safety_service.py    # Separate safety interlock, latency & veto
│   │       ├── fault_service.py     # 6 fault types & validated recovery
│   │       ├── analytics_service.py # Real DB-derived KPIs & charts
│   │       └── simulation_engine.py # Deterministic tick engine & 5 demo scenarios
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.tsx                  # Industrial control-room shell & top bar
│   │   ├── api/client.ts            # Typed REST API client
│   │   ├── hooks/useFleetSocket.ts  # Auto-reconnecting WS hook with stale indicator
│   │   ├── components/
│   │   │   ├── WarehouseMapSVG.tsx  # Interactive 2D SVG warehouse map
│   │   │   └── ui/primitives.tsx    # Dark industrial UI primitives & ConfirmDialog
│   │   ├── pages/                   # All 9 dashboard modules
│   │   └── __tests__/               # Vitest + Testing Library component tests
│   └── package.json
├── docs/                            # Complete 10-document SEPM documentation suite
├── scripts/init_db.py               # Standalone DB initialization & reset CLI
├── tests/                           # 91 automated Pytest tests + state_transition_matrix.json
├── .env.example
└── README.md
```

---

## Setup & Installation

### 1. Backend Setup (Python 3.11+)
```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```
*(Note: On Windows systems with Application Control enabled, install pure-Python SQLAlchemy 2.0.36 via `backend\.venv\Scripts\python.exe -m pip install --no-binary sqlalchemy "sqlalchemy==2.0.36"` if `.pyd` extensions are blocked.)*

### 2. Frontend Setup (Node.js 20+)
```powershell
npm --prefix frontend install
```

### 3. Environment Configuration
Copy `.env.example` to `.env` if you wish to override default ports or database paths. Defaults work out-of-the-box (`http://127.0.0.1:8000` backend, `http://localhost:5173` frontend).

---

## Startup & Database Commands

### Initialize / Reset Database
```powershell
backend\.venv\Scripts\python.exe scripts\init_db.py --reset
```

### Start Backend (FastAPI + WebSocket)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Start Frontend (Vite Dev Server)
```powershell
npm --prefix frontend run dev
```
Open `http://localhost:5173` in your browser.

---

## Running Automated Tests

### Backend Tests (91 tests: 64-pair state matrix, concurrency, safety, faults, API, persistence)
```powershell
backend\.venv\Scripts\python.exe -m pytest tests -v
```

### Frontend Component Tests & Production Build
```powershell
npm --prefix frontend test
npm --prefix frontend run build
```

---

## Quick Demonstration Walkthrough

1. Open `http://localhost:5173` and verify **WS LIVE**, **120 Total Robots (3 active)**, and **200 Human Pickers** on **Overview**.
2. Go to **Live Warehouse** and click **Start** (or **Step Tick**) to watch `RB-001`, `RB-002`, and `RB-003` pick up and deliver tasks along reserved aisle segments.
3. Click Demo Scenario buttons **`S1`–`S5`** to reproduce Normal Operation, Aisle Conflict (`A-01`), Human Crossing Emergency Stop, Robot Failure & Reconciliation, and Three-Robot Commissioning.
4. Visit **Safety Centre** to test Safety Officer Global Veto, delayed detection, communication failure fail-safe, crossing clearance, and confirmed safety reset.
5. Visit **Fault Management**, **Analytics**, **Event Logs**, and **System Settings** (scale active robots 1–120).

---

## Documentation Index

1. [01 — Project Overview](docs/01-project-overview.md)
2. [02 — Basic COCOMO Estimation](docs/02-cocomo-estimation.md)
3. [03 — Software Requirements Specification (SRS)](docs/03-software-requirements-specification.md)
4. [04 — Software Design Document (SDD & Mermaid Diagrams)](docs/04-software-design.md)
5. [05 — Testing, QA & Requirement Traceability](docs/05-testing-and-quality-assurance.md)
6. [06 — Risk Management & RMMM](docs/06-risk-management.md)
7. [07 — Project Management Plan & Gantt](docs/07-project-management.md)
8. [08 — Phased Commissioning & Rollback Plan](docs/08-commissioning-plan.md)
9. [09 — Demo Walkthrough & Viva Guide](docs/09-demo-and-viva.md)
10. [10 — Complete REST & WebSocket API Reference](docs/10-api-reference.md)

---

## Troubleshooting

- **WebSocket shows `DISCONNECTED (STALE)`:** Ensure Uvicorn is running on `127.0.0.1:8000`. The UI automatically reconnects with exponential backoff once the backend comes back online.
- **Port 8000 or 5173 already in use:** Change `BACKEND_PORT` in `.env` or pass `--port 8001` to Uvicorn / Vite.
- **Resetting stuck demo state:** Click **Reset** in the top bar (confirmation dialog) or run `backend\.venv\Scripts\python.exe scripts\init_db.py --reset`.
