"""Execute notebooks in place, in order, failing loudly on the first error.

Usage:  python scripts/run_notebooks.py [01 02 ...]   (prefixes; default = all)
"""
import sys
import time
from pathlib import Path

import nbformat
from nbconvert.preprocessors import ExecutePreprocessor

NB_DIR = Path(__file__).resolve().parents[1] / "notebooks"


def run(path: Path, timeout: int = 3600):
    nb = nbformat.read(path, as_version=4)
    t0 = time.time()
    ExecutePreprocessor(timeout=timeout, kernel_name="python3").preprocess(nb, {"metadata": {"path": str(NB_DIR)}})
    nbformat.write(nb, path)
    print(f"OK  {path.name}  ({time.time() - t0:.0f}s)", flush=True)


if __name__ == "__main__":
    prefixes = sys.argv[1:]
    paths = sorted(p for p in NB_DIR.glob("[0-9][0-9]_*.ipynb") if not prefixes or p.name[:2] in prefixes)
    for p in paths:
        run(p)
