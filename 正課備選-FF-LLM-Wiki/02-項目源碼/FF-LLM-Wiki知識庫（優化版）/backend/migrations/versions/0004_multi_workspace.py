"""為多知識庫工作區底座新增專案描述、領域模板與目前啟用工作區欄位。

Revision ID: 0004_multi_workspace
Revises: 0003_ai_model_selection
Create Date: 2026-12-18
"""

import sqlalchemy as sa
from alembic import op

revision = "0004_multi_workspace"
down_revision = "0003_ai_model_selection"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    project_cols = {col["name"] for col in inspector.get_columns("projects")}
    with op.batch_alter_table("projects") as batch_op:
        if "description" not in project_cols:
            batch_op.add_column(
                sa.Column("description", sa.Text(), nullable=False, server_default="")
            )
        if "domain_template" not in project_cols:
            batch_op.add_column(
                sa.Column(
                    "domain_template",
                    sa.String(length=40),
                    nullable=False,
                    server_default="retail",
                )
            )

    pref_cols = {col["name"] for col in inspector.get_columns("app_preferences")}
    with op.batch_alter_table("app_preferences") as batch_op:
        if "active_project_id" not in pref_cols:
            batch_op.add_column(
                sa.Column("active_project_id", sa.String(length=96), nullable=True)
            )


def downgrade() -> None:
    with op.batch_alter_table("app_preferences") as batch_op:
        batch_op.drop_column("active_project_id")

    with op.batch_alter_table("projects") as batch_op:
        batch_op.drop_column("domain_template")
        batch_op.drop_column("description")
