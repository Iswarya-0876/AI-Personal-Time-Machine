from pydantic_settings import BaseSettings

class AISettings(BaseSettings):
    DEFAULT_LLM_PROVIDER: str = "openai"  # openai | gemini | ollama
    OPENAI_API_KEY: str = "sk-placeholder"
    OPENAI_MODEL: str = "gpt-4o"
    GEMINI_API_KEY: str = "gemini-placeholder"
    GEMINI_MODEL: str = "gemini-1.5-pro"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3"
    EMBEDDING_MODEL: str = "text-embedding-3-small"
    VECTOR_DB_TYPE: str = "pgvector"  # pgvector | redis | qdrant
    
    class Config:
        env_prefix = "AI_"

ai_settings = AISettings()
