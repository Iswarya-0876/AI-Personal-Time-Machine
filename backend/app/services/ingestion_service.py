from typing import Any, Dict, Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.services.memory_service import MemoryService
from app.services.memory_chunking_service import MemoryChunkingService


class IngestionService:

    @staticmethod
    async def ingest_text(
        db: AsyncSession,
        user_id: UUID,
        content: str,
        memory_type: str = "text",
        metadata: Optional[Dict[str, Any]] = None,
    ):
        content = content.strip()

        if not content:
            raise ValueError("Content cannot be empty")

        memory = await MemoryService.create_memory(
            db=db,
            user_id=user_id,
            memory_type=memory_type,
            content=content,
            metadata=metadata,
        )

        try:
            chunks = await MemoryChunkingService.chunk_memory(
                db=db,
                memory_id=memory.id,
                content=content,
            )
        except Exception:
            await MemoryService.delete_memory(
                db=db,
                memory_id=memory.id,
                user_id=user_id,
            )
            raise

        return memory, chunks