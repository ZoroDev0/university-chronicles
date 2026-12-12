from ._cells import code, md

TITLE = "01_dataset_exploration_preprocessing.ipynb"

CELLS = [
    md("""
# CHOPPER — Notebook 01: Dataset Exploration and Preprocessing

**Purpose.** Load the Pima Indians Diabetes dataset, audit its quality (types, missing and invalid values,
duplicates, outliers, class balance), produce the mandatory exploratory graphs 1–8, justify every
preprocessing decision, and create the **single persisted 80:20 stratified train/test split** used by all
model notebooks.

This notebook does **not** train models.

> *Notice: This predictive engine is designed strictly for educational and academic evaluation purposes. It does not provide medical advice, clinical diagnoses, or treatment recommendations. Predictions must not be utilized as professional medical guidance.*
"""),
    code("""
import json, platform
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats

from training.config import load_config
from training.data import load_pima, create_split, file_sha256
from training.preprocessing import FEATURES, INVALID_ZERO_FEATURES, preprocessing_steps
from training.plots import setup_style, save, UNITS, PALETTE
from training.reporting import record_mandatory_graph, mandatory_dir
from training.artifacts import write_json, dependency_versions

%matplotlib inline
cfg = load_config()
setup_style()
NB = "01_dataset_exploration_preprocessing.ipynb"
GDIR = mandatory_dir(cfg)
df = load_pima(cfg)
print("Dataset path :", cfg.pima_path)
print("SHA-256      :", file_sha256(cfg.pima_path))
df.head(10)
"""),
    md("## 1. Structure, data types and descriptive statistics"),
    code("""
print("Shape:", df.shape, "-> rows =", df.shape[0], ", columns =", df.shape[1])
pd.DataFrame({"dtype": df.dtypes.astype(str), "non-null": df.notna().sum(), "unique values": df.nunique()})
"""),
    code("""
desc = df.describe().T
desc["median"] = df.median()
desc["skewness"] = df.skew()
desc.round(3)
"""),
    md("""
## 2. Missing values and biologically invalid zeros

The CSV contains no explicit `NaN` values, but a value of **0** is physiologically impossible for plasma
glucose, diastolic blood pressure, triceps skinfold thickness, serum insulin and BMI. These zeros are
missing measurements encoded as 0. `Pregnancies = 0` is legitimate and `Outcome = 0` is a class label,
so neither is modified.
"""),
    code("""
explicit_nan = df.isna().sum()
zero_counts = (df[FEATURES] == 0).sum()
zero_table = pd.DataFrame({
    "explicit NaN": explicit_nan[FEATURES],
    "zero count": zero_counts,
    "zero %": (zero_counts / len(df) * 100).round(2),
    "zero is invalid?": ["yes" if f in INVALID_ZERO_FEATURES else "no (legitimate)" for f in FEATURES],
})
rows_any_invalid = (df[INVALID_ZERO_FEATURES] == 0).any(axis=1).sum()
print(f"Rows with at least one invalid zero: {rows_any_invalid} of {len(df)} ({rows_any_invalid/len(df):.1%})")
zero_table
"""),
    code("""
# Missingness by class: is missingness informative?
miss = (df[INVALID_ZERO_FEATURES] == 0)
miss_by_class = miss.groupby(df["Outcome"]).mean().T * 100
miss_by_class.columns = ["% missing | Outcome=0", "% missing | Outcome=1"]
miss_by_class.round(2)
"""),
    md("""
## 3. Duplicate analysis
We check exact duplicate rows and duplicates of the feature vector alone (same measurements, possibly different label).
Records are **never deleted silently**; the decision is printed below.
"""),
    code("""
dup_rows = int(df.duplicated().sum())
dup_features = int(df.duplicated(subset=FEATURES).sum())
print(f"Exact duplicate rows               : {dup_rows}")
print(f"Duplicate feature vectors          : {dup_features}")
decision_dup = ("No duplicates found - all 768 records are retained." if dup_rows == 0 and dup_features == 0
                else "Duplicates found - retained, because identical measurements from different patients are plausible; see report.")
print("Decision:", decision_dup)
"""),
    md("## 4. Class balance"),
    code("""
counts = df["Outcome"].value_counts().sort_index()
prev = counts[1] / counts.sum()
print(counts.rename({0: "Non-diabetic (0)", 1: "Diabetic (1)"}))
print(f"Prevalence of Outcome=1: {prev:.3f}; imbalance ratio (0:1) = {counts[0]/counts[1]:.2f}:1")
print(f"Majority-class baseline accuracy: {counts[0]/counts.sum():.3f}")
"""),
    md("### Graph 1 — Diabetes Outcome Distribution"),
    code("""
fig, ax = plt.subplots(figsize=(6.5, 4.5))
bars = ax.bar(["Non-diabetic (0)", "Diabetic (1)"], counts.values, color=[PALETTE["neg"], PALETTE["pos"]], label=["Outcome 0", "Outcome 1"])
for b, c in zip(bars, counts.values):
    ax.text(b.get_x() + b.get_width()/2, c + 8, f"{c} ({c/counts.sum():.1%})", ha="center", fontsize=11)
ax.set_title("Graph 1 — Diabetes Outcome Distribution (Pima, n = 768)")
ax.set_xlabel("Outcome class"); ax.set_ylabel("Number of patients (count)")
ax.set_ylim(0, counts.max() * 1.15); ax.legend(title="Class")
save(fig, GDIR / "graph_01_outcome_distribution.png"); plt.show()
record_mandatory_graph(1, "Diabetes Outcome Distribution", "graph_01_outcome_distribution.png", [
    f"{counts[0]} patients ({counts[0]/len(df):.1%}) are non-diabetic and {counts[1]} ({prev:.1%}) are diabetic, an imbalance of {counts[0]/counts[1]:.2f}:1.",
    f"A trivial majority-class classifier would reach {counts[0]/len(df):.1%} accuracy while detecting no diabetic patient, so accuracy alone is an inadequate selection metric; recall, ROC-AUC and PR-AUC are reported for every model.",
    "Because of the imbalance, every split and cross-validation fold is stratified so that each fold preserves the ~35% positive rate.",
], NB)
"""),
    md("### Graph 2 — Age Distribution"),
    code("""
fig, ax = plt.subplots(figsize=(7, 4.5))
sns.histplot(df["Age"], bins=range(20, 85, 3), kde=True, color="#5B8DB8", ax=ax, label="Patients")
ax.axvline(df["Age"].median(), color="black", ls="--", label=f"Median = {df['Age'].median():.0f} years")
ax.set_title("Graph 2 — Age Distribution with KDE")
ax.set_xlabel("Age (years)"); ax.set_ylabel("Number of patients (count)"); ax.legend()
save(fig, GDIR / "graph_02_age_distribution.png"); plt.show()
young = (df["Age"] < 30).mean()
record_mandatory_graph(2, "Age Distribution", "graph_02_age_distribution.png", [
    f"Age ranges from {df['Age'].min()} to {df['Age'].max()} years with median {df['Age'].median():.0f} and mean {df['Age'].mean():.1f}; skewness = {df['Age'].skew():.2f} (strong right skew).",
    f"{young:.1%} of patients are younger than 30, so older age groups are sparsely represented and estimates for them carry more uncertainty.",
    "No age is zero or implausible (all are >= 21 years), so Age requires no missing-value treatment.",
], NB)
"""),
    md("### Graph 3 — Glucose Distribution"),
    code("""
g_valid = df.loc[df["Glucose"] > 0, "Glucose"]
fig, ax = plt.subplots(figsize=(7, 4.5))
sns.histplot(g_valid, bins=30, kde=True, color="#E0A030", ax=ax, label=f"Valid measurements (n = {len(g_valid)})")
ax.axvline(140, color="crimson", ls="--", label="140 mg/dL reference line (2-h OGTT)")
ax.set_title("Graph 3 — Plasma Glucose Distribution (invalid zeros excluded)")
ax.set_xlabel("Plasma glucose concentration, 2-h OGTT (mg/dL)"); ax.set_ylabel("Number of patients (count)"); ax.legend()
save(fig, GDIR / "graph_03_glucose_distribution.png"); plt.show()
record_mandatory_graph(3, "Glucose Distribution", "graph_03_glucose_distribution.png", [
    f"{(df['Glucose']==0).sum()} invalid zero readings were excluded; valid glucose ranges {g_valid.min():.0f}-{g_valid.max():.0f} mg/dL with median {g_valid.median():.0f} mg/dL (skewness {g_valid.skew():.2f}).",
    f"{(g_valid >= 140).mean():.1%} of valid readings are at or above 140 mg/dL; the distribution has a long right tail that coincides with the diabetic class (see Graph 5).",
    "The 140 mg/dL line is shown only as a visual reference point and is not used as a decision rule by any model.",
], NB)
"""),
    md("### Graph 4 — BMI Distribution"),
    code("""
b_valid = df.loc[df["BMI"] > 0, "BMI"]
fig, ax = plt.subplots(figsize=(7, 4.5))
sns.histplot(b_valid, bins=30, kde=True, color="#6AA84F", ax=ax, label=f"Valid measurements (n = {len(b_valid)})")
for v, lab in [(25, "25 kg/m²"), (30, "30 kg/m²")]:
    ax.axvline(v, ls="--", color="grey")
    ax.text(v + 0.3, ax.get_ylim()[1] * 0.92, lab, fontsize=9)
ax.set_title("Graph 4 — Body Mass Index Distribution (invalid zeros excluded)")
ax.set_xlabel("Body mass index (kg/m²)"); ax.set_ylabel("Number of patients (count)"); ax.legend(loc="upper right")
save(fig, GDIR / "graph_04_bmi_distribution.png"); plt.show()
record_mandatory_graph(4, "BMI Distribution", "graph_04_bmi_distribution.png", [
    f"{(df['BMI']==0).sum()} invalid zero BMI values were excluded; valid BMI spans {b_valid.min():.1f}-{b_valid.max():.1f} kg/m² with median {b_valid.median():.1f} kg/m².",
    f"{(b_valid >= 30).mean():.1%} of valid BMI values are >= 30 kg/m² and {(b_valid >= 25).mean():.1%} are >= 25 kg/m², i.e. the sample is concentrated in the upper BMI range.",
    f"The distribution is approximately unimodal with mild right skew ({b_valid.skew():.2f}); extreme values above 50 kg/m² ({(b_valid > 50).sum()} patients) are rare but plausible and are retained.",
], NB)
"""),
    md("### Graph 5 — Glucose vs Diabetes Outcome"),
    code("""
d5 = df[df["Glucose"] > 0].assign(Class=lambda d: d["Outcome"].map({0: "Non-diabetic (0)", 1: "Diabetic (1)"}))
fig, ax = plt.subplots(figsize=(6.5, 4.8))
sns.boxplot(data=d5, x="Class", y="Glucose", hue="Class", palette=[PALETTE["neg"], PALETTE["pos"]], ax=ax, legend=True)
ax.set_title("Graph 5 — Plasma Glucose by Diabetes Outcome")
ax.set_xlabel("Outcome class"); ax.set_ylabel("Plasma glucose, 2-h OGTT (mg/dL)")
save(fig, GDIR / "graph_05_glucose_vs_outcome.png"); plt.show()
med = d5.groupby("Outcome")["Glucose"].median()
u = stats.mannwhitneyu(d5.loc[d5.Outcome==1, "Glucose"], d5.loc[d5.Outcome==0, "Glucose"])
q = d5.groupby("Outcome")["Glucose"].quantile([0.25, 0.75]).unstack()
record_mandatory_graph(5, "Glucose vs Diabetes Outcome", "graph_05_glucose_vs_outcome.png", [
    f"Median glucose is {med[1]:.0f} mg/dL in the diabetic class versus {med[0]:.0f} mg/dL in the non-diabetic class (difference {med[1]-med[0]:.0f} mg/dL; Mann-Whitney U p = {u.pvalue:.1e}).",
    f"The interquartile ranges barely overlap (non-diabetic {q.loc[0,0.25]:.0f}-{q.loc[0,0.75]:.0f} vs diabetic {q.loc[1,0.25]:.0f}-{q.loc[1,0.75]:.0f} mg/dL), suggesting glucose will be a strong univariate separator.",
    "Overlap in the whiskers shows that glucose alone cannot classify every patient correctly, motivating multivariate models.",
], NB)
"""),
    md("### Graph 6 — BMI vs Diabetes Outcome"),
    code("""
d6 = df[df["BMI"] > 0].assign(Class=lambda d: d["Outcome"].map({0: "Non-diabetic (0)", 1: "Diabetic (1)"}))
fig, ax = plt.subplots(figsize=(6.5, 4.8))
sns.boxplot(data=d6, x="Class", y="BMI", hue="Class", palette=[PALETTE["neg"], PALETTE["pos"]], ax=ax, legend=True)
ax.set_title("Graph 6 — Body Mass Index by Diabetes Outcome")
ax.set_xlabel("Outcome class"); ax.set_ylabel("Body mass index (kg/m²)")
save(fig, GDIR / "graph_06_bmi_vs_outcome.png"); plt.show()
medb = d6.groupby("Outcome")["BMI"].median()
ub = stats.mannwhitneyu(d6.loc[d6.Outcome==1, "BMI"], d6.loc[d6.Outcome==0, "BMI"])
record_mandatory_graph(6, "BMI vs Diabetes Outcome", "graph_06_bmi_vs_outcome.png", [
    f"Median BMI is {medb[1]:.1f} kg/m² for diabetic and {medb[0]:.1f} kg/m² for non-diabetic patients (difference {medb[1]-medb[0]:.1f} kg/m²; Mann-Whitney U p = {ub.pvalue:.1e}).",
    "The class separation is visibly weaker than for glucose (Graph 5): the boxes overlap substantially, so BMI is informative but not decisive on its own.",
    f"Both classes contain high-BMI outliers (max {d6.BMI.max():.1f} kg/m²); these are retained because such values are physiologically possible.",
], NB)
"""),
    md("### Graph 7 — Age Group vs Diabetes Prevalence"),
    code("""
bins = [20, 29, 39, 49, 59, 120]
labels = ["21-29", "30-39", "40-49", "50-59", "60+"]
ag = pd.cut(df["Age"], bins=bins, labels=labels)
prev_age = df.groupby(ag, observed=False)["Outcome"].agg(["mean", "size"])
fig, ax = plt.subplots(figsize=(7, 4.6))
bars = ax.bar(prev_age.index.astype(str), prev_age["mean"] * 100, color="#8E6CBF", label="Diabetes prevalence")
for b, (m, n) in zip(bars, prev_age.values):
    ax.text(b.get_x() + b.get_width()/2, m*100 + 1.2, f"{m:.1%}\\n(n={int(n)})", ha="center", fontsize=9)
ax.axhline(prev*100, color="black", ls="--", label=f"Overall prevalence = {prev:.1%}")
ax.set_title("Graph 7 — Diabetes Prevalence by Age Group")
ax.set_xlabel("Age group (years)"); ax.set_ylabel("Patients with Outcome = 1 (%)"); ax.set_ylim(0, 75); ax.legend(loc="upper left")
save(fig, GDIR / "graph_07_age_group_prevalence.png"); plt.show()
pk = prev_age["mean"].idxmax()
record_mandatory_graph(7, "Age Group vs Diabetes Prevalence", "graph_07_age_group_prevalence.png", [
    f"Prevalence rises from {prev_age.loc['21-29','mean']:.1%} in the 21-29 group to a peak of {prev_age.loc[pk,'mean']:.1%} in the {pk} group.",
    f"The 60+ group is small (n = {int(prev_age.loc['60+','size'])}) and its prevalence ({prev_age.loc['60+','mean']:.1%}) is estimated with high uncertainty, so the apparent decline after the peak should not be over-interpreted.",
    f"The 21-29 group alone contains {int(prev_age.loc['21-29','size'])} patients ({prev_age.loc['21-29','size']/len(df):.1%}), so the overall prevalence is dominated by younger women.",
], NB)
"""),
    md("""
### Graph 8 — Correlation Heatmap
Pearson correlations are computed after converting invalid zeros to missing (pairwise-complete observations),
so impossible zeros do not distort the coefficients.
"""),
    code("""
dfc = df.copy()
dfc[INVALID_ZERO_FEATURES] = dfc[INVALID_ZERO_FEATURES].replace(0, np.nan)
corr = dfc.corr(method="pearson")
fig, ax = plt.subplots(figsize=(8.5, 7))
mask = np.triu(np.ones_like(corr, dtype=bool), k=1)
sns.heatmap(corr, mask=mask, annot=True, fmt=".2f", cmap="RdBu_r", vmin=-1, vmax=1, square=True, ax=ax,
            cbar_kws={"label": "Pearson correlation coefficient r"})
ax.set_title("Graph 8 — Pearson Correlation Matrix (invalid zeros treated as missing)")
ax.set_xlabel("Variable"); ax.set_ylabel("Variable")
save(fig, GDIR / "graph_08_correlation_heatmap.png"); plt.show()
tc = corr["Outcome"].drop("Outcome").sort_values(ascending=False)
off = corr.loc[FEATURES, FEATURES].where(~np.eye(8, dtype=bool)).stack()
top_pair = off.abs().idxmax()
record_mandatory_graph(8, "Correlation Heatmap", "graph_08_correlation_heatmap.png", [
    f"The strongest linear association with Outcome is {tc.index[0]} (r = {tc.iloc[0]:.2f}), followed by {tc.index[1]} (r = {tc.iloc[1]:.2f}) and {tc.index[2]} (r = {tc.iloc[2]:.2f}); the weakest is {tc.index[-1]} (r = {tc.iloc[-1]:.2f}).",
    f"The largest feature-feature correlation is {top_pair[0]}-{top_pair[1]} (r = {off[top_pair]:.2f}); no pair exceeds |r| = 0.9, so severe multicollinearity is not present.",
    "Pearson r captures only linear, univariate relationships; the non-linear models and SHAP analysis in notebooks 02-07 can reveal effects that correlation misses.",
], NB)
tc.round(3).to_frame("r with Outcome")
"""),
    md("""
## 5. Outlier analysis (IQR and z-score)
Outliers are counted on valid (non-zero) values. They are **flagged, not removed**: extreme medical
measurements may be genuine, and the dataset is small.
"""),
    code("""
rows = []
for f in FEATURES:
    s = df[f] if f not in INVALID_ZERO_FEATURES else df.loc[df[f] > 0, f]
    q1, q3 = s.quantile([0.25, 0.75]); iqr = q3 - q1
    lo, hi = q1 - 1.5*iqr, q3 + 1.5*iqr
    z = np.abs(stats.zscore(s))
    rows.append({"feature": f, "n valid": len(s), "IQR lower": round(lo, 2), "IQR upper": round(hi, 2),
                 "IQR outliers": int(((s < lo) | (s > hi)).sum()), "|z| > 3": int((z > 3).sum()),
                 "min": s.min(), "max": s.max()})
outliers = pd.DataFrame(rows).set_index("feature")
outliers
"""),
    code("""
fig, axes = plt.subplots(2, 4, figsize=(16, 7))
for ax, f in zip(axes.ravel(), FEATURES):
    s = dfc[[f, "Outcome"]].dropna()
    sns.histplot(data=s, x=f, hue="Outcome", kde=True, ax=ax, palette=[PALETTE["neg"], PALETTE["pos"]], element="step", stat="density", common_norm=False)
    ax.set_title(f); ax.set_xlabel(f"{f} ({UNITS[f]})"); ax.set_ylabel("Density")
fig.suptitle("Feature distributions by Outcome (invalid zeros excluded)", fontweight="bold")
fig.tight_layout(); save(fig, cfg.graphs_dir / "eda" / "feature_distributions_by_outcome.png"); plt.show()

fig, ax = plt.subplots(figsize=(12, 4.8))
z = (dfc[FEATURES] - dfc[FEATURES].mean()) / dfc[FEATURES].std()
sns.boxplot(data=z, ax=ax, color="#9DC3E6")
ax.axhline(3, color="crimson", ls="--", lw=1, label="|z| = 3"); ax.axhline(-3, color="crimson", ls="--", lw=1)
ax.set_title("Standardised feature box plots (outlier screening)"); ax.set_xlabel("Feature"); ax.set_ylabel("z-score (standard deviations)"); ax.legend()
save(fig, cfg.graphs_dir / "eda" / "outlier_boxplots.png"); plt.show()
"""),
    code("""
decisions = {
    "Pregnancies": "Retain: high counts (max {:.0f}) are uncommon but possible.".format(df.Pregnancies.max()),
    "Glucose": "Retain: valid range is physiologically plausible; zeros handled as missing.",
    "BloodPressure": "Retain: low/high diastolic readings plausible; zeros handled as missing.",
    "SkinThickness": "Retain: one extreme value (max {:.0f} mm) is suspicious but cannot be proven an error.".format(df.SkinThickness.max()),
    "Insulin": "Retain: heavy right tail (max {:.0f} µU/mL) is typical for 2-h insulin; median imputation is robust to it.".format(df.Insulin.max()),
    "BMI": "Retain: extreme BMI values are plausible.",
    "DiabetesPedigreeFunction": "Retain: right-skewed score; extremes are valid outputs of the function.",
    "Age": "Retain: ages 21-81 are valid.",
}
outliers["decision"] = pd.Series(decisions)
outliers[["IQR outliers", "|z| > 3", "decision"]]
"""),
    md("""
## 6. Preprocessing decisions

| Issue | Decision | Rationale |
|---|---|---|
| Invalid zeros in Glucose, BloodPressure, SkinThickness, Insulin, BMI | Convert to `NaN` (`ZeroAsMissing`), then **median imputation** (`SimpleImputer(strategy="median")`) | Medians are robust to the skewed, outlier-heavy distributions above |
| Zeros in Pregnancies | Unchanged | Legitimate value |
| Duplicates | None present, so no records removed | See section 3 |
| Outliers | Retained, robust methods preferred | Genuine extreme medical values are possible |
| Scaling | `StandardScaler` for distance/margin/gradient models (LR, KNN, SVM); evaluated for tree models | Trees are invariant to monotone feature transforms |
| Class imbalance | Stratified splitting and CV; `class_weight` tuned as a hyper-parameter; SMOTE/undersampling compared in notebook 09 only inside training folds | Avoids leakage |
| Leakage | All learned steps live inside a scikit-learn `Pipeline`, re-fitted on every training fold | The test set is never seen during fitting, tuning, threshold or calibration selection |
"""),
    md("## 7. Train/test split (80:20, stratified, seed 42) — persisted for every model notebook"),
    code("""
split = create_split(df, cfg)
tr, te = split["train_indices"], split["test_indices"]
split_table = pd.DataFrame({
    "rows": [len(df), len(tr), len(te)],
    "Outcome=1": [int(df.Outcome.sum()), int(df.Outcome.iloc[tr].sum()), int(df.Outcome.iloc[te].sum())],
    "prevalence": [df.Outcome.mean(), df.Outcome.iloc[tr].mean(), df.Outcome.iloc[te].mean()],
}, index=["full", "train (80%)", "test (20%)"]).round(4)
split_table
"""),
    md("""
### Leakage illustration
The imputation medians are learned from the **training split only**. Below we compare them with medians
computed on the full dataset; the pipeline uses the training values (and, during CV, the values of each
training fold).
"""),
    code("""
from sklearn.pipeline import Pipeline
pre = Pipeline(preprocessing_steps(scale=True)).fit(df[FEATURES].iloc[tr])
med_train = pd.Series(pre.named_steps["imputer"].statistics_, index=FEATURES)
med_full = dfc[FEATURES].median()
pd.DataFrame({"median (train only, used)": med_train, "median (full data, NOT used)": med_full,
              "scaler mean (train)": pre.named_steps["scaler"].mean_}).round(3)
"""),
    md("## 8. Dataset metadata and summary (consumed by the API and the report)"),
    code("""
def hist_by_class(f, nbins=20):
    s = dfc[[f, "Outcome"]].dropna()
    edges = np.histogram_bin_edges(s[f], bins=nbins)
    return {"feature": f, "unit": UNITS[f], "bin_edges": [float(e) for e in edges],
            "counts_outcome_0": np.histogram(s.loc[s.Outcome == 0, f], edges)[0].tolist(),
            "counts_outcome_1": np.histogram(s.loc[s.Outcome == 1, f], edges)[0].tolist(),
            "n_valid": int(len(s))}

metadata = {
    "dataset_id": cfg.pima["id"], "name": cfg.pima["name"], "source": cfg.pima["source"],
    "sha256": file_sha256(cfg.pima_path), "rows": int(len(df)), "columns": int(df.shape[1]),
    "features": FEATURES, "units": UNITS, "target": "Outcome",
    "class_counts": {"0": int(counts[0]), "1": int(counts[1])}, "prevalence": float(prev),
    "explicit_missing": int(df.isna().sum().sum()),
    "invalid_zero_counts": {f: int(zero_counts[f]) for f in INVALID_ZERO_FEATURES},
    "rows_with_any_invalid_zero": int(rows_any_invalid),
    "duplicates": {"exact_rows": dup_rows, "feature_vectors": dup_features, "decision": decision_dup},
    "outliers": outliers.drop(columns=["decision"]).reset_index().to_dict(orient="records"),
    "outlier_decisions": decisions,
    "descriptive_statistics": desc.round(4).reset_index().rename(columns={"index": "feature"}).to_dict(orient="records"),
    "correlation_with_outcome": tc.round(4).to_dict(),
    "correlation_matrix": corr.round(4).to_dict(),
    "age_group_prevalence": {k: {"prevalence": float(v["mean"]), "n": int(v["size"])} for k, v in prev_age.iterrows()},
    "split": {k: v for k, v in split.items() if not k.endswith("indices")} | {"train_rows": len(tr), "test_rows": len(te)},
    "histograms": [hist_by_class(f) for f in FEATURES],
    "environment": dependency_versions(),
}
write_json(cfg.results_dir / "dataset_metadata.json", metadata)
print("Saved", cfg.results_dir / "dataset_metadata.json")
print(json.dumps({k: metadata[k] for k in ["dataset_id", "rows", "class_counts", "invalid_zero_counts", "split"]}, indent=2))
"""),
    md("""
## Summary
* The real Pima dataset (768 × 9) was loaded from the configured CSV and its SHA-256 recorded.
* Invalid zeros were quantified; they will be imputed **inside** each model pipeline.
* Duplicates, outliers and class balance were analysed and decisions documented.
* Graphs 1–8 were saved as 300-dpi PNGs in `graphs/mandatory/` with data-derived observations in `graphs/mandatory/graphs.json`.
* The stratified 80:20 split (`results/split.json`) is shared by every model notebook; the test set stays untouched until final evaluation.
"""),
]
