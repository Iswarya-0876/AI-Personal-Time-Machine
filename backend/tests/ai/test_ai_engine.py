import pytest

from app.ai.llm.providers import LLMFactory
from app.ai.memory.memory_manager import MultiTierMemoryManager
from app.ai.agents.coordinator import CoordinatorAgent
from app.ai.agents.base import AgentState
from app.ai.simulation.predictors import DomainPredictorEngine
from app.ai.explainability.engine import ExplainableAIEngine


@pytest.mark.asyncio
async def test_llm_factory():
    provider = LLMFactory.get_provider("openai")

    assert provider is not None
    assert provider.model_name == "openai/gpt-4o-mini"

    res = await provider.generate("Test prompt")

    assert res.provider == "openai"
    assert res.model_version == "openai/gpt-4o-mini"
    assert res.content
    assert isinstance(res.content, str)


@pytest.mark.asyncio
async def test_memory_manager():
    mem = MultiTierMemoryManager()

    await mem.add_episodic_memory(
        "user123",
        "User became Senior Architect in 2026.",
    )

    results = await mem.search_memories(
        "user123",
        "Architect",
    )

    assert len(results) > 0
    assert "Senior Architect" in results[0]["text"]


@pytest.mark.asyncio
async def test_multi_agent_coordinator():
    agent = CoordinatorAgent()

    state = AgentState(
        user_id="user123",
        input_query="What is my career and health outlook?",
    )

    res = await agent.process(state)

    assert res.final_response is not None
    assert "career_agent" in res.agent_outputs
    assert "health_agent" in res.agent_outputs


def test_xai_and_predictors():
    predictor = DomainPredictorEngine()
    xai = ExplainableAIEngine()

    pred = predictor.predict_career({})

    assert pred.confidence_score is None
    assert pred.supported is False

    explanation = xai.explain_prediction(pred)

    assert explanation.confidence_score is None
    assert explanation.supported is False
    assert len(explanation.reasoning_trace) > 0