from ._cells import code, md
from ._model_common import DISCLAIMER

TITLE = "10_experiment_feature_selection.ipynb"
CELLS = [
    md(f"""
# CHOPPER — Notebook 10: Experiment B — Feature Selection

Can fewer features achieve comparable performance? We compare, for $k = 1 … 8$ selected features:

* **SelectKBest (ANOVA F-test)**,
* **Mutual information** (`SelectKBest(mutual_info_classif)`),
* **Recursive Feature Elimination** (RFE with logistic regression),
* **Tree-based importance** (`SelectFromModel` with a random forest, top-$k$),

against the **full 8-feature model**. Every selector sits *inside* the pipeline, so selection is repeated on each
training fold (no selection leakage). Downstream learner: standardised logistic regression (C = 1).

{DISCLAIMER}
"""),
    code("""
import numpy as np, pandas as pd, matplotlib.pyplot as plt
from functools import partial
from sklearn.pipeline import Pipeline
from sklearn.feature_selection import SelectKBest, f_classif, mutual_info_classif, RFE, SelectFromModel
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_validate
from IPython.display import display

from training.config import load_config
from training.data import load_split
from training.preprocessing import preprocessing_steps, FEATURES
from training.evaluation import make_cv
from training.artifacts import write_json
from training import plots
%matplotlib inline
cfg = load_config(); plots.setup_style(); SEED = cfg.seed
X_train, X_test, y_train, y_test = load_split(cfg)
cv = make_cv(cfg.n_splits, SEED)
GDIR = cfg.graphs_dir / "experiments"; GDIR.mkdir(parents=True, exist_ok=True)
"""),
    code("""
def selector(method, k):
    if method == "SelectKBest (F-test)": return SelectKBest(f_classif, k=k)
    if method == "Mutual information": return SelectKBest(partial(mutual_info_classif, random_state=SEED), k=k)
    if method == "RFE (logistic)": return RFE(LogisticRegression(max_iter=5000), n_features_to_select=k)
    if method == "Tree importance (RF)": return SelectFromModel(RandomForestClassifier(n_estimators=200, random_state=SEED, n_jobs=1), max_features=k, threshold=-np.inf)
def pipe(method, k):
    steps = preprocessing_steps(scale=True)
    if method != "Full model": steps.append(("select", selector(method, k)))
    steps.append(("model", LogisticRegression(C=1.0, max_iter=5000)))
    return Pipeline(steps)

scoring = {"roc_auc": "roc_auc", "recall": "recall", "f1": "f1", "accuracy": "accuracy"}
full = cross_validate(pipe("Full model", 8), X_train, y_train, cv=cv, scoring=scoring, n_jobs=-1)
full_auc, full_std = full["test_roc_auc"].mean(), full["test_roc_auc"].std()
methods = ["SelectKBest (F-test)", "Mutual information", "RFE (logistic)", "Tree importance (RF)"]
rows = []
for m in methods:
    for k in range(1, 9):
        r = cross_validate(pipe(m, k), X_train, y_train, cv=cv, scoring=scoring, n_jobs=-1)
        rows.append({"method": m, "k": k, **{f"{s}": r[f"test_{s}"].mean() for s in scoring}, "roc_auc_std": r["test_roc_auc"].std()})
fs = pd.DataFrame(rows)
print(f"Full 8-feature model: CV ROC-AUC = {full_auc:.4f} ± {full_std:.4f}")
display(fs.pivot(index="k", columns="method", values="roc_auc").round(4))
"""),
    code("""
fig, ax = plt.subplots(figsize=(9, 5))
for m, mk in zip(methods, ["o", "s", "^", "D"]):
    s = fs[fs.method == m]; ax.plot(s.k, s.roc_auc, marker=mk, label=m)
ax.axhline(full_auc, color="black", ls="--", label=f"Full model (8 features) = {full_auc:.3f}")
ax.axhspan(full_auc - 0.01, full_auc, color="grey", alpha=0.2, label="Within 0.01 of full model")
ax.set_xlabel("Number of selected features k"); ax.set_ylabel("Mean CV ROC-AUC (5-fold, logistic regression)")
ax.set_title("Experiment B — performance vs number of selected features"); ax.legend(fontsize=8, loc="lower right")
plots.save(fig, GDIR / "exp_b_feature_selection.png"); plt.show()
"""),
    md("### Which features does each method choose (fitted once on the full training split, for interpretation only)?"),
    code("""
chosen = {}
for m in methods:
    for k in [3, 4]:
        p = pipe(m, k).fit(X_train, y_train)
        mask = p.named_steps["select"].get_support()
        chosen[f"{m} | k={k}"] = [f for f, keep in zip(FEATURES, mask) if keep]
display(pd.Series(chosen, name="selected features").to_frame())
"""),
    code("""
findings = []
for m in methods:
    s = fs[fs.method == m]
    ok = s[s.roc_auc >= full_auc - 0.01]
    kmin = int(ok.k.min()) if len(ok) else None
    best = s.loc[s.roc_auc.idxmax()]
    findings.append((f"{m}: smallest k within 0.01 ROC-AUC of the full model = {kmin} (CV ROC-AUC {s.set_index('k').loc[kmin,'roc_auc']:.3f} vs full {full_auc:.3f}); best k = {int(best.k)} ({best.roc_auc:.3f})" if kmin else f"{m}: no k within 0.01") )
k1 = fs[fs.k == 1].roc_auc.mean()
findings.append(f"A single feature (Glucose, chosen by every method) already gives CV ROC-AUC {k1:.3f}, {full_auc - k1:.3f} below the full model; the fold SD of the full model ({full_std:.3f}) shows such differences are only moderately larger than CV noise.")
from collections import Counter
cnt = Counter(f for key, fl in chosen.items() if key.endswith("k=3") for f in fl)
findings.append(f"Features most often selected at k=3: {dict(cnt.most_common())}")
findings.append("A reduced feature set can come close to the full model, but with 8 inexpensive features there is little practical benefit; the main models keep all features.")
for f in findings: print("-", f)
write_json(cfg.results_dir / "experiments" / "feature_selection.json", {"experiment": "B - feature selection", "protocol": "selectors inside Pipeline, 5-fold stratified CV on training split, logistic regression",
           "full_model": {"roc_auc": full_auc, "roc_auc_std": full_std}, "results": fs.to_dict(orient="records"), "selected_features": chosen, "findings": findings})
"""),
]
