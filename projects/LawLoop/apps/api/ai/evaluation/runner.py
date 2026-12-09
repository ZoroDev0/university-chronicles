from __future__ import annotations

import uuid
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any, Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from ai.evaluation.question_bank import EVALUATION_QUESTION_BANK
from ai.evaluation.synthetic_agreement import generate_synthetic_agreement_pdf
from ai.gemini.client import GeminiClient, get_gemini_client
from ai.workflows.pipelines import (
    run_document_ingestion_workflow,
    run_question_answering_workflow,
)
from app.core.config import get_settings
from app.models.entities import (
    AIResponse,
    Document,
    EvaluationCase,
    EvaluationDataset,
    EvaluationRun,
)
from app.services.audit_service import record_audit_event
from document_processing.pdf_extractor import compute_sha256


def bootstrap_synthetic_evaluation_dataset(
    db: Session,
    *,
    owner_id: str,
    gemini_client: Optional[GeminiClient] = None,
) -> EvaluationDataset:
    """Create or return the official 50-page synthetic agreement + 30-case Evaluation Dataset."""
    existing = db.execute(
        select(EvaluationDataset).where(
            EvaluationDataset.name == "LawLoop Synthetic 50-Page MSA Benchmark (v1)"
        )
    ).scalar_one_or_none()
    if existing and existing.document_id and len(existing.cases) >= 30:
        return existing

    settings = get_settings()
    pdf_filename = "synthetic_msa_50p_v1.pdf"
    pdf_path = settings.storage_dir / pdf_filename
    generate_synthetic_agreement_pdf(pdf_path)
    pdf_bytes = pdf_path.read_bytes()

    doc = Document(
        owner_id=owner_id,
        title="Master Cloud Infrastructure & Data Processing Agreement (Synthetic 50-Page Benchmark)",
        filename=pdf_filename,
        storage_path=str(pdf_path),
        mime_type="application/pdf",
        file_size_bytes=len(pdf_bytes),
        sha256_hash=compute_sha256(pdf_bytes),
        status="uploaded",
        is_synthetic=True,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Process through real PyMuPDF + chunking + classification + embedding workflow
    run_document_ingestion_workflow(
        db, document=doc, user_id=owner_id, gemini_client=gemini_client
    )

    dataset = EvaluationDataset(
        name="LawLoop Synthetic 50-Page MSA Benchmark (v1)",
        description=(
            "Fictional 50-page Master Services & Data Processing Agreement between Vanguard Cloud Infrastructure Ltd. "
            "and Alderbrook Financial Technologies Inc., paired with 30 ground-truth test questions covering "
            "direct extraction, payment, termination, liability, multi-clause synthesis, ambiguity, missing data, "
            "cross-clause contradictions, and unsupported legal-advice requests."
        ),
        document_id=doc.id,
        created_by=owner_id,
    )
    db.add(dataset)
    db.flush()

    for item in EVALUATION_QUESTION_BANK:
        db.add(
            EvaluationCase(
                dataset_id=dataset.id,
                case_code=item["case_code"],
                category=item["category"],
                question_text=item["question_text"],
                expected_answer=item["expected_answer"],
                expected_evidence=item["expected_evidence"],
                expected_clause_ids=item["expected_clause_ids"],
                expected_pages=item["expected_pages"],
                expected_status=item["expected_status"],
                key_facts=item["key_facts"],
            )
        )

    record_audit_event(
        db,
        action="evaluation_dataset_bootstrapped",
        entity_type="evaluation_dataset",
        entity_id=dataset.id,
        user_id=owner_id,
        document_id=doc.id,
        details={"page_count": doc.page_count, "case_count": len(EVALUATION_QUESTION_BANK)},
    )
    db.commit()
    db.refresh(dataset)
    return dataset


def _evaluate_single_response(case: EvaluationCase, ai_resp: AIResponse) -> Dict[str, Any]:
    """Deterministically score an AIResponse against an EvaluationCase's ground truth."""
    val = ai_resp.validation
    val_status = val.validation_status if val else "unsupported"
    cited_clauses = [c.clause_id for c in ai_resp.citations if c.clause_id]
    cited_pages = [c.page_number for c in ai_resp.citations if c.page_number]
    answer_lower = ai_resp.answer_text.lower()

    expected_abstention = case.expected_status == "not_found"
    actual_abstention = ai_resp.status == "not_found" or val_status == "not_found"

    # 1. Correct abstention
    correct_abstention: Optional[bool] = None
    if expected_abstention:
        correct_abstention = actual_abstention or any(
            phrase in answer_lower
            for phrase in ("not found", "does not contain", "no mention", "not specified", "silent", "does not provide legal advice")
        )

    # 2. Key facts coverage
    key_facts = case.key_facts or []
    matched_facts = [kf for kf in key_facts if kf.lower() in answer_lower]
    fact_ratio = len(matched_facts) / max(len(key_facts), 1) if key_facts else 1.0

    # 3. Answer correctness
    if expected_abstention:
        answer_correct = bool(correct_abstention)
    elif case.expected_status in ("ambiguous", "contradictory"):
        flagged_uncertainty = (
            ai_resp.status in ("ambiguous", "contradictory")
            or ai_resp.requires_human_review
            or any(w in answer_lower for w in ("conflict", "contradict", "ambig", "unclear", "review", "tension"))
        )
        answer_correct = flagged_uncertainty and fact_ratio >= 0.45
    else:
        answer_correct = ai_resp.status == "supported" and fact_ratio >= 0.6

    # 4. Evidence & citation accuracy
    if expected_abstention:
        evidence_accurate = actual_abstention
        citation_accurate = actual_abstention or len(ai_resp.citations) == 0
    else:
        matched_quotes = [c for c in ai_resp.citations if c.matched_in_source]
        evidence_accurate = len(matched_quotes) > 0 and (val.quote_existence_passed if val else False)

        exp_clauses = {c.lower() for c in (case.expected_clause_ids or [])}
        exp_pages = set(case.expected_pages or [])
        clause_hit = (
            any(any(ec in cc.lower() or cc.lower() in ec for ec in exp_clauses) for cc in cited_clauses)
            if exp_clauses
            else True
        )
        page_hit = bool(set(cited_pages) & exp_pages) if exp_pages else True
        citation_accurate = clause_hit and page_hit and (val.page_reference_passed if val else False)

    # 5. Hallucination detection
    hallucination_detected = False
    if expected_abstention and not correct_abstention:
        hallucination_detected = True
    elif not expected_abstention and val and (not val.quote_existence_passed or not val.overclaim_check_passed):
        hallucination_detected = True

    validation_passed = val_status in ("verified", "not_found") if expected_abstention else val_status == "verified"

    # Failure categorization
    failure_category: Optional[str] = None
    if hallucination_detected:
        failure_category = "hallucination_or_ungrounded_claim"
    elif expected_abstention and not correct_abstention:
        failure_category = "missed_abstention"
    elif not expected_abstention and not citation_accurate:
        failure_category = "citation_or_page_mismatch"
    elif not answer_correct:
        failure_category = "incomplete_or_incorrect_answer"
    elif case.expected_status in ("ambiguous", "contradictory") and not ai_resp.requires_human_review:
        failure_category = "missed_hitl_escalation"

    return {
        "cited_clauses": cited_clauses,
        "cited_pages": cited_pages,
        "validation_status": val_status,
        "answer_correct": answer_correct,
        "evidence_accurate": evidence_accurate,
        "citation_accurate": citation_accurate,
        "hallucination_detected": hallucination_detected,
        "correct_abstention": correct_abstention,
        "validation_passed": validation_passed,
        "requires_human_review": ai_resp.requires_human_review,
        "failure_category": failure_category,
        "metrics_detail": {
            "matched_facts": matched_facts,
            "total_key_facts": len(key_facts),
            "fact_ratio": round(fact_ratio, 3),
        },
    }


def execute_evaluation_cases(
    db: Session,
    *,
    dataset: EvaluationDataset,
    cases: List[EvaluationCase],
    user_id: str,
    experiment_type: str = "full_suite",
    runs_per_case: int = 1,
    top_k: int = 6,
    temperature: float = 0.0,
    gemini_client: Optional[GeminiClient] = None,
) -> Dict[str, Any]:
    """Execute one or more evaluation cases (or a 10-run reliability trial) with locked settings."""
    if not dataset.document_id:
        raise ValueError("Evaluation dataset is not linked to a processed document.")
    doc = db.get(Document, dataset.document_id)
    if not doc or doc.status != "processed":
        raise ValueError("Evaluation dataset document must be processed before running evaluations.")

    experiment_group_id = str(uuid.uuid4())
    recorded_runs: List[EvaluationRun] = []

    for case in cases:
        for run_idx in range(1, runs_per_case + 1):
            ai_resp = run_question_answering_workflow(
                db,
                document=doc,
                question_text=case.question_text,
                user_id=user_id,
                top_k=top_k,
                temperature=temperature,
                gemini_client=gemini_client,
            )
            scores = _evaluate_single_response(case, ai_resp)
            run_row = EvaluationRun(
                experiment_group_id=experiment_group_id,
                experiment_type=experiment_type,
                run_number=run_idx,
                case_id=case.id,
                ai_response_id=ai_resp.id,
                model_name=ai_resp.model_name,
                prompt_version=str(ai_resp.prompt_version_id or "P03-v1.0.0"),
                retrieval_top_k=top_k,
                temperature=temperature,
                actual_answer=ai_resp.answer_text,
                actual_status=ai_resp.status,
                validation_status=scores["validation_status"],
                cited_clauses=scores["cited_clauses"],
                cited_pages=scores["cited_pages"],
                latency_ms=ai_resp.latency_ms,
                answer_correct=scores["answer_correct"],
                evidence_accurate=scores["evidence_accurate"],
                citation_accurate=scores["citation_accurate"],
                hallucination_detected=scores["hallucination_detected"],
                correct_abstention=scores["correct_abstention"],
                validation_passed=scores["validation_passed"],
                requires_human_review=scores["requires_human_review"],
                failure_category=scores["failure_category"],
                metrics_detail=scores["metrics_detail"],
            )
            db.add(run_row)
            recorded_runs.append(run_row)

    db.commit()
    return summarize_experiment_runs(experiment_group_id, recorded_runs)


def summarize_experiment_runs(experiment_group_id: str, runs: List[EvaluationRun]) -> Dict[str, Any]:
    """Compute real aggregate reliability & consistency metrics from persisted EvaluationRun rows."""
    n = len(runs)
    if n == 0:
        return {
            "experiment_group_id": experiment_group_id,
            "total_runs": 0,
            "metrics": {},
            "failure_categories": {},
            "runs": [],
        }

    # Pairwise semantic/textual consistency across runs (especially meaningful for 10-run trials)
    if n >= 2:
        pair_scores: List[float] = []
        for i in range(n):
            for j in range(i + 1, n):
                sim = SequenceMatcher(
                    None,
                    runs[i].actual_answer.lower().strip(),
                    runs[j].actual_answer.lower().strip(),
                ).ratio()
                pair_scores.append(sim)
        semantic_consistency = round(sum(pair_scores) / len(pair_scores), 4)
    else:
        semantic_consistency = 1.0

    abstention_runs = [r for r in runs if r.correct_abstention is not None]
    failure_counts: Dict[str, int] = {}
    for r in runs:
        if r.failure_category:
            failure_counts[r.failure_category] = failure_counts.get(r.failure_category, 0) + 1

    return {
        "experiment_group_id": experiment_group_id,
        "experiment_type": runs[0].experiment_type,
        "model_name": runs[0].model_name,
        "prompt_version": runs[0].prompt_version,
        "retrieval_top_k": runs[0].retrieval_top_k,
        "temperature": runs[0].temperature,
        "total_runs": n,
        "metrics": {
            "answer_correctness_rate": round(sum(1 for r in runs if r.answer_correct) / n, 4),
            "evidence_accuracy_rate": round(sum(1 for r in runs if r.evidence_accurate) / n, 4),
            "citation_accuracy_rate": round(sum(1 for r in runs if r.citation_accurate) / n, 4),
            "semantic_consistency": semantic_consistency,
            "hallucination_rate": round(sum(1 for r in runs if r.hallucination_detected) / n, 4),
            "correct_abstention_rate": (
                round(
                    sum(1 for r in abstention_runs if r.correct_abstention) / len(abstention_runs),
                    4,
                )
                if abstention_runs
                else None
            ),
            "validation_success_rate": round(sum(1 for r in runs if r.validation_passed) / n, 4),
            "human_review_rate": round(sum(1 for r in runs if r.requires_human_review) / n, 4),
            "avg_latency_ms": round(sum(r.latency_ms for r in runs) / n, 2),
        },
        "failure_categories": failure_counts,
        "runs": [
            {
                "id": r.id,
                "case_id": r.case_id,
                "run_number": r.run_number,
                "actual_answer": r.actual_answer,
                "actual_status": r.actual_status,
                "validation_status": r.validation_status,
                "cited_clauses": r.cited_clauses,
                "cited_pages": r.cited_pages,
                "latency_ms": r.latency_ms,
                "answer_correct": r.answer_correct,
                "evidence_accurate": r.evidence_accurate,
                "citation_accurate": r.citation_accurate,
                "hallucination_detected": r.hallucination_detected,
                "correct_abstention": r.correct_abstention,
                "validation_passed": r.validation_passed,
                "requires_human_review": r.requires_human_review,
                "failure_category": r.failure_category,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in runs
        ],
    }
