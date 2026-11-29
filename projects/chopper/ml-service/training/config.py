"""Configuration loading for CHOPPER training and inference.

All paths in ``config/chopper.yaml`` are resolved relative to the ml-service root so
that notebooks, scripts, tests and the FastAPI service share exactly one definition.
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

import yaml

ML_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CONFIG = ML_ROOT / "config" / "chopper.yaml"


@dataclass(frozen=True)
class ChopperConfig:
    raw: dict[str, Any]

    # ---- generic accessors -------------------------------------------------
    @property
    def seed(self) -> int:
        return int(self.raw["random_seed"])

    @property
    def pima(self) -> dict[str, Any]:
        return self.raw["datasets"]["pima"]

    @property
    def cdc(self) -> dict[str, Any]:
        return self.raw["datasets"]["cdc"]

    @property
    def features(self) -> list[str]:
        return list(self.pima["features"])

    @property
    def target(self) -> str:
        return self.pima["target"]

    @property
    def invalid_zero_features(self) -> list[str]:
        return list(self.pima["invalid_zero_features"])

    @property
    def n_splits(self) -> int:
        return int(self.raw["cv"]["n_splits"])

    @property
    def test_size(self) -> float:
        return float(self.raw["split"]["test_size"])

    @property
    def threshold(self) -> dict[str, Any]:
        return self.raw["threshold"]

    @property
    def ece_bins(self) -> int:
        return int(self.raw["calibration"]["ece_bins"])

    @property
    def input_ranges(self) -> dict[str, tuple[float, float]]:
        return {k: (float(v[0]), float(v[1])) for k, v in self.raw["input_ranges"].items()}

    @property
    def disclaimer(self) -> str:
        return " ".join(self.raw["disclaimer"].split())

    # ---- paths ---------------------------------------------------------------
    def _path(self, value: str) -> Path:
        p = Path(value)
        return p if p.is_absolute() else ML_ROOT / p

    @property
    def pima_path(self) -> Path:
        return self._path(os.environ.get("CHOPPER_PIMA_PATH", self.pima["path"]))

    @property
    def cdc_path(self) -> Path:
        return self._path(os.environ.get("CHOPPER_CDC_PATH", self.cdc["path"]))

    @property
    def artifacts_dir(self) -> Path:
        return self._path(os.environ.get("CHOPPER_ARTIFACTS_DIR", self.raw["paths"]["artifacts"]))

    @property
    def graphs_dir(self) -> Path:
        return self._path(os.environ.get("CHOPPER_GRAPHS_DIR", self.raw["paths"]["graphs"]))

    @property
    def results_dir(self) -> Path:
        return self._path(os.environ.get("CHOPPER_RESULTS_DIR", self.raw["paths"]["results"]))


@lru_cache(maxsize=4)
def load_config(path: str | os.PathLike | None = None) -> ChopperConfig:
    cfg_path = Path(path or os.environ.get("CHOPPER_CONFIG", DEFAULT_CONFIG))
    with open(cfg_path, encoding="utf-8") as fh:
        return ChopperConfig(yaml.safe_load(fh))
