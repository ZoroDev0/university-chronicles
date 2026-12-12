# Benchmark package: Case Study 112

This folder holds the benchmark package for the case study. It contains the raw measurements, a results table, five charts and their interpretation, and the two scripts that regenerate all of it from scratch. The full discussion is in the [analytical report](../../docs/case-study/analytical-report.md).

| File | Contents |
|---|---|
| [`run_case_study.py`](run_case_study.py) | Generates every dataset through the API (seeded, synthetic), runs the benchmarks and incremental simulations, and writes `results/`. Standard library only. |
| [`make_charts.py`](make_charts.py) | Turns `results/` into the SVG charts in `charts/`. Standard library only. |
| [`results/raw_runs.csv`](results/raw_runs.csv) | 832 runs (640 measured, 192 warm-up). Each has time, component count, operation counts, memory and a correctness flag. |
| [`results/summary.csv`](results/summary.csv) | One row per dataset and algorithm: median, IQR, min, p95, max, memory, component statistics, DB-load and graph-build time. |
| [`results/incremental_steps.csv`](results/incremental_steps.csv) | 1 012 arriving-link steps: DSU step time compared with a full DFS and BFS rebuild after each link. |
| [`results/run_manifest.json`](results/run_manifest.json) | Environment metadata, experiment IDs, component-size distributions and incremental totals. |
| [`charts/`](charts) | `01-scaling`, `02-stress`, `03-baseline`, `04-incremental` and `05-component-sizes`, as `.svg` and `.png` |

## Reproduce

```bash
# The API must be running on :8080 (see docs/development/local-development.md)
python benchmarks/case-study/run_case_study.py          # a few minutes; --quick for a smoke run
python benchmarks/case-study/make_charts.py
```

Every dataset is generated from seed `112`, so the inputs are identical on every machine. Timings are not: they belong to the machine below.

## Environment (recorded by the API with every result)

| | |
|---|---|
| CPU | 12th Gen Intel Core i5-12450HX, 8 cores / 12 threads |
| Memory | 23.7 GiB physical; JVM maximum heap 5.9 GiB (default ergonomics, no JVM flags) |
| Software | Windows 11; OpenJDK 21.0.12.1 (Microsoft build), HotSpot Server VM; Spring Boot 3.4.5; PostgreSQL 16.0 |
| Harness | One benchmark worker, so jobs never overlap. 3 warm-up runs (discarded) and 10 measured runs per algorithm. The partition is validated against invariants I1–I4 after **every** run. Only the algorithm is timed; DB load and graph build are reported separately. |
| Date | 12 December 2026 |

## Methodology

- **Scaling series.** `MIXED_REALISTIC` topology at |V| = 1k, 2k, 5k, 10k, 20k, 50k, 100k and 200k, with |E| ≈ 2|V|, 5 % isolated accounts and 2 % duplicate links. DFS, BFS and DSU run at every size. The baseline runs only where |V| ≤ 5 000.
- **Stress series.** Fixed |V| = 20 000 across seven topologies: long chain, star, one large component, many clusters, sparse random, all isolated, and dense. The dense graph has |V| = 2 000 and contains 25 % of all possible pairs, or 499 750 links.
- **Baseline series.** One large component at |V| = 1k, 2k and 5k is the input that **stresses** the baseline. All-isolated at |V| = 2k is the input that **favours** it.
- **Incremental series.** 500 arriving links replayed on the 1k and 5k datasets, plus a hand-designed 12-link sequence. That sequence contains a duplicate link, cycle-closing links, joining links and an account that stays isolated. After each link, the DSU update is timed against a full DFS rebuild and a full BFS rebuild, and the partitions are compared.
- **Summary statistic.** The median of 10 measured runs, which is robust to occasional outliers (one DFS run at 200k took 46.9 ms against a 4.6 ms median; its cause was not recorded). The IQR and p95 are reported next to it.

## Results table (median of 10 measured runs, milliseconds)

### Scaling (`MIXED_REALISTIC`, |E| ≈ 2|V|)

| \|V\| | \|E\| | Components | Largest | DFS | BFS | DSU | Baseline | DSU memory\* | DB load | Graph build | Correct |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|:-:|
| 1 000 | 2 000 | 72 | 95 | 0.009 | 0.008 | 0.010 | 0.617 | 12 KB | 6.0 | 0.3 | 40/40 |
| 2 000 | 4 000 | 142 | 190 | 0.043 | 0.032 | 0.028 | 1.360 | 24 KB | 6.0 | 0.7 | 40/40 |
| 5 000 | 10 000 | 352 | 475 | 0.084 | 0.080 | 0.051 | 4.457 | 60 KB | 10.9 | 2.8 | 40/40 |
| 10 000 | 20 000 | 702 | 950 | 0.195 | 0.179 | 0.105 | n/a | 120 KB | 23.9 | 4.1 | 30/30 |
| 20 000 | 40 000 | 1 402 | 1 900 | 0.385 | 0.361 | 0.217 | n/a | 240 KB | 47.4 | 10.0 | 30/30 |
| 50 000 | 100 000 | 3 502 | 4 750 | 1.018 | 0.981 | 0.571 | n/a | 600 KB | 149.0 | 42.7 | 30/30 |
| 100 000 | 200 000 | 7 002 | 9 500 | 2.291 | 2.190 | 1.540 | n/a | 1.2 MB | 250.3 | 122.7 | 30/30 |
| 200 000 | 400 000 | 14 002 | 19 000 | 4.577 | 3.943 | 3.151 | n/a | 2.4 MB | 377.4 | 182.8 | 30/30 |

\* The estimated auxiliary structure is `parent[]` plus `size[]`, which is 12 bytes per vertex. DFS and BFS need 13 bytes per vertex. The JVM's measured allocation per run, including the result object, is in `summary.csv`. The baseline column reads n/a above |V| = 5 000 because the baseline is guarded there by design.

### Stress topologies (|V| = 20 000; dense graph |V| = 2 000)

| Topology | \|E\| | Components | DFS | BFS | DSU | DSU redundant unions | Winner |
|---|---:|---:|---:|---:|---:|---:|---|
| Long chain | 19 999 | 1 | 0.128 | **0.113** | 0.117 | 0 | tie |
| Star | 19 999 | 1 | 0.128 | **0.104** | 0.109 | 0 | tie |
| One large component | 40 000 | 1 | 0.579 | 0.495 | **0.178** | 20 001 | DSU, 2.8× |
| Many clusters (400 × 50) | 40 000 | 400 | 0.473 | 0.423 | **0.213** | 20 400 | DSU, 2.0× |
| Sparse random | 20 000 | 3 261 | 0.535 | **0.459** | 0.523 | 3 261 | BFS, 1.1× |
| All isolated | 0 | 20 000 | 0.099 | 0.088 | **0.031** | 0 | DSU, 2.9× |
| Dense (25 % of pairs) | 499 750 | 1 | 0.558 | **0.501** | 1.544 | 497 751 | BFS, 3.1× |

### Baseline: stressing and favouring inputs

| Input | \|V\| | DFS | BFS | DSU | Baseline | Baseline ÷ DSU |
|---|---:|---:|---:|---:|---:|---:|
| One component | 1 000 | 0.010 | 0.008 | 0.008 | 20.74 | 2 500× |
| One component | 2 000 | 0.054 | 0.058 | 0.042 | 87.13 | 2 080× |
| One component | 5 000 | 0.114 | 0.108 | 0.044 | 566.99 | 12 940× |
| All isolated (favours baseline) | 2 000 | 0.008 | 0.013 | 0.003 | 0.057 | 17× |

### Update cost as links arrive

| Sequence | Links | Components | Merges / redundant | DSU total | DFS rebuild total | BFS rebuild total | DSU per link | Rebuild per link | All steps equivalent |
|---|---:|---|---|---:|---:|---:|---:|---:|:-:|
| scale-1000 replay | 500 | 1 000 → 500 | 500 / 0 | 0.127 ms | 58.0 ms | 46.5 ms | 0.25 µs | 116 µs | yes |
| scale-5000 replay | 500 | 5 000 → 4 500 | 500 / 0 | 0.387 ms | 212.9 ms | 211.6 ms | 0.77 µs | 426 µs | yes |
| Designed (12 links) | 12 | 10 → 2 | 8 / 4 | 2.3 µs | 54.5 µs | 17.7 µs | 0.19 µs | 4.5 µs | yes |

**Correctness.** 832 of 832 runs passed partition validation, and every incremental step produced the same partition under DSU, DFS and BFS.

## Charts and interpretation

![Scaling](charts/01-scaling.svg)

**1. Scaling.** On log–log axes all three linear methods run almost parallel with a slope a little above 1. Their operation counts grow exactly in proportion to the input, as `Θ(V+E)` predicts. DSU is the fastest from 2 000 vertices up, at 1.1–1.7× faster than BFS. The reason is that it never builds or walks an adjacency list: it reads the link arrays once, in order. Time grows faster than the counts, 300–520× for 200× the input. Time per element rises from about 2.7 ns to 6.6 ns for BFS between 1k and 200k. The likely reason is that the growing working set misses the faster CPU caches more often. That is an inference, because cache counters were not recorded. The baseline sits 30–90× higher even at 1k–5k.

![Stress](charts/02-stress.svg)

**2. Stress topologies.** The winner depends on the shape of the input:
- **DSU wins** when most links are redundant (one large component, many clusters) or there are no links at all. It touches each link record once and does almost nothing per vertex.
- **On trees** (chain, star) every method does the same amount of work, and they tie.
- **On the dense graph**, DSU **loses** by 3×. It must call `find` twice for each of the 499 750 link records, and 99.6 % of those unions are redundant. DFS and BFS instead scan contiguous neighbour arrays with one boolean check per entry. That is the same `O(E)` operation count but a much cheaper operation.
- **Sparse random** is the unexpected near-tie; see the analytical report, section 5.

The dense graph is the input that **stresses the chosen method (DSU)**.

![Baseline](charts/03-baseline.svg)

**3. Baseline.** On one large component the baseline grows by 4.2× from 1k to 2k and by 6.5× from 2k to 5k. That is quadratic behaviour (a 2.5× size increase predicts 6.25×), and at 5k it is about 13 000× slower than DSU. On the all-isolated input every reachability search stops after one vertex. The baseline's cost collapses to the `O(V²)` reset of its `seen` array, a fast memory fill, and it comes within 17× of DSU. Isolated vertices are therefore the input that **favours the baseline**. Even there, it never wins.

![Incremental](charts/04-incremental.svg)

**4. Update cost.** Keeping the answer current with DSU costs about 0.8 µs per arriving link at |V| = 5 000. Rebuilding after every link costs about 426 µs, roughly 550× more, and the gap grows with |V|, because a rebuild is `Θ(V+E)` while a union is `O(α(V))`. The rebuild figure includes reconstructing the adjacency list, which a real rebuild must also do when the link set changes.

![Component sizes](charts/05-component-sizes.svg)

**5. Component sizes.** The `MIXED_REALISTIC` generator produces three size classes: 10 000 isolated accounts, 4 000 small clusters of 38, and two giant components of 19 000. That makes it a good correctness workload, because singletons, mid-size and giant components all appear. It is **not** a realistic size distribution: real association graphs usually have a heavy tail. The report treats this as a limitation of the synthetic data.
