"""Generate the CHOPPER notebooks from their definitions in scripts/nbdefs/.

Usage:  python scripts/build_notebooks.py [nb02 nb03 ...]
Then execute them with scripts/run_notebooks.py (outputs are stored in the .ipynb files).
"""
import importlib
import sys
from pathlib import Path

import nbformat

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))
ALL = ["nb01", "nb02", "nb03", "nb04", "nb05", "nb06", "nb07", "nb08", "nb09", "nb10", "nb11", "nb12"]


def build(name: str) -> Path:
    mod = importlib.import_module(f"nbdefs.{name}")
    nb = nbformat.v4.new_notebook()
    nb.metadata["kernelspec"] = {"name": "python3", "display_name": "Python 3 (CHOPPER)", "language": "python"}
    nb.metadata["language_info"] = {"name": "python"}
    nb.cells = mod.CELLS
    out = ROOT / "notebooks" / mod.TITLE
    nbformat.write(nb, out)
    return out


if __name__ == "__main__":
    for n in sys.argv[1:] or ALL:
        try:
            print("built", build(n).name)
        except ModuleNotFoundError as e:
            print("skip", n, e)
