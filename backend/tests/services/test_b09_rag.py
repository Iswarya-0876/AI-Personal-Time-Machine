import asyncio
from uuid import uuid4

from app.db.session import SessionLocal
from app.domain.user import User
from app.domain.memory import Memory
from app.services.memory_chunking_service import MemoryChunkingService
from app.services.memory_chunk_service import MemoryChunkService
from app.services.rag_service import RAGService
from app.ai.vector_db.openrouter_embeddings import OpenRouterEmbeddingService


async def main():

    async with SessionLocal() as db:

        # Create test user
        user = User(
            id=uuid4(),
            email=f"b09_{uuid4().hex[:8]}@example.com",
            hashed_password="test",
            full_name="B09 RAG Test User",
        )

        db.add(user)
        await db.commit()
        await db.refresh(user)

        # Create relevant memory
        relevant_memory = Memory(
            user_id=user.id,
            memory_type="text",
            content=(
                "I completed a machine learning project using "
                "Python, scikit-learn and pandas."
            ),
        )

        # Create unrelated memory
        irrelevant_memory = Memory(
            user_id=user.id,
            memory_type="text",
            content=(
                "I visited the Taj Mahal during my vacation "
                "in Agra."
            ),
        )

        db.add_all([
            relevant_memory,
            irrelevant_memory,
        ])

        await db.commit()

        await db.refresh(relevant_memory)
        await db.refresh(irrelevant_memory)

        # Chunk relevant memory
        relevant_chunks = await MemoryChunkingService.chunk_memory(
            db=db,
            memory_id=relevant_memory.id,
            content=relevant_memory.content,
            chunk_size=1000,
            overlap=100,
        )

        # Chunk unrelated memory
        irrelevant_chunks = await MemoryChunkingService.chunk_memory(
            db=db,
            memory_id=irrelevant_memory.id,
            content=irrelevant_memory.content,
            chunk_size=1000,
            overlap=100,
        )

        print(
            "RELEVANT CHUNKS:",
            len(relevant_chunks),
        )

        print(
            "IRRELEVANT CHUNKS:",
            len(irrelevant_chunks),
        )

        # Create embedding service
        embedding_service = OpenRouterEmbeddingService()

        # Generate embeddings for all chunks
        for chunk in relevant_chunks + irrelevant_chunks:

            vector = await embedding_service.embed_text(
                chunk.content
            )

            print(
                f"CHUNK {chunk.chunk_index} "
                f"VECTOR DIMENSION:",
                len(vector),
            )

            assert len(vector) == 1536

            await MemoryChunkService.update_chunk(
                db=db,
                chunk_id=chunk.id,
                embedding=vector,
            )

        # RAG query
        query = (
            "What machine learning projects have I completed?"
        )

        rag = RAGService()

        # Retrieve relevant memories
        retrieved = await rag.retrieve_context(
            db=db,
            user_id=user.id,
            query=query,
            top_k=2,
        )

        print("\nRETRIEVED MEMORIES:")

        for item in retrieved:
            print(
                f"similarity={item['similarity']:.4f} | "
                f"content={item['content']}"
            )

        # At least one result must exist
        assert retrieved

        # Relevant memory must be retrieved
        assert any(
            "machine learning"
            in item["content"].lower()
            for item in retrieved
        )

        # All results must belong to this user
        expected_memory_ids = {
            str(relevant_memory.id),
            str(irrelevant_memory.id),
        }

        assert all(
            item["memory_id"] in expected_memory_ids
            for item in retrieved
        )

        # Build context for the LLM
        context = rag.build_context(retrieved)

        print("\nRAG CONTEXT:")
        print(context)

        # Case-insensitive assertion
        assert "machine learning" in context.lower()

        # Context must contain retrieved content
        assert (
            relevant_memory.content
            in context
        )

        print("\nB09 RAG RETRIEVAL TEST PASSED")

        # Cleanup
        await db.delete(relevant_memory)
        await db.delete(irrelevant_memory)
        await db.delete(user)
        await db.commit()


if __name__ == "__main__":
    asyncio.run(main())