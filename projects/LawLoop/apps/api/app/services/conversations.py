"""Conversation domain logic: ownership, retrieval scope, turn execution, serialisation.

Isolation rules (enforced here, relied on by the routes):
  * A conversation is only ever visible to the user who owns it. Any other user
    gets 404, indistinguishable from "does not exist".
  * Retrieval scope defaults to documents explicitly attached to THIS conversation.
    "library" scope (all of the user's own processed documents) is an explicit
    per-conversation opt-in. Other conversations' attachments are never used.
  * Conversation history passed to the model comes only from this conversation.
  * When Gemini fails, no assistant message is written; the user message is marked
    failed with the error so it can be retried. Nothing is fabricated.
"""
from __future__ import annotations

import logging
import re
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ai.gemini.client import (
    GeminiGenerationError,
    GeminiNotConfiguredError,
    GeminiRateLimitError,
    GeminiTimeoutError,
    get_gemini_client,
)
from ai.prompts.registry import GENERAL_ASSISTANT_PROMPT
from ai.workflows.pipelines import run_question_answering_workflow
from app.core.config import get_settings
from app.models.entities import (
    AIResponse,
    Conversation,
    ConversationAttachment,
    Document,
    Message,
    User,
)
from app.schemas.domain import AttachmentOut, ConversationOut, MessageOut
from app.services.audit_service import record_audit_event
from app.services.serializers import aware, serialize_qa

logger = logging.getLogger("lawloop.conversations")

DEFAULT_TITLE = "New conversation"


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


# --------------------------------------------------------------------------------------
# Access control
# --------------------------------------------------------------------------------------
def get_owned_conversation(db: Session, conversation_id: str, user: User) -> Conversation:
    conv = db.get(Conversation, conversation_id)
    if not conv or conv.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    return conv


def can_use_document(doc: Optional[Document], user: User) -> bool:
    """Documents usable in a personal conversation: the user's own, plus the shared synthetic benchmark."""
    return bool(doc) and (doc.owner_id == user.id or doc.is_synthetic)


def get_usable_document(db: Session, document_id: str, user: User) -> Document:
    doc = db.get(Document, document_id)
    if not can_use_document(doc, user):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found in your library.")
    return doc  # type: ignore[return-value]


def attach_documents(
    db: Session,
    conv: Conversation,
    user: User,
    document_ids: List[str],
    *,
    attachment_type: str = "library",
    message: Optional[Message] = None,
) -> List[ConversationAttachment]:
    existing = {a.document_id: a for a in conv.attachments}
    created: List[ConversationAttachment] = []
    for doc_id in dict.fromkeys(document_ids):
        doc = get_usable_document(db, doc_id, user)
        if doc.id in existing:
            att = existing[doc.id]
            if message is not None and att.message_id is None:
                att.message_id = message.id
            continue
        att = ConversationAttachment(
            conversation_id=conv.id,
            document_id=doc.id,
            message_id=message.id if message is not None else None,
            attachment_type=attachment_type,
        )
        db.add(att)
        conv.attachments.append(att)
        created.append(att)
    return created


def resolve_scope(db: Session, conv: Conversation, user: User) -> Tuple[List[Document], List[Document]]:
    """Return (ready_documents, not_ready_documents) the conversation may search."""
    if conv.retrieval_scope == "library":
        docs = db.execute(
            select(Document).where(Document.owner_id == user.id).order_by(Document.created_at.desc())
        ).scalars().all()
        # Explicit attachments (e.g. the synthetic benchmark) remain in scope too.
        attached = [a.document for a in conv.attachments if can_use_document(a.document, user)]
        docs = list({d.id: d for d in [*attached, *docs]}.values())
    else:
        docs = [a.document for a in conv.attachments if can_use_document(a.document, user)]
    ready = [d for d in docs if d.status == "processed"]
    pending = [d for d in docs if d.status != "processed"]
    return ready, pending


# --------------------------------------------------------------------------------------
# Serialisation
# --------------------------------------------------------------------------------------
def serialize_attachment(att: ConversationAttachment) -> AttachmentOut:
    d = att.document
    return AttachmentOut(
        id=att.id,
        document_id=d.id,
        message_id=att.message_id,
        attachment_type=att.attachment_type,
        title=d.title,
        filename=d.filename,
        mime_type=d.mime_type,
        file_size_bytes=d.file_size_bytes,
        page_count=d.page_count,
        status=d.status,
        created_at=aware(att.created_at),
    )


def serialize_conversation(db: Session, conv: Conversation, *, snippet: Optional[str] = None) -> ConversationOut:
    count = db.execute(select(func.count(Message.id)).where(Message.conversation_id == conv.id)).scalar() or 0
    return ConversationOut(
        id=conv.id,
        title=conv.title,
        status=conv.status,
        pinned=conv.pinned,
        selected_model=conv.selected_model,
        retrieval_scope=conv.retrieval_scope,
        archived_at=aware(conv.archived_at),
        created_at=aware(conv.created_at),
        updated_at=aware(conv.updated_at),
        message_count=int(count),
        snippet=snippet,
        attachments=[serialize_attachment(a) for a in conv.attachments if a.document is not None],
    )


def serialize_message(msg: Message) -> MessageOut:
    qa = None
    if msg.ai_response_id and msg.ai_response is not None:
        qa = serialize_qa(msg.ai_response)
    return MessageOut(
        id=msg.id,
        conversation_id=msg.conversation_id,
        role=msg.role,
        content=msg.content,
        status=msg.status,
        answer_mode=msg.answer_mode,
        feedback=msg.feedback,
        model_metadata=msg.model_metadata or {},
        error_metadata=msg.error_metadata or {},
        attachments=[serialize_attachment(a) for a in msg.attachments if a.document is not None],
        qa=qa,
        created_at=aware(msg.created_at),
        updated_at=aware(msg.updated_at),
    )


# --------------------------------------------------------------------------------------
# Turn execution
# --------------------------------------------------------------------------------------
def derive_title(text: str) -> str:
    first = re.sub(r"\s+", " ", text.strip().splitlines()[0] if text.strip() else "").strip()
    if len(first) <= 60:
        return first or DEFAULT_TITLE
    cut = first[:60].rsplit(" ", 1)[0]
    return f"{cut}…"


def _history_before(db: Session, conv: Conversation, before: Message) -> List[Tuple[str, str]]:
    rows = db.execute(
        select(Message)
        .where(
            Message.conversation_id == conv.id,
            Message.created_at < before.created_at,
            Message.id != before.id,
        )
        .order_by(Message.created_at.desc())
        .limit(12)
    ).scalars().all()
    history: List[Tuple[str, str]] = []
    for m in reversed(rows):
        if m.role == "user" and m.status == "failed":
            continue
        history.append((m.role, m.content))
    return history


def gemini_error_response(exc: Exception) -> Tuple[int, str, str]:
    """Map an AI failure to (http_status, error_code, user-facing message)."""
    if isinstance(exc, GeminiNotConfiguredError):
        return (
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "not_configured",
            "AI answers are unavailable: GEMINI_API_KEY is not configured on the backend.",
        )
    if isinstance(exc, GeminiRateLimitError):
        return status.HTTP_429_TOO_MANY_REQUESTS, exc.code, exc.user_message
    if isinstance(exc, GeminiTimeoutError):
        return status.HTTP_504_GATEWAY_TIMEOUT, exc.code, exc.user_message
    if isinstance(exc, GeminiGenerationError):
        return status.HTTP_502_BAD_GATEWAY, exc.code, exc.user_message
    return status.HTTP_500_INTERNAL_SERVER_ERROR, "internal_error", "Something went wrong while generating the answer."


def execute_turn(db: Session, conv: Conversation, user: User, user_msg: Message) -> Message:
    """Generate and persist the assistant reply for user_msg. On failure marks user_msg failed and raises HTTPException."""
    settings = get_settings()
    history = _history_before(db, conv, user_msg)
    ready, pending = resolve_scope(db, conv, user)

    try:
        if not ready:
            if pending:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "documents_not_ready",
                        "message": "Attached documents are still processing or failed to process: "
                        + ", ".join(f"{d.title} ({d.status.replace('_', ' ')})" for d in pending),
                    },
                )
            if not settings.enable_general_chat:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "no_documents",
                        "message": "Attach a document (or enable Library search) to ask a question.",
                    },
                )
            result = get_gemini_client().generate_text(
                system_instruction=GENERAL_ASSISTANT_PROMPT,
                history=history,
                prompt=user_msg.content,
                model_name=conv.selected_model,
            )
            assistant = Message(
                conversation_id=conv.id,
                role="assistant",
                content=result.text,
                status="complete",
                answer_mode="general",
                model_metadata={
                    "model": result.model_name,
                    "latency_ms": result.latency_ms,
                    "prompt_tokens": result.prompt_tokens,
                    "completion_tokens": result.completion_tokens,
                    "grounded": False,
                },
            )
        else:
            ai_resp = run_question_answering_workflow(
                db,
                document=ready[0],
                scope_documents=ready,
                question_text=user_msg.content.strip(),
                user_id=user.id,
                conversation_id=conv.id,
                history=history,
                model_name=conv.selected_model,
            )
            ai_resp = db.get(AIResponse, ai_resp.id)
            assistant = Message(
                conversation_id=conv.id,
                role="assistant",
                content=ai_resp.answer_text,
                status="complete",
                answer_mode="grounded",
                ai_response_id=ai_resp.id,
                model_metadata={
                    "model": ai_resp.model_name,
                    "latency_ms": ai_resp.latency_ms,
                    "prompt_tokens": ai_resp.prompt_tokens,
                    "completion_tokens": ai_resp.completion_tokens,
                    "prompt_version_id": ai_resp.prompt_version_id,
                    "validation_status": ai_resp.validation.validation_status if ai_resp.validation else None,
                    "scope_document_ids": [d.id for d in ready],
                    "skipped_documents": [d.id for d in pending],
                    "grounded": True,
                },
            )
    except HTTPException as exc:
        db.rollback()
        detail = exc.detail if isinstance(exc.detail, dict) else {"code": "error", "message": str(exc.detail)}
        _mark_failed(db, conv, user_msg, detail["code"], detail["message"])
        raise HTTPException(status_code=exc.status_code, detail={**detail, "user_message_id": user_msg.id}) from exc
    except Exception as exc:  # Gemini/network failures and unexpected errors
        db.rollback()
        http_status, code, message = gemini_error_response(exc)
        if http_status == 500:
            logger.exception("Conversation turn failed unexpectedly")
        _mark_failed(db, conv, user_msg, code, message)
        raise HTTPException(
            status_code=http_status,
            detail={"code": code, "message": message, "user_message_id": user_msg.id},
        ) from exc

    user_msg = db.get(Message, user_msg.id)
    user_msg.status = "sent"
    user_msg.error_metadata = {}
    db.add(assistant)
    conv = db.get(Conversation, conv.id)
    conv.updated_at = utcnow()
    db.flush()
    record_audit_event(
        db,
        action="conversation_turn",
        entity_type="message",
        entity_id=assistant.id,
        user_id=user.id,
        document_id=ready[0].id if ready else None,
        details={"conversation_id": conv.id, "answer_mode": assistant.answer_mode, "model": assistant.model_metadata.get("model")},
    )
    db.commit()
    db.refresh(assistant)
    return assistant


def _mark_failed(db: Session, conv: Conversation, user_msg: Message, code: str, message: str) -> None:
    msg = db.get(Message, user_msg.id)
    if msg is None:
        return
    msg.status = "failed"
    msg.error_metadata = {"code": code, "message": message, "at": utcnow().isoformat()}
    c = db.get(Conversation, conv.id)
    if c is not None:
        c.updated_at = utcnow()
    db.commit()


def messages_after(db: Session, conv: Conversation, msg: Message) -> List[Message]:
    return db.execute(
        select(Message)
        .where(Message.conversation_id == conv.id, Message.created_at > msg.created_at)
        .order_by(Message.created_at)
    ).scalars().all()


def search_snippets(db: Session, user: User, q: str) -> Dict[str, str]:
    """conversation_id -> first matching message excerpt, for the user's own conversations only."""
    like = f"%{q}%"
    rows = db.execute(
        select(Message.conversation_id, Message.content)
        .join(Conversation, Conversation.id == Message.conversation_id)
        .where(Conversation.user_id == user.id, Message.content.ilike(like))
        .order_by(Message.created_at.desc())
        .limit(200)
    ).all()
    out: Dict[str, str] = {}
    needle = q.lower()
    for conv_id, content in rows:
        if conv_id in out:
            continue
        idx = content.lower().find(needle)
        start = max(0, idx - 50)
        out[conv_id] = ("…" if start else "") + content[start : idx + len(q) + 70].replace("\n", " ")
    return out
