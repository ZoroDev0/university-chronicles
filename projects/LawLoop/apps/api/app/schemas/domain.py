from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


# --- Auth ---
class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=10, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr
    full_name: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    preferences: Dict[str, Any] = Field(default_factory=dict)
    role: str
    is_active: bool
    created_at: datetime


class AuthResponse(BaseModel):
    """Returned by login/register. The session itself travels in an HTTP-only cookie;
    access_token is included for non-browser API clients."""

    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    display_name: Optional[str] = Field(default=None, max_length=120)
    email: Optional[EmailStr] = None
    avatar_url: Optional[str] = Field(default=None, max_length=512)
    preferences: Optional[Dict[str, Any]] = None

    @field_validator("avatar_url")
    @classmethod
    def https_avatar(cls, v: Optional[str]) -> Optional[str]:
        if v and not (v.startswith("https://") or v.startswith("http://localhost")):
            raise ValueError("Avatar URL must use https://")
        return v or None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=10, max_length=128)


# --- Documents ---
class DocumentRenameRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)


class DocumentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    filename: str
    mime_type: str
    file_size_bytes: int
    page_count: int
    status: str
    is_scanned: bool
    is_synthetic: bool
    processing_error: Optional[str] = None
    quality_report: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


class DocumentPageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    page_number: int
    width: float
    height: float
    extracted_text: str
    char_count: int
    detected_headings: List[str] = Field(default_factory=list)
    text_blocks: List[Dict[str, Any]] = Field(default_factory=list)


class ClauseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    document_id: str
    chunk_id: str
    clause_id: str
    category: str
    section_heading: Optional[str] = None
    page_number: int
    excerpt: str
    confidence: float
    classification_method: str
    matched_signals: List[str] = Field(default_factory=list)


class DocumentDetailResponse(DocumentSummary):
    is_duplicate: bool = False
    doc_metadata: Dict[str, Any] = Field(default_factory=dict)
    processing_history: List[Dict[str, Any]] = Field(default_factory=list)
    chunk_count: int = 0
    clause_count: int = 0
    embedding_count: int = 0


# --- Structured Gemini AI Output (Strict Schema) ---
class EvidenceItemSchema(BaseModel):
    quote: str = Field(min_length=1, description="Exact verbatim quotation from the supplied document excerpt.")
    clause_id: Optional[str] = Field(default=None, description="Clause identifier if present, e.g. '4.2'.")
    page_number: Optional[int] = Field(default=None, ge=1, description="1-based page number of the quote.")
    document_ref: Optional[str] = Field(
        default=None,
        description="The document_ref attribute (e.g. 'D1') of the excerpt the quote was copied from.",
    )


class GroundedAnswerPayload(BaseModel):
    answer: str = Field(min_length=1)
    status: Literal["supported", "not_found", "ambiguous", "contradictory"]
    confidence: float = Field(ge=0.0, le=1.0)
    evidence: List[EvidenceItemSchema] = Field(default_factory=list)
    reasoning_summary: str = Field(default="")
    requires_human_review: bool = Field(default=False)

    @field_validator("confidence", mode="before")
    @classmethod
    def clamp_confidence(cls, v: Any) -> float:
        try:
            f = float(v)
        except Exception:
            return 0.0
        return max(0.0, min(1.0, f))


# --- Q&A API ---
class AskQuestionRequest(BaseModel):
    document_id: str
    question: str = Field(min_length=3, max_length=2000)
    clause_filter: Optional[str] = None
    top_k: int = Field(default=6, ge=1, le=20)
    prompt_version: Optional[str] = None
    temperature: float = Field(default=0.0, ge=0.0, le=1.0)


class EvidenceCitationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    quote: str
    document_id: Optional[str] = None
    clause_id: Optional[str] = None
    page_number: Optional[int] = None
    matched_in_source: bool
    match_score: float
    actual_page_found: Optional[int] = None
    source_offsets: Dict[str, Any] = Field(default_factory=dict)


class ValidationResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    validation_status: str
    quote_existence_passed: bool
    clause_id_passed: bool
    page_reference_passed: bool
    evidence_support_passed: bool
    overclaim_check_passed: bool
    abstention_check_passed: bool
    support_ratio: float
    issues: List[str] = Field(default_factory=list)
    checks_detail: Dict[str, Any] = Field(default_factory=dict)


class QAResponseOut(BaseModel):
    question_id: str
    ai_response_id: str
    document_id: str
    question_text: str
    answer: str
    status: str
    model_confidence: float
    reasoning_summary: str
    requires_human_review: bool
    model_name: str
    prompt_version_id: Optional[str] = None
    latency_ms: float
    injection_detected: bool
    citations: List[EvidenceCitationOut] = Field(default_factory=list)
    validation: Optional[ValidationResultOut] = None
    retrieved_chunks: List[Dict[str, Any]] = Field(default_factory=list)
    review_id: Optional[str] = None
    created_at: datetime


# --- Human Review ---
class ReviewDecisionRequest(BaseModel):
    decision: Literal["approved", "rejected", "corrected", "escalated"]
    approved_answer: Optional[str] = None
    reviewer_comments: Optional[str] = None
    escalation_reason: Optional[str] = None


class ManualEscalateRequest(BaseModel):
    ai_response_id: str
    reason: Optional[str] = None


class HumanReviewOut(BaseModel):
    id: str
    ai_response_id: str
    document_id: str
    document_title: str
    question_text: str
    original_answer: str
    approved_answer: Optional[str] = None
    decision: str
    reviewer_id: Optional[str] = None
    reviewer_name: Optional[str] = None
    reviewer_comments: Optional[str] = None
    escalation_reason: Optional[str] = None
    validation_status: Optional[str] = None
    validation_issues: List[str] = Field(default_factory=list)
    citations: List[EvidenceCitationOut] = Field(default_factory=list)
    reviewed_at: Optional[datetime] = None
    created_at: datetime


# --- Prompts ---
class CreatePromptVersionRequest(BaseModel):
    version: str = Field(min_length=1, max_length=32)
    role: str = Field(min_length=5)
    context: str = Field(min_length=5)
    task: str = Field(min_length=5)
    constraints: List[str] = Field(default_factory=list)
    examples: List[Dict[str, Any]] = Field(default_factory=list)
    output_format: str = Field(min_length=5)
    change_notes: Optional[str] = None
    activate: bool = False


class PromptVersionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    version: str
    role: str
    context: str
    task: str
    constraints: List[str]
    examples: List[Dict[str, Any]]
    output_format: str
    is_locked: bool
    change_notes: Optional[str] = None
    created_at: datetime


class PromptTemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    code: str
    name: str
    description: str
    active_version: str
    created_at: datetime
    versions: List[PromptVersionOut] = Field(default_factory=list)


# --- Evaluation Lab ---
class RunEvaluationRequest(BaseModel):
    case_ids: Optional[List[str]] = None
    top_k: int = Field(default=6, ge=1, le=20)
    temperature: float = Field(default=0.0, ge=0.0, le=1.0)


class TenRunExperimentRequest(BaseModel):
    case_id: str
    runs: int = Field(default=10, ge=2, le=10)
    top_k: int = Field(default=6, ge=1, le=20)
    temperature: float = Field(default=0.2, ge=0.0, le=1.0)


class ToolComparisonCreateRequest(BaseModel):
    case_id: Optional[str] = None
    tool_name: str = Field(min_length=2, max_length=128)
    access_tier: Literal["api_payg", "api_free_tier", "consumer_free_tier"]
    question_text: str = Field(min_length=3)
    observed_answer: str = Field(min_length=1)
    evidence_provided: str = ""
    accuracy_score: float = Field(ge=0.0, le=1.0)
    evidence_quality_score: float = Field(ge=0.0, le=1.0)
    hallucination_observed: bool = False
    consistency_notes: str = ""
    latency_ms: Optional[float] = None
    availability_notes: str = ""
    usability_notes: str = ""


# --- Conversations ---
class ConversationCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    selected_model: Optional[str] = Field(default=None, max_length=128)
    retrieval_scope: Literal["attached", "library"] = "attached"
    document_ids: List[str] = Field(default_factory=list, max_length=20)


class ConversationUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    pinned: Optional[bool] = None
    archived: Optional[bool] = None
    selected_model: Optional[str] = Field(default=None, max_length=128)
    retrieval_scope: Optional[Literal["attached", "library"]] = None


class AttachDocumentsRequest(BaseModel):
    document_ids: List[str] = Field(min_length=1, max_length=20)
    attachment_type: Literal["upload", "library"] = "library"


class AttachmentOut(BaseModel):
    id: str
    document_id: str
    message_id: Optional[str] = None
    attachment_type: str
    title: str
    filename: str
    mime_type: str
    file_size_bytes: int
    page_count: int
    status: str
    created_at: datetime


class ConversationOut(BaseModel):
    id: str
    title: str
    status: str
    pinned: bool
    selected_model: Optional[str] = None
    retrieval_scope: str
    archived_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    message_count: int = 0
    snippet: Optional[str] = None
    attachments: List[AttachmentOut] = Field(default_factory=list)


class SendMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=8000)
    document_ids: List[str] = Field(default_factory=list, max_length=20)

    @field_validator("content")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Message cannot be empty.")
        return v


class EditMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=8000)


class FeedbackRequest(BaseModel):
    value: Optional[Literal["up", "down"]] = None


class MessageOut(BaseModel):
    id: str
    conversation_id: str
    role: str
    content: str
    status: str
    answer_mode: Optional[str] = None
    feedback: Optional[str] = None
    model_metadata: Dict[str, Any] = Field(default_factory=dict)
    error_metadata: Dict[str, Any] = Field(default_factory=dict)
    attachments: List[AttachmentOut] = Field(default_factory=list)
    qa: Optional[QAResponseOut] = None
    created_at: datetime
    updated_at: datetime


class MessagePage(BaseModel):
    messages: List[MessageOut]
    has_more: bool
    next_cursor: Optional[str] = None


class TurnResult(BaseModel):
    conversation: ConversationOut
    user_message: MessageOut
    assistant_message: Optional[MessageOut] = None
