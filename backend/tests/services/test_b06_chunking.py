import uuid

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import settings
from app.domain.user import User
from app.domain.memory import Memory
from app.domain.memory_chunk import MemoryChunk
from app.services.memory_chunking_service import MemoryChunkingService


@pytest.mark.asyncio
async def test_b06_chunking():

    test_engine = create_async_engine(
        str(settings.SQLALCHEMY_DATABASE_URI),
        echo=False,
        future=True,
        poolclass=NullPool,
    )

    user = None

    try:
        async with AsyncSession(
            bind=test_engine,
            expire_on_commit=False,
            autoflush=False,
            autocommit=False,
        ) as db:

            # ---------------------------------------------------------
            # Create test user
            # ---------------------------------------------------------
            user = User(
                id=uuid.uuid4(),
                email=f"b06_{uuid.uuid4().hex[:8]}@example.com",
                hashed_password="test",
                full_name="B06 Test User",
            )

            db.add(user)
            await db.commit()
            await db.refresh(user)

            # ---------------------------------------------------------
            # Create test memory
            # ---------------------------------------------------------
            memory = Memory(
                user_id=user.id,
                memory_type="text",
                content="ABCDEFGHIJKLMNOPQRSTUVWXYZ" * 10,
            )

            db.add(memory)
            await db.commit()
            await db.refresh(memory)

            # ---------------------------------------------------------
            # Chunk memory
            # ---------------------------------------------------------
            chunks = await MemoryChunkingService.chunk_memory(
                db=db,
                memory_id=memory.id,
                content=memory.content,
                chunk_size=50,
                overlap=10,
            )

            # ---------------------------------------------------------
            # Verify chunks in database
            # ---------------------------------------------------------
            result = await db.execute(
                select(MemoryChunk)
                .where(MemoryChunk.memory_id == memory.id)
                .order_by(MemoryChunk.chunk_index)
            )

            stored_chunks = result.scalars().all()

            # Number of returned chunks must match DB chunks
            assert len(chunks) == len(stored_chunks)

            # Content should have produced multiple chunks
            assert len(chunks) > 1

            # Chunk indexes and ownership must be correct
            for index, chunk in enumerate(stored_chunks):
                assert chunk.chunk_index == index
                assert chunk.memory_id == memory.id
                assert chunk.content

    finally:
        # -------------------------------------------------------------
        # Cleanup
        # -------------------------------------------------------------
        if user is not None:
            async with AsyncSession(
                bind=test_engine,
                expire_on_commit=False,
                autoflush=False,
                autocommit=False,
            ) as db:

                result = await db.execute(
                    select(Memory).where(
                        Memory.user_id == user.id
                    )
                )

                memories = result.scalars().all()

                for memory in memories:
                    await db.delete(memory)

                existing_user = await db.get(
                    User,
                    user.id,
                )

                if existing_user is not None:
                    await db.delete(existing_user)

                await db.commit()

        await test_engine.dispose()