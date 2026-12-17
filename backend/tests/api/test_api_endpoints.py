import uuid
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from app.api import deps
from app.api.deps import get_db
from app.ai.llm.base import LLMResponse
from app.domain.memory import Memory
from app.domain.user import User
from app.main import app


def _make_user() -> User:
    return User(
        id=uuid.uuid4(),
        email="student@example.com",
        hashed_password="hashed",
        full_name="Test Student",
        is_active=True,
        is_superuser=False,
        age=21,
        education_level="B.Tech",
        goal="AI Engineer",
        cgpa=8.5,
        study_hours_per_day=3.0,
        coding_hours_per_day=2.5,
        exercise_hours_per_day=0.5,
        sleep_hours=7.5,
        attendance_percent=90.0,
        certifications=2,
        projects_completed=4,
        leetcode_problems=120,
        github_commits_month=25,
        internships=1,
        income_monthly=15000.0,
        monthly_expense=8000.0,
        savings=50000.0,
        mood="Focused",
        onboarding_complete=True,
        profile_data={"fullName": "Test Student", "goal": ["AI Engineer"]},
    )


class _FakeResult:
    def __init__(self, items):
        self._items = items

    def scalars(self):
        return self

    def all(self):
        return list(self._items)

    def first(self):
        return self._items[0] if self._items else None

    @property
    def rowcount(self):
        return len(self._items)


@pytest.fixture
def client_with_user():
    user = _make_user()
    stored_memories = []

    async def fake_execute(stmt):
        text = str(stmt)
        if "DELETE" in text.upper():
            return _FakeResult([1])
        return _FakeResult(stored_memories)

    fake_db = AsyncMock()
    fake_db.execute = AsyncMock(side_effect=fake_execute)
    fake_db.add = MagicMock(side_effect=lambda obj: stored_memories.append(obj) if isinstance(obj, Memory) else None)
    fake_db.commit = AsyncMock()

    async def fake_refresh(obj):
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()
        if getattr(obj, "created_at", None) is None:
            obj.created_at = datetime.utcnow()

    fake_db.refresh = AsyncMock(side_effect=fake_refresh)

    app.dependency_overrides[deps.get_current_active_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: fake_db
    try:
        yield user, stored_memories
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_health_and_predictions_and_timeline(client_with_user):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        health = await client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "healthy"

        pred = await client.get("/api/v1/ai/predict/career")
        assert pred.status_code == 200
        body = pred.json()
        assert body["domain"] == "career"
        assert body["confidence_score"] is None
        assert isinstance(body["supported"], bool)
        assert isinstance(body["validation_metrics"], dict)

        invalid = await client.get("/api/v1/ai/predict/unknown")
        assert invalid.status_code == 400

        timeline = await client.post("/api/v1/ai/timeline/generate", json={})
        assert timeline.status_code == 200
        assert len(timeline.json()["timeline"]) >= 1

        scenario = await client.post(
            "/api/v1/ai/simulation/scenario",
            json={"what_if_query": "What if I study 2 extra hours daily?"},
        )
        assert scenario.status_code == 200
        assert scenario.json()["overall_confidence"] is None


@pytest.mark.asyncio
async def test_workspace_sync_and_ai_chat(client_with_user):
    transport = ASGITransport(app=app)
    fake_llm = MagicMock()
    fake_llm.generate_messages = AsyncMock(
        return_value=LLMResponse(
            content='{"flashcards": [{"question": "What is RAG?", "answer": "Retrieval-Augmented Generation."}]}',
            provider="openrouter",
            model_version="openai/gpt-4o-mini",
        )
    )

    with patch("app.api.v1.ai.LLMFactory.get_provider", return_value=fake_llm), patch(
        "app.api.v1.ai.rag_service.retrieve_context", new=AsyncMock(return_value=[])
    ), patch(
        "app.api.v1.ai.AIInteractionService.create_interaction", new=AsyncMock()
    ):
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            sync_resp = await client.put(
                "/api/v1/workspace/flashcard_sets",
                json={"items": [{"id": "set-1", "title": "ML Basics"}]},
            )
            assert sync_resp.status_code == 200
            assert sync_resp.json()["count"] == 1

            bad_col = await client.get("/api/v1/workspace/invalid_collection")
            assert bad_col.status_code == 400

            chat_resp = await client.post(
                "/api/v1/ai/chat",
                json={
                    "messages": [{"role": "user", "content": "Create 1 flashcard on RAG"}],
                    "json_mode": True,
                    "use_rag": True,
                    "feature": "flashcards",
                },
            )
            assert chat_resp.status_code == 200
            data = chat_resp.json()
            assert "flashcards" in data["content"]
            assert data["provider"] == "openrouter"
