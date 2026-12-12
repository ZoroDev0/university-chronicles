#!/usr/bin/env python3
"""
Reusable local dataset inspector for Fraud-Ring Connectivity Investigation Platform.
Inspects CSV/TSV/CSV.GZ edge-list files without mutating them and outputs verified
SHA-256 checksums, column headers, data quality counts, and connected-component stats.
"""

from __future__ import annotations

import argparse
import csv
import gzip
import hashlib
import json
from collections import defaultdict
from pathlib import Path
from typing import TextIO


def open_text_stream(path: Path) -> TextIO:
    if path.suffix.lower() == ".gz":
        return gzip.open(path, "rt", encoding="utf-8", errors="replace", newline="")
    return path.open("r", encoding="utf-8", errors="replace", newline="")


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def inspect_edge_file(
    path: Path,
    source_col: str | int,
    target_col: str | int,
    has_header: bool = True,
    delimiter: str = ",",
    nodes_path: Path | None = None,
) -> dict:
    checksum = sha256_file(path)
    file_size = path.stat().st_size

    nodes: set[str] = set()
    if nodes_path and nodes_path.exists():
        with open_text_stream(nodes_path) as nf:
            reader = csv.DictReader(nf, delimiter=delimiter)
            for row in reader:
                nid = (row.get("node_id") or row.get("txId") or "").strip()
                if nid:
                    nodes.add(nid)

    directed_edges: set[tuple[str, str]] = set()
    undirected_edges: set[tuple[str, str]] = set()
    adj: dict[str, set[str]] = defaultdict(set)

    total_rows = 0
    valid_rows = 0
    dup_directed = 0
    dup_undirected = 0
    self_loops = 0
    missing_ids = 0
    malformed_rows = 0
    headers: list[str] = []
    sample_rows: list[list[str]] = []

    with open_text_stream(path) as f:
        reader = csv.reader(f, delimiter=delimiter)
        if has_header:
            headers = next(reader, [])
            src_idx = headers.index(source_col) if isinstance(source_col, str) else source_col
            tgt_idx = headers.index(target_col) if isinstance(target_col, str) else target_col
        else:
            src_idx = int(source_col)
            tgt_idx = int(target_col)

        for row in reader:
            if not row or all(not c.strip() for c in row):
                continue
            total_rows += 1
            if len(sample_rows) < 5:
                sample_rows.append(row)
            if len(row) <= max(src_idx, tgt_idx):
                malformed_rows += 1
                continue
            s = row[src_idx].strip()
            t = row[tgt_idx].strip()
            if not s or not t:
                missing_ids += 1
                continue
            if s == t:
                self_loops += 1
                nodes.add(s)
                continue

            valid_rows += 1
            nodes.add(s)
            nodes.add(t)

            de = (s, t)
            if de in directed_edges:
                dup_directed += 1
            else:
                directed_edges.add(de)

            ue = (s, t) if s < t else (t, s)
            if ue in undirected_edges:
                dup_undirected += 1
            else:
                undirected_edges.add(ue)

            adj[s].add(t)
            adj[t].add(s)

    visited: set[str] = set()
    comp_sizes: list[int] = []
    for n in sorted(nodes):
        if n not in visited:
            stack = [n]
            visited.add(n)
            sz = 0
            while stack:
                cur = stack.pop()
                sz += 1
                for nb in adj[cur]:
                    if nb not in visited:
                        visited.add(nb)
                        stack.append(nb)
            comp_sizes.append(sz)
    comp_sizes.sort(reverse=True)

    return {
        "file": str(path),
        "file_size_bytes": file_size,
        "sha256": checksum,
        "headers": headers,
        "sample_rows": sample_rows,
        "total_data_rows": total_rows,
        "valid_edge_rows": valid_rows,
        "unique_nodes": len(nodes),
        "unique_directed_edges": len(directed_edges),
        "duplicate_directed_edges": dup_directed,
        "unique_undirected_edges": len(undirected_edges),
        "collapsed_reverse_or_duplicate_undirected_edges": dup_undirected,
        "self_loops": self_loops,
        "missing_identifier_rows": missing_ids,
        "malformed_rows": malformed_rows,
        "isolated_node_count": sum(1 for c in comp_sizes if c == 1),
        "weakly_connected_components": len(comp_sizes),
        "largest_component_size": comp_sizes[0] if comp_sizes else 0,
        "top_10_component_sizes": comp_sizes[:10],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Inspect a financial graph edge-list dataset.")
    parser.add_argument("file", type=Path, help="Path to CSV/TSV/CSV.GZ edge file")
    parser.add_argument("--source-col", default="0", help="Source column name or 0-based index")
    parser.add_argument("--target-col", default="1", help="Target column name or 0-based index")
    parser.add_argument("--no-header", action="store_true", help="Specify if file has no header row")
    parser.add_argument("--delimiter", default=",", help="Field delimiter (default: ',')")
    parser.add_argument("--nodes-file", type=Path, default=None, help="Optional explicit nodes CSV")
    args = parser.parse_args()

    src: str | int = int(args.source_col) if args.no_header else args.source_col
    tgt: str | int = int(args.target_col) if args.no_header else args.target_col

    report = inspect_edge_file(
        path=args.file,
        source_col=src,
        target_col=tgt,
        has_header=not args.no_header,
        delimiter=args.delimiter,
        nodes_path=args.nodes_file,
    )
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
