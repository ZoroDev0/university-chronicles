# REST API Contract — `/api/v1`

**Base Path:** `/api/v1`  
**Content Type:** `application/json` (except file uploads `multipart/form-data` and exports `text/csv`, `text/markdown`, `text/html`)  
**Versioning:** URI path prefix `/api/v1`  
**Entity Exposure Rule:** Controllers NEVER return JPA entities directly; every request and response uses explicit Java `record` DTOs with Jakarta Bean Validation (`@Valid`).

---

## 1. Standard Response & Error Conventions

### 1.1 Success Envelope (Single Resource)
```json
{
  "data": { ... },
  "meta": {
    "timestamp": "2026-12-12T01:30:00Z",
    "requestId": "req_9f4b2c1a"
  }
}
```

### 1.2 Paginated Collection Envelope
```json
{
  "data": [ ... ],
  "page": {
    "number": 0,
    "size": 25,
    "totalElements": 142,
    "totalPages": 6
  },
  "meta": {
    "timestamp": "2026-12-12T01:30:00Z",
    "requestId": "req_9f4b2c1a"
  }
}
```

### 1.3 Error Response (`application/problem+json` — RFC 9457)
```json
{
  "type": "https://fraud-ring.local/errors/validation-failed",
  "title": "Validation Failed",
  "status": 400,
  "detail": "Target edge count exceeds maximum simple undirected graph capacity for 100 vertices (4,950).",
  "instance": "/api/v1/datasets/generate",
  "fieldErrors": [
    { "field": "targetEdgeCount", "message": "must be <= 4950 for 100 vertices" }
  ],
  "requestId": "req_9f4b2c1a"
}
```

### 1.4 HTTP Status Code Policy
- `200 OK` — Synchronous read/compute/update
- `201 Created` — Dataset created or synthetic dataset generated synchronously
- `202 Accepted` — Async long-running operation started (large import commit, benchmark suite) returning `experimentId` / `importId` + `statusUrl`
- `204 No Content` — Successful deletion
- `400 Bad Request` — Validation failure, mathematically impossible synthetic graph parameters, unsupported file format
- `404 Not Found` — Missing dataset, node, experiment, or report
- `409 Conflict` — Attempted mutation/deletion of a dataset with an active running experiment, or duplicate slug
- `413 Payload Too Large` — Uploaded file exceeds configured max upload limit
- `429 Too Many Requests` — Benchmark execution queue saturated or rate limit exceeded

---

## 2. Endpoint Groups

### 2.1 Datasets & Ingestion (`/api/v1/datasets`)

| Method | Path | Description | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/datasets` | Paginated list of datasets; filter by `originCategory`, `graphProfile`, `status`, `search` | `200` |
| `GET` | `/api/v1/datasets/{datasetId}` | Full dataset registry metadata, provenance, licensing, transformation description | `200` / `404` |
| `PATCH` | `/api/v1/datasets/{datasetId}` | Update dataset metadata/provenance (blocked with `409` if active experiment running) | `200` / `409` |
| `GET` | `/api/v1/datasets/{datasetId}/statistics` | Vertex/edge/isolated counts, degree summary, density, signed edge & relationship type breakdown | `200` |
| `GET` | `/api/v1/datasets/{datasetId}/quality-report` | Transparent quality score, formula, completeness/validity/uniqueness breakdown | `200` |
| `GET` | `/api/v1/datasets/{datasetId}/imports` | Import history for dataset | `200` |
| `GET` | `/api/v1/datasets/{datasetId}/preview` | Bounded preview of graph nodes/edges (`limit` default 50, max 200) | `200` |
| `POST` | `/api/v1/datasets/generate` | Generate deterministic synthetic dataset from seed, topology, vertex/edge counts, cluster & duplicate settings | `201` / `400` |
| `POST` | `/api/v1/datasets/imports/upload` | Stage uploaded CSV/CSV.GZ/TSV/JSON/JSONL file; streams to disk with SHA-256, detects columns & sample rows | `201` / `400` / `413` |
| `POST` | `/api/v1/datasets/imports/{importId}/validate` | Apply column mapping & provenance metadata; run streaming validation & return quality preview + warnings + sample errors | `200` / `400` |
| `POST` | `/api/v1/datasets/imports/{importId}/commit` | Persist validated dataset via streaming batched JDBC insert (5,000-row batches) | `201` / `400` |
| `GET` | `/api/v1/datasets/imports/{importId}/status` | Check staged/async import progress & counters | `200` |
| `GET` | `/api/v1/datasets/imports/{importId}/errors` | Paginated rejected/flagged rows (`rowNumber`, `errorCode`, `severity`, `message`) | `200` |
| `DELETE` | `/api/v1/datasets/{datasetId}` | Delete dataset and dependent records (blocked with `409` if experiment active) | `204` / `409` |

#### `POST /api/v1/datasets/generate` Request DTO
```json
{
  "name": "Synthetic Mixed Network 10K (Seed 42)",
  "vertexCount": 10000,
  "targetEdgeCount": 25000,
  "seed": 42,
  "topology": "MIXED_REALISTIC",
  "clusterCount": 12,
  "isolatedPercentage": 10.0,
  "duplicateEdgePercentage": 2.5,
  "relationshipTypeDistribution": {
    "TRANSFER": 0.65,
    "SHARED_DEVICE": 0.20,
    "SHARED_INSTRUMENT": 0.15
  }
}
```

---

### 2.2 Graph Explorer (`/api/v1/datasets/{datasetId}/graph`)

> **Guardrail:** All endpoints enforce server-side caps (`maxNodes <= 1500`, `maxEdges <= 3000`) so large 100k+ datasets never freeze the browser.

| Method | Path | Description | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/datasets/{datasetId}/graph/summary` | Graph summary: $|V|$, $|E|$, isolated count, average/max degree, relationship types, latest verified component count | `200` |
| `GET` | `/api/v1/datasets/{datasetId}/graph/nodes` | Paginated/searchable vertex table (`search`, `nodeType`, `isolatedOnly`, `minDegree`, `sort`) | `200` |
| `GET` | `/api/v1/datasets/{datasetId}/graph/edges` | Paginated edges (`relationshipType`, `nodeId`, `includeDuplicates`) | `200` |
| `GET` | `/api/v1/datasets/{datasetId}/graph/subgraph` | Bounded subgraph payload for Cytoscape.js (`mode`: `TOP_COMPONENTS` \| `COMPONENT` \| `SAMPLE` \| `ISOLATED`, `componentRank`, `relationshipType`, `includeIsolated`, `maxNodes`, `maxEdges`) | `200` |
| `GET` | `/api/v1/datasets/{datasetId}/graph/nodes/{externalId}/neighborhood` | $k$-hop neighborhood around a specific vertex (`depth` 1..3, `maxNodes` <= 500, `relationshipType`) | `200` / `404` |
| `GET` | `/api/v1/datasets/{datasetId}/graph/components` | Paginated list of connected components from the latest verified experiment (`minSize`, `maxSize`, `sort`) | `200` |
| `GET` | `/api/v1/datasets/{datasetId}/graph/components/{componentRank}/members` | Paginated vertices belonging to component `componentRank` | `200` |

---

### 2.3 Algorithm Laboratory (`/api/v1/algorithms`)

| Method | Path | Description | Status |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/algorithms/execute` | Execute a single algorithm (`DFS`, `BFS`, `DSU`, or `BASELINE` for $|V| \le 5000$) on a dataset; returns separated `dbLoadTimeNs`, `graphBuildTimeNs`, `algorithmExecTimeNs`, operation counts, component summary, and optional step trace (if `includeTrace=true` and $|V| \le 100$) | `200` / `400` |
| `POST` | `/api/v1/algorithms/compare` | Execute DFS, BFS, and DSU (plus optional Baseline for small graphs) on identical in-memory graph, cross-validate partition equivalence, persist component results & experiment | `200` / `400` |
| `GET` | `/api/v1/algorithms/experiments/{experimentId}` | Retrieve experiment details, execution timings, counters, and correctness verification | `200` / `404` |
| `GET` | `/api/v1/algorithms/experiments/{experimentId}/components` | Paginated normalized component partition for an experiment | `200` |
| `POST` | `/api/v1/algorithms/experiments/{experimentId}/validate` | Re-run mathematical invariant & partition equivalence audit | `200` |

---

### 2.4 Incremental Connectivity (`/api/v1/incremental`)

| Method | Path | Description | Status |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/incremental/simulate` | Run an interactive or dataset-backed incremental edge-insertion sequence (`persistExperiment: true` persists comparison metrics) comparing DSU incremental updates vs. full DFS and BFS rebuilds | `200` / `400` |

#### `POST /api/v1/incremental/simulate` Request DTO (Interactive Sandbox Example)
```json
{
  "vertices": ["A", "B", "C", "D"],
  "edgeSequence": [
    { "source": "A", "target": "B", "relationshipType": "TRANSFER" },
    { "source": "B", "target": "C", "relationshipType": "TRANSFER" },
    { "source": "A", "target": "C", "relationshipType": "TRANSFER" },
    { "source": "C", "target": "D", "relationshipType": "TRANSFER" }
  ],
  "includeVisualTrace": true,
  "compareWithRebuilds": true
}
```

---

### 2.5 Benchmark Center (`/api/v1/benchmarks`)

| Method | Path | Description | Status |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/benchmarks` | Start an async benchmark suite (`datasetIds`, `algorithms`, `warmupIterations`, `measuredRepetitions`, `validateEveryRun`, `includeIncremental`). Returns `202 Accepted` with `experimentId` and `statusUrl` | `202` / `400` / `429` |
| `GET` | `/api/v1/benchmarks` | Paginated history of benchmark experiments with status & hardware environment tag (`LOCAL` vs `RAILWAY`) | `200` |
| `GET` | `/api/v1/benchmarks/{experimentId}/status` | Live progress (`QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `INTERRUPTED`), completed runs vs total runs | `200` |
| `GET` | `/api/v1/benchmarks/{experimentId}/results` | Full raw measurements, median, IQR, min, max, p95, memory measurements, correctness status, and environment metadata | `200` |
| `GET` | `/api/v1/benchmarks/compare` | Compare multiple completed benchmark experiments (`experimentIds=...`); automatically emits `comparabilityWarnings` if hardware, dataset topology, JVM args, or repetition counts differ | `200` |
| `GET` | `/api/v1/benchmarks/{experimentId}/export.csv` | Download raw per-repetition CSV dataset for external statistical verification / academic deliverable | `200` (`text/csv`) |

---

### 2.6 Analytics & Overview (`/api/v1/analytics`)

| Method | Path | Description | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/analytics/overview` | Real persisted overview metrics: total datasets, total vertices, total edges, total verified components, largest component, latest experiment, recent benchmark status, recent activity log | `200` |
| `GET` | `/api/v1/analytics/datasets/{datasetId}/components` | Component-size distribution histogram (logarithmic/bucketed bins), largest component share, isolated-node ratio, connectivity density | `200` |
| `GET` | `/api/v1/analytics/scaling` | Persisted input-size ($|V|, |E|$) vs. median execution time & allocated bytes across algorithms (filterable by `environmentTag`, `topology`) | `200` |
| `GET` | `/api/v1/analytics/incremental` | Aggregated incremental DSU vs. DFS/BFS rebuild curves from persisted incremental experiments | `200` |

---

### 2.7 Reports (`/api/v1/reports`)

| Method | Path | Description | Status |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/reports` | Generate an analytical report from persisted datasets/experiments with narrative statistical interpretation (`reportType`, `datasetId`, `experimentId`, `format`) | `201` |
| `GET` | `/api/v1/reports` | Paginated list of generated reports | `200` |
| `GET` | `/api/v1/reports/{reportId}` | Retrieve report metadata and structured sections | `200` |
| `GET` | `/api/v1/reports/{reportId}/download` | Download formatted Markdown, JSON, HTML, or CSV report file | `200` |

---

### 2.8 System & Environment (`/api/v1/system`)

| Method | Path | Description | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/system/environment` | Captured CPU, RAM, OS, Java version, JVM flags, Spring Boot version, PostgreSQL version, deployment target (`LOCAL` / `RAILWAY`), upload limits, benchmark concurrency limits | `200` |
| `GET` | `/actuator/health` | Spring Boot Actuator liveness/readiness probe for Railway | `200` |

---

## 3. Reconciled Backend Endpoint Inventory (Verified Against Controllers)

Audit conducted directly against the 8 Spring Boot `@RestController` classes in `backend/api-server` (reconciling an earlier Phase 4 summary count of 40):

| Controller | Base Path | Verified Count |
| :--- | :--- | ---: |
| `DatasetController` | `/api/v1/datasets` | 14 |
| `GraphExplorerController` | `/api/v1/datasets/{datasetId}/graph` | 7 |
| `AlgorithmLabController` | `/api/v1/algorithms` | 5 |
| `IncrementalController` | `/api/v1/incremental` | 1 |
| `BenchmarkController` | `/api/v1/benchmarks` | 6 |
| `AnalyticsController` | `/api/v1/analytics` | 4 |
| `ReportController` | `/api/v1/reports` | 4 |
| `SystemController` | `/api/v1/system` | 1 |
| **Subtotal (`/api/v1`)** | | **42** |
| Spring Boot Actuator | `/actuator/health` | 1 |
| **Grand Total** | | **43** |
