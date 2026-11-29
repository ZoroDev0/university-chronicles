"""CHOPPER ML inference service (FastAPI).

Serves predictions, explanations, metrics and dataset/experiment results produced by the notebooks.
No training happens here; unknown model names are rejected (no file paths are accepted from clients).
"""
from __future__ import annotations

import json
import logging
import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from training.artifacts import MODEL_SPECS
from training.config import load_config

from .registry import ModelRegistry, to_frame
from .schemas import BatchPredictRequest, BatchPredictResponse, ModelName, PredictRequest, PredictResponse, PredictionResult

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
cfg = load_config()
EXPERIMENTS = {
    "class_imbalance": "Experiment A - class imbalance strategies",
    "feature_selection": "Experiment B - feature selection",
    "robustness": "Experiment C - robustness",
    "cdc_dataset": "Experiment D - CDC multi-dataset research",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.registry = ModelRegistry(cfg).load()
    app.state.started = time.time()
    yield


app = FastAPI(
    title="CHOPPER ML Service",
    version="1.0.0",
    description="Explainable diabetes classification (educational). " + cfg.disclaimer,
    lifespan=lifespan,
)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET", "POST"], allow_headers=["*"])
cfg.graphs_dir.mkdir(parents=True, exist_ok=True)
app.mount("/graphs", StaticFiles(directory=str(cfg.graphs_dir)), name="graphs")


def registry(request: Request) -> ModelRegistry:
    return request.app.state.registry


def _read_json(path: Path, what: str):
    if not path.exists():
        raise HTTPException(404, f"{what} not available - run the corresponding notebook first.")
    return json.loads(path.read_text(encoding="utf-8"))


def _resolve(request: Request, name: str | None):
    try:
        return registry(request).get(name)
    except KeyError as e:
        raise HTTPException(404, str(e))
    except LookupError as e:
        raise HTTPException(503, str(e))


def _predict(model, records: list[dict], explain: bool, top_k: int) -> list[PredictionResult]:
    X, missing = to_frame(records)
    proba = model.predict(X)
    explanations = model.explain(X, top_k) if explain else [None] * len(X)
    md = model.metadata
    out = []
    for p, miss, ex in zip(proba, missing, explanations):
        cls = int(p >= model.threshold)
        out.append(PredictionResult(
            model_name=model.name, display_name=md["display_name"], model_version=md["model_version"],
            predicted_class=cls, predicted_label="Diabetic (class 1)" if cls else "Non-diabetic (class 0)",
            probability=float(p), threshold=model.threshold, calibration_method=md["calibration_method"],
            features_treated_as_missing=miss, explanation=ex,
        ))
    return out


@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):  # pragma: no cover - safety net
    logging.getLogger("chopper").exception("unhandled error")
    return JSONResponse(status_code=500, content={"detail": "Internal error in ML service"})


# ---------------------------------------------------------------- health
@app.get("/health", tags=["health"])
def health(request: Request):
    reg = registry(request)
    return {
        "status": "UP" if reg.models else "DEGRADED",
        "models_loaded": sorted(reg.models),
        "models_missing": sorted(reg.errors),
        "default_model": reg.default_model,
        "uptime_seconds": round(time.time() - request.app.state.started, 1),
    }


# ------------------------------------------------------------ prediction
@app.post("/api/v1/predict", response_model=PredictResponse, tags=["prediction"])
def predict(req: PredictRequest, request: Request):
    model = _resolve(request, req.model)
    res = _predict(model, [req.features.model_dump()], explain=True, top_k=req.top_k)[0]
    return PredictResponse(**res.model_dump(), disclaimer=cfg.disclaimer)


@app.post("/api/v1/predict/batch", response_model=BatchPredictResponse, tags=["prediction"])
def predict_batch(req: BatchPredictRequest, request: Request):
    model = _resolve(request, req.model)
    res = _predict(model, [r.model_dump() for r in req.records], explain=req.include_explanations, top_k=req.top_k)
    return BatchPredictResponse(model_name=model.name, count=len(res), results=res, disclaimer=cfg.disclaimer)


# ---------------------------------------------------------------- models
@app.get("/api/v1/models", tags=["models"])
def list_models(request: Request):
    reg = registry(request)
    items = []
    for name, spec in MODEL_SPECS.items():
        m = reg.models.get(name)
        md = m.metadata if m else {}
        items.append({
            "model_name": name, "display_name": spec["display_name"], "mandatory": spec["mandatory"],
            "available": m is not None, "is_default": name == reg.default_model,
            "model_version": md.get("model_version"), "decision_threshold": md.get("decision_threshold"),
            "calibration_method": md.get("calibration_method"), "explainer_kind": md.get("explainer_kind"),
            "hyperparameters": md.get("hyperparameters"), "trained_at": md.get("trained_at"),
            "training_dataset_id": md.get("training_dataset_id"), "random_seed": md.get("random_seed"),
            "feature_order": md.get("feature_order"), "pipeline_steps": md.get("pipeline_steps"),
            "dependencies": md.get("dependencies"), "notebook": spec["notebook"],
            "metrics": md.get("metrics"),
        })
    return {"default_model": reg.default_model, "models": items}


@app.get("/api/v1/models/compare", tags=["models"])
def compare_models():
    comparison = _read_json(cfg.results_dir / "comparison.json", "Model comparison")
    selection = _read_json(cfg.results_dir / "model_selection.json", "Model selection")
    return {"selection": selection, "comparison": comparison}


@app.get("/api/v1/models/{model_name}/metrics", tags=["models"])
def model_metrics(model_name: ModelName):
    r = _read_json(cfg.results_dir / model_name / "metrics.json", f"Metrics for {model_name}")
    for k in ("threshold",):  # drop bulky curves but keep the chosen values
        if k in r:
            r[k] = {kk: vv for kk, vv in r[k].items() if not kk.endswith("_curve") and kk != "grid"}
    r.pop("shap", None)
    r.pop("lime", None)
    return r


# --------------------------------------------------------- explainability
@app.get("/api/v1/explain/{model_name}", tags=["explainability"])
def explain_model(model_name: ModelName):
    r = _read_json(cfg.results_dir / model_name / "metrics.json", f"Explanations for {model_name}")
    graphs = [g for g in r.get("graphs", []) if any(t in g["path"] for t in ("shap", "lime", "importance", "coefficients", "tree_structure"))]
    return {
        "model_name": model_name, "display_name": r["display_name"], "shap": r.get("shap"), "lime": r.get("lime"),
        "feature_importance_model_specific": r.get("feature_importance_mdi") or r.get("feature_importance_gain") or r.get("coefficients"),
        "graphs": [{**g, "url": f"/graphs/{g['path']}"} for g in graphs],
        "disclaimer": cfg.disclaimer,
    }


# ---------------------------------------------------------------- dataset
@app.get("/api/v1/dataset/summary", tags=["dataset"])
def dataset_summary():
    meta = _read_json(cfg.results_dir / "dataset_metadata.json", "Dataset summary")
    meta.pop("environment", None)
    return meta


@app.get("/api/v1/dataset/graphs", tags=["dataset"])
def dataset_graphs():
    reg = _read_json(cfg.graphs_dir / "mandatory" / "graphs.json", "Mandatory graph registry")
    mandatory = [{**g, "url": f"/graphs/{g['file']}"} for g in reg.values()]
    other = sorted(p.relative_to(cfg.graphs_dir).as_posix() for p in cfg.graphs_dir.rglob("*.png") if p.parent.name in ("eda", "comparison", "experiments"))
    return {"mandatory": mandatory, "additional": [{"file": f, "url": f"/graphs/{f}"} for f in other]}


# ------------------------------------------------------------- experiments
@app.get("/api/v1/experiments", tags=["experiments"])
def experiments():
    out = []
    for key, title in EXPERIMENTS.items():
        p = cfg.results_dir / "experiments" / f"{key}.json"
        d = json.loads(p.read_text(encoding="utf-8")) if p.exists() else None
        out.append({"key": key, "title": title, "available": d is not None, "findings": d.get("findings") if d else None})
    return {"experiments": out}


@app.get("/api/v1/experiments/{key}", tags=["experiments"])
def experiment(key: str):
    if key not in EXPERIMENTS:
        raise HTTPException(404, f"Unknown experiment '{key}'")
    d = _read_json(cfg.results_dir / "experiments" / f"{key}.json", EXPERIMENTS[key])
    graph = {"class_imbalance": "exp_a_class_imbalance.png", "feature_selection": "exp_b_feature_selection.png",
             "robustness": "exp_c_robustness.png", "cdc_dataset": "exp_d_cdc_roc.png"}[key]
    return {"key": key, "title": EXPERIMENTS[key], "graph_url": f"/graphs/experiments/{graph}", **d}
