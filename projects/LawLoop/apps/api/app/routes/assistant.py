from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from ai.gemini.client import GeminiGenerationError, GeminiNotConfiguredError
from ai.workflows.pipelines import run_question_answering_workflow
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import AIResponse, Document, HumanReview, Question, User
from app.schemas.domain import AskQuestionRequest, ManualEscalateRequest, QAResponseOut
from app.services.audit_service import record_audit_event
from app.services.serializers import serialize_qa as _serialize_qa
from app.services.conversations import gemini_error_response

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


@router.post("/ask", response_model=QAResponseOut)
def ask_question(
    payload: AskQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> QAResponseOut:
    doc = db.get(Document, payload.document_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    if doc.owner_id != current_user.id and current_user.role not in ("admin", "reviewer") and not doc.is_synthetic:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to query this document.")
    if doc.status != "processed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Document status is '{doc.status}'. Only processed documents can be queried.",
        )

    try:
        ai_resp = run_question_answering_workflow(
            db,
            document=doc,
            question_text=payload.question.strip(),
            user_id=current_user.id,
            clause_filter=payload.clause_filter,
            top_k=payload.top_k,
            prompt_version_str=payload.prompt_version,
            temperature=payload.temperature,
        )
    except (GeminiNotConfiguredError, GeminiGenerationError) as exc:
        db.rollback()
        http_status, _code, message = gemini_error_response(exc)
        raise HTTPException(status_code=http_status, detail=message) from exc

    db.refresh(ai_resp)
    return _serialize_qa(ai_resp)


@router.get("/history", response_model=List[QAResponseOut])
def get_qa_history(
    document_id: Optional[str] = Query(default=None),
    validation_status: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[QAResponseOut]:
    stmt = (
        select(AIResponse)
        .join(Question, AIResponse.question_id == Question.id)
        .join(Document, Question.document_id == Document.id)
        .options(
            joinedload(AIResponse.question),
            joinedload(AIResponse.citations),
            joinedload(AIResponse.validation),
            joinedload(AIResponse.reviews),
        )
    )
    if current_user.role not in ("admin", "reviewer"):
        stmt = stmt.where((Document.owner_id == current_user.id) | (Document.is_synthetic.is_(True)))
    if document_id:
        stmt = stmt.where(Question.document_id == document_id)

    rows = db.execute(stmt.order_by(AIResponse.created_at.desc()).limit(limit)).unique().scalars().all()
    if validation_status:
        rows = [
            r
            for r in rows
            if r.validation and r.validation.validation_status == validation_status
        ]
    return [_serialize_qa(r) for r in rows]


@router.post("/escalate")
def manually_escalate_response(
    payload: ManualEscalateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ai_resp = db.get(AIResponse, payload.ai_response_id)
    if not ai_resp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="AI response not found.")
    if (
        ai_resp.question.user_id != current_user.id
        and current_user.role not in ("admin", "reviewer")
    ):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="AI response not found.")

    existing = db.execute(
        select(HumanReview).where(
            HumanReview.ai_response_id == ai_resp.id,
            HumanReview.decision == "pending",
        )
    ).scalar_one_or_none()
    if existing:
        return {"review_id": existing.id, "status": "already_queued"}

    review = HumanReview(
        ai_response_id=ai_resp.id,
        original_answer=ai_resp.answer_text,
        decision="pending",
        escalation_reason=payload.reason or "Manually escalated by user for compliance review.",
    )
    ai_resp.requires_human_review = True
    db.add(review)
    db.flush()

    record_audit_event(
        db,
        action="manual_review_escalation",
        entity_type="human_review",
        entity_id=review.id,
        user_id=current_user.id,
        document_id=ai_resp.question.document_id,
        details={"ai_response_id": ai_resp.id, "reason": review.escalation_reason},
    )
    db.commit()
    return {"review_id": review.id, "status": "queued"}
