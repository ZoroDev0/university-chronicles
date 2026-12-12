"""Standard cell blocks shared by the per-model notebooks 02-07."""
from ._cells import code, md

DISCLAIMER = "> *Notice: This predictive engine is designed strictly for educational and academic evaluation purposes. It does not provide medical advice, clinical diagnoses, or treatment recommendations. Predictions must not be utilized as professional medical guidance.*"


def header(number: str, title: str, model_name: str, intro: str):
    return [
        md(f"""
# CHOPPER — Notebook {number}: {title}

{intro}

**Protocol (identical in notebooks 02–07).**
1. Load the persisted stratified 80:20 split from notebook 01 (the test set is not touched until step 6).
2. Tune hyper-parameters with 5-fold stratified CV on the training set (refit metric: ROC-AUC).
3. Report 5-fold CV scores (mean ± std) for the tuned configuration.
4. Compare raw / sigmoid / isotonic calibration and choose the decision threshold on **out-of-fold training** predictions (objective: highest threshold with recall ≥ 0.85).
5. Fit the final pipeline on the full training set.
6. Evaluate **once** on the held-out test set; analyse overfitting.
7. Explain the model with SHAP (global + local) and LIME.
8. Save the artifact (`artifacts/{model_name}/`) and results (`results/{model_name}/`).

{DISCLAIMER}
"""),
        code(f"""
import time, json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.pipeline import Pipeline
from sklearn.model_selection import GridSearchCV, RandomizedSearchCV
from IPython.display import display

from training.data import load_split
from training.preprocessing import FEATURES, preprocessing_steps
from training.evaluation import TUNING_SCORING
from training.workflow import ModelStudy

%matplotlib inline
study = ModelStudy("{model_name}")
SEED = study.cfg.seed
X_train, X_test, y_train, y_test = load_split(study.cfg)
print(f"train: {{X_train.shape}}, positives = {{int(y_train.sum())}} | test: {{X_test.shape}}, positives = {{int(y_test.sum())}}")
"""),
    ]


def evaluation_block(model_label: str):
    return [
        md("## 3. Cross-validation of the tuned configuration (5-fold, training set only)"),
        code("""
cv_table = study.cross_validate(best_estimator, X_train, y_train)
cv_table.round(4)
"""),
        md("""
## 4. Probability calibration and threshold optimisation (out-of-fold training predictions)
Three probability sources are compared with the same outer 5-fold CV: raw model scores, Platt (sigmoid) scaling
and isotonic regression (each calibrator is fitted on inner folds of the outer training fold).
The method with the lowest out-of-fold Brier score is deployed. The decision threshold is then chosen on the
out-of-fold probabilities of that method as the **highest threshold that still achieves recall ≥ 0.85**
(i.e. maximise specificity subject to a sensitivity floor). This reflects the higher cost of false negatives in
screening while avoiding the degenerate "flag almost everyone" thresholds produced by pure recall-weighted
objectives. The objective is configurable in `config/chopper.yaml`. The test set is not used.

* **Model probability** = output of `predict_proba` of the deployed estimator.
* **Classification threshold** = cut-off chosen below.
* **Predicted class** = 1 if probability ≥ threshold else 0.
"""),
        code("""
cal, th, fig = study.threshold_and_calibration(best_estimator, X_train, y_train)
plt.show()
display(pd.DataFrame({m: {k: v for k, v in r.items() if not k.startswith("curve")} for m, r in cal["methods"].items()}).T.round(4))
print("Selected calibration:", cal["selected_method"], "| selected threshold:", th["threshold"], f"| OOF recall = {th['oof_recall']:.3f}, specificity = {th['oof_specificity']:.3f}")
"""),
        md("## 5–6. Final fit on the full training set and single evaluation on the test set"),
        code("""
pipeline, deployed = study.fit_final(best_estimator, X_train, y_train)
summary, overfit = study.evaluate(X_train, y_train, X_test, y_test)
display(summary.drop(index=["n"]).round(4))
"""),
        code("""
fig = study.evaluation_plots(y_test); plt.show()
fig = study.learning_curve(best_estimator, X_train, y_train); plt.show()
"""),
        md("### Overfitting analysis (threshold 0.5, so train / CV / test are directly comparable)"),
        code("""
display(overfit.round(4))
ov = study.results["overfitting"]
print(f"ROC-AUC train-test gap = {ov['roc_auc_train_test_gap']:.3f} -> {ov['assessment']}")
lc = study.results["learning_curve"]
print(f"Learning curve at full size: train ROC-AUC = {lc['train_mean'][-1]:.3f}, validation ROC-AUC = {lc['validation_mean'][-1]:.3f}")
"""),
        md("""
### Error analysis — false negatives vs false positives
A **false negative** is a diabetic patient predicted non-diabetic: in a screening setting this person might not be
referred for confirmatory testing. A **false positive** leads to unnecessary follow-up. The threshold chosen on
training data trades these errors explicitly.
"""),
        code("""
for lab, key in [("default threshold 0.50", "at_default_0.5"), (f"selected threshold {th['threshold']:.2f}", "at_selected_threshold")]:
    m = study.results["test"][key]
    print(f"Test @ {lab:26s}: TP={m['tp']:3d} FN={m['fn']:3d} FP={m['fp']:3d} TN={m['tn']:3d} | recall={m['recall']:.3f} precision={m['precision']:.3f} specificity={m['specificity']:.3f}")
"""),
    ]


def xai_block(interactions: bool = False, dependence: int = 2):
    return [
        md("""
## 7. Explainable AI — SHAP
Global: summary (violin), beeswarm and bar plots over the 154 test patients. Local: waterfall and force plots for
individual test patients, plus a text explanation generated **only** from the SHAP values. Dependence plots show
how the attribution of the most important features varies with their value. SHAP describes model behaviour,
not causation.
"""),
        code(f"""
importance, local = study.shap_analysis(X_train, X_test, y_test, dependence_features={dependence}, interactions={interactions})
sh = study.results["shap"]
print("Explainer:", sh["explainer"], "| output space:", sh["output_space"], f"| base value = {{sh['base_value']:.4f}}")
print(f"Additivity check (max |base + sum(SHAP) - model output|) = {{sh['additivity_max_abs_error']:.2e}}")
pd.Series(importance, name="mean |SHAP|").round(4).to_frame()
"""),
        code("""
for label, case in local.items():
    print(f"--- {label.replace('_', ' ')} | dataset row {case['dataset_row']} | actual = {case['actual']} | probability = {case['deployed_probability']:.3f} | predicted = {case['predicted_class']}")
    print(case["text"]); print()
if sh.get("top_interactions"):
    display(pd.DataFrame(sh["top_interactions"]).round(4))
"""),
        md("""
## 7b. LIME and comparison with SHAP
LIME fits a sparse local linear surrogate on perturbed samples around one patient (discretised features).
SHAP distributes the prediction exactly across features using Shapley values. We compare the top-3 features
and the agreement in the direction (sign) of contributions. Differences are expected: LIME depends on the
perturbation distribution, discretisation and random sampling, whereas SHAP depends on the background set.
"""),
        code("""
lime_table = study.lime_analysis(X_train, X_test)
lime_table
"""),
    ]


def save_block(model_label: str):
    return [
        md("## 8. Save the artifact and results"),
        code("""
out = study.save(X_train, version="1.0.0")
print("Artifact :", out / "model.joblib")
print("Metadata :", out / "metadata.json")
print("Results  :", study.result_dir / "metrics.json")
from training.artifacts import load_artifact
reloaded = load_artifact(study.name)
p_check = reloaded["deployed_estimator"].predict_proba(X_test)[:, 1]
assert np.allclose(p_check, study.test_proba), "reloaded artifact must reproduce test probabilities"
print("Reload check passed: reloaded artifact reproduces the test-set probabilities.")
"""),
        md("## Summary (computed from this run)"),
        code(f"""
r = study.results
t = r["test"]["at_selected_threshold"]; v = r["validation_oof"]["at_selected_threshold"]
print(f"Model                : {model_label}")
print(f"Best hyper-parameters: {{r['best_params']}}")
print(f"CV ROC-AUC           : {{r['cv']['roc_auc']['cv_mean']:.3f}} ± {{r['cv']['roc_auc']['cv_std']:.3f}}")
print(f"Calibration / thr    : {{r['calibration']['selected_method']}} / {{r['threshold']['threshold']:.2f}}")
print(f"OOF validation       : recall {{v['recall']:.3f}}, precision {{v['precision']:.3f}}, F1 {{v['f1']:.3f}}")
print(f"Test (selected thr)  : accuracy {{t['accuracy']:.3f}}, recall {{t['recall']:.3f}}, precision {{t['precision']:.3f}}, specificity {{t['specificity']:.3f}}, F1 {{t['f1']:.3f}}, ROC-AUC {{t['roc_auc']:.3f}}, PR-AUC {{t['pr_auc']:.3f}}, Brier {{t['brier']:.3f}}")
print(f"Overfitting          : {{r['overfitting']['assessment']}}")
print(f"Top SHAP features    : {{list(r['shap']['global_importance'])[:3]}}")
"""),
    ]
