from typing import Any, Dict, List
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.vector_db.openrouter_embeddings import (
    OpenRouterEmbeddingService,
)
from app.services.retrieval_service import RetrievalService


class RAGService:

    def __init__(self):
        self._embedding_service = None

    @property
    def embedding_service(self) -> OpenRouterEmbeddingService:
        if self._embedding_service is None:
            self._embedding_service = OpenRouterEmbeddingService()
        return self._embedding_service

    async def retrieve_context(
        self,
        db: AsyncSession,
        user_id: UUID,
        query: str,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        if not query or not query.strip():
            raise ValueError("Query cannot be empty")

        if top_k <= 0:
            raise ValueError("top_k must be greater than 0")

        query_vector = await self.embedding_service.embed_text(
            query.strip()
        )

        return await RetrievalService.search_similar_chunks(
            db=db,
            user_id=user_id,
            query_vector=query_vector,
            top_k=top_k,
        )

    @staticmethod
    def build_context(
        retrieved_chunks: List[Dict[str, Any]]
    ) -> str:
        if not retrieved_chunks:
            return "No relevant memories were found."

        context_parts = []

        for index, chunk in enumerate(
            retrieved_chunks, start=1
        ):
            context_parts.append(
                f"[Source {index}]\n"
                f"Source ID: {chunk.get('chunk_id', '')}\n"
                f"Memory ID: {chunk.get('memory_id', '')}\n"
                f"Chunk Index: {chunk.get('chunk_index', 0)}\n"
                f"Similarity: {float(chunk.get('similarity', 0.0)):.4f}\n"
                f"Content: {chunk.get('content', '')}"
            )

        return "\n\n".join(context_parts)

    @staticmethod
    def build_sources(
        retrieved_chunks: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        return [
            {
                "source_id": str(chunk["chunk_id"]),
                "memory_id": str(chunk["memory_id"]),
                "chunk_index": chunk["chunk_index"],
                "similarity": float(chunk["similarity"]),
                "content": chunk["content"],
            }
            for chunk in retrieved_chunks
        ]


rag_service = RAGService()