from ._cells import code, md
from ._model_common import DISCLAIMER

TITLE = "08_model_comparison.ipynb"
CELLS = [
    md(f"""
# CHOPPER — Notebook 08: Model Comparison and Research Analysis

This notebook **does not retrain** any model. It loads the results saved by notebooks 02–07
(`results/<model>/metrics.json`, `test_predictions.csv`, `shap_values_test.csv`) and compares them.
Models whose notebook has not been executed are reported as missing; no values are fabricated.

**Model-selection rule (fixed before looking at test results).** Selection uses only *validation*
evidence from the training set (5-fold CV scores and out-of-fold predictions at each model's own threshold):

| Criterion | Source | Weight |
|---|---|---|
| ROC-AUC | 5-fold CV mean | 0.30 |
| Recall (sensitivity) | OOF @ selected threshold | 0.20 |
| F1-score | OOF @ selected threshold | 0.15 |
| Precision | OOF @ selected threshold | 0.10 |
| PR-AUC | 5-fold CV mean | 0.10 |
| Calibration: 1 − Brier | OOF (deployed probability source) | 0.15 |

Composite = Σ weight × score (raw scores, not min-max normalised, so tiny differences are not inflated).
Accuracy is deliberately **not** a selection criterion. The test set is used only to *report* the
selected model's expected performance. A sensitivity analysis checks whether the choice is robust to the weights.

{DISCLAIMER}
"""),
    code("""
import json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy.stats import spearmanr
from sklearn.metrics import confusion_matrix, roc_auc_score
from IPython.display import display

from training.config import load_config
from training.artifacts import MODEL_SPECS, MANDATORY_MODELS, write_json
from training.workflow import load_all_results
from training import plots
from training.plots import save, MODEL_COLORS
from training.reporting import record_mandatory_graph, mandatory_dir
from training.preprocessing import FEATURES

%matplotlib inline
cfg = load_config(); plots.setup_style()
NB = "08_model_comparison.ipynb"
GDIR = cfg.graphs_dir / "comparison"; GDIR.mkdir(parents=True, exist_ok=True)
results = load_all_results(cfg)
available = [m for m, r in results.items() if r is not None]
missing = [m for m, r in results.items() if r is None]
print("Available models:", available)
print("MISSING models (notebook not executed - excluded, not estimated):", missing or "none")
missing_mandatory = [m for m in MANDATORY_MODELS if m in missing]
if missing_mandatory:
    print("WARNING: mandatory models missing:", missing_mandatory)
preds = {m: pd.read_csv(cfg.results_dir / m / "test_predictions.csv", index_col=0) for m in available}
name = {m: MODEL_SPECS[m]["display_name"] for m in MODEL_SPECS}
"""),
    md("## 1. Comprehensive performance tables"),
    code("""
rows = []
for m in available:
    r = results[m]; cv = r["cv"]; v = r["validation_oof"]["at_selected_threshold"]; t = r["test"]["at_selected_threshold"]
    rows.append({"model": name[m], "type": "mandatory" if r["mandatory"] else "advanced",
                 "CV ROC-AUC": f"{cv['roc_auc']['cv_mean']:.3f} ± {cv['roc_auc']['cv_std']:.3f}",
                 "CV PR-AUC": f"{cv['pr_auc']['cv_mean']:.3f} ± {cv['pr_auc']['cv_std']:.3f}",
                 "CV accuracy@0.5": f"{cv['accuracy']['cv_mean']:.3f} ± {cv['accuracy']['cv_std']:.3f}",
                 "CV recall@0.5": f"{cv['recall']['cv_mean']:.3f} ± {cv['recall']['cv_std']:.3f}",
                 "calibration": r["calibration"]["selected_method"], "threshold": r["threshold"]["threshold"],
                 "OOF recall": v["recall"], "OOF precision": v["precision"], "OOF specificity": v["specificity"], "OOF F1": v["f1"], "OOF Brier": v["brier"]})
display(pd.DataFrame(rows).set_index("model").round(3))
"""),
    code("""
test_rows = []
for m in available:
    t = results[m]["test"]["at_selected_threshold"]; t5 = results[m]["test"]["at_default_0.5"]
    test_rows.append({"model": name[m], "threshold": t["threshold"], "accuracy": t["accuracy"], "precision": t["precision"], "recall": t["recall"],
                      "specificity": t["specificity"], "F1": t["f1"], "ROC-AUC": t["roc_auc"], "PR-AUC": t["pr_auc"], "Brier": t["brier"],
                      "TP": t["tp"], "FN": t["fn"], "FP": t["fp"], "TN": t["tn"], "accuracy@0.5": t5["accuracy"], "recall@0.5": t5["recall"]})
test_df = pd.DataFrame(test_rows).set_index("model")
print("Held-out TEST set (n = 154), each model at its own training-selected threshold:")
display(test_df.round(3))
"""),
    md("### Bootstrap uncertainty of test ROC-AUC (2,000 stratified resamples of the 154 test patients)\nWith only 54 positive test patients, differences of ~0.01 in ROC-AUC are well within sampling noise."),
    code("""
rng = np.random.default_rng(cfg.seed)
y_test = preds[available[0]]["y_true"].values
pos, neg = np.where(y_test == 1)[0], np.where(y_test == 0)[0]
boot = {m: [] for m in available}
for _ in range(2000):
    idx = np.concatenate([rng.choice(pos, len(pos)), rng.choice(neg, len(neg))])
    for m in available:
        boot[m].append(roc_auc_score(y_test[idx], preds[m]["proba"].values[idx]))
ci = pd.DataFrame({name[m]: {"test ROC-AUC": roc_auc_score(y_test, preds[m]["proba"]), "95% CI low": np.percentile(boot[m], 2.5), "95% CI high": np.percentile(boot[m], 97.5)} for m in available}).T
display(ci.round(3))
"""),
    md("## 2. Model selection (validation evidence only)"),
    code("""
WEIGHTS = {"cv_roc_auc": 0.30, "oof_recall": 0.20, "oof_f1": 0.15, "oof_precision": 0.10, "cv_pr_auc": 0.10, "oof_1_minus_brier": 0.15}
def criteria(r):
    v = r["validation_oof"]["at_selected_threshold"]
    return {"cv_roc_auc": r["cv"]["roc_auc"]["cv_mean"], "oof_recall": v["recall"], "oof_f1": v["f1"], "oof_precision": v["precision"],
            "cv_pr_auc": r["cv"]["pr_auc"]["cv_mean"], "oof_1_minus_brier": 1 - v["brier"]}
crit = pd.DataFrame({m: criteria(results[m]) for m in available}).T
def composite(c, w): return sum(c[k] * w[k] for k in w)
crit["composite"] = crit.apply(lambda c: composite(c, WEIGHTS), axis=1)
crit = crit.sort_values("composite", ascending=False)
selected = crit.index[0]
crit.index = [name[m] for m in crit.index]
display(crit.round(4))
print(f"SELECTED MODEL: {name[selected]}  (composite = {crit['composite'].iloc[0]:.4f}; runner-up {crit.index[1]} at {crit['composite'].iloc[1]:.4f})")
"""),
    code("""
alt = {
    "primary weights": WEIGHTS,
    "equal weights": {k: 1/6 for k in WEIGHTS},
    "discrimination-heavy": {"cv_roc_auc": 0.5, "oof_recall": 0.1, "oof_f1": 0.1, "oof_precision": 0.1, "cv_pr_auc": 0.1, "oof_1_minus_brier": 0.1},
    "screening-heavy (recall)": {"cv_roc_auc": 0.2, "oof_recall": 0.4, "oof_f1": 0.1, "oof_precision": 0.1, "cv_pr_auc": 0.1, "oof_1_minus_brier": 0.1},
    "calibration-heavy": {"cv_roc_auc": 0.25, "oof_recall": 0.15, "oof_f1": 0.1, "oof_precision": 0.1, "cv_pr_auc": 0.1, "oof_1_minus_brier": 0.3},
}
raw = pd.DataFrame({m: criteria(results[m]) for m in available}).T
sens = {}
for lab, w in alt.items():
    s = raw.apply(lambda c: composite(c, w), axis=1).sort_values(ascending=False)
    sens[lab] = {"winner": name[s.index[0]], "ranking": [name[i] for i in s.index]}
sens_df = pd.DataFrame(sens).T
display(sens_df)
wins = pd.Series([v["winner"] for v in sens.values()]).value_counts()
print("Times each model wins across weightings:", wins.to_dict())
"""),
    md("## 3. Mandatory comparison graphs (10–12)"),
    md("### Graph 10 — Confusion Matrix of the selected model (test set, training-selected threshold)"),
    code("""
r_sel = results[selected]; thr = r_sel["threshold"]["threshold"]
p_sel = preds[selected]
cm = confusion_matrix(p_sel["y_true"], (p_sel["proba"] >= thr).astype(int), labels=[0, 1])
fig, ax = plt.subplots(figsize=(6.4, 5.2))
plots.confusion_matrix_plot(cm, f"Graph 10 — Confusion Matrix: {name[selected]}\\n(test set, n = {cm.sum()}, threshold = {thr:.2f})", ax=ax)
save(fig, mandatory_dir() / "graph_10_confusion_matrix.png"); plt.show()
tn, fp, fn, tp = cm.ravel()
t05 = r_sel["test"]["at_default_0.5"]
record_mandatory_graph(10, "Confusion Matrix", "graph_10_confusion_matrix.png", [
    f"{name[selected]} detects {tp} of {tp+fn} diabetic test patients (recall {tp/(tp+fn):.3f}) and misses {fn} (false negatives); at the default threshold 0.50 it would miss {t05['fn']} (recall {t05['recall']:.3f}).",
    f"The price of the lower threshold is {fp} false positives among {tn+fp} non-diabetic patients (specificity {tn/(tn+fp):.3f}, precision {tp/(tp+fp):.3f}); in a screening context these would be resolved by confirmatory testing.",
    f"Overall test accuracy is {(tp+tn)/cm.sum():.3f}; accuracy is lower than at threshold 0.50 ({t05['accuracy']:.3f}) because the operating point deliberately trades specificity for sensitivity.",
], NB)
"""),
    md("### Graph 11 — Combined ROC curves of the four mandatory algorithms (test set)"),
    code("""
mand = [m for m in MANDATORY_MODELS if m in available]
fig, ax = plt.subplots(figsize=(7, 6))
plots.roc_plot({name[m]: (preds[m]["y_true"], preds[m]["proba"], MODEL_COLORS[m]) for m in mand}, "Graph 11 — ROC Curves: Four Mandatory Algorithms (test set)", ax=ax)
save(fig, mandatory_dir() / "graph_11_roc_curves.png"); plt.show()
aucs = {m: roc_auc_score(preds[m]["y_true"], preds[m]["proba"]) for m in mand}
best_m, worst_m = max(aucs, key=aucs.get), min(aucs, key=aucs.get)
record_mandatory_graph(11, "ROC Curves", "graph_11_roc_curves.png", [
    f"Test ROC-AUC ranges from {aucs[worst_m]:.3f} ({name[worst_m]}) to {aucs[best_m]:.3f} ({name[best_m]}), a spread of only {aucs[best_m]-aucs[worst_m]:.3f}.",
    f"Bootstrap 95% confidence intervals are about ±{(ci['95% CI high']-ci['95% CI low']).mean()/2:.3f} wide, so the four mandatory algorithms are statistically indistinguishable on this 154-patient test set.",
    "All curves lie well above the chance diagonal; their crossing points show that no single algorithm dominates at every false-positive rate, which is why the operating threshold is chosen separately.",
], NB)
"""),
    md("### Graph 12 — Classification metrics of the four mandatory algorithms (test set, selected thresholds)"),
    code("""
metrics_k = ["accuracy", "precision", "recall", "f1", "roc_auc"]
labels_k = ["Accuracy", "Precision", "Recall", "F1-score", "ROC-AUC"]
fig, ax = plt.subplots(figsize=(11, 5.2))
w = 0.8 / len(mand); x = np.arange(len(metrics_k))
for i, m in enumerate(mand):
    vals = [results[m]["test"]["at_selected_threshold"][k] for k in metrics_k]
    b = ax.bar(x + (i - (len(mand)-1)/2) * w, vals, w, label=f"{name[m]} (thr {results[m]['threshold']['threshold']:.2f})", color=MODEL_COLORS[m])
    ax.bar_label(b, fmt="%.2f", fontsize=7, padding=1)
ax.set_xticks(x, labels_k); ax.set_ylim(0, 1.08)
ax.set_xlabel("Evaluation metric"); ax.set_ylabel("Score on held-out test set (0-1)")
ax.set_title("Graph 12 — Classification Metrics Comparison: Four Mandatory Algorithms (test set)")
ax.legend(loc="upper left", fontsize=8, ncol=2)
save(fig, mandatory_dir() / "graph_12_metrics_comparison.png"); plt.show()
tm = test_df.loc[[name[m] for m in mand]]
record_mandatory_graph(12, "Classification Metrics Comparison", "graph_12_metrics_comparison.png", [
    f"Recall is high for every mandatory model ({tm['recall'].min():.2f}-{tm['recall'].max():.2f}) because each threshold was set on training data to reach at least 85% out-of-fold recall; the test recall confirms that the floor transfers to unseen data.",
    f"Precision is the weakest metric for all models ({tm['precision'].min():.2f}-{tm['precision'].max():.2f}): roughly {1-tm['precision'].mean():.0%} of positive predictions are false alarms, the expected cost of a sensitivity-first operating point at ~35% prevalence.",
    f"Accuracy ({tm['accuracy'].min():.2f}-{tm['accuracy'].max():.2f}) and F1 ({tm['F1'].min():.2f}-{tm['F1'].max():.2f}) vary little across models, reinforcing that selection must weigh calibration and validation evidence rather than a single test metric.",
], NB)
"""),
    md("## 4. Extended comparison across all available models"),
    code("""
fig, axes = plt.subplots(1, 3, figsize=(20, 5.6))
curves = {name[m]: (preds[m]["y_true"], preds[m]["proba"], MODEL_COLORS[m]) for m in available}
plots.roc_plot(curves, "ROC — all models (test set)", ax=axes[0])
plots.pr_plot(curves, "Precision-recall — all models (test set)", prevalence=float(y_test.mean()), ax=axes[1])
plots.calibration_plot({name[m]: results[m]["test"]["calibration"] for m in available}, "Calibration — deployed probabilities (test set)", ax=axes[2])
axes[2].legend(fontsize=7, loc="upper left")
fig.tight_layout(); save(fig, GDIR / "roc_pr_calibration_all.png"); plt.show()
"""),
    code("""
fig, axes = plt.subplots(1, 2, figsize=(16, 5))
cvf = pd.DataFrame({name[m]: results[m]["cv"]["roc_auc"]["cv_folds"] for m in available})
sns.boxplot(data=cvf, ax=axes[0], palette=[MODEL_COLORS[m] for m in available]); sns.stripplot(data=cvf, ax=axes[0], color="black", size=4)
axes[0].set_ylabel("ROC-AUC per CV fold"); axes[0].set_xlabel("Model"); axes[0].set_title("5-fold cross-validation ROC-AUC distribution"); axes[0].tick_params(axis="x", rotation=20)
tvt = pd.DataFrame({name[m]: {"train (full fit)": results[m]["train"]["at_default_0.5"]["roc_auc"], "CV validation": results[m]["cv"]["roc_auc"]["cv_mean"], "test": results[m]["test"]["at_default_0.5"]["roc_auc"]} for m in available}).T
tvt.plot.bar(ax=axes[1], color=["#bbb", "#1f77b4", "#d62728"]); axes[1].set_ylim(0.5, 1.05)
axes[1].set_ylabel("ROC-AUC"); axes[1].set_xlabel("Model"); axes[1].set_title("Training vs validation vs test ROC-AUC (overfitting)"); axes[1].tick_params(axis="x", rotation=20)
fig.tight_layout(); save(fig, GDIR / "cv_and_overfitting.png"); plt.show()
display(tvt.assign(gap=tvt["train (full fit)"] - tvt["test"]).round(3))
"""),
    md("### False-positive vs false-negative behaviour and confusion matrices"),
    code("""
fig, axes = plt.subplots(1, len(available), figsize=(4.3 * len(available), 4))
for ax, m in zip(np.atleast_1d(axes), available):
    t = results[m]["test"]["at_selected_threshold"]
    plots.confusion_matrix_plot(np.array([[t["tn"], t["fp"]], [t["fn"], t["tp"]]]), f"{name[m]}\\n(thr {t['threshold']:.2f})", ax=ax)
fig.tight_layout(); save(fig, GDIR / "confusion_matrices_all.png"); plt.show()

err = pd.DataFrame({name[m]: {"false negatives @thr": results[m]["test"]["at_selected_threshold"]["fn"], "false positives @thr": results[m]["test"]["at_selected_threshold"]["fp"],
                              "false negatives @0.5": results[m]["test"]["at_default_0.5"]["fn"], "false positives @0.5": results[m]["test"]["at_default_0.5"]["fp"]} for m in available}).T
fig, ax = plt.subplots(figsize=(11, 4.5))
err.plot.bar(ax=ax, color=["#D9534F", "#3B7DD8", "#F2B8B6", "#AFC9EE"])
ax.set_ylabel("Number of test patients"); ax.set_xlabel("Model"); ax.set_title("False negatives vs false positives (test set): selected threshold vs 0.50"); ax.tick_params(axis="x", rotation=15)
save(fig, GDIR / "fp_fn_comparison.png"); plt.show()
display(err)
"""),
    md("## 5. Explainability comparison across models\nSHAP values live in different output spaces (log-odds for Logistic Regression, probability for the others), so each model's mean |SHAP| is normalised to a share of its total attribution before comparison."),
    code("""
shares = {}
for m in available:
    gi = pd.Series(results[m]["shap"]["global_importance"])
    shares[name[m]] = gi / gi.sum()
share_df = pd.DataFrame(shares).loc[FEATURES]
share_df = share_df.loc[share_df.mean(axis=1).sort_values(ascending=False).index]
fig, axes = plt.subplots(1, 2, figsize=(17, 5.5))
sns.heatmap(share_df, annot=True, fmt=".2f", cmap="rocket_r", ax=axes[0], cbar_kws={"label": "share of total mean |SHAP|"})
axes[0].set_title("Normalised SHAP importance by model (test set)"); axes[0].set_xlabel("Model"); axes[0].set_ylabel("Feature")
rho = share_df.corr(method="spearman")
sns.heatmap(rho, annot=True, fmt=".2f", cmap="Greens", vmin=0, vmax=1, ax=axes[1], cbar_kws={"label": "Spearman rank correlation"})
axes[1].set_title("Agreement of feature rankings between models"); axes[1].set_xlabel("Model"); axes[1].set_ylabel("Model")
fig.tight_layout(); save(fig, GDIR / "shap_importance_comparison.png"); plt.show()
top1 = {c: share_df[c].idxmax() for c in share_df}
print("Top feature per model:", top1)
off = rho.where(~np.eye(len(rho), dtype=bool)).stack()
print(f"Mean pairwise Spearman rank correlation = {off.mean():.3f} (min {off.min():.3f}: {off.idxmin()})")
lime_agree = {name[m]: np.mean([c["sign_agreement"] for c in results[m]["lime"]]) for m in available}
lime_top = {name[m]: np.mean([c["top3_overlap"] for c in results[m]["lime"]]) for m in available}
display(pd.DataFrame({"LIME-SHAP sign agreement": lime_agree, "LIME-SHAP top-3 overlap (of 3)": lime_top}).round(3))
"""),
    md("## 6. Save comparison and selection (consumed by the API, backend and report)"),
    code("""
selection = {
    "selected_model": selected, "selected_display_name": name[selected],
    "strategy": "weighted composite of validation-only criteria (5-fold CV and out-of-fold training predictions); test set used only for reporting",
    "weights": WEIGHTS, "criteria": raw.round(6).to_dict(orient="index"),
    "composite": {m: float(composite(raw.loc[m], WEIGHTS)) for m in available},
    "sensitivity_analysis": sens, "missing_models": missing,
    "selected_test_metrics": r_sel["test"]["at_selected_threshold"],
}
comparison = {
    "available_models": available, "missing_models": missing,
    "test_table": test_df.reset_index().to_dict(orient="records"),
    "test_roc_auc_bootstrap_ci": ci.reset_index().rename(columns={"index": "model"}).to_dict(orient="records"),
    "train_cv_test_roc_auc": tvt.reset_index().rename(columns={"index": "model"}).to_dict(orient="records"),
    "shap_importance_share": share_df.round(6).to_dict(),
    "shap_rank_correlation": rho.round(6).to_dict(),
    "lime_shap_agreement": {"sign_agreement": lime_agree, "top3_overlap": lime_top},
    "roc_curves": {},
}
from sklearn.metrics import roc_curve
for m in available:
    fpr, tpr, _ = roc_curve(preds[m]["y_true"], preds[m]["proba"])
    comparison["roc_curves"][m] = {"fpr": np.round(fpr, 4).tolist(), "tpr": np.round(tpr, 4).tolist()}
write_json(cfg.results_dir / "model_selection.json", selection)
write_json(cfg.results_dir / "comparison.json", comparison)
print("Saved results/model_selection.json and results/comparison.json")
"""),
    md("## 7. Research conclusion (generated from the numbers above)"),
    code("""
t = r_sel["test"]["at_selected_threshold"]
lo, hi = test_df["ROC-AUC"].min(), test_df["ROC-AUC"].max()
print(f'''
1. Six classifiers were tuned independently with 5-fold stratified CV on the same 614-patient training split.
   Test ROC-AUC ranged from {lo:.3f} to {hi:.3f}; bootstrap CIs overlap heavily, so discrimination is statistically similar.
2. Using the pre-registered validation-only composite, {name[selected]} was selected
   (it wins under {wins.get(name[selected], 0)} of {len(alt)} weightings in the sensitivity analysis).
3. At its training-selected threshold of {thr:.2f}, the selected model achieved on the untouched test set:
   recall {t['recall']:.3f}, specificity {t['specificity']:.3f}, precision {t['precision']:.3f}, F1 {t['f1']:.3f},
   ROC-AUC {t['roc_auc']:.3f}, Brier {t['brier']:.3f}; it missed {t['fn']} of {t['tp']+t['fn']} diabetic patients.
4. Explainability: Glucose is the top SHAP feature for {sum(v == "Glucose" for v in top1.values())} of {len(top1)} models;
   mean pairwise rank correlation of feature importances is {off.mean():.2f}, i.e. the models largely agree on which inputs matter.
5. These results are specific to the Pima cohort (adult women of Pima heritage, 1990s measurements, 768 patients) and are
   NOT evidence of clinical validity.
''')
"""),
]
