# Fraud / Ring: project overview

**Fraud / Ring** is a graph connectivity workstation. It loads records of accounts and the links between them, finds which accounts are connected through any chain of links, and measures how three classic algorithms (depth-first search, breadth-first search and disjoint-set union) behave while doing it.

It was built for *Data Structures and Algorithms II, Case Study No. 112: Fraud-Ring Connectivity Investigation*. This page explains what the product does, how it is put together and where each case-study deliverable lives.

> **Connected is not guilty.** Two accounts in the same component share a path of recorded relationships. That is a structural fact, not evidence of intent. Every screen and report in the product repeats this boundary.

---

## 1. The problem in one picture

```
accounts:  A1 A2 A3 A4 A5 A6 A7 A8 A9 A10
links:     A1–A2  A2–A3  A4–A5  A5–A6  A6–A7  A8–A9  A3–A4 (joining link)

components before the joining link:   {A1 A2 A3}  {A4 A5 A6 A7}  {A8 A9}  {A10}
components after  the joining link:   {A1 … A7}   {A8 A9}  {A10}
```

The questions the case study asks are as follows:

1. How many groups are there?
2. How big are they?
3. How fast can they be computed?
4. What does it cost to keep the answer current as new links arrive?

---

## 2. What the workstation does

| Area | Screen | What it does |
|---|---|---|
| **Data** | Datasets | Registry of every dataset with provenance, checksums and statistics. Generates seeded synthetic graphs in eight topologies. |
| | Imports | Uploads CSV, TSV, JSON or JSONL edge lists, maps columns, validates every row (rejected rows are kept with a reason) and commits. |
| | Data quality | Uniqueness, completeness and validity scores; isolated-vertex ratio; degree statistics. |
| **Analysis** | Graph explorer | Interactive Cytoscape view of one component, a sample or a vertex neighbourhood. Server-side caps keep views readable (1 500 nodes / 3 000 edges), and the explorer says when it is truncated. |
| | Component analysis | Verified partition, size distribution, member lists and a one-click re-validation of all invariants. |
| | Algorithm lab | Runs DFS, BFS, DSU or the baseline, with a step-by-step trace for graphs of 100 vertices or fewer, or compares all of them on one dataset. |
| | Incremental | Feeds links one at a time to a DSU and compares each update with a full DFS/BFS rebuild. |
| **Evidence** | Benchmark center | Queues controlled experiments: warm-ups plus repeated measured runs, with the partition validated on every run. |
| | Benchmark history | Compares runs and exports raw measurements as CSV. |
| | Analytics | Scaling and distribution charts built from persisted measurements only. |
| | Reports | Markdown, HTML, CSV and JSON analytical reports generated from the database. |
| **System** | System status | API, database and environment health. |

A public landing page (`/`) explains the method, the three algorithms (with an interactive step-through on a six-vertex example), the explorer, the benchmark discipline, data provenance and the stated limits.

---

## 3. Architecture

```
┌────────────────────────────┐      HTTP/JSON       ┌──────────────────────────────────┐
│ Angular 21 workstation     │  ─────────────────▶  │ Spring Boot 3.4 API (Java 21)    │
│ signals · Cytoscape ·      │   /api/v1/*          │  dataset · ingestion · graph     │
│ ECharts · GSAP (landing)   │  ◀─────────────────  │  algorithm · incremental ·       │
└────────────────────────────┘  ApiResponse{data,   │  benchmark · analytics · report  │
                                 meta}/ProblemDetail └──────────────┬───────────────────┘
                                                                    │ uses
                                       ┌────────────────────────────▼─────────────────┐
                                       │ graph-core (pure Java, no framework)         │
                                       │ AdjacencyListGraph · IterativeDfs ·          │
                                       │ IterativeBfs · DisjointSetUnion ·            │
                                       │ RepeatedReachabilityBaseline ·               │
                                       │ ComponentPartitionValidator · generator      │
                                       └──────────────────────────────────────────────┘
                                                                    │ JPA / Flyway
                                                     ┌──────────────▼──────────────┐
                                                     │ PostgreSQL 16               │
                                                     │ datasets · nodes · edges ·  │
                                                     │ experiments · raw runs      │
                                                     └─────────────────────────────┘
```

- **`backend/graph-core`** holds the algorithms and nothing else: no Spring, no database, no HTTP. That keeps them testable in isolation and reusable from JMH.
- **`backend/api-server`** is a modular monolith. It loads graphs from PostgreSQL, times *only* the algorithm (database load and graph build are reported separately), validates every partition, and persists raw runs.
- **`backend/benchmarks-jmh`** contains JMH microbenchmarks for publication-grade JVM timing.
- **`frontend`** is the Angular 21 workstation and landing page.
- **`datasets/samples`** holds small committed fixtures (empty, isolated, chain, star, clusters, mixed, incremental demo, malformed rows) with a manifest of expected results.
- **`benchmarks/case-study`** is the reproducible case-study benchmark package.

Further detail: [ARCHITECTURE.md](ARCHITECTURE.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [API_CONTRACT.md](API_CONTRACT.md), [INGESTION_FORMATS.md](INGESTION_FORMATS.md), [DECISIONS.md](DECISIONS.md).

---

## 4. Case-study deliverables

| Deliverable required by Case Study 112 | Where it is |
|---|---|
| Algorithm design document: problem, assumptions, pseudocode, invariants, correctness, complexity | [case-study/algorithm-design.md](case-study/algorithm-design.md) |
| Source code and run instructions | `backend/graph-core` (algorithms), `backend/api-server`, `frontend`; [development/local-development.md](development/local-development.md) |
| Benchmark package: raw measurements, table, graphs, interpretation | [../benchmarks/case-study/](../benchmarks/case-study/README.md) |
| Analytical report (6 pages) | [case-study/analytical-report.md](case-study/analytical-report.md) · [PDF](case-study/analytical-report.pdf) |
| Four-slide presentation with links to the deliverables | [PPTX](case-study/Fraud-Ring-Case-Study-112.pptx) · [PDF](case-study/Fraud-Ring-Case-Study-112.pdf) |
| Test sets: normal, boundary, adversarial and invalid, with expected outputs | `datasets/samples/fixtures-manifest.json`; graph-core tests; [quality/end-to-end-test-report.md](quality/end-to-end-test-report.md) |

---

The full project report ([Word](report/Fraud-Ring-Project-Report.docx) · [PDF](report/Fraud-Ring-Project-Report.pdf)) and the 17-slide presentation ([PPTX](report/Fraud-Ring-Project-Presentation.pptx) · [PDF](report/Fraud-Ring-Project-Presentation.pdf)) cover the whole project.

## 5. Running it

The full verified commands are in [development/local-development.md](development/local-development.md). In short:

```bash
# 1. PostgreSQL 16 with a database named fraud_ring
# 2. API on :8080
cd backend && ./mvnw -B package -DskipTests
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/fraud_ring \
SPRING_DATASOURCE_USERNAME=postgres SPRING_DATASOURCE_PASSWORD=<your-password> \
java -jar api-server/target/api-server-0.1.0-SNAPSHOT.jar
# 3. Workstation on :4200 (proxies /api to :8080)
cd frontend && npm ci && npm start
# 4. Case-study benchmark package (API must be running)
python benchmarks/case-study/run_case_study.py && python benchmarks/case-study/make_charts.py
```

---

## 6. Quality evidence

| Check | Where |
|---|---|
| Algorithm unit and property tests (graph-core) | `backend/graph-core/src/test` |
| API validation tests (WebMvc) | `backend/api-server/src/test` |
| Frontend unit tests (Vitest) | `frontend/src/**/*.spec.ts` |
| 26 Playwright end-to-end journeys against the real API and database | `frontend/e2e`, [quality/end-to-end-test-report.md](quality/end-to-end-test-report.md) |
| Bug register (fixed and open) | [quality/bug-register.md](quality/bug-register.md) |
| API integration audit (44 endpoints) | [quality/api-integration-audit.md](quality/api-integration-audit.md) |
| Performance report | [quality/performance-report.md](quality/performance-report.md) |
