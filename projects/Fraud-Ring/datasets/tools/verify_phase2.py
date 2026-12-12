#!/usr/bin/env python3
"""
Phase 2 Automated Verification Suite
Verifies:
  1. Dataset provenance registry completeness (all Brief §5.2 required fields).
  2. All import profile JSON files parse cleanly and cross-reference registry entries.
  3. Synthetic fixture determinism (regenerating produces byte-identical SHA-256 hashes).
  4. Ground-truth graph invariants on every synthetic fixture & malformed validation fixture.
  5. Locally staged SNAP public datasets match recorded SHA-256 checksums & exact stats.
  6. Git safety: no raw/staged external files are tracked by Git.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
REGISTRY_PATH = ROOT / "datasets" / "registry" / "dataset-registry.json"
MANIFEST_PATH = ROOT / "datasets" / "samples" / "fixtures-manifest.json"
TOOLS_DIR = ROOT / "datasets" / "tools"

sys.path.insert(0, str(TOOLS_DIR))
import generate_synthetic_fixtures as gen  # noqa: E402
import inspect_dataset as insp  # noqa: E402

REQUIRED_REGISTRY_FIELDS = [
    "dataset_name",
    "original_source",
    "source_url",
    "publisher",
    "licence",
    "attribution",
    "dataset_version",
    "download_date",
    "import_date",
    "original_filename",
    "file_format",
    "file_checksum_sha256",
    "original_record_count",
    "imported_record_count",
    "node_count",
    "edge_count",
    "isolated_node_count",
    "duplicate_count",
    "invalid_record_count",
    "missing_value_count",
    "transformation_description",
    "graph_directionality",
    "dataset_status",
]


def test_registry_and_profiles() -> None:
    reg = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    datasets = reg["datasets"]
    assert len(datasets) >= 7, f"Expected >= 7 registry entries, got {len(datasets)}"
    for ds in datasets:
        for field in REQUIRED_REGISTRY_FIELDS:
            assert field in ds, f"Missing required field '{field}' in dataset '{ds.get('slug')}'"
        profile_rel = ds.get("import_profile")
        if profile_rel:
            profile_path = ROOT / profile_rel
            assert profile_path.exists(), f"Missing import profile: {profile_rel}"
            prof = json.loads(profile_path.read_text(encoding="utf-8"))
            assert prof["dataset_slug"] == ds["slug"], f"Slug mismatch in {profile_rel}"
        # Honesty invariant: uninspected datasets must NEVER fabricate local checksums
        if not ds["local_inspection_verified"]:
            assert ds["file_checksum_sha256"] is None, f"Uninspected dataset {ds['slug']} must have null checksum"
    print(f"[PASS] Registry schema & {len(datasets)} entries + import profiles verified.")


def test_synthetic_determinism_and_invariants() -> None:
    before = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    before_hashes = {
        f["slug"]: (f["nodes_sha256"], f["edges_sha256"]) for f in before["fixtures"]
    }
    before_val_hash = before["validation_test_fixture"]["sha256"]

    # Re-run deterministic generator
    gen.build_all_fixtures()
    after = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    after_hashes = {
        f["slug"]: (f["nodes_sha256"], f["edges_sha256"]) for f in after["fixtures"]
    }
    assert before_hashes == after_hashes, "Non-deterministic synthetic fixture output detected!"
    assert before_val_hash == after["validation_test_fixture"]["sha256"], "Validation fixture hash changed!"

    # Re-verify each fixture with independent inspector
    for f in after["fixtures"]:
        rep = insp.inspect_edge_file(
            path=ROOT / f["edges_file"],
            source_col="source_id",
            target_col="target_id",
            has_header=True,
            nodes_path=ROOT / f["nodes_file"],
        )
        assert rep["unique_nodes"] == f["node_count"], f"Node mismatch in {f['slug']}"
        assert rep["unique_undirected_edges"] == f["unique_undirected_edge_count"], f"Edge mismatch in {f['slug']}"
        assert rep["weakly_connected_components"] == f["component_count"], f"CC mismatch in {f['slug']}"
        assert rep["isolated_node_count"] == f["isolated_node_count"], f"Isolated mismatch in {f['slug']}"

    # Verify malformed validation suite detects expected faults
    val = after["validation_test_fixture"]
    vrep = insp.inspect_edge_file(
        path=ROOT / val["file"],
        source_col="source_id",
        target_col="target_id",
        has_header=True,
    )
    assert vrep["self_loops"] == val["expected_self_loops"]
    assert vrep["missing_identifier_rows"] == val["expected_missing_id_rows"]
    assert vrep["malformed_rows"] == val["expected_malformed_column_rows"]
    assert vrep["collapsed_reverse_or_duplicate_undirected_edges"] == val["expected_duplicate_or_reverse_edges"]
    print(f"[PASS] Synthetic determinism & invariants verified across {len(after['fixtures'])} fixtures + validation suite.")


def test_staged_snap_datasets() -> None:
    reg = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    for slug in ("snap-bitcoin-otc", "snap-bitcoin-alpha"):
        ds = next(d for d in reg["datasets"] if d["slug"] == slug)
        staged = ROOT / "datasets" / "staging" / ds["original_filename"]
        assert staged.exists(), f"Expected staged SNAP file at {staged}"
        rep = insp.inspect_edge_file(
            path=staged,
            source_col=0,
            target_col=1,
            has_header=False,
        )
        assert rep["sha256"] == ds["file_checksum_sha256"], f"SHA-256 mismatch for {slug}"
        assert rep["unique_nodes"] == ds["node_count"], f"Node count mismatch for {slug}"
        assert rep["unique_directed_edges"] == ds["edge_count"], f"Directed edge count mismatch for {slug}"
        assert rep["unique_undirected_edges"] == ds["undirected_projected_edge_count"]
        assert rep["self_loops"] == 0 and rep["missing_identifier_rows"] == 0 and rep["malformed_rows"] == 0
    print("[PASS] Locally inspected SNAP Bitcoin OTC & Bitcoin Alpha match registry checksums and exact graph metrics.")


def test_git_ignore_safety() -> None:
    out = subprocess.check_output(
        ["git", "status", "--porcelain", "--ignored"],
        cwd=ROOT,
        text=True,
    )
    for line in out.splitlines():
        assert not (line.startswith("?? datasets/staging/") or line.startswith("A  datasets/staging/")), (
            f"Raw staged dataset is NOT ignored by git: {line}"
        )
    print("[PASS] Git ignore safety verified: datasets/staging/ is excluded from tracking.")


if __name__ == "__main__":
    test_registry_and_profiles()
    test_synthetic_determinism_and_invariants()
    test_staged_snap_datasets()
    test_git_ignore_safety()
    print("\nALL PHASE 2 CHECKS PASSED.")
