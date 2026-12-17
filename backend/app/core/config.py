from typing import Any, List, Optional

from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Application
    PROJECT_NAME: str = "AI Personal Time Machine"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = False
    BACKEND_CORS_ORIGINS: List[str] = Field(default_factory=list)
    CORS_ORIGIN_REGEX: Optional[str] = r"https://.*\.vercel\.app"

    # Database
    SQLALCHEMY_DATABASE_URI: str = Field(
        default="postgresql+asyncpg://ai_user:ai_password@localhost:5432/ai_time_machine",
        validation_alias=AliasChoices("SQLALCHEMY_DATABASE_URI", "DATABASE_URL"),
    )

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Any) -> List[str]:
        if isinstance(v, str):
            raw = v.strip()
            if not raw:
                return []
            if raw.startswith("["):
                import json
                return [str(item).strip() for item in json.loads(raw) if str(item).strip()]
            return [item.strip() for item in raw.split(",") if item.strip()]
        if isinstance(v, list):
            return [str(item).strip() for item in v if str(item).strip()]
        return []

    @field_validator("SQLALCHEMY_DATABASE_URI", mode="before")
    @classmethod
    def normalize_async_database_uri(cls, v: Any) -> str:
        uri = str(v).strip()
        if uri.startswith("postgres://"):
            return "postgresql+asyncpg://" + uri[len("postgres://"):]
        if uri.startswith("postgresql://"):
            return "postgresql+asyncpg://" + uri[len("postgresql://"):]
        return uri

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT Security
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    FRONTEND_ORIGIN: str = "http://localhost:3000"

    # AI
    DEFAULT_LLM_PROVIDER: str = "openrouter"

    OPENAI_API_KEY: str | None = None

    OPENROUTER_API_KEY: str | None = Field(
        default=None,
        validation_alias=AliasChoices("AI_OPENROUTER_API_KEY", "OPENROUTER_API_KEY"),
    )
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    OPENROUTER_MODEL: str = "openai/gpt-4o-mini"

    # Embeddings
    EMBEDDING_MODEL: str = "openai/text-embedding-3-small"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings(_env_file=(".env", "../.env"))
