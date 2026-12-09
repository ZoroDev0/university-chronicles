from __future__ import annotations

from collections import defaultdict
from typing import Any, Dict, List

import csv
import io
import json

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from ai.evaluation.runner import (
    bootstrap_synthetic_evaluation_dataset,
    execute_evaluation_cases,
    summarize_experiment_runs,
)
from ai.gemini.client import GeminiGenerationError, GeminiNotConfiguredError
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    EvaluationCase,
    EvaluationDataset,
    EvaluationRun,
    ToolComparison,
    User,
)
from app.schemas.domain import (
    RunEvaluationRequest,
    TenRunExperimentRequest,
    ToolComparisonCreateRequest,
)
from app.services.audit_service import record_audit_event
from app.services.conversations import gemini_error_response

router = APIRouter(prefix="/api/evaluation", tags=["evaluation"])


@router.post("/bootstrap")
def bootstrap_dataset(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = bootstrap_synthetic_evaluation_dataset(db, owner_id=current_user.id)
    return {
        "dataset_id": dataset.id,
        "name": dataset.name,
        "document_id": dataset.document_id,
        "case_count": len(dataset.cases),
    }


@router.get("/datasets")
def list_datasets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    datasets = db.execute(
        select(EvaluationDataset)
        .options(joinedload(EvaluationDataset.cases))
        .order_by(EvaluationDataset.created_at.desc())
    ).unique().scalars().all()

    return [
        {
            "id": ds.id,
            "name": ds.name,
            "description": ds.description,
            "document_id": ds.document_id,
            "created_at": ds.created_at.isoformat(),
            "case_count": len(ds.cases),
            "cases": [
                {
                    "id": c.id,
                    "case_code": c.case_code,
                    "category": c.category,
                    "question_text": c.question_text,
                    "expected_answer": c.expected_answer,
                    "expected_evidence": c.expected_evidence,
                    "expected_clause_ids": c.expected_clause_ids,
                    "expected_pages": c.expected_pages,
                    "expected_status": c.expected_status,
                    "key_facts": c.key_facts,
                }
                for c in ds.cases
            ],
        }
        for ds in datasets
    ]


@router.post("/datasets/{dataset_id}/run")
def run_evaluation_suite(
    dataset_id: str,
    payload: RunEvaluationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.execute(
        select(EvaluationDataset)
        .where(EvaluationDataset.id == dataset_id)
        .options(joinedload(EvaluationDataset.cases))
    ).unique().scalar_one_or_none()
    if not dataset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evaluation dataset not found.")

    cases = dataset.cases
    if payload.case_ids:
        wanted = set(payload.case_ids)
        cases = [c for c in cases if c.id in wanted or c.case_code in wanted]
    if not cases:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No matching evaluation cases selected.")

    try:
        return execute_evaluation_cases(
            db,
            dataset=dataset,
            cases=cases,
            user_id=current_user.id,
            experiment_type="single_case" if len(cases) == 1 else "full_suite",
            runs_per_case=1,
            top_k=payload.top_k,
            temperature=payload.temperature,
        )
    except (GeminiNotConfiguredError, GeminiGenerationError) as exc:
        db.rollback()
        http_status, _code, message = gemini_error_response(exc)
        raise HTTPException(status_code=http_status, detail=message) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/datasets/{dataset_id}/ten-run")
def run_ten_run_experiment(
    dataset_id: str,
    payload: TenRunExperimentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    dataset = db.get(EvaluationDataset, dataset_id)
    if not dataset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evaluation dataset not found.")

    case = db.execute(
        select(EvaluationCase).where(
            EvaluationCase.dataset_id == dataset_id,
            (EvaluationCase.id == payload.case_id) | (EvaluationCase.case_code == payload.case_id),
        )
    ).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evaluation case not found.")

    try:
        return execute_evaluation_cases(
            db,
            dataset=dataset,
            cases=[case],
            user_id=current_user.id,
            experiment_type="ten_run_reliability",
            runs_per_case=payload.runs,
            top_k=payload.top_k,
            temperature=payload.temperature,
        )
    except (GeminiNotConfiguredError, GeminiGenerationError) as exc:
        db.rollback()
        http_status, _code, message = gemini_error_response(exc)
        raise HTTPException(status_code=http_status, detail=message) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/experiments")
def list_experiments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    runs = db.execute(
        select(EvaluationRun).order_by(EvaluationRun.created_at.desc()).limit(500)
    ).scalars().all()
    grouped: Dict[str, List[EvaluationRun]] = defaultdict(list)
    for r in runs:
        grouped[r.experiment_group_id].append(r)

    summaries = []
    for gid, grp_runs in grouped.items():
        grp_runs.sort(key=lambda x: x.run_number)
        summaries.append(summarize_experiment_runs(gid, grp_runs))
    return summaries


@router.get("/tool-comparisons")
def list_tool_comparisons(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = db.execute(
        select(ToolComparison).order_by(ToolComparison.created_at.desc()).limit(200)
    ).scalars().all()

    by_tool: Dict[str, List[ToolComparison]] = defaultdict(list)
    for r in rows:
        by_tool[r.tool_name].append(r)

    tool_aggregates = []
    for tool_name, items in by_tool.items():
        latencies = [i.latency_ms for i in items if i.latency_ms is not None]
        tool_aggregates.append(
            {
                "tool_name": tool_name,
                "access_tier": items[0].access_tier,
                "sample_count": len(items),
                "avg_accuracy": round(sum(i.accuracy_score for i in items) / len(items), 3),
                "avg_evidence_quality": round(
                    sum(i.evidence_quality_score for i in items) / len(items), 3
                ),
                "hallucination_rate": round(
                    sum(1 for i in items if i.hallucination_observed) / len(items), 3
                ),
                "avg_latency_ms": round(sum(latencies) / len(latencies), 1) if latencies else None,
            }
        )

    return {
        "aggregates": tool_aggregates,
        "records": [
            {
                "id": r.id,
                "case_id": r.case_id,
                "tool_name": r.tool_name,
                "access_tier": r.access_tier,
                "question_text": r.question_text,
                "observed_answer": r.observed_answer,
                "evidence_provided": r.evidence_provided,
                "accuracy_score": r.accuracy_score,
                "evidence_quality_score": r.evidence_quality_score,
                "hallucination_observed": r.hallucination_observed,
                "consistency_notes": r.consistency_notes,
                "latency_ms": r.latency_ms,
                "availability_notes": r.availability_notes,
                "usability_notes": r.usability_notes,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ],
    }


@router.post("/tool-comparisons", status_code=status.HTTP_201_CREATED)
def create_tool_comparison(
    payload: ToolComparisonCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rec = ToolComparison(
        case_id=payload.case_id,
        tool_name=payload.tool_name.strip(),
        access_tier=payload.access_tier,
        question_text=payload.question_text.strip(),
        observed_answer=payload.observed_answer.strip(),
        evidence_provided=payload.evidence_provided.strip(),
        accuracy_score=payload.accuracy_score,
        evidence_quality_score=payload.evidence_quality_score,
        hallucination_observed=payload.hallucination_observed,
        consistency_notes=payload.consistency_notes.strip(),
        latency_ms=payload.latency_ms,
        availability_notes=payload.availability_notes.strip(),
        usability_notes=payload.usability_notes.strip(),
        recorded_by=current_user.id,
    )
    db.add(rec)
    db.flush()

    record_audit_event(
        db,
        action="tool_comparison_recorded",
        entity_type="tool_comparison",
        entity_id=rec.id,
        user_id=current_user.id,
        details={"tool_name": rec.tool_name, "access_tier": rec.access_tier},
    )
    db.commit()
    db.refresh(rec)
    return {"id": rec.id, "status": "recorded"}


@router.get("/experiments/{experiment_group_id}/export")
def export_experiment(
    experiment_group_id: str,
    format: str = Query(default="csv", pattern="^(csv|json)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Download every run of one experiment for offline analysis or reporting."""
    runs = db.execute(
        select(EvaluationRun)
        .where(EvaluationRun.experiment_group_id == experiment_group_id)
        .options(joinedload(EvaluationRun.case))
        .order_by(EvaluationRun.run_number)
    ).unique().scalars().all()
    if not runs:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Experiment not found.")
    summary = summarize_experiment_runs(experiment_group_id, runs)
    case_codes = {r.id: r.case.case_code for r in runs}
    for row in summary["runs"]:
        row["case_code"] = case_codes.get(row["id"])
    filename = f"lawloop-experiment-{experiment_group_id[:8]}"
    if format == "json":
        return StreamingResponse(
            iter([json.dumps(summary, indent=2, default=str)]),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{filename}.json"'},
        )
    columns = [
        "case_code", "run_number", "actual_status", "validation_status", "answer_correct", "evidence_accurate",
        "citation_accurate", "hallucination_detected", "correct_abstention", "validation_passed",
        "requires_human_review", "failure_category", "latency_ms", "cited_clauses", "cited_pages", "actual_answer",
    ]
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=columns, extrasaction="ignore")
    writer.writeheader()
    for row in summary["runs"]:
        writer.writerow({**row, "cited_clauses": ";".join(row["cited_clauses"] or []), "cited_pages": ";".join(str(p) for p in row["cited_pages"] or [])})
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}.csv"'},
    )
