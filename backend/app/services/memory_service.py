from typing import Optional, List
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.memory import Memory


class MemoryService:
    @staticmethod
    async def create_memory(
        db: AsyncSession,
        user_id: UUID,
        memory_type: str,
        content: str,
        metadata: Optional[dict] = None,
    ) -> Memory:
        memory = Memory(
            user_id=user_id,
            memory_type=memory_type,
            content=content,
            metadata_json=metadata,
        )

        db.add(memory)
        await db.commit()
        await db.refresh(memory)

        return memory

    @staticmethod
    async def get_memory(
        db: AsyncSession,
        memory_id: UUID,
        user_id: UUID,
    ) -> Optional[Memory]:
        result = await db.execute(
            select(Memory).where(
                Memory.id == memory_id,
                Memory.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_memories(
        db: AsyncSession,
        user_id: UUID,
        limit: int = 100,
    ) -> List[Memory]:
        result = await db.execute(
            select(Memory)
            .where(Memory.user_id == user_id)
            .order_by(Memory.created_at.desc())
            .limit(limit)
        )
        return list(result.scalars().all())

    @staticmethod
    async def update_memory(
        db: AsyncSession,
        memory_id: UUID,
        user_id: UUID,
        content: Optional[str] = None,
        memory_type: Optional[str] = None,
        metadata: Optional[dict] = None,
    ) -> Optional[Memory]:
        memory = await MemoryService.get_memory(db, memory_id, user_id)

        if memory is None:
            return None

        if content is not None:
            memory.content = content

        if memory_type is not None:
            memory.memory_type = memory_type

        if metadata is not None:
            memory.metadata_json = metadata

        await db.commit()
        await db.refresh(memory)

        return memory

    @staticmethod
    async def delete_memory(
        db: AsyncSession,
        memory_id: UUID,
        user_id: UUID,
    ) -> bool:
        memory = await MemoryService.get_memory(db, memory_id, user_id)

        if memory is None:
            return False

        await db.delete(memory)
        await db.commit()

        return True
