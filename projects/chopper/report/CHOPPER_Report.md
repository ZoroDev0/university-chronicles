# CHOPPER — Explainable Diabetes Risk Intelligence Platform

**Project category:** Machine Learning · Explainable AI · Full-Stack Software Engineering
**Primary dataset:** Pima Indians Diabetes Database (768 patients, 8 features, binary outcome)
**Report basis:** every number in this report was produced by the executed notebooks in `ml-service/notebooks/` (random seed 42) and can be regenerated with `python scripts/run_notebooks.py`.

> **Notice:** This predictive engine is designed strictly for educational and academic evaluation purposes. It does not provide medical advice, clinical diagnoses, or treatment recommendations. Predictions must not be utilized as professional medical guidance.

---

## Table of Contents

1. Introduction
2. Problem Definition
3. Dataset Description
4. Exploratory Data Analysis
5. Data Preprocessing
6. Mathematical Background
7. Methodology
8. Implementation
9. Model Evaluation
10. Results & Discussion
11. Conclusion
12. Limitations & Future Scope
13. References

Image paths are relative to this file (`report/`). Graphs are 300-dpi PNG files in `ml-service/graphs/`.

---

## Chapter 1 — Introduction

Diabetes mellitus is a chronic metabolic disease. Undiagnosed cases can stay asymptomatic for years, and screening tries to find people who should be referred for confirmatory testing. Machine learning can learn patterns from routinely collected measurements. However, a model used anywhere near health decisions must be **evaluated rigorously**, its probabilities must be **calibrated**, its errors must be **understood**, and its reasoning must be **explainable**.

CHOPPER is an educational platform that brings these ideas together in one working system:

* six classification algorithms (Logistic Regression, K-Nearest Neighbors, Decision Tree, Random Forest, XGBoost, and Support Vector Machine), each tuned and analysed in **its own Jupyter notebook**;
* a leakage-free preprocessing pipeline, stratified cross-validation, probability calibration, and threshold optimisation on validation data only;
* explainable AI with SHAP (global and local) and LIME, plus a comparison of explanations across models;
* four research experiments: class imbalance, feature selection, robustness, and a second, independent dataset (CDC BRFSS 2015);
* a production-structured software stack: a **FastAPI** inference service that loads the saved model artifacts, a **Spring Boot** backend and API gateway with **PostgreSQL/Flyway** persistence, and an **Angular** application that shows real predictions, explanations, and research results;
* automated tests at every layer, plus an end-to-end browser test showing that a value typed into the Angular form reaches the trained Python model through Spring Boot.

The project's contribution is not a new algorithm. It is a complete, reproducible and honest engineering treatment of a classic problem. Every decision is documented, every metric is computed rather than hard-coded, and the system never claims clinical validity.

**Report structure.** Chapters 2–5 define the problem, describe the data, and justify preprocessing. Chapter 6 gives hand-worked mathematics. Chapters 7–8 describe the methodology and implementation. Chapters 9–10 present and discuss the results. Chapters 11–12 conclude and list limitations.

---

## Chapter 2 — Problem Definition

**Task.** Given eight health indicators of an adult woman from the Pima cohort, classify whether her record belongs to the diabetic class (`Outcome = 1`) or the non-diabetic class (`Outcome = 0`). The model must also output a probability, and it must explain which inputs drove the result.

**Formal definition.** Let $\mathbf{x}\in\mathbb{R}^8$ be the feature vector and $y\in\{0,1\}$ the label. A classifier estimates $\hat p(\mathbf{x}) \approx P(y=1\mid\mathbf{x})$, and the predicted class is $\hat y = \mathbb{1}[\hat p(\mathbf{x}) \ge t]$ for a decision threshold $t$. CHOPPER separates three quantities that are often confused:

| Quantity | Meaning in CHOPPER |
|---|---|
| Model probability $\hat p$ | Output of `predict_proba` of the deployed (optionally calibrated) estimator |
| Classification threshold $t$ | Chosen on out-of-fold *training* predictions; not necessarily 0.5 |
| Predicted class $\hat y$ | 1 if $\hat p \ge t$ |

**Why accuracy is not enough.** The data are imbalanced: 65.1% of patients are non-diabetic. A classifier that always answers "non-diabetic" reaches 65.1% accuracy and detects nobody. In screening, a **false negative** (a diabetic person classified as non-diabetic) may mean that person is not referred for confirmatory testing, so their condition goes unrecognised for longer. A **false positive** leads to an unnecessary follow-up test. The costs are asymmetric, so model selection must weigh recall, ROC-AUC, precision, F1, calibration, and the trade-off between false positives and false negatives.

**Objectives.**

1. Train and tune at least four mandatory algorithms (LR, KNN, DT, RF) and two advanced algorithms (XGBoost, SVM) independently, with 5-fold stratified cross-validation.
2. Keep the test set untouched during tuning, threshold selection, calibration selection, and model selection.
3. Select a final model with a documented, validation-only strategy.
4. Explain the models globally and locally with SHAP and LIME.
5. Serve real predictions through a FastAPI → Spring Boot → Angular stack backed by PostgreSQL.
6. Document everything reproducibly, without claiming clinical validation.

**Out of scope.** Diagnosis, treatment recommendations, clinical deployment, and any claim that the selected model is medically safe.

---

## Chapter 3 — Dataset Description

### 3.1 Primary dataset — Pima Indians Diabetes Database

The dataset originates from the US National Institute of Diabetes and Digestive and Kidney Diseases and was first used by Smith et al. (1988). CHOPPER uses the canonical 768-row file (Kaggle `uciml/pima-indians-diabetes-database`, `diabetes.csv`) from a local CSV at `ml-service/data/raw/diabetes.csv`. The path is configurable in `config/chopper.yaml` or through `CHOPPER_PIMA_PATH`. The loader checks the column names and the binary target, records the file's SHA-256 (`27939f6c…8ee66`), and refuses to continue with a different file than the one the split was created from. If the file is missing, it raises an error with setup instructions; it **never** generates synthetic data.

All patients are females of Pima Indian heritage, at least 21 years old.

| # | Feature | Description | Unit |
|---|---|---|---|
| 1 | Pregnancies | Number of times pregnant | count |
| 2 | Glucose | Plasma glucose concentration at 2 h in an oral glucose tolerance test | mg/dL |
| 3 | BloodPressure | Diastolic blood pressure | mm Hg |
| 4 | SkinThickness | Triceps skinfold thickness | mm |
| 5 | Insulin | 2-hour serum insulin | µU/mL |
| 6 | BMI | Body mass index | kg/m² |
| 7 | DiabetesPedigreeFunction | Score summarising diabetes history in relatives | unitless |
| 8 | Age | Age | years |
| — | Outcome | 1 = diabetic, 0 = non-diabetic | class |

**Size, split, and balance.** 768 records × 9 columns (`dataset_id`: `pima-indians-diabetes-v1-768`). 500 records (65.1%) have Outcome 0 and 268 (34.9%, exact prevalence 0.34896) have Outcome 1, an imbalance of 1.87 : 1. There are 0 explicit missing values and 0 duplicate rows (0 exact row duplicates and 0 duplicate feature vectors), so all 768 records are retained. The stratified 80:20 split (`random_seed = 42`, persisted in `results/split.json`) allocates 614 training records (400 negative, 214 positive; 34.85% positive) and 154 test records (100 negative, 54 positive; 35.06% positive).

**Descriptive statistics (raw file, zeros included, n = 768).**

| Feature | Mean | SD | Min | Q1 (25%) | Median | Q3 (75%) | Max | Skewness |
|---|---|---|---|---|---|---|---|---|
| Pregnancies | 3.85 | 3.37 | 0 | 1.0 | 3.0 | 6.0 | 17 | 0.902 |
| Glucose | 120.89 | 31.97 | 0 | 99.0 | 117.0 | 140.25 | 199 | 0.174 |
| BloodPressure | 69.11 | 19.36 | 0 | 62.0 | 72.0 | 80.0 | 122 | −1.844 |
| SkinThickness | 20.54 | 15.95 | 0 | 0.0 | 23.0 | 32.0 | 99 | 0.109 |
| Insulin | 79.80 | 115.24 | 0 | 0.0 | 30.5 | 127.25 | 846 | 2.272 |
| BMI | 31.99 | 7.88 | 0 | 27.3 | 32.0 | 36.6 | 67.1 | −0.429 |
| DiabetesPedigreeFunction | 0.472 | 0.331 | 0.078 | 0.244 | 0.373 | 0.626 | 2.42 | 1.920 |
| Age | 33.24 | 11.76 | 21 | 24.0 | 29.0 | 41.0 | 81 | 1.130 |
| Outcome | 0.349 | 0.477 | 0 | 0.0 | 0.0 | 1.0 | 1 | 0.635 |

The minimum of 0 for Glucose, BloodPressure, SkinThickness, Insulin, and BMI is physiologically impossible. These values are encoded missing measurements (Section 4.2).

### 3.2 Secondary dataset — CDC Diabetes Health Indicators (independent experiment)

The UCI dataset 891 (DOI 10.24432/C53919, `id: cdc-diabetes-health-indicators-brfss2015`) contains 253,680 responses to the US BRFSS 2015 telephone survey, with 21 features and the target `Diabetes_binary`: 1 = diabetes *or prediabetes*, 13.93% positive (1 : 6.2 imbalance), 0 explicit missing values, and 24,206 duplicate rows retained because identical survey answers across respondents are plausible. It is analysed separately in notebook 12 and **is not merged** with Pima.

| Characteristic | Pima Indians Diabetes (Primary) | CDC BRFSS 2015 (Secondary) |
|---|---|---|
| Records / Features | 768 / 8 features | 253,680 / 21 features |
| Positive class | Diabetes onset within 5 years (clinical) | Self-reported diabetes or prediabetes |
| Positive prevalence | 34.9% (1 : 1.87) | 13.93% (1 : 6.2) |
| Population | Female, Pima heritage, age ≥ 21 | US adults (both sexes), age ≥ 18 |
| Measurement mode | Clinical / laboratory | Telephone survey (self-report) |
| Missing / Duplicates | 0 explicit (376 rows with invalid 0s) / 0 duplicates | 0 explicit / 24,206 duplicates |

**Pima-to-CDC feature comparability mapping:**

| Pima feature | CDC feature | Comparability |
|---|---|---|
| Pregnancies | — | No equivalent |
| Glucose | — | No equivalent (no lab values) |
| BloodPressure | `HighBP` (binary) | Different construct: diagnosis flag vs. diastolic mm Hg |
| SkinThickness | — | No equivalent |
| Insulin | — | No equivalent |
| BMI | `BMI` | Comparable concept; self-reported vs. measured |
| DiabetesPedigreeFunction | — | No equivalent |
| Age | `Age` (13 categories) | Comparable concept, different encoding |

Because six of eight Pima features have no CDC counterpart and the target definitions differ fundamentally, no scientifically justified feature or target merge exists.

---

## Chapter 4 — Exploratory Data Analysis

All EDA was produced in `01_dataset_exploration_preprocessing.ipynb`. Each mandatory graph comes with observations computed from the data (also stored in `graphs/mandatory/graphs.json` and shown in the application).

### 4.1 Class balance — Graph 1

![Graph 1](../ml-service/graphs/mandatory/graph_01_outcome_distribution.png)

* 500 patients (65.1%) are non-diabetic and 268 (34.9%) are diabetic, an imbalance of 1.87 : 1.
* A majority-class classifier would reach 65.1% accuracy while detecting no diabetic patient, so accuracy alone is inadequate. Recall, ROC-AUC, and PR-AUC are reported for every model.
* Every split and CV fold is stratified to preserve the ~35% positive rate.

### 4.2 Missing values disguised as zeros

| Feature | Zero count | % of rows | Treatment |
|---|---|---|---|
| Glucose | 5 | 0.65% | invalid → missing |
| BloodPressure | 35 | 4.56% | invalid → missing |
| SkinThickness | 227 | 29.56% | invalid → missing |
| Insulin | 374 | 48.70% | invalid → missing |
| BMI | 11 | 1.43% | invalid → missing |
| Pregnancies | (legitimate zeros) | — | unchanged |

376 rows (49.0%) contain at least one invalid zero. Insulin is missing for almost half of the patients, so its imputed values should be interpreted with caution.

### 4.3 Distributions — Graphs 2, 3, 4

![Graph 2](../ml-service/graphs/mandatory/graph_02_age_distribution.png)

* Age ranges from 21 to 81 years (median 29, mean 33.2). The distribution is strongly right-skewed (skewness 1.13).
* 51.6% of patients are younger than 30, so estimates for older groups are less certain.
* No age is zero or implausible.

![Graph 3](../ml-service/graphs/mandatory/graph_03_glucose_distribution.png)

* After excluding 5 invalid zeros, glucose ranges from 44 to 199 mg/dL (median 117 mg/dL, skewness 0.53).
* 25.8% of valid readings are ≥ 140 mg/dL. The 140 mg/dL line is a visual reference only and is not a decision rule.

![Graph 4](../ml-service/graphs/mandatory/graph_04_bmi_distribution.png)

* Valid BMI spans 18.2–67.1 kg/m² (median 32.3 kg/m²).
* 62.4% of valid values are ≥ 30 kg/m² and 86.0% are ≥ 25 kg/m², so the sample is concentrated in the upper BMI range.
* 8 patients have a BMI above 50 kg/m². These values are rare but plausible and are retained.

### 4.4 Feature vs outcome — Graphs 5, 6, 7

![Graph 5](../ml-service/graphs/mandatory/graph_05_glucose_vs_outcome.png)

* Median glucose is 140 mg/dL in the diabetic class vs. 107 mg/dL in the non-diabetic class (Mann–Whitney U p = 1.3 × 10⁻⁴⁰).
* The interquartile ranges barely overlap (93–125 vs. 119–167 mg/dL), so glucose is a strong univariate separator. The overlapping whiskers show it is not sufficient on its own.

![Graph 6](../ml-service/graphs/mandatory/graph_06_bmi_vs_outcome.png)

* Median BMI is 34.3 kg/m² in the diabetic class vs. 30.1 kg/m² in the non-diabetic class (p = 1.8 × 10⁻¹⁷).
* The boxes overlap substantially: BMI is informative but weaker than glucose.

![Graph 7](../ml-service/graphs/mandatory/graph_07_age_group_prevalence.png)

| Age group | Patient count (n) | Share of cohort | Diabetes prevalence |
|---|---|---|---|
| 21–29 | 396 | 51.6% | 21.2% |
| 30–39 | 165 | 21.5% | 46.1% |
| 40–49 | 118 | 15.4% | 55.1% |
| 50–59 | 57 | 7.4% | 59.6% |
| 60+ | 32 | 4.2% | 28.1% |

* Prevalence rises from 21.2% (ages 21–29, n = 396) to a peak of 59.6% (ages 50–59, n = 57).
* The 60+ group is small (n = 32, prevalence 28.1%), so the apparent decline after the peak should not be over-interpreted.

![Feature distributions by outcome](../ml-service/graphs/eda/feature_distributions_by_outcome.png)

### 4.5 Correlations — Graph 8

![Graph 8](../ml-service/graphs/mandatory/graph_08_correlation_heatmap.png)

Pearson correlations were computed after converting invalid zeros to missing (pairwise-complete observations).

| Feature | Preg | Gluc | BP | Skin | Ins | BMI | DPF | Age | Outcome |
|---|---|---|---|---|---|---|---|---|---|
| Pregnancies | 1.000 | 0.128 | 0.214 | 0.100 | 0.082 | 0.022 | −0.034 | 0.544 | 0.222 |
| Glucose | 0.128 | 1.000 | 0.223 | 0.228 | 0.581 | 0.233 | 0.137 | 0.267 | **0.495** |
| BloodPressure | 0.214 | 0.223 | 1.000 | 0.227 | 0.098 | 0.289 | −0.003 | 0.330 | 0.171 |
| SkinThickness | 0.100 | 0.228 | 0.227 | 1.000 | 0.185 | **0.648** | 0.115 | 0.167 | 0.260 |
| Insulin | 0.082 | **0.581** | 0.098 | 0.185 | 1.000 | 0.228 | 0.130 | 0.220 | 0.304 |
| BMI | 0.022 | 0.233 | 0.289 | **0.648** | 0.228 | 1.000 | 0.155 | 0.026 | 0.314 |
| DiabetesPedigreeFunction | −0.034 | 0.137 | −0.003 | 0.115 | 0.130 | 0.155 | 1.000 | 0.034 | 0.174 |
| Age | **0.544** | 0.267 | 0.330 | 0.167 | 0.220 | 0.026 | 0.034 | 1.000 | 0.238 |
| Outcome | 0.222 | **0.495** | 0.171 | 0.260 | 0.304 | 0.314 | 0.174 | 0.238 | 1.000 |

* Correlation with Outcome: Glucose r = 0.495, BMI 0.314, Insulin 0.304, SkinThickness 0.260, Age 0.238, Pregnancies 0.222, DiabetesPedigreeFunction 0.174, BloodPressure 0.171.
* The strongest feature–feature correlations are SkinThickness–BMI (r = 0.648), Glucose–Insulin (r = 0.581), and Pregnancies–Age (r = 0.544). No pair exceeds |r| = 0.9, so severe multicollinearity is absent.
* Pearson r measures only linear association. The SHAP analysis in Chapter 10 examines the models' actual use of features.

### 4.6 Outliers

![Outlier boxplots on valid values](../ml-service/graphs/eda/outlier_boxplots.png)

Outlier screening on valid values (IQR rule: outside [Q1 − 1.5·IQR, Q3 + 1.5·IQR]; z-score rule: |z| > 3):

| Feature | Valid n | Valid Min–Max | IQR Bounds [Lower, Upper] | IQR Outliers | \|z\| > 3 |
|---|---|---|---|---|---|
| Pregnancies | 768 | 0 – 17 | [−6.5, 13.5] | 4 | 4 |
| Glucose | 763 | 44 – 199 | [36.0, 204.0] | 0 | 0 |
| BloodPressure | 733 | 24 – 122 | [40.0, 104.0] | 14 | 8 |
| SkinThickness | 541 | 7 – 99 | [1.0, 57.0] | 3 | 2 |
| Insulin | 394 | 14 – 846 | [−94.38, 360.62] | 24 | 8 |
| BMI | 757 | 18.2 – 67.1 | [13.85, 50.25] | 8 | 4 |
| DiabetesPedigreeFunction | 768 | 0.078 – 2.42 | [−0.33, 1.20] | 29 | 11 |
| Age | 768 | 21 – 81 | [−1.5, 66.5] | 9 | 5 |

**Decision:** all outliers are retained, and each feature's decision is documented in notebook 01 (`dataset_metadata.json`). Extreme medical values can be genuine (for example, 2-hour insulin of 846 µU/mL, BMI of 67.1 kg/m², or 17 pregnancies), and removing them would bias the dataset. The suspicious SkinThickness value of 99 mm cannot be proven to be an error. Robust choices (median imputation, tree models, regularisation) limit the influence of outliers.

---

## Chapter 5 — Data Preprocessing

### 5.1 Pipeline

Each model uses a scikit-learn `Pipeline`, so every learned statistic is refitted on each training fold:

```
ZeroAsMissing(Glucose, BloodPressure, SkinThickness, Insulin, BMI)   # stateless: 0 -> NaN
  -> SimpleImputer(strategy="median")                                 # medians learned on training data only
  -> StandardScaler()                                                 # LR, KNN, SVM only
  -> estimator
```

`ZeroAsMissing` is a custom transformer (`training/preprocessing.py`). It learns nothing from the data and never touches Pregnancies. Because the imputer and scaler are pipeline steps, `GridSearchCV`, `cross_validate`, and `CalibratedClassifierCV` refit them inside every fold. The test set never contributes to a median, mean, or standard deviation.

### 5.2 Decisions and justification

| Issue | Decision | Justification |
|---|---|---|
| Invalid zeros | NaN followed by median imputation | Medians are robust to the skewed, outlier-heavy distributions |
| Legitimate zeros (Pregnancies) | Unchanged | Valid value |
| Duplicates | None found, no records removed | Section 3.1 |
| Outliers | Retained | Section 4.6 |
| Scaling | `StandardScaler` for LR, KNN, and SVM. **Evaluated** for trees: Decision Tree CV ROC-AUC 0.7512 unscaled vs. 0.7493 scaled; Random Forest 0.8224 vs. 0.8220 | Trees are invariant to monotone rescaling, so the tiny differences come only from tie-breaking. Scaling is omitted for trees |
| Class imbalance | Stratified split and CV; `class_weight` / `scale_pos_weight` tuned as hyperparameters; SMOTE and undersampling studied in Experiment A, *inside* training folds only | Avoids leakage |
| Split | 80:20 stratified, seed 42: 614 training records (214 positive), 154 test records (54 positive) | Persisted to `results/split.json` and reused by every notebook |

### 5.3 Leakage prevention evidence and learned preprocessing parameters

Notebook 01 prints the imputation medians learned on the training split (n = 614) next to the full-data medians (which are not used). This confirms that the stored statistics come strictly from training data. Notice how BMI (32.40 vs. 32.30) and DiabetesPedigreeFunction (0.3825 vs. 0.3725) differ slightly between the training split and the full cohort. Similarly, `StandardScaler` statistics (for LR, KNN, and SVM) are fitted exclusively on the imputed training data.

| Feature | Train Imputation Median | Full-Data Median (unused) | Train Scaler Mean (μ) | Train Scaler SD (σ) | API Accepted Range (`chopper.yaml`) |
|---|---|---|---|---|---|
| Pregnancies | 3.000 | 3.000 | 3.819 | 3.311 | [0, 20] (integer) |
| Glucose | 117.000 | 117.000 | 121.671 | 29.979 | [0, 300] (0 = not measured) |
| BloodPressure | 72.000 | 72.000 | 72.140 | 12.265 | [0, 200] (0 = not measured) |
| SkinThickness | 29.000 | 29.000 | 29.042 | 8.885 | [0, 100] (0 = not measured) |
| Insulin | 125.000 | 125.000 | 137.705 | 78.701 | [0, 1000] (0 = not measured) |
| BMI | 32.400 | 32.300 | 32.448 | 6.819 | [0, 80] (0 = not measured) |
| DiabetesPedigreeFunction | 0.3825 | 0.3725 | 0.477 | 0.330 | [0.0, 3.0] |
| Age | 29.000 | 29.000 | 33.366 | 11.824 | [18, 120] (integer) |

The test set was evaluated once per model, after tuning, calibration, and threshold choices were fixed. The comparison notebook selects the final model using only validation evidence (Section 7.6).

---

## Chapter 6 — Mathematical Background

All calculations in this chapter are worked by hand, using the first five records of the Pima file:

| Row | Pregnancies | Glucose | BloodPressure | SkinThickness | Insulin | BMI | DPF | Age | Outcome |
|---|---|---|---|---|---|---|---|---|---|
| A | 6 | 148 | 72 | 35 | 0 | 33.6 | 0.627 | 50 | 1 |
| B | 1 | 85 | 66 | 29 | 0 | 26.6 | 0.351 | 31 | 0 |
| C | 8 | 183 | 64 | 0 | 0 | 23.3 | 0.672 | 32 | 1 |
| D | 1 | 89 | 66 | 23 | 94 | 28.1 | 0.167 | 21 | 0 |
| E | 0 | 137 | 40 | 35 | 168 | 43.1 | 2.288 | 33 | 1 |

### 6.1 Min–Max normalisation

$$x' = \frac{x - x_{\min}}{x_{\max} - x_{\min}}$$

Glucose for rows A–E: $x_{\min} = 85$ (B), $x_{\max} = 183$ (C), range $= 183 - 85 = 98$.

| Row | x | x − 85 | x' = (x − 85)/98 |
|---|---|---|---|
| A | 148 | 63 | 63/98 = **0.6429** |
| B | 85 | 0 | **0.0000** |
| C | 183 | 98 | **1.0000** |
| D | 89 | 4 | 4/98 = **0.0408** |
| E | 137 | 52 | 52/98 = **0.5306** |

### 6.2 Z-score standardisation

$$z = \frac{x-\mu}{\sigma},\qquad \mu=\frac{1}{n}\sum x_i,\qquad \sigma=\sqrt{\frac{1}{n}\sum (x_i-\mu)^2}$$

Mean: $\mu = (148 + 85 + 183 + 89 + 137)/5 = 642/5 = 128.4$.

| Row | x | x − μ | (x − μ)² |
|---|---|---|---|
| A | 148 | 19.6 | 384.16 |
| B | 85 | −43.4 | 1883.56 |
| C | 183 | 54.6 | 2981.16 |
| D | 89 | −39.4 | 1552.36 |
| E | 137 | 8.6 | 73.96 |
| Σ | | 0.0 | 6875.20 |

$\sigma^2 = 6875.20/5 = 1375.04$, so $\sigma = \sqrt{1375.04} = 37.0815$.

| Row | z = (x − 128.4)/37.0815 |
|---|---|
| A | 19.6/37.0815 = **0.5286** |
| B | −43.4/37.0815 = **−1.1704** |
| C | 54.6/37.0815 = **1.4724** |
| D | −39.4/37.0815 = **−1.0625** |
| E | 8.6/37.0815 = **0.2319** |

The z-scores sum to 0, as they must. (CHOPPER's `StandardScaler` uses the population standard deviation and the training-fold mean.)

### 6.3 Logistic regression — log-odds

For the hand calculation we use a two-feature logistic regression (Glucose, BMI) fitted to CHOPPER's training split. The coefficients are rounded to three significant figures: $\beta_0 = -9.080$, $\beta_{G} = 0.0417$, $\beta_{B} = 0.0977$. (The deployed model uses all eight standardised features; this smaller model makes hand computation feasible.)

$$z = \log\frac{p}{1-p} = \beta_0 + \beta_G\cdot\text{Glucose} + \beta_B\cdot\text{BMI}$$

| Row | β_G·Glucose | β_B·BMI | z = −9.080 + … |
|---|---|---|---|
| A | 0.0417 × 148 = 6.1716 | 0.0977 × 33.6 = 3.2827 | −9.080 + 6.1716 + 3.2827 = **0.3743** |
| B | 0.0417 × 85 = 3.5445 | 0.0977 × 26.6 = 2.5988 | **−2.9367** |
| C | 0.0417 × 183 = 7.6311 | 0.0977 × 23.3 = 2.2764 | **0.8275** |
| D | 0.0417 × 89 = 3.7113 | 0.0977 × 28.1 = 2.7454 | **−2.6233** |
| E | 0.0417 × 137 = 5.7129 | 0.0977 × 43.1 = 4.2109 | **0.8438** |

Interpretation: each additional 1 mg/dL of glucose adds 0.0417 to the log-odds, which multiplies the odds by $e^{0.0417} = 1.0426$ when BMI is held fixed. This describes an association learned by the model, not a causal effect.

### 6.4 Logistic regression — sigmoid probability for five observations

$$p = \sigma(z) = \frac{1}{1+e^{-z}}$$

| Row | z | e^{−z} | 1 + e^{−z} | p | ŷ (t = 0.5) | Actual |
|---|---|---|---|---|---|---|
| A | 0.3743 | 0.6878 | 1.6878 | **0.5925** | 1 | 1 ✓ |
| B | −2.9367 | 18.853 | 19.853 | **0.0504** | 0 | 0 ✓ |
| C | 0.8275 | 0.4371 | 1.4371 | **0.6958** | 1 | 1 ✓ |
| D | −2.6233 | 13.782 | 14.782 | **0.0677** | 0 | 0 ✓ |
| E | 0.8438 | 0.4301 | 1.4301 | **0.6993** | 1 | 1 ✓ |

Example for row B: $e^{2.9367} = e^{3}\cdot e^{-0.0633} = 20.0855 \times 0.9387 = 18.853$, so $p = 1/19.853 = 0.0504$.

### 6.5 KNN — Euclidean distance

$$d(\mathbf{q},\mathbf{x}) = \sqrt{\sum_j (q_j - x_j)^2}$$

Query patient $\mathbf{q}$ = (Glucose 140, BMI 35). Training points A–E, K = 3:

| Row | ΔGlucose | ΔBMI | Δ² sum | d | Class |
|---|---|---|---|---|---|
| A | 148 − 140 = 8 | 33.6 − 35 = −1.4 | 64 + 1.96 = 65.96 | **8.1216** | 1 |
| B | −55 | −8.4 | 3025 + 70.56 = 3095.56 | **55.6378** | 0 |
| C | 43 | −11.7 | 1849 + 136.89 = 1985.89 | **44.5633** | 1 |
| D | −51 | −6.9 | 2601 + 47.61 = 2648.61 | **51.4646** | 0 |
| E | −3 | 8.1 | 9 + 65.61 = 74.61 | **8.6377** | 1 |

The three nearest neighbours are A (8.12), E (8.64), and C (44.56), all of class 1. The vote is 3 : 0, so the prediction is **class 1**. Note that glucose differences (tens of mg/dL) dominate BMI differences (a few kg/m²). This is why CHOPPER standardises features before KNN.

### 6.6 Decision tree — entropy

$$H(S) = -\sum_k p_k \log_2 p_k$$

Root node = CHOPPER training split: n = 614, with 214 positive ($p_1 = 214/614 = 0.34853$) and 400 negative ($p_0 = 0.65147$).

* $\log_2 0.34853 = \ln 0.34853 / \ln 2 = -1.05402/0.693147 = -1.52064$
* $\log_2 0.65147 = -0.42852/0.693147 = -0.61822$
* $H = 0.34853 \times 1.52064 + 0.65147 \times 0.61822 = 0.52999 + 0.40275 =$ **0.9327 bits**

Candidate split: **Glucose ≤ 127.5 mg/dL** (counts from the training split):

* Left: 389 patients, 73 positive → $p_1 = 0.18766$, $p_0 = 0.81234$
  $H_L = 0.18766\times2.41381 + 0.81234\times0.29985 = 0.45298 + 0.24358 =$ **0.6966**
* Right: 225 patients, 141 positive → $p_1 = 0.62667$, $p_0 = 0.37333$
  $H_R = 0.62667\times0.67422 + 0.37333\times1.42147 = 0.42251 + 0.53068 =$ **0.9532**

### 6.7 Information gain

$$IG = H(S) - \frac{|S_L|}{|S|}H(S_L) - \frac{|S_R|}{|S|}H(S_R)$$

$IG = 0.9327 - \frac{389}{614}(0.6966) - \frac{225}{614}(0.9532) = 0.9327 - 0.63355\times0.6966 - 0.36645\times0.9532$
$= 0.9327 - 0.4413 - 0.3493 =$ **0.1421 bits**

The split removes about 15% of the uncertainty about the class.

### 6.8 Gini impurity

$$G(S) = 1 - \sum_k p_k^2$$

* Root: $G = 1 - (0.34853^2 + 0.65147^2) = 1 - (0.12147 + 0.42441) =$ **0.4541**
* Left: $G_L = 1 - (0.18766^2 + 0.81234^2) = 1 - (0.03522 + 0.65990) =$ **0.3049**
* Right: $G_R = 1 - (0.62667^2 + 0.37333^2) = 1 - (0.39271 + 0.13938) =$ **0.4679**
* Weighted child impurity $= 0.63355 \times 0.3049 + 0.36645 \times 0.4679 = 0.1932 + 0.1715 = 0.3646$
* Gini decrease $= 0.4541 - 0.3646 =$ **0.0895**

### 6.9 Random Forest — majority voting across three trees

Suppose three trees in a forest evaluate one patient:

| Tree | P(class 1) in the leaf | Vote at 0.5 |
|---|---|---|
| T1 | 0.70 | 1 |
| T2 | 0.40 | 0 |
| T3 | 0.60 | 1 |

* **Hard (majority) voting:** votes for class 1 = 2, for class 0 = 1, so the prediction is **class 1** (2/3 majority).
* **Soft voting** (what scikit-learn's `RandomForestClassifier.predict_proba` does): $\bar p = (0.70 + 0.40 + 0.60)/3 = 1.70/3 =$ **0.5667**, so class 1 at t = 0.5. Soft voting keeps a probability that can then be calibrated and thresholded.

### 6.10 Classification metrics

The selected model (Random Forest) has the following confusion matrix on the 154-patient test set, at its training-selected threshold of 0.24: **TP = 47, FN = 7, FP = 36, TN = 64**.

* **Accuracy** $= \frac{TP+TN}{TP+TN+FP+FN} = \frac{47+64}{154} = \frac{111}{154} =$ **0.7208**
* **Precision** $= \frac{TP}{TP+FP} = \frac{47}{47+36} = \frac{47}{83} =$ **0.5663**
* **Recall (sensitivity)** $= \frac{TP}{TP+FN} = \frac{47}{47+7} = \frac{47}{54} =$ **0.8704**
* **F1-score** $= \frac{2\cdot P\cdot R}{P+R} = \frac{2TP}{2TP+FP+FN} = \frac{94}{94+36+7} = \frac{94}{137} =$ **0.6861**
* (Specificity $= \frac{TN}{TN+FP} = \frac{64}{100} = 0.6400$.)

These hand results agree with the values computed by the evaluation code (Chapter 9).

---

## Chapter 7 — Methodology

### 7.1 System architecture

```mermaid
flowchart LR
    U[User / Browser] -->|HTTPS| FE[Angular SPA<br/>nginx :8081]
    FE -->|/api/* same-origin proxy| BE[Spring Boot backend<br/>API gateway :8080]
    BE -->|HTTP JSON, timeouts| ML[FastAPI ML service :8000]
    BE -->|JPA / Flyway| DB[(PostgreSQL 16)]
    ML -->|joblib load at start-up| ART[(Model artifacts<br/>artifacts/*/model.joblib)]
    ML -->|read| RES[(results/*.json<br/>graphs/*.png)]
    NB[Jupyter notebooks 01-12] -->|train / evaluate / explain| ART
    NB --> RES
    CSV[(diabetes.csv<br/>local, configurable)] --> NB
```

```
 Offline (training)                                 Online (inference)
 ------------------                                 ------------------
 diabetes.csv -> 01 EDA/split -> 02..07 models      Browser -> Angular -> nginx -> Spring Boot -+-> FastAPI -> model.joblib
                                  |                                                       |            (predict + SHAP)
                                  +-> artifacts/, results/, graphs/  <---------------------+            
                 08 comparison -> model_selection.json                                     +-> PostgreSQL (catalog,
                 09..12 experiments                                                             metrics, history)
```

| Component | Responsibility |
|---|---|
| **Angular frontend** | Seven pages (Dashboard, Prediction, Model Comparison, Explainable AI, Dataset Explorer, Experiments, Model Information). Reactive Forms validation, loading and error states, Chart.js charts, SHAP waterfall. It never talks to Python directly. |
| **Spring Boot backend** | The single public API. It validates requests (Bean Validation), calls the ML service through a `RestClient` with connect/read timeouts, translates failures into RFC 7807 problem responses (503 when ML is down), persists prediction history and the model/experiment catalog, and exposes OpenAPI/Swagger, Actuator health (including an ML-service health indicator), and HTTP-Basic-protected admin operations. |
| **Python ML service** | Loads the trained artifacts once at start-up and serves `/api/v1/predict`, `/predict/batch`, `/models`, `/models/{name}/metrics`, `/models/compare`, `/explain/{name}`, `/dataset/summary`, `/dataset/graphs`, `/experiments`, and `/health`. Model names are restricted to the registry, so arbitrary paths and code are rejected. |
| **PostgreSQL** | Tables `ml_model`, `model_version`, `model_metric`, `experiment`, `experiment_result`, `dataset_metadata`, and `prediction_record`, created by Flyway migration `database/migrations/V1__initial_schema.sql`. Model binaries are **not** stored in the database. Raw health inputs are stored only if `PREDICTION_STORE_INPUTS=true` (off by default). |

### 7.2 Dataset processing

The CSV is loaded and validated, invalid zeros are quantified, EDA is performed, and the 80:20 stratified split is persisted together with the dataset's SHA-256 (notebook 01). Every model notebook reloads exactly this split and checks the hash.

### 7.3 Model training (notebooks 02–07, identical protocol)

1. Build `Pipeline(ZeroAsMissing → median imputer → [scaler] → estimator)`.
2. Tune hyperparameters with 5-fold `StratifiedKFold(shuffle=True, random_state=42)` on the training set, with refit metric **ROC-AUC** (threshold-independent).
   * LR: `GridSearchCV`, 112 candidates (C in 10⁻³…10², L1/L2/elastic-net/none, class weight).
   * KNN: `GridSearchCV`, 300 candidates (K = 1…50 × 3 metrics × 2 weighting schemes).
   * DT: `GridSearchCV`, 1,000 candidates (criterion, depth, min split, min leaf, class weight).
   * RF: `RandomizedSearchCV`, 80 of 1,620 configurations.
   * XGBoost: `RandomizedSearchCV`, 120 configurations (learning rate, n_estimators, depth, subsample, colsample, min child weight, λ, scale_pos_weight).
   * SVM: `GridSearchCV`, 122 candidates (linear and RBF, C, γ, class weight).
3. Run 5-fold CV on the tuned configuration (all mandatory metrics, training-fold and validation-fold scores).
4. Calibrate and set the threshold (Section 7.5).
5. Fit on the full training set, evaluate once on the test set, run overfitting analysis, generate a learning curve, and apply SHAP and LIME.
6. Save the artifact (`model.joblib` + `metadata.json`) and the results (`metrics.json`, `tuning_results.csv`, OOF and test predictions, SHAP values).

### 7.4 Model evaluation

Metrics: accuracy, precision, recall, specificity, F1, ROC-AUC, PR-AUC, Brier score, log-loss, confusion matrix, and CV mean ± SD. Training, cross-validation, and test results are reported side by side. The train–test ROC-AUC gap is classified as little (≤ 0.05), moderate (0.05–0.10), or substantial (> 0.10) overfitting, and a learning curve accompanies it. Test-set uncertainty is quantified with 2,000 stratified bootstrap resamples (Efron & Tibshirani, 1993).

### 7.5 Probability calibration and threshold optimisation

For each model, three probability sources are compared on **out-of-fold (OOF) training predictions** from the same outer 5-fold CV:

* raw model probabilities;
* sigmoid / Platt scaling (Platt, 1999);
* isotonic regression (Zadrozny & Elkan, 2002).

Calibrators are fitted on inner folds within each outer training fold. The method with the lowest OOF Brier score is deployed. Expected Calibration Error uses **10 equal-width bins**: $ECE=\sum_b \frac{n_b}{N}\lvert \bar y_b - \bar p_b\rvert$.

**Threshold rule:** the highest threshold whose OOF recall is at least 0.85, i.e. maximum specificity subject to a sensitivity floor. An F2-maximising objective was evaluated first, but it chose degenerate thresholds (for example, 0.12 for LR, flagging about 70% of patients). The recall-floor rule was adopted as more defensible, and the objective is configurable. The test set is never used.

### 7.6 Model selection strategy (validation-only)

$$\text{Composite} = 0.30\,\text{ROC-AUC}_{cv} + 0.20\,\text{Recall}_{oof} + 0.15\,F1_{oof} + 0.10\,\text{Precision}_{oof} + 0.10\,\text{PR-AUC}_{cv} + 0.15\,(1-\text{Brier}_{oof})$$

Raw scores are used rather than min–max normalised ones, so negligible differences are not inflated. Accuracy is excluded. A sensitivity analysis repeats the ranking under four alternative weightings.

### 7.7 Inference and explainability workflow

`POST /api/predictions` (Spring) is validated and forwarded to `POST /api/v1/predict` (FastAPI). The service then:

1. builds a DataFrame in the stored feature order;
2. obtains the deployed estimator's probability and compares it with the stored threshold;
3. computes SHAP values with the model-appropriate explainer:
   * Tree models: `TreeExplainer`, interventional, probability space.
   * LR: `LinearExplainer`, log-odds space.
   * KNN and SVM: exact Shapley values over all 2⁸ coalitions, probability space.
   The background is 100 training patients.
4. returns the predicted class, probability, threshold, calibration method, which zeros were treated as missing, top contributions, a text explanation generated only from the SHAP values, and the disclaimer.

Spring persists a minimal record (model, version, class, probability, threshold, and the top 3 feature names) and returns the result to Angular. Training never happens at request time.

---

## Chapter 8 — Implementation

### 8.1 Repository structure

```
chopper/
  frontend/            Angular 22 app (Vitest unit tests, Playwright e2e)
  backend/             Spring Boot 4.1 (Java 21) — controller/service/dto/client/entity/repository/config/security/exception
  ml-service/
    app/               FastAPI inference service
    training/          shared library: config, data, preprocessing, evaluation, explain, artifacts, plots, workflow
    notebooks/         01–12 executed notebooks (generated by scripts/build_notebooks.py, run by scripts/run_notebooks.py)
    artifacts/         <model>/model.joblib + metadata.json
    graphs/            mandatory/, eda/, comparison/, experiments/, <model>/
    results/           split.json, dataset_metadata.json, <model>/metrics.json, comparison.json, model_selection.json, experiments/
    tests/             pytest suite
    config/chopper.yaml
  database/migrations/ Flyway SQL (packaged into the backend jar)
  report/  docs/  docker-compose.yml  README.md
```

### 8.2 Technology versions (as built and tested)

| Layer | Versions |
|---|---|
| ML | Python 3.11.9, NumPy 2.1.3, pandas 2.2.3, SciPy 1.15.3, scikit-learn 1.6.1, imbalanced-learn 0.13.0, XGBoost 2.1.4, SHAP 0.47.2, LIME 0.2.0.1, Matplotlib 3.10.1, seaborn 0.13.2, joblib 1.4.2 |
| ML service | FastAPI 0.115.12, Uvicorn 0.34, Pydantic 2.10.6 |
| Backend | Java 21, Spring Boot 4.1.3 (Web MVC, Validation, Data JPA / Hibernate 7.4, Security, Actuator, Flyway, RestClient), springdoc-openapi 3.1.1, PostgreSQL 16 |
| Frontend | Angular 22.3, TypeScript 6.0, Chart.js 4, Vitest 5, Playwright 1.65 |
| Infra | Docker 29.8, Docker Compose v5.5 |

SciPy is pinned to 1.15.3 because a compiled module of SciPy 1.14.1 was blocked by Windows Application Control on the development machine.

### 8.3 Key implementation details

* **Artifacts.** Each `model.joblib` bundle contains the tuned uncalibrated pipeline (used for SHAP and LIME), the deployed estimator (calibrated if selected), a 100-row background sample, and metadata. The metadata records the feature order, model name and version (`1.0.0`), dataset ID and SHA-256, seed, hyperparameters, decision threshold, calibration method, metrics, training timestamp, and dependency versions. Every notebook reloads its artifact and asserts that it reproduces the test probabilities exactly.
* **Explainability correctness.** SHAP additivity (`base_value + Σ SHAP = explained_output`) is checked in every notebook and in `tests/test_artifacts.py`. Maximum absolute additivity errors across the test set were: LR `8.88×10⁻¹⁶` (`LinearExplainer`, log-odds space), KNN `1.11×10⁻¹⁵` (`ExactExplainer`, probability space), SVM `2.11×10⁻¹⁵` (`ExactExplainer`, probability space), Decision Tree `3.53×10⁻⁸` (`TreeExplainer`), XGBoost `1.12×10⁻⁷` (`TreeExplainer`), and Random Forest `4.74×10⁻³` (`TreeExplainer`, interventional over 100-row background).
* **Security, validation, and error handling.**
  * Inputs are validated twice: Spring Bean Validation (`PatientFeatures.java` with Jakarta constraints) and FastAPI Pydantic (`schemas.py` with `extra="forbid"` and ranges loaded from `chopper.yaml`).
  * Model names must match `MODEL_NAME_PATTERN` (`^[a-z_]{1,64}$`) in Spring Boot and `Literal[tuple(MODEL_SPECS)]` in FastAPI. Graph paths are validated against path traversal (`..`).
  * Admin endpoints (`/api/admin/sync`, `DELETE /api/admin/predictions`) require HTTP Basic (`ROLE_ADMIN`).
  * `MlServiceClient` applies configurable connect/read timeouts (defaults 3 s / 30 s) and `GlobalExceptionHandler` translates failures into RFC 7807 `ProblemDetail` responses: ML unreachable → `503`, ML `422` → `400` (detail preserved), ML `404` → `404`, AI rate limit exceeded → `429`, other ML errors → `502`.
* **Catalog sync.** After start-up, `CatalogSyncRunner` and `ModelCatalogService` synchronise models, versions, per-split metrics (`cv`, `validation_oof`, `test`, `test_default`), experiments, and dataset metadata from the ML service into PostgreSQL, retrying in the background. Metrics are upserted in place, so re-syncing is idempotent; this was verified by `ModelCatalogSyncIntegrationTest` on Testcontainers PostgreSQL 16.
* **No hard-coded metrics.** The dashboard, comparison, dataset, experiment, and model pages render data from PostgreSQL or the ML service's JSON/PNG results.

### 8.4 API contracts and database schema

**Public API (Spring Boot Gateway, `:8080`) & Internal ML API (FastAPI, `:8000`):**

| Public Endpoint (Spring Boot) | Internal ML Endpoint | Purpose & Key Contract Details |
|---|---|---|
| `POST /api/predictions` | `POST /api/v1/predict` | Single-patient prediction (`{model?, features{8}, topK? [1..8]}`). Persists record and returns probability, threshold, class, SHAP contributions, and disclaimer. |
| `POST /api/predictions/batch` | `POST /api/v1/predict/batch` | Batch scoring for `1..500` patient records with optional `includeExplanations`. |
| `GET /api/predictions` · `/{id}` | — | Paginated prediction history (`page >= 0`, `size` 1..100), newest first. |
| `GET /api/models` · `/{name}` | `GET /api/v1/models` | Model catalog from PostgreSQL (`ml_model` + `model_version` + `model_metric`). |
| `GET /api/models/compare` | `GET /api/v1/models/compare` | Full `comparison.json` and `model_selection.json` from notebook 08. |
| `GET /api/models/{name}/metrics` | `GET /api/v1/models/{name}/metrics` | CV, OOF, test, calibration, threshold, and overfitting metrics for one model. |
| `GET /api/explain/{name}` | `GET /api/v1/explain/{name}` | Global & local SHAP, LIME, model-specific importances/coefficients, and graph URLs. |
| `GET /api/dataset/summary` · `/graphs` | `GET /api/v1/dataset/summary` · `/graphs` | Pima metadata, 12 mandatory graphs with observations, and additional EDA/comparison PNGs. |
| `GET /api/graphs/**` | `GET /graphs/**` (StaticFiles) | Path-validated PNG proxy with `Cache-Control: max-age=1h`. |
| `GET /api/experiments` · `/{key}` | `GET /api/v1/experiments` · `/{key}` | Summary and full data for Experiments A–D (`class_imbalance`, `feature_selection`, `robustness`, `cdc_dataset`). |
| `GET /api/insights/ai/status` · `POST /api/insights/ai` | `POST /api/v1/predict` (`top_k=8`) | Optional Gemini/Grok or built-in rule-based plain-language explanation and healthy habits (rate-limited via `AI_REQUESTS_PER_MINUTE`). |
| `GET /api/system/status` · `/actuator/health` | `GET /health` | Live status of backend, ML service (`MlServiceHealthIndicator`), and PostgreSQL. |
| `POST /api/admin/sync` · `DELETE /api/admin/predictions` | `GET /api/v1/models`, `/experiments`, `/dataset/summary` | HTTP Basic (`ROLE_ADMIN`) idempotent catalog re-sync and prediction history purge. |

**PostgreSQL Schema (Flyway `database/migrations/V1__initial_schema.sql`):**

| Table | Key Columns & Constraints | Purpose |
|---|---|---|
| `ml_model` | `name` (UNIQUE, `^[a-z_]+$`), `display_name`, `mandatory`, `explainer_kind`, `notebook`, timestamps | Registered algorithm definitions (6 rows) |
| `model_version` | `model_id` (FK), `version`, `decision_threshold` (`0 < t < 1`), `calibration_method` (`raw`/`sigmoid`/`isotonic`), `training_dataset_id`, `random_seed`, `hyperparameters` (`JSONB`), `dependencies` (`JSONB`), `is_default`, UNIQUE(`model_id`, `version`) | Trained model versions & config |
| `model_metric` | `model_version_id` (FK), `evaluation_split` (`cv`/`validation_oof`/`test`/`test_default`), `metric_name`, `metric_value`, `metric_std`, UNIQUE(`model_version_id`, `evaluation_split`, `metric_name`) | All stored metrics across splits (47 metrics per model) |
| `experiment` | `exp_key` (UNIQUE), `title`, `available`, `synced_at` | Research experiments A–D metadata |
| `experiment_result` | `experiment_id` (FK), `position` (`>= 0`), `finding` (`TEXT`), UNIQUE(`experiment_id`, `position`) | Computed findings per experiment |
| `dataset_metadata` | `dataset_id` (UNIQUE), `name`, `source`, `sha256` (`len=64`), `row_count > 0`, `column_count > 0`, `prevalence` (`0..1`), `class_counts` (`JSONB`) | Pima dataset identity & class balance |
| `prediction_record` | `created_at` (DESC index), `model_name` (indexed), `model_version`, `predicted_class` (`0`/`1`), `probability` (`0..1`), `threshold`, `top_features` (`JSONB`), `input_features` (`JSONB`, NULL by default) | Privacy-preserving inference audit log |

**Docker Compose Deployment (`docker-compose.yml`):**

| Service | Image / Build | Port | Healthcheck / Dependencies | Key Environment Variables |
|---|---|---|---|---|
| `postgres` | `postgres:16-alpine` | `5432:5432` | `pg_isready -U chopper -d chopper` (5 s interval) | `POSTGRES_DB`, `DB_USERNAME`, `DB_PASSWORD`, `pgdata` volume |
| `ml-service` | `./ml-service` (`chopper/ml-service:1.0.0`) | `8000:8000` | HTTP `/health` (bundled artifacts/results/graphs) | `MPLBACKEND=Agg` |
| `backend` | `backend/Dockerfile` (`chopper/backend:1.0.0`) | `8080:8080` | Depends on healthy `postgres` and `ml-service` | `DB_URL`, `ML_SERVICE_URL`, `ADMIN_*`, `PREDICTION_*`, `AI_PROVIDER`, `GEMINI_*`, `XAI_*` |
| `frontend` | `./frontend` (`chopper/frontend:1.0.0`) | `8081:80` | Depends on healthy `backend`; nginx `/api/*` proxy | Serves Angular 22 PWA with `no-cache` on `ngsw.json` & `index.html` |

### 8.5 User interface, Progressive Web App and AI explanation

* **Landing page (`/`).** A scroll-driven introduction (`landing.component.ts`) featuring a procedurally drawn glass pancreas (`organ-scene.ts`), cards with medical photography (`photos.ts`, credited in the footer), a live "What the models say" arc carousel built from `GET /api/models/compare`, and the educational medical disclaimer.
* **CRM-style application shell (`app.ts`, `app.routes.ts`).**
  * Eight lazy-loaded Angular routes: `/` (Landing), `/dashboard` (Overview), `/predict`, `/compare`, `/explain` (Analysis), and `/dataset`, `/experiments`, `/models` (Research).
  * A collapsible left sidebar (persisted in `localStorage` under `chopper.sidebar.collapsed`) groups pages with a live system-status card polling `/api/system/status` every 60 s.
  * A header carries the breadcrumb, a `Ctrl+K` / `Cmd+K` instant page search modal, and a system status pill.
  * Responsive behaviour: the sidebar becomes an icon rail below `1100 px` and an off-canvas drawer below `900 px`; a bottom tab bar appears below `720 px`.
* **Dashboard & Prediction workspace.** The dashboard displays KPI tiles for the selected model's test metrics, the validation-only leaderboard, and a test-set confusion matrix. In `/predict`, inputs are grouped into Laboratory, Body measurements, and Profile & history, with explicit "Not measured" toggles replacing the raw `0` convention. The result card presents a probability gauge with threshold marker, top-3 SHAP drivers, and three tabs: *Why (SHAP)*, *AI explanation & habits*, and *Details*.
* **AI explanation & safety filtering (`AiInsightService.java`, `AiInsightController.java`).**
  * Requests (`POST /api/insights/ai`) are rate-limited per client IP (sliding 60 s window, default `AI_REQUESTS_PER_MINUTE=10`).
  * The backend recomputes `ml.predict(...)` server-side (`top_k=8`) and sends **only structured measurements and SHAP contributions** (never user free text) to the configured LLM (`gemini` or `grok`), keeping API keys strictly on the server.
  * Every LLM JSON response is clipped (`summary <= 600` chars, `factors <= 4`, `habits` 3..6 items, `whenToSeeDoctor <= 400` chars) and screened against `AiInsightService.UNSAFE` regex, which blocks diagnosis claims, instructions to stop/change medicines, dosages (`mg`/`iu`/`units`), supplements, and herbal/natural "cures". Any unsafe or malformed response automatically falls back to the deterministic built-in explanation and 6 general healthy-habit items.
* **Progressive Web App (`ngsw-config.json`).**
  * Prefetches the app shell (`/index.html`, `/manifest.webmanifest`, JS/CSS bundles) and caches static icons/assets.
  * Five data cache groups: `live-status` (`freshness`, 1 h), `research-results` (`freshness`, 7 d), `research-graphs` (`performance`, 30 d, max 150 PNGs), `medical-photography` (`performance`, 30 d), and `web-fonts` (`performance`, 365 d).
  * Surfaces offline-status and `SwUpdate` version-ready reload banners automatically.

### 8.6 Automated tests

| Suite | Count | Files & Scope |
|---|---|---|
| Python (`pytest`) | 31 | `test_preprocessing.py` (6 tests: dataset shape, missing-CSV instructions, `ZeroAsMissing`, train-only medians, stratified disjoint split, scaled completeness), `test_evaluation.py` (3 tests: confusion counts, zero ECE, `min_recall` threshold), `test_artifacts.py` (14 tests: artifact reload & exact probability reproduction for all 6 models, SHAP additivity for all 6 models, unknown-artifact rejection, metadata consistency), `test_api.py` (8 tests: `/health`, default & all-6 predict, monotonic glucose sanity check, invalid inputs, path injection, batch, metrics/compare/explain/dataset/experiments). |
| Spring Boot (`JUnit 5`) | 48 | `PredictionControllerTest` (8), `InsightsAndAdminControllerTest` (7), `AiInsightControllerTest` (2), `PredictionServiceTest` (5), `AiInsightServiceTest` (9, including negation-aware safety checks and factor-name mapping), `MlServiceClientTest` (7), `LlmClientTest` (5, including Gemini retry and model fallback), `RepositoryTest` (4), and `ModelCatalogSyncIntegrationTest` (1 full-context test against PostgreSQL 16 via Testcontainers with Flyway schema). |
| Angular (`Vitest`) | 18 | `app.spec.ts` (2), `api.service.spec.ts` (4), `landing.component.spec.ts` (4), `predict.component.spec.ts` (8) covering form validation, range/integer checks, "Not measured" toggles, API error mapping, SHAP bars, AI tab loading, landing carousel, and app shell chrome. |
| End-to-end (`Playwright`, Edge) | 3 | Browser form → Spring Boot → FastAPI → LR prediction identical to direct ML output; invalid inputs blocked in UI and backend; 12 mandatory graphs served via backend. |

All 100 automated tests passed in the final verification run.

---

## Chapter 9 — Model Evaluation

### 9.1 Hyperparameter tuning results

| Model | Search | Best hyperparameters | Best CV ROC-AUC |
|---|---|---|---|
| Logistic Regression | Grid, 112 | elastic-net, l1_ratio = 0.75, C = 0.316, no class weight | 0.8453 |
| KNN | Grid, 300 | K = 46, Manhattan distance, distance weighting | 0.8285 |
| Decision Tree | Grid, 1,000 | Gini, max_depth = 6, min_samples_leaf = 20, min_samples_split = 2, balanced | 0.8197 |
| Random Forest | Random, 80 | 100 trees, max_depth = 5, max_features = 0.5, min_samples_leaf = 1, min_samples_split = 2 | 0.8410 |
| XGBoost | Random, 120 | 100 trees, learning_rate = 0.02, max_depth = 3, subsample = 0.6, colsample = 0.6, min_child_weight = 10, λ = 1, scale_pos_weight = 1.869 | 0.8373 |
| SVM | Grid, 122 | RBF, C = 10, γ = 0.003, balanced | 0.8479 |

Model-specific findings:

* LR's elastic-net penalty drove the BloodPressure coefficient to exactly 0.
* For KNN, Manhattan distance with distance weighting was the best metric/weighting combination (best CV ROC-AUC 0.8285), and Chebyshev distance was the worst (0.819–0.822).
* Gini (0.8197) slightly beat entropy (0.8163).
* The SVM's linear and RBF kernels were practically tied (0.8476 vs. 0.8479).

KNN's K-curve (Graph 9) shows the classic overfitting at small K:

![Graph 9](../ml-service/graphs/mandatory/graph_09_knn_k_vs_cv_score.png)

* K = 1 gives a validation ROC-AUC of only 0.675 against 1.000 on the training folds.
* Validation ROC-AUC peaks at K = 46 (0.828 ± 0.054). Values within 0.005 of the peak span K = 32–50, so the choice is not sensitive to the exact K.
* The fold-to-fold SD (~0.053) is comparable to the differences between neighbouring K values.

### 9.2 Cross-validation results (5-fold, training set, threshold 0.5)

| Model | Accuracy | Precision | Recall | Specificity | F1 | ROC-AUC | PR-AUC | Brier |
|---|---|---|---|---|---|---|---|---|
| LR | 0.792 ± 0.032 | 0.765 ± 0.058 | 0.584 ± 0.074 | 0.903 ± 0.031 | 0.660 ± 0.056 | 0.845 ± 0.051 | 0.753 ± 0.086 | 0.152 ± 0.025 |
| KNN | 0.759 ± 0.034 | 0.744 ± 0.075 | 0.477 ± 0.076 | 0.910 ± 0.034 | 0.578 ± 0.066 | 0.828 ± 0.054 | 0.717 ± 0.085 | 0.164 ± 0.018 |
| DT | 0.757 ± 0.029 | 0.636 ± 0.045 | 0.734 ± 0.105 | 0.770 ± 0.063 | 0.676 ± 0.046 | 0.820 ± 0.046 | 0.703 ± 0.056 | 0.175 ± 0.026 |
| RF | 0.775 ± 0.040 | 0.722 ± 0.075 | 0.589 ± 0.069 | 0.875 ± 0.047 | 0.646 ± 0.058 | 0.841 ± 0.045 | 0.757 ± 0.062 | 0.153 ± 0.021 |
| XGBoost | 0.757 ± 0.042 | 0.629 ± 0.048 | 0.748 ± 0.119 | 0.762 ± 0.051 | 0.680 ± 0.063 | 0.837 ± 0.043 | 0.735 ± 0.081 | 0.170 ± 0.014 |
| SVM | 0.756 ± 0.032 | 0.633 ± 0.041 | 0.715 ± 0.099 | 0.778 ± 0.041 | 0.669 ± 0.053 | 0.848 ± 0.051 | 0.746 ± 0.093 | 0.153 ± 0.024 |

At the default threshold of 0.5, models without class weighting (LR, KNN, RF) have low recall (0.48–0.59). This motivates the threshold optimisation.

### 9.3 Calibration analysis (OOF training predictions)

| Model | Raw Brier / ECE | Sigmoid Brier / ECE | Isotonic Brier / ECE | Deployed | Test ECE |
|---|---|---|---|---|---|
| LR | **0.1518** / 0.044 | 0.1520 / 0.043 | 0.1535 / 0.032 | raw | 0.119 |
| KNN | 0.1639 / 0.055 | **0.1598** / 0.042 | 0.1617 / 0.049 | sigmoid | 0.079 |
| DT | 0.1755 / 0.112 | 0.1594 / 0.052 | **0.1583** / 0.032 | isotonic | 0.067 |
| RF | **0.1532** / 0.030 | 0.1562 / 0.044 | 0.1554 / 0.058 | raw | 0.034 |
| XGBoost | 0.1701 / 0.116 | **0.1548** / 0.033 | 0.1563 / 0.052 | sigmoid | 0.068 |
| SVM | 0.1534 / 0.027 | **0.1524** / 0.031 | 0.1549 / 0.041 | sigmoid | 0.094 |

* Calibration helped most where raw probabilities were distorted. The class-balanced Decision Tree improved its Brier score from 0.1755 to 0.1583 with isotonic regression. XGBoost with `scale_pos_weight` improved from 0.1701 to 0.1548 with sigmoid scaling: class weighting inflates positive probabilities, and calibration corrects this.
* For LR and RF, raw probabilities were already the best-calibrated option.
* The Random Forest has the lowest test ECE (0.034).

![Calibration, XGBoost](../ml-service/graphs/xgboost/calibration_threshold.png)

### 9.4 Threshold selection

| Model | Threshold | OOF recall | OOF specificity | OOF precision |
|---|---|---|---|---|
| LR | 0.22 | 0.864 | 0.588 | 0.529 |
| KNN | 0.25 | 0.850 | 0.623 | 0.547 |
| DT | 0.27 | 0.850 | 0.650 | 0.565 |
| RF | 0.24 | 0.860 | 0.635 | 0.558 |
| XGBoost | 0.22 | 0.850 | 0.613 | 0.540 |
| SVM | 0.24 | 0.860 | 0.613 | 0.543 |

### 9.5 Model comparison table — held-out test set (n = 154; 54 positive)

| Model | Thr | Accuracy | Precision | Recall | Specificity | F1 | ROC-AUC | PR-AUC | Brier | TP | FN | FP | TN |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| LR | 0.22 | 0.708 | 0.552 | **0.889** | 0.610 | 0.681 | 0.811 | 0.668 | 0.176 | 48 | 6 | 39 | 61 |
| KNN | 0.25 | 0.721 | 0.566 | 0.870 | 0.640 | 0.686 | 0.813 | **0.717** | 0.168 | 47 | 7 | 36 | 64 |
| DT | 0.27 | **0.734** | **0.582** | 0.852 | **0.670** | **0.692** | 0.815 | 0.666 | **0.164** | 46 | 8 | 33 | 67 |
| **RF (selected)** | 0.24 | 0.721 | 0.566 | 0.870 | 0.640 | 0.686 | 0.808 | 0.676 | 0.169 | 47 | 7 | 36 | 64 |
| XGBoost | 0.22 | 0.688 | 0.535 | 0.852 | 0.600 | 0.657 | **0.816** | 0.707 | 0.169 | 46 | 8 | 40 | 60 |
| SVM | 0.24 | 0.714 | 0.560 | 0.870 | 0.630 | 0.681 | 0.812 | 0.686 | 0.170 | 47 | 7 | 37 | 63 |

**Test-set baseline comparison at default threshold 0.50 (n = 154; 54 positive):**

| Model | Acc @0.5 | Prec @0.5 | Recall @0.5 | Spec @0.5 | F1 @0.5 | Log-loss | TP / FN / FP / TN (@0.5) |
|---|---|---|---|---|---|---|---|
| LR | 0.695 | 0.578 | 0.481 | 0.810 | 0.525 | 0.516 | 26 / 28 / 19 / 81 |
| KNN | 0.740 | 0.640 | 0.593 | 0.820 | 0.615 | 0.501 | 32 / 22 / 18 / 82 |
| DT | 0.714 | 0.609 | 0.519 | 0.820 | 0.560 | 0.494 | 28 / 26 / 18 / 82 |
| **RF (selected)** | **0.747** | **0.674** | 0.537 | **0.860** | 0.598 | 0.504 | 29 / 25 / 14 / 86 |
| XGBoost | 0.740 | 0.659 | 0.537 | 0.850 | 0.592 | 0.501 | 29 / 25 / 15 / 85 |
| SVM | 0.708 | 0.600 | 0.500 | 0.820 | 0.545 | 0.502 | 27 / 27 / 18 / 82 |

**Bootstrap 95% CIs of test ROC-AUC (2,000 stratified resamples):**

| Model | ROC-AUC | 95% CI |
|---|---|---|
| LR | 0.811 | 0.739–0.875 |
| KNN | 0.813 | 0.736–0.878 |
| DT | 0.815 | 0.736–0.881 |
| RF | 0.808 | 0.729–0.876 |
| XGBoost | 0.816 | 0.744–0.880 |
| SVM | 0.812 | 0.739–0.877 |

The intervals overlap almost completely.

### 9.6 Confusion matrices, ROC curves, precision–recall curves

![Graph 10](../ml-service/graphs/mandatory/graph_10_confusion_matrix.png)

* The Random Forest detects 47 of 54 diabetic test patients (recall 0.870) and misses 7. At the default threshold of 0.50 it would miss 25 (recall 0.537).
* The cost is 36 false positives among 100 non-diabetic patients (specificity 0.640, precision 0.566).
* Accuracy is 0.721, lower than at threshold 0.50 (0.747), because the operating point deliberately trades specificity for sensitivity.

![Confusion matrices for all six models](../ml-service/graphs/comparison/confusion_matrices_all.png)

![Graph 11](../ml-service/graphs/mandatory/graph_11_roc_curves.png)

* Test ROC-AUC of the four mandatory algorithms ranges from 0.808 (RF) to 0.815 (DT), a spread of only 0.007.
* The bootstrap CIs are about ±0.070 wide, so the algorithms are statistically indistinguishable on this test set.
* The curves cross, so no algorithm dominates at every false-positive rate.

![Graph 12](../ml-service/graphs/mandatory/graph_12_metrics_comparison.png)

* Recall is high for every mandatory model (0.85–0.89) because each threshold targeted ≥ 85% OOF recall, and the floor transferred to unseen data.
* Precision is the weakest metric (0.55–0.58): about 43% of positive predictions are false alarms, the expected cost of a sensitivity-first operating point at ~35% prevalence.
* Accuracy (0.71–0.73) and F1 (0.68–0.69) vary little.

![All models: ROC, PR, calibration](../ml-service/graphs/comparison/roc_pr_calibration_all.png)

### 9.7 Overfitting analysis

| Model | Train ROC-AUC (full fit) | CV ROC-AUC | Test ROC-AUC | Train − test | Assessment |
|---|---|---|---|---|---|
| LR | 0.850 | 0.845 | 0.811 | 0.040 | little |
| KNN | 1.000 | 0.828 | 0.813 | 0.187 | substantial (distance weighting memorises the training set) |
| DT | 0.898 | 0.820 | 0.815 | 0.083 | moderate |
| RF | 0.945 | 0.841 | 0.808 | 0.137 | substantial on the training-fit metric |
| XGBoost | 0.883 | 0.837 | 0.816 | 0.066 | moderate |
| SVM | 0.856 | 0.848 | 0.812 | 0.044 | little |

The train–test gap overstates the *practical* overfitting of KNN and RF. A distance-weighted KNN trivially scores 1.0 on its own training points, and a forest's training-set fit is optimistic by construction. What matters is that their **validation and test** performance is in line with the other models. The learning curves (`graphs/<model>/learning_curve.png`) show that the validation ROC-AUC of the flexible models still increases with training size (Decision Tree 0.728 → 0.821, Random Forest 0.802 → 0.842, XGBoost 0.785 → 0.838 from 20% to 100% of the training folds) and is only starting to flatten, while Logistic Regression is essentially flat (0.844–0.847). The flexible models would therefore benefit most from more data.

![CV distribution and overfitting](../ml-service/graphs/comparison/cv_and_overfitting.png)

![False positives vs false negatives across thresholds](../ml-service/graphs/comparison/fp_fn_comparison.png)

### 9.8 Per-model technical deep dives

#### 9.8.1 Logistic Regression (`02_logistic_regression.ipynb`)
* **Search & timing:** 112-candidate `GridSearchCV` in 21.7 s (`C = 0.3162`, `penalty = elasticnet`, `l1_ratio = 0.75`, `class_weight = None`; best CV ROC-AUC `0.8453`, fold range `0.7660–0.9177`).
* **Standardised log-odds coefficients (`intercept = −0.8562`):**

| Feature | Coefficient (per SD) | Odds ratio (per SD) | Train SD (original units) |
|---|---|---|---|
| Glucose | +1.1268 | 3.086 | 29.979 mg/dL |
| BMI | +0.6462 | 1.908 | 6.819 kg/m² |
| Pregnancies | +0.3478 | 1.416 | 3.311 count |
| DiabetesPedigreeFunction | +0.2051 | 1.228 | 0.330 |
| Age | +0.1284 | 1.137 | 11.824 years |
| Insulin | −0.0132 | 0.987 | 78.701 µU/mL |
| SkinThickness | +0.0110 | 1.011 | 8.885 mm |
| BloodPressure | **0.0000** | 1.000 | 12.265 mm Hg |

![Logistic Regression regularisation path and standardised coefficients](../ml-service/graphs/logistic_regression/coefficients.png)

#### 9.8.2 K-Nearest Neighbors (`03_knn.ipynb`)
* **Search & timing:** 300-candidate `GridSearchCV` in 37.8 s (`n_neighbors = 46`, `metric = manhattan`, `weights = distance`; best CV ROC-AUC `0.8285`, fold range `0.7596–0.9026`).
* **Distance metric × weighting comparison (best CV ROC-AUC per pair):** Manhattan + distance (`0.8285`) > Euclidean + distance (`0.8271`) > Manhattan + uniform (`0.8265`) > Euclidean + uniform (`0.8255`) > Chebyshev + distance (`0.8222`) > Chebyshev + uniform (`0.8187`).
* **Calibration:** Sigmoid calibration reduced OOF Brier from `0.1639` to `0.1598` and ECE from `0.0546` to `0.0423`.

![KNN learning curve](../ml-service/graphs/knn/learning_curve.png)

#### 9.8.3 Decision Tree (`04_decision_tree.ipynb`)
* **Search & timing:** 1,000-candidate `GridSearchCV` in 30.8 s (`criterion = gini`, `max_depth = 6`, `min_samples_leaf = 20`, `min_samples_split = 2`, `class_weight = balanced`; best CV ROC-AUC `0.8197`, fold range `0.7488–0.8850`).
* **Tree geometry & criterion check:** Final tree has depth `6` and `21` leaves. Across the grid, Gini reached a higher peak (`0.8197` vs. Entropy `0.8163`) though Entropy had a slightly higher grid mean (`0.7785` vs. `0.7690`).
* **MDI feature importance:** Glucose `52.7%`, BMI `18.1%`, Age `11.5%`, Insulin `6.9%`, DPF `6.5%`, Pregnancies `1.7%`, SkinThickness `1.4%`, BloodPressure `1.1%`.

![Decision Tree structure (depth 6, 21 leaves)](../ml-service/graphs/decision_tree/tree_structure.png)

#### 9.8.4 Random Forest — Selected Model (`05_random_forest.ipynb`)
* **Search & timing:** 80-candidate `RandomizedSearchCV` (from 1,620 space) in 43.1 s (`n_estimators = 100`, `max_depth = 5`, `max_features = 0.5`, `min_samples_leaf = 1`, `min_samples_split = 2`, `class_weight = None`; CV ROC-AUC `0.8410 ± 0.0450`, fold scores `[0.9023, 0.8506, 0.7724, 0.8119, 0.8676]`).
* **MDI feature importance:** Glucose `42.2%`, BMI `18.2%`, Age `12.5%`, DPF `8.0%`, Insulin `7.5%`, Pregnancies `5.0%`, SkinThickness `3.7%`, BloodPressure `3.0%`.
* **Learning curve (n = 98 → 491):** Train ROC-AUC `0.9998 → 0.9521`; validation ROC-AUC `0.8019 → 0.8417`.
* **Calibration & threshold:** Raw probabilities achieved the lowest OOF Brier (`0.1532`) and lowest test ECE (`0.034`) across all six models; threshold `0.24` yields 87.0% test recall and 64.0% specificity.

![Random Forest hyperparameter tuning effects](../ml-service/graphs/random_forest/tuning_effects.png)

![Random Forest held-out test evaluation (ROC, PR, confusion matrix)](../ml-service/graphs/random_forest/evaluation_test.png)

#### 9.8.5 XGBoost (`06_xgboost.ipynb`)
* **Search & timing:** 120-candidate `RandomizedSearchCV` in 14.3 s (`n_estimators = 100`, `learning_rate = 0.02`, `max_depth = 3`, `subsample = 0.6`, `colsample_bytree = 0.6`, `min_child_weight = 10`, `reg_lambda = 1.0`, `scale_pos_weight = 1.869`; CV ROC-AUC `0.8373 ± 0.0427`, fold range `0.7634–0.8884`).
* **Gain feature importance:** Glucose `24.6%`, BMI `16.9%`, Insulin `16.3%`, Age `11.4%`, Pregnancies `8.8%`, DPF `8.4%`, SkinThickness `7.7%`, BloodPressure `5.9%`. Notice how sub-sampling and shallow trees distribute gain more evenly onto Insulin and BMI than a single Decision Tree.
* **Calibration:** `scale_pos_weight = 1.869` inflated raw probabilities (OOF ECE `0.116`, Brier `0.1701`); sigmoid calibration repaired both (OOF ECE `0.033`, Brier `0.1548`).

![XGBoost held-out test evaluation](../ml-service/graphs/xgboost/evaluation_test.png)

#### 9.8.6 Support Vector Machine (`07_svm.ipynb`)
* **Search & timing:** 122-candidate `GridSearchCV` in 9.3 s (`kernel = rbf`, `C = 10`, `gamma = 0.003`, `class_weight = balanced`; CV ROC-AUC `0.8479 ± 0.0506`, fold range `0.7692–0.9265`).
* **Kernel comparison:** RBF (`0.8479`) and Linear (`0.8476`) were virtually tied because small `γ = 0.003` produces a smooth, nearly linear decision boundary in 8 standardised dimensions.
* **Calibration:** Sigmoid calibration lowered OOF Brier from `0.1534` to `0.1524`.

![SVM C × gamma tuning heatmap](../ml-service/graphs/svm/tuning_heatmap.png)

### 9.9 How to read every graph in CHOPPER

Each model notebook (02–07) saves the same set of figures to `ml-service/graphs/<model>/`, so any two models can be compared figure by figure. The table explains what each figure shows, how to read it, and what to look for. The examples below the table come from the selected Random Forest.

| Figure (file) | What it shows | How to read it | What to look for |
|---|---|---|---|
| Tuning plot (`tuning_*.png`) | Cross-validated ROC-AUC for each hyperparameter setting | Each point or cell is one configuration scored on the 5 validation folds | A broad plateau means the choice is stable; a sharp peak means sensitivity to that setting |
| Test evaluation (`evaluation_test.png`) | Confusion matrix, ROC curve and precision–recall curve on the 154 untouched test patients | Confusion matrix: rows are actual classes, columns are predictions at the selected threshold. ROC: higher and further left is better. PR: higher is better; the dashed line is the 35% prevalence baseline | How many diabetic patients are missed (bottom-left cell); area under each curve |
| Learning curve (`learning_curve.png`) | Training and validation ROC-AUC as the training set grows from 20% to 100% | A wide gap between the two lines means overfitting; a rising validation line means more data would still help | Whether the validation line has flattened |
| Calibration & threshold (`calibration_threshold.png`) | Left: predicted probability against observed frequency for the raw, sigmoid and isotonic variants. Right: recall, specificity and F1 against the decision threshold | Left: closer to the diagonal means more trustworthy probabilities (lower Brier and ECE). Right: the dashed line is the chosen threshold, the highest one that keeps out-of-fold recall at or above 0.85 | Which calibration was deployed; how much specificity the recall floor costs |
| Feature importance (`feature_importance.png` / `coefficients.png`) | Model-specific importance: impurity decrease for trees, gain for XGBoost, standardised coefficients for logistic regression | Longer bar means the model relied more on the feature | Agreement with the SHAP ranking |
| SHAP summary / beeswarm (`shap_summary.png`, `shap_beeswarm.png`) | One dot per test patient per feature, positioned by its SHAP value and coloured by the feature value (red high, blue low) | Dots right of zero pushed that patient towards the diabetic class. Red dots on the right mean high values raise the score | Monotone patterns (for example, high glucose consistently on the right) |
| SHAP bar (`shap_bar.png`) | Mean absolute SHAP value per feature over the test set | Global importance in the model's own output units (probability for trees, KNN and SVM; log-odds for logistic regression) | The ranking of features |
| SHAP waterfall (`shap_waterfall_*.png`) | One patient's prediction built up from the average model output E[f(x)] to the patient's output f(x) | Red bars add to the score, blue bars subtract; the bars sum exactly to f(x) | Which two or three measurements decided this patient |
| SHAP force (`shap_force.png`) | The same decomposition as a waterfall, drawn on one horizontal line | Features pushing right (red) meet features pushing left (blue) at the patient's output | A compact view for presentations |
| SHAP dependence (`shap_dependence_*.png`) | SHAP value of one feature plotted against its value, coloured by the strongest interacting feature | The shape of the curve is the effect the model learned; vertical spread at one x value shows interactions | Thresholds or steps (trees) versus smooth trends (linear models) |
| SHAP interactions (`shap_interactions.png`, tree models) | Mean absolute pairwise interaction values | Off-diagonal cells show feature pairs whose combined effect differs from the sum of their separate effects | Glucose × BMI and Glucose × Age are the strongest pairs |
| LIME (`lime_*.png`) | A local linear surrogate fitted around one patient, with rules such as "Glucose > 140" | Bars to the right raise the diabetic probability | Agreement with that patient's SHAP waterfall |

Worked examples for the selected Random Forest:

![Random Forest SHAP beeswarm on the 154 test patients: high glucose (red) consistently pushes the score up](../ml-service/graphs/random_forest/shap_beeswarm.png)

![Random Forest SHAP waterfall for a correctly detected diabetic test patient](../ml-service/graphs/random_forest/shap_waterfall_true_positive.png)

![Random Forest SHAP dependence for Glucose: little effect below about 100 mg/dL, a steep rise up to about 155 mg/dL, then a plateau](../ml-service/graphs/random_forest/shap_dependence_Glucose.png)

![Random Forest calibration curves (left) and threshold selection (right)](../ml-service/graphs/random_forest/calibration_threshold.png)

**Reading the Random Forest end to end:**
1. The tuning plot shows a stable plateau, so the chosen depth of 5 is not fragile.
2. The learning curve shows validation ROC-AUC rising from 0.802 to 0.842 as training data grows.
3. The calibration plot shows raw probabilities already close to the diagonal (lowest test ECE of all models, 0.034), so no calibrator was applied.
4. The threshold plot shows that keeping recall at or above 0.85 requires a threshold of 0.24.
5. The test evaluation then confirms 47 of 54 diabetic patients detected.
6. The SHAP figures show that these decisions are driven mainly by glucose, BMI and age. The waterfall and dependence plots show how a single patient's measurements move the score.

---

## Chapter 10 — Results & Discussion

### 10.1 Final model selection

| Model | ROC-AUC cv | Recall oof | F1 oof | Precision oof | PR-AUC cv | 1 − Brier oof | **Composite** |
|---|---|---|---|---|---|---|---|
| **Random Forest** | 0.841 | 0.860 | 0.676 | 0.558 | 0.757 | 0.847 | **0.7842** |
| SVM | 0.848 | 0.860 | 0.665 | 0.543 | 0.746 | 0.848 | 0.7822 |
| Logistic Regression | 0.845 | 0.864 | 0.656 | 0.529 | 0.753 | 0.848 | 0.7803 |
| XGBoost | 0.837 | 0.850 | 0.661 | 0.540 | 0.735 | 0.845 | 0.7747 |
| KNN | 0.828 | 0.850 | 0.665 | 0.547 | 0.717 | 0.840 | 0.7709 |
| Decision Tree | 0.820 | 0.850 | 0.679 | 0.565 | 0.703 | 0.842 | 0.7709 |

**Random Forest** is selected (`composite = 0.7842`). It wins under **all five** weightings in the sensitivity analysis:

| Weighting scheme | #1 (Winner) | #2 | #3 | #4 | #5 | #6 |
|---|---|---|---|---|---|---|
| Primary weights | **Random Forest** | SVM | LR | XGBoost | Decision Tree | KNN |
| Equal weights | **Random Forest** | SVM | LR | XGBoost | Decision Tree | KNN |
| Discrimination-heavy | **Random Forest** | SVM | LR | XGBoost | KNN | Decision Tree |
| Screening-heavy (recall) | **Random Forest** | SVM | LR | XGBoost | Decision Tree | KNN |
| Calibration-heavy | **Random Forest** | SVM | LR | XGBoost | KNN | Decision Tree |

It combines near-top validation discrimination, the best PR-AUC (`0.757`), good precision at the recall floor (`0.558`), and well-calibrated raw probabilities (lowest test ECE `0.034`). The margins are small (`0.0020` over SVM), which is consistent with the overlapping test CIs. In this dataset, the choice of model matters far less than the evaluation protocol and the threshold. The selected model's test results are a *report*, not a selection input: recall `0.870`, specificity `0.640`, precision `0.566`, F1 `0.686`, ROC-AUC `0.808`, Brier `0.169`. On the test set alone, the Decision Tree happens to have a slightly better F1 (`0.692`). Selecting on that number would have been test-set model selection.

### 10.2 Model performance comparison

* Discrimination is remarkably uniform. CV ROC-AUC ranges from 0.820 to 0.848 and test ROC-AUC from 0.808 to 0.816, consistent with the moderate signal in eight routine measurements.
* The linear models (LR, linear/RBF SVM with small γ) match the non-linear ensembles. The dominant relationships are close to monotone and additive.
* Across 20 alternative random splits (Experiment C4), mean ROC-AUC ranged from 0.814 to 0.841 by model, with a per-model SD of 0.021–0.026. Single-split differences between models are smaller than split-to-split variation.

### 10.3 False-positive vs false-negative analysis

| Model | FN @ selected thr | FP @ selected thr | FN @ 0.5 | FP @ 0.5 |
|---|---|---|---|---|
| LR | 6 | 39 | 28 | 19 |
| KNN | 7 | 36 | 22 | 18 |
| DT | 8 | 33 | 26 | 18 |
| RF | 7 | 36 | 25 | 14 |
| XGBoost | 8 | 40 | 25 | 15 |
| SVM | 7 | 37 | 27 | 18 |

Moving from 0.5 to the training-selected thresholds cut false negatives by 68–79% for every model (for RF, from 25 to 7). In exchange, false positives increased by 1.8–2.7× (for RF, from 14 to 36). For an *educational screening* scenario, where a positive result means "consider confirmatory testing", this trade-off is defensible. In other settings the floor would be chosen differently, which is why it is configurable. Missed patients still exist (7 of 54 for RF). Their SHAP explanations (for example, the waterfall for test patient #366: Glucose 124 mg/dL, BMI 27.6 kg/m²) show values close to the non-diabetic profile. These cases are inherently hard to detect from these eight measurements alone.

### 10.4 Explainability findings

![SHAP importance comparison](../ml-service/graphs/comparison/shap_importance_comparison.png)

| Feature | LR | KNN | DT | RF | XGB | SVM |
|---|---|---|---|---|---|---|
| Glucose | **0.47** | **0.31** | **0.36** | **0.40** | **0.32** | **0.43** |
| BMI | 0.26 | 0.12 | 0.23 | 0.19 | 0.22 | 0.21 |
| Age | 0.05 | 0.18 | 0.11 | 0.14 | 0.15 | 0.08 |
| DiabetesPedigreeFunction | 0.07 | 0.13 | 0.11 | 0.09 | 0.10 | 0.10 |
| Pregnancies | 0.15 | 0.12 | 0.05 | 0.06 | 0.04 | 0.12 |
| Insulin | 0.00 | 0.04 | 0.06 | 0.07 | 0.09 | 0.03 |
| SkinThickness | 0.00 | 0.06 | 0.04 | 0.04 | 0.05 | 0.02 |
| BloodPressure | 0.00 | 0.05 | 0.03 | 0.02 | 0.03 | 0.01 |

The table shows each feature's share of total mean |SHAP| on the test set.

**Cross-model Spearman rank correlation of feature importances & LIME–SHAP local agreement:**

| Model | vs LR | vs KNN | vs DT | vs RF | vs XGB | vs SVM | LIME Sign Agreement | LIME Top-3 Overlap |
|---|---|---|---|---|---|---|---|---|
| LR | 1.000 | 0.714 | 0.833 | 0.833 | 0.738 | 1.000 | 68.8% | 2.0 / 3 |
| KNN | 0.714 | 1.000 | 0.786 | 0.786 | 0.762 | 0.714 | 75.0% | 2.5 / 3 |
| DT | 0.833 | 0.786 | 1.000 | 1.000 | 0.976 | 0.833 | 75.0% | 2.5 / 3 |
| RF | 0.833 | 0.786 | 1.000 | 1.000 | 0.976 | 0.833 | **93.8%** | **2.5 / 3** |
| XGB | 0.738 | 0.762 | 0.976 | 0.976 | 1.000 | 0.738 | 81.3% | 2.5 / 3 |
| SVM | 1.000 | 0.714 | 0.833 | 0.833 | 0.738 | 1.000 | 87.5% | 2.5 / 3 |

* **Glucose is the most influential feature for all six models**, and BMI is second for five of them (for KNN, Age is second). This agrees with the EDA (r = 0.495 and 0.314) without having been assumed.
* **Models agree but not perfectly.** The three tree models agree almost perfectly ($\rho = 0.976\text{–}1.000$), and LR and SVM rank features identically ($\rho = 1.000$). The largest disagreement is between KNN and the linear models ($\rho = 0.714$): KNN spreads attribution across Age, DPF, and Pregnancies, because distances in the standardised 8-D space give every feature equal geometric weight.
* **Linear vs tree models & top interactions.** The linear models give almost zero weight to Insulin, SkinThickness, and BloodPressure (elastic-net set BloodPressure to 0). The tree ensembles assign them small but non-zero shares through interactions. Top mean `|SHAP interaction|` values (probability points):
  * **Random Forest:** Glucose × BMI (`0.0132`), Glucose × Age (`0.0102`), BMI × Age (`0.0086`), Glucose × DPF (`0.0070`), Glucose × Insulin (`0.0064`).
  * **XGBoost:** Glucose × BMI (`0.0176`), Glucose × Age (`0.0161`), Insulin × BMI (`0.0125`), DPF × Age (`0.0117`), SkinThickness × Age (`0.0116`).
  * **Decision Tree:** Glucose × Age (`0.0292`), Glucose × BMI (`0.0241`), BMI × Age (`0.0225`), Glucose × DPF (`0.0175`), BMI × DPF (`0.0174`).

![Random Forest SHAP beeswarm summary on the test set](../ml-service/graphs/random_forest/shap_beeswarm.png)

![Random Forest SHAP dependence plot for Glucose (coloured by BMI)](../ml-service/graphs/random_forest/shap_dependence_Glucose.png)

![Random Forest top SHAP feature interactions](../ml-service/graphs/random_forest/shap_interactions.png)

* **Dependence plots.** In Logistic Regression, the Glucose attribution is linear in the (standardised) value by construction. In the Random Forest it is non-linear: flat below ~100 mg/dL, rising steeply between ~100 and ~155 mg/dL (crossing zero near 125–130 mg/dL, close to the split examined in Section 6.6), and jumping to a high plateau above ~155 mg/dL. Colouring by BMI shows larger attributions for high-BMI patients in the middle range, which is the Glucose × BMI interaction.
* **Local case studies (Random Forest, base value = 0.3074):**
  * **True Positive (test row #235, actual = 1, probability = 0.9171, predicted = 1):** Driven strongly upward by Glucose `171` mg/dL (`+0.4827`), BMI `43.6` kg/m² (`+0.0981`), and imputed Insulin `125` µU/mL (`+0.0327`), with minor negative offsets from Age `26` (`−0.0148`) and Pregnancies `4` (`−0.0118`). LIME agreed on `3/3` top features (`Glucose > 140` weight `+0.374`, `BMI > 36.5` weight `+0.119`, `120 < Insulin <= 125` weight `+0.035`; sign agreement `87.5%`).
  * **False Negative (test row #366, actual = 1, probability = 0.1923, predicted = 0 at thr 0.24):** Pushed below threshold by BMI `27.6` (`−0.0500`), Glucose `124` (`−0.0396`), and DPF `0.368` (`−0.0184`), while imputed Insulin `125` (`+0.0044`) and BloodPressure `72` (`+0.0026`) contributed marginally upward. LIME overlapped on `2/3` top features (`BMI <= 27.62` weight `−0.158`, `117 < Glucose <= 140` weight `−0.029`, `24 < Age <= 29` weight `−0.028`; sign agreement `100%`).
* **LIME vs SHAP.** On the local cases, LIME's top-3 features overlapped with SHAP's top-3 on 2–3 of 3 features, and their signs agreed for 69–94% of features across models. Disagreements concern low-importance features, where LIME's discretisation and random perturbations make small weights unstable. SHAP is exactly additive (verified in code); LIME is a local surrogate whose output depends on sampling and bins. CHOPPER therefore serves SHAP in the API and uses LIME as a cross-check.

![Random Forest SHAP waterfall — true positive (row #235)](../ml-service/graphs/random_forest/shap_waterfall_true_positive.png)

![Random Forest SHAP waterfall — false negative (row #366)](../ml-service/graphs/random_forest/shap_waterfall_false_negative.png)

![Random Forest LIME explanation — true positive (row #235)](../ml-service/graphs/random_forest/lime_true_positive.png)

These explanations describe **model behaviour**. They are not evidence that any feature causes diabetes.

### 10.5 Research experiments

#### Experiment A — Class imbalance (`09_experiment_class_imbalance.ipynb`)

All resampling and weighting pipelines were executed strictly inside 5-fold stratified CV on the training split (via `imblearn.pipeline.Pipeline`).

| Learner | Strategy | Accuracy | Precision | Recall | Specificity | F1 | ROC-AUC | PR-AUC | Brier |
|---|---|---|---|---|---|---|---|---|---|
| LR | Baseline | 0.788 | 0.756 | 0.589 | 0.895 | 0.659 | 0.845 | 0.750 | 0.153 |
| LR | Class-weighted | 0.759 | 0.640 | 0.725 | 0.778 | 0.675 | 0.844 | 0.749 | 0.163 |
| LR | SMOTE | 0.751 | 0.629 | 0.715 | 0.770 | 0.666 | 0.841 | 0.743 | 0.165 |
| LR | Random undersampling | 0.759 | 0.639 | 0.734 | 0.773 | 0.679 | 0.842 | 0.749 | 0.165 |
| RF | Baseline | 0.769 | 0.713 | 0.570 | 0.875 | 0.631 | 0.840 | 0.753 | 0.155 |
| RF | Class-weighted | 0.761 | 0.640 | 0.720 | 0.783 | 0.674 | 0.835 | 0.736 | 0.161 |
| RF | SMOTE | 0.749 | 0.621 | 0.725 | 0.763 | 0.665 | 0.832 | 0.731 | 0.163 |
| RF | Random undersampling | 0.748 | 0.609 | 0.767 | 0.738 | 0.676 | 0.829 | 0.729 | 0.172 |
| XGBoost | Baseline | 0.746 | 0.657 | 0.575 | 0.838 | 0.612 | 0.815 | 0.721 | 0.172 |
| XGBoost | Class-weighted | 0.736 | 0.614 | 0.674 | 0.770 | 0.638 | 0.816 | 0.720 | 0.177 |
| XGBoost | SMOTE | 0.723 | 0.594 | 0.641 | 0.768 | 0.613 | 0.820 | 0.717 | 0.175 |
| XGBoost | Random undersampling | 0.709 | 0.565 | 0.706 | 0.710 | 0.625 | 0.812 | 0.708 | 0.193 |

Maximum ROC-AUC change across all strategies was only `0.011`. Resampling/re-weighting mainly shifted the operating point (boosting recall at the expense of precision) while inflating probabilities toward the positive class (worsening Brier scores). Explicit threshold selection plus calibration in the main notebooks achieves the same recall goal with better probability calibration.

![Experiment A — class imbalance strategies across learners](../ml-service/graphs/experiments/exp_a_class_imbalance.png)

#### Experiment B — Feature selection (`10_experiment_feature_selection.ipynb`)

Four feature selectors were evaluated inside 5-fold CV pipelines with Logistic Regression (full 8-feature baseline CV ROC-AUC = `0.8446 ± 0.0512`):

| k | SelectKBest (F-test) ROC-AUC | Mutual Information ROC-AUC | RFE (Logistic) ROC-AUC | Tree Importance (RF) ROC-AUC |
|---|---|---|---|---|
| 1 | 0.7972 | 0.7972 | 0.7972 | 0.7972 |
| 2 | 0.8294 | 0.8294 | 0.8294 | 0.8294 |
| 3 | 0.8287 | 0.8347 | 0.8420 | 0.8307 |
| 4 | 0.8291 | 0.8358 | 0.8468 | 0.8401 |
| 5 | 0.8366 | 0.8360 | **0.8478** | 0.8392 |
| 6 | 0.8355 | 0.8382 | 0.8468 | 0.8404 |
| 7 | 0.8411 | 0.8399 | 0.8451 | **0.8457** |
| 8 | 0.8446 | 0.8446 | 0.8446 | 0.8446 |

* Every method selected **Glucose** at `k = 1` (`0.7972`) and **Glucose + BMI** at `k = 2` (`0.8294`).
* At `k = 3`: SelectKBest & Mutual Information chose `{Glucose, Insulin, BMI}`, RFE chose `{Pregnancies, Glucose, BMI}` (`0.8420`), and RF importance chose `{Glucose, BMI, Age}`.
* All eight features are retained in the main models because they are inexpensive and the full feature set never harms performance.

![Experiment B — feature selection curves](../ml-service/graphs/experiments/exp_b_feature_selection.png)

#### Experiment C — Robustness & split stability (`11_experiment_robustness.ipynb`)

* **C1 — Gaussian measurement noise** (fraction of feature SD added to test inputs, clean → `0.20 SD`):
  * LR: `0.811 → 0.804` (`−0.007`, most robust); KNN: `0.813 → 0.799` (`−0.014`); XGBoost: `0.816 → 0.801` (`−0.016`); SVM: `0.812 → 0.796` (`−0.016`); RF: `0.808 → 0.787` (`−0.021`); DT: `0.815 → 0.785` (`−0.030`, least robust).
* **C2 — Random missingness** (`0% → 50%` inputs dropped and median-imputed):
  * Test ROC-AUC fell steadily from `0.808–0.816` to `0.744–0.765` (DT `0.765`, RF `0.761`, XGB `0.759`, KNN `0.758`, SVM `0.750`, LR `0.744`).
* **C3 — Extreme outlier stress test** (extreme values injected into 10% of test patients, `Δ ROC-AUC` on Glucose):
  * SVM `−0.0648`, LR `−0.0640`, DT `−0.0490`, RF `−0.0355`, XGB `−0.0293`, KNN `−0.0240` (mean `−0.0439`). All other features caused `< 0.016` change except BMI on LR (`−0.0405`) and SVM (`−0.0272`). This directly justifies enforcing strict input bounds in `chopper.yaml` and Spring Boot.
* **C4 — 20 alternative 80:20 stratified splits (test ROC-AUC mean ± SD [min–max]):**
  * RF `0.841 ± 0.024 [0.802–0.893]`, XGB `0.839 ± 0.022 [0.798–0.879]`, SVM `0.835 ± 0.023 [0.799–0.872]`, KNN `0.831 ± 0.021 [0.792–0.863]`, LR `0.827 ± 0.026 [0.783–0.876]`, DT `0.814 ± 0.025 [0.778–0.856]`. Split-to-split variation (`SD ≈ 0.024`) exceeds single-split gaps between models.

![Experiment C — robustness under noise, missingness, extremes, and 20 splits](../ml-service/graphs/experiments/exp_c_robustness.png)

#### Experiment D — CDC BRFSS 2015 independent dataset (`12_experiment_cdc_dataset.ipynb`)

With `253,680` survey respondents (`13.93%` positive), three learners were trained and evaluated on an independent 80:20 stratified split:

| Model | CV ROC-AUC (± SD) | CV PR-AUC | Test ROC-AUC | Test PR-AUC | Test Recall @0.5 | Test Precision @0.5 | Test Brier | Train Time (s) |
|---|---|---|---|---|---|---|---|---|
| Logistic Regression | 0.8228 ± 0.0014 | 0.4076 | 0.8192 | 0.3942 | 0.158 | 0.517 | 0.1000 | 3.2 |
| Random Forest | 0.8276 ± 0.0023 | 0.4316 | 0.8233 | 0.4185 | 0.101 | **0.589** | 0.0980 | 20.5 |
| **XGBoost** | **0.8300 ± 0.0019** | **0.4328** | **0.8267** | **0.4210** | **0.168** | 0.553 | **0.0976** | 14.4 |

* With 330× more data than Pima, fold SD drops below `0.0024`. Because positive prevalence is `13.9%`, PR-AUC (`0.421`) is far more informative than ROC-AUC (`0.827`).
* **Top CDC XGBoost SHAP shares:** `GenHlth` (`22.2%`), `HighBP` (`15.1%`), `Age` (`13.6%`), `BMI` (`13.2%`), `HighChol` (`9.5%`), `Income` (`4.6%`), `Sex` (`4.1%`), `HeartDiseaseorAttack` (`2.4%`), `CholCheck` (`2.3%`), `MentHlth` (`2.2%`).
* BMI and Age matter in both datasets, a consistent cross-dataset pattern, but CDC's strongest signal (self-rated general health) has no Pima counterpart and Pima's strongest (2-h OGTT Glucose) has no CDC counterpart, confirming why the datasets were never merged.

![Experiment D — CDC BRFSS 2015 exploratory analysis](../ml-service/graphs/experiments/exp_d_cdc_eda.png)

![Experiment D — CDC BRFSS 2015 ROC and PR curves](../ml-service/graphs/experiments/exp_d_cdc_roc.png)

![Experiment D — CDC BRFSS 2015 XGBoost SHAP feature importance](../ml-service/graphs/experiments/exp_d_cdc_shap.png)

### 10.6 Dataset limitations

The Pima cohort is small (768), single-sex, and from a single ethnic group, with measurements from decades ago. 48.7% of insulin values and 29.6% of skinfold values are missing, and only 54 positive patients are in the test set. The label is a historical clinical outcome, not a modern diagnostic standard. These factors limit generalisation and widen every confidence interval reported here.

### 10.7 Final demonstration results

The complete system was started with `docker compose up --build`, and all four containers reported *healthy*. The backend synchronised 6 models (47 stored metrics each), 4 experiments, and the dataset metadata into PostgreSQL. A prediction submitted from the Angular form for the example patient (Pregnancies 2, Glucose 138, BP 62, Skin 35, Insulin 0 = not measured, BMI 33.6, DPF 0.127, Age 47) returned the following from the default Random Forest:

* model probability 0.490 against threshold 0.24, giving **class 1** (prediction record #1 was persisted);
* SHAP base value 0.307, with contributions of Glucose +0.094, Age +0.078, DPF −0.057, and BMI +0.041;
* Insulin flagged as "treated as not measured".

The Playwright test confirmed that the browser-displayed probability equals the ML service's direct output to 12 decimal places. Screenshots of all pages are in `docs/screenshots/`. The AI tab used the built-in rule-based explanation because no LLM key was configured during the demonstration.

The figures below show the final application.

![Landing page with the procedural pancreas hero](../docs/screenshots/01_landing.png)

![Landing page: medical service cards and live dataset size](../docs/screenshots/02_landing_cards.png)

![CRM dashboard: selected model, KPI tiles, leaderboard and system status](../docs/screenshots/03_dashboard.png)

![Prediction workspace: grouped measurements, probability gauge and SHAP drivers](../docs/screenshots/04_prediction_result.png)

![AI explanation tab: model-grounded explanation, healthy habits and when to see a doctor](../docs/screenshots/05_ai_explanation.png)

![Model comparison page](../docs/screenshots/06_model_comparison.png)

![Explainable AI page](../docs/screenshots/07_explainable_ai.png)

![Dataset explorer with the 12 mandatory graphs](../docs/screenshots/08_dataset_explorer.png)

![Experiments page: class imbalance, feature selection, robustness and CDC research](../docs/screenshots/09_experiments.png)

![Model information page: versions, hyperparameters and prediction history](../docs/screenshots/10_model_information.png)

![Responsive layout on a phone: dashboard](../docs/screenshots/11_mobile_dashboard.png)

![Responsive layout on a phone: prediction workspace](../docs/screenshots/12_mobile_prediction.png)

---

## Chapter 11 — Conclusion

CHOPPER delivers a working, reproducible, explainable machine-learning platform rather than a single script:

* Six algorithms were tuned and analysed independently in executed notebooks under one leakage-free protocol. Their test ROC-AUC lies between 0.808 and 0.816, with heavily overlapping 95% CIs.
* A validation-only, weighted, sensitivity-checked selection rule chose the **Random Forest**. At a threshold set on training data to guarantee ≥ 85% out-of-fold recall, it detected 87.0% of diabetic test patients with 64.0% specificity and the best-calibrated probabilities (test ECE 0.034).
* Calibration and threshold selection mattered more than the choice of algorithm. Moving away from the default 0.5 threshold cut false negatives by 68–79%, and calibration repaired the probability distortion caused by class weighting.
* SHAP showed that all models rely mainly on Glucose and BMI, with tree models adding interaction effects (Glucose × BMI, Glucose × Age). LIME broadly agreed on the dominant features.
* The models are served through a tested FastAPI → Spring Boot → Angular stack with PostgreSQL persistence, OpenAPI documentation, health checks, input validation, privacy-preserving history, and Docker Compose deployment. 100 automated tests, including an end-to-end browser test, pass.

The system is an educational demonstration of good ML engineering practice. **It is not clinically validated and must not be used for medical decisions.**

---

## Chapter 12 — Limitations & Future Scope

### 12.1 Limitations

1. **Data.** The data cover only Pima women aged ≥ 21 from historical measurements, with 768 records. Missingness is heavy for Insulin (48.7%) and SkinThickness (29.6%), and median imputation ignores the uncertainty this creates. Missingness may not be random: the zero rates differ by class.
2. **Statistical power.** The 154-patient test set gives ROC-AUC CIs of about ±0.07, so models cannot be ranked reliably by test performance. The selection margin between RF and SVM (0.002) is within noise.
3. **Threshold and selection bias.** Thresholds and OOF validation metrics are computed on the same OOF predictions, which makes the validation metrics slightly optimistic. The test set provides the unbiased estimate.
4. **Explainability.** SHAP values depend on the background sample and on the assumption of feature independence (interventional or independent maskers). For calibrated models they explain the uncalibrated score. Explanations are associational, not causal.
5. **Generalisation.** No external validation was performed. The CDC experiment shows that a different population with different features produces different important signals.
6. **Engineering scope.** Authentication is limited to an admin account, and there is no rate limiting or TLS termination in the compose setup. The UI is functional rather than polished, as specified.

### 12.2 Future scope

* External validation on a modern clinical cohort, plus fairness analysis across age groups and other subgroups.
* Multiple imputation, or models with native missing-value handling and missingness indicators. Repeated nested cross-validation for less variable estimates.
* Decision-curve analysis (net benefit) to choose thresholds from explicit cost ratios.
* Conformal prediction for calibrated uncertainty sets per patient.
* Monitoring of input drift and calibration in the deployed service. A model registry with versioned promotions. Authentication, rate limiting, and TLS.
* A UI/UX redesign, as planned in the next phase.

---

## Chapter 13 — References

1. Smith, J. W., Everhart, J. E., Dickson, W. C., Knowler, W. C., & Johannes, R. S. (1988). Using the ADAP learning algorithm to forecast the onset of diabetes mellitus. *Proceedings of the Annual Symposium on Computer Application in Medical Care*, 261–265.
2. UCI Machine Learning (2016). *Pima Indians Diabetes Database* [Dataset]. Kaggle. https://www.kaggle.com/datasets/uciml/pima-indians-diabetes-database
3. *CDC Diabetes Health Indicators* [Dataset] (2023). UCI Machine Learning Repository. https://doi.org/10.24432/C53919
4. Pedregosa, F., Varoquaux, G., Gramfort, A., et al. (2011). Scikit-learn: Machine learning in Python. *Journal of Machine Learning Research*, 12, 2825–2830.
5. Lundberg, S. M., & Lee, S.-I. (2017). A unified approach to interpreting model predictions. *Advances in Neural Information Processing Systems*, 30.
6. Lundberg, S. M., Erion, G., Chen, H., et al. (2020). From local explanations to global understanding with explainable AI for trees. *Nature Machine Intelligence*, 2, 56–67.
7. Ribeiro, M. T., Singh, S., & Guestrin, C. (2016). "Why should I trust you?": Explaining the predictions of any classifier. *Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining*, 1135–1144.
8. Chen, T., & Guestrin, C. (2016). XGBoost: A scalable tree boosting system. *Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining*, 785–794.
9. Breiman, L. (2001). Random forests. *Machine Learning*, 45(1), 5–32.
10. Breiman, L., Friedman, J. H., Olshen, R. A., & Stone, C. J. (1984). *Classification and Regression Trees*. Wadsworth.
11. Quinlan, J. R. (1986). Induction of decision trees. *Machine Learning*, 1, 81–106.
12. Cover, T., & Hart, P. (1967). Nearest neighbor pattern classification. *IEEE Transactions on Information Theory*, 13(1), 21–27.
13. Cortes, C., & Vapnik, V. (1995). Support-vector networks. *Machine Learning*, 20, 273–297.
14. Hosmer, D. W., Lemeshow, S., & Sturdivant, R. X. (2013). *Applied Logistic Regression* (3rd ed.). Wiley.
15. Chawla, N. V., Bowyer, K. W., Hall, L. O., & Kegelmeyer, W. P. (2002). SMOTE: Synthetic minority over-sampling technique. *Journal of Artificial Intelligence Research*, 16, 321–357.
16. Lemaître, G., Nogueira, F., & Aridas, C. K. (2017). Imbalanced-learn: A Python toolbox to tackle the curse of imbalanced datasets in machine learning. *Journal of Machine Learning Research*, 18(17), 1–5.
17. Platt, J. (1999). Probabilistic outputs for support vector machines and comparisons to regularized likelihood methods. In *Advances in Large Margin Classifiers*. MIT Press.
18. Zadrozny, B., & Elkan, C. (2002). Transforming classifier scores into accurate multiclass probability estimates. *Proceedings of the 8th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining*, 694–699.
19. Niculescu-Mizil, A., & Caruana, R. (2005). Predicting good probabilities with supervised learning. *Proceedings of the 22nd International Conference on Machine Learning*, 625–632.
20. Brier, G. W. (1950). Verification of forecasts expressed in terms of probability. *Monthly Weather Review*, 78(1), 1–3.
21. Guo, C., Pleiss, G., Sun, Y., & Weinberger, K. Q. (2017). On calibration of modern neural networks. *Proceedings of the 34th International Conference on Machine Learning*, 1321–1330.
22. Saito, T., & Rehmsmeier, M. (2015). The precision-recall plot is more informative than the ROC plot when evaluating binary classifiers on imbalanced datasets. *PLoS ONE*, 10(3), e0118432.
23. Efron, B., & Tibshirani, R. J. (1993). *An Introduction to the Bootstrap*. Chapman & Hall.

---

> **Notice:** This predictive engine is designed strictly for educational and academic evaluation purposes. It does not provide medical advice, clinical diagnoses, or treatment recommendations. Predictions must not be utilized as professional medical guidance.
