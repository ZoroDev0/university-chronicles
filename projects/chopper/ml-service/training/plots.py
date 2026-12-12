"""Consistent, publication-quality matplotlib helpers (300 dpi PNG)."""
from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import seaborn as sns
from sklearn.metrics import precision_recall_curve, roc_curve

DPI = 300
PALETTE = {"neg": "#3B7DD8", "pos": "#D9534F"}
MODEL_COLORS = {
    "logistic_regression": "#1f77b4",
    "knn": "#ff7f0e",
    "decision_tree": "#2ca02c",
    "random_forest": "#d62728",
    "xgboost": "#9467bd",
    "svm": "#8c564b",
}
UNITS = {
    "Pregnancies": "count",
    "Glucose": "mg/dL (2-h OGTT plasma)",
    "BloodPressure": "mm Hg (diastolic)",
    "SkinThickness": "mm (triceps skinfold)",
    "Insulin": "µU/mL (2-h serum)",
    "BMI": "kg/m²",
    "DiabetesPedigreeFunction": "unitless score",
    "Age": "years",
}


def setup_style():
    sns.set_theme(style="whitegrid", context="notebook")
    plt.rcParams.update({"figure.dpi": 110, "savefig.dpi": DPI, "axes.titleweight": "bold", "axes.titlesize": 13})


def save(fig, path: Path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, dpi=DPI, bbox_inches="tight", facecolor="white")
    return path


def confusion_matrix_plot(cm: np.ndarray, title: str, ax=None):
    ax = ax or plt.subplots(figsize=(5.2, 4.4))[1]
    labels = np.array([[f"TN\n{cm[0,0]}", f"FP\n{cm[0,1]}"], [f"FN\n{cm[1,0]}", f"TP\n{cm[1,1]}"]])
    sns.heatmap(cm, annot=labels, fmt="", cmap="Blues", cbar=True, ax=ax,
                xticklabels=["Non-diabetic (0)", "Diabetic (1)"], yticklabels=["Non-diabetic (0)", "Diabetic (1)"],
                cbar_kws={"label": "Number of patients"}, annot_kws={"fontsize": 12})
    ax.set_xlabel("Predicted class")
    ax.set_ylabel("Actual class")
    ax.set_title(title)
    return ax


def roc_plot(curves: dict, title: str, ax=None):
    """curves: {label: (y_true, proba, color)}"""
    ax = ax or plt.subplots(figsize=(6, 5.2))[1]
    from sklearn.metrics import roc_auc_score

    for label, (y, p, color) in curves.items():
        fpr, tpr, _ = roc_curve(y, p)
        ax.plot(fpr, tpr, lw=2, color=color, label=f"{label} (AUC = {roc_auc_score(y, p):.3f})")
    ax.plot([0, 1], [0, 1], "--", color="grey", lw=1, label="Chance (AUC = 0.500)")
    ax.set_xlabel("False positive rate (1 − specificity)")
    ax.set_ylabel("True positive rate (sensitivity / recall)")
    ax.set_title(title)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1.02)
    ax.legend(loc="lower right", fontsize=9)
    return ax


def pr_plot(curves: dict, title: str, prevalence: float, ax=None):
    ax = ax or plt.subplots(figsize=(6, 5.2))[1]
    from sklearn.metrics import average_precision_score

    for label, (y, p, color) in curves.items():
        prec, rec, _ = precision_recall_curve(y, p)
        ax.plot(rec, prec, lw=2, color=color, label=f"{label} (AP = {average_precision_score(y, p):.3f})")
    ax.axhline(prevalence, ls="--", color="grey", lw=1, label=f"No-skill baseline (prevalence = {prevalence:.3f})")
    ax.set_xlabel("Recall (sensitivity)")
    ax.set_ylabel("Precision (positive predictive value)")
    ax.set_title(title)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1.02)
    ax.legend(loc="lower left", fontsize=9)
    return ax


def calibration_plot(reports: dict, title: str, ax=None):
    """reports: {label: calibration_report dict}"""
    ax = ax or plt.subplots(figsize=(6, 5.2))[1]
    ax.plot([0, 1], [0, 1], "--", color="grey", lw=1, label="Perfect calibration")
    for label, rep in reports.items():
        ax.plot(rep["curve_mean_predicted"], rep["curve_fraction_positive"], marker="o", lw=1.8,
                label=f"{label} (Brier {rep['brier']:.3f}, ECE {rep['ece']:.3f})")
    ax.set_xlabel("Mean predicted probability (per bin)")
    ax.set_ylabel("Observed fraction of diabetic patients")
    ax.set_title(title)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.legend(loc="upper left", fontsize=9)
    return ax


def threshold_plot(th: dict, title: str, ax=None):
    ax = ax or plt.subplots(figsize=(6, 4))[1]
    ax.plot(th["grid"], th["recall_curve"], lw=2, color=PALETTE["pos"], label="Recall (sensitivity)")
    ax.plot(th["grid"], th["specificity_curve"], lw=2, color=PALETTE["neg"], label="Specificity")
    ax.plot(th["grid"], th["f1_curve"], lw=1.5, color="#444", ls="-.", label="F1 score")
    if th["objective"] == "min_recall":
        ax.axhline(th["target_recall"], color=PALETTE["pos"], ls=":", lw=1, label=f"Recall floor = {th['target_recall']:.2f}")
    ax.axvline(th["threshold"], color="black", ls="--", label=f"Selected threshold = {th['threshold']:.2f}")
    ax.axvline(0.5, color="grey", ls=":", label="Default threshold = 0.50")
    ax.set_xlabel("Decision threshold on model probability")
    ax.set_ylabel("Score (out-of-fold, training data)")
    ax.set_title(title)
    ax.set_ylim(0, 1.02)
    ax.legend(fontsize=8, loc="lower left")
    return ax


def importance_bar(importance: dict, title: str, xlabel: str, ax=None, color="#3B7DD8"):
    ax = ax or plt.subplots(figsize=(6.5, 4.2))[1]
    items = sorted(importance.items(), key=lambda t: t[1])
    ax.barh([k for k, _ in items], [v for _, v in items], color=color)
    ax.set_xlabel(xlabel)
    ax.set_ylabel("Feature")
    ax.set_title(title)
    return ax


def learning_curve_plot(sizes, train_scores, val_scores, title: str, metric="ROC-AUC", ax=None):
    ax = ax or plt.subplots(figsize=(6, 4.2))[1]
    for scores, label, color in [(train_scores, "Training folds", "#1f77b4"), (val_scores, "Validation folds", "#d62728")]:
        m, s = scores.mean(axis=1), scores.std(axis=1)
        ax.plot(sizes, m, marker="o", color=color, label=label)
        ax.fill_between(sizes, m - s, m + s, alpha=0.15, color=color)
    ax.set_xlabel("Number of training samples")
    ax.set_ylabel(f"{metric} (5-fold CV)")
    ax.set_title(title)
    ax.legend(loc="lower right")
    return ax
