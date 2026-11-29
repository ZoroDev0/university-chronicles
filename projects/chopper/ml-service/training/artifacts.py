"""Model registry and artifact persistence (joblib bundle + JSON metadata)."""
from __future__ import annotations

import json
import platform
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np

from .config import ChopperConfig, load_config
from .data import file_sha256

MODEL_SPECS = {
    "logistic_regression": {"display_name": "Logistic Regression", "explainer": "linear", "mandatory": True, "notebook": "02_logistic_regression.ipynb"},
    "knn": {"display_name": "K-Nearest Neighbors", "explainer": "kernel", "mandatory": True, "notebook": "03_knn.ipynb"},
    "decision_tree": {"display_name": "Decision Tree", "explainer": "tree", "mandatory": True, "notebook": "04_decision_tree.ipynb"},
    "random_forest": {"display_name": "Random Forest", "explainer": "tree", "mandatory": True, "notebook": "05_random_forest.ipynb"},
    "xgboost": {"display_name": "XGBoost", "explainer": "tree", "mandatory": False, "notebook": "06_xgboost.ipynb"},
    "svm": {"display_name": "Support Vector Machine", "explainer": "kernel", "mandatory": False, "notebook": "07_svm.ipynb"},
}

MANDATORY_MODELS = [m for m, s in MODEL_SPECS.items() if s["mandatory"]]
ARTIFACT_FILE = "model.joblib"
METADATA_FILE = "metadata.json"


def dependency_versions() -> dict[str, str]:
    import importlib

    out = {"python": platform.python_version()}
    for mod in ["numpy", "pandas", "scipy", "sklearn", "imblearn", "xgboost", "shap", "lime", "joblib"]:
        try:
            out[mod] = importlib.import_module(mod).__version__
        except Exception:  # pragma: no cover
            out[mod] = "not-installed"
    return out


def _jsonable(obj):
    if isinstance(obj, dict):
        return {str(k): _jsonable(v) for k, v in obj.items() if not str(k).startswith("_")}
    if isinstance(obj, (list, tuple)):
        return [_jsonable(v) for v in obj]
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating,)):
        return None if np.isnan(obj) else float(obj)
    if isinstance(obj, np.ndarray):
        return _jsonable(obj.tolist())
    if isinstance(obj, float) and np.isnan(obj):
        return None
    if obj is None or isinstance(obj, (str, int, float, bool)):
        return obj
    return str(obj)


def write_json(path: Path, payload) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(_jsonable(payload), indent=2))


def save_artifact(
    model_name: str,
    *,
    pipeline,
    deployed_estimator,
    threshold: float,
    hyperparameters: dict,
    metrics: dict,
    calibration_method: str,
    background_X,
    version: str = "1.0.0",
    cfg: ChopperConfig | None = None,
) -> Path:
    """Persist the trained pipeline bundle and its metadata.

    ``pipeline``          tuned, uncalibrated pipeline (used for SHAP / LIME)
    ``deployed_estimator`` estimator whose predict_proba is served (calibrated or the pipeline itself)
    """
    cfg = cfg or load_config()
    spec = MODEL_SPECS[model_name]
    out_dir = cfg.artifacts_dir / model_name
    out_dir.mkdir(parents=True, exist_ok=True)
    metadata = {
        "model_name": model_name,
        "display_name": spec["display_name"],
        "model_version": version,
        "mandatory": spec["mandatory"],
        "notebook": spec["notebook"],
        "explainer_kind": spec["explainer"],
        "feature_order": list(cfg.features),
        "target": cfg.target,
        "classes": {"0": "Non-diabetic", "1": "Diabetic"},
        "training_dataset_id": cfg.pima["id"],
        "training_dataset_sha256": file_sha256(cfg.pima_path),
        "random_seed": cfg.seed,
        "hyperparameters": hyperparameters,
        "decision_threshold": float(threshold),
        "calibration_method": calibration_method,
        "pipeline_steps": [name for name, _ in pipeline.steps],
        "metrics": metrics,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "dependencies": dependency_versions(),
    }
    bundle = {
        "metadata": _jsonable(metadata),
        "pipeline": pipeline,
        "deployed_estimator": deployed_estimator,
        "background_X": background_X.reset_index(drop=True),
    }
    joblib.dump(bundle, out_dir / ARTIFACT_FILE, compress=3)
    write_json(out_dir / METADATA_FILE, metadata)
    return out_dir


def load_artifact(model_name: str, cfg: ChopperConfig | None = None) -> dict:
    cfg = cfg or load_config()
    if model_name not in MODEL_SPECS:
        raise KeyError(f"Unknown model '{model_name}'")
    path = cfg.artifacts_dir / model_name / ARTIFACT_FILE
    if not path.exists():
        raise FileNotFoundError(f"No trained artifact for '{model_name}' at {path}")
    return joblib.load(path)
