from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Table, Float, Integer, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid
from datetime import datetime

from app.db.base_class import Base
from app.domain.role import Role
from app.domain.audit_log import AuditLog


# Association table for User-Role Many-to-Many
user_role = Table(
    "userrole",
    Base.metadata,
    Column(
        "user_id",
        UUID(as_uuid=True),
        ForeignKey("user.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "role_id",
        UUID(as_uuid=True),
        ForeignKey("role.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)


class User(Base):
    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    email = Column(
        String,
        unique=True,
        index=True,
        nullable=False,
    )

    hashed_password = Column(
        String,
        nullable=False,
    )

    full_name = Column(
        String,
        index=True,
    )

    is_active = Column(
        Boolean,
        default=True,
    )

    is_superuser = Column(
        Boolean,
        default=False,
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
    )

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    age = Column(Integer, nullable=True)
    education_level = Column(String, nullable=True)
    goal = Column(String, nullable=True)
    cgpa = Column(Float, nullable=True)
    study_hours_per_day = Column(Float, nullable=True)
    coding_hours_per_day = Column(Float, nullable=True)
    exercise_hours_per_day = Column(Float, nullable=True)
    sleep_hours = Column(Float, nullable=True)
    attendance_percent = Column(Float, nullable=True)
    certifications = Column(Integer, nullable=True)
    projects_completed = Column(Integer, nullable=True)
    leetcode_problems = Column(Integer, nullable=True)
    github_commits_month = Column(Integer, nullable=True)
    internships = Column(Integer, nullable=True)
    income_monthly = Column(Float, nullable=True)
    monthly_expense = Column(Float, nullable=True)
    savings = Column(Float, nullable=True)
    mood = Column(String, nullable=True)
    profile_data = Column(JSON, nullable=True)
    onboarding_complete = Column(Boolean, default=False, nullable=False, server_default="false")

    roles = relationship(
        "Role",
        secondary=user_role,
        back_populates="users",
    )

    audit_logs = relationship(
        "AuditLog",
        back_populates="user",
        cascade="all, delete-orphan",
    )
