"""SHAP and LIME explanations shared by notebooks and the inference API.

Explainer per model family
--------------------------
* ``tree``   (Decision Tree, Random Forest, XGBoost): TreeExplainer, interventional,
  output = probability of class 1.
* ``linear`` (Logistic Regression): LinearExplainer on standardised inputs,
  output = log-odds of class 1.
* ``kernel`` (KNN, SVM): model-agnostic exact Shapley values (2^8 coalitions)
  with an independent background masker, output = probability of class 1.

SHAP explains the *uncalibrated* fitted pipeline. When a calibrated estimator is
deployed, calibration is a monotone map of that score, so the sign and ranking of
contributions are preserved, but the additive values sum to the base model output.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import shap

from .preprocessing import FEATURES, imputed_features, model_input


@dataclass
class ShapResult:
    values: np.ndarray        # (n, n_features)
    base_value: float
    data: np.ndarray          # imputed feature values in original units (n, n_features)
    output_space: str
    feature_names: list[str]

    def to_explanation(self) -> shap.Explanation:
        return shap.Explanation(
            values=self.values,
            base_values=np.full(len(self.values), self.base_value),
            data=self.data,
            feature_names=self.feature_names,
        )


class ChopperExplainer:
    def __init__(self, pipeline, kind: str, background_X, max_background: int = 100, seed: int = 42):
        self.pipeline = pipeline
        self.kind = kind
        self.model = pipeline[-1]
        bg = model_input(pipeline, background_X)
        if len(bg) > max_background:
            rng = np.random.default_rng(seed)
            bg = bg[rng.choice(len(bg), max_background, replace=False)]
        self.background = bg
        if kind == "tree":
            self._explainer = shap.TreeExplainer(
                self.model, data=bg, model_output="probability", feature_perturbation="interventional"
            )
            self.output_space = "probability"
        elif kind == "linear":
            self._explainer = shap.LinearExplainer(self.model, bg)
            self.output_space = "log-odds"
        elif kind == "kernel":
            model = self.model
            self._explainer = shap.explainers.Exact(
                lambda Z: model.predict_proba(Z)[:, 1],
                shap.maskers.Independent(bg, max_samples=len(bg)),
            )
            self.output_space = "probability"
        else:
            raise ValueError(f"Unknown explainer kind: {kind}")

    def explain(self, X) -> ShapResult:
        Z = model_input(self.pipeline, X)
        if self.kind == "kernel":
            exp = self._explainer(Z)
            values = np.asarray(exp.values)
            base = float(np.ravel(exp.base_values)[0])
        else:
            values = self._explainer.shap_values(Z)
            base_raw = self._explainer.expected_value
            values = np.asarray(values)
            if values.ndim == 3:            # (n, features, classes) -> class 1
                values = values[:, :, 1]
                base_raw = np.ravel(base_raw)[1]
            elif isinstance(values, list):  # pragma: no cover - old shap API
                values = np.asarray(values[1])
                base_raw = np.ravel(base_raw)[1]
            base = float(np.ravel(base_raw)[-1]) if np.ndim(base_raw) else float(base_raw)
        return ShapResult(
            values=values,
            base_value=base,
            data=imputed_features(self.pipeline, X),
            output_space=self.output_space,
            feature_names=list(FEATURES),
        )

    def model_output(self, X) -> np.ndarray:
        """The quantity whose additive decomposition SHAP returns."""
        Z = model_input(self.pipeline, X)
        if self.output_space == "log-odds":
            return self.model.decision_function(Z)
        return self.model.predict_proba(Z)[:, 1]


def contributions(result: ShapResult, row: int = 0, top_k: int | None = None) -> list[dict]:
    """Per-feature contributions for one row, sorted by absolute magnitude."""
    items = [
        {
            "feature": f,
            "value": float(result.data[row, i]),
            "shap_value": float(result.values[row, i]),
            "direction": "increases" if result.values[row, i] > 0 else ("decreases" if result.values[row, i] < 0 else "neutral"),
        }
        for i, f in enumerate(result.feature_names)
    ]
    items.sort(key=lambda d: abs(d["shap_value"]), reverse=True)
    return items[:top_k] if top_k else items


def explanation_text(contribs: list[dict], output_space: str, top_k: int = 3) -> str:
    """Plain-language summary derived only from the SHAP values (no causal claims)."""
    unit = "probability points" if output_space == "probability" else "log-odds units"
    up = [c for c in contribs if c["shap_value"] > 0][:top_k]
    down = [c for c in contribs if c["shap_value"] < 0][:top_k]

    def fmt(c):
        mag = c["shap_value"] * (100 if output_space == "probability" else 1)
        return f"{c['feature']} = {c['value']:.4g} ({mag:+.2f} {unit})"

    parts = []
    if up:
        parts.append("Features that pushed the model output towards the diabetic class: " + "; ".join(fmt(c) for c in up) + ".")
    if down:
        parts.append("Features that pushed it towards the non-diabetic class: " + "; ".join(fmt(c) for c in down) + ".")
    parts.append(
        "These attributions describe how this trained model responded to the inputs relative to a "
        "background sample of the training data; they are not causal effects and not medical advice."
    )
    return " ".join(parts)


def global_importance(result: ShapResult) -> dict[str, float]:
    mean_abs = np.abs(result.values).mean(axis=0)
    return {f: float(v) for f, v in sorted(zip(result.feature_names, mean_abs), key=lambda t: -t[1])}


# ---------------------------------------------------------------------------
# LIME
# ---------------------------------------------------------------------------
def lime_explainer(pipeline, X_train, seed: int = 42):
    from lime.lime_tabular import LimeTabularExplainer

    return LimeTabularExplainer(
        training_data=imputed_features(pipeline, X_train),
        feature_names=list(FEATURES),
        class_names=["Non-diabetic", "Diabetic"],
        mode="classification",
        discretize_continuous=True,
        random_state=seed,
    )


def lime_explain(pipeline, explainer, x_row, num_samples: int = 3000) -> list[dict]:
    import pandas as pd

    def predict_fn(arr):
        return pipeline.predict_proba(pd.DataFrame(arr, columns=FEATURES))

    exp = explainer.explain_instance(
        imputed_features(pipeline, x_row)[0], predict_fn, num_features=len(FEATURES), num_samples=num_samples
    )
    return [{"rule": rule, "weight": float(w)} for rule, w in exp.as_list(label=1)]
