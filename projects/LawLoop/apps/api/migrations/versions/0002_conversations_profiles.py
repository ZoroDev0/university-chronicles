"""Conversations, messages, conversation attachments, user profile fields.

Idempotent by design: revision 0001 builds tables from the live model metadata,
so on a brand-new database these objects may already exist. Every operation
checks the current schema first and never drops or rewrites existing data.

Revision ID: 0002_conversations_profiles
Revises: 0001_initial_schema
Create Date: 2026-12-09
"""
from __future__ import annotations

import sqlalchemy as sa
from alembic import op

from app.core.database import Base
import app.models.entities  # noqa: F401

revision = "0002_conversations_profiles"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None

NEW_TABLES = ("conversations", "messages", "conversation_attachments")

NEW_COLUMNS = {
    "users": [
        sa.Column("display_name", sa.String(120), nullable=True),
        sa.Column("avatar_url", sa.String(512), nullable=True),
        sa.Column("preferences", sa.JSON(), nullable=False, server_default=sa.text("'{}'")),
    ],
    "questions": [
        sa.Column("conversation_id", sa.String(36), nullable=True),
        sa.Column("scope_document_ids", sa.JSON(), nullable=False, server_default=sa.text("'[]'")),
    ],
    "evidence_citations": [
        sa.Column("document_id", sa.String(36), nullable=True),
    ],
}


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    # 1. New tables, created in dependency order from the model metadata.
    for name in NEW_TABLES:
        if name not in existing_tables:
            Base.metadata.tables[name].create(bind=bind)

    # 2. New nullable / defaulted columns on existing tables.
    for table, columns in NEW_COLUMNS.items():
        present = {c["name"] for c in inspector.get_columns(table)}
        for col in columns:
            if col.name not in present:
                op.add_column(table, col.copy())

    # 3. Indexes for the new columns (skip on SQLite ALTER limitations is unnecessary for indexes).
    inspector = sa.inspect(bind)
    q_indexes = {ix["name"] for ix in inspector.get_indexes("questions")}
    if "ix_questions_conversation_id" not in q_indexes:
        op.create_index("ix_questions_conversation_id", "questions", ["conversation_id"])


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    q_indexes = {ix["name"] for ix in inspector.get_indexes("questions")}
    if "ix_questions_conversation_id" in q_indexes:
        op.drop_index("ix_questions_conversation_id", table_name="questions")
    for table, columns in NEW_COLUMNS.items():
        present = {c["name"] for c in inspector.get_columns(table)}
        for col in columns:
            if col.name in present:
                with op.batch_alter_table(table) as batch:
                    batch.drop_column(col.name)
    for name in reversed(NEW_TABLES):
        if name in set(inspector.get_table_names()):
            Base.metadata.tables[name].drop(bind=bind)
