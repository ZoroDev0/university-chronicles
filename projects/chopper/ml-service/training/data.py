"""Dataset loading, validation and the persisted train/test split."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

from .config import ChopperConfig, load_config

SETUP_INSTRUCTIONS = """
The Pima Indians Diabetes dataset was not found at:
    {path}

Setup:
  1. Download 'diabetes.csv' from
     https://www.kaggle.com/datasets/uciml/pima-indians-diabetes-database
  2. Place it at ml-service/data/raw/diabetes.csv
     (or set CHOPPER_PIMA_PATH / edit config/chopper.yaml -> datasets.pima.path).
  3. Expected header: Pregnancies,Glucose,BloodPressure,SkinThickness,Insulin,BMI,
     DiabetesPedigreeFunction,Age,Outcome  (768 rows).

CHOPPER never substitutes synthetic data for the real dataset.
"""


class DatasetNotFoundError(FileNotFoundError):
    pass


class DatasetValidationError(ValueError):
    pass


def file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def load_pima(cfg: ChopperConfig | None = None, validate: bool = True) -> pd.DataFrame:
    """Load the Pima dataset from the configured local CSV file."""
    cfg = cfg or load_config()
    path = cfg.pima_path
    if not path.exists():
        raise DatasetNotFoundError(SETUP_INSTRUCTIONS.format(path=path))
    df = pd.read_csv(path)
    if validate:
        expected = cfg.features + [cfg.target]
        missing = [c for c in expected if c not in df.columns]
        if missing:
            raise DatasetValidationError(f"Dataset is missing columns: {missing}")
        df = df[expected]
        if not set(df[cfg.target].unique()) <= {0, 1}:
            raise DatasetValidationError("Outcome must be binary (0/1).")
        exp_rows = cfg.pima.get("expected_rows")
        if exp_rows and len(df) != exp_rows:
            # Not fatal (a curated copy may differ) but must be visible.
            print(f"WARNING: expected {exp_rows} rows, found {len(df)}")
    return df


def load_cdc(cfg: ChopperConfig | None = None) -> pd.DataFrame:
    cfg = cfg or load_config()
    path = cfg.cdc_path
    if not path.exists():
        raise DatasetNotFoundError(
            f"CDC dataset not found at {path}. Download data.csv from "
            "https://archive.ics.uci.edu/dataset/891/cdc+diabetes+health+indicators "
            "and place it there (or set CHOPPER_CDC_PATH)."
        )
    df = pd.read_csv(path)
    if "ID" in df.columns:
        df = df.drop(columns=["ID"])
    return df


# ---------------------------------------------------------------------------
# Persisted split: created ONCE in notebook 01 and reused by every model notebook.
# ---------------------------------------------------------------------------
def split_path(cfg: ChopperConfig | None = None) -> Path:
    cfg = cfg or load_config()
    return cfg.results_dir / "split.json"


def create_split(df: pd.DataFrame, cfg: ChopperConfig | None = None) -> dict:
    cfg = cfg or load_config()
    idx = np.arange(len(df))
    train_idx, test_idx = train_test_split(
        idx,
        test_size=cfg.test_size,
        stratify=df[cfg.target].values if cfg.raw["split"]["stratify"] else None,
        random_state=cfg.seed,
    )
    split = {
        "dataset_id": cfg.pima["id"],
        "dataset_sha256": file_sha256(cfg.pima_path),
        "random_seed": cfg.seed,
        "test_size": cfg.test_size,
        "stratified": bool(cfg.raw["split"]["stratify"]),
        "train_indices": sorted(int(i) for i in train_idx),
        "test_indices": sorted(int(i) for i in test_idx),
    }
    p = split_path(cfg)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(split, indent=2))
    return split


def load_split(cfg: ChopperConfig | None = None):
    """Return X_train, X_test, y_train, y_test using the persisted split.

    Raises if the dataset changed since the split was created (sha256 mismatch).
    """
    cfg = cfg or load_config()
    p = split_path(cfg)
    if not p.exists():
        raise FileNotFoundError(
            f"{p} not found. Execute notebooks/01_dataset_exploration_preprocessing.ipynb first."
        )
    split = json.loads(p.read_text())
    if split["dataset_sha256"] != file_sha256(cfg.pima_path):
        raise DatasetValidationError(
            "Dataset file changed since the split was created; re-run notebook 01."
        )
    df = load_pima(cfg)
    X, y = df[cfg.features], df[cfg.target]
    tr, te = split["train_indices"], split["test_indices"]
    return X.iloc[tr], X.iloc[te], y.iloc[tr], y.iloc[te]
