# System Architecture — Fraud-Ring Connectivity Investigation Platform

**Document Status:** Phase 1 Baseline (Approved Pending Review)  
**Product Name:** Fraud-Ring Connectivity Investigation  
**Category:** Graph Analytics and Connectivity Investigation Platform  
**Academic Context:** Data Structures and Algorithms II — Graph Connectivity, Disjoint Set Union & Empirical Algorithm Analysis

---

## 1. Epistemic & Academic Design Principle

> **Connected accounts do not automatically mean fraudulent accounts.**

This platform investigates structural connectivity patterns in financial account and transaction graphs using classical graph theory ($G = (V, E)$). Every screen, API response, and report frames findings strictly as **structural connectivity patterns warranting further domain review** — never as proof of criminal activity or automated fraud/guilt scores.

---

## 2. Architectural Style: Modular Monolith

The backend is structured as a **single deployable Spring Boot modular monolith** (Java 21+, Maven) with strict internal package boundaries. There are no microservices, message brokers (Kafka/RabbitMQ), or caching clusters (Redis).

### Core Separation of Concerns

The codebase enforces six strict architectural layers:

1. **Source Dataset Layer (`dataset` / `ingestion`)** — Preserves provenance, original licensing, checksums, raw column headers, validation rules, and rejection logs. Never mutates or silently drops source records.
2. **Normalized Graph Data Layer (`graph.persistence`)** — Stores validated vertices (`graph_nodes`) and edges (`graph_edges`, preserving original directed orientation and signed polarity `edge_sign`) in PostgreSQL with dataset-scoped foreign keys and typed graph profiles (`ACCOUNT_RELATIONSHIP`, `TRANSACTION_FLOW`, `TRUST_NETWORK`, `DEVICE_SHARING`, `PAYMENT_INSTRUMENT`, `SYNTHETIC_UNDIRECTED`).
3. **Pure Algorithm Engine (`algorithm.core`)** — **100% framework-free, database-free, UI-free Java module/package.** Contains `AdjacencyListGraph`, `IterativeDfs`, `IterativeBfs`, `DisjointSetUnion`, `RepeatedReachabilityBaseline`, `ComponentPartitionValidator`, and `DeterministicSyntheticGenerator`. Zero Spring, JPA, or HTTP imports.
4. **Benchmark & Experiment Harness (`benchmark`)** — Separates algorithm-only execution timing (in-memory graph already constructed) from database I/O and graph loading. Paired with a dedicated **JMH microbenchmark module** (`benchmarks-jmh`) for publication-grade JVM microbenchmarking.
5. **Analytical & Reporting Layer (`analytics`, `report`)** — Computes component-size distributions, isolated-node ratios, incremental vs. recomputation cost comparisons, and Markdown/HTML/CSV/JSON analytical reports strictly from persisted database records.
6. **Presentation & Visualization Layer (`frontend` — Angular + Cytoscape.js + Apache ECharts)** — Consumes versioned DTOs over `/api/v1`. Enforces server-side pagination, component-level filtering, and neighborhood expansion so browsers never receive unbounded graph payloads.

```mermaid
flowchart TB
    subgraph Client["Angular Frontend (Railway Service 1)"]
        UI["Investigative Workstation UI\n(9 Modules, SCSS Design System)"]
        CY["Cytoscape.js\n(Bounded Subgraph Renderer)"]
        EC["Apache ECharts\n(Persisted Benchmark & Distribution Charts)"]
        UI --> CY
        UI --> EC
    end

    subgraph Backend["Spring Boot Modular Monolith (Railway Service 2)"]
        API["REST Controllers (/api/v1)\nDTOs + Bean Validation + Rate Limits"]
        SVC["Application Services\n(Dataset, Ingestion, Graph, Experiment, Analytics, Report)"]
        CORE["Pure Graph Algorithms Module\n(AdjacencyList, DFS, BFS, DSU, Baseline, Validator, Generator)\nNO Spring / NO JPA / NO DB Queries"]
        ASYNC["Bounded Async Executor\n(Java 21 ExecutorService, Concurrency Cap = 1-2)"]
        REPO["Spring Data JPA + JDBC Batch/COPY\n(Flyway Managed Schema)"]

        API --> SVC
        SVC --> CORE
        SVC --> ASYNC
        ASYNC --> CORE
        SVC --> REPO
        ASYNC --> REPO
    end

    subgraph DB["Railway PostgreSQL (Service 3)"]
        PG[("Normalized Tables +\nJSONB Experiment Configs")]
    end

    subgraph JMH["Offline JMH Suite (benchmarks-jmh)"]
        JMH_RUN["JMH Microbenchmarks\n(Zero Spring/DB Overhead)"]
        JMH_RUN --> CORE
    end

    Client -- "HTTPS / JSON (/api/v1)" --> API
    REPO -- "Private Network JDBC" --> PG
```

---

## 3. Repository & Folder Structure

To preserve strict compile-time isolation between the pure graph algorithms, the Spring Boot web application, and the JMH microbenchmark suite, the backend uses a **clean 3-module Maven reactor** (`backend/pom.xml`), while the Angular application lives in `frontend/` and documentation/deliverables live in `docs/`.

```text
Fraud-Ring/
├── README.md
├── .gitignore
├── docker-compose.yml                    # Local PostgreSQL 16 for dev & integration tests
├── docs/
│   ├── ARCHITECTURE.md                   # This document
│   ├── DATABASE_SCHEMA.md                # Normalized PostgreSQL & Flyway design
│   ├── API_CONTRACT.md                   # /api/v1 REST contract & DTO schemas
│   ├── DESIGN_SYSTEM.md                  # Visual tokens, IA, layouts & component spec
│   ├── DECISIONS.md                      # Architecture Decision Records (ADRs)
│   ├── ROADMAP.md                        # Phased delivery roadmap & verification gates
│   ├── PROGRESS.md                       # Live development log & known limitations
│   ├── DATASET_RESEARCH.md               # Phase 2: Public dataset audit, licenses, schemas
│   ├── DEPLOYMENT.md                     # Phase 8: Railway deployment & env var reference
│   └── academic/                         # Phase 8: Algorithm design doc, report, slides, viva
│
├── datasets/
│   ├── README.md                         # Acquisition instructions & licensing matrix (NO restricted raw files committed)
│   ├── manifests/                        # Checksums, schema mappings & provenance metadata JSON
│   └── samples/                          # Small clearly-labeled deterministic synthetic sample files
│
├── backend/
│   ├── pom.xml                           # Parent Maven POM (Java 21, Spring Boot 3.4.x)
│   ├── mvnw / mvnw.cmd                   # Bundled Maven Wrapper
│   ├── .mvn/wrapper/
│   │
│   ├── graph-core/                       # PURE JAVA MODULE (zero Spring/JPA dependencies)
│   │   ├── pom.xml
│   │   └── src/
│   │       ├── main/java/com/fraudring/core/
│   │       │   ├── model/                # Graph, NodeIdMap, EdgeRecord, GraphDirectionality, ComponentPartition
│   │       │   ├── algorithm/            # ConnectedComponentsAlgorithm, IterativeDfs, IterativeBfs,
│   │       │   │                         # DisjointSetUnion, RepeatedReachabilityBaseline, TraceEvent
│   │       │   ├── validation/           # ComponentPartitionValidator, GraphInvariantChecker
│   │       │   ├── incremental/          # IncrementalConnectivityRunner, IncrementalComparisonResult
│   │       │   └── generator/            # DeterministicGraphGenerator, TopologyType, GeneratorConfig
│   │       └── test/java/com/fraudring/core/
│   │           ├── algorithm/            # Exhaustive unit tests + cross-algorithm oracle tests
│   │           ├── validation/           # Invariant & partition equivalence tests
│   │           └── generator/            # Determinism & mathematical feasibility tests
│   │
│   ├── api-server/                       # SPRING BOOT MODULAR MONOLITH
│   │   ├── pom.xml
│   │   └── src/
│   │       ├── main/java/com/fraudring/api/
│   │       │   ├── FraudRingApplication.java
│   │       │   ├── config/               # CORS, Async Executor, Jackson, OpenAPI, RateLimit, ExceptionHandler
│   │       │   ├── dataset/              # Registry CRUD, provenance, locking, DTOs, controllers
│   │       │   ├── ingestion/            # Streaming CSV/TSV/JSON/JSONL/Parquet parsers, validator, quality score
│   │       │   ├── graph/                # Graph loading, bounded subgraph/neighborhood queries, summaries
│   │       │   ├── algorithm/            # Algorithm lab execution, step trace for small graphs, comparison
│   │       │   ├── incremental/          # Incremental edge sequence replay & DSU vs DFS/BFS comparison
│   │       │   ├── benchmark/            # Async experiment runner, JVM/OS environment capture, raw metrics, CSV export
│   │       │   ├── analytics/            # Dashboard KPIs, distributions, connectivity metrics
│   │       │   ├── report/               # Analytical report generator (JSON/Markdown/CSV export)
│   │       │   └── system/               # Health, runtime environment metadata, system settings
│   │       ├── main/resources/
│   │       │   ├── application.yml
│   │       │   ├── application-dev.yml
│   │       │   ├── application-prod.yml
│   │       │   └── db/migration/         # Flyway SQL migrations (V1__, V2__, ...)
│   │       └── test/java/com/fraudring/api/
│   │           ├── ingestion/            # Malformed file, duplicate, schema mapping tests
│   │           ├── api/                  # MockMvc controller & validation tests
│   │           └── integration/          # PostgreSQL / Testcontainers end-to-end tests
│   │
│   └── benchmarks-jmh/                   # STANDALONE JMH MICROBENCHMARK MODULE
│       ├── pom.xml                       # Depends ONLY on graph-core + jmh-core + jmh-generator-annprocess
│       └── src/main/java/com/fraudring/jmh/
│           ├── ConnectivityAlgorithmsBenchmark.java
│           ├── IncrementalConnectivityBenchmark.java
│           └── BenchmarkRunnerMain.java
│
└── frontend/                             # ANGULAR WORKSTATION APPLICATION
    ├── package.json
    ├── angular.json
    ├── tsconfig.json
    ├── Dockerfile                        # Multi-stage Nginx build for Railway
    ├── nginx.conf                        # SPA routing + reverse proxy/headers
    └── src/
        ├── styles/                       # Design system tokens, reset, typography, utility mixins
        │   ├── _tokens.scss
        │   ├── _typography.scss
        │   ├── _surfaces.scss
        │   ├── _echarts-theme.ts
        │   └── _cytoscape-theme.ts
        └── app/
            ├── core/                     # API client, error interceptor, environment, shared models
            ├── layout/                   # Persistent desktop sidebar, mobile nav, top context bar
            ├── shared/                   # Metric tiles, data tables, empty states, status badges, ECharts wrapper
            └── features/
                ├── overview/             # 1. Overview Dashboard
                ├── datasets/             # 2. Dataset Workspace & Import Wizard
                ├── graph-explorer/       # 3. Cytoscape.js Graph Explorer
                ├── algorithm-lab/        # 4. Algorithm Laboratory & Step Visualizer
                ├── incremental/          # 5. Incremental Connectivity Replay
                ├── benchmark-center/     # 6. Benchmark Center & Raw Metrics
                ├── analytics/            # 7. Analytics & Insights
                ├── reports/              # 8. Report Generation & Export
                └── settings/             # 9. System Settings & Environment Inspector
```

---

## 4. Critical Engineering Constraints & Guarantees

| Constraint | Architectural Enforcement |
| :--- | :--- |
| **No DB queries during traversal** | `graph-core` has zero Spring/JDBC/JPA dependencies. `GraphLoaderService` materializes `AdjacencyListGraph` into compact primitive `int[]` / adjacency arrays before any algorithm timer starts. |
| **Separate timing phases** | Every execution records distinct timestamps: `dbLoadTimeNs`, `graphBuildTimeNs`, and `algorithmExecTimeNs`. Algorithm benchmarks measure only `algorithmExecTimeNs`. |
| **Exact memory reporting** | Never report raw `Runtime.totalMemory() - freeMemory()` deltas as exact algorithm allocation. Instead, record JMH `-prof gc` (`gc.alloc.rate.norm` bytes/op) for microbenchmarks and explicit structural memory footprint estimates + JVM MXBean allocation (`ThreadMXBean.getThreadAllocatedBytes`) when supported, clearly labeled with methodology. |
| **Dataset immutability during experiments** | `datasets` carries `schema_version` and `active_experiment_count`. Enforced at **both** the application layer and PostgreSQL trigger layer (`V2__experiment_mutation_guard.sql`), blocking any mutation or deletion of `datasets`, `graph_nodes`, or `graph_edges` while any experiment is `QUEUED` or `RUNNING`. |
| **Restart-safe async benchmarks** | Benchmarks persist state in `experiments` (`QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `INTERRUPTED`). On startup, `BenchmarkStartupReconciler` (`@EventListener(ApplicationReadyEvent.class)`) transitions any orphaned `RUNNING`/`QUEUED` rows from a prior crash/restart to `INTERRUPTED`, automatically releasing PostgreSQL V2 dataset locks. |
| **Bounded graph visualization** | `GraphExplorerService` enforces `maxNodes` (default 250, hard cap 1,500), `maxEdges` (default 500, hard cap 3,000), `depth` (1..3), and page size caps (`<= 200`), supporting component-level selection, ego-network expansion, node search, and isolated-node filtering while `graph-core` always processes 100% of the dataset on the backend. |
| **Large file streaming ingestion** | `StreamingTabularReader` + `DatasetIngestionService` stream `CSV`, `CSV_GZ`, `TSV`, `JSON`, and `JSONL` record-by-record with SHA-256 `DigestInputStream`, bounded `import_errors` persistence (max 5,000), and 5,000-row JDBC batching (`spring.servlet.multipart.max-file-size`), never loading full raw files into JVM heap or storing raw blobs in relational columns. |
| **No fabricated numbers** | Zero hardcoded demo metrics in frontend components. When the database is empty, screens render intentional empty states directing the user to import a public dataset or generate a deterministic synthetic sample. |

---

## 5. Module-to-Requirement Traceability

| Brief Module | Backend Package | Frontend Feature | Core Entities |
| :--- | :--- | :--- | :--- |
| 1. Dataset Management | `dataset` | `features/datasets` | `datasets`, `dataset_quality_reports` |
| 2. Data Import & Validation | `ingestion` | `features/datasets` (Import Wizard) | `dataset_imports`, `import_errors` |
| 3. Graph Construction | `graph` + `core.model` | `features/graph-explorer` | `graph_nodes`, `graph_edges` |
| 4. Graph Explorer | `graph` | `features/graph-explorer` | `graph_nodes`, `graph_edges`, `component_results` |
| 5. Algorithm Laboratory | `algorithm` + `core.algorithm` | `features/algorithm-lab` | `experiments`, `component_results` |
| 6. Incremental Connectivity | `incremental` + `core.incremental` | `features/incremental` | `experiments`, `benchmark_runs` |
| 7. Benchmark Center | `benchmark` + `benchmarks-jmh` | `features/benchmark-center` | `experiments`, `benchmark_runs` |
| 8. Analytics & Insights | `analytics` | `features/analytics`, `features/overview` | Aggregated views over persisted tables |
| 9. Report Generation | `report` | `features/reports` | `report_exports` |
| 10. System Settings | `system` | `features/settings` | Runtime environment & configuration |

---

## 6. Deployment Topology (Railway)

Three isolated Railway services within a single Railway project:

1. **`fraud-ring-db` (PostgreSQL 16)** — Managed Railway PostgreSQL plugin with automated backups and private hostname (`postgres.railway.internal`).
2. **`fraud-ring-api` (Spring Boot / Java 21)** — Containerized via multi-stage Maven + Eclipse Temurin 21 JRE Dockerfile. Connects to PostgreSQL over Railway Private Network (`DATABASE_URL` / `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`). Runs Flyway migrations automatically on startup with `spring.jpa.hibernate.ddl-auto=validate`. Exposes `/actuator/health` for Railway health checks.
3. **`fraud-ring-web` (Angular + Nginx)** — Containerized via multi-stage Node 24 build + lightweight Nginx Alpine runtime. Configured via runtime environment injection (`env.js` or Nginx proxy to backend URL) and strict production CORS allowlist on the backend.
