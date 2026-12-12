from ._cells import code, md
from ._model_common import evaluation_block, header, save_block, xai_block

TITLE = "05_random_forest.ipynb"
CELLS = header("05", "Random Forest", "random_forest", r"""
A Random Forest averages the class-probability estimates of many decorrelated decision trees, each grown on a
bootstrap sample and restricted to a random subset of features at every split (`max_features`). Averaging
reduces the variance that makes single trees overfit. We tune `n_estimators`, `max_depth`,
`min_samples_split`, `min_samples_leaf`, `max_features` and class weighting.""") + [
    md("## 1. Is feature scaling necessary?"),
    code("""
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score
base = RandomForestClassifier(n_estimators=200, random_state=SEED, n_jobs=1)
scaling_check = {}
for scale in [False, True]:
    p = Pipeline(preprocessing_steps(scale=scale) + [("model", base)])
    s = cross_val_score(p, X_train, y_train, cv=study.cv, scoring="roc_auc", n_jobs=-1)
    scaling_check[f"scaled={scale}"] = float(s.mean())
    print(f"scale={scale!s:5}: CV ROC-AUC = {s.mean():.4f} ± {s.std():.4f}")
study.results["scaling_check"] = scaling_check
print("-> Scaling does not change tree ensembles (differences only from floating-point tie-breaking); it is omitted.")
pipe = Pipeline(preprocessing_steps(scale=False) + [("model", RandomForestClassifier(random_state=SEED, n_jobs=1))])
"""),
    md("## 2. Hyper-parameter tuning — RandomizedSearchCV (80 sampled configurations of a 1,620-point grid), 5-fold CV\nAn exhaustive grid would require 8,100 forest fits; random search over the same space is a standard, documented approximation."),
    code("""
param_space = {
    "model__n_estimators": [100, 200, 300, 500, 800],
    "model__max_depth": [3, 4, 5, 6, 8, 10, None],
    "model__min_samples_split": [2, 5, 10],
    "model__min_samples_leaf": [1, 2, 4, 8],
    "model__max_features": ["sqrt", "log2", 0.5],
    "model__class_weight": [None, "balanced"],
}
t0 = time.time()
search = RandomizedSearchCV(pipe, param_space, n_iter=80, scoring=TUNING_SCORING, refit="roc_auc", cv=study.cv, n_jobs=-1, random_state=SEED, return_train_score=True)
search.fit(X_train, y_train)
table = study.record_search(search, "RandomizedSearchCV (n_iter=80)", param_space, time.time() - t0)
best_estimator = search.best_estimator_
print("Candidates:", len(table), "| best params:", study.results["best_params"], f"| best CV ROC-AUC = {search.best_score_:.4f}", f"| {time.time()-t0:.0f}s")
table.head(10).round(4)
"""),
    code("""
cvr = pd.DataFrame(search.cv_results_)
fig, axes = plt.subplots(1, 3, figsize=(17, 4.4))
for ax, p, lab in zip(axes, ["param_model__n_estimators", "param_model__max_depth", "param_model__min_samples_leaf"], ["n_estimators", "max_depth", "min_samples_leaf"]):
    d = cvr.assign(v=cvr[p].astype(str).replace({"None": "unlimited"}))
    sns.boxplot(data=d, x="v", y="mean_test_roc_auc", ax=ax, color="#F4A6A6")
    ax.set_xlabel(lab); ax.set_ylabel("Mean CV ROC-AUC of sampled configurations"); ax.set_title(f"Random Forest — effect of {lab}")
fig.tight_layout(); study.savefig(fig, "tuning_effects.png", "Distribution of CV ROC-AUC by hyper-parameter value (random search)"); plt.show()
"""),
] + evaluation_block("Random Forest") + [
    md("### Impurity-based (MDI) feature importance\nMDI is computed from training data and is known to favour high-cardinality continuous features; SHAP below gives a complementary view."),
    code("""
from training.plots import importance_bar
rf = pipeline.named_steps["model"]
imp = pd.Series(rf.feature_importances_, index=FEATURES).sort_values(ascending=False)
std = np.std([t.feature_importances_ for t in rf.estimators_], axis=0)
fig, ax = plt.subplots(figsize=(7, 4.2)); importance_bar(imp.to_dict(), "Random Forest — MDI feature importance", "Mean decrease in impurity (normalised to 1)", ax=ax, color="#d62728")
study.savefig(fig, "feature_importance.png", "Random forest MDI feature importance"); plt.show()
study.results["feature_importance_mdi"] = imp.to_dict()
pd.DataFrame({"importance": imp, "std across trees": pd.Series(std, index=FEATURES)}).round(4)
"""),
] + xai_block(interactions=True) + save_block("Random Forest")
