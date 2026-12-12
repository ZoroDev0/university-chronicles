# Phased Implementation Roadmap

Each phase ends with explicit verification tests, a phase report, and an update to [PROGRESS.md](file:///d:/Collage/Projects/Fraud-Ring/docs/PROGRESS.md).

---

## Phase 1 — Repository Audit & Product Planning *(Completed & Approved)*
- [x] Audit repository & local toolchain (Java 21, Node 24, npm 11, Python 3.11, Git, Docker)
- [x] Author System Architecture & Modular Monolith structure ([ARCHITECTURE.md](file:///d:/Collage/Projects/Fraud-Ring/docs/ARCHITECTURE.md))
- [x] Record initial Architecture Decision Records ([DECISIONS.md](file:///d:/Collage/Projects/Fraud-Ring/docs/DECISIONS.md))
- [x] Design normalized PostgreSQL schema & Flyway strategy ([DATABASE_SCHEMA.md](file:///d:/Collage/Projects/Fraud-Ring/docs/DATABASE_SCHEMA.md))
- [x] Define versioned `/api/v1` REST contract ([API_CONTRACT.md](file:///d:/Collage/Projects/Fraud-Ring/docs/API_CONTRACT.md))
- [x] Define Dark Investigative Workstation Design System & 9-screen blueprints ([DESIGN_SYSTEM.md](file:///d:/Collage/Projects/Fraud-Ring/docs/DESIGN_SYSTEM.md))
- [x] User review & approval received for Phase 1

## Phase 2 — Dataset Research, Provenance & Acquisition Strategy *(Completed & Approved — Committed at `78c103a`)*
- [x] Initialize local Git repository (`main`) and configure `.gitignore` excluding raw/staged datasets and secrets
- [x] Research & verify original publishers, licences, attributions, schemas, and download availability for Elliptic, PaySim, Mendeley `44mf2jwkxc`, IBM AML (`HI-Small`), and Stanford SNAP (`soc-sign-bitcoinotc`, `soc-sign-bitcoinalpha`)
- [x] Download & empirically inspect actual SNAP Bitcoin OTC (`5,881` nodes, `35,592` directed / `21,492` undirected edges) and Bitcoin Alpha (`3,783` nodes, `24,186` directed / `14,124` undirected edges) files into gitignored `datasets/staging/`
- [x] Refine SNAP Bitcoin OTC & Alpha semantic profile to `TRUST_NETWORK` (`TRADER_IDENTITY` nodes, signed directed edges, explicit `UNDIRECTED_PROJECTION`)
- [x] Verify Mendeley `44mf2jwkxc` DOI record via DataCite API (`CC-BY-4.0`, Adnan Malik, 2026-09-01) and place on HOLD pending manual file inspection (HTTP 403 on Mendeley API)
- [x] Build machine-readable provenance registry ([dataset-registry.json](file:///d:/Collage/Projects/Fraud-Ring/datasets/registry/dataset-registry.json)) & 6 reproducible import profiles (`datasets/registry/import-profiles/`)
- [x] Build reusable dataset inspector ([inspect_dataset.py](file:///d:/Collage/Projects/Fraud-Ring/datasets/tools/inspect_dataset.py)) and deterministic synthetic fixture generator ([generate_synthetic_fixtures.py](file:///d:/Collage/Projects/Fraud-Ring/datasets/tools/generate_synthetic_fixtures.py)) producing 7 topology fixtures + 1 malformed validation suite
- [x] Author [DATASET_RESEARCH.md](file:///d:/Collage/Projects/Fraud-Ring/docs/DATASET_RESEARCH.md) and [datasets/README.md](file:///d:/Collage/Projects/Fraud-Ring/datasets/README.md)
- [x] Pass automated Phase 2 verification suite ([verify_phase2.py](file:///d:/Collage/Projects/Fraud-Ring/datasets/tools/verify_phase2.py))
- [x] Create local Git baseline commit `78c103a` for reviewed Phase 1 & Phase 2 work

## Phase 3 — Core Backend (`graph-core`) & Database Migrations *(Completed & Approved — Committed at `8ae6a0e`)*
- [x] Scaffold 3-module Maven reactor (`backend/pom.xml`, `graph-core`, `api-server`, `benchmarks-jmh`) + bundled Apache Maven Wrapper (`mvnw` / `mvnw.cmd`)
- [x] Implement pure Java 21 `graph-core` (zero Spring/JPA/DB dependencies)
- [x] Exhaustive JUnit 5 `graph-core` test suite (22/22 passed)
- [x] Implement Flyway migrations `V1__initial_schema.sql` and `V2__experiment_mutation_guard.sql`
- [x] Implement JPA entities, repositories, `GraphMaterializationService`, and PostgreSQL 16 integration tests
- [x] Prepare standalone `benchmarks-jmh` module compiling cleanly into shaded `benchmarks.jar` (7 JMH benchmarks verified)
- [x] User review & approval; committed locally at `8ae6a0e`

## Phase 4 — Spring Boot APIs, Streaming Ingestion & Persistence (`api-server`) *(Completed & Approved — Committed at `d0a5e61`)*
- [x] Implement RFC 9457 `GlobalExceptionHandler`, `RequestIdFilter`, `ApiResponse` / `PagedApiResponse`, `CorsConfig`, `AppProperties`, and single-worker bounded `AsyncBenchmarkConfig`
- [x] Implement Dataset Registry CRUD, statistics, preview, provenance, import history, transparent quality report, and synthetic generator endpoint (`/api/v1/datasets`)
- [x] Implement streaming multi-format ingestion engine (`CSV`, `CSV_GZ`, `TSV`, `JSON`, `JSONL`) with SHA-256 `DigestInputStream`, configurable column mapping, directed/signed edge preservation, isolated vertex preservation, bounded `import_errors` diagnostics, and 5,000-row JDBC batching
- [x] Implement bounded Graph Explorer APIs (`summary`, paginated `nodes`/`edges`, `subgraph`, $k$-hop `neighborhood`, `components`, `members`)
- [x] Implement Algorithm Laboratory APIs (`execute`, `compare`, `experiments`, `components`, `validate`) strictly delegating to `graph-core` with separate untimed small-graph trace
- [x] Implement Incremental Connectivity simulation endpoint (`/api/v1/incremental/simulate`)
- [x] Implement Async Benchmark Center (`POST` -> `202 Accepted`, status polling, `ThreadMXBean` allocation capture, statistical summaries, comparability warnings, raw CSV export, `BenchmarkStartupReconciler` crash recovery)
- [x] Implement Analytics, Report Generation (`MARKDOWN`, `JSON`, `CSV`, `HTML` with epistemic disclaimer), and System Environment endpoints
- [x] Reconcile exact backend endpoint inventory (**42 `/api/v1` endpoints + 1 `/actuator/health` = 43 total**)
- [x] User review & approval; committed locally at `d0a5e61`

## Phase 5 — Award-Worthy Frontend Design & Angular Workstation (`frontend`) *(Completed — Awaiting Review)*
- [x] Scaffold Angular 21 LTS standalone application (`frontend/`) with strict TypeScript, Vitest 4, ESLint, SCSS design tokens (`_tokens.scss`, `_ui.scss`), `cytoscape`, `echarts`, `lucide-angular`, and custom SVG assets (`brand-mark.svg`, `grid-pattern.svg`, `methodology-diagram.svg`)
- [x] Implement 1:1 typed API client (`ApiClientService`) and models (`api.models.ts`) covering all `/api/v1` endpoints and `/actuator/health`, with RFC 9457 & proxy-offline error normalization
- [x] Build 9-section editorial public landing page (`/`) featuring custom HTML5 Canvas hero network graph (`prefers-reduced-motion` aware), conceptual DFS/BFS/DSU interactive stepper, and clearly labelled illustrative Cytoscape.js showcase
- [x] Build persistent desktop collapsible sidebar + mobile drawer/bottom navigation workstation shell with Obsidian Dark primary and optional Archival Light theme
- [x] Implement all 10 workstation screens: Overview, Datasets (catalogue, provenance, quality, synthetic generator, 3-step streaming import wizard), Graph Explorer (Cytoscape.js + inspector), Algorithm Lab (execution, comparison, untimed trace), Incremental Connectivity (A-B-C-D & dataset stream + replay), Benchmark Center (HTTP 202 polling, ECharts, comparability warnings, CSV export), Analytics (ECharts), Reports (compile/preview/download), System Environment, and Settings
- [x] Verify `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm run test` (7/7 Vitest passed), `npm run build` (`315.85 kB` raw / `88.23 kB` transfer initial bundle), backend Maven regression suite (`graph-core` 22/22, `api-server` 13/13), and headless Chrome QA across all 6 viewports (`1440px` to `360px`, zero horizontal overflow, zero console exceptions)
- [ ] User review & approval before committing Phase 5 and starting Phase 6

## Phase 6 — Genuine Benchmarking & JMH Suite (`benchmarks-jmh`)
- Build and run JMH microbenchmarks (`-prof gc`) across deterministic topologies and scales (`100`, `1,000`, `10,000`, `50,000`, `100,000` vertices).
- Execute in-app warmed-up multi-repetition benchmarks (including incremental DSU vs. DFS/BFS rebuilds) and persist raw results + CSV exports.
- Capture exact local hardware & JVM metadata.

## Phase 7 — Full Integration, QA & Responsive Verification
- End-to-end verification against live PostgreSQL + Spring Boot + Angular.
- Data validation edge-case suite (missing columns, invalid rows, duplicates, unsupported files, empty files).
- Live browser visual & responsive audit (desktop + mobile), Cytoscape performance check, ECharts accuracy check against raw DB values.

## Phase 8 — Railway Deployment & Academic Deliverables
- Production Dockerfiles (`api-server`, `frontend`), Railway service configuration, health checks, CORS, backup strategy, and [DEPLOYMENT.md](file:///d:/Collage/Projects/Fraud-Ring/docs/DEPLOYMENT.md).
- Academic deliverables package (`docs/academic/`):
  1. Algorithm Design Document
  2. Build & Execution Guide
  3. Test Cases & Expected Results Matrix
  4. Raw Benchmark Package & Statistical Tables (strictly from real measured runs)
  5. 5–7 Page Analytical Report
  6. 4-Slide Presentation Deck Outline/Content
  7. Viva Q&A Preparation Guide
