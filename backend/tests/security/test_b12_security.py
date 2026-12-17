import pytest

from app.ai.memory.memory_manager import MultiTierMemoryManager


@pytest.mark.asyncio
async def test_memory_metadata_cannot_override_user_id():
    manager = MultiTierMemoryManager()

    user_b = "180e4e95-05c5-403e-9cd2-ebee7324fbce"
    user_a = "5e1cd67d-c837-4dd5-b8a9-9d6da64978da"

    await manager.add_episodic_memory(
        user_id=user_b,
        episode_text="B13 security isolation test",
        metadata={
            "user_id": user_a,
        },
    )

    results = await manager.search_memories(
        user_id=user_b,
        query="B13 security isolation test",
    )

    assert results
    assert results[0]["user_id"] == user_b
    assert results[0]["user_id"] != user_a


@pytest.mark.asyncio
async def test_users_have_isolated_memory_collections():
    manager = MultiTierMemoryManager()

    user_a = "user-a-b13"
    user_b = "user-b-b13"

    await manager.add_episodic_memory(
        user_id=user_a,
        episode_text="Private memory belonging to A",
    )

    await manager.add_episodic_memory(
        user_id=user_b,
        episode_text="Private memory belonging to B",
    )

    results_a = await manager.search_memories(
        user_id=user_a,
        query="Private memory",
    )

    results_b = await manager.search_memories(
        user_id=user_b,
        query="Private memory",
    )

    assert results_a
    assert results_b

    assert all(
        result["user_id"] == user_a
        for result in results_a
    )

    assert all(
        result["user_id"] == user_b
        for result in results_b
    )