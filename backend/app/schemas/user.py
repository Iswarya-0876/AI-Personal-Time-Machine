from typing import Any, Dict, Optional
from pydantic import BaseModel, EmailStr, ConfigDict, Field
import uuid
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    is_active: Optional[bool] = True
    is_superuser: bool = False
    full_name: Optional[str] = None

class ProfileFields(BaseModel):
    age: Optional[int] = Field(default=None, ge=13, le=120)
    education_level: Optional[str] = Field(default=None, max_length=40)
    goal: Optional[str] = Field(default=None, max_length=300)
    cgpa: Optional[float] = Field(default=None, ge=0, le=10)
    study_hours_per_day: Optional[float] = Field(default=None, ge=0, le=24)
    coding_hours_per_day: Optional[float] = Field(default=None, ge=0, le=24)
    exercise_hours_per_day: Optional[float] = Field(default=None, ge=0, le=24)
    sleep_hours: Optional[float] = Field(default=None, ge=0, le=24)
    attendance_percent: Optional[float] = Field(default=None, ge=0, le=100)
    certifications: Optional[int] = Field(default=None, ge=0)
    projects_completed: Optional[int] = Field(default=None, ge=0)
    leetcode_problems: Optional[int] = Field(default=None, ge=0)
    github_commits_month: Optional[int] = Field(default=None, ge=0)
    internships: Optional[int] = Field(default=None, ge=0)
    income_monthly: Optional[float] = Field(default=None, ge=0)
    monthly_expense: Optional[float] = Field(default=None, ge=0)
    savings: Optional[float] = Field(default=None, ge=0)
    mood: Optional[str] = Field(default=None, max_length=40)
    profile_data: Optional[Dict[str, Any]] = None
    onboarding_complete: Optional[bool] = None

class UserCreate(ProfileFields):
    email: EmailStr
    full_name: Optional[str] = None
    password: str = Field(min_length=10, max_length=128)

class UserUpdate(ProfileFields):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    password: Optional[str] = Field(default=None, min_length=10, max_length=128)

class UserInDBBase(ProfileFields):
    email: EmailStr
    is_active: bool
    is_superuser: bool
    full_name: Optional[str] = None
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class UserResponse(UserInDBBase):
    pass
