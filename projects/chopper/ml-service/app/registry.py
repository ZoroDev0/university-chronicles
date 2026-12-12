"""Loads trained artifacts once at start-up; never trains anything."""
from __future__ import annotations

import json
import logging
import threading
from dataclasses import dataclass, field

import numpy as np
import pandas as pd

from training.artifacts import MODEL_SPECS, load_artifact
from training.config import ChopperConfig, load_config
from training.explain import ChopperExplainer, contributions, explanation_text
from training.preprocessing import FEATURES, INVALID_ZERO_FEATURES

log = logging.getLogger("chopper.registry")


@dataclass
class LoadedModel:
    name: str
    bundle: dict
    _explainer: ChopperExplainer | None = None
    _lock: threading.Lock = field(default_factory=threading.Lock)

    @property
    def metadata(self) -> dict:
        return self.bundle["metadata"]

    @property
    def threshold(self) -> float:
        return float(self.metadata["decision_threshold"])

    def explainer(self) -> ChopperExplainer:
        if self._explainer is None:
            self._explainer = ChopperExplainer(
                self.bundle["pipeline"], self.metadata["explainer_kind"], self.bundle["background_X"], max_background=100
            )
        return self._explainer

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        return self.bundle["deployed_estimator"].predict_proba(X[FEATURES])[:, 1]

    def explain(self, X: pd.DataFrame, top_k: int) -> list[dict]:
        with self._lock:  # SHAP explainers are not guaranteed thread-safe
            exp = self.explainer()
            res = exp.explain(X[FEATURES])
            out_vals = exp.model_output(X[FEATURES])
        out = []
        for i in range(len(X)):
            c = contributions(res, i)
            out.append({
                "method": "SHAP",
                "explainer": type(exp._explainer).__name__,
                "output_space": res.output_space,
                "base_value": res.base_value,
                "explained_output": float(out_vals[i]),
                "contributions": c[:top_k],
                "text": explanation_text(c, res.output_space),
                "note": "SHAP values decompose the uncalibrated model output (explained_output) relative to a "
                        "training background sample; calibration, if used, is a monotone transform of it.",
            })
        return out


class ModelRegistry:
    def __init__(self, cfg: ChopperConfig | None = None):
        self.cfg = cfg or load_config()
        self.models: dict[str, LoadedModel] = {}
        self.errors: dict[str, str] = {}
        self.selection: dict | None = None

    def load(self) -> "ModelRegistry":
        for name in MODEL_SPECS:
            try:
                self.models[name] = LoadedModel(name, load_artifact(name, self.cfg))
                log.info("loaded artifact %s", name)
            except FileNotFoundError as e:
                self.errors[name] = str(e)
                log.warning("artifact missing: %s", name)
        sel = self.cfg.results_dir / "model_selection.json"
        if sel.exists():
            self.selection = json.loads(sel.read_text())
        return self

    @property
    def default_model(self) -> str | None:
        if self.selection and self.selection.get("selected_model") in self.models:
            return self.selection["selected_model"]
        return next(iter(self.models), None)

    def get(self, name: str | None) -> LoadedModel:
        name = name or self.default_model
        if name not in MODEL_SPECS:
            raise KeyError(f"Unknown model '{name}'. Available: {sorted(self.models)}")
        if name not in self.models:
            raise LookupError(f"Model '{name}' has not been trained (no artifact).")
        return self.models[name]


def to_frame(records: list[dict]) -> tuple[pd.DataFrame, list[list[str]]]:
    """Build the model input frame and list which invalid zeros will be treated as missing."""
    df = pd.DataFrame(records, columns=FEATURES).astype(float)
    missing = [[f for f in INVALID_ZERO_FEATURES if r[f] == 0] for r in records]
    return df, missing
