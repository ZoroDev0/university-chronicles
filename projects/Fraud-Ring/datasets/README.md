# Datasets Workspace — Provenance, Profiles & Sample Fixtures

This directory contains **metadata, reproducible import profiles, inspection utilities, and small clearly-labeled synthetic fixtures**.  
**Raw external datasets are NEVER committed to Git** (`datasets/staging/`, `datasets/raw/`, and `datasets/downloads/` are excluded in `.gitignore`) to respect third-party licences (such as Elliptic's CC BY-NC-ND 4.0) and keep repository size small.

---

## Directory Layout

- `datasets/registry/dataset-registry.json` — Canonical provenance registry (source URLs, publishers, verified licences, attributions, checksums, local inspection status, and transformation descriptions).
- `datasets/registry/import-profiles/*.profile.json` — Reproducible column mappings, semantic node/edge rules, validation rules, and undirected projection policies for each dataset.
- `datasets/samples/` — Small, 100% deterministic **SYNTHETIC** fixtures (`synth-fixture-gen-1.0.0`) for automated algorithm testing, data-validation testing, and immediate demonstration.
- `datasets/tools/inspect_dataset.py` — Local CLI inspector that verifies SHA-256 checksums, headers, duplicate/self-loop/missing-ID counts, and weakly connected component structure before import.
- `datasets/tools/generate_synthetic_fixtures.py` — Deterministic generator reproducing `datasets/samples/` byte-for-byte.
- `datasets/tools/verify_phase2.py` — Automated verification test suite for Phase 2 artifacts.
- `datasets/staging/` *(gitignored)* — Local staging directory for downloaded public datasets.

---

## Acquiring Public Datasets Locally

### 1. Stanford SNAP Bitcoin OTC & Bitcoin Alpha (Direct Public HTTPS)
```powershell
New-Item -ItemType Directory -Force datasets/staging | Out-Null
Invoke-WebRequest -Uri "https://snap.stanford.edu/data/soc-sign-bitcoinotc.csv.gz" -OutFile "datasets/staging/soc-sign-bitcoinotc.csv.gz"
Invoke-WebRequest -Uri "https://snap.stanford.edu/data/soc-sign-bitcoinalpha.csv.gz" -OutFile "datasets/staging/soc-sign-bitcoinalpha.csv.gz"
python datasets/tools/inspect_dataset.py datasets/staging/soc-sign-bitcoinotc.csv.gz --no-header --source-col 0 --target-col 1
```

### 2. Elliptic Bitcoin Dataset (Kaggle — CC BY-NC-ND 4.0, Do Not Redistribute)
Requires your personal Kaggle account and `~/.kaggle/kaggle.json`:
```powershell
kaggle datasets download -d ellipticco/elliptic-data-set -p datasets/staging/elliptic --unzip
python datasets/tools/inspect_dataset.py datasets/staging/elliptic/elliptic_txs_edgelist.csv --source-col txId1 --target-col txId2
```

### 3. PaySim Mobile Money Simulator (Kaggle — CC BY-SA 4.0)
```powershell
kaggle datasets download -d ealaxi/paysim1 -p datasets/staging/paysim --unzip
python datasets/tools/inspect_dataset.py datasets/staging/paysim/PS_20174392719_1491204439457_log.csv --source-col nameOrig --target-col nameDest
```

### 4. IBM AML HI-Small (Kaggle — CDLA-Sharing-1.0)
```powershell
kaggle datasets download -d ealtman2019/ibm-transactions-for-anti-money-laundering-aml -f HI-Small_Trans.csv -p datasets/staging/ibm-aml --unzip
```

### 5. Mendeley `44mf2jwkxc` (CC-BY-4.0 — Manual Browser Download Required)
Because `data.mendeley.com` restricts automated API scraping (`HTTP 403`), download manually in a browser from:
`https://data.mendeley.com/datasets/44mf2jwkxc/1`
Extract into `datasets/staging/mendeley_44mf2jwkxc/` and run `datasets/tools/inspect_dataset.py` before creating an import profile.
