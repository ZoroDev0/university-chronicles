# FRAUD / RING design system

The current specification for the landing page and the workstation, as implemented in `frontend/src/styles/_tokens.scss` (tokens) and `frontend/src/styles/_ui.scss` (primitives). `docs/DESIGN_SYSTEM.md` is the earlier Phase 5 design document and was left unchanged. Where the two differ, the code and this file are current.

## 1. Principles

- **Analytical, precise, institutional.** Hierarchy comes from type, spacing and thin rules, not from colour or shadows.
- **One accent.** Lime `#C8FF2E` (dark theme) marks the single primary action, the active state and focus. It is never decoration, never a chart series, never a status.
- **Real data only.** Empty states explain what is missing and link to the action that creates it. There are no placeholder numbers, fake metrics or mock fallbacks.
- **Connectivity is not guilt.** Every analytical screen carries the interpretation boundary: connected components are a structural signal, never proof of fraud.
- **No AI-themed UI.** No chat panels, glow cards, gradients-as-content or "intelligence" scores.

## 2. Colour tokens

Two selected themes, each validated on its own surface (not an automatic inversion). The `data-theme` attribute is set on `<html>` and persisted in `localStorage`.

| Role | Token | Dark | Light |
| --- | --- | --- | --- |
| Page | `--bg` / `--bg-sunken` | `#0A0B0C` / `#070809` | `#F4F2EC` / `#EBE8E0` |
| Surfaces | `--surface-1/2/3` | `#111315` `#16191C` `#1D2125` | `#FBFAF7` `#F1EFE8` `#E7E3DA` |
| Rules | `--line-faint` / `--line` / `--line-strong` | `#1A1D21` `#24282D` `#353B42` | `#E8E5DD` `#DAD6CC` `#BDB7AA` |
| Text | `--ink` / `--ink-2` / `--ink-3` | `#EEEBE3` `#A3A6A8` `#6F7377` | `#141517` `#4D5257` `#747A80` |
| Accent | `--accent` / `--accent-strong` / `--accent-ink` | `#C8FF2E` `#D9FF6B` `#0A0B0C` | `#3F6212` `#4D7C0F` `#F8FAF1` |
| Focus | `--focus-ring` | `#C8FF2E` | `#3F6212` |
| Status | `--ok` `--warn` `--bad` `--info` (+ `-wash`) | `#3DDC97` `#F0B445` `#FF7A73` `#8FB4E8` | `#047857` `#A35A00` `#B42318` `#1F5FBF` |

The brief's obsidian `#090A0B` was refined to `#0A0B0C` so the graphite surface steps stay evenly spaced. Light-theme lime would fail text contrast on paper, so the light accent is a deep olive from the same hue family.

Status colours always ship with an icon and a text label (`<app-status>`), never colour alone.

### Data series (charts and legends)

Fixed categorical order, assigned by algorithm identity, never by rank. A filter that removes a series does not repaint the others.

| Series | Token | Dark | Light |
| --- | --- | --- | --- |
| DFS | `--series-dfs` | `#338CED` | `#257DE0` |
| BFS | `--series-bfs` | `#E76624` | `#F47230` |
| DSU | `--series-dsu` | `#00A888` | `#00B894` |
| Baseline | `--series-baseline` | `#9887EF` | `#6A4CE2` |

The palette was checked with the colour validator for lightness band, chroma, colour-vision-deficiency separation of adjacent pairs, and contrast against each theme's surface. The lime accent is deliberately not a series colour.

Chart rules: one y-axis per chart (time and memory are separate charts, never a dual axis); 2 px lines; ≥ 8 px markers; recessive dashed grid (`--chart-grid`); legend top-right so it never collides with the y-axis name; a table view next to every analytical chart ("Show table"); tooltips on hover. Values and labels use text inks, never the series colour.

### Graph canvas

`--graph-node`, `--graph-node-line`, `--graph-edge`, `--graph-dot` (dot-grid backdrop). Components are coloured by component when "Colour by component" is on. Selection uses the accent ring.

## 3. Typography

| Role | Family | Use |
| --- | --- | --- |
| Display | **Instrument Serif** (`--font-display`) | Landing headlines, page titles (`h1.page-title`), large numerals on hero tiles |
| Interface | **Space Grotesk** (`--font-sans`) | Body, controls, navigation, table text |
| Data | **IBM Plex Mono** (`--font-mono`) | IDs, counts, timings, labels (`.label`: uppercase, tracked), chart axes |

Scale (`--fs-*`): 10.5 · 11.5 · 12.5 · 13.5 · 15 · 18 · 24 · 32 px for the workstation. Landing headlines use `clamp()` up to the hero size. Numbers in tables use tabular figures and right alignment (`.num`).

Fonts are self-hosted (`public/assets/fonts`, declared in `styles/_fonts.scss`) and use `font-display: swap`, with system fallbacks for each family.

## 4. Space, shape, motion

| Token | Values |
| --- | --- |
| Spacing `--sp-*` | 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 96 px |
| Radius `--r-1/2/3` | 2 · 4 · 6 px. Deliberately small: precise, not bubbly |
| Control heights `--h-sm/md/lg` | 28 · 34 · 42 px |
| Shell | sidebar 248 px (collapsed 60 px), top bar 52 px, content max 1560 px |
| Easing | `--ease-out` `cubic-bezier(.16,1,.3,1)`, `--ease-in-out` `cubic-bezier(.65,0,.35,1)` |
| Durations | `--dur-1/2/3` 120 · 220 · 420 ms. All become 0 ms under `prefers-reduced-motion` or the in-app "Reduce motion" setting |

Motion is transform/opacity only. GSAP (with ScrollTrigger, dynamically imported) drives the landing reveals and the hero BFS traversal inside a `gsap.context` that is reverted on destroy. There is no scroll-jacking and no smooth-scroll library.

## 5. Layout and breakpoints

| Width | Behaviour |
| --- | --- |
| > 1180 px | Full shell; breadcrumb and wide-only extras visible |
| ≤ 1100 px | `.hide-md` columns hidden (e.g. Isolated, Created in the registry) |
| ≤ 900 px | Sidebar becomes an off-canvas drawer (hamburger, scrim, Escape to close); breadcrumb shows only the current page |
| ≤ 700 px | `.hide-sm` columns hidden; forms collapse to one column |
| ≤ 520 px | Breadcrumb hidden entirely; the top bar keeps the menu, dataset switcher, search and theme |

Verified at 1920, 1440, 1280, 1024, 768, 430, 390 and 360 px with no horizontal overflow on any route (see `docs/quality/end-to-end-test-report.md`). Wide tables scroll inside `.table-wrap`, never the page.

## 6. Information architecture

| Group | Routes |
| --- | --- |
| Overview | Overview |
| Data | Datasets · Imports · Data quality |
| Investigation | Graph explorer · Component analysis · Algorithm lab · Incremental |
| Experiments | Benchmark center · Benchmark history · Analytics |
| Outputs | Reports (includes downloads; the benchmark CSV export lives with its results, so there is no separate Exports page) |
| System | System status · Settings |

The active dataset is global (top-bar switcher, persisted as `fraudring.activeDatasetId`), and every investigation page states it in its context line. Ctrl K opens a palette for views and datasets.

## 7. Components

| Component | Selector / class | Notes |
| --- | --- | --- |
| Button | `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-icon`, `.btn-sm` | Only one primary per view region. Icon buttons always have an `aria-label` |
| Panel | `.panel` + `-head` / `-body` / `-foot` | Rule-separated sections, not floating cards |
| Metrics | `.metrics` > `.metric` | Shared-border grid of label (mono, uppercase) + value + note |
| Table | `.table` (`.compact`), `.table-wrap`, `.sort-btn` | Sortable headers expose `aria-sort`; row actions in `td.actions` |
| Form | `.field`, `.label`, `.input`, `.select`, `.textarea`, `.form-grid`, `.check` | Labels wrap their control; field errors come from server `fieldErrors` |
| Segmented control | `.segmented` with `role="radiogroup"` | Selected via `aria-checked="true"` / `.active` |
| Status | `<app-status>` | Icon + label + status colour |
| Problem | `<app-problem>` | Title, HTTP status, detail, field errors, request id |
| State panel | `<app-state-panel>` | Loading skeleton / empty / error with an action |
| Pager | `<app-pager>` | Range text + previous / next; disabled while loading |
| Dialog / drawer | `<app-dialog variant="dialog | drawer">` | Focus moved in, trapped, restored; Escape closes; `aria-labelledby` |
| Toast | `<app-toast-container>` | Auto-dismiss after 4.5 s, or 9 s for errors; persistent problems are shown inline with `<app-problem>` instead |
| Chart | `<app-chart [spec] [height]>` | Modular ECharts; themed from tokens; re-themes on theme switch |
| Graph canvas | `<app-graph-canvas>` | Cytoscape outside the Angular zone; zoom, fit, re-layout; teardown-safe |
| Interpretation boundary | `<app-epistemic-notice>` | Present on every analytical screen |
| Skeleton / spinner | `.skeleton`, `.spinner`, `.is-refreshing` | First load shows skeletons; refreshes dim the existing content instead of blanking it |

Icons: Lucide (`lucide-angular`) only, 13–16 px in the interface, stroke matching text ink.

## 8. Accessibility

- Visible focus ring (2 px, `--focus-ring`, offset 2 px) on every interactive element. "Skip to content" link.
- Landmarks: `complementary` sidebar ("Workstation navigation"), `banner`, `main`, breadcrumb `nav`.
- Every chart has a table alternative. Status is never colour alone. The step-trace slider is keyboard operable (arrow keys).
- Reduced motion is respected from the OS preference and from the Settings switch. The hero graph renders its final state statically.
- Text contrast: ink and ink-2 meet WCAG AA on all surfaces in both themes. Ink-3 is reserved for non-essential metadata.

## 9. Landing page

Sections: Hero ("Every connection has a structure.", supporting line, "Open Workstation" / "Explore Methodology", fact row, scroll cue), 01 Method, 02 Connectivity (directed → undirected projection), 03 Algorithms (DFS/BFS/DSU table + step visualiser), 04 Explorer (capabilities + interactive Cytoscape showcase, deferred until it scrolls into view), 05 Benchmarks (timing anatomy: load ≠ build ≠ run), 06 Data (formats, quality formula, provenance), 07 Limits (responsible interpretation), final CTA, footer.

The hero graph is a seeded, deterministic SVG (5 clusters + 4 isolated vertices = 9 components). Its caption counts (|V|, |E|, components) are computed from the drawn graph, not typed in.
