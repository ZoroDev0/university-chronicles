# End-to-end test report

Date: 2026-12-12 · Result of the final run: **26 passed, 0 failed, 0 skipped** (18 journeys + 8 responsive widths), 4.2 min. The last two full-suite runs both passed: one after the visual fixes, one after the final performance fix.

## Environment

| Item | Value |
| --- | --- |
| OS | Windows 11 (10.0.26300), 12 logical CPUs |
| Browser | Google Chrome stable via Playwright 1.56.1 (`channel: 'chrome'`), 1 worker, serial journeys |
| UI under test | Production build served by `ng serve --configuration production --proxy-config proxy.conf.json --port 4300 --no-watch` |
| API | `api-server-0.1.0-SNAPSHOT.jar` on :8080, Spring Boot 3.4.5, Java 21.0.12.1, `FRAUDRING_CORS_ORIGINS` including `http://localhost:4300` |
| Database | PostgreSQL 16.0 (local binaries, port 5433), Flyway V1–V2 applied by the API |
| Test data | Created by the suite: a seeded synthetic dataset (80 V / 110 E target, 6 clusters, seed 7) and an import of `datasets/samples/synth_clusters_v30_seed104_edges.csv`. Both get unique run-suffixed names and are deleted in journey 18. No external credentials or restricted datasets. |

The production build was used instead of the dev server because the dev server rebuilt chunks mid-run once ("Failed to fetch dynamically imported module"). That was an artefact of the test harness, not of the application.

## Guard rails applied to every journey

`watch(page)` records browser console errors, `5xx` responses and network-failed `/api` or `/actuator` requests. Aborted, superseded requests are allowed: that is the latest-wins behaviour working as designed. `expectClean()` fails the journey on any recorded error. The two real defects below (FR-01, FR-10) were caught this way.

## Journey coverage (brief's 27 journeys → tests)

| # | Journey | Test | Result |
| --- | --- | --- | --- |
| 1 | Landing page renders (hero copy, CTAs) | 01 | Passed |
| 2 | "Open Workstation" CTA reaches `/app/overview` | 01 | Passed |
| 3 | Every workstation route loads via the sidebar with no integration errors (14 routes) | 02 | Passed |
| 4 | Generate a seeded synthetic dataset | 03 | Passed |
| 5 | New dataset becomes the active dataset (switcher updates) | 03 | Passed |
| 6 | Registry search, sort (`aria-sort` asserted) | 04 | Passed |
| 7 | Detail drawer + provenance edit (PATCH) reflected in the drawer | 04 | Passed |
| 8 | Upload a CSV file | 05 | Passed |
| 9 | Column mapping auto-detects `source_id` / `target_id` | 05 | Passed |
| 10 | Validate import (preview metrics) | 05 | Passed |
| 11 | Commit import; imported dataset becomes active | 05 | Passed |
| 12 | Import history → paged row issues | 05 | Passed |
| 13 | Dataset statistics and quality score (formula shown) | 06 | Passed |
| 14 | DFS with step trace; step through the trace | 07 | Passed |
| 15 | BFS run | 07 | Passed |
| 16 | DSU run | 07 | Passed |
| 17 | Compare all; partitions equivalent | 07 | Passed |
| 18 | Component analysis: list, members, re-validate partition | 08 | Passed |
| 19 | Graph explorer: load view, open one component, search vertex, select it, node details | 09 | Passed |
| 20 | Explorer: isolate neighbourhood, fit, zoom | 09 | Passed |
| 21 | Incremental sandbox: 6 → 1 components, replay step back | 10 | Passed |
| 22 | Incremental on the active dataset (40 edges), equivalence verified | 10 | Passed |
| 23 | Async benchmark: POST returns **202**, live polling, completed results table; a second run completes | 11 | Passed |
| 24 | Benchmark history: compare two runs (chart), export raw runs CSV (download asserted) | 12 | Passed |
| 25 | Analytics charts and scaling table from persisted measurements | 13 | Passed |
| 26 | Reports: generate, preview (SHA-256 shown), download | 14 | Passed |
| 27 | System status: API reachable, db `UP`, PostgreSQL version, re-check round-trip | 15 | Passed |
| + | Theme toggle persists across reload | 16 | Passed |
| + | Mobile navigation at 390 px opens, navigates, closes; no horizontal overflow | 17 | Passed |
| + | Delete requires confirmation; switcher and registry update | 18 | Passed |

## Responsive sweep

`e2e/responsive.spec.ts`: 8 widths (1920, 1440, 1280, 1024, 768, 430, 390, 360) × 15 routes (landing + 14 workstation routes). Each page asserts `scrollWidth ≤ innerWidth + 1` and saves a full-page screenshot to `frontend/e2e-results/screens/<width>/<route>.png`. **8/8 passed**: no horizontal overflow on any of the 120 pages.

Screenshots were reviewed by eye. Findings that were fixed: FR-11 (chart legend placement), FR-12 (segmented selected state), FR-14 (analytics zig-zag), FR-15 (datasets table at 768 px), FR-16 (overview KPI grid). The fixes were confirmed in the next sweep's screenshots.

Known artefact, not a defect: in full-page screenshots the sticky sidebar background ends at the first viewport height. In a real browser the sidebar is viewport-height and sticky.

## Run history (honest record)

| Run | Outcome | Cause | Action |
| --- | --- | --- | --- |
| 1 | 01 failed | **Real bug FR-01**: shell breadcrumb crash left the outlet empty | Fixed |
| 2 | 02 failed | **Real bug FR-10**: Cytoscape error after leaving an animating layout | Fixed; 02 re-run 2× green |
| 3–6 | 03/04 failed | Test selectors too loose (duplicate "Clusters" label, name matching action buttons, "Provenance" heading vs button) | Selectors made exact / role-based |
| 7 | 02 failed | Dev-server rebuild mid-run (harness) | Switched to production build on :4300 |
| 8 | 03 failed | 403 on POST: :4300 not in `FRAUDRING_CORS_ORIGINS` (configuration, OPEN-04) | Restarted API with the origin added; documented |
| 9 | 05 failed | Playwright text engine does not match the `<legend>`; the form itself rendered correctly (screenshot) | Asserted the `group` role "Column mapping" |
| 10 | 07 failed | Dataset switch helper selected by label text | Select by option value |
| 11 | 08 failed | Each test gets a fresh browser context, so the active dataset fell back to the newest | Journeys that depend on the synthetic dataset now select it |
| 12–14 | 10/11/14 failed | Strict-mode duplicates (`6 → 1`, "Median" vs "Memory (median)", "Report generated") | Exact matching; second benchmark asserted by completed-row count |
| 15 | **18/18 passed** | | |
| 16 | Responsive **8/8 passed** | | Visual fixes applied |
| 17, 18 | **26/26 passed** (full suite, after the visual and performance fixes) | | |
| After the landing redesign, run A | 6 passed, 4 failed, 16 did not run | Google Fonts requests stalled page load | Fonts self-hosted (FR-23) |
| Run B | 18 passed, 1 failed, 7 did not run | Test 11 assumed an uncapped job list | Test made data-independent (FR-24) |
| Run C | **26/26 passed** (4.2 min) | | |

No test was skipped, retried automatically, or weakened to hide a product failure. Every selector change targeted the same element more precisely.

## Not covered end to end

- HTTP 409 (delete conflict) and 429 (benchmark queue full) are covered by unit tests and the backend WebMvc/integration suites, not by a browser journey. Provoking them deterministically against a live server would need test-only hooks.
- Light-theme visuals were checked only through journey 16 (toggle + persistence). The responsive sweep ran in the dark theme.
- Browsers other than Chrome were not run.
