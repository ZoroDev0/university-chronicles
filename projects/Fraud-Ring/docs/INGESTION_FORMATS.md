# Multi-Format Streaming Ingestion Specification

The Fraud-Ring Connectivity Investigation Platform ingests financial graph datasets via a **3-stage streaming pipeline** (`upload -> validate -> commit`) designed so multi-million-row files are streamed record-by-record without loading entire files into JVM heap or storing raw blobs in PostgreSQL.

---

## 1. Supported Formats

| Format | Extension(s) | Parser Mechanism | Notes |
| :--- | :--- | :--- | :--- |
| **`CSV`** | `.csv` | Streaming `BufferedReader` + RFC 4180 quoted-field parser | Supports headered or headerless files; configurable delimiter |
| **`CSV_GZ`** | `.csv.gz` | Streaming `GZIPInputStream` + RFC 4180 CSV parser | Directly ingests Stanford SNAP `soc-sign-bitcoinotc.csv.gz` & `soc-sign-bitcoinalpha.csv.gz` |
| **`TSV`** | `.tsv` | Streaming tab-delimited (`\t`) parser | Automatically defaults delimiter to `\t` |
| **`JSON`** | `.json` | Jackson `JsonParser` token-by-token streaming | Supports either top-level JSON array `[ {...}, ... ]` OR object `{ "nodes": [...], "edges": [...] }` (preserves explicit isolated vertices in `"nodes"`) |
| **`JSONL`** | `.jsonl`, `.ndjson` | Line-by-line Jackson object streaming | Isolated malformed lines are logged to `import_errors` without aborting valid rows |

> **Unsupported Extensions:** Non-graph/binary extensions (e.g., `.exe`, `.zip`, `.bin`) and empty 0-byte files are rejected immediately with `HTTP 400 Bad Request`.

---

## 2. Three-Stage Pipeline

### Stage 1: Upload & Inspect (`POST /api/v1/datasets/imports/upload`)
- Streams `multipart/form-data` (`file`) directly to the server staging directory (`fraudring.ingestion.staging-dir`) while computing `SHA-256` via `DigestInputStream`.
- Reads only the leading 10 records to detect column headers (or infer positional indices `0, 1, 2, ...` for headerless numeric files like SNAP).
- Persists `datasets (STAGING)` and `dataset_imports (INSPECTED)`.

### Stage 2: Column Mapping & Dry-Run Validation (`POST /api/v1/datasets/imports/{importId}/validate`)
- Applies user/profile provenance (`datasetName`, `originCategory`, `graphProfile`, `directionality`, `publisher`, `licence`, `attribution`, `transformationDescription`) and column mapping:
  - `sourceColumn` / `targetColumn` (column header name OR 0-based positional index string such as `"0"`, `"1"`)
  - Optional `relationshipTypeColumn` / `defaultRelationshipType`
  - Optional `edgeSignColumn` OR `deriveSignFromWeight: true` (derives `edge_sign` in `{-1, 0, +1}` from numeric `weightColumn`, e.g., SNAP trust ratings)
  - Optional `weightColumn`, `eventStepColumn`, `nodeType` (`ACCOUNT`, `TRADER_IDENTITY`, `TRANSACTION`, `MERCHANT`, `DEVICE`, `INSTRUMENT`, `VERTEX`), `explicitIsolatedNodeIds`
- Streams the staged file to count:
  - `totalSourceRows`, `acceptedRows`, `rejectedRows`
  - `duplicateDirectedRows`, `collapsedUndirectedEdges` (reciprocal/duplicate edges under undirected projection)
  - `selfLoopRows` (rejected from `graph_edges` while still registering endpoint vertex!)
  - `missingIdentifierRows`, `malformedRows`
- Persists up to `5,000` detailed diagnostics into `import_errors` and transitions import to `VALIDATED`.

### Stage 3: Commit (`POST /api/v1/datasets/imports/{importId}/commit`)
- Assigns canonical dense integer indices `0..V-1` in deterministic encounter order (including explicit isolated nodes).
- Persists `graph_nodes` and `graph_edges` using JDBC batching (`batchSize = 5,000`), preserving original directed orientation and signed polarity (`edge_sign`).
- Computes and stores transparent `dataset_quality_reports`, sets dataset status to `READY`, and removes the temporary staging file.

---

## 3. Transparent Quality Score Formula

$$\text{quality\_score} = 0.40 \times \text{completeness} + 0.40 \times \text{validity} + 0.20 \times \text{uniqueness}$$

- $\text{completeness} = 100 \times (1 - \text{missingIdentifierRows} / \text{totalSourceRows})$
- $\text{validity} = 100 \times (\text{acceptedRows} / \text{totalSourceRows})$
- $\text{uniqueness} = 100 \times (1 - \text{duplicateDirectedRows} / \text{totalSourceRows})$

---

## 4. Diagnostic Error Codes (`import_errors`)

| Code | Severity | Meaning |
| :--- | :--- | :--- |
| `MALFORMED_ROW` | `ERROR` | Too few delimited columns or unparseable JSON/JSONL record |
| `MISSING_SOURCE_ID` / `MISSING_TARGET_ID` | `ERROR` | Blank or missing source/target vertex identifier |
| `IDENTIFIER_TOO_LONG` | `ERROR` | Vertex identifier exceeds 128 characters |
| `SELF_LOOP` | `ERROR` | `source == target`; excluded from simple graph edges (vertex preserved) |
| `INVALID_NUMERIC` / `INVALID_EDGE_SIGN` / `INVALID_STEP` | `ERROR` | Unparseable numeric field |
| `DUPLICATE_EDGE` | `WARNING` | Duplicate directed `(source, target)` edge detected and flagged (`is_duplicate = true`) |
