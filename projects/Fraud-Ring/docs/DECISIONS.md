# Architecture Decision Records (ADRs)

All consequential engineering choices are recorded here with context, rationale, and trade-offs.

---

## ADR-001: Multi-Module Maven Modular Monolith (`graph-core` + `api-server` + `benchmarks-jmh`)

- **Status:** Accepted
- **Context:** The project requires a modular monolith (no microservices), strict independence of graph algorithms from database and UI layers, and authentic JMH microbenchmarking.
- **Decision:** Use a single Maven parent POM containing three modules:
  1. `graph-core`: pure Java 21 library with zero Spring, JPA, or web dependencies.
  2. `api-server`: Spring Boot 3.4.x deployable monolith depending on `graph-core`.
  3. `benchmarks-jmh`: standalone JMH runner depending exclusively on `graph-core`.
- **Consequences:**
  - Compile-time guarantee that DFS, BFS, DSU, and the baseline algorithm cannot accidentally invoke repositories, HTTP calls, or Spring proxies.
  - JMH runs directly against the exact production algorithm bytecode without Spring Boot startup overhead.
  - Deployment remains a single backend JAR/container (`api-server`).

---

## ADR-002: Dense Integer Vertex Indexing Inside `AdjacencyListGraph`

- **Status:** Accepted
- **Context:** Real datasets (Elliptic transaction IDs, PaySim `C1231006815` / `M1979787155` account strings, Mendeley node IDs) use heterogeneous string or 64-bit identifiers. Running DFS/BFS/DSU over `HashMap<String, List<String>>` creates massive boxing, hashing, and cache-miss overhead that distorts algorithmic complexity comparisons.
- **Decision:** Maintain a deterministic bijection (`String externalId <-> int internalIndex` in `0..V-1`) built during graph loading (`graphBuildTimeNs`). Store the adjacency list using primitive `int[][]` (or CSR/int-array adjacency lists) for undirected/directed traversal, and represent DSU `parent[]` and `size[]` as primitive `int[]` arrays.
- **Consequences:**
  - True $O(V + E)$ traversal and $O(\alpha(V))$ DSU performance free from `HashMap` hash collisions or GC pressure.
  - Clear separation between `graphBuildTimeNs` (ID mapping + adjacency construction) and `algorithmExecTimeNs` (pure algorithm execution).
  - Reproducible deterministic vertex ordering (sorted by `node_index` / canonical external ID).

---

## ADR-003: Undirected Projection Policy for Directed Source Datasets

- **Status:** Accepted
- **Context:** Datasets like Elliptic Bitcoin and PaySim represent **directed** payment flows ($u \to v$), whereas the DSA II assignment evaluates **undirected connected components** across DFS, BFS, and DSU.
- **Decision:**
  - Always persist the source dataset's true `directionality` (`DIRECTED` or `UNDIRECTED`) and original `source_node` $\to$ `target_node` orientation in `graph_edges`.
  - Never mislabel directed transactions as symmetric bank accounts.
  - When running undirected connected-component algorithms (DFS, BFS, DSU) on a `DIRECTED` dataset, construct an **explicit undirected projection** (weakly connected components) by symmetrizing each directed edge $(u, v)$ into $\{u, v\}$ in both adjacency lists, deduplicating parallel/reverse edges deterministically, and recording `projection_mode = UNDIRECTED_PROJECTION` on the experiment record.
- **Consequences:**
  - Preserves source semantics and academic honesty while enabling rigorous comparison across all three algorithms on real-world graphs.

---

## ADR-004: Memory Measurement Methodology

- **Status:** Accepted
- **Context:** Naive `Runtime.totalMemory() - freeMemory()` measurements before and after a short method call are noisy and scientifically invalid on a generational garbage-collected JVM.
- **Decision:** Use a two-tier scientifically honest memory measurement strategy:
  1. **JMH Microbenchmarks:** Enable `-prof gc` to collect `gc.alloc.rate.norm` (exact normalized bytes allocated per algorithm invocation).
  2. **In-App Benchmark Harness:** Query `com.sun.management.ThreadMXBean#getThreadAllocatedBytes(long)` (supported on OpenJDK 21) on the isolated benchmark worker thread before and after execution, **plus** report deterministic theoretical data-structure footprint (`estimatedStructureBytes` for adjacency arrays / DSU arrays). Always store the exact `memory_measurement_method` alongside the metric.
- **Consequences:**
  - Avoids misleading heap-delta artifacts and withstands viva scrutiny.

---

## ADR-005: Direct Apache ECharts & Cytoscape.js Integration in Angular

- **Status:** Accepted
- **Context:** Third-party Angular wrapper libraries often lag behind the latest Angular major releases (v20–v22 signals/zoneless architecture).
- **Decision:** Integrate `cytoscape` and `echarts` directly through lightweight, standalone, signal-aware Angular wrapper components (`AppEchartComponent`, `CytoscapeCanvasComponent`) with `ResizeObserver` and clean `OnDestroy` disposal.
- **Consequences:**
  - Zero wrapper version-lock risk.
  - Full control over custom dark investigative themes, tooltip formatting, and memory cleanup.

---

## ADR-006: Bundled Maven Wrapper & Local Angular CLI

- **Status:** Accepted
- **Context:** Local toolchain audit confirmed Java 21.0.12.1 and Node.js 24.19.0 / npm 11.17.0 are installed, while global `mvn` and `ng` are absent.
- **Decision:** Bundle Maven Wrapper (`mvnw` / `mvnw.cmd`) in `backend/` and install `@angular/cli` as a local `devDependency` in `frontend/package.json`.
- **Consequences:**
  - Builds are reproducible across developer machines, CI, and Railway Docker builds without requiring global tool installation.

---

## ADR-007: Restart-Safe Bounded Async Execution for Benchmarks

- **Status:** Accepted
- **Context:** Long-running benchmarks (e.g., 100,000 vertices × multiple repetitions × 3 algorithms) must not block HTTP threads or exhaust server CPU/RAM when triggered concurrently, and Railway container restarts must not leave zombie `RUNNING` records.
- **Decision:**
  - Return `HTTP 202 Accepted` with `experimentId` and status polling endpoint.
  - Execute benchmark jobs on a dedicated bounded single-worker `ThreadPoolExecutor` (concurrency = 1 for accurate uncontended timing; queue limit configurable, returning `429 Too Many Requests` when saturated).
  - Reconcile any persisted `RUNNING`/`QUEUED` experiments to `INTERRUPTED` on application startup.
- **Consequences:**
  - Eliminates CPU contention between concurrent benchmarks, keeping timing measurements clean and repeatable.

---

## ADR-008: Public Dataset Integration Tiering, Inspection Gate & Zero-Redistribution Policy

- **Status:** Accepted
- **Context:** Phase 2 audited Elliptic Bitcoin (CC BY-NC-ND 4.0), PaySim (CC BY-SA 4.0), IBM AML (CDLA-Sharing-1.0), Mendeley `44mf2jwkxc` (CC-BY-4.0 via DataCite), and Stanford SNAP Bitcoin OTC & Alpha (academic research use with ICDM 2016 citation). Automated Mendeley API downloads returned HTTP 403, and Kaggle datasets require personal user credentials (`~/.kaggle/kaggle.json`).
- **Decision:**
  1. Never commit raw external dataset files to Git (`datasets/staging/` is gitignored), strictly upholding Elliptic's CC BY-NC-ND 4.0 No-Derivatives rule and keeping the repository lean.
  2. Integrate **Stanford SNAP `soc-sign-bitcoinotc` & `soc-sign-bitcoinalpha`** alongside deterministic synthetic fixtures (`datasets/samples/`) as **Tier 1** immediately runnable datasets because their actual files were downloaded, SHA-256 checksummed, and empirically inspected with zero data defects.
  3. Ship complete, reproducible import profiles for **Elliptic**, **PaySim**, and **IBM AML** (`datasets/registry/import-profiles/*.profile.json`) so users can legally download them via their own Kaggle credentials and ingest them immediately via the UI/API.
  4. Place **Mendeley `44mf2jwkxc`** on strict **HOLD (`PENDING_MANUAL_FILE_INSPECTION`)** until its raw files are manually downloaded and inspected (per Brief §5.1.C).
- **Consequences:**
  - Zero fabricated counts, 100% licensing compliance, and verified real-world financial graphs ready immediately for Phases 3–6.

---

## ADR-009: Database-Enforced Experiment Immutability Triggers & Primitive Edge Storage in `graph-core`

- **Status:** Accepted
- **Context:** Phase 3 requires strict guarantees that (1) active experiments cannot be corrupted by concurrent dataset/node/edge mutations, (2) original directed & signed edge semantics (e.g., Bitcoin OTC/Alpha trust ratings) are preserved, and (3) DFS, BFS, and DSU achieve genuine $O(V+E)$ / $O((V+E)\alpha(V))$ performance free from boxing or recursion limits.
- **Decision:**
  1. Enforce dataset immutability during `QUEUED`/`RUNNING` experiments directly inside PostgreSQL via Flyway migration `V2__experiment_mutation_guard.sql` (automatically maintaining `datasets.active_experiment_count` and rejecting `UPDATE`/`DELETE`/`INSERT` on locked datasets, nodes, or edges).
  2. Use pre-marked iterative DFS (`int[] stack`), primitive ring/array BFS (`int[] queue`), and iterative two-pass path compression + union by size in DSU (`int[] parent`, `int[] size`) operating over primitive `int[][]` adjacency lists and parallel `int[] edgeSources` / `int[] edgeTargets` arrays inside `AdjacencyListGraph`.
- **Consequences:**
  - Zero `StackOverflowError` even on 100,000+ vertex chain topologies.
  - Zero object boxing inside algorithm inner loops, yielding clean empirical scaling curves in JMH and application benchmarks.
  - Even direct SQL or bug-induced mutations cannot alter a dataset while an experiment is active.


