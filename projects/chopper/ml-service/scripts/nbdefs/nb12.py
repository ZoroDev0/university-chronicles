from ._cells import code, md
from ._model_common import DISCLAIMER

TITLE = "12_experiment_cdc_dataset.ipynb"
CELLS = [
    md(f"""
# CHOPPER — Notebook 12: Experiment D — Multi-Dataset Research (CDC Diabetes Health Indicators)

The CDC Diabetes Health Indicators dataset (UCI id 891; BRFSS 2015 telephone survey, 253,680 respondents) is analysed
as an **independent experiment**. It is **not merged** with Pima:

* the target differs (self-reported diagnosis of diabetes *or prediabetes* vs a clinical 5-year onset label in Pima),
* most features differ (survey answers and binary flags vs laboratory measurements; no glucose, insulin or pedigree),
* Age is a 13-level category in CDC vs years in Pima, and BMI is self-reported vs measured,
* the populations differ (US adults of both sexes vs Pima women aged ≥ 21).

No scientifically justified one-to-one mapping exists for six of the eight Pima features, so models are trained and
evaluated separately and only *patterns* are compared.

{DISCLAIMER}
"""),
    code("""
import json, time
import numpy as np, pandas as pd, matplotlib.pyplot as plt, seaborn as sns, shap
from sklearn.model_selection import train_test_split, cross_validate
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from IPython.display import display

from training.config import load_config
from training.data import load_cdc, file_sha256
from training.evaluation import compute_metrics, make_cv, SCORING
from training.artifacts import write_json
from training import plots
%matplotlib inline
cfg = load_config(); plots.setup_style(); SEED = cfg.seed
GDIR = cfg.graphs_dir / "experiments"; GDIR.mkdir(parents=True, exist_ok=True)
cdc = load_cdc(cfg)
target = cfg.cdc["target"]
print("Path:", cfg.cdc_path, "| sha256:", file_sha256(cfg.cdc_path)[:16], "...")
print("Shape:", cdc.shape)
cdc.head()
"""),
    md("## 1. Dataset characteristics compared with Pima"),
    code("""
pima_meta = json.loads((cfg.results_dir / "dataset_metadata.json").read_text())
dups = int(cdc.duplicated().sum())
char = pd.DataFrame({
    "Pima": {"records": pima_meta["rows"], "features": 8, "positive class": "diabetes onset within 5 years (clinical)", "prevalence": round(pima_meta["prevalence"], 4),
             "population": "female, Pima heritage, age >= 21", "measurement": "clinical/laboratory", "explicit missing": "0 (but invalid zeros)", "duplicate rows": pima_meta["duplicates"]["exact_rows"]},
    "CDC BRFSS 2015": {"records": len(cdc), "features": cdc.shape[1] - 1, "positive class": "self-reported diabetes or prediabetes", "prevalence": round(cdc[target].mean(), 4),
                       "population": "US adults (both sexes), age >= 18", "measurement": "telephone survey (self-report)", "explicit missing": int(cdc.isna().sum().sum()), "duplicate rows": dups},
})
display(char)
"""),
    code("""
mapping = pd.DataFrame([
    ["Pregnancies", "-", "no equivalent"], ["Glucose", "-", "no equivalent (no lab values)"], ["BloodPressure", "HighBP (binary)", "different construct: diagnosis flag vs diastolic mm Hg"],
    ["SkinThickness", "-", "no equivalent"], ["Insulin", "-", "no equivalent"], ["BMI", "BMI", "comparable concept; self-reported vs measured"],
    ["DiabetesPedigreeFunction", "-", "no equivalent"], ["Age", "Age (13 categories)", "comparable concept, different encoding"],
], columns=["Pima feature", "CDC feature", "comparability"])
display(mapping)
print("Conclusion: only 2 of 8 features are conceptually shared and none are measured identically -> no merge.")
"""),
    code("""
fig, axes = plt.subplots(1, 3, figsize=(18, 4.6))
vc = cdc[target].value_counts().sort_index()
axes[0].bar(["No diabetes (0)", "Diabetes/prediabetes (1)"], vc.values, color=[plots.PALETTE["neg"], plots.PALETTE["pos"]])
axes[0].set_title("CDC class distribution"); axes[0].set_ylabel("Number of respondents"); axes[0].set_xlabel("Diabetes_binary")
sns.histplot(data=cdc.sample(50000, random_state=SEED), x="BMI", hue=target, stat="density", common_norm=False, bins=60, ax=axes[1], element="step")
axes[1].set_xlim(10, 70); axes[1].set_title("CDC BMI by class (50k sample)"); axes[1].set_xlabel("Self-reported BMI (kg/m²)"); axes[1].set_ylabel("Density")
prev_age = cdc.groupby("Age")[target].mean() * 100
axes[2].bar(prev_age.index.astype(str), prev_age.values, color="#8E6CBF")
axes[2].set_title("CDC prevalence by age category"); axes[2].set_xlabel("Age category (1 = 18-24 ... 13 = 80+)"); axes[2].set_ylabel("Diabetes/prediabetes (%)")
fig.tight_layout(); plots.save(fig, GDIR / "exp_d_cdc_eda.png"); plt.show()
corr = cdc.corr()[target].drop(target).sort_values(key=abs, ascending=False)
corr.round(3).head(10).to_frame("r with target")
"""),
    md("## 2. Models on CDC (stratified 80:20 split, 5-fold CV on training data)\nLogistic Regression, Random Forest and XGBoost. KNN and SVM are omitted: their training/prediction cost scales poorly to ~200k rows and they add little to the pattern comparison (documented limitation)."),
    code("""
X = cdc.drop(columns=[target]); y = cdc[target]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=SEED)
cv = make_cv(cfg.n_splits, SEED)
models = {
    "Logistic Regression": Pipeline([("scaler", StandardScaler()), ("model", LogisticRegression(max_iter=3000, C=1.0))]),
    "Random Forest": RandomForestClassifier(n_estimators=150, max_depth=12, min_samples_leaf=20, random_state=SEED, n_jobs=-1),
    "XGBoost": XGBClassifier(n_estimators=400, max_depth=5, learning_rate=0.08, subsample=0.8, colsample_bytree=0.8, random_state=SEED, n_jobs=-1, eval_metric="logloss", tree_method="hist"),
}
cdc_rows, fitted, test_probs = [], {}, {}
for n, est in models.items():
    t0 = time.time()
    cvres = cross_validate(est, X_tr, y_tr, cv=cv, scoring={"roc_auc": "roc_auc", "pr_auc": "average_precision"}, n_jobs=1 if n != "Logistic Regression" else -1)
    est.fit(X_tr, y_tr); fitted[n] = est
    p = est.predict_proba(X_te)[:, 1]; test_probs[n] = p
    t = compute_metrics(y_te, p, 0.5)
    cdc_rows.append({"model": n, "cv_roc_auc": cvres["test_roc_auc"].mean(), "cv_roc_auc_std": cvres["test_roc_auc"].std(), "cv_pr_auc": cvres["test_pr_auc"].mean(),
                     "test_roc_auc": t["roc_auc"], "test_pr_auc": t["pr_auc"], "test_recall@0.5": t["recall"], "test_precision@0.5": t["precision"], "test_brier": t["brier"], "seconds": time.time() - t0})
cdc_res = pd.DataFrame(cdc_rows).set_index("model")
display(cdc_res.round(4))
"""),
    code("""
fig, ax = plt.subplots(figsize=(6.5, 5.5))
plots.roc_plot({n: (y_te, p, c) for (n, p), c in zip(test_probs.items(), ["#1f77b4", "#d62728", "#9467bd"])}, "CDC — ROC curves (test set, n = %d)" % len(y_te), ax=ax)
plots.save(fig, GDIR / "exp_d_cdc_roc.png"); plt.show()
"""),
    md("## 3. Explainability pattern on CDC (XGBoost, TreeExplainer, 2,000 test respondents)"),
    code("""
xgb = fitted["XGBoost"]
Xs = X_te.sample(2000, random_state=SEED)
sv = shap.TreeExplainer(xgb).shap_values(Xs)
shap.summary_plot(sv, Xs, show=False, max_display=12)
plt.title("CDC — XGBoost SHAP beeswarm (log-odds)"); plt.xlabel("SHAP value (log-odds of diabetes/prediabetes)")
plots.save(plt.gcf(), GDIR / "exp_d_cdc_shap.png"); plt.show()
cdc_imp = pd.Series(np.abs(sv).mean(0), index=X.columns).sort_values(ascending=False)
cdc_share = cdc_imp / cdc_imp.sum()
cdc_share.head(10).round(4).to_frame("share of mean |SHAP|")
"""),
    code("""
pima_cmp = json.loads((cfg.results_dir / "comparison.json").read_text())
pima_res = {r["model"]: r for r in pima_cmp["test_table"]}
pima_x = pima_cmp["shap_importance_share"].get("XGBoost", {})
findings = [
    f"CDC prevalence {cdc[target].mean():.1%} (1 : {(1-cdc[target].mean())/cdc[target].mean():.1f}) vs Pima {pima_meta['prevalence']:.1%}; CDC is far more imbalanced, so PR-AUC is the more informative metric there (best CDC test PR-AUC {cdc_res.test_pr_auc.max():.3f}).",
    f"Best CDC test ROC-AUC = {cdc_res.test_roc_auc.max():.3f} ({cdc_res.test_roc_auc.idxmax()}) vs Pima XGBoost {pima_res.get('XGBoost', {}).get('ROC-AUC', float('nan')):.3f}; with 330x more data, CDC models are very stable across folds (CV SD <= {cdc_res.cv_roc_auc_std.max():.4f}) but limited by survey-level features.",
    f"Top CDC SHAP features: {', '.join(cdc_share.index[:4])}. In Pima the top features are laboratory/anthropometric (Glucose share {pima_x.get('Glucose', float('nan')):.2f}, BMI share {pima_x.get('BMI', float('nan')):.2f} for XGBoost).",
    f"BMI and Age matter in both datasets (CDC shares: BMI {cdc_share['BMI']:.2f}, Age {cdc_share['Age']:.2f}), a consistent cross-dataset pattern; however CDC's strongest signal ({cdc_share.index[0]}) has no Pima counterpart.",
    f"Limitations: self-reported data, a target that mixes prediabetes with diabetes, {dups} duplicate rows retained (identical survey answers are plausible), and survey-weighting not applied.",
]
for f in findings: print("-", f)
write_json(cfg.results_dir / "experiments" / "cdc_dataset.json", {"experiment": "D - multi-dataset (CDC, independent)", "characteristics": char.astype(str).to_dict(),
           "feature_mapping": mapping.to_dict(orient="records"), "results": cdc_res.reset_index().to_dict(orient="records"),
           "shap_share_xgboost": cdc_share.round(5).to_dict(), "findings": findings})
"""),
]
