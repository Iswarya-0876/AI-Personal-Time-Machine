import asyncio
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import SessionLocal
from app.ai.vector_db.openrouter_embeddings import OpenRouterEmbeddingService
from app.services.retrieval_service import RetrievalService


USER_ID = UUID("5e1cd67d-c837-4dd5-b8a9-9d6da64978da")


async def main():
    async with SessionLocal() as db:
        embedding_service = OpenRouterEmbeddingService()

        query = "machine learning project using Python"

        query_vector = await embedding_service.embed_text(query)

        print("QUERY VECTOR DIMENSION:", len(query_vector))

        results = await RetrievalService.search_similar_chunks(
            db=db,
            user_id=USER_ID,
            query_vector=query_vector,
            top_k=5,
        )

        print("\nRETRIEVAL RESULTS:")

        if not results:
            print("NO RESULTS FOUND")
            return

        for result in results:
            print(
                f"similarity={result['similarity']:.4f} | "
                f"content={result['content']}"
            )


if __name__ == "__main__":
    asyncio.run(main())