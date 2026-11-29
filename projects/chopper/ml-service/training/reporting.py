"""Registry for the 12 mandatory graphs and their data-derived observations."""
from __future__ import annotations

import json

from .config import load_config


def mandatory_dir(cfg=None):
    cfg = cfg or load_config()
    d = cfg.graphs_dir / "mandatory"
    d.mkdir(parents=True, exist_ok=True)
    return d


def record_mandatory_graph(number: int, title: str, filename: str, observations: list[str], notebook: str, cfg=None) -> None:
    """Store graph metadata; observations must be computed from real data by the caller."""
    if len(observations) < 2:
        raise ValueError("Every mandatory graph needs at least two analytical observations.")
    d = mandatory_dir(cfg)
    reg_path = d / "graphs.json"
    reg = json.loads(reg_path.read_text(encoding="utf-8")) if reg_path.exists() else {}
    reg[f"{number:02d}"] = {
        "number": number,
        "title": title,
        "file": f"mandatory/{filename}",
        "notebook": notebook,
        "observations": observations,
    }
    reg_path.write_text(json.dumps(dict(sorted(reg.items())), indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Graph {number}: {title}")
    for i, o in enumerate(observations, 1):
        print(f"  Observation {i}: {o}")
