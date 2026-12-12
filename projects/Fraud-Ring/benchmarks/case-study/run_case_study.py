#!/usr/bin/env python3
"""Case Study 112 benchmark package runner.

Drives the running Fraud / Ring API (default http://localhost:8080) to produce the
controlled experiments required by the case study:

  * scaling series   - MIXED_REALISTIC graphs at increasing |V| (E ~ 2|V|)
  * stress series    - fixed |V| = 20 000 across topologies that stress DFS/BFS/DSU
  * baseline series  - repeated-reachability baseline vs DFS/BFS/DSU for |V| <= 5 000:
                       one large component (stresses the baseline) and isolated vertices
                       (favours it)
  * incremental      - edge-by-edge DSU updates vs full DFS/BFS rebuilds

Every dataset is synthetic and seeded, so the run is reproducible and needs no
external credentials. Only the Python standard library is used.

Usage:
    python benchmarks/case-study/run_case_study.py [--api http://localhost:8080]
           [--warmup 3] [--reps 10] [--quick]

Outputs (written next to this script, under results/):
    raw_runs.csv           every measured and warm-up run returned by the API
    summary.csv            one row per (dataset, algorithm) with median / IQR / p95
    incremental_steps.csv  per-edge DSU step time vs rebuild time
    run_manifest.json      environment metadata, datasets, experiment ids
"""
from __future__ import annotations

import argparse
import csv
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "results"
SEED = 112


def call(api: str, method: str, path: str, body: dict | None = None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(api + path, data=data, method=method,
                                 headers={"Content-Type": "application/json", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=900) as r:
            payload = json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{method} {path} -> HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    return payload.get("data", payload) if isinstance(payload, dict) else payload


def generate(api: str, name: str, v: int, e: int, topology: str, clusters: int = 0,
             isolated: float = 0.0, duplicate: float = 0.0) -> dict:
    t0 = time.perf_counter()
    d = call(api, "POST", "/api/v1/datasets/generate", {
        "name": f"CS112 {name}", "vertexCount": v, "targetEdgeCount": e, "seed": SEED,
        "topology": topology, "clusterCount": clusters, "isolatedPercentage": isolated,
        "duplicateEdgePercentage": duplicate,
    })
    ds_id = d.get("datasetId") or d.get("id")
    print(f"  generated {name:<28} |V|={v:>7} target|E|={e:>7}  ({time.perf_counter() - t0:.1f}s)  {ds_id}")
    return {"name": name, "id": ds_id, "vertices": v, "targetEdges": e, "topology": topology}


def benchmark(api: str, ds: dict, algorithms: list[str], warmup: int, reps: int) -> dict:
    acc = call(api, "POST", "/api/v1/benchmarks", {
        "datasetId": ds["id"], "algorithms": algorithms, "warmupIterations": warmup,
        "measuredRepetitions": reps, "validateEveryRun": True,
    })
    exp = acc["experimentId"]
    while True:
        st = call(api, "GET", f"/api/v1/benchmarks/{exp}/status")
        if st["status"] in ("COMPLETED", "FAILED", "CANCELLED"):
            break
        time.sleep(0.5)
    if st["status"] != "COMPLETED":
        raise SystemExit(f"benchmark {exp} on {ds['name']} ended {st['status']}: {st.get('errorMessage')}")
    res = call(api, "GET", f"/api/v1/benchmarks/{exp}/results")
    print(f"  benchmarked {ds['name']:<26} components={res['componentCount']:>6} "
          f"largest={res['largestComponentSize']:>6} verified={res['correctnessVerified']}")
    return res


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--api", default="http://localhost:8080")
    ap.add_argument("--warmup", type=int, default=3)
    ap.add_argument("--reps", type=int, default=10)
    ap.add_argument("--quick", action="store_true", help="small sizes only (smoke run)")
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)

    sizes = [1_000, 2_000, 5_000] if a.quick else [1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000, 200_000]
    stress_v = 2_000 if a.quick else 20_000

    plan: list[tuple[str, dict, list[str]]] = []
    print("Generating scaling series (MIXED_REALISTIC, |E| ~ 2|V|, 5% isolated, 2% duplicate links)")
    for v in sizes:
        ds = generate(a.api, f"scale-{v}", v, 2 * v, "MIXED_REALISTIC", clusters=max(4, v // 50),
                      isolated=5.0, duplicate=2.0)
        algos = ["DFS", "BFS", "DSU"] + (["BASELINE"] if v <= 5_000 else [])
        plan.append(("scaling", ds, algos))

    print(f"Generating stress series (|V| = {stress_v})")
    sv = stress_v
    stress = [
        ("stress-long-chain", sv, sv - 1, "LONG_CHAIN", 0, 0.0),
        ("stress-star", sv, sv - 1, "STAR", 0, 0.0),
        ("stress-single-large", sv, 2 * sv, "SINGLE_LARGE_COMPONENT", 0, 0.0),
        ("stress-many-clusters", sv, 2 * sv, "MULTIPLE_DISCONNECTED_CLUSTERS", sv // 50, 0.0),
        ("stress-sparse-random", sv, sv, "SPARSE_RANDOM", 0, 0.0),
        ("stress-isolated", sv, 0, "ISOLATED_VERTICES", 0, 100.0),
        ("stress-dense", sv // 10, (sv // 10) * (sv // 10 - 1) // 8, "DENSE_GRAPH", 0, 0.0),  # 25% density
    ]
    for name, v, e, topo, k, iso in stress:
        plan.append(("stress", generate(a.api, name, v, e, topo, clusters=k, isolated=iso), ["DFS", "BFS", "DSU"]))

    print("Generating baseline-stressing inputs (one large component, |E| = 2|V|)")
    for v in ([500, 1_000] if a.quick else [1_000, 2_000, 5_000]):
        plan.append(("baseline-stress", generate(a.api, f"baseline-stress-{v}", v, 2 * v, "SINGLE_LARGE_COMPONENT"),
                     ["DFS", "BFS", "DSU", "BASELINE"]))

    print("Generating baseline-favouring input (isolated vertices, |V| = 2 000)")
    plan.append(("baseline-favouring", generate(a.api, "baseline-favour-isolated", 2_000, 0, "ISOLATED_VERTICES",
                                                isolated=100.0), ["DFS", "BFS", "DSU", "BASELINE"]))

    print(f"Running benchmarks (warm-up {a.warmup}, measured {a.reps}, partition validated every run)")
    results = []
    for series, ds, algos in plan:
        res = benchmark(a.api, ds, algos, a.warmup, a.reps)
        results.append((series, ds, res))

    with open(OUT / "raw_runs.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["series", "dataset", "topology", "vertices", "edges", "algorithm", "repetition", "warmup",
                    "execution_time_ns", "component_count", "visited_vertices", "examined_edges",
                    "queue_or_stack_ops", "dsu_find_ops", "dsu_union_ops", "dsu_successful_unions",
                    "dsu_redundant_unions", "allocated_bytes", "estimated_structure_bytes", "correct"])
        for series, ds, res in results:
            for r in res["rawRuns"]:
                w.writerow([series, ds["name"], ds["topology"], r["vertexCount"], r["edgeCount"], r["algorithm"],
                            r["repetitionNumber"], r["warmup"], r["executionTimeNs"], r["componentCount"],
                            r["visitedVertices"], r["examinedEdges"], r["queueOrStackOps"], r["dsuFindOps"],
                            r["dsuUnionOps"], r["dsuSuccessfulUnions"], r["dsuRedundantUnions"],
                            r["allocatedBytes"], r["estimatedStructureBytes"], r["correctnessPassed"]])

    with open(OUT / "summary.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["series", "dataset", "topology", "vertices", "edges", "algorithm", "measured_runs",
                    "median_ms", "iqr_ms", "min_ms", "p95_ms", "max_ms", "median_allocated_bytes",
                    "estimated_structure_bytes", "component_count", "largest_component", "isolated_components",
                    "db_load_ms", "graph_build_ms", "all_correct"])
        for series, ds, res in results:
            edges = next((r["edgeCount"] for r in res["rawRuns"]), "")
            for s in res["summaries"]:
                w.writerow([series, ds["name"], ds["topology"], ds["vertices"], edges, s["algorithm"],
                            s["measuredCount"], round(s["medianTimeNs"] / 1e6, 4), round(s["iqrTimeNs"] / 1e6, 4),
                            round(s["minTimeNs"] / 1e6, 4), round(s["p95TimeNs"] / 1e6, 4),
                            round(s["maxTimeNs"] / 1e6, 4), s["medianAllocatedBytes"], s["estimatedStructureBytes"],
                            res["componentCount"], res["largestComponentSize"], res["isolatedComponentCount"],
                            round((res["dbLoadTimeNs"] or 0) / 1e6, 2), round((res["graphBuildTimeNs"] or 0) / 1e6, 2),
                            s["allCorrect"]])

    print("Component size distributions (DSU execute on each scaling dataset)")
    distributions = {}
    for series, ds, _ in results:
        if series != "scaling":
            continue
        ex = call(a.api, "POST", "/api/v1/algorithms/execute",
                  {"datasetId": ds["id"], "algorithm": "DSU", "includeTrace": False, "persistResults": False})
        distributions[ds["name"]] = ex["componentSizeDistribution"]

    print("Incremental simulation (500 arriving links, DSU step vs DFS/BFS full rebuild)")
    incr = []
    for series, ds, _ in results:
        if series == "scaling" and ds["vertices"] in (1_000, 5_000):
            sim = call(a.api, "POST", "/api/v1/incremental/simulate", {
                "datasetId": ds["id"], "maxEdges": 500, "compareWithRebuilds": True, "persistExperiment": False})
            incr.append((ds, sim))
            print(f"  {ds['name']}: {sim['initialComponentCount']} -> {sim['finalComponentCount']} components, "
                  f"{sim['successfulUnions']} merges, {sim['redundantUnions']} redundant, "
                  f"verified={sim['allStepsVerifiedEquivalent']}")
    # Hand-designed arrival order from the case study's required test inputs: two rings form,
    # a duplicate link and a cycle-closing link arrive (no merge), then one joining link
    # merges the rings, while A10 stays isolated throughout.
    designed = [("A1", "A2"), ("A2", "A3"), ("A2", "A1"), ("A3", "A1"), ("A4", "A5"), ("A5", "A6"),
                ("A6", "A7"), ("A7", "A4"), ("A8", "A9"), ("A3", "A4"), ("A9", "A1"), ("A5", "A2")]
    sim = call(a.api, "POST", "/api/v1/incremental/simulate", {
        "vertices": [f"A{i}" for i in range(1, 11)],
        "edgeSequence": [{"source": s, "target": t} for s, t in designed],
        "compareWithRebuilds": True, "persistExperiment": False})
    incr.append(({"name": "designed-joining-links"}, sim))
    print(f"  designed: {sim['initialComponentCount']} -> {sim['finalComponentCount']} components, "
          f"{sim['successfulUnions']} merges, {sim['redundantUnions']} redundant, "
          f"verified={sim['allStepsVerifiedEquivalent']}")
    with open(OUT / "incremental_steps.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["dataset", "vertices", "step", "merged", "dsu_action", "components_after", "dsu_step_ns",
                    "dfs_rebuild_ns", "bfs_rebuild_ns", "partitions_equivalent"])
        for ds, sim in incr:
            for s in sim["steps"]:
                w.writerow([ds["name"], sim["vertexCount"], s["stepNumber"], s["mergedComponents"], s["dsuAction"],
                            s["componentCountAfter"], s["dsuStepTimeNs"], s["dfsRebuildTimeNs"],
                            s["bfsRebuildTimeNs"], s["partitionsEquivalent"]])

    manifest = {
        "seed": SEED, "warmupIterations": a.warmup, "measuredRepetitions": a.reps, "api": a.api,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "environment": results[0][2].get("environmentMetadata") if results else None,
        "experiments": [{"series": s, "dataset": ds, "experimentId": r["experimentId"],
                         "componentCount": r["componentCount"], "largestComponentSize": r["largestComponentSize"],
                         "isolatedComponentCount": r["isolatedComponentCount"],
                         "correctnessVerified": r["correctnessVerified"]} for s, ds, r in results],
        "componentSizeDistributions": distributions,
        "incremental": [{"dataset": ds["name"], **{k: v for k, v in sim.items() if k != "steps"}} for ds, sim in incr],
    }
    (OUT / "run_manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"Done. Results in {OUT}")


if __name__ == "__main__":
    sys.exit(main())
