# Analytical report: fraud-ring connectivity investigation

**Case Study No. 112, Data Structures and Algorithms II.** Graph components, DSU, BFS/DFS.

Companion documents: [algorithm design](algorithm-design.md) · [benchmark package](../../benchmarks/case-study/README.md) · [project overview](../project-overview.md)

---

## Summary

An investigation team needs to group accounts that are linked by any chain of relationships, and to keep those groups current as new links arrive. We implemented three exact methods: iterative depth-first search (DFS), iterative breadth-first search (BFS) and a disjoint-set union (DSU) with path compression and union by size. We also built a deliberately naive repeated-reachability baseline, and ran a controlled benchmark of 832 runs on a recorded machine.

Five findings:

1. **All three methods do linear work and agree exactly.** From 1 000 to 200 000 accounts (400 000 links), operation counts grew exactly 200×. Median time grew 300–520×, somewhat faster than linear (section 5). Every one of 832 runs produced an identical, independently validated partition.
2. **DSU is the best default for this workload, but not on every input.** It is 1.1–1.7× faster than BFS on clustered data and 2.8× faster on one large component. On a dense graph it is 3.1× *slower*, because most of its work goes on redundant links.
3. **For links that arrive one at a time, DSU is decisive.** An update costs about 0.8 µs, against about 426 µs to rebuild the components from scratch at 5 000 accounts. That is roughly 550× less, and the gap widens with size.
4. **The baseline is unusable beyond toy sizes.** On one 5 000-account component it took 567 ms, about 13 000× slower than DSU, and its growth matched the quadratic prediction.
5. **The algorithm is not the bottleneck end to end.** At 200 000 accounts, loading from PostgreSQL (377 ms) and building the adjacency (183 ms) cost over 100× more than any algorithm (3–5 ms).

**Recommendation.** Use DSU for ingestion and incremental updates. Use BFS for neighbourhood exploration, which needs an adjacency list anyway. Keep DFS, BFS and the baseline as independent cross-checks. The main limitation is that DSU cannot delete a link. The proposed follow-up experiment is in section 9.

---

## 1. Problem, input and output

The input is a set of accounts (vertices) and a stream of recorded links (edges) between them, such as shared device, shared address or transfer. Direction is recorded but ignored, because the question is whether two accounts are associated *at all*: weak connectivity. Duplicate and reversed links collapse to one undirected edge. Self-loops are rejected and counted. Accounts with no links are kept as singleton components.

The output is a component label for every account, plus the following:
- the component count and the size of the largest component;
- the number of isolated accounts and the full size distribution;
- for each arriving link, whether it **merged** two groups or was **redundant**;
- operation counts and timing.

The constraints the system enforces are listed in the [design document §1](algorithm-design.md#1-problem-definition): up to 200 000 vertices and 1 000 000 links per generated dataset, and a baseline capped at 5 000 vertices.

The **invariants** checked after every run are:
- I1: every vertex is in exactly one component;
- I2: every edge stays inside one component;
- I3: every component is internally reachable;
- I4: isolated vertices are singletons;
- I5: all methods agree.

Two more invariants hold under insertion:
- I6: adding an edge never increases the component count;
- I7: a duplicate link changes nothing.

## 2. Methods compared

| Method | Idea | Time | Extra space |
|---|---|---|---|
| DFS | Start from each unlabelled vertex and label everything reachable, using an explicit stack | `Θ(V+E)` | `Θ(V)` |
| BFS | The same with a FIFO queue, giving hop-distance order | `Θ(V+E)` | `Θ(V)` |
| DSU | Read the links in order and union their endpoints' sets; path compression plus union by size | `O(V + M·α(V))` | `Θ(V)` |
| Baseline | For every vertex, recompute its reachable set from scratch and label it with the minimum vertex in that set | `Θ(V(V+E))` | `Θ(V)` |

DFS and BFS need an adjacency list, which is built once and timed separately. DSU reads the link arrays directly, duplicates included. The dominant operation is an adjacency-entry check for DFS and BFS (2|E| per run) and a `find` call for DSU (2 per link record plus 1 per vertex). Both counts are recorded on every run. For example, at |V| = 200 000 the DFS examined 800 000 adjacency entries, while the DSU made 1 016 000 `find` calls over 408 000 link records. That includes 8 000 duplicate link records (2 %) that DFS never sees.

## 3. Experimental design

**Environment:**
- 12th Gen Intel Core i5-12450HX (8 cores / 12 threads), 23.7 GiB RAM;
- Windows 11, OpenJDK 21.0.12.1 (HotSpot Server VM, default heap of 5.9 GiB), PostgreSQL 16.0, Spring Boot 3.4.5.

The API records this metadata with every result.

**Controls:**
- One benchmark worker, so jobs never overlap.
- 3 warm-up runs, discarded so that JIT compilation does not count, then 10 measured runs per algorithm and dataset.
- Only the algorithm is timed. DB load and adjacency build are reported in their own columns.
- All inputs come from seed 112 and can be regenerated with `run_case_study.py`.

**Summary statistic.** The median, with the IQR and p95 next to it. The median is robust to rare outliers. We saw one: a single DFS run at 200 000 vertices took 46.9 ms against a median of 4.6 ms, which pushed the p95 to 28 ms. Garbage collection or operating-system scheduling could explain it, but GC activity was not logged, so the cause is unknown.

**Series:**

| Series | Inputs | Purpose |
|---|---|---|
| Scaling | `MIXED_REALISTIC`, \|V\| = 1k → 200k, \|E\| ≈ 2\|V\|, 5 % isolated, 2 % duplicate | Growth rate; theory vs observation |
| Stress | \|V\| = 20k: chain, star, one component, 400 clusters, sparse random, all isolated; dense: \|V\| = 2k with 25 % of pairs | Which input shapes help or hurt each method |
| Baseline | One component at 1k, 2k, 5k (stresses it); all isolated at 2k (favours it) | Show the naive method's best and worst cases |
| Incremental | 500-link replays at 1k and 5k; a designed 12-link sequence | Update cost as links arrive |

## 4. Results

The full table, with min, max, memory and DB timings, is in the [benchmark package](../../benchmarks/case-study/README.md#results-table-median-of-10-measured-runs-milliseconds). Medians are in milliseconds.

| \|V\| | Approach | Runs | Median | IQR | Aux. memory | Components | Correct |
|---:|---|---:|---:|---:|---:|---:|:-:|
| 1 000 | DFS / BFS / DSU / Baseline | 10 each | 0.009 / 0.008 / 0.010 / 0.617 | ≤ 0.014 | 13 / 13 / 12 / 9 KB | 72 | 40/40 |
| 5 000 | DFS / BFS / DSU / Baseline | 10 each | 0.084 / 0.080 / 0.051 / 4.457 | ≤ 0.218 | 65 / 65 / 60 / 45 KB | 352 | 40/40 |
| 20 000 | DFS / BFS / DSU | 10 each | 0.385 / 0.361 / 0.217 | ≤ 0.029 | 260 / 260 / 240 KB | 1 402 | 30/30 |
| 200 000 | DFS / BFS / DSU | 10 each | 4.577 / 3.943 / 3.151 | ≤ 1.151 | 2.6 / 2.6 / 2.4 MB | 14 002 | 30/30 |

![Scaling](../../benchmarks/case-study/charts/01-scaling.svg)

**Reading the scaling graph.** On log–log axes a line of slope 1 means linear growth. DFS, BFS and DSU all run close to slope 1 and parallel to one another. DSU is lowest from 2 000 vertices onward. Between 1k and 2k the slope is steeper than 1 for all three. At those sizes the runs last under 50 µs, where timer resolution and residual JIT effects are a large share of the measurement, so we do not read anything into that segment. The baseline line sits 30–90× above the others.

**Component structure.** The 200 000-vertex graph splits into 14 002 components:
- 10 000 isolated accounts;
- 4 000 clusters of 38;
- 2 giant components of 19 000 each.

DSU reported 185 998 successful unions, exactly |V| minus the number of components, as it must. It also reported 222 002 redundant unions: 214 002 cycle-closing links plus 8 000 duplicate records.

## 5. Theory versus observation, and the unexpected results

| Prediction from theory | Observation | Agreement |
|---|---|---|
| DFS, BFS and DSU are linear in V + E | 200× input → 300× (DSU), 490× (BFS), 520× (DFS) | **Partly.** Linear in operation count, as the recorded counts show exactly. Time per element rises 2.5× at large sizes. |
| The baseline is quadratic | One component: 2k → 5k is 6.5× (6.25× predicted) | **Yes** |
| DSU per update is `O(α(V))`, effectively constant | 0.25 µs at 1k, 0.77 µs at 5k | **Roughly.** Same order of magnitude. The cause of the rise was not measured; each step time is near the timer's resolution. |
| DFS and BFS do the same work | BFS was faster in most runs, typically by 4–15 % | **Operation counts identical; constant factors differ** |

**Unexpected result 1: super-linear time at large sizes.** The operation counts scale exactly linearly. At 200k, DFS examined 800 000 entries, which is 2|E|. But time per element rose from about 2.7 ns to 6.6 ns (BFS). The likely cause is the memory hierarchy: the adjacency data grows to several megabytes, so a larger share of accesses should miss the faster caches. We did not record cache counters, so this is an inference. Big-O counts operations, not their individual cost. This is the clearest gap between theoretical complexity and observed performance in the study.

**Unexpected result 2: DSU does not win on sparse random graphs.** On clustered data DSU beat BFS by 1.7–2.8×. On a sparse random graph of the same size it tied (0.523 ms against 0.459 ms). Our hypothesis is **locality**. In the clustered generators, linked vertices have nearby indices, so the `parent[]` reads during `find` stay in cache. In the random graph every union jumps to a random place in a 20 000-entry array. DFS/BFS are less sensitive because each neighbour list is contiguous. This is a hypothesis, not a demonstrated cause; section 9 proposes the experiment that would test it.

**Unexpected result 3: the baseline was not quadratic on the mixed graphs.** From 1k to 5k mixed vertices the baseline grew only 7.2× for 5× more input. The reason is that it actually costs `Σ |C|·(|C| + E_C)` over components C, plus an `O(V²)` reset of its `seen` array. On graphs made of small components the first term is far below `V(V+E)`, and the reset is a fast memory fill. Only on one large component does the full quadratic bound appear, which is why we added that input.

## 6. Stress inputs

![Stress](../../benchmarks/case-study/charts/02-stress.svg)

**The input that stresses the chosen method (DSU) is a dense graph.** With 2 000 accounts and 499 750 links, DSU makes about one million `find` calls, and 497 751 of its 499 750 unions (99.6 %) find both endpoints already joined. DFS and BFS examine a similar number of adjacency entries, about one million, but each check is a single boolean read on a contiguous array. A `find` is two pointer-chasing loops. Same operation count, cheaper operation: DSU ran 3.1× slower. Trees (chain, star) are neutral: there are no redundant links, and all methods tie within 25 %.

![Baseline](../../benchmarks/case-study/charts/03-baseline.svg)

**The input that favours the baseline is all-isolated accounts.** Each reachability search stops after one vertex, so the baseline's cost collapses to the array resets. It came within 17× of DSU (0.057 ms against 0.003 ms), against about 13 000× on one large component. The baseline never wins, but this result shows its cost is driven by component size, not by vertex count alone.

## 7. Update cost as links arrive

![Incremental](../../benchmarks/case-study/charts/04-incremental.svg)

The incremental runner inserts links one at a time. After each insertion it times the DSU union, then rebuilds the adjacency list and runs a full DFS and a full BFS. All three partitions are compared at every step.

| Sequence | Links | DSU per link | Rebuild per link | Ratio |
|---|---:|---:|---:|---:|
| 1 000 accounts | 500 | 0.25 µs | 116 µs (DFS) | ≈ 460× |
| 5 000 accounts | 500 | 0.77 µs | 426 µs (DFS) | ≈ 550× |

The rebuild cost grows with the size of the whole graph, while the DSU cost does not. For a stream of k links, the totals are `Θ(k(V+E))` for rebuilding and `O(k·α(V))` for DSU.

The designed 12-link sequence covers the case study's required inputs. Arrival order:

```
A1–A2  A2–A3  A2–A1  A3–A1  A4–A5  A5–A6  A6–A7  A7–A4  A8–A9  A3–A4  A9–A1  A5–A2
```

- One **duplicate** (A2–A1).
- Two **cycle-closing** links (A3–A1, A7–A4).
- Two **joining links**: A3–A4 merges the two rings, then A9–A1 absorbs the pair.
- One late redundant link (A5–A2).
- **A10 stays isolated** throughout.

DSU reported 8 merges and 4 redundant unions, going from 10 to 2 components, exactly as worked out by hand. All 12 steps matched DFS and BFS.

## 8. Correctness evidence and discrepancy handling

**Test sets, each with an oracle:**

| Class | Inputs | Expected result / oracle |
|---|---|---|
| Normal | `MIXED_REALISTIC` 1k–200k; `synth_mixed_realistic_v120`; `synth_clusters_v30` | Fixture manifest ground truth; the baseline for \|V\| ≤ 5 000; invariants I1–I5 |
| Boundary | Empty graph (V = 0); a single vertex; 12 isolated accounts; a 4-vertex incremental demo; all-isolated at 20k | 0 components; 1 singleton; 12 singletons; the exact merge sequence |
| Adversarial | A 25 000-vertex chain (recursion depth), a star (one hub of degree V−1), a dense graph, a sparse random graph, duplicate and reversed links | One component without stack overflow; duplicates do not change the partition (I7) |
| Invalid | `synth_malformed_validation_suite.csv`: self-loop, missing source, missing target, non-numeric weight, a one-column row | Rows rejected with a reason and kept in the import's error log; connectivity unaffected |

**Discrepancy reduction.** If two methods ever disagree, the procedure is as follows:
1. The validator lists the violating vertices or edges.
2. Restrict the graph to the components that contain them.
3. Remove edges one at a time while the disagreement persists, giving a minimal failing input (delta debugging).
4. Run the baseline on that input as the referee.
5. Add the minimal case to the fixtures.

None of the 832 benchmark runs or 1 012 incremental steps disagreed. The procedure was still exercised during the project, because two **explanation** discrepancies turned up:
- The interface described the DSU as "union by rank" while the code implements union by size. The code is the referee: `size[]`, ties broken to the smaller index.
- The step-through visualiser claimed path compression on a step where both `find` calls returned their root directly, so nothing was compressed.

Each was reduced to the six-vertex example, checked by hand against the parent array, and corrected in the interface.

**Algorithmic flags versus real-world conclusions.** Everything above is a statement about the graph. "These 19 000 accounts form one component" is an algorithmic fact. "They are a fraud ring" is not: the component may come from a shared corporate address, a payment processor or a data-entry error. The size distribution in this study also comes from a synthetic generator. It has three tidy size classes, whereas real association graphs are heavy-tailed, so none of these numbers describes a real population.

## 9. Recommendation, limitation and follow-up

**Recommendation.**
- **Use DSU** to compute components at ingestion and to maintain them as links arrive. It is fastest on the realistic clustered inputs (1.1–2.8×), uses the least memory (12 bytes per vertex), needs no adjacency list, and makes updates about 550× cheaper than rebuilding at 5 000 accounts.
- **Use BFS** for the explorer's neighbourhood questions. It needs an adjacency list anyway, and its hop-distance order is what an analyst reads.
- **Keep DFS, BFS and the baseline** as independent cross-checks in the validation suite.
- **Optimise database loading and adjacency construction first** if latency matters. They are more than 100× the cost of any algorithm at 200 000 accounts.

**Limitation.** DSU cannot remove a link. If an association is retracted, for example because a shared-device link turns out to be a data error, the components must be rebuilt in `Θ(V+E)` or kept in a fully dynamic connectivity structure. The guarantee also holds for weak connectivity only: who paid whom, and when, needs strongly connected components or temporal paths.

**Follow-up experiment.** Test the locality hypothesis from section 5:
1. Take the 20 000-vertex clustered and sparse-random graphs.
2. Benchmark DSU, DFS and BFS on each graph twice: with the original vertex numbering and with a random permutation of vertex IDs. The structure is identical.
3. Record hardware cache-miss counters (for example with `perf` on Linux) next to the times.

If DSU's advantage on clustered data disappears under the permutation, while the operation counts stay unchanged, locality explains result 2. Ingestion should then renumber vertices in cluster order before computing components.

---

*Reproduce every number:* `python benchmarks/case-study/run_case_study.py && python benchmarks/case-study/make_charts.py`, with the API running.
