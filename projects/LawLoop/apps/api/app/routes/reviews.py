from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import AIResponse, Document, HumanReview, Question, User
from app.schemas.domain import (
    EvidenceCitationOut,
    HumanReviewOut,
    ReviewDecisionRequest,
)
from app.services.audit_service import record_audit_event
from app.services.serializers import aware

router = APIRouter(prefix="/api/reviews", tags=["reviews"])


def _serialize_review(rev: HumanReview) -> HumanReviewOut:
    ai_resp = rev.ai_response
    q = ai_resp.question
    doc = q.document
    val = ai_resp.validation
    return HumanReviewOut(
        id=rev.id,
        ai_response_id=rev.ai_response_id,
        document_id=doc.id,
        document_title=doc.title,
        question_text=q.question_text,
        original_answer=rev.original_answer,
        approved_answer=rev.approved_answer,
        decision=rev.decision,
        reviewer_id=rev.reviewer_id,
        reviewer_name=rev.reviewer.full_name if rev.reviewer else None,
        reviewer_comments=rev.reviewer_comments,
        escalation_reason=rev.escalation_reason,
        validation_status=val.validation_status if val else None,
        validation_issues=list(val.issues or []) if val else [],
        citations=[EvidenceCitationOut.model_validate(c) for c in ai_resp.citations],
        reviewed_at=aware(rev.reviewed_at),
        created_at=aware(rev.created_at),
    )


@router.get("", response_model=List[HumanReviewOut])
def list_reviews(
    decision: Optional[str] = Query(default=None),
    document_id: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[HumanReviewOut]:
    stmt = (
        select(HumanReview)
        .join(AIResponse, HumanReview.ai_response_id == AIResponse.id)
        .join(Question, AIResponse.question_id == Question.id)
        .join(Document, Question.document_id == Document.id)
        .options(
            joinedload(HumanReview.reviewer),
            joinedload(HumanReview.ai_response).joinedload(AIResponse.question).joinedload(Question.document),
            joinedload(HumanReview.ai_response).joinedload(AIResponse.citations),
            joinedload(HumanReview.ai_response).joinedload(AIResponse.validation),
        )
    )
    if current_user.role not in ("admin", "reviewer"):
        # Analysts see review items for questions they asked themselves.
        stmt = stmt.where(Question.user_id == current_user.id)
    if decision:
        stmt = stmt.where(HumanReview.decision == decision)
    if document_id:
        stmt = stmt.where(Question.document_id == document_id)

    rows = db.execute(stmt.order_by(HumanReview.created_at.desc())).unique().scalars().all()
    return [_serialize_review(r) for r in rows]


@router.post("/{review_id}/decision", response_model=HumanReviewOut)
def submit_review_decision(
    review_id: str,
    payload: ReviewDecisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("reviewer", "admin")),
) -> HumanReviewOut:
    rev = db.execute(
        select(HumanReview)
        .where(HumanReview.id == review_id)
        .options(
            joinedload(HumanReview.reviewer),
            joinedload(HumanReview.ai_response).joinedload(AIResponse.question).joinedload(Question.document),
            joinedload(HumanReview.ai_response).joinedload(AIResponse.citations),
            joinedload(HumanReview.ai_response).joinedload(AIResponse.validation),
        )
    ).unique().scalar_one_or_none()

    if not rev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review record not found.")

    if payload.decision == "corrected" and not (payload.approved_answer and payload.approved_answer.strip()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A corrected decision must provide an approved_answer text.",
        )

    # IMPORTANT: Never overwrite rev.original_answer or ai_response.answer_text!
    rev.reviewer_id = current_user.id
    rev.decision = payload.decision
    rev.reviewer_comments = payload.reviewer_comments
    if payload.escalation_reason:
        rev.escalation_reason = payload.escalation_reason
    if payload.decision == "approved":
        rev.approved_answer = rev.original_answer
    elif payload.decision == "corrected":
        rev.approved_answer = payload.approved_answer.strip() if payload.approved_answer else None
    elif payload.decision == "rejected":
        rev.approved_answer = None
    rev.reviewed_at = datetime.now(timezone.utc)

    record_audit_event(
        db,
        action=f"human_review_{payload.decision}",
        entity_type="human_review",
        entity_id=rev.id,
        user_id=current_user.id,
        document_id=rev.ai_response.question.document_id,
        details={
            "ai_response_id": rev.ai_response_id,
            "decision": rev.decision,
            "has_correction": payload.decision == "corrected",
            "comments": rev.reviewer_comments,
        },
    )
    db.commit()
    db.refresh(rev)
    return _serialize_review(rev)
