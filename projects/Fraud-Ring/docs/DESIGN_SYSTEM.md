# Design System & UI/UX Architecture — FRAUD / RING

**Product Identity:** `FRAUD / RING` — Connectivity Investigation Platform  
**Visual Direction:** Editorial Technology & Dark Investigative Workstation (Obsidian Dark primary + optional Archival Light theme)  
**Implementation Status:** Implemented in Phase 5 (`frontend/src/styles/_tokens.scss`, `_ui.scss`, `lucide-angular`, custom SVG assets, 9-section public landing page, and 10 workstation routes).

---

## 1. Design Principles & Non-Negotiables

1. **Epistemic Neutrality:** Every screen, graph caption, and report states clearly that *structural graph connectivity does not establish fraud, criminal activity, or guilt*.
2. **Editorial Dark Craft:** Obsidian foundation (`#090A0B`), deep graphite panels (`#111315`), elevated controls (`#191C1F`), and crisp `1px` structural borders (`#292D31`), complemented by an optional Archival Light mode (`#F6F4EE` / `#FFFFFF`).
3. **Restrained Electric Lime Accent:** High-contrast electric lime (`#C8FF2E` dark / `#3B6E00` light) reserved exclusively for primary actions, active route indicators, selected graph vertices, and key highlights — never rainbow clutter or gratuitous gradients.
4. **Zero Fabricated Metrics:** All workstation views bind exclusively to live `/api/v1` endpoints, rendering explicit loading skeletons, empty states, or `"Backend API Unreachable"` recovery panels with zero mock numbers. The landing page Cytoscape showcase is explicitly labelled as an *Illustrative Deterministic Sample*.
5. **Tabular Monospace Precision:** Every metric, vertex ID, timing (`ns`/`ms`), Big-O label, and SHA-256 checksum uses `IBM Plex Mono` with `font-variant-numeric: tabular-nums`.
6. **Zero Emoji Navigation:** Consistent `lucide-angular` vector icons (`1.5px` stroke width) with accessible labels and tooltips.

---

## 2. Implemented Design Tokens (`frontend/src/styles/_tokens.scss`)

### 2.1 Color System (Obsidian Dark Primary & Archival Light Optional)

| Token | Obsidian Dark (`[data-theme="dark"]`) | Archival Light (`[data-theme="light"]`) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-obsidian` | `#090A0B` | `#F6F4EE` | Root canvas & page backdrop |
| `--bg-graphite` | `#111315` | `#FFFFFF` | Sidebar, primary panels, tables |
| `--bg-elevated` | `#191C1F` | `#EFECE4` | Raised controls, inputs, hover surfaces |
| `--bg-inset` | `#0D0F11` | `#EAE6DC` | Form inputs, graph canvas backdrop, code blocks |
| `--border-default` | `#292D31` | `#D7D2C6` | Primary `1px` panel and control borders |
| `--border-hairline` | `#1D2024` | `#E4E0D6` | Table rows and subtle structural dividers |
| `--text-primary` | `#F3F1EA` | `#141517` | Headings, metric figures, active items |
| `--text-secondary` | `#969A9D` | `#525860` | Body copy, descriptions, table subtitles |
| `--text-muted` | `#656A6E` | `#747A82` | Eyebrow labels, timestamps, muted ticks |
| `--accent` | `#C8FF2E` | `#3B6E00` | Primary CTA fill, active indicator, selected node |
| `--accent-on` | `#090A0B` | `#FFFFFF` | Text/icon color placed on `--accent` fill |
| `--semantic-success` | `#34D399` | `#157A52` | Verified invariants, positive trust edges, `READY` |
| `--semantic-warning` | `#F59E0B` | `#A16207` | Projection notices, comparability warnings, duplicates |
| `--semantic-danger` | `#F87171` | `#B91C1C` | Rejected rows, negative trust edges, errors |
| `--semantic-info` | `#60A5FA` | `#1D4ED8` | Projection badges, secondary info |

### 2.2 Typography System

- **Editorial Display (Landing):** `'Instrument Serif', Georgia, serif`
- **Product UI Sans:** `'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif`
- **Technical Monospace:** `'IBM Plex Mono', ui-monospace, monospace` (`tabular-nums`)

### 2.3 Navigation & Route Architecture

- **Public Landing Page (`/`):** 9 editorial sections (Sticky Navigation, Animated Canvas Hero, 6-Step Workflow Statement, Asymmetric Capabilities Bento, Interactive Conceptual DFS/BFS/DSU Stepper, Illustrative Cytoscape Showcase, Methodology & Epistemic Integrity, Closing CTA, Provenance Footer).
- **Investigative Workstation (`/app/*` — 10 Lazy Routes):**
  1. `/app/overview` — Workspace Overview
  2. `/app/datasets` — Datasets (Registry, Provenance, Quality, Synthetic Generator, 3-Step Streaming Import Wizard)
  3. `/app/explorer` — Graph Explorer (Flagship Cytoscape.js Canvas + Bounded Queries + Inspector)
  4. `/app/algorithm-lab` — Algorithm Lab (DFS, BFS, DSU, Baseline, Cross-Algorithm Equivalence, Untimed Small-Graph Trace)
  5. `/app/incremental` — Incremental Connectivity (Canonical A-B-C-D Sandbox + Dataset Stream + Rebuild Cost Chart)
  6. `/app/benchmarks` — Benchmark Center (HTTP 202 Async Submission, Status Polling, ECharts, Comparability Warnings, CSV Export)
  7. `/app/analytics` — Analytics & Insights (ECharts Distribution, Scaling & Memory Curves, Incremental History)
  8. `/app/reports` — Analytical Reports (Compile, Preview & Download Checksummed MD/HTML/JSON/CSV)
  9. `/app/system` — System Environment (Live JVM, OS, PostgreSQL, ThreadMXBean & Guardrail Telemetry)
  10. `/app/settings` — Settings (Obsidian Dark / Archival Light Theme, Reduced Motion, API Probe, Attribution Ledger)
  - Left: Screen title + active dataset breadcrumb selector (persists currently investigated dataset across Graph Explorer, Algorithm Lab, and Analytics).
  - Right: Epistemic notice pill (hover tooltip explaining connectivity ≠ guilt) + quick primary action button scoped to the active route.
- **Main Content Area:** Max width `1440px` centered with `24px` padding (`Graph Explorer` uses full-bleed `calc(100vh - 48px)` split workspace with zero wasted scroll).

### 3.2 Mobile & Tablet Layout (`< 1024px`)
- Sidebar collapses into a slide-over drawer triggered by a compact top header menu button (`48px` height) plus a clean bottom bar for the 4 most-used investigative routes (`Overview`, `Datasets`, `Explorer`, `Lab`) with `More` opening the full 9-item navigation drawer.
- Multi-column split views stack vertically; Graph Explorer moves the Node/Component Inspector into a bottom slide-up sheet.

---

## 4. Core User Journeys

1. **Public Dataset Acquisition & Audit Journey:** `Datasets` → Upload CSV/TSV/JSONL → Inspect detected columns & SHA-256 → Map source/target/edge-type columns → Review validation report (accepted/rejected/duplicates/transparent quality score) → Commit → Explore in `Graph Explorer`.
2. **Deterministic Synthetic Benchmark Journey:** `Datasets` → Generate Synthetic Graph (set seed, $|V|$, $|E|$, topology, isolated %, duplicate %) → `Algorithm Lab` (compare DFS/BFS/DSU & verify 100% partition equivalence) → `Benchmark Center` (run multi-size warmed-up repetitions) → `Analytics` & `Reports` (inspect scaling curves & export raw CSV / Markdown report).
3. **Interactive Connectivity Investigation Journey:** `Graph Explorer` → Load top components or search by node ID → Click vertex to highlight entire connected component & 1-hop neighbors → Inspect degree, directionality, and source label → Switch to `Incremental` to step through edge insertions and observe DSU vs. DFS/BFS rebuild cost.

---

## 5. Representative Screen Blueprints (All 9 Screens)

### 5.1 Overview Dashboard (`/overview`)
- **Row 1 — 6 Compact KPI Tiles (horizontal grid):** Total Datasets, Total Vertices ($|V|$), Total Edges ($|E|$), Verified Components, Largest Component, Latest Benchmark Status. Each tile carries an inline `(i)` definition tooltip.
- **Row 2 — 2-Column Split (65% / 35%):**
  - Left: **Component-Size Distribution** ECharts bar/log-bucket chart for the active/selected dataset (or clean empty state if none analyzed yet).
  - Right: **Recent Activity Feed** (chronological persisted imports, algorithm comparisons, benchmark runs with status badges and click-through links).
- **Row 3 — Active Dataset Provenance Strip:** Source, origin badge (`PUBLIC_RESEARCH` / `SYNTHETIC` / `USER_IMPORTED`), licence, graph profile, directionality, and quick links to Explorer & Lab.

### 5.2 Datasets Workspace (`/datasets`)
- **Header Controls:** Search input, filter pills (`All`, `Public Research`, `Synthetic`, `User Imported`), `Import Dataset` button, `Generate Synthetic` button.
- **Catalogue Table:** Name + Origin Badge, Graph Profile, Directionality, $|V|$, $|E|$, Isolated %, Quality Score (with hover formula breakdown), Status, Actions (`Inspect`, `Explore`, `Delete`).
- **Detail Slide-Over / Tabbed Drawer:**
  - *Provenance & Licence:* Publisher, Source URL, Attribution, Checksum, Transformation Description.
  - *Quality Audit:* Completeness, Validity, Uniqueness sub-scores + exact formula + paginated `import_errors` table.
  - *Topology Preview:* Bounded sample preview.
- **Import Wizard Modal / Dedicated Route (`/datasets/import`):** 5-step horizontal stepper (`1. Upload & Inspect` → `2. Column Mapping` → `3. Provenance & Profile` → `4. Validation & Quality Preview` → `5. Commit`).
- **Synthetic Generator Modal / Panel:** Live mathematical feasibility feedback (e.g., max edges for simple undirected graph $\binom{V}{2}$, minimum edges for single connected component $V-1$), topology selector (all 8 topologies), seed input with "Reproduce Seed" button.

### 5.3 Graph Explorer (`/explorer`) — Full-Bleed Workstation
- **Left Control Rail (`260px`):**
  - Dataset selector + Profile/Directionality badge.
  - View mode switcher: `Top Components`, `Specific Component`, `Node Neighborhood`, `Isolated Vertices`, `Bounded Sample`.
  - Node ID autocomplete search.
  - Relationship type multi-filter checkboxes.
  - Layout selector (`cose`, `concentric`, `breadthfirst`, `circle`, `grid`).
  - Cap indicator: `Showing 250 / 10,000 vertices (algorithms always execute on 100% of dataset)`.
- **Center Canvas (Cytoscape.js, `#0A0C10` subtle dot-grid background):**
  - Floating bottom-left minimal toolbar: Zoom In, Zoom Out, Fit to View, Reset Highlight, Toggle Edge Labels, Toggle Isolated Nodes.
  - Floating top-left subtle legend (Selected Node, Same Component, Direct Neighbor, Edge Directionality).
- **Right Inspector Drawer (`300px`):**
  - Selected Node/Edge details (external ID, node type, degree/in-degree/out-degree, component rank & size, original source label if present, actions: `Highlight Component`, `Expand 1-Hop Neighborhood`).
  - Component Directory tab: sortable list of components by size to jump directly into any connected group.

#### Cytoscape.js Visual Style
- Default node: `#1E293B` fill, `1.5px` `#475569` border, size scaled subtly by $\log_2(\text{degree} + 1)$.
- Selected node: `#38BDF8` fill, `2px` `#E0F2FE` border.
- Same-component highlight: `#0284C7` fill, `#38BDF8` border; non-component nodes dimmed to `opacity: 0.18`.
- Direct neighbor highlight: `#34D399` border ring.
- Edges: `1px` `#334155` (directed datasets show crisp subtle chevron arrows; undirected datasets show clean straight segments).

### 5.4 Algorithm Laboratory (`/algorithm-lab`)
- **Top Control Strip:** Dataset picker, Algorithm selector (`DFS`, `BFS`, `DSU`, `Baseline [≤5k]`, or `Compare All`), `Run Execution` button.
- **Comparison Summary Grid:** Side-by-side table showing `DB Load Time`, `Graph Build Time`, `Algorithm Exec Time`, `Visited Vertices`, `Examined Edges`, `DSU Find/Union/Redundant Ops`, `Components Found`, and `Partition Equivalence Badge` (green check when all algorithms produce identical normalized vertex sets).
- **Interactive Step-by-Step Trace Panel (auto-enabled for small datasets $|V| \le 100$):**
  - Explicit banner: *"Visual trace runs separately from timed execution so animations never contaminate timings."*
  - Playback controls (`Step Back`, `Play/Pause`, `Step Forward`, `Speed`, `Reset`).
  - Synchronized mini-graph canvas + live data structure panel:
    - **DFS:** Explicit traversal `Stack` top-to-bottom + visited set.
    - **BFS:** Explicit FIFO `Queue` front-to-back + visited set.
    - **DSU:** Live `parent[]` & `size[]` table + highlighted path-compression & union events.

### 5.5 Incremental Connectivity (`/incremental`)
- **Mode Switcher:** `Interactive Sandbox` (preloaded with the classic 4-node `A, B, C, D` + `A-B`, `B-C`, `A-C`, `C-D` demonstration plus custom vertex/edge editor) and `Dataset Edge-Stream Benchmark`.
- **Interactive Split View:**
  - Left: Step timeline table showing each added edge, resulting component count, DSU action (`MERGED` vs `REDUNDANT — ALREADY CONNECTED`), and per-step timing (`DSU Incremental` vs `DFS Rebuild` vs `BFS Rebuild`).
  - Right: Synchronized Cytoscape.js replay canvas + cumulative cost ECharts line chart.
- **Explicit Academic Callout Banner:** Explains why DSU excels for dynamic edge insertions ($O(\alpha(V))$) but does not natively support arbitrary edge deletions (requiring graph rebuild or specialized offline/dynamic-tree structures).

### 5.6 Benchmark Center (`/benchmarks`)
- **Experiment Builder Panel:** Select one or more datasets (e.g., 100 / 1k / 10k / 50k / 100k vertices), select algorithms, configure warmup rounds (default 3) & measured repetitions (default 10), toggle strict per-run correctness validation, view live **Hardware & Software Context Badge** (`CPU`, `RAM`, `OS`, `Java 21`, `LOCAL` vs `RAILWAY`).
- **Execution Queue & Progress Bar:** Polls `GET /api/v1/benchmarks/{id}/status` after `202 Accepted`; cleanly displays `QUEUED`, `RUNNING`, `COMPLETED`, `INTERRUPTED`.
- **Results & Comparability Workspace:**
  - Automatic yellow warning strip when comparing experiments with mismatched hardware tags, topologies, or repetition counts.
  - Statistical summary table (Median, IQR, Min, Max, P95, Allocated Bytes + Measurement Method).
  - ECharts scaling chart (Input Size vs. Median Execution Time; toggle linear/log scale) + Raw Per-Repetition table + `Export Raw CSV` button.

### 5.7 Analytics & Insights (`/analytics`)
- All visualizations strictly driven by persisted PostgreSQL experiments:
  1. **Component-Size Distribution** (log-binned histogram) + analytical takeaway paragraph.
  2. **Largest Connected Component & Isolated-Node Ratio** across datasets.
  3. **Algorithm Execution Time Scaling** (DFS vs BFS vs DSU vs Baseline).
  4. **Memory Footprint & Allocation Comparison** (clearly annotated with `ThreadMXBean` / JMH `gc.alloc.rate.norm` methodology).
  5. **Incremental DSU vs. Graph Recomputation Cost Curve**.
- Every chart card includes a structured **"Interpretation"** footer explaining what the measured evidence shows and noting any caveats (e.g., undirected projection applied to directed source graph).

### 5.8 Reports (`/reports`)
- **Report Builder:** Choose report type (`Comprehensive`, `Dataset Profile`, `Algorithm Analysis`, `Benchmark Report`, `Incremental Study`), scope dataset/experiment, select export format (`Markdown`, `HTML`, `JSON`, `CSV`).
- **Live Document Preview:** Clean dark typographic reader preview displaying generated tables, hardware context, correctness verification status, and narrative analytical commentary derived strictly from persisted metrics.
- **Saved Reports Archive:** Searchable history with SHA-256 hash and one-click download.

### 5.9 Settings & System Inspector (`/settings`)
- Read-only **Runtime Environment Inspector**: CPU model/cores, total/JVM RAM, OS, Java version, JVM flags, Spring Boot version, PostgreSQL version, deployment target (`LOCAL` vs `RAILWAY`).
- **Platform Guardrails Display:** Max upload file size, Graph Explorer node/edge caps, Benchmark concurrency limit (1 active suite to avoid CPU contention), Baseline max vertex guardrail (`5,000`).
- **Dataset Licensing & Attribution Ledger:** Consolidated reference table of all imported public research datasets and their licences/attributions.
