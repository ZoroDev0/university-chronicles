from ._cells import code, md
from ._model_common import DISCLAIMER

TITLE = "09_experiment_class_imbalance.ipynb"
CELLS = [
    md(f"""
# CHOPPER — Notebook 09: Experiment A — Class Imbalance Strategies

Compare four strategies for the 1.87:1 class imbalance:

1. **Baseline** — no adjustment.
2. **Class weighting** — `class_weight="balanced"` (loss re-weighting).
3. **SMOTE** — synthetic minority over-sampling.
4. **Random under-sampling** of the majority class.

Resampling is placed **inside an imbalanced-learn `Pipeline`**, so it is applied only to the training folds
of the 5-fold CV; validation folds keep their natural class distribution. Evaluation uses the training split only
(the test set is reserved for the main model notebooks). Three representative learners are used with fixed,
moderate hyper-parameters so that differences are attributable to the imbalance strategy.

{DISCLAIMER}
"""),
    code("""
import numpy as np, pandas as pd, matplotlib.pyplot as plt, seaborn as sns
from imblearn.pipeline import Pipeline as ImbPipeline
from imblearn.over_sampling import SMOTE
from imblearn.under_sampling import RandomUnderSampler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from sklearn.model_selection import cross_validate
from IPython.display import display

from training.config import load_config
from training.data import load_split
from training.preprocessing import preprocessing_steps
from training.evaluation import SCORING, make_cv
from training.artifacts import write_json
from training import plots
%matplotlib inline
cfg = load_config(); plots.setup_style(); SEED = cfg.seed
X_train, X_test, y_train, y_test = load_split(cfg)
cv = make_cv(cfg.n_splits, SEED)
GDIR = cfg.graphs_dir / "experiments"; GDIR.mkdir(parents=True, exist_ok=True)
print("Training class counts:", y_train.value_counts().to_dict())
"""),
    code("""
pos_w = float((y_train == 0).sum() / (y_train == 1).sum())
learners = {
    "Logistic Regression": (lambda cw: LogisticRegression(C=1.0, max_iter=5000, class_weight=cw), True),
    "Random Forest": (lambda cw: RandomForestClassifier(n_estimators=300, max_depth=6, min_samples_leaf=2, class_weight=cw, random_state=SEED, n_jobs=1), False),
    "XGBoost": (lambda cw: XGBClassifier(n_estimators=300, max_depth=3, learning_rate=0.05, subsample=0.8, colsample_bytree=0.8,
                                         scale_pos_weight=(pos_w if cw == "balanced" else 1.0), random_state=SEED, n_jobs=1, eval_metric="logloss"), False),
}
def build(learner, scale, strategy):
    make, _ = learner
    steps = preprocessing_steps(scale=scale)
    if strategy == "SMOTE":
        steps.append(("sampler", SMOTE(random_state=SEED, k_neighbors=5)))
    elif strategy == "Random undersampling":
        steps.append(("sampler", RandomUnderSampler(random_state=SEED)))
    steps.append(("model", make("balanced" if strategy == "Class-weighted" else None)))
    return ImbPipeline(steps)

strategies = ["Baseline", "Class-weighted", "SMOTE", "Random undersampling"]
rows = []
for lname, learner in learners.items():
    for s in strategies:
        res = cross_validate(build(learner, learner[1], s), X_train, y_train, cv=cv, scoring=SCORING, n_jobs=-1)
        row = {"learner": lname, "strategy": s}
        for k in SCORING:
            key = "brier" if k == "neg_brier" else k
            vals = -res[f"test_{k}"] if k == "neg_brier" else res[f"test_{k}"]
            row[key] = float(np.mean(vals)); row[key + "_std"] = float(np.std(vals))
        rows.append(row)
exp = pd.DataFrame(rows)
display(exp.set_index(["learner", "strategy"])[["roc_auc", "pr_auc", "recall", "precision", "specificity", "f1", "accuracy", "brier"]].round(3))
"""),
    code("""
fig, axes = plt.subplots(1, 4, figsize=(21, 4.8), sharey=False)
for ax, metric, lab in zip(axes, ["roc_auc", "recall", "precision", "brier"], ["ROC-AUC", "Recall @0.5", "Precision @0.5", "Brier score (lower = better)"]):
    sns.barplot(data=exp, x="learner", y=metric, hue="strategy", ax=ax, palette="Set2")
    ax.set_title(f"{lab} by imbalance strategy"); ax.set_xlabel("Learner"); ax.set_ylabel(f"{lab} (5-fold CV mean)")
    ax.tick_params(axis="x", rotation=15)
    if ax is not axes[0]: ax.get_legend().remove()
axes[0].legend(fontsize=8, title="Strategy")
fig.suptitle("Experiment A — class imbalance strategies (training set, 5-fold CV, threshold 0.5)", fontweight="bold")
fig.tight_layout(); plots.save(fig, GDIR / "exp_a_class_imbalance.png"); plt.show()
"""),
    md("## Findings (computed)"),
    code("""
findings = []
for lname in learners:
    sub = exp[exp.learner == lname].set_index("strategy")
    b = sub.loc["Baseline"]
    best_rec = sub["recall"].idxmax()
    findings.append(f"{lname}: baseline recall {b.recall:.3f} -> best recall {sub.loc[best_rec,'recall']:.3f} with {best_rec} (precision {b.precision:.3f} -> {sub.loc[best_rec,'precision']:.3f}); "
                    f"ROC-AUC range across strategies {sub.roc_auc.min():.3f}-{sub.roc_auc.max():.3f}; Brier baseline {b.brier:.3f} vs {sub.loc[best_rec,'brier']:.3f}.")
auc_spread = exp.groupby("learner")["roc_auc"].agg(lambda s: s.max() - s.min())
findings.append(f"Maximum ROC-AUC change caused by any strategy: {auc_spread.max():.3f} - imbalance handling mainly moves the operating point (recall vs precision) rather than ranking quality.")
findings.append("Resampling/re-weighting distorts predicted probabilities towards the minority class (higher Brier score), so it is not a substitute for proper threshold selection and calibration, which the main notebooks use instead.")
for f in findings: print("-", f)
write_json(cfg.results_dir / "experiments" / "class_imbalance.json", {"experiment": "A - class imbalance", "protocol": "5-fold stratified CV on training split; resampling inside imblearn Pipeline (training folds only)",
           "results": exp.to_dict(orient="records"), "findings": findings})
"""),
]
