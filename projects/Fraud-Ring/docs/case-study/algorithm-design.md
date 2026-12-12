# Algorithm design: fraud-ring connectivity

Case Study No. 112, Data Structures and Algorithms II. Topic: graph components, DSU, BFS/DFS.

This document is the algorithm design deliverable. It defines the problem, states the assumptions, gives the pseudocode as implemented, argues correctness, and analyses time and space. The implementation is in `backend/graph-core/src/main/java/com/fraudring/core`. Measured behaviour is reported separately in [analytical-report.md](analytical-report.md) and in the [benchmark package](../../benchmarks/case-study/README.md).

---

## 1. Problem definition

An investigation team holds account records and the links between them: shared devices, shared addresses, payments and other relationships. The team needs to know which accounts are connected through any chain of links, and how that grouping changes as new links arrive.

### Input

| Item | Form | Notes |
|---|---|---|
| Accounts | A finite set of external identifiers, mapped to dense indices `0 … V-1` | An account with no links is still an input vertex |
| Links | A sequence of records `(source, target, type?)` | Direction is recorded but ignored for connectivity |
| Arrival order (incremental mode) | The same records, consumed one at a time | Only insertions; links are never deleted |

### Output

1. A **component partition**: a label `comp[v]` for every vertex, such that `comp[u] = comp[v]` exactly when `u` and `v` are joined by a path of links.
2. **Component statistics**: the number of components, the size of the largest component, the number of isolated (singleton) vertices, and the size distribution.
3. In incremental mode, for each arriving link: whether it **merged** two components or was **redundant**, and the component count afterwards.
4. **Operation counts**: vertices visited, edges examined and stack/queue operations for DFS and BFS; `find` and `union` calls, successful merges and redundant unions for DSU.

### Constraints (as enforced by the system)

| Constraint | Value | Where enforced |
|---|---|---|
| Vertices per generated dataset | 0 – 200 000 | `GenerateSyntheticDatasetRequest` |
| Edges per generated dataset | 0 – 1 000 000, and never more than `V(V-1)/2` simple edges | Generator validation (HTTP 400 otherwise) |
| Repeated-reachability baseline | `V ≤ 5 000` | `RepeatedReachabilityBaseline.DEFAULT_MAX_SAFE_VERTICES` |
| Step-by-step trace | `V ≤ 100` | API guard |
| Incremental simulation | 1 – 500 arriving links per run; rebuild comparison for `V ≤ 5 000` | `SimulateIncrementalRequest` |
| Benchmarks | 0 – 10 warm-up runs, 1 – 50 measured runs | `StartBenchmarkRequest` |

### Graph model

The graph is the **undirected simple projection** `G = (V, E)` of the link records:

- A directed record `u → v` contributes the undirected edge `{u, v}`. This is weak connectivity.
- Duplicate and reversed records collapse to one edge in the adjacency list. Their count is reported, not hidden.
- Self-loops `u → u` are rejected and counted, because they cannot change connectivity.
- Vertices with degree 0 are kept. Each one is its own component.

---

## 2. Assumptions

1. **Links are evidence of association, not of fraud.** A component is a structural fact about the records, not a conclusion about the people in it. This is the main line between algorithmic results and real-world conclusions (see section 8).
2. **Direction is irrelevant to the question asked.** "Are these accounts linked at all?" is a weak-connectivity question. Flow questions, such as who paid whom first, need different methods: strongly connected components or temporal paths.
3. **Insert-only stream.** The incremental mode assumes links are only added. DSU cannot split a set, so deletions need a rebuild (section 7).
4. **The graph fits in memory.** Adjacency is held as primitive `int[]` arrays, about `4(V + 2E)` bytes plus per-vertex array headers. That is comfortable at the 200 000-vertex limit.
5. **Deterministic inputs.** Synthetic datasets are produced from a seed, so every experiment can be regenerated exactly.

---

## 3. Algorithms

Three methods compute the same partition. A fourth, deliberately naive method acts as the baseline and the oracle.

### 3.1 Iterative depth-first search (`IterativeDfs`)

```
DFS-COMPONENTS(G):
  visited[0..V-1] ← false
  comp[0..V-1]    ← -1
  c ← 0
  for s ← 0 to V-1:
      if visited[s]: continue
      visited[s] ← true ; push(stack, s)
      while stack not empty:
          u ← pop(stack)
          comp[u] ← c
          for w in neighbours(u) in reverse order:
              if not visited[w]:
                  visited[w] ← true      # mark on push, not on pop
                  push(stack, w)
      c ← c + 1
  return comp
```

The stack is an explicit `int[V]` array, so a 200 000-vertex chain cannot overflow the JVM call stack. Each vertex is marked **when it is pushed**. That bounds the stack at `V` entries and guarantees each vertex is pushed at most once.

> **Design note: visit order.** Marking on push means the order in which vertices are popped is not textbook recursive DFS preorder. A vertex can be claimed by an earlier neighbour before a deeper path reaches it. This does **not** affect correctness: the set of vertices reached from `s` is the same, and the component labels are identical. The visualiser and the trace describe the algorithm as "stack-based search" for this reason.

### 3.2 Iterative breadth-first search (`IterativeBfs`)

The same skeleton with a FIFO queue (`int[V]` with head and tail indices) in place of the stack. Vertices are also marked on enqueue. BFS visits a component in order of hop distance from its seed, which is useful in the explorer's neighbourhood queries. For component labels it is interchangeable with DFS.

### 3.3 Disjoint-set union (`DisjointSetUnion`)

```
MAKE-SETS(V):     parent[i] ← i ; size[i] ← 1 ; components ← V

FIND(x):                                   # two-pass full path compression
  r ← x
  while parent[r] ≠ r: r ← parent[r]
  while parent[x] ≠ r:
      next ← parent[x] ; parent[x] ← r ; x ← next
  return r

UNION(u, v):                               # union by size, ties → smaller index
  ru ← FIND(u) ; rv ← FIND(v)
  if ru = rv: redundant ← redundant + 1 ; return false
  if size[ru] < size[rv] or (size[ru] = size[rv] and ru > rv): swap(ru, rv)
  parent[rv] ← ru ; size[ru] ← size[ru] + size[rv]
  components ← components - 1
  return true

DSU-COMPONENTS(G):
  MAKE-SETS(V)
  for each valid link record (u, v) in arrival order:
      UNION(u, v)
  comp[v] ← FIND(v) for every v
```

DSU consumes the **link stream** directly, including duplicate and reversed records, and never builds an adjacency list for itself. A duplicate link therefore appears as a redundant union, which is exactly the "duplicate links" test input. The tie-break by index makes the parent array deterministic, which the visualiser relies on.

### 3.4 Baseline: repeated reachability (`RepeatedReachabilityBaseline`)

```
BASELINE(G):                               # V ≤ 5 000 only
  for s ← 0 to V-1:
      seen[0..V-1] ← false                 # fresh state every time
      R ← all vertices reachable from s (frontier scan)
      comp[s] ← min(R)
  return comp
```

Each vertex recomputes its reachable set from scratch and shares no state with the others. That makes it a poor algorithm but a good **oracle**: it is short enough to check by eye, and it fails in different ways from DFS, BFS and DSU. It is also the naive approach the case study asks to compare against.

---

## 4. Invariants

`ComponentPartitionValidator` checks these after **every** benchmark run, not only in tests.

| # | Invariant | Why it matters |
|---|---|---|
| I1 | **Coverage and uniqueness.** Every vertex has exactly one component label. | Isolated accounts must not disappear. No account may sit in two components. |
| I2 | **Edge closure.** For every edge `{u, v}`, `comp[u] = comp[v]`. | No link crosses a component boundary, so components are never too small. |
| I3 | **Internal reachability.** Every vertex in a component is reachable from that component's first member. | No component glues together unrelated accounts, so components are never too large. |
| I4 | **Isolated singletons.** A vertex with degree 0 is a component of size 1. | Covers the "isolated accounts" input explicitly. |
| I5 | **Equivalence.** All methods produce the same partition up to relabelling. | Catches a bug in any one method. |
| I6 | **Monotonicity under insertion.** Adding an edge never increases the component count, and it changes the count by at most one. | Covers the incremental mode and joining links. |
| I7 | **Duplicate invariance.** Adding a duplicate link leaves the partition unchanged. | Covers the "duplicate links" input. |

Loop invariants used in the proofs:

- **DFS/BFS (outer loop).** Before iteration `s`, every vertex `< s` has a label, and every labelled set is a complete component.
- **DFS/BFS (inner loop).** Every vertex on the stack or queue is marked and belongs to the current component. Every marked vertex not on the stack has had all of its neighbours examined.
- **DSU.** After processing links `e₁ … eₖ`, two vertices share a root exactly when they are connected in the graph `(V, {e₁ … eₖ})`. `size[r]` equals the number of vertices whose root is `r`.

---

## 5. Correctness reasoning

**DFS/BFS.** By the inner invariant, the search from `s` marks only vertices reachable from `s`, because it only follows edges. It marks all of them: suppose a reachable vertex `x` stays unmarked. Take the first unmarked vertex on a path from `s` to `x`. Its predecessor is marked, so it was popped and all of its neighbours were examined, which would have marked the vertex. That contradicts the assumption. The vertices labelled `c` are therefore exactly the component of `s`. The outer loop starts a new search only from unmarked vertices, so no component is labelled twice, which gives I1. I2 and I3 follow from the definition of a component. A degree-0 vertex starts a search that ends immediately, which gives I4.

**DSU.** By induction on the number of processed links, using the DSU invariant above. The empty prefix is correct: every vertex is its own root. Processing `(u, v)` either finds the two already share a root, in which case the edge connects nothing new, or links the two roots, which merges exactly the two components that the edge joins. Path compression changes only *which* path leads to a root, never *which* root, so it preserves the invariant. Union by size preserves it trivially and only affects tree height.

**Baseline.** `comp[s] = min(R(s))`. Two vertices in the same component have the same reachable set and therefore the same minimum. Vertices in different components have disjoint reachable sets and therefore different minimums.

**Empirical confirmation.** The graph-core tests (`ConnectedComponentsAlgorithmsTest`, `SyntheticFixturesEquivalenceTest`, `PropertyAndGeneratorTest`) check I1–I5 on hand-built cases (empty graph, a single vertex, isolated vertices, a complete graph, duplicate/reverse links and self-loops, a 25 000-vertex chain, a 100 000-vertex graph), on every committed fixture in `datasets/samples` and on 50 deterministic random graphs. A property test checks I6 and I7 by adding edges and duplicates one at a time. In the benchmark package, all 832 runs (640 measured, 192 warm-up) were partition-validated with zero failures; each run's flag is recorded in `benchmarks/case-study/results/raw_runs.csv`.

---

## 6. Complexity

Let `V` be the number of vertices, `E` the number of distinct undirected edges, and `M ≥ E` the number of link records including duplicates.

| Method | Time | Auxiliary space | Dominant operation |
|---|---|---|---|
| DFS (iterative) | `Θ(V + E)` | `Θ(V)`: `visited`, `comp`, stack, order | Adjacency scan: each edge examined twice (once per endpoint) |
| BFS (iterative) | `Θ(V + E)` | `Θ(V)`: `visited`, `comp`, queue | Same as DFS |
| DSU (batch) | `O(V + M·α(V))` | `Θ(V)`: `parent`, `size` | `find`, 2 per link record plus 1 per vertex at the end |
| DSU (per arriving link) | `O(α(V))` amortised | none extra | 2 `find` calls |
| Rebuild with DFS/BFS per arriving link | `Θ(V + E)` per link, so `Θ(k(V + E))` for `k` links | `Θ(V)` | Full traversal |
| Baseline | `Θ(V·(V + E))` | `Θ(V)` | A full traversal for every vertex |

Adjacency construction is shared by DFS, BFS and the baseline. It counts degrees, buckets the link records into per-vertex `int[]` arrays, then sorts and de-duplicates each neighbour list. That costs `O(V + M log d_max)` time, where `d_max` is the largest degree, and `Θ(V + M)` space. The benchmark reports it separately as *graph build* and does not charge it to any algorithm. Loading from PostgreSQL is likewise reported separately as *DB load*.

`α` is the inverse Ackermann function, which is at most 4 for any realistic `V`. With path compression and union by size together, a sequence of `m` operations costs `O(m·α(V))`. With union by size alone, tree height is bounded by `log₂ V`. That is why the step visualiser's DSU trees stay shallow.

**Theory versus observation.** These bounds are asymptotic and count abstract operations. Observed times also depend on cache locality, JIT compilation, garbage collection and the memory layout of `int[][]`. The [analytical report](analytical-report.md) compares the two and explains every place where they diverge.

---

## 7. Guarantees and limits

| Guarantee | Holds when |
|---|---|
| All methods return the identical partition (I5) | Always. It is checked on every measured run. |
| DFS/BFS never overflow the call stack | Always: both are iterative, with explicit `int[V]` containers. |
| DSU answers "same component?" for an arriving link in amortised `O(α(V))` | Insert-only streams |
| Results are reproducible | Same seed, dataset, JVM and hardware. Timings are tied to the recorded environment. |

| Limit | Consequence |
|---|---|
| **No deletions in DSU.** A union cannot be undone. | Removing a link (for example, a false-positive association) needs a full rebuild, or an offline or fully dynamic connectivity structure. |
| The baseline is capped at `V ≤ 5 000` | Above that it would take minutes, and it is used only as an oracle. |
| Weak connectivity only | It cannot answer directional or temporal questions. |
| Single-machine, in-memory | Very large graphs would need external-memory or distributed connected-components algorithms. |

---

## 8. Algorithmic flags versus real-world conclusions

| The algorithm can say | The algorithm cannot say |
|---|---|
| "Accounts A and B are linked through a path of four recorded relationships." | "A and B are colluding." |
| "This component has 490 members and is the largest in the dataset." | "This is a fraud ring." |
| "This link merged two previously separate groups." | "The link is suspicious." |
| "N duplicate records were ignored." | "The data source is unreliable." |

The workstation shows this boundary on every result screen. Components are leads for an analyst to review, never verdicts.
