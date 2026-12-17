from typing import List

from openai import AsyncOpenAI

from app.ai.core.config import ai_settings
from app.ai.vector_db.base import BaseEmbeddingService


class OpenAIEmbeddingService(BaseEmbeddingService):
    def __init__(self):
        if not ai_settings.OPENAI_API_KEY or ai_settings.OPENAI_API_KEY == "sk-placeholder":
            raise ValueError(
                "OPENAI_API_KEY is not configured. "
                "Set AI_OPENAI_API_KEY in the environment."
            )

        self.client = AsyncOpenAI(
            api_key=ai_settings.OPENAI_API_KEY
        )
        self.model = ai_settings.EMBEDDING_MODEL

    async def embed_text(self, text: str) -> List[float]:
        if not text or not text.strip():
            raise ValueError("Text cannot be empty")

        response = await self.client.embeddings.create(
            model=self.model,
            input=text,
        )

        return response.data[0].embedding

    async def embed_batch(
        self,
        texts: List[str],
    ) -> List[List[float]]:
        if not texts:
            return []

        if any(not text or not text.strip() for text in texts):
            raise ValueError("Texts cannot contain empty values")

        response = await self.client.embeddings.create(
            model=self.model,
            input=texts,
        )

        return [item.embedding for item in response.data]
