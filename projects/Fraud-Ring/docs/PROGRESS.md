# Development Progress & Known Limitations Log

**Last Updated:** Phase 5 Complete (2026-12-12)

---

## Phase Status Overview

| Phase | Name | Status | Summary |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Repository Audit & Product Planning | **Completed & Approved (`78c103a`)** | Audited workspace & toolchain; created architecture, ADRs, PostgreSQL schema, `/api/v1` contract, design system, and roadmap. |
| **Phase 2** | Dataset Research & Acquisition | **Completed & Approved (`78c103a`)** | Refined SNAP semantics to `TRUST_NETWORK`; verified Elliptic, PaySim, IBM AML, Mendeley `44mf2jwkxc`, SNAP OTC/Alpha; built provenance registry, 6 import profiles, inspector CLI, 7 synthetic fixtures + validation suite; committed at `78c103a`. |
| **Phase 3** | Core Backend (`graph-core`) & Migrations | **Completed & Approved (`8ae6a0e`)** | 3-module Maven reactor, pure Java 21 algorithms + validator + generator (22 tests), Flyway `V1` & `V2` triggers, JPA persistence, JMH uber-JAR; committed at `8ae6a0e`. |
| **Phase 4** | REST APIs (`/api/v1`) & Streaming Ingestion | **Completed & Approved (`d0a5e61`)** | Implemented all 42 `/api/v1` endpoints + `/actuator/health` (43 total), streaming CSV/CSV.GZ/TSV/JSON/JSONL ingestion, bounded Graph Explorer, Algorithm Lab, Incremental Connectivity, Async Benchmark Center, Analytics, Reports, System Environment; committed at `d0a5e61`. |
| **Phase 5** | Award-Worthy Frontend (`frontend/`) | **Completed (Awaiting Review)** | Angular 21 LTS editorial obsidian + archival light frontend: 9-section public landing page with animated HTML5 Canvas hero & illustrative Cytoscape showcase, plus 10-screen investigative workstation wired 1:1 to `/api/v1`; zero TS/lint/build errors, 7/7 Vitest passed, zero horizontal overflow across `1440px`–`360px`. |
| **Phase 6** | JMH & Application Benchmarking | Pending | Execute genuine local JMH & in-app benchmarks, record raw CSV & statistical summaries. |
| **Phase 7** | Integration, QA & Live End-to-End Verification | Pending | Full-stack live PostgreSQL + Spring Boot + Angular E2E QA, malformed upload suite, performance check. |
| **Phase 8** | Railway Deployment & Academic Package | Pending | Deployment config (awaiting explicit deploy approval), 5–7 page report, 4-slide deck, viva prep. |

---

## Phase 5 Verification Evidence (2026-12-12)

### 1. Local Git State
- `78c103a` — Phase 1–2 baseline commit on `main`.
- `8ae6a0e` — Approved Phase 3 commit on `main`.
- `d0a5e61` — Approved Phase 4 commit on `main`.
- **Phase 5 changes remain uncommitted** in the local working tree pending user review (no remote configured, no pushes).

### 2. Frontend Quality Gates (`frontend/`)
- **`npm --prefix frontend run typecheck` (`tsc --noEmit -p tsconfig.app.json`):** Exit `0` (0 errors).
- **`npm --prefix frontend run lint` (`eslint src`):** Exit `0` (0 errors, 0 warnings).
- **`npm --prefix frontend run test` (`ng test --watch=false`, Vitest 4.1.12):** **3 test files, 7/7 tests passed** (`app.spec.ts`, `api-client.service.spec.ts`, `algorithm-visualizer-strip.component.spec.ts`).
- **`npm --prefix frontend run build` (`ng build`, production):** Exit `0` in `8.00s` — **Initial bundle `315.85 kB` raw (`88.23 kB` estimated transfer)**; Cytoscape (`459.46 kB` raw lazy) and ECharts (`1.14 MB` raw lazy) cleanly code-split out of the initial load; all 10 workstation views and landing page lazy-loaded.

### 3. Backend Regression Check (`backend\mvnw.cmd -f backend\pom.xml test`)
- **Reactor Result:** `BUILD SUCCESS` in `38.931 s` — zero backend code modified, zero regressions (`graph-core` 22/22 passed; `api-server` 13/13 executed passed + 7 Docker Testcontainers mirrors skipped because Docker Desktop is stopped).

### 4. Headless Chrome Responsive & Visual QA Audit (`http://localhost:4200/`)
- **Console Exceptions & Errors:** `0` uncaught exceptions, `0` console errors across `/` and all 10 `/app/*` routes.
- **Responsive Overflow Matrix (`document.documentElement.scrollWidth <= window.innerWidth`):**
  - `1440×900`: Landing `1425 / 1440` (PASS), Workstation `1440 / 1440` (PASS)
  - `1280×800`: Landing `1265 / 1280` (PASS), Workstation `1280 / 1280` (PASS)
  - `1024×768`: Landing `1009 / 1024` (PASS), Workstation `1024 / 1024` (PASS)
  - `768×1024`: Landing `768 / 768` (PASS), Workstation `768 / 768` (PASS)
  - `390×844`: Landing `390 / 390` (PASS), Workstation `390 / 390` (PASS)
  - `360×800`: Landing `360 / 360` (PASS), Workstation `360 / 360` (PASS)
- **Visual Defects Caught & Fixed During QA:**
  1. Mobile landing navbar brand lockup wrapped at `390px` and caused layout zoom-out to `445px` -> fixed with `white-space: nowrap`, hiding version pill below `640px`, compacting mobile CTA label to `Workspace`, and adding `min-width: 0` on grid containers (verified `390/390` and `360/360`).
  2. Angular dev-proxy returned HTTP `500` with empty body when `api-server` is offline -> normalized in `ApiClientService` into explicit `"Backend API Unreachable"` state with retry button.

---

## Known Limitations & Unresolved Issues

1. **Live Full-Stack E2E Against Running PostgreSQL + Spring Boot Deferred to Phase 7:** Because Docker Desktop (`com.docker.service`) is stopped on this host and no standalone local PostgreSQL 16 server is running outside EmbeddedPostgres tests, Phase 5 browser verification validated the live Angular UI against offline proxy states (confirming deliberate connection-error panels and zero fabricated metrics). Live full-stack E2E workflows (upload -> validate -> commit -> Cytoscape render -> HTTP 202 benchmark polling) are scheduled for Phase 7 once PostgreSQL is started locally.
2. **Offline Font Inlining Disabled in `angular.json`:** `optimization.fonts` is set to `false` in production build config so CI and sandboxed builds remain deterministic without outbound Google Fonts fetches; browsers load `Instrument Serif`, `Space Grotesk`, and `IBM Plex Mono` via `<link>` at runtime with graceful system fallbacks.
3. **Parquet Ingestion & Docker Testcontainers Mirrors:** Carried forward from Phase 4 (streaming `CSV`, `CSV_GZ`, `TSV`, `JSON`, `JSONL` supported; Docker Testcontainers mirrors execute automatically once Docker Desktop is started).
4. **Phase 5 Changes Left Uncommitted Pending Review:** All `frontend/` files and Phase 5 doc updates remain uncommitted atop `d0a5e61`.
