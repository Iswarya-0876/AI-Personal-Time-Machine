from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from app.api import deps
from app.domain.user import User
from app.ai.agents.coordinator import coordinator_agent
from app.ai.agents.base import AgentState
from app.ai.memory.memory_manager import memory_manager
from app.ai.simulation.timeline import timeline_engine, scenario_generator
from app.ai.simulation.predictors import domain_predictors
from app.ai.explainability.engine import xai_engine
from app.ai.evaluation.evaluator import ai_evaluator

router = APIRouter()

class TwinQueryRequest(BaseModel):
    query: str
    provider: Optional[str] = "openai"

class AddMemoryRequest(BaseModel):
    memory_text: str
    metadata: Optional[Dict[str, Any]] = None

class ScenarioRequest(BaseModel):
    what_if_query: str

@router.post("/twin/query")
async def query_digital_twin(
    request: TwinQueryRequest,
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Interact with the Personal Digital Twin via Multi-Agent Orchestration.
    """
    initial_state = AgentState(user_id=str(current_user.id), input_query=request.query)
    final_state = await coordinator_agent.process(initial_state)
    return {
        "user_id": str(current_user.id),
        "query": request.query,
        "response": final_state.final_response,
        "agent_outputs": final_state.agent_outputs
    }

@router.post("/memory/add")
async def add_memory(
    request: AddMemoryRequest,
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Ingest episodic or semantic memory into the Vector Store.
    """
    await memory_manager.add_episodic_memory(
        user_id=str(current_user.id),
        episode_text=request.memory_text,
        metadata=request.metadata
    )
    return {"status": "success", "message": "Memory ingested into Vector DB"}

@router.get("/memory/search")
async def search_memories(
    q: str = Query(..., description="Memory search query"),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Vector search user memories.
    """
    memories = await memory_manager.search_memories(str(current_user.id), q)
    return {"query": q, "results": memories}

@router.post("/timeline/generate")
async def generate_timeline(
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Generate the user's Future Timeline projections.
    """
    events = timeline_engine.generate_timeline(str(current_user.id), {})
    return {"user_id": str(current_user.id), "timeline": [e.model_dump() for e in events]}

@router.post("/simulation/scenario")
async def run_scenario_simulation(
    request: ScenarioRequest,
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Run a 'What If?' scenario simulation.
    """
    branch = scenario_generator.run_simulation(str(current_user.id), request.what_if_query)
    return branch.model_dump()

@router.get("/predict/{domain}")
async def get_domain_prediction(
    domain: str,
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Generate domain prediction with Explainable AI (XAI) and confidence scores.
    Domains: career, academic, health, finance, productivity, habit, goal
    """
    domain_key = domain.lower()
    user_data = {"user_id": str(current_user.id)}
    
    if domain_key == "career":
        pred = domain_predictors.predict_career(user_data)
    elif domain_key == "academic":
        pred = domain_predictors.predict_academic(user_data)
    elif domain_key == "health":
        pred = domain_predictors.predict_health(user_data)
    elif domain_key == "finance":
        pred = domain_predictors.predict_finance(user_data)
    elif domain_key == "productivity":
        pred = domain_predictors.predict_productivity(user_data)
    elif domain_key == "habit":
        pred = domain_predictors.predict_habit(user_data)
    elif domain_key == "goal":
        pred = domain_predictors.predict_goal(user_data)
    else:
        raise HTTPException(status_code=400, detail="Invalid domain. Choose from: career, academic, health, finance, productivity, habit, goal")

    xai_response = xai_engine.explain_prediction(pred)
    return xai_response.model_dump()

@router.get("/evaluation/metrics")
async def get_evaluation_metrics(
    current_user: User = Depends(deps.get_current_active_superuser)
) -> Any:
    """
    Retrieve AI evaluation metrics summary (Superuser only).
    """
    return ai_evaluator.get_evaluation_summary()
