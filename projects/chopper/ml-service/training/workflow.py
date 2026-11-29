"""Step functions used by every per-model notebook (02-07).

Each notebook tunes ITS OWN model; these helpers only standardise the evaluation,
explainability and persistence steps so results are comparable across notebooks.
"""
from __future__ import annotations

import json
import time
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import shap
from sklearn.base import clone
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import learning_curve

from . import plots
from .artifacts import MODEL_SPECS, save_artifact, write_json
from .config import load_config
from .evaluation import (
    calibration_report,
    compare_calibration,
    compute_metrics,
    cross_validated_scores,
    make_cv,
    oof_probabilities,
    optimize_threshold,
    overfitting_table,
)
from .explain import ChopperExplainer, contributions, explanation_text, global_importance, lime_explain, lime_explainer
from .preprocessing import FEATURES, model_input


class ModelStudy:
    """Collects everything one notebook produces for one model."""

    def __init__(self, model_name: str):
        self.cfg = load_config()
        self.name = model_name
        self.spec = MODEL_SPECS[model_name]
        self.cv = make_cv(self.cfg.n_splits, self.cfg.seed)
        self.graph_dir = self.cfg.graphs_dir / model_name
        self.result_dir = self.cfg.results_dir / model_name
        self.graph_dir.mkdir(parents=True, exist_ok=True)
        self.result_dir.mkdir(parents=True, exist_ok=True)
        self.results: dict = {
            "model_name": model_name,
            "display_name": self.spec["display_name"],
            "mandatory": self.spec["mandatory"],
            "explainer_kind": self.spec["explainer"],
            "notebook": self.spec["notebook"],
            "graphs": [],
        }
        plots.setup_style()

    # ------------------------------------------------------------------ utils
    def savefig(self, fig, filename: str, caption: str):
        path = plots.save(fig, self.graph_dir / filename)
        rel = path.relative_to(self.cfg.graphs_dir).as_posix()
        self.results["graphs"] = [g for g in self.results["graphs"] if g["path"] != rel]
        self.results["graphs"].append({"path": rel, "caption": caption})
        return path

    # --------------------------------------------------------------- tuning
    def record_search(self, search, search_type: str, param_space, elapsed_s: float) -> pd.DataFrame:
        cvr = pd.DataFrame(search.cv_results_)
        cols = [c for c in cvr.columns if c.startswith("param_")] + [
            c for c in ["mean_test_roc_auc", "std_test_roc_auc", "mean_test_recall", "mean_test_f1", "mean_test_accuracy", "rank_test_roc_auc"] if c in cvr
        ]
        table = cvr[cols].sort_values("rank_test_roc_auc")
        table.to_csv(self.result_dir / "tuning_results.csv", index=False)
        self.results["tuning"] = {
            "search_type": search_type,
            "refit_metric": "roc_auc (5-fold stratified CV on training set)",
            "n_candidates": int(len(cvr)),
            "param_space": {
                k.replace("model__", ""): [str(x) for x in v] if isinstance(v, (list, tuple, np.ndarray)) else str(v)
                for k, v in (param_space if isinstance(param_space, dict) else {}).items()
            },
            "best_cv_roc_auc": float(search.best_score_),
            "elapsed_seconds": round(elapsed_s, 1),
        }
        best = {k.replace("model__", ""): v for k, v in search.best_params_.items()}
        self.results["best_params"] = best
        return table

    # ----------------------------------------------------------- validation
    def cross_validate(self, estimator, X, y):
        scores = cross_validated_scores(estimator, X, y, self.cv)
        self.results["cv"] = scores
        return pd.DataFrame({k: {"cv_mean": v["cv_mean"], "cv_std": v["cv_std"], "train_fold_mean": v["train_fold_mean"]} for k, v in scores.items()}).T

    def threshold_and_calibration(self, estimator, X, y):
        cal = compare_calibration(estimator, X, y, self.cv, n_bins=self.cfg.ece_bins)
        method = cal["selected_method"]
        oof = cal["_oof_probas"][method]
        th_cfg = self.cfg.threshold
        th = optimize_threshold(y, oof, objective=th_cfg["objective"], target_recall=th_cfg["target_recall"], beta=th_cfg["beta"],
                                start=th_cfg["grid_start"], stop=th_cfg["grid_stop"], step=th_cfg["grid_step"])
        self.oof_proba = oof
        self.results["calibration"] = {k: v for k, v in cal.items() if not k.startswith("_")}
        self.results["threshold"] = th
        self.results["validation_oof"] = {
            "description": "Out-of-fold predictions on the training set (5-fold), deployed probability source",
            "at_default_0.5": compute_metrics(y, oof, 0.5),
            "at_selected_threshold": compute_metrics(y, oof, th["threshold"]),
        }
        pd.DataFrame({"y_true": np.asarray(y), "oof_proba": oof}, index=y.index).to_csv(self.result_dir / "oof_predictions.csv")

        fig, axes = plt.subplots(1, 2, figsize=(13, 5))
        plots.calibration_plot({k.capitalize(): v for k, v in cal["methods"].items()},
                               f"{self.spec['display_name']} — calibration (OOF, training)", ax=axes[0])
        plots.threshold_plot(th, f"{self.spec['display_name']} — threshold optimisation", ax=axes[1])
        fig.tight_layout()
        self.savefig(fig, "calibration_threshold.png", "Calibration curves (raw/sigmoid/isotonic) and threshold optimisation on out-of-fold training predictions")
        return cal, th, fig

    # ----------------------------------------------------------- final fit
    def fit_final(self, estimator, X, y):
        pipeline = clone(estimator).fit(X, y)
        method = self.results["calibration"]["selected_method"]
        if method == "raw":
            deployed = pipeline
        else:
            deployed = CalibratedClassifierCV(clone(estimator), method=method, cv=5).fit(X, y)
        self.pipeline, self.deployed = pipeline, deployed
        return pipeline, deployed

    def evaluate(self, X_train, y_train, X_test, y_test):
        thr = self.results["threshold"]["threshold"]
        p_tr = self.deployed.predict_proba(X_train)[:, 1]
        p_te = self.deployed.predict_proba(X_test)[:, 1]
        p_te_raw = self.pipeline.predict_proba(X_test)[:, 1]
        self.test_proba = p_te
        self.results["train"] = {"at_default_0.5": compute_metrics(y_train, p_tr, 0.5), "at_selected_threshold": compute_metrics(y_train, p_tr, thr)}
        self.results["test"] = {
            "description": "Held-out 20% test set, evaluated once after all choices were fixed",
            "at_default_0.5": compute_metrics(y_test, p_te, 0.5),
            "at_selected_threshold": compute_metrics(y_test, p_te, thr),
            "calibration": calibration_report(y_test, p_te, self.cfg.ece_bins),
        }
        pd.DataFrame({"y_true": np.asarray(y_test), "proba": p_te, "proba_uncalibrated": p_te_raw}, index=y_test.index).to_csv(self.result_dir / "test_predictions.csv")
        ov = overfitting_table(self.results["train"]["at_default_0.5"], self.results["cv"], self.results["test"]["at_default_0.5"])
        gap = ov.loc["roc_auc", "train - test gap"]
        self.results["overfitting"] = {
            "table_at_0.5": ov.reset_index().to_dict(orient="records"),
            "roc_auc_train_test_gap": float(gap),
            "assessment": "substantial overfitting (train-test ROC-AUC gap > 0.10)" if gap > 0.10
            else "moderate overfitting (gap 0.05-0.10)" if gap > 0.05 else "little evidence of overfitting (gap <= 0.05)",
        }
        summary = pd.DataFrame({
            "train @0.5": self.results["train"]["at_default_0.5"],
            "OOF validation @thr": self.results["validation_oof"]["at_selected_threshold"],
            "test @0.5": self.results["test"]["at_default_0.5"],
            f"test @thr={thr:.2f}": self.results["test"]["at_selected_threshold"],
        })
        return summary, ov

    def evaluation_plots(self, y_test):
        thr = self.results["threshold"]["threshold"]
        name = self.spec["display_name"]
        color = plots.MODEL_COLORS[self.name]
        fig, axes = plt.subplots(1, 3, figsize=(18, 5))
        cm = confusion_matrix(y_test, (self.test_proba >= thr).astype(int), labels=[0, 1])
        plots.confusion_matrix_plot(cm, f"{name} — test confusion matrix (threshold {thr:.2f})", ax=axes[0])
        plots.roc_plot({name: (y_test, self.test_proba, color)}, f"{name} — ROC curve (test set)", ax=axes[1])
        plots.pr_plot({name: (y_test, self.test_proba, color)}, f"{name} — precision-recall (test set)", prevalence=float(np.mean(y_test)), ax=axes[2])
        fig.tight_layout()
        self.savefig(fig, "evaluation_test.png", "Test-set confusion matrix, ROC and precision-recall curves")
        return fig

    def learning_curve(self, estimator, X, y):
        sizes, tr, va = learning_curve(estimator, X, y, cv=self.cv, scoring="roc_auc", train_sizes=np.linspace(0.2, 1.0, 6), n_jobs=-1)
        fig, ax = plt.subplots(figsize=(7, 4.5))
        plots.learning_curve_plot(sizes, tr, va, f"{self.spec['display_name']} — learning curve (overfitting diagnostic)", ax=ax)
        self.savefig(fig, "learning_curve.png", "Learning curve: training vs validation ROC-AUC as training size grows")
        self.results["learning_curve"] = {"train_sizes": sizes.tolist(), "train_mean": tr.mean(1).tolist(), "validation_mean": va.mean(1).tolist()}
        return fig

    # ------------------------------------------------------------- SHAP
    def shap_analysis(self, X_train, X_test, y_test, dependence_features: int = 2, interactions: bool = False):
        name = self.spec["display_name"]
        t0 = time.time()
        explainer = ChopperExplainer(self.pipeline, self.spec["explainer"], X_train, max_background=100 if self.spec["explainer"] != "kernel" else 50, seed=self.cfg.seed)
        res = explainer.explain(X_test)
        elapsed = time.time() - t0
        exp = res.to_explanation()
        unit = "probability of diabetic class" if res.output_space == "probability" else "log-odds of diabetic class"
        # additivity check: base + sum(shap) == explained output
        recon = res.base_value + res.values.sum(axis=1)
        max_err = float(np.max(np.abs(recon - explainer.model_output(X_test))))
        imp = global_importance(res)
        pd.DataFrame(res.values, columns=FEATURES, index=X_test.index).to_csv(self.result_dir / "shap_values_test.csv")
        figs = []

        shap.summary_plot(res.values, res.data, feature_names=FEATURES, plot_type="violin", show=False)
        fig = plt.gcf(); fig.suptitle(f"{name} — SHAP summary (violin), test set", fontweight="bold"); plt.xlabel(f"SHAP value ({unit})")
        self.savefig(fig, "shap_summary.png", "SHAP summary (violin) plot on the test set"); figs.append(fig); plt.show()

        shap.plots.beeswarm(exp, max_display=8, show=False)
        fig = plt.gcf(); plt.title(f"{name} — SHAP beeswarm, test set"); plt.xlabel(f"SHAP value ({unit})")
        self.savefig(fig, "shap_beeswarm.png", "SHAP beeswarm plot on the test set"); plt.show()

        shap.plots.bar(exp, max_display=8, show=False)
        fig = plt.gcf(); plt.title(f"{name} — mean |SHAP| (global importance)"); plt.xlabel(f"mean(|SHAP value|) ({unit})")
        self.savefig(fig, "shap_bar.png", "Mean absolute SHAP value per feature"); plt.show()

        # Local explanations: highest-probability true positive and a false negative if one exists.
        thr = self.results["threshold"]["threshold"]
        pred = (self.test_proba >= thr).astype(int)
        yt = np.asarray(y_test)
        cases = {}
        tp_idx = np.where((yt == 1) & (pred == 1))[0]
        fn_idx = np.where((yt == 1) & (pred == 0))[0]
        tn_idx = np.where((yt == 0) & (pred == 0))[0]
        if len(tp_idx):
            cases["true_positive"] = int(tp_idx[np.argmax(self.test_proba[tp_idx])])
        if len(fn_idx):
            cases["false_negative"] = int(fn_idx[np.argmax(self.test_proba[fn_idx])])
        elif len(tn_idx):
            cases["true_negative"] = int(tn_idx[np.argmin(self.test_proba[tn_idx])])
        local = {}
        for label, i in cases.items():
            shap.plots.waterfall(exp[i], max_display=9, show=False)
            fig = plt.gcf(); plt.title(f"{name} — SHAP waterfall, test patient #{X_test.index[i]} ({label.replace('_', ' ')})")
            self.savefig(fig, f"shap_waterfall_{label}.png", f"SHAP waterfall for a {label.replace('_', ' ')} test patient"); plt.show()
            c = contributions(res, i)
            local[label] = {
                "dataset_row": int(X_test.index[i]), "actual": int(yt[i]), "deployed_probability": float(self.test_proba[i]),
                "predicted_class": int(pred[i]), "base_value": res.base_value, "contributions": c,
                "text": explanation_text(c, res.output_space),
            }
        first = next(iter(cases.values()))
        shap.force_plot(res.base_value, res.values[first], np.round(res.data[first], 2), feature_names=FEATURES, matplotlib=True, show=False, text_rotation=15)
        fig = plt.gcf(); fig.suptitle(f"{name} — SHAP force plot, test patient #{X_test.index[first]}", y=1.15, fontweight="bold")
        self.savefig(fig, "shap_force.png", "SHAP force plot for one test patient"); plt.show()

        for feat in list(imp)[:dependence_features]:
            shap.dependence_plot(feat, res.values, res.data, feature_names=FEATURES, interaction_index="auto", show=False)
            fig = plt.gcf(); plt.title(f"{name} — SHAP dependence: {feat}")
            plt.xlabel(f"{feat} ({plots.UNITS[feat]}, after imputation)"); plt.ylabel(f"SHAP value for {feat} ({unit})")
            self.savefig(fig, f"shap_dependence_{feat}.png", f"SHAP dependence plot for {feat}"); plt.show()

        interaction_summary = None
        if interactions and self.spec["explainer"] == "tree":
            Z = model_input(self.pipeline, X_test)
            iv = shap.TreeExplainer(self.pipeline[-1]).shap_interaction_values(Z)
            iv = np.asarray(iv)
            if iv.ndim == 4:
                iv = iv[..., 1] if iv.shape[-1] == 2 else iv[1]
            mean_iv = np.abs(iv).mean(axis=0)
            fig, ax = plt.subplots(figsize=(7.5, 6))
            import seaborn as sns
            sns.heatmap(pd.DataFrame(mean_iv, index=FEATURES, columns=FEATURES), cmap="viridis", ax=ax, annot=True, fmt=".3f", annot_kws={"fontsize": 7}, cbar_kws={"label": "mean |SHAP interaction value| (raw model output)"})
            ax.set_title(f"{name} — SHAP interaction strength (test set)"); ax.set_xlabel("Feature"); ax.set_ylabel("Feature")
            self.savefig(fig, "shap_interactions.png", "Mean absolute SHAP interaction values (path-dependent TreeExplainer)"); plt.show()
            off = mean_iv.copy(); np.fill_diagonal(off, 0)
            pairs = sorted(((FEATURES[i], FEATURES[j], float(off[i, j])) for i in range(8) for j in range(i + 1, 8)), key=lambda t: -t[2])[:5]
            interaction_summary = [{"feature_a": a, "feature_b": b, "mean_abs_interaction": v} for a, b, v in pairs]

        self.shap_result = res
        self.results["shap"] = {
            "explainer": type(explainer._explainer).__name__,
            "output_space": res.output_space,
            "base_value": res.base_value,
            "global_importance": imp,
            "additivity_max_abs_error": max_err,
            "local_examples": local,
            "top_interactions": interaction_summary,
            "elapsed_seconds": round(elapsed, 2),
            "note": "SHAP explains the uncalibrated tuned pipeline; calibration (if any) is a monotone transform of that score.",
        }
        return imp, local

    # ------------------------------------------------------------- LIME
    def lime_analysis(self, X_train, X_test, n_cases: int = 2):
        lx = lime_explainer(self.pipeline, X_train, seed=self.cfg.seed)
        out = []
        local = self.results["shap"]["local_examples"]
        for label, case in list(local.items())[:n_cases]:
            row = X_test.loc[[case["dataset_row"]]]
            lime_w = lime_explain(self.pipeline, lx, row)
            shap_rank = [c["feature"] for c in case["contributions"]]
            lime_rank = []
            for item in lime_w:
                feat = next(f for f in sorted(FEATURES, key=len, reverse=True) if f in item["rule"])
                lime_rank.append(feat)
            shap_sign = {c["feature"]: np.sign(c["shap_value"]) for c in case["contributions"]}
            lime_sign = {}
            for item, feat in zip(lime_w, lime_rank):
                lime_sign.setdefault(feat, np.sign(item["weight"]))
            agree = sum(1 for f in FEATURES if shap_sign.get(f) == lime_sign.get(f)) / len(FEATURES)
            top3 = len(set(shap_rank[:3]) & set(lime_rank[:3]))
            out.append({"case": label, "dataset_row": case["dataset_row"], "lime_weights": lime_w,
                        "shap_top3": shap_rank[:3], "lime_top3": lime_rank[:3], "top3_overlap": top3, "sign_agreement": agree})
            fig, ax = plt.subplots(figsize=(7.5, 4.2))
            items = lime_w[::-1]
            ax.barh([i["rule"] for i in items], [i["weight"] for i in items], color=[plots.PALETTE["pos"] if i["weight"] > 0 else plots.PALETTE["neg"] for i in items])
            ax.set_xlabel("LIME local weight towards diabetic class (probability)"); ax.set_ylabel("Feature rule (discretised)")
            ax.set_title(f"{self.spec['display_name']} — LIME, test patient #{case['dataset_row']} ({label.replace('_', ' ')})")
            self.savefig(fig, f"lime_{label}.png", f"LIME explanation for a {label.replace('_', ' ')} test patient"); plt.show()
        self.results["lime"] = out
        return pd.DataFrame(out)[["case", "dataset_row", "shap_top3", "lime_top3", "top3_overlap", "sign_agreement"]]

    # ------------------------------------------------------------ persist
    def save(self, X_train, version: str = "1.0.0"):
        metrics = {
            "cv": {k: {"mean": v["cv_mean"], "std": v["cv_std"]} for k, v in self.results["cv"].items()},
            "validation_oof": self.results["validation_oof"]["at_selected_threshold"],
            "test": self.results["test"]["at_selected_threshold"],
            "test_at_default_0.5": self.results["test"]["at_default_0.5"],
        }
        rng = np.random.default_rng(self.cfg.seed)
        bg = X_train.iloc[rng.choice(len(X_train), min(100, len(X_train)), replace=False)]
        out = save_artifact(
            self.name,
            pipeline=self.pipeline,
            deployed_estimator=self.deployed,
            threshold=self.results["threshold"]["threshold"],
            hyperparameters=self.results["best_params"],
            metrics=metrics,
            calibration_method=self.results["calibration"]["selected_method"],
            background_X=bg,
            version=version,
        )
        self.results["artifact"] = str(out.relative_to(self.cfg.artifacts_dir.parent).as_posix())
        self.results["model_version"] = version
        from datetime import datetime, timezone
        self.results["completed_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
        write_json(self.result_dir / "metrics.json", self.results)
        return out


def load_all_results(cfg=None) -> dict[str, dict | None]:
    """Results of every registered model; None where a notebook has not been run."""
    cfg = cfg or load_config()
    out = {}
    for name in MODEL_SPECS:
        p = cfg.results_dir / name / "metrics.json"
        out[name] = json.loads(p.read_text()) if p.exists() else None
    return out
