"""Standalone CLI utility to generate LawLoop's 50-page synthetic evaluation agreement PDF."""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps" / "api"))

from ai.evaluation.synthetic_agreement import generate_synthetic_agreement_pdf  # noqa: E402


if __name__ == "__main__":
    out = ROOT / "experiments" / "synthetic_msa_50p_v1.pdf"
    generate_synthetic_agreement_pdf(out)
    print(f"Generated 50-page synthetic agreement at: {out}")
