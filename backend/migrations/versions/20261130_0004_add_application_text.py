"""Add nullable application_text column to complaints

Revision ID: 20261130_0004
Revises: 20261130_0003
Create Date: 2026-11-30 19:10:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261130_0004"
down_revision: Union[str, None] = "20261130_0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_cols = {col["name"] for col in inspector.get_columns("complaints")}
    if "application_text" not in existing_cols:
        op.add_column(
            "complaints",
            sa.Column("application_text", sa.Text(), nullable=True),
        )


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_cols = {col["name"] for col in inspector.get_columns("complaints")}
    if "application_text" in existing_cols:
        op.drop_column("complaints", "application_text")
