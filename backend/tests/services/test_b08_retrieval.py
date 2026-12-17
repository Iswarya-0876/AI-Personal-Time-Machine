import uuid

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import settings
from app.domain.user import User
from app.domain.memory import Memory
from app.services.memory_chunking_service import MemoryChunkingService
from app.services.memory_chunk_service import MemoryChunkService
from app.services.retrieval_service import RetrievalService
from app.ai.vector_db.openrouter_embeddings import OpenRouterEmbeddingService


@pytest.mark.asyncio
async def test_b08_pgvector_retrieval():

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
                email=f"b08_{uuid.uuid4().hex[:8]}@example.com",
                hashed_password="test",
                full_name="B08 Retrieval Test User",
            )

            db.add(user)
            await db.commit()
            await db.refresh(user)

            # ---------------------------------------------------------
            # Create two memories
            # ---------------------------------------------------------
            memory1 = Memory(
                user_id=user.id,
                memory_type="text",
                content=(
                    "Machine learning allows computers to learn "
                    "patterns from data and make predictions."
                ),
            )

            memory2 = Memory(
                user_id=user.id,
                memory_type="text",
                content=(
                    "The Taj Mahal is a famous historical monument "
                    "located in Agra, India."
                ),
            )

            db.add_all([memory1, memory2])
            await db.commit()

            await db.refresh(memory1)
            await db.refresh(memory2)

            # ---------------------------------------------------------
            # Chunk both memories
            # ---------------------------------------------------------
            chunks1 = await MemoryChunkingService.chunk_memory(
                db=db,
                memory_id=memory1.id,
                content=memory1.content,
                chunk_size=1000,
                overlap=100,
            )

            chunks2 = await MemoryChunkingService.chunk_memory(
                db=db,
                memory_id=memory2.id,
                content=memory2.content,
                chunk_size=1000,
                overlap=100,
            )

            assert chunks1
            assert chunks2

            # ---------------------------------------------------------
            # Generate real OpenRouter embeddings
            # ---------------------------------------------------------
            embedding_service = OpenRouterEmbeddingService()

            for chunk in chunks1 + chunks2:

                vector = await embedding_service.embed_text(
                    chunk.content
                )

                # Embedding dimension required by pgvector schema.
                assert len(vector) == 1536

                updated_chunk = await MemoryChunkService.update_chunk(
                    db=db,
                    chunk_id=chunk.id,
                    embedding=vector,
                )

                assert updated_chunk is not None

            # ---------------------------------------------------------
            # Create query embedding
            # ---------------------------------------------------------
            query = "How do computers learn patterns from data?"

            query_vector = await embedding_service.embed_text(query)

            assert len(query_vector) == 1536

            # ---------------------------------------------------------
            # Perform pgvector similarity search
            # ---------------------------------------------------------
            results = await RetrievalService.search_similar_chunks(
                db=db,
                user_id=user.id,
                query_vector=query_vector,
                top_k=2,
            )

            # At least one relevant result must be returned.
            assert results

            # ---------------------------------------------------------
            # Verify ML memory is retrieved
            # ---------------------------------------------------------
            assert any(
                "machine learning" in result["content"].lower()
                for result in results
            )

            # ---------------------------------------------------------
            # Verify returned results belong to this user's memories
            # ---------------------------------------------------------
            allowed_memory_ids = {
                str(memory1.id),
                str(memory2.id),
            }

            assert all(
                result["memory_id"] in allowed_memory_ids
                for result in results
            )

            # ---------------------------------------------------------
            # Verify similarity scores are present
            # ---------------------------------------------------------
            assert all(
                "similarity" in result
                for result in results
            )

            # Similarity should be a numeric value.
            assert all(
                isinstance(result["similarity"], (int, float))
                for result in results
            )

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