from ._cells import code, md
from ._model_common import evaluation_block, header, save_block, xai_block

TITLE = "07_svm.ipynb"
CELLS = header("07", "Support Vector Machine", "svm", r"""
A Support Vector Machine finds the maximum-margin separating boundary; `C` trades margin width against training
errors, and the RBF kernel $k(x,x')=\exp(-\gamma\lVert x-x'\rVert^2)$ allows non-linear boundaries whose
smoothness is controlled by $\gamma$. SVM decision values are not probabilities, so probability estimates
require calibration (Platt scaling inside `SVC(probability=True)`, analysed further below).""") + [
    md("## 1. Pipeline\n`ZeroAsMissing → median SimpleImputer → StandardScaler → SVC`. Scaling is essential for both the margin and the RBF distance. During tuning `probability=False` and ROC-AUC is computed from the decision function (which is rank-equivalent); the final model is refitted with `probability=True`."),
    code("""
from sklearn.svm import SVC
pipe = Pipeline(preprocessing_steps(scale=True) + [("model", SVC(random_state=SEED, cache_size=500))])
param_grid = [
    {"model__kernel": ["linear"], "model__C": [0.001, 0.01, 0.1, 1, 10], "model__class_weight": [None, "balanced"]},
    {"model__kernel": ["rbf"], "model__C": [0.1, 0.3, 1, 3, 10, 30, 100], "model__gamma": ["scale", 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1.0], "model__class_weight": [None, "balanced"]},
]
"""),
    md("## 2. Hyper-parameter tuning — GridSearchCV over kernel × C × gamma × class_weight"),
    code("""
t0 = time.time()
search = GridSearchCV(pipe, param_grid, scoring=TUNING_SCORING, refit="roc_auc", cv=study.cv, n_jobs=-1, return_train_score=True)
search.fit(X_train, y_train)
table = study.record_search(search, "GridSearchCV", {"kernel": ["linear", "rbf"], "C": [0.001, 0.01, 0.1, 0.3, 1, 3, 10, 30, 100], "gamma": ["scale", 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1.0], "class_weight": [None, "balanced"]}, time.time() - t0)
best_estimator = search.best_estimator_.set_params(model__probability=True)
print("Candidates:", len(table), "| best params:", study.results["best_params"], f"| best CV ROC-AUC = {search.best_score_:.4f}")
table.head(10).round(4)
"""),
    code("""
cvr = pd.DataFrame(search.cv_results_)
kern = cvr.groupby("param_model__kernel")["mean_test_roc_auc"].max()
study.results["kernel_comparison"] = kern.to_dict()
print("Best CV ROC-AUC per kernel:"); display(kern.round(4).to_frame())
rbf = cvr[cvr.param_model__kernel == "rbf"].copy()
rbf["gamma"] = rbf.param_model__gamma.astype(str)
heat = rbf.pivot_table(index="param_model__C", columns="gamma", values="mean_test_roc_auc", aggfunc="max")
heat = heat[["scale"] + [c for c in heat.columns if c != "scale"]]
fig, ax = plt.subplots(figsize=(10, 4.8))
sns.heatmap(heat, annot=True, fmt=".3f", cmap="viridis", ax=ax, cbar_kws={"label": "mean CV ROC-AUC (5-fold)"})
ax.set_xlabel("gamma (RBF kernel width parameter)"); ax.set_ylabel("C (margin penalty)"); ax.set_title("SVM (RBF) — C × gamma tuning surface")
study.savefig(fig, "tuning_heatmap.png", "RBF SVM C x gamma CV ROC-AUC heatmap"); plt.show()
"""),
] + evaluation_block("Support Vector Machine") + xai_block(interactions=False) + save_block("Support Vector Machine")
