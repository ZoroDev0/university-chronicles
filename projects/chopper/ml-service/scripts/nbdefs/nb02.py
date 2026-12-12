from ._cells import code, md
from ._model_common import evaluation_block, header, save_block, xai_block

TITLE = "02_logistic_regression.ipynb"
CELLS = header("02", "Logistic Regression", "logistic_regression", r"""
Logistic Regression models the log-odds of diabetes as a linear function of the standardised features:
$\log\frac{p}{1-p} = \beta_0 + \sum_j \beta_j x_j$, and $p = \sigma(z) = 1/(1+e^{-z})$.
Regularisation strength is controlled by $C$ (inverse of the penalty weight); we tune $C$, the penalty
type (L1, L2, elastic-net, none) and class weighting.""") + [
    md("## 1. Pipeline\n`ZeroAsMissing → median SimpleImputer → StandardScaler → LogisticRegression(solver='saga')`. Scaling is required because the penalty acts on coefficient magnitudes."),
    code("""
from sklearn.linear_model import LogisticRegression
pipe = Pipeline(preprocessing_steps(scale=True) + [("model", LogisticRegression(solver="saga", max_iter=20000, random_state=SEED))])
Cs = np.logspace(-3, 2, 11)
param_grid = [
    {"model__penalty": ["l1", "l2"], "model__C": Cs, "model__class_weight": [None, "balanced"]},
    {"model__penalty": ["elasticnet"], "model__l1_ratio": [0.25, 0.5, 0.75], "model__C": Cs, "model__class_weight": [None, "balanced"]},
    {"model__penalty": [None], "model__class_weight": [None, "balanced"]},
]
"""),
    md("## 2. Hyper-parameter tuning — GridSearchCV, 5-fold stratified CV, refit on ROC-AUC"),
    code("""
t0 = time.time()
search = GridSearchCV(pipe, param_grid, scoring=TUNING_SCORING, refit="roc_auc", cv=study.cv, n_jobs=-1, return_train_score=True)
search.fit(X_train, y_train)
table = study.record_search(search, "GridSearchCV", {"C": Cs, "penalty": ["l1", "l2", "elasticnet", None], "l1_ratio": [0.25, 0.5, 0.75], "class_weight": [None, "balanced"]}, time.time() - t0)
best_estimator = search.best_estimator_
print("Candidates:", len(table), "| best params:", study.results["best_params"], f"| best CV ROC-AUC = {search.best_score_:.4f}")
table.head(10).round(4)
"""),
    code("""
cvr = pd.DataFrame(search.cv_results_)
fig, axes = plt.subplots(1, 2, figsize=(13, 4.5))
for ax, cw in zip(axes, [None, "balanced"]):
    for pen, style in [("l1", "-o"), ("l2", "-s")]:
        sub = cvr[(cvr.param_model__penalty == pen) & (cvr.param_model__class_weight.astype(str) == str(cw))].sort_values("param_model__C")
        ax.errorbar(sub.param_model__C.astype(float), sub.mean_test_roc_auc, yerr=sub.std_test_roc_auc, fmt=style, capsize=3, label=f"{pen.upper()} penalty")
    ax.set_xscale("log"); ax.set_xlabel("Inverse regularisation strength C (log scale)"); ax.set_ylabel("Mean CV ROC-AUC (5-fold)")
    ax.set_title(f"Logistic Regression — C vs CV ROC-AUC (class_weight={cw})"); ax.legend()
fig.tight_layout(); study.savefig(fig, "tuning_C_curve.png", "Regularisation path: C versus 5-fold CV ROC-AUC"); plt.show()
"""),
] + evaluation_block("Logistic Regression") + [
    md("### Model-specific interpretation — standardised coefficients and odds ratios\nCoefficients refer to standardised features: the odds ratio is the multiplicative change in the odds of the diabetic class per one-standard-deviation increase (holding other features fixed). This is an association learned by the model, not a causal effect."),
    code("""
lr = pipeline.named_steps["model"]
coef = pd.DataFrame({"coefficient (per SD)": lr.coef_[0], "odds ratio (per SD)": np.exp(lr.coef_[0]),
                     "train SD (original units)": pipeline.named_steps["scaler"].scale_}, index=FEATURES).sort_values("coefficient (per SD)", key=abs, ascending=False)
print(f"Intercept (log-odds at mean feature values) = {lr.intercept_[0]:.4f}")
fig, ax = plt.subplots(figsize=(7, 4.2))
c = coef["coefficient (per SD)"].sort_values()
ax.barh(c.index, c.values, color=["#D9534F" if v > 0 else "#3B7DD8" for v in c.values])
ax.axvline(0, color="black", lw=0.8); ax.set_xlabel("Coefficient (change in log-odds per 1 SD increase)"); ax.set_ylabel("Feature")
ax.set_title("Logistic Regression — standardised coefficients"); study.savefig(fig, "coefficients.png", "Standardised logistic regression coefficients"); plt.show()
study.results["coefficients"] = coef.reset_index().rename(columns={"index": "feature"}).to_dict(orient="records")
study.results["intercept"] = float(lr.intercept_[0])
study.results["scaler"] = {"mean": dict(zip(FEATURES, pipeline.named_steps["scaler"].mean_.tolist())), "scale": dict(zip(FEATURES, pipeline.named_steps["scaler"].scale_.tolist()))}
coef.round(4)
"""),
] + xai_block(interactions=False) + save_block("Logistic Regression")
