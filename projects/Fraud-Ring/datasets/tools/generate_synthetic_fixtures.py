#!/usr/bin/env python3
"""
Deterministic Synthetic Graph Fixture Generator (synth-fixture-gen-1.0.0)
Generates small, reproducible, clearly-labeled synthetic fixtures for algorithm
correctness verification, data-validation testing, and immediate demo seeding.

Identical seeds and parameters always produce byte-identical CSV files.
"""

from __future__ import annotations

import csv
import hashlib
import json
import random
from collections import defaultdict
from pathlib import Path

GENERATOR_VERSION = "synth-fixture-gen-1.0.0"
SAMPLES_DIR = Path(__file__).resolve().parent.parent / "samples"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        h.update(f.read())
    return h.hexdigest()


def compute_undirected_components(nodes: list[str], edges: list[tuple[str, str]]) -> list[int]:
    adj: dict[str, set[str]] = defaultdict(set)
    for u, v in edges:
        if u != v:
            adj[u].add(v)
            adj[v].add(u)
    visited: set[str] = set()
    sizes: list[int] = []
    for n in nodes:
        if n not in visited:
            stack = [n]
            visited.add(n)
            sz = 0
            while stack:
                cur = stack.pop()
                sz += 1
                for nb in sorted(adj[cur]):
                    if nb not in visited:
                        visited.add(nb)
                        stack.append(nb)
            sizes.append(sz)
    sizes.sort(reverse=True)
    return sizes


def write_fixture_pair(
    slug: str,
    seed: int,
    topology: str,
    description: str,
    nodes: list[tuple[str, str]],
    edges: list[tuple[str, str, str, float, int]],
) -> dict:
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    nodes_path = SAMPLES_DIR / f"{slug}_nodes.csv"
    edges_path = SAMPLES_DIR / f"{slug}_edges.csv"

    with nodes_path.open("w", encoding="utf-8", newline="\n") as nf:
        w = csv.writer(nf, lineterminator="\n")
        w.writerow(["node_id", "node_type", "origin_note"])
        for nid, ntype in nodes:
            w.writerow([nid, ntype, "SYNTHETIC_FIXTURE"])

    with edges_path.open("w", encoding="utf-8", newline="\n") as ef:
        w = csv.writer(ef, lineterminator="\n")
        w.writerow(["source_id", "target_id", "relationship_type", "weight", "step"])
        for s, t, rtype, weight, step in edges:
            w.writerow([s, t, rtype, f"{weight:.2f}", step])

    node_ids = [n[0] for n in nodes]
    undirected_unique = {
        (s, t) if s < t else (t, s) for s, t, _, _, _ in edges if s != t
    }
    comp_sizes = compute_undirected_components(node_ids, [(s, t) for s, t, _, _, _ in edges])

    return {
        "slug": slug,
        "origin_category": "SYNTHETIC",
        "graph_profile": "SYNTHETIC_UNDIRECTED",
        "directionality": "UNDIRECTED",
        "topology": topology,
        "description": description,
        "generator_seed": seed,
        "generator_version": GENERATOR_VERSION,
        "nodes_file": f"datasets/samples/{nodes_path.name}",
        "edges_file": f"datasets/samples/{edges_path.name}",
        "nodes_sha256": sha256_file(nodes_path),
        "edges_sha256": sha256_file(edges_path),
        "node_count": len(nodes),
        "edge_row_count": len(edges),
        "unique_undirected_edge_count": len(undirected_unique),
        "duplicate_or_reverse_edge_count": len(edges) - len(undirected_unique),
        "component_count": len(comp_sizes),
        "isolated_node_count": sum(1 for c in comp_sizes if c == 1),
        "largest_component_size": comp_sizes[0] if comp_sizes else 0,
        "component_sizes": comp_sizes,
    }


def build_all_fixtures() -> list[dict]:
    manifests: list[dict] = []

    # 1. Empty graph (0 vertices, 0 edges)
    manifests.append(
        write_fixture_pair(
            slug="synth_empty_v0_seed1",
            seed=1,
            topology="EMPTY",
            description="Deterministic synthetic empty graph (V=0, E=0) for boundary unit testing.",
            nodes=[],
            edges=[],
        )
    )

    # 2. Isolated vertices (12 vertices, 0 edges)
    manifests.append(
        write_fixture_pair(
            slug="synth_isolated_v12_seed101",
            seed=101,
            topology="ISOLATED_VERTICES",
            description="Deterministic synthetic graph with 12 isolated accounts (V=12, E=0, 12 singleton components).",
            nodes=[(f"SYN_ACC_{i:03d}", "ACCOUNT") for i in range(1, 13)],
            edges=[],
        )
    )

    # 3. Long chain (15 vertices, 14 edges)
    chain_nodes = [(f"SYN_CHAIN_{i:03d}", "ACCOUNT") for i in range(1, 16)]
    chain_edges = [
        (f"SYN_CHAIN_{i:03d}", f"SYN_CHAIN_{i + 1:03d}", "TRANSFER", 100.0 + i * 10.0, i)
        for i in range(1, 15)
    ]
    manifests.append(
        write_fixture_pair(
            slug="synth_chain_v15_seed102",
            seed=102,
            topology="LONG_CHAIN",
            description="Deterministic synthetic path/chain graph (V=15, E=14, 1 component) to verify iterative DFS depth safety.",
            nodes=chain_nodes,
            edges=chain_edges,
        )
    )

    # 4. Star topology (1 hub + 15 leaves = 16 vertices, 15 edges)
    star_nodes = [("SYN_HUB_000", "ACCOUNT")] + [(f"SYN_LEAF_{i:03d}", "ACCOUNT") for i in range(1, 16)]
    star_edges = [
        ("SYN_HUB_000", f"SYN_LEAF_{i:03d}", "SHARED_DEVICE", 1.0, i)
        for i in range(1, 16)
    ]
    manifests.append(
        write_fixture_pair(
            slug="synth_star_v16_seed103",
            seed=103,
            topology="STAR",
            description="Deterministic synthetic star graph (1 hub + 15 leaves, 1 component) to test high-degree BFS fan-out.",
            nodes=star_nodes,
            edges=star_edges,
        )
    )

    # 5. Multiple disconnected clusters + isolated nodes + deliberate duplicate & reverse edges
    rng = random.Random(104)
    cluster_nodes = [(f"SYN_CLU_{i:03d}", "ACCOUNT") for i in range(1, 31)]
    # Clusters: [1..8], [9..15], [16..20], [21..24], isolated: [25..30]
    clusters = [
        [f"SYN_CLU_{i:03d}" for i in range(1, 9)],
        [f"SYN_CLU_{i:03d}" for i in range(9, 16)],
        [f"SYN_CLU_{i:03d}" for i in range(16, 21)],
        [f"SYN_CLU_{i:03d}" for i in range(21, 25)],
    ]
    cluster_edges: list[tuple[str, str, str, float, int]] = []
    step = 1
    for grp in clusters:
        for i in range(len(grp) - 1):
            cluster_edges.append((grp[i], grp[i + 1], "TRANSFER", round(rng.uniform(50, 900), 2), step))
            step += 1
        # Add deterministic chord edges inside each cluster
        if len(grp) >= 4:
            cluster_edges.append((grp[0], grp[2], "SHARED_INSTRUMENT", 1.0, step))
            step += 1
            cluster_edges.append((grp[1], grp[-1], "SHARED_DEVICE", 1.0, step))
            step += 1
    # Add 2 exact duplicates and 2 reverse duplicates (must not change connectivity)
    cluster_edges.append((clusters[0][0], clusters[0][1], "TRANSFER", 250.0, step))
    step += 1
    cluster_edges.append((clusters[0][1], clusters[0][0], "TRANSFER", 250.0, step))
    step += 1
    cluster_edges.append((clusters[1][0], clusters[1][1], "TRANSFER", 120.0, step))
    step += 1
    cluster_edges.append((clusters[1][1], clusters[1][0], "TRANSFER", 120.0, step))
    manifests.append(
        write_fixture_pair(
            slug="synth_clusters_v30_seed104",
            seed=104,
            topology="MULTIPLE_CLUSTERS",
            description="Deterministic synthetic multi-cluster graph (4 clusters of sizes 8,7,5,4 + 6 isolated vertices + 4 duplicate/reverse edges).",
            nodes=cluster_nodes,
            edges=cluster_edges,
        )
    )

    # 6. Canonical Incremental Connectivity Demonstration (Brief §8: A, B, C, D)
    manifests.append(
        write_fixture_pair(
            slug="synth_incremental_demo_v4_seed105",
            seed=105,
            topology="INCREMENTAL_CANONICAL",
            description="Canonical 4-vertex incremental sequence (A,B,C,D -> A-B, B-C, A-C [redundant], C-D) from Brief Section 8.",
            nodes=[("A", "ACCOUNT"), ("B", "ACCOUNT"), ("C", "ACCOUNT"), ("D", "ACCOUNT")],
            edges=[
                ("A", "B", "TRANSFER", 500.0, 1),
                ("B", "C", "TRANSFER", 450.0, 2),
                ("A", "C", "TRANSFER", 300.0, 3),
                ("C", "D", "TRANSFER", 400.0, 4),
            ],
        )
    )

    # 7. Mixed Realistic Synthetic Demo Network (V=120, multiple clusters, hubs, chain, isolated, 3 edge types)
    rng2 = random.Random(42)
    v_count = 120
    mixed_nodes = [(f"SYN_NET_{i:04d}", "ACCOUNT") for i in range(1, v_count + 1)]
    rel_types = ["TRANSFER", "SHARED_DEVICE", "SHARED_INSTRUMENT"]
    rel_weights = [0.65, 0.20, 0.15]
    mixed_edges: list[tuple[str, str, str, float, int]] = []
    # Partition 120 vertices:
    # - 1 dense core component (35 nodes)
    # - 3 medium clusters (20, 18, 15 nodes)
    # - 1 chain of 10 nodes
    # - 1 star of 8 nodes
    # - 14 isolated nodes
    idx = 0
    groups = [
        ("DENSE_CORE", mixed_nodes[idx : idx + 35]),
        ("CLUSTER_A", mixed_nodes[idx + 35 : idx + 55]),
        ("CLUSTER_B", mixed_nodes[idx + 55 : idx + 73]),
        ("CLUSTER_C", mixed_nodes[idx + 73 : idx + 88]),
        ("CHAIN", mixed_nodes[idx + 88 : idx + 98]),
        ("STAR", mixed_nodes[idx + 98 : idx + 106]),
    ]
    tstep = 1
    for gtype, gnodes in groups:
        ids = [n[0] for n in gnodes]
        if gtype == "STAR":
            for leaf in ids[1:]:
                rt = rng2.choices(rel_types, weights=rel_weights, k=1)[0]
                mixed_edges.append((ids[0], leaf, rt, round(rng2.uniform(25, 2500), 2), tstep))
                tstep += 1
        elif gtype == "CHAIN":
            for i in range(len(ids) - 1):
                rt = rng2.choices(rel_types, weights=rel_weights, k=1)[0]
                mixed_edges.append((ids[i], ids[i + 1], rt, round(rng2.uniform(25, 2500), 2), tstep))
                tstep += 1
        else:
            # Spanning tree for guaranteed connectivity
            for i in range(1, len(ids)):
                parent = ids[rng2.randrange(0, i)]
                rt = rng2.choices(rel_types, weights=rel_weights, k=1)[0]
                mixed_edges.append((parent, ids[i], rt, round(rng2.uniform(25, 5000), 2), tstep))
                tstep += 1
            # Extra internal edges
            extra = 45 if gtype == "DENSE_CORE" else 18
            seen_local = {(min(a, b), max(a, b)) for a, b, _, _, _ in mixed_edges}
            added = 0
            while added < extra:
                a, b = rng2.sample(ids, 2)
                key = (min(a, b), max(a, b))
                if key not in seen_local:
                    seen_local.add(key)
                    rt = rng2.choices(rel_types, weights=rel_weights, k=1)[0]
                    mixed_edges.append((a, b, rt, round(rng2.uniform(25, 5000), 2), tstep))
                    tstep += 1
                    added += 1
    # Inject 6 deterministic duplicate edges (~2.5%)
    for dup_i in range(6):
        orig = mixed_edges[dup_i * 10]
        mixed_edges.append((orig[0], orig[1], orig[2], orig[3], tstep))
        tstep += 1

    manifests.append(
        write_fixture_pair(
            slug="synth_mixed_realistic_v120_seed42",
            seed=42,
            topology="MIXED_REALISTIC",
            description="Deterministic mixed realistic synthetic network (V=120: 1 dense core, 3 clusters, 1 chain, 1 star, 14 isolated vertices, 6 duplicate edges) for immediate workstation demonstration.",
            nodes=mixed_nodes,
            edges=mixed_edges,
        )
    )

    # 8. Deliberately malformed CSV for ingestion validation testing (NOT a clean graph)
    malformed_path = SAMPLES_DIR / "synth_malformed_validation_suite.csv"
    malformed_rows = [
        ["source_id", "target_id", "relationship_type", "weight", "step"],
        ["VAL_A", "VAL_B", "TRANSFER", "100.00", "1"],          # valid
        ["VAL_B", "VAL_C", "TRANSFER", "200.00", "2"],          # valid
        ["VAL_A", "VAL_B", "TRANSFER", "100.00", "3"],          # duplicate edge
        ["VAL_B", "VAL_A", "TRANSFER", "100.00", "4"],          # reverse duplicate (undirected)
        ["VAL_A", "VAL_A", "TRANSFER", "50.00", "5"],           # self-loop (invalid)
        ["", "VAL_D", "TRANSFER", "75.00", "6"],                # missing source_id
        ["VAL_D", "", "TRANSFER", "75.00", "7"],                # missing target_id
        ["VAL_E", "VAL_F", "TRANSFER", "not_a_number", "8"],    # invalid numeric weight
        ["MALFORMED_ONLY_ONE_COLUMN"],                          # malformed column count
    ]
    with malformed_path.open("w", encoding="utf-8", newline="\n") as mf:
        w = csv.writer(mf, lineterminator="\n")
        w.writerows(malformed_rows)

    manifest_out = {
        "generator_version": GENERATOR_VERSION,
        "notice": "All files in datasets/samples/ are 100% synthetic deterministic fixtures generated for algorithm testing, validation testing, and immediate demonstration.",
        "fixtures": manifests,
        "validation_test_fixture": {
            "file": f"datasets/samples/{malformed_path.name}",
            "sha256": sha256_file(malformed_path),
            "total_data_rows": len(malformed_rows) - 1,
            "expected_valid_unique_undirected_edges": 2,
            "expected_duplicate_or_reverse_edges": 2,
            "expected_self_loops": 1,
            "expected_missing_id_rows": 2,
            "expected_invalid_numeric_rows": 1,
            "expected_malformed_column_rows": 1,
        },
    }
    manifest_path = SAMPLES_DIR / "fixtures-manifest.json"
    manifest_path.write_text(json.dumps(manifest_out, indent=2) + "\n", encoding="utf-8")
    return manifests


if __name__ == "__main__":
    results = build_all_fixtures()
    print(f"Generated {len(results)} deterministic synthetic fixtures + 1 validation suite in {SAMPLES_DIR}")
    for m in results:
        print(
            f"  - {m['slug']}: V={m['node_count']}, E_rows={m['edge_row_count']}, "
            f"E_unique={m['unique_undirected_edge_count']}, CC={m['component_count']}, "
            f"isolated={m['isolated_node_count']}, largest={m['largest_component_size']}"
        )
