from typing import List, Optional

from pydantic import AliasChoices, AnyHttpUrl, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Application
    PROJECT_NAME: str = "AI Personal Time Machine"
    API_V1_STR: str = "/api/v1"

    # CORS
    BACKEND_CORS_ORIGINS: List[AnyHttpUrl] = []

    # AI Provider
    DEFAULT_LLM_PROVIDER: str = "openrouter"

    # OpenRouter
    AI_OPENROUTER_API_KEY: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("AI_OPENROUTER_API_KEY", "OPENROUTER_API_KEY"),
    )
    OPENROUTER_API_KEY: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("AI_OPENROUTER_API_KEY", "OPENROUTER_API_KEY"),
    )
    OPENROUTER_MODEL: str = "openai/gpt-4o-mini"
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"

    # General AI
    AI_PROVIDER: str = "openrouter"
    AI_MODEL: str = "openai/gpt-4o-mini"

    # Embeddings
    EMBEDDING_MODEL: str = "openai/text-embedding-3-small"
    EMBEDDING_DIMENSION: int = 1536

    # Compatibility names
    AI_EMBEDDING_MODEL: str = "openai/text-embedding-3-small"
    AI_EMBEDDING_DIMENSION: int = 1536

    # Anthropic
    AI_ANTHROPIC_API_KEY: Optional[str] = None
    AI_ANTHROPIC_MODEL: str = "claude-3-5-sonnet-latest"

    # Security
    SECRET_KEY: str = "supersecretkey-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


ai_settings = Settings(_env_file=(".env", "../.env"))
