<div align="center">

<img src="frontend/public/assets/brand-mark.svg" width="56" alt="">

# FRAUD / RING

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/Angular-30363d?style=flat-square" alt="Angular">
  <img src="https://img.shields.io/badge/Spring%20Boot-30363d?style=flat-square" alt="Spring Boot">
  <img src="https://img.shields.io/badge/Graphs-30363d?style=flat-square" alt="Graphs">
</p>

<p align="center"><a href="https://frontend-production-0a55d4dd.up.railway.app/"><b>Open the live site</b></a> · <a href="docs/report/Fraud-Ring-Project-Report.pdf">Report</a> · <a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


**A graph connectivity workstation for investigating linked accounts.**
<br>Depth-first search, breadth-first search and disjoint-set union, implemented, verified and measured.

<sub>Data Structures and Algorithms II · Case Study No. 112 · Fraud-Ring Connectivity Investigation</sub>

<br>

![Landing page](docs/media/landing-hero.png)

[Full project report](docs/report/Fraud-Ring-Project-Report.pdf) · [Project presentation](docs/report/Fraud-Ring-Project-Presentation.pptx) · [Project overview](docs/project-overview.md) · [Algorithm design](docs/case-study/algorithm-design.md) · [Analytical report](docs/case-study/analytical-report.md) · [Benchmark package](benchmarks/case-study/README.md) · [Slides](docs/case-study/Fraud-Ring-Case-Study-112.pptx) · [Walkthrough video](docs/media/walkthrough.webm)

</div>

---

## What it does

Investigators hold records of accounts and the links between them: shared devices, shared addresses, transfers. Fraud / Ring answers three questions about those records:

1. **Which accounts are connected through any chain of links?** It computes the exact component partition with DFS, BFS or DSU, and checks the partition against four invariants every time.
2. **What does the structure look like?** It reports the component count, the largest component, isolated accounts and the size distribution, and lets you explore any component interactively.
3. **What does it cost, and how does it change as new links arrive?** It runs controlled benchmarks with repeated measured runs and maintains the components incrementally, link by link.

> **Connected is not guilty.** A component is a structural fact about the records, never a verdict about the people in it. Every screen and report states this boundary.

<div align="center">

![Scrolling through the landing page](docs/media/landing-scroll.gif)

<sub>The landing page: section-by-section scroll transitions, word reveals and a live structural graph.</sub>

</div>

## See the algorithms work

The landing page steps through all three algorithms on a six-vertex example. It shows the DFS stack, the BFS queue and the DSU `parent[]` array after every step.

<div align="center">

![DFS, BFS and DSU step by step](docs/media/algorithm-steps.gif)

</div>

## The workstation

| | |
|:-:|:-:|
| ![Overview](docs/media/app-overview.png) | ![Graph explorer](docs/media/app-explorer.png) |
| **Overview**: active dataset, size distribution, recent experiments | **Graph explorer**: a bounded, interactive view of a 9 500-account component |
| ![Algorithm lab](docs/media/app-algorithm-lab.png) | ![Component analysis](docs/media/app-components.png) |
| **Algorithm lab**: DFS, BFS and DSU on 100 000 accounts, with all partitions equal | **Component analysis**: verified partition, members and re-validation |
| ![Incremental](docs/media/app-incremental.png) | ![Benchmark history](docs/media/app-benchmark-history.png) |
| **Incremental**: links arrive one at a time; DSU compared with a full rebuild | **Benchmark history**: every controlled experiment, comparable and exportable |
| ![Analytics](docs/media/app-analytics.png) | ![Data quality](docs/media/app-quality.png) |
| **Analytics**: scaling and memory from persisted measurements | **Data quality**: completeness, validity and uniqueness of the records |

<details>
<summary><b>More screens</b>: datasets, reports, light theme, mobile</summary>

| | |
|:-:|:-:|
| ![Datasets](docs/media/app-datasets.png) | ![Reports](docs/media/app-reports.png) |
| **Datasets**: provenance, checksums, seeded synthetic generation | **Reports**: Markdown, HTML, CSV and JSON reports from the database |
| ![Light theme](docs/media/app-overview-light.png) | <img src="docs/media/mobile-landing.png" width="200"> <img src="docs/media/mobile-overview.png" width="200"> |
| **Light theme** | **Mobile**, 390 px |

</details>

**Video.** A 45-second [walkthrough](docs/media/walkthrough.webm) (WebM) goes from the landing page to the explorer, the algorithm lab, an incremental replay, the benchmark history and the analytics.

---

## Results at a glance

Measured on an Intel Core i5-12450HX with OpenJDK 21. Figures are medians of 10 runs after 3 warm-ups, with every partition validated. All numbers come from the [benchmark package](benchmarks/case-study/README.md).

<div align="center">

![Scaling chart](benchmarks/case-study/charts/01-scaling.svg)

</div>

| Finding | Evidence |
|---|---|
| All three methods do linear work and agree exactly | 1k → 200k accounts: operation counts grow exactly 200×, and time grows 300–520×. **832 of 832 runs** validated. |
| DSU is the best default, but not everywhere | 1.1–2.8× faster than BFS on clustered data; **3.1× slower** on a dense graph, where 99.6 % of links are redundant |
| Incremental updates are where DSU dominates | **0.8 µs** per arriving link against **426 µs** per full rebuild at 5 000 accounts (≈ 550×) |
| The naive baseline is quadratic | 567 ms against 0.044 ms for DSU on one 5 000-account component (≈ 13 000×) |
| The algorithm is not the end-to-end bottleneck | At 200k accounts: DB load 377 ms, graph build 183 ms, algorithm 3–5 ms |

---

## Architecture

```
frontend/                 Angular 21 workstation + landing page (signals, Cytoscape, ECharts, GSAP)
backend/
  graph-core/             Pure Java: AdjacencyListGraph, IterativeDfs, IterativeBfs,
                          DisjointSetUnion, RepeatedReachabilityBaseline, validator, generator
  api-server/             Spring Boot 3.4 REST API (/api/v1), PostgreSQL 16 via JPA + Flyway
  benchmarks-jmh/         JMH microbenchmarks
datasets/samples/         Committed fixtures with expected results (empty, isolated, chain, star, …)
benchmarks/case-study/    Reproducible benchmark package (scripts, raw CSV, charts)
docs/                     Design, case study, quality and development documentation
```

The algorithms live in `graph-core`, which has no framework, database or HTTP dependency. The API times *only* the algorithm and reports database load and graph construction separately. Read more in the [project overview](docs/project-overview.md) and [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it locally

You need JDK 21, Node 24 with npm 11, and PostgreSQL 16 with a database named `fraud_ring`. The verified, step-by-step commands for PowerShell and bash, every environment variable, and the quality gates are in **[docs/development/local-development.md](docs/development/local-development.md)**.

```bash
# API on :8080
cd backend && ./mvnw -B package -DskipTests
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/fraud_ring \
SPRING_DATASOURCE_USERNAME=postgres SPRING_DATASOURCE_PASSWORD=<your-password> \
java -jar api-server/target/api-server-0.1.0-SNAPSHOT.jar

# Workstation on :4200 (proxies /api to :8080)
cd frontend && npm ci && npm start

# Case-study benchmark package (API must be running)
python benchmarks/case-study/run_case_study.py
python benchmarks/case-study/make_charts.py
```

## Hosted demo safety

The API has no user accounts, so a public deployment protects the operations that change or fill the database. When `FRAUDRING_PROTECT_WRITES=true`, or automatically on Railway, deleting or renaming a dataset, generating one, and uploading or committing an import need an `X-Admin-Token` header that matches `FRAUDRING_ADMIN_TOKEN`. Without a configured token, those requests are refused with `403`. Browsing, graph exploration, algorithm runs, benchmarks and reports stay open. Locally nothing changes.

## Quality

| Gate | Command | Status |
|---|---|---|
| Type check | `npm run typecheck` | passes |
| Lint | `npm run lint` | 0 problems |
| Frontend unit tests | `npm test` | 55 / 55 |
| Production build | `npm run build` | passes |
| End-to-end (Playwright, real API and database) | `npm run e2e` | 26 / 26 journeys |
| Algorithm tests (graph-core) | `./mvnw -pl graph-core test` | 22 / 22 |

Details: [end-to-end test report](docs/quality/end-to-end-test-report.md) · [bug register](docs/quality/bug-register.md) · [API integration audit](docs/quality/api-integration-audit.md) · [performance report](docs/quality/performance-report.md)

## Project report and presentation

| Document | Files |
|---|---|
| Full DSA project report (36 pages: abstract, theory, design, algorithms, results, viva questions) | [Word](docs/report/Fraud-Ring-Project-Report.docx) · [PDF](docs/report/Fraud-Ring-Project-Report.pdf) |
| Full presentation (17 slides with speaker notes) | [PowerPoint](docs/report/Fraud-Ring-Project-Presentation.pptx) · [PDF](docs/report/Fraud-Ring-Project-Presentation.pdf) |
| Diagrams | [Mermaid source and PNG](docs/report/diagrams) |

## Case-study deliverables

| Required | Where |
|---|---|
| Algorithm design document | [Markdown](docs/case-study/algorithm-design.md) · [PDF](docs/case-study/algorithm-design.pdf) |
| Source code and run instructions | this repository · [local development](docs/development/local-development.md) |
| Benchmark package (raw data, table, graphs, interpretation) | [benchmarks/case-study/](benchmarks/case-study/README.md) |
| Analytical report (6 pages) | [Markdown](docs/case-study/analytical-report.md) · [PDF](docs/case-study/analytical-report.pdf) |
| Four-slide presentation (with speaker notes) | [PowerPoint](docs/case-study/Fraud-Ring-Case-Study-112.pptx) · [PDF](docs/case-study/Fraud-Ring-Case-Study-112.pdf) |

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
