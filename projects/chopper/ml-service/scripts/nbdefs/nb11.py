from ._cells import code, md
from ._model_common import DISCLAIMER

TITLE = "11_experiment_robustness.ipynb"
CELLS = [
    md(f"""
# CHOPPER — Notebook 11: Experiment C — Robustness

How do the saved models behave when inputs are perturbed? Using the trained artifacts (no retraining for C1–C3):

* **C1 Measurement noise** — Gaussian noise with σ = 2.5 %, 5 %, 10 %, 20 % of each feature's training SD (20 repetitions).
* **C2 Missing inputs** — a random fraction (10–50 %) of input values set to missing (imputed with training medians).
* **C3 Extreme values** — 10 % of test patients get one feature replaced by an extreme value (training 99.5th percentile × 1.5).
* **C4 Different random splits** — retrain each tuned configuration on 20 alternative stratified 80:20 splits.

These are *stress tests of the software and models on this dataset*; they do **not** demonstrate clinical robustness.

{DISCLAIMER}
"""),
    code("""
import numpy as np, pandas as pd, matplotlib.pyplot as plt, seaborn as sns
from sklearn.base import clone
from sklearn.metrics import roc_auc_score, recall_score
from sklearn.model_selection import train_test_split
from IPython.display import display

from training.config import load_config
from training.data import load_split, load_pima
from training.artifacts import MODEL_SPECS, load_artifact, write_json
from training.preprocessing import FEATURES
from training import plots
%matplotlib inline
cfg = load_config(); plots.setup_style(); SEED = cfg.seed
X_train, X_test, y_train, y_test = load_split(cfg)
GDIR = cfg.graphs_dir / "experiments"; GDIR.mkdir(parents=True, exist_ok=True)
arts = {}
for m in MODEL_SPECS:
    try: arts[m] = load_artifact(m)
    except FileNotFoundError: print("missing artifact:", m)
name = {m: MODEL_SPECS[m]["display_name"] for m in arts}
def score(m, X):
    a = arts[m]; p = a["deployed_estimator"].predict_proba(X)[:, 1]
    return roc_auc_score(y_test, p), recall_score(y_test, (p >= a["metadata"]["decision_threshold"]).astype(int))
clean = {m: score(m, X_test) for m in arts}
sd = X_train.replace({f: {0: np.nan} for f in ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]}).std()
pd.DataFrame(clean, index=["clean test ROC-AUC", "clean test recall"]).T.rename(index=name).round(3)
"""),
    code("""
rng = np.random.default_rng(SEED)
noise_rows = []
for level in [0.0, 0.025, 0.05, 0.10, 0.20]:
    for rep in range(20 if level else 1):
        Xn = X_test.copy().astype(float)
        if level:
            Xn += rng.normal(0, 1, Xn.shape) * (sd.values * level)
            Xn = Xn.clip(lower=0)
            Xn["Pregnancies"] = Xn["Pregnancies"].round(); Xn["Age"] = Xn["Age"].round().clip(lower=21)
        for m in arts:
            auc, rec = score(m, Xn)
            noise_rows.append({"model": name[m], "noise (fraction of SD)": level, "rep": rep, "roc_auc": auc, "recall": rec})
noise = pd.DataFrame(noise_rows)
noise_tab = noise.groupby(["model", "noise (fraction of SD)"])[["roc_auc", "recall"]].mean().unstack(0)
display(noise_tab["roc_auc"].round(3))
"""),
    code("""
miss_rows = []
for frac in [0.0, 0.1, 0.2, 0.3, 0.5]:
    for rep in range(20 if frac else 1):
        Xm = X_test.copy().astype(float)
        if frac:
            mask = rng.random(Xm.shape) < frac
            Xm = Xm.mask(mask)
        for m in arts:
            auc, rec = score(m, Xm)
            miss_rows.append({"model": name[m], "missing fraction": frac, "rep": rep, "roc_auc": auc, "recall": rec})
miss = pd.DataFrame(miss_rows)
display(miss.groupby(["missing fraction", "model"])["roc_auc"].mean().unstack().round(3))
"""),
    code("""
ext_rows = []
caps = X_train.quantile(0.995) * 1.5
for feat in FEATURES:
    for rep in range(10):
        Xe = X_test.copy().astype(float)
        idx = rng.choice(len(Xe), max(1, int(0.1 * len(Xe))), replace=False)
        Xe.iloc[idx, FEATURES.index(feat)] = caps[feat]
        for m in arts:
            auc, rec = score(m, Xe)
            ext_rows.append({"model": name[m], "feature": feat, "rep": rep, "roc_auc": auc, "delta_auc": auc - clean[m][0]})
ext = pd.DataFrame(ext_rows)
ext_tab = ext.groupby(["feature", "model"])["delta_auc"].mean().unstack()
display(ext_tab.round(3))
"""),
    code("""
df = load_pima(cfg); X, y = df[FEATURES], df["Outcome"]
split_rows = []
for s in range(20):
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, stratify=y, random_state=1000 + s)
    for m in arts:
        est = clone(arts[m]["pipeline"]).fit(Xtr, ytr)
        split_rows.append({"model": name[m], "split_seed": 1000 + s, "roc_auc": roc_auc_score(yte, est.predict_proba(Xte)[:, 1])})
splits = pd.DataFrame(split_rows)
split_tab = splits.groupby("model")["roc_auc"].agg(["mean", "std", "min", "max"])
display(split_tab.round(3))
"""),
    code("""
fig, axes = plt.subplots(2, 2, figsize=(16, 10))
sns.lineplot(data=noise, x="noise (fraction of SD)", y="roc_auc", hue="model", marker="o", ax=axes[0, 0], errorbar="sd")
axes[0, 0].set_title("C1 — ROC-AUC vs Gaussian measurement noise"); axes[0, 0].set_xlabel("Noise standard deviation (fraction of feature SD)"); axes[0, 0].set_ylabel("Test ROC-AUC (mean ± SD, 20 reps)")
sns.lineplot(data=miss, x="missing fraction", y="roc_auc", hue="model", marker="o", ax=axes[0, 1], errorbar="sd", legend=False)
axes[0, 1].set_title("C2 — ROC-AUC vs fraction of missing inputs"); axes[0, 1].set_xlabel("Fraction of input values set to missing"); axes[0, 1].set_ylabel("Test ROC-AUC (mean ± SD, 20 reps)")
sns.heatmap(ext_tab, annot=True, fmt="+.3f", cmap="RdBu", center=0, ax=axes[1, 0], cbar_kws={"label": "Δ ROC-AUC vs clean test set"})
axes[1, 0].set_title("C3 — Effect of extreme values in 10% of patients"); axes[1, 0].set_xlabel("Model"); axes[1, 0].set_ylabel("Feature set to extreme value")
sns.boxplot(data=splits, x="model", y="roc_auc", ax=axes[1, 1], color="#AFC9EE"); axes[1, 1].tick_params(axis="x", rotation=20)
axes[1, 1].set_title("C4 — ROC-AUC across 20 random stratified splits"); axes[1, 1].set_xlabel("Model"); axes[1, 1].set_ylabel("Test ROC-AUC")
fig.suptitle("Experiment C — robustness stress tests (not clinical robustness)", fontweight="bold")
fig.tight_layout(); plots.save(fig, GDIR / "exp_c_robustness.png"); plt.show()
"""),
    code("""
n20 = noise[noise["noise (fraction of SD)"] == 0.2].groupby("model").roc_auc.mean()
m50 = miss[miss["missing fraction"] == 0.5].groupby("model").roc_auc.mean()
clean_auc = pd.Series({name[m]: clean[m][0] for m in arts})
worst_ext = ext.groupby(["feature"])["delta_auc"].mean().idxmin()
findings = [
    f"C1: with noise of 20% of a feature SD, ROC-AUC drops by {(clean_auc - n20).min():.3f}-{(clean_auc - n20).max():.3f}; most robust: {(clean_auc - n20).idxmin()}, least robust: {(clean_auc - n20).idxmax()}.",
    f"C2: with 50% of inputs missing (median-imputed), ROC-AUC falls to {m50.min():.3f}-{m50.max():.3f}; the median-imputation pipeline keeps predictions defined but discriminative power degrades steadily.",
    f"C3: extreme values hurt most when injected into {worst_ext} (mean Δ ROC-AUC {ext.groupby('feature').delta_auc.mean().min():+.3f}); the API therefore enforces configured input ranges.",
    f"C4: across 20 alternative splits, mean ROC-AUC ranges {split_tab['mean'].min():.3f}-{split_tab['mean'].max():.3f} with SD {split_tab['std'].min():.3f}-{split_tab['std'].max():.3f}; the single-split test estimate is subject to variation of this size.",
]
for f in findings: print("-", f)
write_json(cfg.results_dir / "experiments" / "robustness.json", {"experiment": "C - robustness",
    "clean": {name[m]: {"roc_auc": clean[m][0], "recall": clean[m][1]} for m in arts},
    "noise": noise.groupby(["model", "noise (fraction of SD)"])[["roc_auc", "recall"]].mean().reset_index().to_dict(orient="records"),
    "missing": miss.groupby(["model", "missing fraction"])[["roc_auc", "recall"]].mean().reset_index().to_dict(orient="records"),
    "extreme_delta_auc": ext_tab.round(5).to_dict(), "random_splits": split_tab.reset_index().to_dict(orient="records"), "findings": findings})
"""),
]
