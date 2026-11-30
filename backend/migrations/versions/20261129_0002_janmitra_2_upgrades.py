"""JanMitra 2.0 schema upgrades: priority score/reason, department, 6-stage status

Revision ID: 20261129_0002
Revises: 20261128_0001
Create Date: 2026-11-29
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261129_0002"
down_revision: Union[str, None] = "20261128_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "complaints",
        sa.Column("priority_score", sa.Integer(), nullable=False, server_default="50"),
    )
    op.add_column("complaints", sa.Column("priority_reason", sa.Text(), nullable=True))
    op.add_column(
        "complaints",
        sa.Column("assigned_department", sa.String(length=100), nullable=True),
    )
    op.alter_column("complaints", "status", type_=sa.String(length=32))
    op.alter_column("complaint_status_history", "old_status", type_=sa.String(length=32))
    op.alter_column("complaint_status_history", "new_status", type_=sa.String(length=32))


def downgrade() -> None:
    op.drop_column("complaints", "assigned_department")
    op.drop_column("complaints", "priority_reason")
    op.drop_column("complaints", "priority_score")
