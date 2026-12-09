from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import Conversation, ConversationAttachment, Message, User
from app.schemas.domain import (
    AttachDocumentsRequest,
    AttachmentOut,
    ConversationCreateRequest,
    ConversationOut,
    ConversationUpdateRequest,
    EditMessageRequest,
    FeedbackRequest,
    MessageOut,
    MessagePage,
    SendMessageRequest,
    TurnResult,
)
from app.services.audit_service import record_audit_event
from app.services.conversations import (
    DEFAULT_TITLE,
    attach_documents,
    derive_title,
    execute_turn,
    get_owned_conversation,
    messages_after,
    search_snippets,
    serialize_attachment,
    serialize_conversation,
    serialize_message,
    utcnow,
)

router = APIRouter(prefix="/api/conversations", tags=["conversations"])


def _validate_model(model: Optional[str]) -> Optional[str]:
    if model is None:
        return None
    if model not in get_settings().available_models:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Model '{model}' is not enabled on this workspace.")
    return model


@router.get("/models")
def list_models(current_user: User = Depends(get_current_user)) -> dict:
    settings = get_settings()
    return {
        "default": settings.gemini_model,
        "available": settings.available_models,
        "gemini_configured": settings.gemini_configured,
        "general_chat_enabled": settings.enable_general_chat,
    }


@router.get("", response_model=List[ConversationOut])
def list_conversations(
    q: Optional[str] = Query(default=None, max_length=200),
    status_filter: str = Query(default="active", alias="status", pattern="^(active|archived|all)$"),
    limit: int = Query(default=100, ge=1, le=300),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[ConversationOut]:
    stmt = select(Conversation).where(Conversation.user_id == current_user.id)
    if status_filter != "all":
        stmt = stmt.where(Conversation.status == status_filter)
    snippets = {}
    if q and q.strip():
        needle = q.strip()
        snippets = search_snippets(db, current_user, needle)
        stmt = stmt.where(or_(Conversation.title.ilike(f"%{needle}%"), Conversation.id.in_(list(snippets.keys()) or [""])))
    rows = db.execute(
        stmt.order_by(Conversation.pinned.desc(), Conversation.updated_at.desc()).limit(limit)
    ).scalars().all()
    return [serialize_conversation(db, c, snippet=snippets.get(c.id)) for c in rows]


@router.post("", response_model=ConversationOut, status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: ConversationCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationOut:
    conv = Conversation(
        user_id=current_user.id,
        title=(payload.title or "").strip() or DEFAULT_TITLE,
        selected_model=_validate_model(payload.selected_model),
        retrieval_scope=payload.retrieval_scope,
    )
    db.add(conv)
    db.flush()
    if payload.document_ids:
        attach_documents(db, conv, current_user, payload.document_ids, attachment_type="library")
    record_audit_event(db, action="conversation_created", entity_type="conversation", entity_id=conv.id, user_id=current_user.id)
    db.commit()
    db.refresh(conv)
    return serialize_conversation(db, conv)


@router.get("/{conversation_id}", response_model=ConversationOut)
def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationOut:
    return serialize_conversation(db, get_owned_conversation(db, conversation_id, current_user))


@router.patch("/{conversation_id}", response_model=ConversationOut)
def update_conversation(
    conversation_id: str,
    payload: ConversationUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationOut:
    conv = get_owned_conversation(db, conversation_id, current_user)
    if payload.title is not None:
        conv.title = payload.title.strip()[:255] or DEFAULT_TITLE
    if payload.pinned is not None:
        conv.pinned = payload.pinned
    if payload.archived is not None:
        conv.status = "archived" if payload.archived else "active"
        conv.archived_at = utcnow() if payload.archived else None
    if "selected_model" in payload.model_fields_set:
        conv.selected_model = _validate_model(payload.selected_model)
    if payload.retrieval_scope is not None:
        conv.retrieval_scope = payload.retrieval_scope
    db.commit()
    db.refresh(conv)
    return serialize_conversation(db, conv)


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    conv = get_owned_conversation(db, conversation_id, current_user)
    title = conv.title
    db.delete(conv)  # cascades messages + attachments; AI responses remain for audit/review
    record_audit_event(
        db,
        action="conversation_deleted",
        entity_type="conversation",
        entity_id=conversation_id,
        user_id=current_user.id,
        details={"title": title},
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------------------
# Messages
# --------------------------------------------------------------------------------------
@router.get("/{conversation_id}/messages", response_model=MessagePage)
def list_messages(
    conversation_id: str,
    before: Optional[str] = Query(default=None, description="Cursor: id of the oldest message already loaded"),
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MessagePage:
    conv = get_owned_conversation(db, conversation_id, current_user)
    stmt = select(Message).where(Message.conversation_id == conv.id)
    if before:
        anchor = db.get(Message, before)
        if not anchor or anchor.conversation_id != conv.id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid cursor.")
        stmt = stmt.where(Message.created_at < anchor.created_at)
    rows = db.execute(stmt.order_by(Message.created_at.desc()).limit(limit + 1)).scalars().all()
    has_more = len(rows) > limit
    rows = list(reversed(rows[:limit]))
    return MessagePage(
        messages=[serialize_message(m) for m in rows],
        has_more=has_more,
        next_cursor=rows[0].id if has_more and rows else None,
    )


@router.post("/{conversation_id}/messages", response_model=TurnResult)
def send_message(
    conversation_id: str,
    payload: SendMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TurnResult:
    conv = get_owned_conversation(db, conversation_id, current_user)
    user_msg = Message(conversation_id=conv.id, role="user", content=payload.content.strip(), status="pending")
    db.add(user_msg)
    db.flush()
    if payload.document_ids:
        attach_documents(db, conv, current_user, payload.document_ids, attachment_type="upload", message=user_msg)
    if conv.title == DEFAULT_TITLE:
        conv.title = derive_title(payload.content)
    conv.updated_at = utcnow()
    db.commit()
    db.refresh(user_msg)

    assistant = execute_turn(db, conv, current_user, user_msg)
    db.refresh(conv)
    return TurnResult(
        conversation=serialize_conversation(db, conv),
        user_message=serialize_message(db.get(Message, user_msg.id)),
        assistant_message=serialize_message(assistant),
    )


def _get_message(db: Session, conv: Conversation, message_id: str) -> Message:
    msg = db.get(Message, message_id)
    if not msg or msg.conversation_id != conv.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
    return msg


def _rerun(db: Session, conv: Conversation, user: User, user_msg: Message) -> TurnResult:
    assistant = execute_turn(db, conv, user, user_msg)
    db.refresh(conv)
    return TurnResult(
        conversation=serialize_conversation(db, conv),
        user_message=serialize_message(db.get(Message, user_msg.id)),
        assistant_message=serialize_message(assistant),
    )


@router.post("/{conversation_id}/messages/{message_id}/retry", response_model=TurnResult)
def retry_message(
    conversation_id: str,
    message_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TurnResult:
    """Re-run a user message whose answer failed (e.g. Gemini rate limit)."""
    conv = get_owned_conversation(db, conversation_id, current_user)
    msg = _get_message(db, conv, message_id)
    if msg.role != "user" or msg.status != "failed":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only failed questions can be retried.")
    if messages_after(db, conv, msg):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Only the latest question can be retried.")
    msg.status = "pending"
    db.commit()
    return _rerun(db, conv, current_user, msg)


@router.post("/{conversation_id}/messages/{message_id}/regenerate", response_model=TurnResult)
def regenerate_message(
    conversation_id: str,
    message_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TurnResult:
    """Replace the latest assistant answer with a freshly generated one."""
    conv = get_owned_conversation(db, conversation_id, current_user)
    msg = _get_message(db, conv, message_id)
    if msg.role != "assistant":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only assistant answers can be regenerated.")
    if messages_after(db, conv, msg):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Only the latest answer can be regenerated.")
    user_msg = db.execute(
        select(Message)
        .where(Message.conversation_id == conv.id, Message.role == "user", Message.created_at < msg.created_at)
        .order_by(Message.created_at.desc())
        .limit(1)
    ).scalar_one_or_none()
    if not user_msg:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No question found to regenerate from.")
    db.delete(msg)
    user_msg.status = "pending"
    db.commit()
    return _rerun(db, conv, current_user, user_msg)


@router.patch("/{conversation_id}/messages/{message_id}", response_model=TurnResult)
def edit_message(
    conversation_id: str,
    message_id: str,
    payload: EditMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TurnResult:
    """Edit a question and resubmit it. Every later message in the conversation is discarded."""
    conv = get_owned_conversation(db, conversation_id, current_user)
    msg = _get_message(db, conv, message_id)
    if msg.role != "user":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only your own questions can be edited.")
    if not payload.content.strip():
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Message cannot be empty.")
    for later in messages_after(db, conv, msg):
        db.delete(later)
    msg.content = payload.content.strip()
    msg.status = "pending"
    msg.error_metadata = {}
    db.commit()
    return _rerun(db, conv, current_user, msg)


@router.put("/{conversation_id}/messages/{message_id}/feedback", response_model=MessageOut)
def set_feedback(
    conversation_id: str,
    message_id: str,
    payload: FeedbackRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MessageOut:
    conv = get_owned_conversation(db, conversation_id, current_user)
    msg = _get_message(db, conv, message_id)
    if msg.role != "assistant":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Feedback applies to assistant answers only.")
    msg.feedback = payload.value
    record_audit_event(
        db,
        action="answer_feedback",
        entity_type="message",
        entity_id=msg.id,
        user_id=current_user.id,
        details={"value": payload.value, "conversation_id": conv.id},
    )
    db.commit()
    db.refresh(msg)
    return serialize_message(msg)


# --------------------------------------------------------------------------------------
# Attachments
# --------------------------------------------------------------------------------------
@router.post("/{conversation_id}/attachments", response_model=List[AttachmentOut])
def add_attachments(
    conversation_id: str,
    payload: AttachDocumentsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[AttachmentOut]:
    conv = get_owned_conversation(db, conversation_id, current_user)
    attach_documents(db, conv, current_user, payload.document_ids, attachment_type=payload.attachment_type)
    conv.updated_at = utcnow()
    db.commit()
    db.refresh(conv)
    return [serialize_attachment(a) for a in conv.attachments]


@router.delete(
    "/{conversation_id}/attachments/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def remove_attachment(
    conversation_id: str,
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    conv = get_owned_conversation(db, conversation_id, current_user)
    att = db.execute(
        select(ConversationAttachment).where(
            ConversationAttachment.conversation_id == conv.id,
            ConversationAttachment.document_id == document_id,
        )
    ).scalar_one_or_none()
    if not att:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attachment not found.")
    db.delete(att)  # the document stays in the Library
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
