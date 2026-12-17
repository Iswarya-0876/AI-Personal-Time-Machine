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
from app.services.memory_chunk_service import MemoryChunkService
from app.ai.vector_db.openrouter_embeddings import OpenRouterEmbeddingService


@pytest.mark.asyncio
async def test_b07_embeddings():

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
                email=f"b07_{uuid.uuid4().hex[:8]}@example.com",
                hashed_password="test",
                full_name="B07 Test User",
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
                content=(
                    "Artificial intelligence helps computers learn "
                    "patterns from data."
                ),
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
                chunk_size=1000,
                overlap=100,
            )

            assert chunks
            assert len(chunks) >= 1

            # ---------------------------------------------------------
            # Create real OpenRouter embedding service
            # ---------------------------------------------------------
            embedding_service = OpenRouterEmbeddingService()

            # ---------------------------------------------------------
            # Generate and store embeddings
            # ---------------------------------------------------------
            for chunk in chunks:

                vector = await embedding_service.embed_text(
                    chunk.content
                )

                # B07 requirement:
                # OpenRouter embedding must be 1536 dimensions.
                assert len(vector) == 1536

                updated_chunk = await MemoryChunkService.update_chunk(
                    db=db,
                    chunk_id=chunk.id,
                    embedding=vector,
                )

                assert updated_chunk is not None

            # ---------------------------------------------------------
            # Verify embeddings stored in PostgreSQL
            # ---------------------------------------------------------
            result = await db.execute(
                select(MemoryChunk)
                .where(MemoryChunk.memory_id == memory.id)
                .order_by(MemoryChunk.chunk_index)
            )

            stored_chunks = result.scalars().all()

            assert len(stored_chunks) == len(chunks)

            for chunk in stored_chunks:

                assert chunk.embedding is not None

                # PostgreSQL pgvector should contain
                # the complete 1536-dimensional vector.
                assert len(chunk.embedding) == 1536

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