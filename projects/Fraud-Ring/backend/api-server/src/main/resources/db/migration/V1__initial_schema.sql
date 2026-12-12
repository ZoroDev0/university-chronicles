-- ============================================================================
-- Fraud-Ring Connectivity Investigation Platform
-- Flyway Migration V1: Normalized Core PostgreSQL Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Dataset Registry & Provenance
CREATE TABLE datasets (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                        VARCHAR(160) NOT NULL,
    slug                        VARCHAR(180) NOT NULL UNIQUE,
    origin_category             VARCHAR(32)  NOT NULL
        CHECK (origin_category IN ('PUBLIC_RESEARCH', 'SYNTHETIC', 'USER_IMPORTED')),
    graph_profile               VARCHAR(40)  NOT NULL
        CHECK (graph_profile IN (
            'ACCOUNT_RELATIONSHIP',
            'TRANSACTION_FLOW',
            'TRUST_NETWORK',
            'DEVICE_SHARING',
            'PAYMENT_INSTRUMENT',
            'SYNTHETIC_UNDIRECTED'
        )),
    directionality              VARCHAR(16)  NOT NULL
        CHECK (directionality IN ('DIRECTED', 'UNDIRECTED')),
    status                      VARCHAR(24)  NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'STAGING', 'VALIDATING', 'READY', 'FAILED', 'ARCHIVED')),
    original_source             VARCHAR(200) NOT NULL,
    source_url                  TEXT,
    publisher                   VARCHAR(200) NOT NULL,
    licence                     VARCHAR(240) NOT NULL,
    attribution                 TEXT         NOT NULL,
    dataset_version             VARCHAR(64)  NOT NULL DEFAULT '1.0.0',
    schema_version              INTEGER      NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
    download_date               DATE,
    import_date                 TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    original_filename           VARCHAR(255),
    file_format                 VARCHAR(24)
        CHECK (file_format IS NULL OR file_format IN ('CSV', 'CSV_GZ', 'TSV', 'JSON', 'JSONL', 'PARQUET', 'GENERATED')),
    file_checksum_sha256        VARCHAR(64) CHECK (file_checksum_sha256 IS NULL OR length(file_checksum_sha256) = 64),
    original_record_count       BIGINT       NOT NULL DEFAULT 0 CHECK (original_record_count >= 0),
    imported_record_count       BIGINT       NOT NULL DEFAULT 0 CHECK (imported_record_count >= 0),
    node_count                  INTEGER      NOT NULL DEFAULT 0 CHECK (node_count >= 0),
    edge_count                  INTEGER      NOT NULL DEFAULT 0 CHECK (edge_count >= 0),
    isolated_node_count         INTEGER      NOT NULL DEFAULT 0 CHECK (isolated_node_count >= 0),
    duplicate_count             BIGINT       NOT NULL DEFAULT 0 CHECK (duplicate_count >= 0),
    invalid_record_count        BIGINT       NOT NULL DEFAULT 0 CHECK (invalid_record_count >= 0),
    missing_value_count         BIGINT       NOT NULL DEFAULT 0 CHECK (missing_value_count >= 0),
    transformation_description  TEXT         NOT NULL,
    generator_seed              BIGINT,
    generator_version           VARCHAR(32),
    generator_config            JSONB,
    active_experiment_count     INTEGER      NOT NULL DEFAULT 0 CHECK (active_experiment_count >= 0),
    created_at                  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_datasets_origin_status ON datasets (origin_category, status);
CREATE INDEX idx_datasets_created_at ON datasets (created_at DESC);

-- 2. Staged Dataset Import Pipeline Tracking
CREATE TABLE dataset_imports (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dataset_id        UUID        NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    stage             VARCHAR(24) NOT NULL
        CHECK (stage IN ('UPLOADED', 'INSPECTED', 'MAPPED', 'VALIDATED', 'IMPORTING', 'COMPLETED', 'FAILED', 'CANCELLED')),
    staged_file_path  TEXT,
    file_size_bytes   BIGINT      NOT NULL DEFAULT 0 CHECK (file_size_bytes >= 0),
    detected_columns  JSONB,
    column_mapping    JSONB,
    preview_sample    JSONB,
    accepted_rows     BIGINT      NOT NULL DEFAULT 0 CHECK (accepted_rows >= 0),
    rejected_rows     BIGINT      NOT NULL DEFAULT 0 CHECK (rejected_rows >= 0),
    duplicate_rows    BIGINT      NOT NULL DEFAULT 0 CHECK (duplicate_rows >= 0),
    warnings          JSONB       NOT NULL DEFAULT '[]'::jsonb,
    started_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at      TIMESTAMPTZ
);

CREATE INDEX idx_dataset_imports_dataset ON dataset_imports (dataset_id, started_at DESC);

-- 3. Transparent Data Quality Audit Reports
CREATE TABLE dataset_quality_reports (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dataset_id           UUID         NOT NULL UNIQUE REFERENCES datasets(id) ON DELETE CASCADE,
    quality_score        NUMERIC(5,2) NOT NULL CHECK (quality_score BETWEEN 0 AND 100),
    completeness_score   NUMERIC(5,2) NOT NULL CHECK (completeness_score BETWEEN 0 AND 100),
    validity_score       NUMERIC(5,2) NOT NULL CHECK (validity_score BETWEEN 0 AND 100),
    uniqueness_score     NUMERIC(5,2) NOT NULL CHECK (uniqueness_score BETWEEN 0 AND 100),
    formula_description  TEXT         NOT NULL,
    metrics_breakdown    JSONB        NOT NULL,
    generated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 4. Bounded Import Error Diagnostics
CREATE TABLE import_errors (
    id           BIGSERIAL PRIMARY KEY,
    import_id    UUID         NOT NULL REFERENCES dataset_imports(id) ON DELETE CASCADE,
    row_number   BIGINT       NOT NULL CHECK (row_number >= 1),
    error_code   VARCHAR(48)  NOT NULL,
    severity     VARCHAR(16)  NOT NULL CHECK (severity IN ('ERROR', 'WARNING')),
    message      TEXT         NOT NULL,
    raw_snippet  VARCHAR(512)
);

CREATE INDEX idx_import_errors_import_code ON import_errors (import_id, error_code);

-- 5. Normalized Graph Vertices (V)
CREATE TABLE graph_nodes (
    id            BIGSERIAL PRIMARY KEY,
    dataset_id    UUID         NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    node_index    INTEGER      NOT NULL CHECK (node_index >= 0),
    external_id   VARCHAR(128) NOT NULL,
    node_type     VARCHAR(32)  NOT NULL DEFAULT 'ACCOUNT'
        CHECK (node_type IN ('ACCOUNT', 'TRADER_IDENTITY', 'TRANSACTION', 'MERCHANT', 'DEVICE', 'INSTRUMENT', 'VERTEX')),
    degree        INTEGER      NOT NULL DEFAULT 0 CHECK (degree >= 0),
    in_degree     INTEGER      NOT NULL DEFAULT 0 CHECK (in_degree >= 0),
    out_degree    INTEGER      NOT NULL DEFAULT 0 CHECK (out_degree >= 0),
    source_label  VARCHAR(64),
    attributes    JSONB        NOT NULL DEFAULT '{}'::jsonb,
    CONSTRAINT uq_graph_nodes_dataset_index UNIQUE (dataset_id, node_index),
    CONSTRAINT uq_graph_nodes_dataset_external UNIQUE (dataset_id, external_id)
);

CREATE INDEX idx_graph_nodes_dataset_degree ON graph_nodes (dataset_id, degree DESC);
CREATE INDEX idx_graph_nodes_external_prefix ON graph_nodes (dataset_id, external_id text_pattern_ops);

-- 6. Normalized Graph Relationships / Edges (E) — Preserves Original Directed & Signed Semantics
CREATE TABLE graph_edges (
    id                 BIGSERIAL PRIMARY KEY,
    dataset_id         UUID             NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    source_node_id     BIGINT           NOT NULL REFERENCES graph_nodes(id) ON DELETE CASCADE,
    target_node_id     BIGINT           NOT NULL REFERENCES graph_nodes(id) ON DELETE CASCADE,
    source_node_index  INTEGER          NOT NULL CHECK (source_node_index >= 0),
    target_node_index  INTEGER          NOT NULL CHECK (target_node_index >= 0),
    relationship_type  VARCHAR(48)      NOT NULL DEFAULT 'TRANSFER',
    edge_sign          SMALLINT         CHECK (edge_sign IS NULL OR edge_sign IN (-1, 0, 1)),
    weight             DOUBLE PRECISION,
    event_timestamp    TIMESTAMPTZ,
    event_step         BIGINT,
    is_duplicate       BOOLEAN          NOT NULL DEFAULT FALSE,
    attributes         JSONB            NOT NULL DEFAULT '{}'::jsonb,
    CONSTRAINT chk_graph_edges_no_self_loop CHECK (source_node_id <> target_node_id AND source_node_index <> target_node_index)
);

CREATE INDEX idx_graph_edges_dataset_scan ON graph_edges (dataset_id, id);
CREATE INDEX idx_graph_edges_source ON graph_edges (dataset_id, source_node_id);
CREATE INDEX idx_graph_edges_target ON graph_edges (dataset_id, target_node_id);
CREATE INDEX idx_graph_edges_rel_type ON graph_edges (dataset_id, relationship_type);

-- 7. Experiments (Algorithm Runs, Comparisons, Incremental Studies & Benchmark Suites)
CREATE TABLE experiments (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dataset_id                UUID        NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    dataset_schema_version    INTEGER     NOT NULL CHECK (dataset_schema_version >= 1),
    experiment_type           VARCHAR(32) NOT NULL
        CHECK (experiment_type IN ('ALGORITHM_RUN', 'ALGORITHM_COMPARISON', 'INCREMENTAL_STUDY', 'BENCHMARK_SUITE')),
    status                    VARCHAR(24) NOT NULL DEFAULT 'QUEUED'
        CHECK (status IN ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'INTERRUPTED')),
    projection_mode           VARCHAR(32) NOT NULL
        CHECK (projection_mode IN ('NATIVE_UNDIRECTED', 'UNDIRECTED_PROJECTION')),
    configuration             JSONB       NOT NULL,
    environment_metadata      JSONB       NOT NULL,
    db_load_time_ns           BIGINT      CHECK (db_load_time_ns IS NULL OR db_load_time_ns >= 0),
    graph_build_time_ns       BIGINT      CHECK (graph_build_time_ns IS NULL OR graph_build_time_ns >= 0),
    correctness_verified      BOOLEAN,
    correctness_report        JSONB,
    component_count           INTEGER     CHECK (component_count IS NULL OR component_count >= 0),
    largest_component_size    INTEGER     CHECK (largest_component_size IS NULL OR largest_component_size >= 0),
    isolated_component_count  INTEGER     CHECK (isolated_component_count IS NULL OR isolated_component_count >= 0),
    summary_metrics           JSONB,
    error_message             TEXT,
    started_at                TIMESTAMPTZ,
    completed_at              TIMESTAMPTZ,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_experiments_dataset_created ON experiments (dataset_id, created_at DESC);
CREATE INDEX idx_experiments_status ON experiments (status);

-- 8. Raw Benchmark Measurements (Per-Repetition)
CREATE TABLE benchmark_runs (
    id                         BIGSERIAL PRIMARY KEY,
    experiment_id              UUID        NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
    algorithm                  VARCHAR(32) NOT NULL
        CHECK (algorithm IN ('DFS', 'BFS', 'DSU', 'BASELINE', 'INCREMENTAL_DSU', 'INCREMENTAL_DFS_REBUILD', 'INCREMENTAL_BFS_REBUILD')),
    repetition_number          INTEGER     NOT NULL CHECK (repetition_number >= 1),
    is_warmup                  BOOLEAN     NOT NULL DEFAULT FALSE,
    vertex_count               INTEGER     NOT NULL CHECK (vertex_count >= 0),
    edge_count                 INTEGER     NOT NULL CHECK (edge_count >= 0),
    component_count            INTEGER     NOT NULL CHECK (component_count >= 0),
    execution_time_ns          BIGINT      NOT NULL CHECK (execution_time_ns >= 0),
    allocated_bytes            BIGINT      CHECK (allocated_bytes IS NULL OR allocated_bytes >= 0),
    estimated_structure_bytes  BIGINT      CHECK (estimated_structure_bytes IS NULL OR estimated_structure_bytes >= 0),
    memory_measurement_method  VARCHAR(64) NOT NULL,
    visited_vertices           BIGINT,
    examined_edges             BIGINT,
    queue_or_stack_ops         BIGINT,
    dsu_find_ops               BIGINT,
    dsu_union_ops              BIGINT,
    dsu_successful_unions      BIGINT,
    dsu_redundant_unions       BIGINT,
    correctness_passed         BOOLEAN     NOT NULL,
    recorded_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_benchmark_runs_exp_algo ON benchmark_runs (experiment_id, algorithm, repetition_number);

-- 9. Persisted Connected Component Results
CREATE TABLE component_results (
    id                      BIGSERIAL PRIMARY KEY,
    experiment_id           UUID             NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
    dataset_id              UUID             NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    component_rank          INTEGER          NOT NULL CHECK (component_rank >= 1),
    size                    INTEGER          NOT NULL CHECK (size >= 1),
    internal_edge_count     INTEGER          NOT NULL DEFAULT 0 CHECK (internal_edge_count >= 0),
    density                 DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (density >= 0),
    representative_node_id  BIGINT           NOT NULL REFERENCES graph_nodes(id) ON DELETE CASCADE,
    sample_member_ids       JSONB            NOT NULL DEFAULT '[]'::jsonb,
    CONSTRAINT uq_component_results_exp_rank UNIQUE (experiment_id, component_rank)
);

CREATE INDEX idx_component_results_exp_size ON component_results (experiment_id, size DESC);

-- 10. Normalized Component-to-Vertex Membership
CREATE TABLE component_members (
    component_id  BIGINT NOT NULL REFERENCES component_results(id) ON DELETE CASCADE,
    node_id       BIGINT NOT NULL REFERENCES graph_nodes(id) ON DELETE CASCADE,
    PRIMARY KEY (component_id, node_id)
);

CREATE INDEX idx_component_members_node ON component_members (node_id, component_id);

-- 11. Analytical Report Exports
CREATE TABLE report_exports (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title            VARCHAR(200) NOT NULL,
    report_type      VARCHAR(32)  NOT NULL
        CHECK (report_type IN ('DATASET_PROFILE', 'ALGORITHM_ANALYSIS', 'BENCHMARK_REPORT', 'INCREMENTAL_STUDY', 'COMPREHENSIVE')),
    dataset_id       UUID         REFERENCES datasets(id) ON DELETE SET NULL,
    experiment_id    UUID         REFERENCES experiments(id) ON DELETE SET NULL,
    format           VARCHAR(16)  NOT NULL CHECK (format IN ('JSON', 'MARKDOWN', 'CSV', 'HTML')),
    content_payload  TEXT         NOT NULL,
    checksum_sha256  VARCHAR(64)  NOT NULL CHECK (length(checksum_sha256) = 64),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
