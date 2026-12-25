<p align="center">
  <img src="frontend/public/icons/icon-192x192.png" width="88" alt="CHOPPER logo">
</p>

<h1 align="center">CHOPPER</h1>

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Ready%20to%20host-b7791f?style=flat-square" alt="Status: Ready to host">
  <img src="https://img.shields.io/badge/Angular-30363d?style=flat-square" alt="Angular">
  <img src="https://img.shields.io/badge/Spring%20Boot-30363d?style=flat-square" alt="Spring Boot">
  <img src="https://img.shields.io/badge/Python%20ML-30363d?style=flat-square" alt="Python ML">
</p>

<p align="center"><a href="report/CHOPPER_Report.pdf">Report</a> · <a href="../README.md">All projects</a> · Hosting: Railway (several services)</p>

<!-- uc-header:end -->

<p align="center"><b>Explainable Diabetes Risk Intelligence Platform</b><br>
Six trained ML models · SHAP & LIME explanations · Gemini plain-language insights · CRM dashboard · installable PWA</p>

<p align="center">
  <img alt="Class project" src="https://img.shields.io/badge/Second%20Year-Sem%203%20%C2%B7%20Sprint%202-2f5fd0">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white">
  <img alt="scikit-learn" src="https://img.shields.io/badge/scikit--learn-1.6-F7931E?logo=scikitlearn&logoColor=white">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F?logo=springboot&logoColor=white">
  <img alt="Angular" src="https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white">
  <img alt="Tests" src="https://img.shields.io/badge/tests-100%20passing-2fa560">
</p>

<p align="center">
  <a href="#3-visual-app-walkthrough--demo-guide"><b>▶ Walkthrough</b></a> ·
  <a href="report/CHOPPER_Report.docx"><b>📄 Report (Word)</b></a> ·
  <a href="report/CHOPPER_Report.pdf"><b>📕 Report (PDF)</b></a> ·
  <a href="docs/DEPLOYMENT.md"><b>🌍 Host it</b></a> ·
  <a href="#8-quick-start--public-hosting-guide-let-anyone-use-it"><b>🚀 Quick start</b></a>
</p>

![CHOPPER dashboard](docs/screenshots/03_dashboard.png)

> **Academic project:** **Second Year · Semester 3 · Sprint 2 — Class Project**
> **Domains:** Machine Learning · Explainable AI (SHAP & LIME) · Full-Stack Software Engineering · Progressive Web App
> **Full report:** [Word](report/CHOPPER_Report.docx) · [PDF](report/CHOPPER_Report.pdf) · [Markdown](report/CHOPPER_Report.md) (13 chapters, 72 pages) · **Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · **Hosting:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

> [!TIP]
> **Best model: Random Forest.** It is first on the validation-only selection score (0.7842) under all 5 weightings. On the 154 untouched test patients it detects **47 of 54 diabetic patients (recall 87.0%)** with specificity 64.0%, ROC-AUC 0.808 and the best-calibrated probabilities (ECE 0.034).

> [!CAUTION]
> **Educational & academic disclaimer:** This predictive engine is designed strictly for educational and academic evaluation purposes. It does **not** provide medical advice, clinical diagnoses, or treatment recommendations. Predictions must not be utilized as professional medical guidance.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Visual App Walkthrough & Demo Guide](#3-visual-app-walkthrough--demo-guide)
4. [Datasets & Leakage-Free Preprocessing](#4-datasets--leakage-free-preprocessing)
5. [Models, Calibration, Thresholds & Model Selection](#5-models-calibration-thresholds--model-selection)
6. [Explainable AI (SHAP & LIME) & Research Experiments](#6-explainable-ai-shap--lime--research-experiments)
7. [AI Explanation & Safety Guardrails (Gemini / Grok)](#7-ai-explanation--safety-guardrails-gemini--grok)
8. [Quick Start & Public Hosting Guide (Let Anyone Use It)](#8-quick-start--public-hosting-guide-let-anyone-use-it)
9. [Local Development & Notebooks](#9-local-development--notebooks)
10. [API Reference & Database Schema](#10-api-reference--database-schema)
11. [Automated Test Suite (100 Tests)](#11-automated-test-suite-100-tests)
12. [Repository Structure & Pinned Versions](#12-repository-structure--pinned-versions)
13. [Limitations](#13-limitations)

---

## 1. Project Overview

**CHOPPER** is an end-to-end, reproducible machine-learning and full-stack software platform built for our **Second Year, Semester 3, Sprint 2 Class Project**. It predicts diabetes outcome probability from eight routine clinical indicators, explains every individual score with **SHAP** (and **LIME** cross-checks), and delivers all research findings through an installable **Angular 22 PWA → Spring Boot 4.1 → PostgreSQL 16 → FastAPI** stack.

### Core Contributions
* **6 Independently Tuned Models (`notebooks/02–07`):** Logistic Regression, K-Nearest Neighbors, Decision Tree, Random Forest (selected), XGBoost, and SVM (RBF), each trained under one strict **leakage-free** 5-fold stratified CV protocol (`random_seed = 42`).
* **Calibration & Screening Threshold Optimization:** Evaluates raw, Platt/sigmoid, and isotonic calibration on out-of-fold (OOF) training predictions only, then selects the highest threshold meeting **≥ 85% OOF recall**—cutting test false negatives by **68–79%** compared to a naive `0.50` cutoff.
* **Validation-Only Model Selection (`notebooks/08`):** Selects **Random Forest** (`composite = 0.7842`) without ever peeking at the 154-patient held-out test set.
* **Explainable AI (`SHAP` + `LIME`):** Uses model-appropriate SHAP explainers (`TreeExplainer`, `LinearExplainer`, `ExactExplainer`) with verified additivity (`base + Σ SHAP = output`) and compares local attributions against LIME.
* **4 Research Experiments (`notebooks/09–12`):** Class imbalance (SMOTE / undersampling / weighting), feature selection (4 methods across `k = 1..8`), robustness (noise, missingness, extreme inputs, 20 splits), and an independent **253,680-row CDC BRFSS 2015** study.
* **Production-Structured Web Platform:** Animated glass-pancreas landing page, CRM-style 7-page analytics dashboard, optional Gemini/Grok plain-language explanations with regex medical-safety filtering, privacy-preserving PostgreSQL history, and full Docker Compose deployment.

---

## 2. System Architecture

![CHOPPER System Architecture](docs/architecture.png)

```text
Browser ─► Angular 22 PWA (nginx :8081) ─[/api/* same-origin proxy]─► Spring Boot Gateway (:8080)
                                                                          ├─► FastAPI ML Service (:8000) ─► artifacts/*/model.joblib + results/ + graphs/
                                                                          └─► PostgreSQL 16 (Flyway V1)  ─► catalog, metrics, experiments, history

Offline Training (Jupyter Notebooks 01–12) ─► artifacts/ · results/ · graphs/   (Inference never retrains)
```

| Layer | Technology | Responsibilities |
|---|---|---|
| **Frontend (`frontend/`)** | Angular 22.3, TypeScript 6.0, Chart.js 4, Service Worker | Scroll-driven landing page, 7-page CRM workspace, reactive input validation, SHAP waterfall bars, PWA offline caching |
| **API Gateway (`backend/`)** | Java 21, Spring Boot 4.1.3, Hibernate 7.4, Flyway, RestClient | Single public API, Jakarta Bean Validation, RFC 7807 `ProblemDetail` error mapping, idempotent PostgreSQL catalog sync, HTTP Basic admin auth, rate-limited AI insights |
| **ML Service (`ml-service/`)** | Python 3.11, FastAPI 0.115.12, scikit-learn 1.6.1, XGBoost 2.1.4, SHAP 0.47.2 | Loads saved `model.joblib` bundles once at startup, validates ranges from `config/chopper.yaml`, computes predictions + SHAP values, serves 300-dpi PNGs & JSON results |
| **Database (`database/`)** | PostgreSQL 16, Flyway (`V1__initial_schema.sql`) | Stores model registry, versions, 47 metrics per model, experiment findings, dataset metadata, and optional prediction audit logs (`input_features` disabled by default) |

---

## 3. Visual App Walkthrough & Demo Guide

<p align="center"><img src="docs/walkthrough/walkthrough.gif" width="900" alt="CHOPPER walkthrough"></p>

**🎬 Full walkthrough video:** [docs/walkthrough/walkthrough.webm](docs/walkthrough/walkthrough.webm) (recorded against the live stack). It shows the landing page, the dashboard, a high-risk prediction with a **real Google Gemini explanation**, every research page, and the Ctrl + K search.

**Suggested 5-minute demo script (for the presentation):**

| Time | Show | Say |
|---|---|---|
| 0:00 | Landing page, then scroll | "CHOPPER predicts a diabetes-screening probability from 8 clinic measurements and explains every result." |
| 0:45 | Dashboard | "Six models were tuned; Random Forest was selected on validation data only. It catches 47 of 54 diabetic test patients." |
| 1:30 | Prediction → **Fill example** or the high-risk profile → **Run prediction** | "The gauge shows the model probability against the 24% screening threshold; the chips show the top SHAP drivers." |
| 2:30 | **AI explanation & habits** tab | "Gemini turns the SHAP numbers into plain language. It never diagnoses or suggests medicine, and a safety filter enforces that." |
| 3:15 | Model comparison → Explainable AI | "ROC curves, the selection rule, and which features each model relies on." |
| 4:00 | Dataset explorer → Experiments | "The 12 mandatory graphs with observations, plus four research experiments." |
| 4:40 | Resize the window or open on a phone | "It is responsive and installable as a PWA, and it works offline for cached results." |

**Test profiles to try:**

| Profile | Glucose | BMI | BP | Skin | Insulin | Age | Pregnancies | DPF | Random Forest output |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Low | 85 | 22.5 | 66 | 20 | Not measured | 24 | 1 | 0.2 | 1.5%, below threshold |
| 🟡 Moderate (borderline) | 118 | 29.5 | 72 | 28 | Not measured | 36 | 3 | 0.4 | 34.8%, just above |
| 🔴 High | 183 | 37.5 | 74 | 32 | Not measured | 52 | 8 | 0.9 | 89.6%, well above |

<details><summary>Re-record the walkthrough yourself</summary>

```bash
docker compose up -d
cd frontend
npx tsx e2e/walkthrough.ts                                  # video + 17 key frames -> docs/walkthrough/
cd .. && ml-service/.venv/Scripts/python docs/walkthrough/make_gif.py   # animated GIF for this README
```
</details>

### Step 1 — Animated Landing Page (`/`)
A scroll-driven introduction featuring a procedurally rendered 2D canvas glass pancreas (`organ-scene.ts`), medical photography cards (with Unsplash photographer credits), a live **"What the models say"** arc carousel loaded from `/api/models/compare`, and the educational disclaimer.

![Landing Page Hero](docs/screenshots/01_landing.png)
![Landing Page Medical Cards and Live Dataset Count](docs/screenshots/02_landing_cards.png)

### Step 2 — Overview Dashboard (`/dashboard`)
Displays the selected **Random Forest** KPI tiles (`87.0%` test recall, `64.0%` specificity, `0.808` test ROC-AUC, `0.034` ECE), the validation-only composite leaderboard across all 6 models, the colour-coded test confusion matrix (`TP=47, FN=7, FP=36, TN=64`), and live system health (`Backend`, `ML Service`, `PostgreSQL`).

![CRM Dashboard](docs/screenshots/03_dashboard.png)

### Step 3 — Live Prediction Workspace (`/predict`)
Inputs are grouped into **Laboratory**, **Body measurements**, and **Profile & history**, with inline units and explicit **"Not measured"** toggles (replacing the raw `0` convention). Submitting runs the trained model and renders a probability gauge with the screening threshold marker (`24%` for RF) plus top SHAP feature drivers.

![Prediction Result and SHAP Drivers](docs/screenshots/04_prediction_result.png)

### Step 4 — Plain-Language AI Explanation & Healthy Habits
Opening the **AI explanation & habits** tab calls `POST /api/insights/ai`. It explains why the model scored the patient as it did using only the computed SHAP values, gives 6 evidence-based lifestyle habits, and advises when to consult a clinician (using Gemini/Grok if configured, or the built-in deterministic fallback offline).

![AI Explanation and Habits Tab](docs/screenshots/05_ai_explanation.png)

### Step 5 — Model Comparison (`/compare`) & Explainable AI (`/explain`)
Explore side-by-side CV/OOF/test metrics, ROC/PR/calibration curves, validation-only selection sensitivity, global SHAP feature shares, interaction heatmaps, and LIME vs. SHAP local comparisons per model.

![Model Comparison Page](docs/screenshots/06_model_comparison.png)
![Explainable AI Page](docs/screenshots/07_explainable_ai.png)

### Step 6 — Dataset Explorer (`/dataset`), Experiments (`/experiments`) & Model Info (`/models`)
Inspect Pima data quality checks, invalid-zero audits, and all **12 mandatory EDA/evaluation graphs** with computed observations, browse **Experiments A–D**, and review persisted model versions, hyperparameters, and prediction history.

![Dataset Explorer](docs/screenshots/08_dataset_explorer.png)
![Research Experiments](docs/screenshots/09_experiments.png)
![Model Information](docs/screenshots/10_model_information.png)

### Step 7 — Responsive Mobile Layout & Installable PWA
Below `1100 px` the sidebar collapses to an icon rail; below `900 px` it becomes a slide-out drawer; below `720 px` a native-feeling bottom tab bar appears. Production builds include a service worker (`ngsw-config.json`) for offline research browsing and browser PWA installation.

| Mobile Dashboard | Mobile Prediction |
|---|---|
| ![Mobile Dashboard](docs/screenshots/11_mobile_dashboard.png) | ![Mobile Prediction](docs/screenshots/12_mobile_prediction.png) |

---

## 4. Datasets & Leakage-Free Preprocessing

### Primary Dataset — Pima Indians Diabetes Database
* **Source:** Kaggle `uciml/pima-indians-diabetes-database` (NIDDK / Smith et al., 1988), stored at [ml-service/data/raw/diabetes.csv](ml-service/data/raw/diabetes.csv).
* **Identity & Integrity:** `pima-indians-diabetes-v1-768` · SHA-256 `27939f6c904b6c58a3ae9fe48a50cefadd42b46ce92ebad9cb4114334b28ee66`. `load_split()` verifies the file hash and **never** fabricates synthetic data.
* **Cohort:** **768 rows × 9 columns**, female patients of Pima Indian heritage aged ≥ 21 (`500` non-diabetic `65.1%`, `268` diabetic `34.9%`; imbalance `1.87 : 1`; `0` explicit nulls; `0` duplicates).
* **Stratified 80:20 Split (`seed = 42`):** **614 training rows** (`400` negative, `214` positive) and **154 test rows** (`100` negative, `54` positive), persisted in [ml-service/results/split.json](ml-service/results/split.json).

| Feature | Unit | Raw Mean ± SD | Valid Range | Invalid Zeros (`0 → NaN`) | Train Imputation Median | API Accepted Range (`chopper.yaml`) |
|---|---|---|---|---|---|---|
| `Pregnancies` | count | 3.85 ± 3.37 | 0 – 17 | *(legitimate zeros)* | 3.00 | `[0, 20]` (int) |
| `Glucose` | mg/dL (2-h OGTT) | 120.89 ± 31.97 | 44 – 199 | 5 (0.65%) | 117.00 | `[0, 300]` (`0` = not measured) |
| `BloodPressure` | mm Hg (diastolic) | 69.11 ± 19.36 | 24 – 122 | 35 (4.56%) | 72.00 | `[0, 200]` (`0` = not measured) |
| `SkinThickness` | mm (triceps) | 20.54 ± 15.95 | 7 – 99 | 227 (29.56%) | 29.00 | `[0, 100]` (`0` = not measured) |
| `Insulin` | µU/mL (2-h serum) | 79.80 ± 115.24 | 14 – 846 | 374 (48.70%) | 125.00 | `[0, 1000]` (`0` = not measured) |
| `BMI` | kg/m² | 31.99 ± 7.88 | 18.2 – 67.1 | 11 (1.43%) | 32.40 | `[0, 80]` (`0` = not measured) |
| `DiabetesPedigreeFunction` | unitless | 0.472 ± 0.331 | 0.078 – 2.42 | — | 0.3825 | `[0.0, 3.0]` |
| `Age` | years | 33.24 ± 11.76 | 21 – 81 | — | 29.00 | `[18, 120]` (int) |

### Preprocessing Pipeline (`training/preprocessing.py`)
```text
ZeroAsMissing(Glucose, BloodPressure, SkinThickness, Insulin, BMI)   # stateless: 0 -> NaN
  -> SimpleImputer(strategy="median")                                 # medians learned inside training folds only
  -> StandardScaler()                                                 # LR, KNN, SVM only (trees evaluated unscaled)
  -> Estimator
```
* **Outliers:** Retained (medical extremes such as Insulin `846 µU/mL` or BMI `67.1 kg/m²` are plausible; median imputation, shallow tree depth, and regularization limit their impact).
* **Secondary Dataset (Notebook 12 only):** **CDC Diabetes Health Indicators (BRFSS 2015)** (`253,680` rows, `21` features, `13.93%` self-reported diabetes/prediabetes). Analyzed independently and **not merged** with Pima because 6 of 8 Pima features have no CDC equivalent and targets differ.

---

## 5. Models, Calibration, Thresholds & Model Selection

All 6 models were tuned with 5-fold stratified CV (`ROC-AUC` refit) on the 614-row training split, calibrated on OOF training predictions (lowest OOF Brier score), and assigned the highest threshold reaching **≥ 85% OOF recall**.

| Model | Tuning & Winning Hyperparameters | CV ROC-AUC | Calibrator | Thr | Test ROC-AUC (95% CI) | Test Recall | Test Spec | Test F1 | Test Brier |
|---|---|---|---|---|---|---|---|---|---|
| **Logistic Regression** (`02`) | Grid (112): Elastic-net (`C=0.316`, `l1_ratio=0.75`) | 0.845 ± 0.051 | Raw | 0.22 | 0.811 (0.739–0.875) | **0.889** | 0.610 | 0.681 | 0.176 |
| **KNN** (`03`) | Grid (300): `K=46`, Manhattan, distance weights | 0.828 ± 0.054 | Sigmoid | 0.25 | 0.813 (0.736–0.878) | 0.870 | 0.640 | 0.686 | 0.168 |
| **Decision Tree** (`04`) | Grid (1000): Gini, `max_depth=6`, `min_leaf=20`, balanced | 0.820 ± 0.046 | Isotonic | 0.27 | 0.815 (0.736–0.881) | 0.852 | **0.670** | **0.692** | **0.164** |
| **Random Forest** (`05`, **Selected**) | Random (80): `100` trees, `max_depth=5`, `max_features=0.5` | 0.841 ± 0.045 | **Raw** | **0.24** | 0.808 (0.729–0.876) | **0.870** | 0.640 | 0.686 | 0.169 |
| **XGBoost** (`06`) | Random (120): `100` trees, `lr=0.02`, `depth=3`, `spw=1.869` | 0.837 ± 0.043 | Sigmoid | 0.22 | **0.816** (0.744–0.880) | 0.852 | 0.600 | 0.657 | 0.169 |
| **SVM (RBF)** (`07`) | Grid (122): RBF, `C=10`, `gamma=0.003`, balanced | **0.848 ± 0.051** | Sigmoid | 0.24 | 0.812 (0.739–0.877) | 0.870 | 0.630 | 0.681 | 0.170 |

### Why Random Forest Was Selected (`08_model_comparison.ipynb`)
Because test ROC-AUC confidence intervals (`±0.070`) overlap completely on `n = 154`, CHOPPER selects its final model **exclusively on validation metrics** (`model_selection.json`):

$$\text{Composite} = 0.30\,\text{ROC-AUC}_{cv} + 0.20\,\text{Recall}_{oof} + 0.15\,F1_{oof} + 0.10\,\text{Precision}_{oof} + 0.10\,\text{PR-AUC}_{cv} + 0.15\,(1-\text{Brier}_{oof})$$

* **Random Forest ranks #1 (`0.7842`)** ahead of SVM (`0.7822`), Logistic Regression (`0.7803`), XGBoost (`0.7747`), Decision Tree (`0.7709`), and KNN (`0.7709`), and **wins under all 5 sensitivity weightings** (primary, equal, discrimination-heavy, screening-heavy, calibration-heavy).
* It achieves the **highest CV PR-AUC (`0.757`)**, the **lowest test Expected Calibration Error (`ECE = 0.034`)**, and cuts missed diabetic test cases from **25** (at threshold `0.50`, recall `53.7%`) down to **7** (at `0.24`, recall **`87.0%`**, `TP=47, FN=7, FP=36, TN=64`).

---

## 6. Explainable AI (SHAP & LIME) & Research Experiments

### SHAP & LIME Findings
* **Model-Appropriate Explainers (100-row background):** `TreeExplainer` (RF, DT, XGBoost), `LinearExplainer` (LR), `ExactExplainer` over all $2^8 = 256$ coalitions (KNN, SVM). Additivity (`base + Σ SHAP = output`) is asserted in every notebook and pytest (`max error ≤ 4.74×10⁻³`, down to `8.88×10⁻¹⁶` for LR).
* **Dominant Drivers:** `Glucose` is #1 for every model (`31–47%` share of mean `|SHAP|`; RF `40.0%`), followed by `BMI` (`19–26%` for five models; `Age` is #2 for KNN). Tree ensembles capture **Glucose × BMI** and **Glucose × Age** interactions.
* **LIME Cross-Check:** Local LIME explanations overlapped with SHAP's top-3 features on `2.0–2.5 / 3` features and agreed in direction on `68.8–93.8%` of features (**`93.8%` on Random Forest**). CHOPPER serves exact SHAP in the API and shows LIME as an offline/UI cross-check.

### Research Experiments (`09`–`12`)
| Experiment | Notebook | Key Finding |
|---|---|---|
| **A — Class Imbalance** | `09_experiment_class_imbalance.ipynb` | Class-weighting, SMOTE, and random undersampling changed CV ROC-AUC by `≤ 0.011` while distorting probabilities (higher Brier scores). Post-training calibration + threshold tuning works better. |
| **B — Feature Selection** | `10_experiment_feature_selection.ipynb` | `Glucose` alone achieves CV ROC-AUC `0.797` vs. `0.845` (full); RFE with 3 features reaches `0.842`. All 8 cheap features are kept since full models are never worse. |
| **C — Robustness** | `11_experiment_robustness.ipynb` | Under `20% SD` Gaussian noise, LR drops only `0.007` AUC vs. DT `0.030`. Extreme Glucose injections cut AUC by `−0.044` (motivating API bounds). Across 20 alternative splits, split SD (`~0.024`) exceeds single-split gaps between models. |
| **D — CDC BRFSS 2015** | `12_experiment_cdc_dataset.ipynb` | On `253,680` US survey rows (`13.93%` positive), XGBoost achieves test ROC-AUC `0.827` (PR-AUC `0.421`, fold SD `≤ 0.0023`). Top CDC SHAP drivers are `GenHlth`, `HighBP`, `Age`, `BMI`. |

---

## 7. AI Explanation & Safety Guardrails (Gemini / Grok)

The **AI explanation & habits** tab (`POST /api/insights/ai` in [AiInsightService.java](backend/src/main/java/com/chopper/service/AiInsightService.java)) turns SHAP numbers into plain language:
* **Zero Free-Text Injection:** Spring Boot recomputes `ml.predict(...)` server-side from validated numbers and sends **only structured measurements + SHAP values** to the LLM (`gemini` or `grok`). API keys never leave the server.
* **Strict Safety Filter (`AiInsightService.UNSAFE`):** Parses strict JSON, clips lengths, and rejects or strips any output containing diagnostic claims (`"you have diabetes"`), medication changes, dosages (`mg`/`iu`/`units`), supplements, or herbal "cures".
* **Offline Fallback & Rate Limiting:** Defaults to a deterministic, rule-based explanation + 6 general healthy habits when `AI_PROVIDER=none` or if an LLM response fails validation. Requests are rate-limited per IP (`AI_REQUESTS_PER_MINUTE`, default `10`).

---

## 8. Quick Start & Public Hosting Guide (Let Anyone Use It)

All trained `model.joblib` bundles, results, and graphs are pre-built inside `ml-service/`. Anyone can launch or host the complete 4-container stack with Docker.

### A. Run Locally in 60 Seconds (Docker Compose)

1. **Copy the environment template** and configure secrets:
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   ```env
   ADMIN_PASSWORD=choose-a-strong-password
   DB_PASSWORD=choose-a-db-password
   # Optional LLM explanations: none | gemini | grok
   AI_PROVIDER=none
   GEMINI_API_KEY=
   GEMINI_MODEL=gemini-3.1-flash-lite,gemini-3.6-flash,gemini-3.5-flash   # tried in order (automatic fallback)
   XAI_API_KEY=
   GROK_MODEL=grok-4-fast
   AI_REQUESTS_PER_MINUTE=10
   ```
2. **Build and start all 4 services:**
   ```bash
   docker compose up --build -d
   ```
3. **Verify health & open the app:**
   | Service | Local URL | Purpose |
   |---|---|---|
   | **Angular PWA (Main App)** | `http://localhost:8081` | Public web app & `/api/*` same-origin proxy |
   | **Spring Boot Swagger UI** | `http://localhost:8080/swagger-ui.html` | Interactive OpenAPI docs |
   | **Spring Boot Health** | `http://localhost:8080/actuator/health` | Backend, PostgreSQL & ML-service health |
   | **FastAPI ML Docs** | `http://localhost:8000/docs` | Internal ML inference & metrics API |

---

### B. Host Publicly So Anyone Can Use It

Because `frontend/nginx.conf` proxies `/api/*` straight to `http://backend:8080` on the internal Docker network, **you only ever need to expose port `8081` publicly over HTTPS**. Using HTTPS also unlocks browser **PWA installation ("Install app")** and **offline Service Worker caching**.

#### Option 1 — Instant Public Demo Link (No Domain or Port-Forwarding Required)
Use **Cloudflare Tunnel (`cloudflared`)** while `docker compose up -d` is running:
```bash
cloudflared tunnel --url http://localhost:8081
```
This gives you an instant `https://<random>.trycloudflare.com` URL that anyone on desktop or mobile can open immediately (no router port-forwarding needed).

#### Option 2 — Permanent public site on a cloud VM (HTTPS, one command)
A ready-made production overlay is included: `deploy/docker-compose.prod.yml` and `deploy/Caddyfile`.
1. Rent a small Linux VM (2 vCPU / 4 GB RAM, Ubuntu 24.04) and point a domain's DNS **A record** at it. Open ports 22/80/443 only.
2. Install Docker, clone the repo, `cp .env.example .env`, and set `CHOPPER_DOMAIN`, `ADMIN_PASSWORD`, `DB_PASSWORD` and (optionally) `GEMINI_API_KEY`.
3. Start it:
   ```bash
   docker compose -f docker-compose.yml -f deploy/docker-compose.prod.yml up -d --build
   ```
   **Caddy** obtains HTTPS certificates automatically. Only ports 80/443 are public; PostgreSQL, the ML service and the API stay internal, and every container restarts automatically.

➡ **Step-by-step guide with verification, backups, updates and troubleshooting:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

#### Option 3 — Hosting Checklist Before Sharing Publicly
* Change `ADMIN_PASSWORD` and `DB_PASSWORD` from defaults (`change-me` / `chopper`).
* Keep `PREDICTION_STORE_INPUTS=false` (privacy default: only model name, probability, threshold, and top 3 feature names are persisted—never raw patient values).
* If enabling Gemini/Grok on a public demo, keep `AI_REQUESTS_PER_MINUTE=10` (or lower) to protect API quota.
* Keep `AI_PROVIDER=none` if you want zero external API dependency—the built-in explanation works 100% offline.

---

## 9. Local Development & Notebooks

### ML Service & Jupyter Notebooks (Python 3.11)
```bash
cd ml-service
python -m venv .venv
.venv\Scripts\activate              # Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt && pip install -e .

python scripts/build_notebooks.py   # regenerate 01-12 .ipynb from scripts/nbdefs/
python scripts/run_notebooks.py     # execute all 12 notebooks in order (~10 min)
uvicorn app.main:app --port 8000    # serve saved artifacts
pytest                              # run 31 ML/API tests
```
*Note: Notebook 12 uses `cdc_diabetes_health_indicators.csv` (optional for Docker runtime, excluded from the Docker image).*

### Spring Boot Backend (Java 21)
```bash
cd backend
./mvnw test                         # 48 tests (includes Testcontainers PostgreSQL 16; requires Docker)
./mvnw spring-boot:run              # requires PostgreSQL (:5432) and FastAPI (:8000)
```

### Angular Frontend (Node 24)
```bash
cd frontend
npm ci
npm start                           # http://localhost:4200 (proxies /api -> :8080)
npx ng test --watch=false           # 18 Vitest unit tests
npm run e2e                         # 3 Playwright E2E tests against running Compose stack
```

### Academic Word / PDF Report Build
```bash
ml-service/.venv/Scripts/python report/build_docx.py          # Markdown -> print HTML (+ downscaled figures)
ml-service/.venv/Scripts/python report/build_docx_native.py   # -> report/CHOPPER_Report.docx (native Word, pictures embedded)
node report/export_pdf.mjs                                    # -> report/CHOPPER_Report.pdf (headless Edge)
powershell -ExecutionPolicy Bypass -File report/finish_docx.ps1   # optional: refresh the Word table of contents
```

---

## 10. API Reference & Database Schema

### Public REST Endpoints (Spring Boot `:8080`, proxied at `/api/*`)
| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/predictions` | Public | Score one patient (`{model?, features{8}, topK?}`); persists minimal record & returns SHAP breakdown |
| `POST` | `/api/predictions/batch` | Public | Score `1..500` patient records |
| `GET` | `/api/predictions` · `/{id}` | Public | Paginated prediction history (`page`, `size` 1..100) |
| `GET` | `/api/models` · `/{name}` | Public | Model catalog synced in PostgreSQL |
| `GET` | `/api/models/compare` | Public | Full comparison & validation-only selection (`notebook 08`) |
| `GET` | `/api/models/{name}/metrics` | Public | CV, OOF, test, calibration, threshold & overfitting metrics |
| `GET` | `/api/explain/{name}` | Public | Global/local SHAP, LIME, feature importances & graph URLs |
| `GET` | `/api/dataset/summary` · `/graphs` | Public | Pima metadata + 12 mandatory graphs with observations |
| `GET` | `/api/graphs/**` | Public | Path-validated PNG proxy (`Cache-Control: max-age=1h`) |
| `GET` | `/api/experiments` · `/{key}` | Public | Experiments A–D (`class_imbalance`, `feature_selection`, `robustness`, `cdc_dataset`) |
| `GET` / `POST` | `/api/insights/ai/status` · `/api/insights/ai` | Public (rate-limited) | AI provider status and plain-language SHAP explanation + healthy habits |
| `GET` | `/api/system/status` · `/actuator/health` | Public | Backend, ML service, and PostgreSQL live health |
| `POST` / `DELETE` | `/api/admin/sync` · `/api/admin/predictions` | HTTP Basic (`ROLE_ADMIN`) | Idempotent ML catalog re-sync / purge prediction history |

### PostgreSQL Schema (`database/migrations/V1__initial_schema.sql`)
* `ml_model` → `model_version` → `model_metric` (`cv`, `validation_oof`, `test`, `test_default` splits; 47 metrics per model)
* `experiment` → `experiment_result` (Experiments A–D findings)
* `dataset_metadata` (dataset ID, SHA-256, dimensions, prevalence, class counts)
* `prediction_record` (timestamp, model, version, class, probability, threshold, top-3 SHAP features; `input_features` `NULL` unless `PREDICTION_STORE_INPUTS=true`)

---

## 11. Automated Test Suite (100 Tests)

| Layer | Runner | Count | Verified Coverage |
|---|---|---|---|
| **ML Service** | `pytest` | **31** | `ZeroAsMissing` & train-only medians, split stratification, ECE/threshold math, artifact reload & exact probability reproduction for all 6 models, SHAP additivity across all 6 models, FastAPI endpoints, monotonic glucose sanity check, range rejection, path-traversal protection |
| **Backend** | `JUnit 5` + Testcontainers | **48** | Controller validation & RFC 7807 error mapping (`400/401/404/429/502/503`), privacy-preserving persistence, `MlServiceClient` & `LlmClient` wire-format tests (`MockRestServiceServer`), AI safety filter (negation-aware), Gemini model fallback & retries, built-in explanation fallback, JPA repositories, and full idempotent catalog sync on PostgreSQL 16 |
| **Frontend** | `Vitest` | **18** | Reactive form bounds & "Not measured" toggles, API error mapping, prediction + SHAP rendering, AI tab loading, landing data carousel, responsive app shell |
| **End-to-End** | `Playwright` (Edge) | **3** | Browser → Spring Boot → FastAPI → LR prediction matches direct ML service output to 12 decimal places; invalid inputs blocked in UI & backend; all 12 mandatory graphs load via `/api/graphs/**` |

---

## 12. Repository Structure & Pinned Versions

```text
Chopper/
├── frontend/                  Angular 22.3 PWA (pages/, landing/, core/, shared/, e2e/, nginx.conf)
├── backend/                   Spring Boot 4.1.3 (controller, service, dto, client, entity, repository, security, exception)
├── ml-service/
│   ├── app/                   FastAPI inference & asset service (main.py, registry.py, schemas.py)
│   ├── training/              Shared ML library (config, data, preprocessing, evaluation, explain, artifacts, plots, workflow)
│   ├── notebooks/             12 executed Jupyter notebooks (01_dataset_exploration .. 12_experiment_cdc_dataset)
│   ├── scripts/               build_notebooks.py, run_notebooks.py, nbdefs/
│   ├── artifacts/             <model>/model.joblib + metadata.json
│   ├── graphs/                mandatory/ (1-12 + graphs.json), eda/, comparison/, experiments/, <model>/
│   ├── results/               split.json, dataset_metadata.json, comparison.json, model_selection.json, <model>/, experiments/
│   ├── config/chopper.yaml    Central seed, split, CV, threshold, calibration, and API range configuration
│   └── tests/                 31 pytest tests
├── database/migrations/       V1__initial_schema.sql (Flyway)
├── report/                    CHOPPER_Report.md/.docx/.pdf + build_docx.py, build_docx_native.py, export_pdf.mjs
├── docs/                      ARCHITECTURE.md, DEPLOYMENT.md, REPRODUCIBILITY.md, architecture.png, screenshots/, walkthrough/, landing/
├── deploy/                    docker-compose.prod.yml + Caddyfile (public HTTPS hosting)
├── docker-compose.yml         Full 4-container orchestration
└── demo.mp4                   Landing motion reference study
```

**Core Runtime Versions:** Python `3.11.9` · NumPy `2.1.3` · pandas `2.2.3` · SciPy `1.15.3` · scikit-learn `1.6.1` · imbalanced-learn `0.13.0` · XGBoost `2.1.4` · SHAP `0.47.2` · LIME `0.2.0.1` · FastAPI `0.115.12` · Java `21` · Spring Boot `4.1.3` · PostgreSQL `16` · Angular `22.3` · Chart.js `4` · Playwright `1.65`.

---

## 13. Limitations

* **Cohort Scope & Missingness:** Trained on 768 historical records of Pima women aged ≥ 21 with heavy missingness in `Insulin` (48.7%) and `SkinThickness` (29.6%).
* **Statistical Power:** With 154 test patients (54 diabetic), test ROC-AUC confidence intervals are ~±0.07—models perform similarly and are not externally clinically validated.
* **Associational Explanations:** SHAP and LIME describe how the trained models weight inputs; they do not establish biological or medical causation.
* **Not Clinical Software:** Designed strictly as an educational Second Year, Semester 3, Sprint 2 class project.

---

## 14. Course Context & Acknowledgements

| | |
|---|---|
| **Course** | Second Year · Semester 3 |
| **Sprint** | Sprint 2 — Class Project |
| **Deliverables** | Working full-stack app · 12 executed notebooks · 6 trained models · 13-chapter report (Word + PDF) · walkthrough video · hosting setup |
| **Dataset credit** | Pima Indians Diabetes Database (NIDDK; Smith et al., 1988) via Kaggle/UCI; CDC Diabetes Health Indicators (UCI id 891) |
| **Photography** | Medical photos from Unsplash (CDC, National Cancer Institute, Sweet Life and others), credited on the landing page |

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
