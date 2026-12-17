from typing import Optional, List
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.memory_chunk import MemoryChunk


class MemoryChunkService:
    @staticmethod
    async def create_chunk(
        db: AsyncSession,
        memory_id: UUID,
        chunk_index: int,
        content: str,
        embedding: Optional[List[float]] = None,
    ) -> MemoryChunk:
        chunk = MemoryChunk(
            memory_id=memory_id,
            chunk_index=chunk_index,
            content=content,
            embedding=embedding,
        )

        db.add(chunk)
        await db.commit()
        await db.refresh(chunk)

        return chunk

    @staticmethod
    async def get_chunk(
        db: AsyncSession,
        chunk_id: UUID,
    ) -> Optional[MemoryChunk]:
        result = await db.execute(
            select(MemoryChunk).where(MemoryChunk.id == chunk_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_chunks(
        db: AsyncSession,
        memory_id: UUID,
    ) -> List[MemoryChunk]:
        result = await db.execute(
            select(MemoryChunk)
            .where(MemoryChunk.memory_id == memory_id)
            .order_by(MemoryChunk.chunk_index.asc())
        )
        return list(result.scalars().all())

    @staticmethod
    async def update_chunk(
        db: AsyncSession,
        chunk_id: UUID,
        content: Optional[str] = None,
        embedding: Optional[List[float]] = None,
    ) -> Optional[MemoryChunk]:
        chunk = await MemoryChunkService.get_chunk(db, chunk_id)

        if chunk is None:
            return None

        if content is not None:
            chunk.content = content

        if embedding is not None:
            chunk.embedding = embedding

        await db.commit()
        await db.refresh(chunk)

        return chunk

    @staticmethod
    async def delete_chunk(
        db: AsyncSession,
        chunk_id: UUID,
    ) -> bool:
        chunk = await MemoryChunkService.get_chunk(db, chunk_id)

        if chunk is None:
            return False

        await db.delete(chunk)
        await db.commit()

        return True
