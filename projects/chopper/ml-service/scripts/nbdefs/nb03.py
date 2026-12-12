from ._cells import code, md
from ._model_common import evaluation_block, header, save_block, xai_block

TITLE = "03_knn.ipynb"
CELLS = header("03", "K-Nearest Neighbors", "knn", r"""
KNN classifies a patient by the (optionally distance-weighted) vote of the $K$ most similar training patients.
Because similarity is a distance, features **must** be standardised, otherwise Insulin (range 0–846) would
dominate DiabetesPedigreeFunction (range 0.08–2.42). We tune $K$, the distance metric and the weighting scheme.""") + [
    md("## 1. Pipeline\n`ZeroAsMissing → median SimpleImputer → StandardScaler → KNeighborsClassifier`"),
    code("""
from sklearn.neighbors import KNeighborsClassifier
pipe = Pipeline(preprocessing_steps(scale=True) + [("model", KNeighborsClassifier())])
K_RANGE = list(range(1, 51))
param_grid = {"model__n_neighbors": K_RANGE, "model__weights": ["uniform", "distance"], "model__metric": ["euclidean", "manhattan", "chebyshev"]}
"""),
    md("## 2. Hyper-parameter tuning — GridSearchCV over K × metric × weights"),
    code("""
t0 = time.time()
search = GridSearchCV(pipe, param_grid, scoring=TUNING_SCORING, refit="roc_auc", cv=study.cv, n_jobs=-1, return_train_score=True)
search.fit(X_train, y_train)
table = study.record_search(search, "GridSearchCV", param_grid, time.time() - t0)
best_estimator = search.best_estimator_
print("Candidates:", len(table), "| best params:", study.results["best_params"], f"| best CV ROC-AUC = {search.best_score_:.4f}")
table.head(10).round(4)
"""),
    code("""
cvr = pd.DataFrame(search.cv_results_)
comp = cvr.groupby(["param_model__metric", "param_model__weights"])["mean_test_roc_auc"].max().unstack()
print("Best CV ROC-AUC per distance metric and weighting strategy:")
study.results["metric_weight_comparison"] = {f"{m}|{w}": float(comp.loc[m, w]) for m in comp.index for w in comp.columns}
comp.round(4)
"""),
    md("""
### Graph 9 — K Value vs Cross-Validation Score
For the best metric/weighting combination we plot the 5-fold CV ROC-AUC (± 1 SD) and CV accuracy against $K$,
together with the training-fold ROC-AUC, which exposes overfitting at small $K$.
"""),
    code("""
from training.plots import save
from training.reporting import record_mandatory_graph, mandatory_dir
bp = study.results["best_params"]
sub = cvr[(cvr.param_model__metric == bp["metric"]) & (cvr.param_model__weights == bp["weights"])].sort_values("param_model__n_neighbors")
k = sub.param_model__n_neighbors.astype(int).values
fig, ax = plt.subplots(figsize=(9, 5))
ax.plot(k, sub.mean_train_roc_auc, "-", color="#999", label="Training-fold ROC-AUC")
ax.plot(k, sub.mean_test_roc_auc, "-o", ms=3.5, color="#1f77b4", label="Validation ROC-AUC (5-fold CV mean)")
ax.fill_between(k, sub.mean_test_roc_auc - sub.std_test_roc_auc, sub.mean_test_roc_auc + sub.std_test_roc_auc, alpha=0.18, color="#1f77b4", label="± 1 SD across folds")
ax.plot(k, sub.mean_test_accuracy, "-s", ms=3, color="#ff7f0e", label="Validation accuracy (5-fold CV mean)")
kb = bp["n_neighbors"]; ax.axvline(kb, color="crimson", ls="--", label=f"Selected K = {kb}")
ax.set_xlabel("Number of neighbours K"); ax.set_ylabel("Score (ROC-AUC / accuracy, 0-1)")
ax.set_title(f"Graph 9 — K Value vs Cross-Validation Score (KNN, {bp['metric']} distance, {bp['weights']} weights)")
ax.set_ylim(0.6, 1.01); ax.legend(loc="lower right", fontsize=9)
save(fig, mandatory_dir() / "graph_09_knn_k_vs_cv_score.png"); study.savefig(fig, "k_vs_cv_score.png", "K versus CV score (same as mandatory Graph 9)"); plt.show()
row_best = sub[sub.param_model__n_neighbors == kb].iloc[0]; row_1 = sub[sub.param_model__n_neighbors == 1].iloc[0]
plateau = sub[sub.mean_test_roc_auc >= row_best.mean_test_roc_auc - 0.005].param_model__n_neighbors.astype(int)
study.results["k_curve"] = {"k": k.tolist(), "cv_roc_auc": sub.mean_test_roc_auc.tolist(), "cv_roc_auc_std": sub.std_test_roc_auc.tolist(), "train_roc_auc": sub.mean_train_roc_auc.tolist(), "cv_accuracy": sub.mean_test_accuracy.tolist()}
record_mandatory_graph(9, "K Value vs Cross-Validation Score", "graph_09_knn_k_vs_cv_score.png", [
    f"K = 1 gives a validation ROC-AUC of only {row_1.mean_test_roc_auc:.3f} (training-fold {row_1.mean_train_roc_auc:.3f}), the classic overfitting regime where each patient is classified by a single neighbour.",
    f"Validation ROC-AUC rises steeply with K and peaks at K = {kb} ({row_best.mean_test_roc_auc:.3f} ± {row_best.std_test_roc_auc:.3f}); values within 0.005 of the peak occur for K between {plateau.min()} and {plateau.max()}, so the choice is not sensitive to the exact K in that range.",
    f"Validation accuracy at the selected K is {row_best.mean_test_accuracy:.3f}; the fold-to-fold standard deviation band (~{sub.std_test_roc_auc.mean():.3f}) is comparable to the differences between neighbouring K values, so small differences should not be over-interpreted.",
], "03_knn.ipynb")
"""),
] + evaluation_block("K-Nearest Neighbors") + xai_block(interactions=False) + save_block("K-Nearest Neighbors")
