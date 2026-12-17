import uuid

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import settings
from app.domain.user import User
from app.services.memory_service import MemoryService
from app.services.memory_chunk_service import MemoryChunkService
from app.services.ai_interaction_service import AIInteractionService
from app.services.evaluation_metric_service import EvaluationMetricService


@pytest.mark.asyncio
async def test_b04_crud_services():
    # Create a completely separate engine for this integration test.
    # NullPool prevents asyncpg connections from being reused between
    # pytest event loops on Windows.
    test_engine = create_async_engine(
        str(settings.SQLALCHEMY_DATABASE_URI),
        echo=False,
        future=True,
        poolclass=NullPool,
    )

    async with AsyncSession(
        bind=test_engine,
        expire_on_commit=False,
        autoflush=False,
        autocommit=False,
    ) as db:

        user = User(
            id=uuid.uuid4(),
            email=f"b04_test_{uuid.uuid4().hex[:8]}@example.com",
            hashed_password="test-password",
        )

        db.add(user)
        await db.commit()
        await db.refresh(user)

        try:
            # ---------------------------------------------------------
            # Memory CRUD
            # ---------------------------------------------------------
            memory = await MemoryService.create_memory(
                db=db,
                user_id=user.id,
                memory_type="test",
                content="B04 integration test memory",
                metadata={"test": True},
            )

            assert memory.id is not None

            fetched_memory = await MemoryService.get_memory(
                db,
                memory.id,
                user.id,
            )

            assert fetched_memory is not None
            assert fetched_memory.content == "B04 integration test memory"

            # ---------------------------------------------------------
            # MemoryChunk CRUD
            # ---------------------------------------------------------
            chunk = await MemoryChunkService.create_chunk(
                db=db,
                memory_id=memory.id,
                chunk_index=0,
                content="B04 test chunk",
            )

            assert chunk.id is not None

            chunks = await MemoryChunkService.list_chunks(
                db,
                memory.id,
            )

            assert len(chunks) == 1
            assert chunks[0].content == "B04 test chunk"

            # ---------------------------------------------------------
            # AI Interaction CRUD
            # ---------------------------------------------------------
            interaction = await AIInteractionService.create_interaction(
                db=db,
                user_id=user.id,
                query="B04 test query",
                response="B04 test response",
                provider="test",
                model="test-model",
            )

            assert interaction.id is not None

            fetched_interaction = (
                await AIInteractionService.get_interaction(
                    db,
                    interaction.id,
                    user.id,
                )
            )

            assert fetched_interaction is not None
            assert fetched_interaction.query == "B04 test query"

            # ---------------------------------------------------------
            # Evaluation Metric CRUD
            # ---------------------------------------------------------
            metric = await EvaluationMetricService.create_metric(
                db=db,
                user_id=user.id,
                metric_name="test_accuracy",
                metric_value=0.95,
                model_version="test-v1",
            )

            assert metric.id is not None

            fetched_metric = (
                await EvaluationMetricService.get_metric(
                    db,
                    metric.id,
                    user.id,
                )
            )

            assert fetched_metric is not None
            assert fetched_metric.metric_value == 0.95

            # ---------------------------------------------------------
            # Update checks
            # ---------------------------------------------------------
            updated_memory = await MemoryService.update_memory(
                db,
                memory.id,
                user.id,
                content="Updated B04 memory",
            )

            assert updated_memory is not None
            assert updated_memory.content == "Updated B04 memory"

            updated_interaction = (
                await AIInteractionService.update_interaction(
                    db,
                    interaction.id,
                    user.id,
                    response="Updated response",
                )
            )

            assert updated_interaction is not None
            assert updated_interaction.response == "Updated response"

            updated_metric = (
                await EvaluationMetricService.update_metric(
                    db,
                    metric.id,
                    metric_value=0.98,
                    user_id=user.id,
                )
            )

            assert updated_metric is not None
            assert updated_metric.metric_value == 0.98

            # ---------------------------------------------------------
            # Delete checks
            # ---------------------------------------------------------
            assert await MemoryChunkService.delete_chunk(
                db,
                chunk.id,
            )

            assert await AIInteractionService.delete_interaction(
                db,
                interaction.id,
                user.id,
            )

            assert await EvaluationMetricService.delete_metric(
                db,
                metric.id,
                user.id,
            )

            assert await MemoryService.delete_memory(
                db,
                memory.id,
                user.id,
            )

        finally:
            # Remove temporary user if it still exists.
            result = await db.execute(
                select(User).where(User.id == user.id)
            )

            existing_user = result.scalar_one_or_none()

            if existing_user is not None:
                await db.delete(existing_user)
                await db.commit()

    await test_engine.dispose()