from ._cells import code, md
from ._model_common import evaluation_block, header, save_block, xai_block

TITLE = "04_decision_tree.ipynb"
CELLS = header("04", "Decision Tree", "decision_tree", r"""
A Decision Tree recursively splits the feature space with axis-aligned thresholds chosen to maximise impurity
reduction (Gini impurity $1-\sum_k p_k^2$ or entropy $-\sum_k p_k\log_2 p_k$). Unconstrained trees memorise the
training data, so depth and leaf-size constraints are tuned to control overfitting.""") + [
    md("## 1. Is feature scaling necessary for a tree?\nTree splits depend only on the ordering of values, so standardisation should not change the model. We verify this empirically with identical hyper-parameters."),
    code("""
from sklearn.tree import DecisionTreeClassifier, plot_tree, export_text
from sklearn.model_selection import cross_val_score
base = DecisionTreeClassifier(max_depth=5, random_state=SEED)
scaling_check = {}
for scale in [False, True]:
    p = Pipeline(preprocessing_steps(scale=scale) + [("model", base)])
    s = cross_val_score(p, X_train, y_train, cv=study.cv, scoring="roc_auc")
    scaling_check[f"scaled={scale}"] = float(s.mean())
    print(f"scale={scale!s:5}: CV ROC-AUC = {s.mean():.4f} ± {s.std():.4f}")
study.results["scaling_check"] = scaling_check
print("-> Scores are (near-)identical: scaling is unnecessary and is omitted from the tree pipeline.")
pipe = Pipeline(preprocessing_steps(scale=False) + [("model", DecisionTreeClassifier(random_state=SEED))])
"""),
    md("## 2. Hyper-parameter tuning — criterion, max_depth, min_samples_split, min_samples_leaf, class_weight"),
    code("""
param_grid = {
    "model__criterion": ["gini", "entropy"],
    "model__max_depth": [2, 3, 4, 5, 6, 7, 8, 10, 12, None],
    "model__min_samples_split": [2, 5, 10, 20, 40],
    "model__min_samples_leaf": [1, 2, 5, 10, 20],
    "model__class_weight": [None, "balanced"],
}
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
cvr["depth"] = cvr.param_model__max_depth.astype(str).replace({"None": "unlimited", "nan": "unlimited"})
order = [str(d) for d in [2, 3, 4, 5, 6, 7, 8, 10, 12]] + ["unlimited"]
cvr["depth"] = cvr["depth"].str.replace(".0", "", regex=False)
agg = cvr.loc[cvr.groupby(["param_model__criterion", "depth"])["mean_test_roc_auc"].idxmax(), ["param_model__criterion", "depth", "mean_test_roc_auc", "mean_train_roc_auc"]]
fig, ax = plt.subplots(figsize=(9, 4.8))
for crit, color in [("gini", "#2ca02c"), ("entropy", "#9467bd")]:
    a = agg[agg.param_model__criterion == crit].set_index("depth").reindex(order)
    ax.plot(order, a.mean_test_roc_auc, "-o", color=color, label=f"{crit}: best validation ROC-AUC")
    ax.plot(order, a.mean_train_roc_auc, "--", color=color, alpha=0.6, label=f"{crit}: training-fold ROC-AUC (same config)")
ax.set_xlabel("max_depth"); ax.set_ylabel("ROC-AUC (5-fold CV)"); ax.set_title("Decision Tree — Gini vs Entropy across max_depth"); ax.legend(fontsize=8)
study.savefig(fig, "gini_vs_entropy_depth.png", "Gini vs entropy: best CV ROC-AUC by max_depth"); plt.show()
crit_cmp = cvr.groupby("param_model__criterion")["mean_test_roc_auc"].agg(["max", "mean"])
study.results["criterion_comparison"] = crit_cmp.to_dict(orient="index")
crit_cmp.round(4)
"""),
] + evaluation_block("Decision Tree") + [
    md("### Decision tree visualisation and impurity-based feature importance"),
    code("""
dt = pipeline.named_steps["model"]
print(f"Fitted tree: depth = {dt.get_depth()}, leaves = {dt.get_n_leaves()}")
study.results["tree_shape"] = {"depth": int(dt.get_depth()), "leaves": int(dt.get_n_leaves())}
show_depth = min(dt.get_depth(), 4)
fig, ax = plt.subplots(figsize=(24, 10))
plot_tree(dt, feature_names=FEATURES, class_names=["Non-diabetic", "Diabetic"], filled=True, rounded=True, impurity=True, proportion=False, max_depth=show_depth, fontsize=8, ax=ax)
ax.set_title(f"Decision Tree (top {show_depth} levels of depth {dt.get_depth()}) — split thresholds in original units after imputation", fontsize=14, fontweight="bold")
study.savefig(fig, "tree_structure.png", "Decision tree structure (top levels)"); plt.show()
print(export_text(dt, feature_names=FEATURES, max_depth=4))
"""),
    code("""
from training.plots import importance_bar
imp = pd.Series(dt.feature_importances_, index=FEATURES).sort_values(ascending=False)
fig, ax = plt.subplots(figsize=(7, 4.2)); importance_bar(imp.to_dict(), "Decision Tree — impurity-based feature importance", "Mean decrease in impurity (normalised to 1)", ax=ax, color="#2ca02c")
study.savefig(fig, "feature_importance.png", "Impurity-based feature importance"); plt.show()
study.results["feature_importance_mdi"] = imp.to_dict()
imp.round(4).to_frame("importance")
"""),
] + xai_block(interactions=True) + save_block("Decision Tree")
