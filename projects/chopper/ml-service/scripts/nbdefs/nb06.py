from ._cells import code, md
from ._model_common import evaluation_block, header, save_block, xai_block

TITLE = "06_xgboost.ipynb"
CELLS = header("06", "XGBoost", "xgboost", r"""
XGBoost builds an additive ensemble of shallow trees by gradient boosting: each new tree fits the gradient of the
logistic loss of the current ensemble, scaled by the `learning_rate` and regularised (L2 on leaf weights,
`min_child_weight`, row/column subsampling). We tune `learning_rate`, `n_estimators`, `max_depth`, `subsample`,
`colsample_bytree`, `min_child_weight`, `reg_lambda` and `scale_pos_weight`.""") + [
    md("## 1. Pipeline\n`ZeroAsMissing → median SimpleImputer → XGBClassifier`. XGBoost can handle `NaN` natively, but median imputation is kept so that all six models share the same input representation. Scaling is unnecessary for trees (verified for the Decision Tree and Random Forest notebooks)."),
    code("""
from xgboost import XGBClassifier
import xgboost
print("xgboost", xgboost.__version__)
pos_weight = float((y_train == 0).sum() / (y_train == 1).sum())
pipe = Pipeline(preprocessing_steps(scale=False) + [("model", XGBClassifier(objective="binary:logistic", eval_metric="logloss", tree_method="hist", random_state=SEED, n_jobs=1))])
param_space = {
    "model__learning_rate": [0.01, 0.02, 0.05, 0.1, 0.2],
    "model__n_estimators": [100, 200, 300, 500, 800],
    "model__max_depth": [2, 3, 4, 5, 6],
    "model__subsample": [0.6, 0.8, 1.0],
    "model__colsample_bytree": [0.6, 0.8, 1.0],
    "model__min_child_weight": [1, 3, 5, 10],
    "model__reg_lambda": [1.0, 5.0, 10.0],
    "model__scale_pos_weight": [1.0, round(pos_weight, 3)],
}
print(f"scale_pos_weight candidate (neg/pos in training set) = {pos_weight:.3f}")
"""),
    md("## 2. Hyper-parameter tuning — RandomizedSearchCV (120 configurations), 5-fold CV"),
    code("""
t0 = time.time()
search = RandomizedSearchCV(pipe, param_space, n_iter=120, scoring=TUNING_SCORING, refit="roc_auc", cv=study.cv, n_jobs=-1, random_state=SEED, return_train_score=True)
search.fit(X_train, y_train)
table = study.record_search(search, "RandomizedSearchCV (n_iter=120)", param_space, time.time() - t0)
best_estimator = search.best_estimator_
print("Candidates:", len(table), "| best params:", study.results["best_params"], f"| best CV ROC-AUC = {search.best_score_:.4f}", f"| {time.time()-t0:.0f}s")
table.head(10).round(4)
"""),
    code("""
cvr = pd.DataFrame(search.cv_results_)
heat = cvr.pivot_table(index="param_model__learning_rate", columns="param_model__max_depth", values="mean_test_roc_auc", aggfunc="max")
fig, axes = plt.subplots(1, 2, figsize=(14, 4.6))
sns.heatmap(heat, annot=True, fmt=".3f", cmap="viridis", ax=axes[0], cbar_kws={"label": "best mean CV ROC-AUC"})
axes[0].set_xlabel("max_depth"); axes[0].set_ylabel("learning_rate"); axes[0].set_title("XGBoost — learning_rate × max_depth (best sampled)")
cvr["gap"] = cvr.mean_train_roc_auc - cvr.mean_test_roc_auc
axes[1].scatter(cvr.gap, cvr.mean_test_roc_auc, c=cvr.param_model__learning_rate.astype(float), cmap="plasma", s=25)
axes[1].set_xlabel("Training-fold ROC-AUC − validation ROC-AUC (overfitting gap)"); axes[1].set_ylabel("Validation ROC-AUC (5-fold CV)")
axes[1].set_title("XGBoost — validation score vs overfitting gap (colour = learning_rate)")
fig.tight_layout(); study.savefig(fig, "tuning_effects.png", "Learning-rate/depth heatmap and overfitting gap of sampled configurations"); plt.show()
"""),
] + evaluation_block("XGBoost") + [
    md("### Built-in feature importance (gain)\nGain = average loss reduction contributed by splits on the feature."),
    code("""
from training.plots import importance_bar
booster = pipeline.named_steps["model"].get_booster()
gain = booster.get_score(importance_type="gain")
gain = {FEATURES[int(k[1:])] if k.startswith("f") and k[1:].isdigit() else k: v for k, v in gain.items()}
gain = {f: gain.get(f, 0.0) for f in FEATURES}
tot = sum(gain.values()); gain_n = {k: v / tot for k, v in gain.items()}
fig, ax = plt.subplots(figsize=(7, 4.2)); importance_bar(gain_n, "XGBoost — gain-based feature importance", "Share of total gain", ax=ax, color="#9467bd")
study.savefig(fig, "feature_importance.png", "XGBoost gain feature importance"); plt.show()
study.results["feature_importance_gain"] = dict(sorted(gain_n.items(), key=lambda t: -t[1]))
pd.Series(study.results["feature_importance_gain"]).round(4).to_frame("gain share")
"""),
] + xai_block(interactions=True) + save_block("XGBoost")
