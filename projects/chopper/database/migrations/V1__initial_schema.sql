-- CHOPPER schema v1
-- Model binaries are NOT stored here: they live as joblib artifacts in the ML service.
-- The database stores model metadata, metrics, experiment results, dataset metadata and
-- (optionally) prediction history. Raw patient inputs are only stored when explicitly enabled.

CREATE TABLE ml_model (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(64)  NOT NULL UNIQUE,
    display_name    VARCHAR(128) NOT NULL,
    mandatory       BOOLEAN      NOT NULL,
    explainer_kind  VARCHAR(32)  NOT NULL,
    notebook        VARCHAR(128),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_ml_model_name CHECK (name ~ '^[a-z_]+$')
);

CREATE TABLE model_version (
    id                   BIGSERIAL PRIMARY KEY,
    model_id             BIGINT       NOT NULL REFERENCES ml_model (id) ON DELETE CASCADE,
    version              VARCHAR(32)  NOT NULL,
    trained_at           TIMESTAMPTZ,
    decision_threshold   DOUBLE PRECISION NOT NULL CHECK (decision_threshold > 0 AND decision_threshold < 1),
    calibration_method   VARCHAR(16)  NOT NULL CHECK (calibration_method IN ('raw', 'sigmoid', 'isotonic')),
    training_dataset_id  VARCHAR(128) NOT NULL,
    random_seed          INTEGER      NOT NULL,
    hyperparameters      JSONB        NOT NULL DEFAULT '{}'::jsonb,
    dependencies         JSONB        NOT NULL DEFAULT '{}'::jsonb,
    is_default           BOOLEAN      NOT NULL DEFAULT FALSE,
    synced_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_model_version UNIQUE (model_id, version)
);
CREATE INDEX ix_model_version_model ON model_version (model_id);

CREATE TABLE model_metric (
    id                BIGSERIAL PRIMARY KEY,
    model_version_id  BIGINT       NOT NULL REFERENCES model_version (id) ON DELETE CASCADE,
    evaluation_split  VARCHAR(32)  NOT NULL CHECK (evaluation_split IN ('cv', 'validation_oof', 'test', 'test_default')),
    metric_name       VARCHAR(32)  NOT NULL,
    metric_value      DOUBLE PRECISION NOT NULL,
    metric_std        DOUBLE PRECISION,
    CONSTRAINT uq_model_metric UNIQUE (model_version_id, evaluation_split, metric_name)
);
CREATE INDEX ix_model_metric_version ON model_metric (model_version_id);

CREATE TABLE experiment (
    id           BIGSERIAL PRIMARY KEY,
    exp_key      VARCHAR(64)  NOT NULL UNIQUE,
    title        VARCHAR(255) NOT NULL,
    available    BOOLEAN      NOT NULL DEFAULT FALSE,
    synced_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE experiment_result (
    id             BIGSERIAL PRIMARY KEY,
    experiment_id  BIGINT  NOT NULL REFERENCES experiment (id) ON DELETE CASCADE,
    position       INTEGER NOT NULL CHECK (position >= 0),
    finding        TEXT    NOT NULL,
    CONSTRAINT uq_experiment_result UNIQUE (experiment_id, position)
);

CREATE TABLE dataset_metadata (
    id           BIGSERIAL PRIMARY KEY,
    dataset_id   VARCHAR(128) NOT NULL UNIQUE,
    name         VARCHAR(255) NOT NULL,
    source       VARCHAR(512),
    sha256       VARCHAR(64) CHECK (sha256 IS NULL OR length(sha256) = 64),
    row_count    INTEGER NOT NULL CHECK (row_count > 0),
    column_count INTEGER NOT NULL CHECK (column_count > 0),
    prevalence   DOUBLE PRECISION CHECK (prevalence BETWEEN 0 AND 1),
    class_counts JSONB   NOT NULL DEFAULT '{}'::jsonb,
    synced_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE prediction_record (
    id               BIGSERIAL PRIMARY KEY,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    model_name       VARCHAR(64)  NOT NULL,
    model_version    VARCHAR(32)  NOT NULL,
    predicted_class  SMALLINT     NOT NULL CHECK (predicted_class IN (0, 1)),
    probability      DOUBLE PRECISION NOT NULL CHECK (probability BETWEEN 0 AND 1),
    threshold        DOUBLE PRECISION NOT NULL,
    top_features     JSONB        NOT NULL DEFAULT '[]'::jsonb,
    -- only populated when chopper.predictions.store-inputs=true (off by default)
    input_features   JSONB
);
CREATE INDEX ix_prediction_created ON prediction_record (created_at DESC);
CREATE INDEX ix_prediction_model ON prediction_record (model_name);
