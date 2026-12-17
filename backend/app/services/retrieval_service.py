from typing import List, Dict, Any
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.memory import Memory
from app.domain.memory_chunk import MemoryChunk


class RetrievalService:

    @staticmethod
    async def search_similar_chunks(
        db: AsyncSession,
        user_id: UUID,
        query_vector: List[float],
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:

        if not query_vector:
            raise ValueError("query_vector cannot be empty")

        if top_k <= 0:
            raise ValueError("top_k must be greater than 0")

        if len(query_vector) != 1536:
            raise ValueError(
                "query_vector must contain exactly 1536 dimensions"
            )

        distance = MemoryChunk.embedding.cosine_distance(
            query_vector
        )

        result = await db.execute(
            select(
                MemoryChunk,
                distance.label("distance"),
            )
            .join(
                Memory,
                Memory.id == MemoryChunk.memory_id,
            )
            .where(
                Memory.user_id == user_id,
                MemoryChunk.embedding.is_not(None),
            )
            .order_by(distance)
            .limit(top_k)
        )

        rows = result.all()

        return [
            {
                "chunk_id": str(chunk.id),
                "memory_id": str(chunk.memory_id),
                "chunk_index": chunk.chunk_index,
                "content": chunk.content,
                "similarity": max(
                    0.0,
                    1.0 - float(distance_value),
                ),
            }
            for chunk, distance_value in rows
        ]