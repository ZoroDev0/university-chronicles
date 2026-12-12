# Performance report

Date: 2026-12-12. Single machine (Windows 11, 12 logical CPUs, Chrome stable), API and PostgreSQL 16 local. These are single-run local measurements: use them for orders of magnitude and regressions, not as benchmarks of record. The algorithm figures in the app's own Benchmark Center are the reproducible measurements.

## 1. Bundle (production build, `npm run build`)

| Chunk | Raw | Est. transfer (gzip) | Loaded |
| --- | --- | --- | --- |
| **Initial total** (runtime, Angular, router, shell services, styles) | 336.8 kB | **96.4 kB** | Always |
| ECharts (modular `echarts/core`) | 606.1 kB | 172.8 kB | Lazily, by chart screens only |
| Cytoscape canvas | 458.6 kB | 123.6 kB | Lazily: Explorer, Incremental, and the landing showcase only after it scrolls into view |
| Landing page | 57.9 kB | 14.7 kB | `/` |
| GSAP ScrollTrigger | 43.7 kB | 16.4 kB | Dynamic import on landing, after first paint |
| Largest feature routes (imports, datasets, explorer, algorithm lab) | 29–37 kB each | 8–9 kB each | Per route |

Every workstation route is lazily loaded. ECharts and Cytoscape never enter the initial bundle.

### Change made during this pass: Cytoscape off the landing critical path (FR-13)

`viewChild(CytoscapeGraphComponent)` in the landing component referenced the canvas class eagerly. That silently disabled `@defer (on viewport)`, so the landing page downloaded the Cytoscape chunk on first load. A template-reference query with a type-only import restores the deferral. The built landing chunk now reaches the canvas only through the defer block's dynamic `import()`.

JS bytes for a cold landing load, measured through the production `ng serve` (served bytes are not gzip-compressed there, so absolute values exceed real deployment transfer; the relative change is what matters):

| | Before | After |
| --- | --- | --- |
| Landing JS bytes (desktop) | 5,657 kB | 3,020 kB (−47 %) |

## 2. Page-load timings (production build, cold context, 1440 × 900 unless noted)

Measured with the Navigation Timing, Paint Timing, LCP and layout-shift APIs from a Playwright-driven Chrome.

| Page | TTFB | FCP | LCP | DOMContentLoaded | load | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Landing `/` | 49 ms | 272 ms | 412 ms | 184 ms | 641 ms | 0.076 |
| Landing `/` at 390 × 844 | 5 ms | 36 ms | 224 ms | 97 ms | 456 ms | 0.015 |
| Overview | 8 ms | 48 ms | 480 ms | 91 ms | 149 ms | 0.001 |
| Datasets | 9 ms | 48 ms | 272 ms | 96 ms | 197 ms | 0.001 |
| Analytics | 6 ms | 48 ms | 472 ms | 87 ms | 444 ms | 0.018 |
| Graph explorer | 6 ms | 40 ms | 316 ms | 82 ms | 1,497 ms | 0.002 |

All LCP values are under 0.5 s and all CLS values are under the 0.1 "good" threshold. The landing hero has the largest shift (0.076), from the web-font swap of the display serif. The explorer's later `load` is the Cytoscape chunk plus the first graph view; its LCP is unaffected.

The branded boot loader in `index.html` advances only on real lifecycle events: "Loading workspace" once the app has bootstrapped, "Establishing connection" when the shell starts its API checks, and "Preparing investigation environment" once they settle. It adds no artificial delay. With `prefers-reduced-motion` its animations are disabled and the graph is drawn statically.

## 3. Graph explorer at the server's hard cap

Dataset: seeded synthetic graph, **20,000 vertices / 40,400 edges** (40 clusters, 2 % isolated, seed 11), generated through `POST /api/v1/datasets/generate` in 3.9 s, including persistence.

| Step | Measurement |
| --- | --- |
| `GET …/graph/subgraph?mode=SAMPLE&maxNodes=1500&maxEdges=3000` | HTTP 200; response received **58–70 ms** after the click |
| View rendered (1,500 V / 1,156 E, caption shown) | **≈ 2.5 s** after the click, including the layout. Above 700 nodes the canvas switches from force-directed `cose` (O(n²) per iteration) to `concentric`, and edges are hidden while panning above 500 nodes. |
| Idle frame cadence after render | 144 fps (display-limited) |

The explorer never asks for more than the server's hard caps (1,500 nodes / 3,000 edges; neighbourhoods ≤ 500 nodes, depth ≤ 3), so the browser cost is bounded whatever the dataset size.

## 4. Algorithms on the same 20,000-vertex dataset (`POST /api/v1/algorithms/compare`)

Timing anatomy as reported by the API. Database load and graph build are measured separately from algorithm time and are never folded into it.

| Stage | Time |
| --- | --- |
| Database load | 29.3 ms |
| Graph build | 15.4 ms |
| DFS | 0.89 ms, 80,000 edge examinations |
| BFS | 0.84 ms, 80,000 edge examinations |
| DSU (path compression + union by size) | 0.40 ms, 100,800 finds, 40,400 unions (19,560 merging, 20,840 redundant) |

All three produced the identical partition: 440 components, largest 490, 400 isolated. Every validation check passed (each vertex in exactly one component, edge endpoints share a component, components internally reachable, isolated vertices are singletons).

These are single cold runs. Use the Benchmark Center (warm-up + repetitions, median/IQR) for comparable numbers.

## 5. Runtime behaviour reviewed

| Area | Status |
| --- | --- |
| Request cancellation | Latest-wins `RequestState` aborts superseded HTTP requests (search, filters, explorer views, pagination) |
| Polling | Benchmark polling pauses in hidden tabs and never overlaps (`exhaustMap`) |
| Cytoscape and ECharts | Both run outside the Angular zone; resize observers, layouts and animations torn down on destroy (FR-10) |
| GSAP | Landing timelines live in a `gsap.context` reverted on destroy; the hero graph pauses off-screen (IntersectionObserver); reduced motion gives static states |
| Backend paging | Dataset list size clamped to 100; node search pages ≤ 200; component and member lists paged; subgraphs capped |

## 6. Not measured

- Long-task counts: the observer was not registered before navigation, so the earlier `longTasks: 0` reading is not valid and is not reported.
- Throttled network or CPU profiles (e.g. "Slow 4G") and Lighthouse scores were not run.
- Backend load or concurrency testing was not run. JMH micro-benchmarks exist in `backend/benchmarks-jmh` but were only built, not executed, in this pass.
