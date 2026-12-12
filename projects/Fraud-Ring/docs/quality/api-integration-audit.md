# API integration audit

Audited 2026-12-12 against the backend controllers in `backend/api-server/src/main/java/com/fraudring/api/**/controller` and the single frontend client `frontend/src/app/core/services/api-client.service.ts`.

## How the integration works

| Concern | Implementation |
| --- | --- |
| Base URL | Relative `/api/v1` and `/actuator`. The dev and production `ng serve` proxy (`proxy.conf.json`) forwards both to `http://localhost:8080`. |
| Envelopes | `ApiResponse{data, meta}` and `PagedApiResponse{data, page, meta}`. `unwrap()` / `unwrapPaged()` return `data` (and `page`); nothing else in the app reads raw envelopes. |
| Errors | The backend returns RFC 7807 `ProblemDetail`. A functional interceptor normalises every failure, including network failure (status 0), a backend that is down, and JSON error bodies inside `Blob` downloads, into `ApiProblem {status, title, detail, fieldErrors, requestId}`. Screens render it with `<app-problem>`; nothing is swallowed. |
| Loading / staleness | `RequestState<T>` is latest-wins: starting a load unsubscribes the previous one, which aborts its HTTP request, so a slow old response can never overwrite a newer one. It separates `initialLoading` (skeleton) from `loading` (refresh dimming). |
| Duplicate submits | Every mutating button is disabled while its request is in flight (`busy()` / `submitting()` guards). |
| Downloads | Fetched as `Blob`, filename taken from `Content-Disposition`, saved via an object URL. A JSON error inside a blob is decoded into a problem toast instead of a raw JSON tab. |
| Polling | Benchmark Center: `timer` → only while the tab is visible → `exhaustMap` (never overlapping) → `forkJoin` of per-job status with per-item `catchError`. It keeps polling through transient errors, stops a job on 404, and stops each job at a terminal state. |
| No mock data | There are no fallbacks. Empty states say what is missing and link to the action that creates it. |

Status codes handled explicitly: 400 (field errors listed), 404 (record gone, e.g. a deleted experiment while polling), 409 (dataset delete conflict, shown in the confirm dialog), 413 (upload too large), 429 (benchmark queue full), 5xx, 0 (network / API down; the sidebar indicator turns "API offline"). The backend has no authentication, so 401/403 only occur through CORS misconfiguration. They are rendered by the same problem component (see `docs/development/local-development.md` §4).

## Endpoint matrix

Legend for **Verified**: **E2E** = exercised by the Playwright real-stack journeys (journey number); **Unit** = covered by the client/interceptor unit tests (`api-client.service.spec.ts`); **WebMvc** = backend MockMvc test; **Manual** = called with curl against the running API during this audit.

### Datasets: `DatasetController` `/api/v1/datasets`

| Endpoint | Method | Frontend caller | Request → response | Loading / error handling | Verified |
| --- | --- | --- | --- | --- | --- |
| `/datasets` | GET | `listDatasets` → Datasets, workspace context (shell switcher) | `page,size(≤100),q,originCategory,graphProfile,status,sort` → paged `DatasetSummary` | skeleton table; refresh dims; problem panel + retry | E2E 02–04, 18; Unit; WebMvc (sort whitelist, 400 on unknown sort) |
| `/datasets/{id}` | GET | `getDataset` → detail drawer | → `DatasetDetail` | drawer skeleton; 404 problem | E2E 04 |
| `/datasets/{id}` | PATCH | `updateDataset` → Edit provenance dialog | partial provenance → `DatasetDetail` | busy guard; 400 field errors inline | E2E 04; Unit |
| `/datasets/{id}` | DELETE | `deleteDataset` → confirm dialog | → 204 | busy guard; 409 shown in dialog | E2E 18; Unit (409); Manual (cleanup, 16 × 204) |
| `/datasets/{id}/statistics` | GET | `getDatasetStatistics` → Data quality | → `DatasetStatistics` | metric skeletons; problem | E2E 06 |
| `/datasets/{id}/quality-report` | GET | `getQualityReport` → Data quality, Overview | → `QualityReport` (scores 0–100) | as above | E2E 06 |
| `/datasets/{id}/imports` | GET | `listImportHistory` → Imports history | → `ImportHistory[]` | empty state "No file imports" | E2E 05 |
| `/datasets/{id}/preview` | GET | `previewGraph` → Data quality "Highest-degree vertices" | `limit` → nodes/edges | table skeleton | E2E 06 |
| `/datasets/generate` | POST | `generateSyntheticDataset` → Generate dialog | `GenerateSyntheticRequest` → `DatasetDetail` | busy guard; 400 field errors | E2E 03; Manual (20k perf dataset) |
| `/datasets/imports/upload` | POST multipart | `uploadImportFile` → Import step 1 | file, format, delimiter, header → inspection | 100 MB client check; 413/400 problem | E2E 05 |
| `/datasets/imports/{id}/validate` | POST | `validateImport` → Import step 2→3 | mapping + provenance → validation preview | busy guard; field errors | E2E 05 |
| `/datasets/imports/{id}/commit` | POST | `commitImport` → Import step 3→4 | → committed dataset; becomes active | busy guard | E2E 05 |
| `/datasets/imports/{id}/status` | GET | `getImportStatus` (client method only) | → import status | n/a | **Not called by the UI**: validate/commit responses already carry the status. Kept for API completeness. Unit-level only. |
| `/datasets/imports/{id}/errors` | GET | `getImportErrors` → "Row issues" drill-down (paged, 25) | → paged row issues | pager; empty state | E2E 05 |

### Graph explorer: `GraphExplorerController` `/api/v1/datasets/{datasetId}/graph`

| Endpoint | Method | Frontend caller | Request → response | Loading / error handling | Verified |
| --- | --- | --- | --- | --- | --- |
| `/summary` | GET | `getGraphSummary` → Explorer, Components | → counts, semantics, latest verified run | metric skeleton; retry | E2E 08, 09 |
| `/nodes` | GET | `listGraphNodes` → Explorer search (substring on external ID, ≤ 200/page) | `q,page,size` → paged nodes | debounced, latest-wins | E2E 09 |
| `/edges` | GET | `listGraphEdges` (client method only) | → paged edges | n/a | **Not called by the UI**; edge details come from the loaded subgraph |
| `/subgraph` | GET | `getSubgraph` → Explorer views (TOP_COMPONENTS / COMPONENT / SAMPLE / ISOLATED) | `mode, maxNodes ≤ 1500, maxEdges ≤ 3000, relation, componentRank` | latest-wins; COMPONENT mode disabled until a verified run exists (it used to 400) | E2E 09; Manual (1,500-node sample) |
| `/nodes/{externalId}/neighborhood` | GET | `getNeighborhood` → Expand / Isolate neighbourhood | `depth 1–3, maxNodes ≤ 500` | merges into view; problem toast | E2E 09 |
| `/components` | GET | `listComponents` → Components list | `page, size, minSize` | pager | E2E 08 |
| `/components/{rank}/members` | GET | `listComponentMembers` → Members panel | `page, size` | pager | E2E 08 |

### Algorithm lab: `AlgorithmLabController` `/api/v1/algorithms`

| Endpoint | Method | Frontend caller | Request → response | Loading / error handling | Verified |
| --- | --- | --- | --- | --- | --- |
| `/execute` | POST | `executeAlgorithm` → Run DFS/BFS/DSU/Baseline | `datasetId, algorithm, includeTrace, persistResults` | `includeTrace` sent only when \|V\| ≤ 100 (it used to 400); Baseline disabled when \|V\| > 5000; "Stop waiting" | E2E 07; Unit (`canTrace`) |
| `/compare` | POST | `compareAlgorithms` → Compare all | `datasetId, algorithms[], persistResults` | equivalence + timing chart | E2E 07; Manual (20k) |
| `/experiments/{id}` | GET | `getExperiment` → Components (latest verified run) | → experiment detail | skeleton | E2E 08 |
| `/experiments/{id}/components` | GET | `listExperimentComponents` (client method only) | → paged components | n/a | **Not called by the UI**: the component list uses `/graph/components`, which resolves the latest verified run server-side |
| `/experiments/{id}/validate` | POST | `revalidateExperiment` → "Re-validate partition" | → validation checks | busy guard | E2E 08 |

### Incremental: `IncrementalController`

| `/incremental/simulate` | POST | `simulateIncremental` → Run simulation (sandbox and dataset modes) | inline edges ≤ 500 or `datasetId + maxEdges 1–500`; rebuild comparison when V ≤ 5000 | parse errors shown before submit; problem panel | E2E 10 |
| --- | --- | --- | --- | --- | --- |

### Benchmarks: `BenchmarkController` `/api/v1/benchmarks`

| Endpoint | Method | Frontend caller | Request → response | Loading / error handling | Verified |
| --- | --- | --- | --- | --- | --- |
| `/benchmarks` | POST | `startBenchmark` → Queue benchmark | algorithms, warm-up 0–10, reps 1–50 → **202** + experiment id | placeholder row immediately; submitting guard; **429** rendered via `<app-problem>` | E2E 11 (asserts 202); Unit (429) |
| `/benchmarks` | GET | `listBenchmarks` → Center, History, Overview, Reports | paged | pager | E2E 11, 12 |
| `/benchmarks/{id}/status` | GET | `getBenchmarkStatus` → polling | → status, progress | see Polling above; 404 stops that job | E2E 11; Unit (no overlap, keeps polling on error) |
| `/benchmarks/{id}/results` | GET | `getBenchmarkResults` → results panel, History detail, Overview | → summaries, raw runs, environment | skeleton | E2E 11, 12 |
| `/benchmarks/compare` | GET | `compareBenchmarks` → History compare (2–10 COMPLETED) | `ids` → comparison + warnings | button disabled until 2 selected | E2E 12 |
| `/benchmarks/{id}/export.csv` | GET text/csv | `downloadBenchmarkCsv` → "Raw runs CSV" | → file | blob download; error JSON decoded | E2E 12 (download asserted) |

There is no cancel endpoint. `INTERRUPTED` is a terminal status. The UI does not pretend to cancel: "Stop waiting" stops the client-side wait only.

### Analytics: `AnalyticsController` `/api/v1/analytics`

| `/overview` | GET | `getOverviewAnalytics` → Overview KPIs | → counts | skeleton tiles | E2E 01, 02 |
| --- | --- | --- | --- | --- | --- |
| `/datasets/{id}/components` | GET | `getDatasetComponentAnalytics` → Overview distribution, Components chart | → size buckets | empty state "No verified partition yet" | E2E 08 |
| `/scaling` | GET | `getScalingAnalytics` → Analytics charts + table | `environment` filter | empty state | E2E 13 |
| `/incremental` | GET | `getIncrementalAnalytics` → Incremental studies | → study rows | empty state | E2E 13 |

### Reports: `ReportController` `/api/v1/reports`

| `/reports` | POST | `generateReport` → Generate report | title, type (5 kinds), format (MARKDOWN/HTML/JSON/CSV), dataset, optional benchmark | busy guard; `?id=` set on success | E2E 14 |
| --- | --- | --- | --- | --- | --- |
| `/reports` | GET | `listReports` → list, Overview | paged | pager | E2E 14 |
| `/reports/{id}` | GET | `getReport` → preview (HTML shown as source, not rendered) | → report + content + SHA-256 | skeleton | E2E 14 |
| `/reports/{id}/download` | GET | `downloadReport` → Download | → file | blob download | E2E 14 (download asserted) |

### System

| `/api/v1/system/environment` | GET | `getSystemEnvironment` → System status, shell env tag | → runtime, limits | problem panel | E2E 15; Manual |
| --- | --- | --- | --- | --- | --- |
| `/actuator/health` | GET | `getHealth` → shell status dot, System status, "Re-check now" (round-trip ms) | → `status`, `components` (db, diskSpace, ping, ssl) | offline state | E2E 15 (db UP asserted) |

## Result

- 44 backend endpoints plus actuator health; all have a client method with a matching path, method and payload.
- 41 are used by the UI. 3 client methods (`getImportStatus`, `listGraphEdges`, `listExperimentComponents`) are deliberately unused because other responses already carry their data. They are listed above, not hidden.
- Every UI-used endpoint is exercised by at least one passing real-stack Playwright journey, except two that were verified with curl plus unit tests: delete-conflict (409) and queue-full (429). Those states are hard to provoke deterministically end to end.
- The E2E harness fails a journey on any browser console error, any `5xx` and any network-failed `/api` call (aborted superseded requests excepted). The final run had none.
