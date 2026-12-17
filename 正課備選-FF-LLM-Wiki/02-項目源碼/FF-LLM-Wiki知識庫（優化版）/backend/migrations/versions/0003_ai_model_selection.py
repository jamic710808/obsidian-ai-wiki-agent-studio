"""Add multi-provider pi-ai selection fields to model_profiles.

Revision ID: 0003_ai_model_selection
Revises: 0002_snapshot_compiler_metadata
Create Date: 2026-12-17
"""

import sqlalchemy as sa
from alembic import op

revision = "0003_ai_model_selection"
down_revision = "0002_snapshot_compiler_metadata"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_cols = {col["name"] for col in inspector.get_columns("model_profiles")}

    with op.batch_alter_table("model_profiles") as batch_op:
        if "auth_type" not in existing_cols:
            batch_op.add_column(
                sa.Column("auth_type", sa.String(length=24), nullable=False, server_default="api_key")
            )
        if "provider_id" not in existing_cols:
            batch_op.add_column(
                sa.Column(
                    "provider_id", sa.String(length=80), nullable=False, server_default="deepseek"
                )
            )
        if "protocol" not in existing_cols:
            batch_op.add_column(
                sa.Column(
                    "protocol",
                    sa.String(length=48),
                    nullable=False,
                    server_default="openai-completions",
                )
            )
        if "reasoning_effort" not in existing_cols:
            batch_op.add_column(
                sa.Column(
                    "reasoning_effort", sa.String(length=24), nullable=False, server_default="medium"
                )
            )


def downgrade() -> None:
    with op.batch_alter_table("model_profiles") as batch_op:
        batch_op.drop_column("reasoning_effort")
        batch_op.drop_column("protocol")
        batch_op.drop_column("provider_id")
        batch_op.drop_column("auth_type")
