# Database Schema — PostgreSQL 16+ & Flyway Design

**Migration Engine:** Flyway (`backend/api-server/src/main/resources/db/migration/`)  
**Hibernate DDL Strategy:** `validate` in production and staging (never `auto`/`update`).  
**Primary Keys:** `UUID` (`gen_random_uuid()`) for top-level domain entities; `BIGSERIAL` for high-volume graph node/edge/error rows to minimize index bloat and B-tree page splits.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    datasets ||--o{ dataset_imports : "tracks ingestion"
    datasets ||--o| dataset_quality_reports : "has quality audit"
    dataset_imports ||--o{ import_errors : "logs rejected rows"
    datasets ||--o{ graph_nodes : "contains vertices"
    datasets ||--o{ graph_edges : "contains edges"
    graph_nodes ||--o{ graph_edges : "source"
    graph_nodes ||--o{ graph_edges : "target"
    datasets ||--o{ experiments : "evaluated by"
    experiments ||--o{ benchmark_runs : "records raw runs"
    experiments ||--o{ component_results : "persists components"
    experiments ||--o{ report_exports : "exports reports"
    datasets ||--o{ report_exports : "scoped to dataset"
```

---

## 2. Core Table Specifications

### 2.1 `datasets` (Dataset Registry)
Stores complete provenance, licensing, graph semantics, generation seed/config, structural metrics, and optimistic locking/immutability state.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Dataset identifier |
| `name` | `VARCHAR(160)` | `NOT NULL` | Human-readable dataset name |
| `slug` | `VARCHAR(180)` | `NOT NULL UNIQUE` | URL/export-safe unique slug |
| `origin_category` | `VARCHAR(32)` | `NOT NULL CHECK (IN ('PUBLIC_RESEARCH','SYNTHETIC','USER_IMPORTED'))` | Visual & epistemic badge |
| `graph_profile` | `VARCHAR(40)` | `NOT NULL CHECK (IN ('ACCOUNT_RELATIONSHIP','TRANSACTION_FLOW','TRUST_NETWORK','DEVICE_SHARING','PAYMENT_INSTRUMENT','SYNTHETIC_UNDIRECTED'))` | Semantic profile |
| `directionality` | `VARCHAR(16)` | `NOT NULL CHECK (IN ('DIRECTED','UNDIRECTED'))` | Source graph directionality |
| `status` | `VARCHAR(24)` | `NOT NULL CHECK (IN ('DRAFT','STAGING','VALIDATING','READY','FAILED','ARCHIVED'))` | Lifecycle status |
| `original_source` | `VARCHAR(200)` | `NOT NULL` | E.g., "Elliptic Data Set", "Deterministic Synthetic Generator" |
| `source_url` | `TEXT` | `NULL` | Authoritative source URL |
| `publisher` | `VARCHAR(200)` | `NOT NULL` | Original publisher name |
| `licence` | `VARCHAR(160)` | `NOT NULL` | Verified licence identifier/text |
| `attribution` | `TEXT` | `NOT NULL` | Mandatory academic attribution |
| `dataset_version` | `VARCHAR(64)` | `NOT NULL DEFAULT '1.0.0'` | Upstream or local version tag |
| `schema_version` | `INT` | `NOT NULL DEFAULT 1` | Internal mutation/version counter |
| `download_date` | `DATE` | `NULL` | Date acquired from upstream source |
| `import_date` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp imported/generated |
| `original_filename` | `VARCHAR(255)` | `NULL` | Original uploaded filename |
| `file_format` | `VARCHAR(24)` | `NULL CHECK (IN ('CSV','TSV','JSON','JSONL','PARQUET','GENERATED'))` | Source file format |
| `file_checksum_sha256` | `VARCHAR(64)` | `NULL CHECK (length = 64)` | SHA-256 checksum of source file (avoids PostgreSQL `bpchar` padding mismatch with Hibernate 6) |
| `original_record_count` | `BIGINT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Raw source rows observed |
| `imported_record_count` | `BIGINT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Valid rows persisted |
| `node_count` | `INT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | $|V|$ |
| `edge_count` | `INT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | $|E|$ persisted |
| `isolated_node_count` | `INT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Vertices with degree 0 |
| `duplicate_count` | `BIGINT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Duplicate edge records detected |
| `invalid_record_count` | `BIGINT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Rejected records |
| `missing_value_count` | `BIGINT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Missing identifier/field count |
| `transformation_description` | `TEXT` | `NOT NULL` | Exact conversion pipeline description |
| `generator_seed` | `BIGINT` | `NULL` | Set for synthetic datasets |
| `generator_version` | `VARCHAR(32)` | `NULL` | E.g., `synth-gen-1.0.0` |
| `generator_config` | `JSONB` | `NULL` | Topology, cluster count, ratios, edge type dist |
| `active_experiment_count` | `INT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Mutation guard (>0 blocks edit/delete) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last update timestamp |

**Indexes:** `idx_datasets_origin_status (origin_category, status)`, `idx_datasets_created_at (created_at DESC)`.

---

### 2.2 `dataset_imports`
Tracks multi-step staged imports (inspect $\to$ column map $\to$ validate $\to$ preview $\to$ commit) without placing huge raw files inside PostgreSQL rows (staged files live on ephemeral local disk / temp directory and are deleted after commit or expiry).

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Import session ID |
| `dataset_id` | `UUID` | `FK -> datasets(id) ON DELETE CASCADE` | Target dataset |
| `stage` | `VARCHAR(24)` | `NOT NULL CHECK (IN ('UPLOADED','INSPECTED','MAPPED','VALIDATED','IMPORTING','COMPLETED','FAILED','CANCELLED'))` | Pipeline stage |
| `staged_file_path` | `TEXT` | `NULL` | Temporary server-side staging path (never returned to UI) |
| `file_size_bytes` | `BIGINT` | `NOT NULL CHECK (>= 0)` | Raw upload size |
| `detected_columns` | `JSONB` | `NULL` | Ordered column headers & inferred types |
| `column_mapping` | `JSONB` | `NULL` | User/profile mapping (`sourceCol`, `targetCol`, `edgeTypeCol`, `weightCol`, `timestampCol`, `nodeLabelCol`) |
| `preview_sample` | `JSONB` | `NULL` | First N parsed rows + mini-graph preview |
| `accepted_rows` | `BIGINT` | `NOT NULL DEFAULT 0` | Count of valid rows |
| `rejected_rows` | `BIGINT` | `NOT NULL DEFAULT 0` | Count of invalid rows |
| `duplicate_rows` | `BIGINT` | `NOT NULL DEFAULT 0` | Duplicate edge records |
| `warnings` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | Transformation warnings |
| `started_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Start timestamp |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | Completion timestamp |

---

### 2.3 `dataset_quality_reports`
Transparent, deterministic quality scoring breakdown (no black-box score).

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Report ID |
| `dataset_id` | `UUID` | `NOT NULL UNIQUE FK -> datasets(id) ON DELETE CASCADE` | 1:1 with dataset |
| `quality_score` | `NUMERIC(5,2)` | `NOT NULL CHECK (BETWEEN 0 AND 100)` | Weighted composite score |
| `completeness_score` | `NUMERIC(5,2)` | `NOT NULL CHECK (BETWEEN 0 AND 100)` | $100 \times (1 - \text{missing}/\text{total})$ |
| `validity_score` | `NUMERIC(5,2)` | `NOT NULL CHECK (BETWEEN 0 AND 100)` | $100 \times (\text{accepted}/\text{total})$ |
| `uniqueness_score` | `NUMERIC(5,2)` | `NOT NULL CHECK (BETWEEN 0 AND 100)` | $100 \times (1 - \text{duplicates}/\text{total})$ |
| `formula_description` | `TEXT` | `NOT NULL` | Explicit transparent formula |
| `metrics_breakdown` | `JSONB` | `NOT NULL` | Counts of self-loops, missing IDs, orphan edges, malformed rows |
| `generated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Audit timestamp |

---

### 2.4 `import_errors`
Stores bounded diagnostic error records for rejected or flagged source rows (capped per import, e.g., first 5,000 detailed errors stored + exact aggregate counter in `dataset_imports`).

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | `PK` | Surrogate key |
| `import_id` | `UUID` | `NOT NULL FK -> dataset_imports(id) ON DELETE CASCADE` | Parent import |
| `row_number` | `BIGINT` | `NOT NULL CHECK (>= 1)` | 1-based line/record index |
| `error_code` | `VARCHAR(48)` | `NOT NULL` | E.g., `MISSING_SOURCE_ID`, `SELF_LOOP`, `DUPLICATE_EDGE`, `MALFORMED_ROW`, `INVALID_NUMERIC` |
| `severity` | `VARCHAR(16)` | `NOT NULL CHECK (IN ('ERROR','WARNING'))` | Rejection vs warning |
| `message` | `TEXT` | `NOT NULL` | Clear human explanation |
| `raw_snippet` | `VARCHAR(512)` | `NULL` | Sanitized/truncated row excerpt |

**Index:** `idx_import_errors_import_code (import_id, error_code)`.

---

### 2.5 `graph_nodes` (Normalized Vertices $V$)
Compact, dataset-scoped vertex table supporting accounts, transactions, devices, or instruments.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | `PK` | Internal DB key |
| `dataset_id` | `UUID` | `NOT NULL FK -> datasets(id) ON DELETE CASCADE` | Dataset owner |
| `node_index` | `INT` | `NOT NULL CHECK (>= 0)` | Dense `0..V-1` integer index for `AdjacencyListGraph` |
| `external_id` | `VARCHAR(128)` | `NOT NULL` | Canonical source identifier (e.g., `tx_230425980`, `C1231006815`) |
| `node_type` | `VARCHAR(32)` | `NOT NULL DEFAULT 'ACCOUNT'` | `ACCOUNT`, `TRADER_IDENTITY`, `TRANSACTION`, `MERCHANT`, `DEVICE`, `INSTRUMENT`, `VERTEX` |
| `degree` | `INT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Precomputed undirected degree |
| `in_degree` | `INT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Directed in-degree |
| `out_degree` | `INT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Directed out-degree |
| `source_label` | `VARCHAR(64)` | `NULL` | Original upstream class if provided (e.g., Elliptic class `1`/`2`/`unknown`) — **never synthesized** |
| `attributes` | `JSONB` | `NOT NULL DEFAULT '{}'::jsonb` | Optional source metadata (time step, summary stats) |

**Constraints & Indexes:**
- `UNIQUE (dataset_id, node_index)`
- `UNIQUE (dataset_id, external_id)`
- `idx_graph_nodes_dataset_degree (dataset_id, degree DESC)` (for fast top-hub & isolated-node queries)
- `idx_graph_nodes_external_prefix (dataset_id, external_id text_pattern_ops)` (fast search in Graph Explorer)

---

### 2.6 `graph_edges` (Normalized Relationships $E$)

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | `PK` | Internal DB key |
| `dataset_id` | `UUID` | `NOT NULL FK -> datasets(id) ON DELETE CASCADE` | Dataset owner |
| `source_node_id` | `BIGINT` | `NOT NULL FK -> graph_nodes(id) ON DELETE CASCADE` | Source vertex |
| `target_node_id` | `BIGINT` | `NOT NULL FK -> graph_nodes(id) ON DELETE CASCADE` | Target vertex |
| `source_node_index` | `INT` | `NOT NULL CHECK (>= 0)` | Denormalized dense index for fast sequential JDBC scan |
| `target_node_index` | `INT` | `NOT NULL CHECK (>= 0)` | Denormalized dense index for fast sequential JDBC scan |
| `relationship_type` | `VARCHAR(48)` | `NOT NULL DEFAULT 'TRANSFER'` | E.g., `TX_FLOW`, `TRUST_RATING`, `DISTRUST_RATING`, `TRANSFER`, `CASH_OUT`, `SHARED_DEVICE`, `SYNTHETIC_LINK` |
| `edge_sign` | `SMALLINT` | `NULL CHECK (edge_sign IN (-1, 0, 1))` | Preserves signed edge polarity (`+1` trust, `-1` distrust, `0` neutral, `NULL` unsigned) |
| `weight` | `DOUBLE PRECISION` | `NULL` | Optional transaction amount, signed rating magnitude, or multiplicity |
| `event_timestamp` | `TIMESTAMPTZ` | `NULL` | Source timestamp if present |
| `event_step` | `INT` | `NULL` | Discrete time step (Elliptic / PaySim `step`) |
| `is_duplicate` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Marks preserved duplicate edges if configured |
| `attributes` | `JSONB` | `NOT NULL DEFAULT '{}'::jsonb` | Additional source edge metadata |

**Constraints & Indexes:**
- `CHECK (source_node_id <> target_node_id)` (self-loops rejected or flagged during ingestion and excluded from simple graph edges)
- `idx_graph_edges_dataset_scan (dataset_id, id)` (sequential streaming load into `AdjacencyListGraph`)
- `idx_graph_edges_source (dataset_id, source_node_id)`
- `idx_graph_edges_target (dataset_id, target_node_id)`
- `idx_graph_edges_rel_type (dataset_id, relationship_type)`

> **Performance Note:** Storing `source_node_index` and `target_node_index` directly on `graph_edges` allows `GraphLoaderService` to materialize a 100,000-node / 500,000-edge graph via a single streaming `SELECT source_node_index, target_node_index FROM graph_edges WHERE dataset_id = ?` with zero SQL joins.

---

### 2.7 `experiments`
Represents any persisted Algorithm Lab run, Algorithm Comparison, Incremental Connectivity experiment, or Multi-Repetition Benchmark Suite.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Experiment ID |
| `dataset_id` | `UUID` | `NOT NULL FK -> datasets(id) ON DELETE CASCADE` | Dataset tested |
| `dataset_schema_version` | `INT` | `NOT NULL` | Snapshot of dataset version for reproducibility |
| `experiment_type` | `VARCHAR(32)` | `NOT NULL CHECK (IN ('ALGORITHM_RUN','ALGORITHM_COMPARISON','INCREMENTAL_STUDY','BENCHMARK_SUITE'))` | Experiment mode |
| `status` | `VARCHAR(24)` | `NOT NULL CHECK (IN ('QUEUED','RUNNING','COMPLETED','FAILED','INTERRUPTED'))` | Execution lifecycle |
| `projection_mode` | `VARCHAR(32)` | `NOT NULL CHECK (IN ('NATIVE_UNDIRECTED','UNDIRECTED_PROJECTION'))` | Explicit documentation of undirected projection |
| `configuration` | `JSONB` | `NOT NULL` | Algorithms selected, warmup rounds, repetitions, seed, batch sizes |
| `environment_metadata` | `JSONB` | `NOT NULL` | CPU, RAM, OS, Java version, JVM args, Spring Boot version, PostgreSQL version, deployment target (`LOCAL` vs `RAILWAY`) |
| `db_load_time_ns` | `BIGINT` | `NULL` | Time spent reading from PostgreSQL |
| `graph_build_time_ns` | `BIGINT` | `NULL` | Time spent building `AdjacencyListGraph` |
| `correctness_verified` | `BOOLEAN` | `NULL` | Result of cross-algorithm & invariant validator |
| `correctness_report` | `JSONB` | `NULL` | Invariant checks & partition equivalence summary |
| `component_count` | `INT` | `NULL` | Verified connected component count |
| `largest_component_size` | `INT` | `NULL` | Max $|C_i|$ |
| `isolated_component_count` | `INT` | `NULL` | Components of size 1 |
| `summary_metrics` | `JSONB` | `NULL` | Per-algorithm median, IQR, min, max, p95 |
| `error_message` | `TEXT` | `NULL` | Failure / interruption details |
| `started_at` | `TIMESTAMPTZ` | `NULL` | Start timestamp |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | End timestamp |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Queued timestamp |

**Indexes:** `idx_experiments_dataset_created (dataset_id, created_at DESC)`, `idx_experiments_status (status)`.

---

### 2.8 `benchmark_runs`
Raw, unaggregated per-repetition measurements (one row per algorithm × repetition or incremental checkpoint).

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | `PK` | Surrogate key |
| `experiment_id` | `UUID` | `NOT NULL FK -> experiments(id) ON DELETE CASCADE` | Parent experiment |
| `algorithm` | `VARCHAR(32)` | `NOT NULL CHECK (IN ('DFS','BFS','DSU','BASELINE','INCREMENTAL_DSU','INCREMENTAL_DFS_REBUILD','INCREMENTAL_BFS_REBUILD'))` | Algorithm measured |
| `repetition_number` | `INT` | `NOT NULL CHECK (>= 1)` | 1-based measured run (post-warmup) |
| `is_warmup` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Separates warmup from measured data |
| `vertex_count` | `INT` | `NOT NULL CHECK (>= 0)` | $|V|$ |
| `edge_count` | `INT` | `NOT NULL CHECK (>= 0)` | $|E|$ |
| `component_count` | `INT` | `NOT NULL CHECK (>= 0)` | Result components |
| `execution_time_ns` | `BIGINT` | `NOT NULL CHECK (>= 0)` | Pure in-memory algorithm time (nanoseconds) |
| `allocated_bytes` | `BIGINT` | `NULL` | Thread-allocated bytes (or JMH `gc.alloc.rate.norm`) |
| `estimated_structure_bytes` | `BIGINT` | `NULL` | Deterministic data-structure memory footprint |
| `memory_measurement_method` | `VARCHAR(64)` | `NOT NULL` | E.g., `THREAD_MXBEAN_ALLOCATED_BYTES`, `JMH_GC_PROF` |
| `visited_vertices` | `BIGINT` | `NULL` | DFS/BFS counter |
| `examined_edges` | `BIGINT` | `NULL` | DFS/BFS counter |
| `queue_or_stack_ops` | `BIGINT` | `NULL` | Stack pushes (DFS) or queue enqueues (BFS) |
| `dsu_find_ops` | `BIGINT` | `NULL` | DSU `find` invocations |
| `dsu_union_ops` | `BIGINT` | `NULL` | DSU `union` invocations |
| `dsu_successful_unions` | `BIGINT` | `NULL` | Unions merging two distinct components |
| `dsu_redundant_unions` | `BIGINT` | `NULL` | Unions where both endpoints already share a root |
| `correctness_passed` | `BOOLEAN` | `NOT NULL` | Per-run invariant validation status |
| `recorded_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp |

**Index:** `idx_benchmark_runs_exp_algo (experiment_id, algorithm, repetition_number)`.

---

### 2.9 `component_results` & `component_members`
Persists canonical connected-component metadata for a verified experiment, enabling fast component-level browsing in Graph Explorer and Analytics without re-running algorithms.

#### `component_results`
| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | `PK` | Surrogate key |
| `experiment_id` | `UUID` | `NOT NULL FK -> experiments(id) ON DELETE CASCADE` | Experiment producing partition |
| `dataset_id` | `UUID` | `NOT NULL FK -> datasets(id) ON DELETE CASCADE` | Dataset reference |
| `component_rank` | `INT` | `NOT NULL CHECK (>= 1)` | Deterministic rank (1 = largest, ties broken by min `node_index`) |
| `size` | `INT` | `NOT NULL CHECK (>= 1)` | Number of vertices in component |
| `internal_edge_count` | `INT` | `NOT NULL DEFAULT 0` | Edges within component |
| `density` | `DOUBLE PRECISION` | `NOT NULL DEFAULT 0` | $2|E_c| / (|V_c|(|V_c|-1))$ for $|V_c|>1$, else $0$ |
| `representative_node_id` | `BIGINT` | `NOT NULL FK -> graph_nodes(id) ON DELETE CASCADE` | Canonical minimum-index vertex |
| `sample_member_ids` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | First 25 external IDs for instant preview |

#### `component_members` (normalized mapping for exact component lookup)
| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `component_id` | `BIGINT` | `NOT NULL FK -> component_results(id) ON DELETE CASCADE` | Component FK |
| `node_id` | `BIGINT` | `NOT NULL FK -> graph_nodes(id) ON DELETE CASCADE` | Vertex FK |
| `PRIMARY KEY` | `(component_id, node_id)` | Composite PK | Guarantees uniqueness |

**Indexes:** `idx_component_results_exp_size (experiment_id, size DESC)`, `idx_component_members_node (node_id, component_id)`.

---

### 2.10 `report_exports`
Persists generated analytical reports and export metadata.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Report ID |
| `title` | `VARCHAR(200)` | `NOT NULL` | Report title |
| `report_type` | `VARCHAR(32)` | `NOT NULL CHECK (IN ('DATASET_PROFILE','ALGORITHM_ANALYSIS','BENCHMARK_REPORT','INCREMENTAL_STUDY','COMPREHENSIVE'))` | Report scope |
| `dataset_id` | `UUID` | `NULL FK -> datasets(id) ON DELETE SET NULL` | Optional scoped dataset |
| `experiment_id` | `UUID` | `NULL FK -> experiments(id) ON DELETE SET NULL` | Optional scoped experiment |
| `format` | `VARCHAR(16)` | `NOT NULL CHECK (IN ('JSON','MARKDOWN','CSV','HTML'))` | Export format |
| `content_payload` | `TEXT` | `NOT NULL` | Rendered report body / structured JSON |
| `checksum_sha256` | `VARCHAR(64)` | `NOT NULL CHECK (length = 64)` | Reproducibility hash |

---

## 3. Flyway Migrations Applied

- **`V1__initial_schema.sql`** — Creates `pgcrypto`, all 11 normalized tables, PKs, FKs, UNIQUE constraints (`uq_graph_nodes_dataset_index`, `uq_graph_nodes_dataset_external`, `uq_component_results_exp_rank`), CHECK constraints (`chk_graph_edges_no_self_loop`, `edge_sign IN (-1, 0, 1)`), JSONB columns, and indexes.
- **`V2__experiment_mutation_guard.sql`** — Creates PostgreSQL `PL/pgSQL` triggers:
  - `trg_experiments_sync_active_count` automatically maintains `datasets.active_experiment_count` on `experiments` insert/update/delete.
  - `trg_datasets_immutability_guard`, `trg_graph_nodes_immutability_guard`, and `trg_graph_edges_immutability_guard` reject any mutation or deletion of datasets, nodes, or edges while `active_experiment_count > 0`.
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Generation timestamp |
