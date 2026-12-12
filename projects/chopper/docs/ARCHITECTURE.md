# CHOPPER — Architecture

```mermaid
flowchart LR
    U[Browser] --> FE[Angular SPA served by nginx :8081]
    FE -->|/api/* proxy| BE[Spring Boot :8080]
    BE -->|RestClient, 3 s connect / 30 s read timeout| ML[FastAPI :8000]
    BE -->|JPA + Flyway| DB[(PostgreSQL 16)]
    ML --> ART[(artifacts/*/model.joblib)]
    ML --> RES[(results/*.json, graphs/*.png)]
    NB[Notebooks 01-12] --> ART & RES
```

## Responsibilities

| Layer | Owns | Never does |
|---|---|---|
| Notebooks and the `training/` library | Data validation, split, tuning, evaluation, calibration, threshold, SHAP/LIME, artifacts, research results | Serve traffic |
| FastAPI (`ml-service/app`) | Loading artifacts once, predict, explain, serving results and graphs | Train, accept file paths or code from clients |
| Spring Boot (`backend`) | Public API, validation, error translation, persistence, catalog sync, security, OpenAPI, health | ML computation |
| PostgreSQL | Model catalog, per-split metrics, experiments, dataset metadata, optional prediction history | Store model binaries or (by default) raw health inputs |
| Angular (`frontend`) | Forms, tables, charts, error and loading states | Talk to Python directly or hard-code metrics |

## Request flow: `POST /api/predictions`

1. Angular Reactive Form validation (required, range, integer). 0 is allowed for five features and means "not measured".
2. Spring Boot Bean Validation on `PredictionRequest`. A model name must match `^[a-z_]{1,64}$`.
3. `MlServiceClient.predict` sends `POST /api/v1/predict` to FastAPI. Errors are mapped as follows:
   * Connection refused or timeout → 503 "ML service unavailable".
   * 422 → 400 with the ML detail passed through.
   * 404 → 404.
   * Other errors → 502.
4. FastAPI handles the request:
   * Pydantic validates against `config/chopper.yaml` ranges, with `extra="forbid"` and a `Literal` model name.
   * The deployed estimator produces a probability, and the stored threshold gives the class.
   * SHAP (Tree, Linear or Exact explainer, 100-row background) produces the contributions and a generated explanation text.
   * The disclaimer is appended.
5. Spring persists a `prediction_record` (model, version, class, probability, threshold, top 3 SHAP features; inputs only if enabled) and returns `recordId`.

## Database schema (Flyway `V1__initial_schema.sql`)

* `ml_model (name UNIQUE, display_name, mandatory, explainer_kind, notebook, timestamps)` 1—n `model_version (version, trained_at, decision_threshold CHECK 0..1, calibration_method CHECK, training_dataset_id, random_seed, hyperparameters jsonb, dependencies jsonb, is_default)` 1—n `model_metric (evaluation_split CHECK in cv/validation_oof/test/test_default, metric_name, metric_value, metric_std; UNIQUE per version/split/name)`
* `experiment (exp_key UNIQUE, title, available)` 1—n `experiment_result (position, finding; UNIQUE per experiment/position)`
* `dataset_metadata (dataset_id UNIQUE, sha256, row/column counts with CHECK > 0, prevalence CHECK 0..1, class_counts jsonb)`
* `prediction_record (created_at indexed DESC, model_name indexed, predicted_class CHECK 0/1, probability CHECK 0..1, threshold, top_features jsonb, input_features jsonb NULL)`

## Configuration

| Setting | Where | Default |
|---|---|---|
| Dataset paths, seed, split, CV folds, threshold objective, input ranges, disclaimer | `ml-service/config/chopper.yaml` (`CHOPPER_CONFIG`, `CHOPPER_PIMA_PATH`) | seed 42, 80:20, 5 folds, recall ≥ 0.85 |
| ML URL and timeouts | `ML_SERVICE_URL`, `ML_CONNECT_TIMEOUT`, `ML_READ_TIMEOUT` | `http://localhost:8000`, 3 s, 30 s |
| Database | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | `jdbc:postgresql://localhost:5432/chopper` |
| History and privacy | `PREDICTION_HISTORY_ENABLED`, `PREDICTION_STORE_INPUTS` | `true`, `false` |
| Admin | `ADMIN_USERNAME`, `ADMIN_PASSWORD` | `admin` / `change-me` (change for any shared deployment) |
