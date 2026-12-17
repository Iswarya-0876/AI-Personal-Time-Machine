"""Add user profile features used by personalized analysis.

Revision ID: c14c728e90ab
Revises: ff4e480a820d
"""
from alembic import op
import sqlalchemy as sa

revision = "c14c728e90ab"
down_revision = "ff4e480a820d"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    for name in ("age", "certifications", "projects_completed", "leetcode_problems", "github_commits_month", "internships"):
        op.add_column("user", sa.Column(name, sa.Integer(), nullable=True))
    for name in ("cgpa", "study_hours_per_day", "coding_hours_per_day", "exercise_hours_per_day", "sleep_hours", "attendance_percent", "income_monthly", "monthly_expense", "savings"):
        op.add_column("user", sa.Column(name, sa.Float(), nullable=True))
    op.add_column("user", sa.Column("education_level", sa.String(), nullable=True))
    op.add_column("user", sa.Column("goal", sa.String(), nullable=True))
    op.add_column("user", sa.Column("mood", sa.String(), nullable=True))
    op.add_column("user", sa.Column("profile_data", sa.JSON(), nullable=True))
    op.add_column("user", sa.Column("onboarding_complete", sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade() -> None:
    op.drop_column("user", "onboarding_complete")
    op.drop_column("user", "profile_data")
    for name in ("mood", "goal", "education_level", "savings", "monthly_expense", "income_monthly", "attendance_percent", "sleep_hours", "exercise_hours_per_day", "coding_hours_per_day", "study_hours_per_day", "cgpa", "internships", "github_commits_month", "leetcode_problems", "projects_completed", "certifications", "age"):
        op.drop_column("user", name)
