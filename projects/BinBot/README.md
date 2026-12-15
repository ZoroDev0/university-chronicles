# BinBot — Robotic Fulfilment Centre Control Tower

**Case Study No. 22** · B.Tech CSE (2025–29) — Software Engineering & Project Management (Semester III)  
Interactive 3D Warehouse Management System & SEPM Engineering Suite for **120 shelf-moving robots** and **200 human pickers** across five Indian fulfilment hubs.

## Pan-India Fulfilment Hubs
| Site ID | Hub Name | Location |
|---|---|---|
| `WH-01` | **Bhiwandi Logistics Hub** | NH-160 Logistics Park, Bhiwandi, Mumbai MH |
| `WH-02` | **Whitefield Distribution Centre** | ITPL Main Rd, Whitefield, Bengaluru KA |
| `WH-03` | **Sriperumbudur Cold Chain** | SIPCOT Industrial Park, Sriperumbudur, Chennai TN |
| `WH-04` | **Kundli Cross-Dock Hub** | NH-44 Industrial Estate, Kundli, Sonipat HR (Delhi NCR) |
| `WH-05` | **Shamshabad Robotics Hub** | RGIA Cargo Corridor, Shamshabad, Hyderabad TS |

## Quick Start

```bash
npm install
npm test        # Runs automated tests (COCOMO, 64-case FSM matrix, locking, 400mm safety, commissioning)
npm run dev     # Starts BinBot at http://localhost:5173
npm run build   # Builds production bundle into dist/
```

## Organized Project Structure

```text
BinBot-1/
├── index.html                          # Application entry page
├── package.json                        # Project metadata & scripts (binbot-wms)
├── vite.config.js                      # Vite build configuration
├── src/
│   ├── main.js                         # App bootstrap (scene, sim, fleet, landing, modals)
│   ├── core/                           # BinBot Case Study 22 engineering engine
│   │   ├── aisleLockManager.js         # Deadlock-free total-order aisle-segment lock manager
│   │   ├── cocomo.js                   # Basic COCOMO (38 KLOC Semi-Detached & Embedded)
│   │   ├── fleetCoordinator.js         # 120-robot / 200-picker phased commissioning coordinator
│   │   ├── robotStateMachine.js        # 8-state Robot FSM + 64-case transition test suite
│   │   └── safetyMonitor.js            # 400 mm / 1.5 m/s stopping kinematics & simulation suite
│   ├── data/                           # India hub dataset, layout & selectors
│   │   ├── db.js
│   │   ├── format.js
│   │   ├── hubData.js                  # Indian hubs, carriers, shipments, Sasanka operator profile
│   │   ├── layout.js                   # 3D world coordinates & building specs
│   │   └── selectors.js
│   ├── state/                          # Reactive UI store & 3D yard operations simulation
│   │   ├── operationsSim.js
│   │   └── store.js
│   ├── scene/                          # Three.js 3D warehouse world & procedural models
│   │   ├── models/                     # warehouse.js, truck.js, forklift.js, pallet.js, props.js
│   │   ├── cameraDirector.js
│   │   ├── canvasText.js
│   │   ├── environment.js
│   │   ├── interaction.css / .js
│   │   ├── palette.js
│   │   ├── scene.js
│   │   └── world.js
│   └── ui/                             # Modular Control Tower UI
│       ├── index.js
│       ├── pages/landingPage.js        # BinBot Landing Page & Operator Sign-In
│       ├── modals/accountModals.js     # Working Profile, Settings & Sign Out modals
│       ├── components/                 # topbar, kpis, fleetPanel, detailPanel, shipmentTracker, mapControls, binbotPanel
│       ├── assets/                     # icons.js, illustrations.js
│       └── styles/                     # styles.css, panels.css, landingPage.css, accountModals.css, binbotPanel.css
├── tests/
│   └── binbot.test.js                  # Automated Node.js test suite
└── docs/
    └── case-study-22/                  # All 6 formal SEPM deliverables (with Mermaid UML diagrams)
        ├── README.md
        ├── 01-estimation-report.md
        ├── 02-srs.md
        ├── 03-design-pack.md
        ├── 04-test-design.md
        ├── 05-risk-register.md
        └── 06-commissioning-plan.md
```
