"""Add user profile_data JSON and onboarding_complete flag.

Revision ID: d2a1b3c4e5f6
Revises: c14c728e90ab
"""
from alembic import op
import sqlalchemy as sa

revision = "d2a1b3c4e5f6"
down_revision = "c14c728e90ab"
branch_labels = None
depends_on = None


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    existing_columns = {col["name"] for col in inspector.get_columns("user")}
    if "profile_data" not in existing_columns:
        op.add_column("user", sa.Column("profile_data", sa.JSON(), nullable=True))
    if "onboarding_complete" not in existing_columns:
        op.add_column(
            "user",
            sa.Column(
                "onboarding_complete",
                sa.Boolean(),
                nullable=False,
                server_default=sa.false(),
            ),
        )


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    existing_columns = {col["name"] for col in inspector.get_columns("user")}
    if "onboarding_complete" in existing_columns:
        op.drop_column("user", "onboarding_complete")
    if "profile_data" in existing_columns:
        op.drop_column("user", "profile_data")
