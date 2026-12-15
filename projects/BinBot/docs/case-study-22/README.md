# Case Study No. 22 — BinBot: Warehouse Management for a Robotic Fulfilment Centre

**Course:** B.Tech CSE (2025–29) — Software Engineering & Project Management (Semester III)  
**Interactive 3D Platform:** Built on [BinBot 3D Control Tower](../../README.md) (`src/core/` + `src/ui/components/binbotPanel.js`)

## Problem Summary
An e-commerce fulfilment centre is deploying **120 shelf-moving robots** alongside **200 human pickers**. The BinBot management software must:
- Allocate picking tasks to achieve the site director's **900 picks/hour** target,
- Prevent two robots from entering the same aisle segment (deadlock-free locking),
- Handle a robot going offline mid-task safely,
- Halt within **400 mm** of a detected human crossing at **1.5 m/s** (enforcing the Safety Officer's absolute veto power).

## Deliverables Index

| # | Deliverable | Document | Linked Implementation |
|---|---|---|---|
| 1 | **Estimation Report** | [01-estimation-report.md](./01-estimation-report.md) | [`src/core/cocomo.js`](../../src/core/cocomo.js) |
| 2 | **Software Requirements Specification (SRS)** | [02-srs.md](./02-srs.md) | [`src/core/safetyMonitor.js`](../../src/core/safetyMonitor.js) |
| 3 | **Design Pack (UML & Locking)** | [03-design-pack.md](./03-design-pack.md) | [`src/core/aisleLockManager.js`](../../src/core/aisleLockManager.js) |
| 4 | **Test Design & QA** | [04-test-design.md](./04-test-design.md) | [`src/core/robotStateMachine.js`](../../src/core/robotStateMachine.js), [`tests/binbot.test.js`](../../tests/binbot.test.js) |
| 5 | **Risk Register & RMMM** | [05-risk-register.md](./05-risk-register.md) | [`src/core/fleetCoordinator.js`](../../src/core/fleetCoordinator.js) |
| 6 | **Commissioning Plan (WBS & Phasing)** | [06-commissioning-plan.md](./06-commissioning-plan.md) | [`src/ui/components/binbotPanel.js`](../../src/ui/components/binbotPanel.js) |

## Running the Interactive 3D App & Automated Verification

```bash
npm install
npm test        # Runs 64-case FSM test matrix, locking, safety kinematics & COCOMO tests
npm run dev     # Launches BinBot · WareTrack 3D at http://localhost:5173
```

Open the **BinBot · CS-22** button in the top-right corner of the 3D warehouse view to test phased commissioning (3 → 15 → 60 → 120 robots), mid-task fault injection, real-time 400 mm Safety Officer Veto simulation, and the 64-case state-transition verifier.
