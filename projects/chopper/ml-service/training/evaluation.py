"""Metrics, cross-validation, threshold optimisation and calibration analysis.

Rule enforced by this module's API: nothing here ever receives the test set during
selection. Threshold and calibration choices use out-of-fold (OOF) predictions on
the TRAINING data only; test metrics are computed once, for reporting.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.base import clone
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    fbeta_score,
    log_loss,
    make_scorer,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_predict, cross_validate


def make_cv(n_splits: int, seed: int) -> StratifiedKFold:
    return StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=seed)


def specificity_score(y_true, y_pred) -> float:
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    return float(tn / (tn + fp)) if (tn + fp) else 0.0


SCORING = {
    "accuracy": "accuracy",
    "precision": make_scorer(precision_score, zero_division=0),
    "recall": "recall",
    "specificity": make_scorer(specificity_score),
    "f1": "f1",
    "roc_auc": "roc_auc",
    "pr_auc": "average_precision",
    "neg_brier": "neg_brier_score",
}

# Scorers usable without predict_proba (e.g. SVC(probability=False) during tuning).
TUNING_SCORING = {k: v for k, v in SCORING.items() if k != "neg_brier"}


def compute_metrics(y_true, proba, threshold: float = 0.5) -> dict:
    """All mandatory metrics for one set of probabilities at one threshold."""
    y_true = np.asarray(y_true).astype(int)
    proba = np.asarray(proba, dtype=float)
    y_pred = (proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    return {
        "threshold": float(threshold),
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, zero_division=0)),
        "specificity": float(tn / (tn + fp)) if (tn + fp) else 0.0,
        "f1": float(f1_score(y_true, y_pred, zero_division=0)),
        "roc_auc": float(roc_auc_score(y_true, proba)),
        "pr_auc": float(average_precision_score(y_true, proba)),
        "brier": float(brier_score_loss(y_true, proba)),
        "log_loss": float(log_loss(y_true, np.clip(proba, 1e-15, 1 - 1e-15))),
        "tp": int(tp),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "n": int(len(y_true)),
    }


def cross_validated_scores(estimator, X, y, cv, n_jobs: int = -1) -> dict:
    """5-fold CV (train and validation fold scores) for the final configuration."""
    res = cross_validate(estimator, X, y, cv=cv, scoring=SCORING, return_train_score=True, n_jobs=n_jobs)
    out: dict[str, dict] = {}
    for key in SCORING:
        name = "brier" if key == "neg_brier" else key
        sign = -1.0 if key == "neg_brier" else 1.0
        val = sign * res[f"test_{key}"]
        trn = sign * res[f"train_{key}"]
        out[name] = {
            "cv_mean": float(np.mean(val)),
            "cv_std": float(np.std(val)),
            "cv_folds": [float(v) for v in val],
            "train_fold_mean": float(np.mean(trn)),
        }
    return out


def oof_probabilities(estimator, X, y, cv, n_jobs: int = -1) -> np.ndarray:
    return cross_val_predict(estimator, X, y, cv=cv, method="predict_proba", n_jobs=n_jobs)[:, 1]


def optimize_threshold(y_true, proba, objective: str = "min_recall", target_recall: float = 0.85, beta: float = 2.0,
                       start=0.05, stop=0.95, step=0.01) -> dict:
    """Choose the decision threshold on OOF *training* probabilities.

    objective = "min_recall": the highest threshold whose recall >= target_recall
                (i.e. maximise specificity subject to a sensitivity floor - a screening rule).
    objective = "f_beta":     the threshold maximising F-beta.
    """
    y_true = np.asarray(y_true).astype(int)
    grid = np.round(np.arange(start, stop + 1e-9, step), 4)
    recall, spec, f1, fb = [], [], [], []
    for t in grid:
        pred = (proba >= t).astype(int)
        recall.append(recall_score(y_true, pred, zero_division=0))
        spec.append(specificity_score(y_true, pred))
        f1.append(f1_score(y_true, pred, zero_division=0))
        fb.append(fbeta_score(y_true, pred, beta=beta, zero_division=0))
    recall, spec = np.array(recall), np.array(spec)
    if objective == "min_recall":
        ok = np.where(recall >= target_recall)[0]
        best = int(ok.max()) if len(ok) else 0
        desc = f"highest threshold with out-of-fold recall >= {target_recall:.2f} (maximises specificity under a sensitivity floor)"
    elif objective == "f_beta":
        best = int(np.argmax(fb))
        desc = f"maximise F{beta:g} on out-of-fold training probabilities"
    else:
        raise ValueError(objective)
    return {
        "objective": objective,
        "description": desc,
        "target_recall": target_recall,
        "beta": beta,
        "threshold": float(grid[best]),
        "oof_recall": float(recall[best]),
        "oof_specificity": float(spec[best]),
        "oof_f1": float(f1[best]),
        "grid": [float(t) for t in grid],
        "recall_curve": recall.tolist(),
        "specificity_curve": spec.tolist(),
        "f1_curve": [float(v) for v in f1],
        "fbeta_curve": [float(v) for v in fb],
    }


def expected_calibration_error(y_true, proba, n_bins: int = 10) -> float:
    """ECE with equal-width bins over [0, 1]: sum_b (n_b/N) * |acc_b - conf_b|."""
    y_true = np.asarray(y_true)
    proba = np.asarray(proba)
    edges = np.linspace(0.0, 1.0, n_bins + 1)
    ids = np.clip(np.digitize(proba, edges[1:-1], right=True), 0, n_bins - 1)
    ece = 0.0
    for b in range(n_bins):
        mask = ids == b
        if mask.any():
            ece += mask.mean() * abs(y_true[mask].mean() - proba[mask].mean())
    return float(ece)


def calibration_report(y_true, proba, n_bins: int = 10) -> dict:
    frac_pos, mean_pred = calibration_curve(y_true, proba, n_bins=n_bins, strategy="uniform")
    return {
        "brier": float(brier_score_loss(y_true, proba)),
        "ece": expected_calibration_error(y_true, proba, n_bins),
        "log_loss": float(log_loss(y_true, np.clip(proba, 1e-15, 1 - 1e-15))),
        "curve_mean_predicted": [float(v) for v in mean_pred],
        "curve_fraction_positive": [float(v) for v in frac_pos],
    }


def compare_calibration(estimator, X, y, cv, n_bins: int = 10, n_jobs: int = -1) -> dict:
    """Raw vs sigmoid (Platt) vs isotonic, judged on OOF training probabilities.

    Calibrated variants use an inner 5-fold CalibratedClassifierCV fitted inside each
    outer training fold, so calibration data never overlaps the evaluated fold.
    """
    results = {}
    probas = {}
    variants = {
        "raw": clone(estimator),
        "sigmoid": CalibratedClassifierCV(clone(estimator), method="sigmoid", cv=5),
        "isotonic": CalibratedClassifierCV(clone(estimator), method="isotonic", cv=5),
    }
    for name, est in variants.items():
        p = oof_probabilities(est, X, y, cv, n_jobs=n_jobs)
        probas[name] = p
        results[name] = calibration_report(y, p, n_bins)
    selected = min(results, key=lambda k: results[k]["brier"])
    return {
        "selection_rule": "lowest out-of-fold Brier score on training data",
        "selected_method": selected,
        "methods": results,
        "_oof_probas": probas,  # stripped before JSON serialisation
    }


def overfitting_table(train_metrics: dict, cv_scores: dict, test_metrics: dict, keys=None) -> pd.DataFrame:
    keys = keys or ["accuracy", "precision", "recall", "f1", "roc_auc", "brier"]
    rows = []
    for k in keys:
        rows.append(
            {
                "metric": k,
                "train (full fit)": train_metrics[k],
                "cv mean (validation)": cv_scores[k]["cv_mean"],
                "cv std": cv_scores[k]["cv_std"],
                "test": test_metrics[k],
                "train - test gap": train_metrics[k] - test_metrics[k],
            }
        )
    return pd.DataFrame(rows).set_index("metric")
