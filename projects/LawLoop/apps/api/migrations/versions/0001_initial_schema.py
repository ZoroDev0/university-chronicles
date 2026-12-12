"""Initial LawLoop relational schema with optional pgvector support.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-09
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa
from sqlalchemy import text

from app.core.database import Base
import app.models.entities  # noqa: F401

revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name
    has_vector = False
    if dialect == "postgresql":
        res = bind.execute(
            text("SELECT 1 FROM pg_available_extensions WHERE name = 'vector'")
        ).scalar()
        if res:
            bind.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
            has_vector = True

    Base.metadata.create_all(bind=bind)

    if dialect == "postgresql" and has_vector:
        bind.execute(
            text(
                "ALTER TABLE embeddings ADD COLUMN IF NOT EXISTS embedding_vector vector(768)"
            )
        )
        bind.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_embeddings_vector_cosine "
                "ON embeddings USING hnsw (embedding_vector vector_cosine_ops)"
            )
        )


def downgrade() -> None:
    bind = op.get_bind()
    Base.metadata.drop_all(bind=bind)
