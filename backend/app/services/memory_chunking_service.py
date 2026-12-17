from typing import List
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.vector_db.openrouter_embeddings import OpenRouterEmbeddingService
from app.services.chunking_service import ChunkingService
from app.services.memory_chunk_service import MemoryChunkService


class MemoryChunkingService:

    @staticmethod
    async def chunk_memory(
        db: AsyncSession,
        memory_id: UUID,
        content: str,
        chunk_size: int = 1000,
        overlap: int = 200,
    ):
        chunks = ChunkingService.chunk_text(
            text=content,
            chunk_size=chunk_size,
            overlap=overlap,
        )

        if not chunks:
            return []

        embedding_service = OpenRouterEmbeddingService()

        embeddings = await embedding_service.embed_batch(chunks)

        if len(chunks) != len(embeddings):
            raise ValueError(
                "Embedding count does not match chunk count"
            )

        created_chunks = []

        for index, (chunk, embedding) in enumerate(
            zip(chunks, embeddings)
        ):
            memory_chunk = await MemoryChunkService.create_chunk(
                db=db,
                memory_id=memory_id,
                chunk_index=index,
                content=chunk,
                embedding=embedding,
            )

            created_chunks.append(memory_chunk)

        return created_chunks