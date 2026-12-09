from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    display_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    avatar_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    # theme (light|dark|system), greeting_style, timezone, sidebar_collapsed, ...
    preferences: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="analyst", nullable=False)  # analyst, reviewer, admin
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    documents: Mapped[List["Document"]] = relationship(back_populates="owner", cascade="all, delete-orphan")
    questions: Mapped[List["Question"]] = relationship(back_populates="user")
    conversations: Mapped[List["Conversation"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    owner_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_path: Mapped[str] = mapped_column(String(512), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(128), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    page_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="uploaded", nullable=False, index=True)
    # uploaded, extracting, chunking, classifying, embedding, processed, unsupported_scanned, failed
    is_scanned: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    processing_error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    processing_history: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    doc_metadata: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    quality_report: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    owner: Mapped["User"] = relationship(back_populates="documents")
    pages: Mapped[List["DocumentPage"]] = relationship(back_populates="document", cascade="all, delete-orphan", order_by="DocumentPage.page_number")
    chunks: Mapped[List["DocumentChunk"]] = relationship(back_populates="document", cascade="all, delete-orphan", order_by="DocumentChunk.chunk_index")
    clauses: Mapped[List["Clause"]] = relationship(back_populates="document", cascade="all, delete-orphan")
    questions: Mapped[List["Question"]] = relationship(back_populates="document", cascade="all, delete-orphan")


class DocumentPage(Base):
    __tablename__ = "document_pages"
    __table_args__ = (
        UniqueConstraint("document_id", "page_number", name="uq_doc_page_num"),
        Index("ix_document_pages_doc_page", "document_id", "page_number"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    document_id: Mapped[str] = mapped_column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    page_number: Mapped[int] = mapped_column(Integer, nullable=False)
    width: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    height: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    extracted_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    char_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    detected_headings: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    text_blocks: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    document: Mapped["Document"] = relationship(back_populates="pages")


class DocumentChunk(Base):
    __tablename__ = "document_chunks"
    __table_args__ = (
        UniqueConstraint("document_id", "chunk_index", name="uq_doc_chunk_idx"),
        Index("ix_document_chunks_doc_clause", "document_id", "clause_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    document_id: Mapped[str] = mapped_column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    chunk_index: Mapped[int] = mapped_column(Integer, nullable=False)
    clause_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True, index=True)
    section_heading: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    page_number: Mapped[int] = mapped_column(Integer, nullable=False)
    page_end: Mapped[int] = mapped_column(Integer, nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    token_estimate: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    source_location: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    document: Mapped["Document"] = relationship(back_populates="chunks")
    embedding: Mapped[Optional["Embedding"]] = relationship(back_populates="chunk", uselist=False, cascade="all, delete-orphan")
    clauses: Mapped[List["Clause"]] = relationship(back_populates="chunk", cascade="all, delete-orphan")


class Clause(Base):
    __tablename__ = "clauses"
    __table_args__ = (
        Index("ix_clauses_doc_category", "document_id", "category"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    document_id: Mapped[str] = mapped_column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    chunk_id: Mapped[str] = mapped_column(String(36), ForeignKey("document_chunks.id", ondelete="CASCADE"), nullable=False)
    clause_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    section_heading: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    page_number: Mapped[int] = mapped_column(Integer, nullable=False)
    excerpt: Mapped[str] = mapped_column(Text, nullable=False)
    confidence: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    classification_method: Mapped[str] = mapped_column(String(32), default="deterministic_rules", nullable=False)
    matched_signals: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    document: Mapped["Document"] = relationship(back_populates="clauses")
    chunk: Mapped["DocumentChunk"] = relationship(back_populates="clauses")


class Embedding(Base):
    __tablename__ = "embeddings"
    __table_args__ = (
        UniqueConstraint("chunk_id", name="uq_embedding_chunk"),
        Index("ix_embeddings_doc", "document_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    document_id: Mapped[str] = mapped_column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    chunk_id: Mapped[str] = mapped_column(String(36), ForeignKey("document_chunks.id", ondelete="CASCADE"), nullable=False)
    model_name: Mapped[str] = mapped_column(String(128), nullable=False)
    dimensions: Mapped[int] = mapped_column(Integer, nullable=False)
    embedding_json: Mapped[list] = mapped_column(JSON, nullable=False)
    metadata_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    chunk: Mapped["DocumentChunk"] = relationship(back_populates="embedding")


class PromptTemplate(Base):
    __tablename__ = "prompt_templates"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    code: Mapped[str] = mapped_column(String(16), unique=True, nullable=False, index=True)  # P01..P06
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    active_version: Mapped[str] = mapped_column(String(32), default="1.0.0", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    versions: Mapped[List["PromptVersion"]] = relationship(back_populates="template", cascade="all, delete-orphan", order_by="PromptVersion.created_at.desc()")


class PromptVersion(Base):
    __tablename__ = "prompt_versions"
    __table_args__ = (
        UniqueConstraint("template_id", "version", name="uq_prompt_template_version"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    template_id: Mapped[str] = mapped_column(String(36), ForeignKey("prompt_templates.id", ondelete="CASCADE"), nullable=False, index=True)
    version: Mapped[str] = mapped_column(String(32), nullable=False)
    role: Mapped[str] = mapped_column(Text, nullable=False)
    context: Mapped[str] = mapped_column(Text, nullable=False)
    task: Mapped[str] = mapped_column(Text, nullable=False)
    constraints: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    examples: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    output_format: Mapped[str] = mapped_column(Text, nullable=False)
    is_locked: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    change_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    template: Mapped["PromptTemplate"] = relationship(back_populates="versions")


class Question(Base):
    __tablename__ = "questions"
    __table_args__ = (
        Index("ix_questions_doc_created", "document_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    document_id: Mapped[str] = mapped_column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    conversation_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True, index=True)
    # All documents that were in retrieval scope for this question (document_id is the primary one).
    scope_document_ids: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    clause_filter: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    retrieval_top_k: Mapped[int] = mapped_column(Integer, default=6, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    document: Mapped["Document"] = relationship(back_populates="questions")
    user: Mapped[Optional["User"]] = relationship(back_populates="questions")
    ai_responses: Mapped[List["AIResponse"]] = relationship(back_populates="question", cascade="all, delete-orphan")


class AIResponse(Base):
    __tablename__ = "ai_responses"
    __table_args__ = (
        Index("ix_ai_responses_status_created", "status", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    question_id: Mapped[str] = mapped_column(String(36), ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    prompt_version_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("prompt_versions.id", ondelete="SET NULL"), nullable=True)
    model_name: Mapped[str] = mapped_column(String(128), nullable=False)
    answer_text: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)  # supported, not_found, ambiguous, contradictory
    model_confidence: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    reasoning_summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    requires_human_review: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    retrieved_chunks: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    raw_structured_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    latency_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    prompt_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completion_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    injection_detected: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    question: Mapped["Question"] = relationship(back_populates="ai_responses")
    citations: Mapped[List["EvidenceCitation"]] = relationship(back_populates="ai_response", cascade="all, delete-orphan")
    validation: Mapped[Optional["ValidationResult"]] = relationship(back_populates="ai_response", uselist=False, cascade="all, delete-orphan")
    reviews: Mapped[List["HumanReview"]] = relationship(back_populates="ai_response", cascade="all, delete-orphan")


class EvidenceCitation(Base):
    __tablename__ = "evidence_citations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    ai_response_id: Mapped[str] = mapped_column(String(36), ForeignKey("ai_responses.id", ondelete="CASCADE"), nullable=False, index=True)
    chunk_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("document_chunks.id", ondelete="SET NULL"), nullable=True)
    # The document the quote was verified against (multi-document conversations).
    document_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True)
    quote: Mapped[str] = mapped_column(Text, nullable=False)
    clause_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    page_number: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    matched_in_source: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    match_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    actual_page_found: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    source_offsets: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    ai_response: Mapped["AIResponse"] = relationship(back_populates="citations")


class ValidationResult(Base):
    __tablename__ = "validation_results"
    __table_args__ = (
        UniqueConstraint("ai_response_id", name="uq_validation_ai_response"),
        Index("ix_validation_status", "validation_status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    ai_response_id: Mapped[str] = mapped_column(String(36), ForeignKey("ai_responses.id", ondelete="CASCADE"), nullable=False)
    validation_status: Mapped[str] = mapped_column(String(32), nullable=False)
    # verified, partially_verified, unsupported, citation_mismatch, not_found, human_review_required
    quote_existence_passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    clause_id_passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    page_reference_passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_support_passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    overclaim_check_passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    abstention_check_passed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    support_ratio: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    issues: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    checks_detail: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    ai_response: Mapped["AIResponse"] = relationship(back_populates="validation")


class HumanReview(Base):
    __tablename__ = "human_reviews"
    __table_args__ = (
        Index("ix_human_reviews_decision", "decision"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    ai_response_id: Mapped[str] = mapped_column(String(36), ForeignKey("ai_responses.id", ondelete="CASCADE"), nullable=False, index=True)
    reviewer_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    original_answer: Mapped[str] = mapped_column(Text, nullable=False)
    approved_answer: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    decision: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    # pending, approved, rejected, corrected, escalated
    reviewer_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    escalation_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    ai_response: Mapped["AIResponse"] = relationship(back_populates="reviews")
    reviewer: Mapped[Optional["User"]] = relationship()


class EvaluationDataset(Base):
    __tablename__ = "evaluation_datasets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    document_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True)
    created_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    cases: Mapped[List["EvaluationCase"]] = relationship(back_populates="dataset", cascade="all, delete-orphan", order_by="EvaluationCase.case_code")


class EvaluationCase(Base):
    __tablename__ = "evaluation_cases"
    __table_args__ = (
        UniqueConstraint("dataset_id", "case_code", name="uq_eval_dataset_case_code"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    dataset_id: Mapped[str] = mapped_column(String(36), ForeignKey("evaluation_datasets.id", ondelete="CASCADE"), nullable=False, index=True)
    case_code: Mapped[str] = mapped_column(String(16), nullable=False)  # Q01..Q30
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    expected_answer: Mapped[str] = mapped_column(Text, nullable=False)
    expected_evidence: Mapped[str] = mapped_column(Text, default="", nullable=False)
    expected_clause_ids: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    expected_pages: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    expected_status: Mapped[str] = mapped_column(String(32), nullable=False)  # supported, not_found, ambiguous, contradictory
    key_facts: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    dataset: Mapped["EvaluationDataset"] = relationship(back_populates="cases")
    runs: Mapped[List["EvaluationRun"]] = relationship(back_populates="case", cascade="all, delete-orphan")


class EvaluationRun(Base):
    __tablename__ = "evaluation_runs"
    __table_args__ = (
        Index("ix_eval_runs_experiment", "experiment_group_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    experiment_group_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    experiment_type: Mapped[str] = mapped_column(String(32), nullable=False)  # single_case, full_suite, ten_run_reliability
    run_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    case_id: Mapped[str] = mapped_column(String(36), ForeignKey("evaluation_cases.id", ondelete="CASCADE"), nullable=False, index=True)
    ai_response_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("ai_responses.id", ondelete="SET NULL"), nullable=True)
    model_name: Mapped[str] = mapped_column(String(128), nullable=False)
    prompt_version: Mapped[str] = mapped_column(String(64), nullable=False)
    retrieval_top_k: Mapped[int] = mapped_column(Integer, default=6, nullable=False)
    temperature: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    actual_answer: Mapped[str] = mapped_column(Text, nullable=False)
    actual_status: Mapped[str] = mapped_column(String(32), nullable=False)
    validation_status: Mapped[str] = mapped_column(String(32), nullable=False)
    cited_clauses: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    cited_pages: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    latency_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    answer_correct: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    evidence_accurate: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    citation_accurate: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    hallucination_detected: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    correct_abstention: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    validation_passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    requires_human_review: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    failure_category: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    metrics_detail: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    case: Mapped["EvaluationCase"] = relationship(back_populates="runs")


class ToolComparison(Base):
    __tablename__ = "tool_comparisons"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    case_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("evaluation_cases.id", ondelete="SET NULL"), nullable=True)
    tool_name: Mapped[str] = mapped_column(String(128), nullable=False)  # e.g., "Gemini API (LawLoop RAG)", "ChatGPT Free Tier"
    access_tier: Mapped[str] = mapped_column(String(64), nullable=False)  # api_payg, api_free_tier, consumer_free_tier
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    observed_answer: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_provided: Mapped[str] = mapped_column(Text, default="", nullable=False)
    accuracy_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)  # 0..1
    evidence_quality_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)  # 0..1
    hallucination_observed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    consistency_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    latency_ms: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    availability_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    usability_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    recorded_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        Index("ix_audit_logs_action_created", "action", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    document_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True)
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    status: Mapped[str] = mapped_column(String(32), default="success", nullable=False)
    details: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)


class Conversation(Base):
    __tablename__ = "conversations"
    __table_args__ = (
        Index("ix_conversations_user_updated", "user_id", "updated_at"),
        Index("ix_conversations_user_status", "user_id", "status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title: Mapped[str] = mapped_column(String(255), default="New conversation", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="active", nullable=False)  # active | archived
    pinned: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    selected_model: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    # attached = only documents attached to this conversation (default)
    # library  = every processed document in the user's Library (explicit opt-in)
    retrieval_scope: Mapped[str] = mapped_column(String(32), default="attached", nullable=False)
    archived_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="conversations")
    messages: Mapped[List["Message"]] = relationship(
        back_populates="conversation", cascade="all, delete-orphan", order_by="Message.created_at"
    )
    attachments: Mapped[List["ConversationAttachment"]] = relationship(
        back_populates="conversation", cascade="all, delete-orphan", order_by="ConversationAttachment.created_at"
    )


class Message(Base):
    __tablename__ = "messages"
    __table_args__ = (
        Index("ix_messages_conversation_created", "conversation_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    conversation_id: Mapped[str] = mapped_column(String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False)  # user | assistant
    content: Mapped[str] = mapped_column(Text, default="", nullable=False)
    # user: sent | failed ; assistant: complete
    status: Mapped[str] = mapped_column(String(32), default="complete", nullable=False)
    # grounded | general (assistant messages only)
    answer_mode: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    ai_response_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("ai_responses.id", ondelete="SET NULL"), nullable=True)
    feedback: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)  # up | down
    model_metadata: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    error_metadata: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    conversation: Mapped["Conversation"] = relationship(back_populates="messages")
    ai_response: Mapped[Optional["AIResponse"]] = relationship()
    attachments: Mapped[List["ConversationAttachment"]] = relationship(back_populates="message")


class ConversationAttachment(Base):
    __tablename__ = "conversation_attachments"
    __table_args__ = (
        UniqueConstraint("conversation_id", "document_id", name="uq_conversation_document"),
        Index("ix_conversation_attachments_doc", "document_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    conversation_id: Mapped[str] = mapped_column(String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    message_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("messages.id", ondelete="SET NULL"), nullable=True)
    document_id: Mapped[str] = mapped_column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    attachment_type: Mapped[str] = mapped_column(String(32), default="upload", nullable=False)  # upload | library
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    conversation: Mapped["Conversation"] = relationship(back_populates="attachments")
    message: Mapped[Optional["Message"]] = relationship(back_populates="attachments")
    document: Mapped["Document"] = relationship()


class AIUsageEvent(Base):
    """One row per request sent to the Gemini API, with the usage metadata Google returned.

    This is the application's own observed usage. It is not Google's account quota,
    which the Gemini API does not expose programmatically.
    """

    __tablename__ = "ai_usage_events"
    __table_args__ = (Index("ix_ai_usage_events_created", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    operation: Mapped[str] = mapped_column(String(32), nullable=False)  # grounded_answer | general_answer | embedding
    model_name: Mapped[str] = mapped_column(String(80), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False)  # ok | rate_limited | failed | auth_failed | timeout
    input_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    item_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)  # texts in an embedding batch
    latency_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class AppSetting(Base):
    """Small key/value store for administrator-controlled runtime settings (e.g. the demo AI budget)."""

    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    value: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)
