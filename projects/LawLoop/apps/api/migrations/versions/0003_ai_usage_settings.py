"""AI usage events and application settings.

Idempotent like 0002: creates the tables only if they are missing and never touches data.

Revision ID: 0003_ai_usage_settings
Revises: 0002_conversations_profiles
Create Date: 2026-12-10
"""
from __future__ import annotations

import sqlalchemy as sa
from alembic import op

from app.core.database import Base
import app.models.entities  # noqa: F401

revision = "0003_ai_usage_settings"
down_revision = "0002_conversations_profiles"
branch_labels = None
depends_on = None

NEW_TABLES = ("ai_usage_events", "app_settings")


def upgrade() -> None:
    bind = op.get_bind()
    existing = set(sa.inspect(bind).get_table_names())
    for name in NEW_TABLES:
        if name not in existing:
            Base.metadata.tables[name].create(bind=bind)


def downgrade() -> None:
    bind = op.get_bind()
    existing = set(sa.inspect(bind).get_table_names())
    for name in reversed(NEW_TABLES):
        if name in existing:
            Base.metadata.tables[name].drop(bind=bind)
