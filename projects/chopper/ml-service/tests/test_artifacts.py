import json

import numpy as np
import pandas as pd
import pytest

from training.artifacts import MODEL_SPECS, load_artifact
from training.data import load_split
from training.explain import ChopperExplainer

REQUIRED_META = ["model_name", "model_version", "feature_order", "training_dataset_id", "random_seed",
                 "hyperparameters", "metrics", "trained_at", "dependencies", "decision_threshold", "calibration_method"]


@pytest.mark.parametrize("name", list(MODEL_SPECS))
def test_artifact_loads_and_reproduces_saved_test_probabilities(name, cfg):
    bundle = load_artifact(name, cfg)
    for k in REQUIRED_META:
        assert k in bundle["metadata"], k
    _, X_test, _, _ = load_split(cfg)
    p = bundle["deployed_estimator"].predict_proba(X_test)[:, 1]
    assert ((p >= 0) & (p <= 1)).all()
    saved = pd.read_csv(cfg.results_dir / name / "test_predictions.csv", index_col=0)
    assert np.allclose(p, saved["proba"].values, atol=1e-9)


@pytest.mark.parametrize("name", list(MODEL_SPECS))
def test_shap_values_are_additive(name, cfg):
    bundle = load_artifact(name, cfg)
    _, X_test, _, _ = load_split(cfg)
    exp = ChopperExplainer(bundle["pipeline"], bundle["metadata"]["explainer_kind"], bundle["background_X"], max_background=30)
    res = exp.explain(X_test.iloc[:3])
    assert res.values.shape == (3, 8)
    assert np.allclose(res.base_value + res.values.sum(axis=1), exp.model_output(X_test.iloc[:3]), atol=1e-4)


def test_unknown_artifact_rejected(cfg):
    with pytest.raises(KeyError):
        load_artifact("../secrets", cfg)


def test_metrics_json_is_consistent_with_metadata(cfg):
    for name in MODEL_SPECS:
        r = json.loads((cfg.results_dir / name / "metrics.json").read_text())
        meta = json.loads((cfg.artifacts_dir / name / "metadata.json").read_text())
        assert r["threshold"]["threshold"] == meta["decision_threshold"]
