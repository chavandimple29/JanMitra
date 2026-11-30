"""Add is_demo flag to complaints for safe Hackathon Demo Mode

Revision ID: 20261130_0003
Revises: 20261129_0002
Create Date: 2026-11-30 17:25:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261130_0003"
down_revision: Union[str, None] = "20261129_0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_cols = {col["name"] for col in inspector.get_columns("complaints")}
    if "is_demo" not in existing_cols:
        op.add_column(
            "complaints",
            sa.Column(
                "is_demo",
                sa.Boolean(),
                nullable=False,
                server_default=sa.text("false"),
            ),
        )


def downgrade() -> None:
    op.drop_column("complaints", "is_demo")
