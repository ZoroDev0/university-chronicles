# Phase 2 — Public Dataset Research, Provenance Audit & Acquisition Report

**Audit Date:** 2026-12-12  
**Guiding Principle:** Preserve original dataset semantics, verify primary publishers and licences, never fabricate uninspected statistics, and never commit or redistribute restricted third-party data files.

---

## 1. Dataset Evaluation Matrix

| Dataset | Original Publisher | Graph Profile & Semantics | Directionality | Licence | Local File Inspected? | Verified / Published Scale | Data Quality & Graph Suitability | Integration Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Bitcoin OTC Trust Network** (`soc-sign-bitcoinotc`) | Stanford SNAP (Kumar et al., IEEE ICDM 2016) | `TRUST_NETWORK` (Bitcoin trader who-trusts-whom network; **NOT** verified bank accounts) | Directed & Signed (`[-10, +10]`) | Academic / Research use (SNAP; cite Kumar et al. 2016) | **YES** (SHA-256 verified) | **5,881** trader IDs, **35,592** directed signed edges, **21,492** undirected projected edges, **4** WCCs `[5875, 2, 2, 2]` | **Excellent:** 0 self-loops, 0 missing, 0 malformed, 14,100 reciprocal pairs collapse cleanly on explicit undirected projection. Directly downloadable over HTTPS. | **Tier 1 — Integrate First** |
| **Bitcoin Alpha Trust Network** (`soc-sign-bitcoinalpha`) | Stanford SNAP (Kumar et al., IEEE ICDM 2016) | `TRUST_NETWORK` (Bitcoin trader who-trusts-whom network; **NOT** verified bank accounts) | Directed & Signed (`[-10, +10]`) | Academic / Research use (SNAP; cite Kumar et al. 2016) | **YES** (SHA-256 verified) | **3,783** trader IDs, **24,186** directed signed edges, **14,124** undirected projected edges, **5** WCCs `[3775, 2, 2, 2, 2]` | **Excellent:** 0 self-loops, 0 missing, 0 malformed, 10,062 reciprocal pairs. Fast secondary real-world signed trust graph ideal for interactive Graph Explorer & Algorithm Lab. | **Tier 1 — Integrate First** |
| **Elliptic Bitcoin Dataset** (`ellipticco/elliptic-data-set`) | Elliptic (Weber et al., KDD Workshop 2019) | `TRANSACTION_FLOW` (Bitcoin **transactions**, NOT bank accounts) | Directed (`txId1 -> txId2`) | **CC BY-NC-ND 4.0** (Non-Commercial, No-Derivatives — **no redistribution**) | No (requires user Kaggle auth) | *Published:* 203,769 tx nodes, 234,355 directed edges, 49 time steps (4,545 illicit, 42,019 licit, 157,205 unknown) | **High research value:** Ideal medium-large real transaction graph (~204k nodes) testing scalability and explicit undirected projection. Must never be mislabeled as ordinary bank accounts. | **Tier 1B — Profile Ready (User-Staged Kaggle Download)** |
| **PaySim Mobile Money** (`ealaxi/paysim1`) | Lopez-Rojas, Elmir & Axelsson (EMSS 2016) | `TRANSACTION_FLOW` (**Simulated** mobile-money `C*` customer & `M*` merchant transfers) | Directed (`nameOrig -> nameDest`) | **CC BY-SA 4.0** (Kaggle; cite EMSS 2016) | No (requires user Kaggle auth) | *Published:* 6,362,620 simulated tx rows (~493.5 MB CSV), 743 hourly steps, 8,213 `isFraud=1` | **Good for streaming stress tests:** Clearly simulated (not live bank logs); balance columns reflect simulator cancellation mechanics. Requires streaming JDBC batching or step-window slicing. | **Tier 2 — Profile Ready (Streaming Stress Dataset)** |
| **IBM AML (`HI-Small_Trans.csv`)** | IBM Research (Altman et al., NeurIPS 2023) | `TRANSACTION_FLOW` (**Simulated** multi-bank account transfers) | Directed (`FromBank:Acc -> ToBank:Acc`) | **CDLA-Sharing-1.0** | No (requires user Kaggle auth) | *Published:* 5,078,345 simulated tx rows, ~518,573 accounts, ~5,177 laundering rows | **Strong AML typology realism:** Requires composite `Bank:Account` vertex IDs to prevent cross-bank account ID collisions. Good optional Tier-2 large dataset. | **Tier 2 — Optional Profile Ready** |
| **Mendeley Graph Fraud Dataset** (`44mf2jwkxc`, DOI `10.17632/44mf2jwkxc.1`) | Adnan Malik via Mendeley Data (Issued 2026-09-01) | Reported financial transaction network (GNN/GraphSAGE study) | Unverified until files inspected | **CC-BY-4.0** (verified via DataCite DOI API) | **NO** (`HTTP 403` on automated API; files uninspected) | **Not verified** (DataCite reports empty `sizes`/`formats`; no fabricated counts) | **HOLD:** Per Brief §5.1.C, MUST NOT be integrated until actual archive files are manually downloaded and inspected for exact schema, node/edge definitions, and quality. | **HOLD — Pending Manual File Inspection** |
| **Deterministic Synthetic Fixtures** (`datasets/samples/`) | Internal (`synth-fixture-gen-1.0.0`) | `SYNTHETIC_UNDIRECTED` (clearly marked 100% synthetic) | Undirected | Project internal test fixtures | **YES** (SHA-256 verified) | 7 topology fixtures (`V=0` to `V=120`) + 1 malformed validation suite | **100% deterministic & reproducible:** Covers empty, isolated, chain, star, multi-cluster + duplicates, canonical 4-node incremental demo, and mixed realistic demo. | **Tier 0 — Bundled for Unit/QA/Demo** |

---

## 2. Detailed Dataset Audits & Evidence

### 2.1 Stanford SNAP — Bitcoin OTC & Bitcoin Alpha *(Locally Downloaded & Inspected)*
- **Authoritative Sources:**
  - `https://snap.stanford.edu/data/soc-sign-bitcoin-otc.html` (`soc-sign-bitcoinotc.csv.gz`)
  - `https://snap.stanford.edu/data/soc-sign-bitcoin-alpha.html` (`soc-sign-bitcoinalpha.csv.gz`)
- **Primary Publication & Citation:** S. Kumar, F. Spezzano, V. S. Subrahmanian, and C. Faloutsos, *"Edge Weight Prediction in Weighted Signed Networks,"* IEEE ICDM 2016, pp. 221–230.
- **Empirical Inspection Results (verified via `datasets/tools/inspect_dataset.py` on 2026-12-12):**
  - **`soc-sign-bitcoinotc.csv.gz`:**
    - File size: `397,258` bytes | SHA-256: `6424ac981dad3a019f697fc1b9fcd85c19d8d9f039797758e9ffb6fea100c373`
    - Schema: Headerless CSV — `SOURCE, TARGET, RATING, TIME` (Unix timestamp)
    - Records: `35,592` rows, `0` missing IDs, `0` malformed rows, `0` self-loops, `0` duplicate directed edges
    - Vertices: `5,881` distinct anonymous trader accounts
    - Signed ratings: `-10` to `+10` (`3,563` negative distrust ratings, `32,029` positive trust ratings)
    - Undirected Projection (WCC): Collapses `14,100` reciprocal directed pairs into **`21,492` unique undirected edges**, yielding **`4` weakly connected components** of exact sizes **`[5875, 2, 2, 2]`** and `0` isolated vertices.
  - **`soc-sign-bitcoinalpha.csv.gz`:**
    - File size: `149,480` bytes | SHA-256: `3a178611b9c2f39c9a0dc75936f28557317f1733319b49da4838232b3757cd76`
    - Records: `24,186` rows, `0` missing IDs, `0` malformed rows, `0` self-loops, `0` duplicate directed edges
    - Vertices: `3,783` distinct anonymous trader accounts
    - Signed ratings: `-10` to `+10` (`1,536` negative, `22,650` positive)
    - Undirected Projection (WCC): Collapses `10,062` reciprocal directed pairs into **`14,124` unique undirected edges**, yielding **`5` weakly connected components** of exact sizes **`[3775, 2, 2, 2, 2]`** and `0` isolated vertices.
- **Why They Are Valuable:** Unlike synthetic logs, these are **real-world financial counterparty trust networks** explicitly created by Bitcoin OTC/Alpha users to track counterparty trustworthiness and warn against scammers. Because they are moderate in size (~3.8k–5.9k nodes), they run smoothly on both local hardware and Railway free/starter tiers, directly showcase undirected projection of directed graphs (with huge reciprocal-edge collapse!), and are directly downloadable with zero credential friction.

---

### 2.2 Elliptic Bitcoin Transaction Dataset *(Profile Ready — User-Staged Kaggle Download)*
- **Authoritative Source:** `https://www.kaggle.com/datasets/ellipticco/elliptic-data-set` (Official publisher account: `ellipticco`)
- **Primary Publication:** M. Weber et al., *"Anti-Money Laundering in Bitcoin: Experimenting with Graph Convolutional Networks for Financial Forensics,"* KDD Workshop on Anomaly Detection in Finance, 2019 (`arXiv:1908.02591`).
- **Licence Verification:** **CC BY-NC-ND 4.0** (Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International).
  - **Strict Compliance Rule:** Because of the **NoDerivatives (ND)** and **NonCommercial (NC)** terms, **raw or transformed Elliptic files MUST NEVER be committed to Git or redistributed** with this repository. Only our ingestion profile (`elliptic-bitcoin.profile.json`) and acquisition instructions are versioned.
- **Semantic Preservation Rules:**
  - Nodes are **Bitcoin transactions** (`node_type = TRANSACTION`), **NOT** ordinary bank accounts.
  - Edges (`txId1 -> txId2` in `elliptic_txs_edgelist.csv`) are **directed Bitcoin payment flows** occurring strictly within the same discrete time step (`1..49`).
  - Original class labels (`1` = illicit, `2` = licit, `unknown` = unlabeled) from `elliptic_txs_classes.csv` are stored purely as upstream `source_label` metadata — never extrapolated into automated fraud accusations.
  - Connected-component algorithms execute over an explicitly documented `UNDIRECTED_PROJECTION` (weakly connected components) while preserving directed edge orientation in `graph_edges`.
- **Download Constraint & Alternative Acquisition:** No local Kaggle API token (`~/.kaggle/kaggle.json`) is present in this environment. Users acquire the dataset legally under their own Kaggle account:
  ```bash
  kaggle datasets download -d ellipticco/elliptic-data-set -p datasets/staging/elliptic --unzip
  python datasets/tools/inspect_dataset.py datasets/staging/elliptic/elliptic_txs_edgelist.csv --source-col txId1 --target-col txId2
  ```

---

### 2.3 PaySim Synthetic Mobile Money Dataset *(Profile Ready — User-Staged Kaggle Download)*
- **Authoritative Source:** `https://www.kaggle.com/datasets/ealaxi/paysim1` (Original simulator author Edgar Lopez-Rojas)
- **Primary Publication:** E. A. Lopez-Rojas, A. Elmir, and S. Axelsson, *"PaySim: A Financial Mobile Money Simulator for Fraud Detection,"* 28th European Modeling and Simulation Symposium (EMSS), 2016.
- **Licence Verification:** **CC BY-SA 4.0** (Kaggle distribution; mandatory citation of EMSS 2016).
- **Semantic Preservation Rules:**
  - Explicitly labeled as **SIMULATED mobile-money transactions**, never live bank accounts.
  - Directed edge transformation: `nameOrig` (`C*` customer account) $\to$ `nameDest` (`C*` customer or `M*` merchant), mapping `type` (`CASH_IN`, `CASH_OUT`, `DEBIT`, `PAYMENT`, `TRANSFER`) to `relationship_type`, `amount` to `weight`, and `step` (`1..743` hours) to `event_step`.
  - Upstream simulator caveat documented: post-transaction balance fields for `isFraud = 1` rows reflect simulator interception/cancellation logic and are stored strictly as auxiliary attributes, not predictive leakage features.
  - Streaming ingestion profile (`paysim-mobile-money.profile.json`) supports bounded JDBC batches (5,000 rows) and optional time-step windowing (e.g., first 168 hourly steps = 7 simulated days) for responsive PostgreSQL deployments on Railway alongside full-file local streaming tests.

---

### 2.4 IBM Transactions for Anti-Money Laundering (AML) *(Optional Tier-2 Candidate)*
- **Authoritative Source:** `https://www.kaggle.com/datasets/ealtman2019/ibm-transactions-for-anti-money-laundering-aml` (Official IBM Research publisher: Erik Altman)
- **Primary Publication:** E. Altman et al., *"Realistic Synthetic Financial Transactions for Anti-Money Laundering Models,"* NeurIPS 2023 Datasets & Benchmarks Track.
- **Licence Verification:** **CDLA-Sharing-1.0** (Community Data License Agreement — Sharing — Version 1.0).
- **Graph Engineering Insight:** In `HI-Small_Trans.csv`, account strings can repeat across different banks; our import profile (`ibm-aml-hi-small.profile.json`) mandates composite vertex identifiers `{From Bank}:{Account}` $\to$ `{To Bank}:{Account.1}` to guarantee semantic graph correctness.

---

### 2.5 Mendeley Graph-Based Financial Fraud Detection Dataset (`44mf2jwkxc`) *(HOLD — Pending Manual Inspection)*
- **Authoritative Verification (DataCite DOI API `https://api.datacite.org/dois/10.17632/44mf2jwkxc.1` queried on 2026-12-12):**
  - **Title:** *Graph Based Fraud Detection Dataset for Financial Transaction Networks*
  - **Creator:** Malik, Adnan
  - **Publisher:** Mendeley Data
  - **Issued Date:** `2026-09-01T13:20:50Z` (Version 1)
  - **Verified SPDX Licence:** `CC-BY-4.0` (`https://creativecommons.org/licenses/by/4.0/legalcode`, Open Access)
- **Why It Is Held (Not Integrated Yet):**
  - Automated HTTP requests to `https://data.mendeley.com/public-api/datasets/44mf2jwkxc` returned `HTTP 403 Forbidden` (anti-bot protection). Per project ethics and Brief §5.1.C (*"Do not integrate it until its actual files and schema have been inspected"*), we did **not** bypass bot controls and did **not** invent node/edge/column counts.
- **Manual Acquisition Path (if desired by reviewer):**
  1. Open `https://data.mendeley.com/datasets/44mf2jwkxc/1` in a standard web browser and download the dataset archive into `datasets/staging/mendeley_44mf2jwkxc/`.
  2. Run `python datasets/tools/inspect_dataset.py <extracted_edges.csv> --source-col <src> --target-col <dst>` to verify exact schema, node/edge definitions, and quality.
  3. Only after inspecting the actual files, author a dedicated import profile in `datasets/registry/import-profiles/` and update `dataset-registry.json`.

---

## 3. Semantic Separation: Transaction Graphs vs. Account Relationship Graphs

The platform enforces distinct `graph_profile` types rather than collapsing incompatible financial domains into one table interpretation:

| Graph Profile | Vertex ($v \in V$) | Edge ($e \in E$) | Directionality | Example Datasets |
| :--- | :--- | :--- | :--- | :--- |
| `TRUST_NETWORK` | Anonymous Bitcoin Trader Identity (`TRADER_IDENTITY`, not a verified bank account) | Directed & signed trust/distrust rating (`[-10, +10]`) | Directed & Signed (explicit WCC `UNDIRECTED_PROJECTION` for connected-component experiments) | SNAP Bitcoin OTC, SNAP Bitcoin Alpha |
| `ACCOUNT_RELATIONSHIP` | Financial / Platform Account | Direct account-to-account relationship | Directed or Undirected | User imports |
| `TRANSACTION_FLOW` | Blockchain Transaction **OR** Account/Merchant | Payment flow (`txId1 -> txId2` or `nameOrig -> nameDest`) | Directed (explicit WCC projection for undirected CC) | Elliptic (Transaction nodes), PaySim & IBM AML (Account/Merchant nodes) |
| `DEVICE_SHARING` | Account / Device | Shared device identifier link | Undirected / Bipartite projection | User imports & synthetic generator |
| `PAYMENT_INSTRUMENT` | Account / Card / Instrument | Shared payment instrument link | Undirected / Bipartite projection | User imports & synthetic generator |
| `SYNTHETIC_UNDIRECTED` | Synthetic Account Vertex | Deterministic synthetic link (`TRANSFER`, `SHARED_DEVICE`, `SHARED_INSTRUMENT`) | Native Undirected | Deterministic Synthetic Generator & `datasets/samples/` |

---

## 4. Recommended Integration Priority

1. **Immediate Integration (Phase 3 & 4 — Zero External Credentials Needed):**
   - **Bundled Deterministic Synthetic Fixtures** (`datasets/samples/*`, `V=0` to `V=120` + malformed validation suite) for unit tests, data-validation QA, canonical 4-node incremental demo (`A,B,C,D`), and out-of-the-box demo seeding (permanently badged `SYNTHETIC`).
   - **Stanford SNAP `soc-sign-bitcoinotc` & `soc-sign-bitcoinalpha`** (already downloaded locally in gitignored `datasets/staging/`, SHA-256 verified, 100% clean real-world financial trust networks demonstrating directed $\to$ undirected projection with reciprocal-edge collapse).
2. **Primary Large-Scale Real Benchmark Integration (Phase 4 & 6 — Once User Stages Kaggle CSVs Locally):**
   - **Elliptic Bitcoin Transaction Dataset** (`elliptic_txs_edgelist.csv` + `elliptic_txs_classes.csv`, ~203.8k transaction nodes, ~234.4k directed edges) — highest academic value for real-world scale benchmarking & transaction-flow semantics.
   - **PaySim (`PS_20174392719_1491204439457_log.csv`)** — primary dataset for validating streaming batched ingestion (6.36M rows) and time-windowed account-to-account graph construction.
3. **Hold / Optional:**
   - **Mendeley `44mf2jwkxc`** — keep on **HOLD** until manually downloaded and inspected.
   - **IBM AML `HI-Small`** — keep profile ready as an optional multi-bank streaming benchmark if desired after Elliptic and PaySim.
