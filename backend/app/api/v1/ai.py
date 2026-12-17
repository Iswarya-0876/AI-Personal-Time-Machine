import time
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import deps
from app.api.deps import get_db
from app.domain.user import User

from app.ai.agents.base import AgentState
from app.ai.agents.coordinator import coordinator_agent
from app.ai.llm.providers import LLMFactory
from app.ai.memory.memory_manager import memory_manager
from app.ai.simulation.timeline import (
    timeline_engine,
    scenario_generator,
)
from app.ai.simulation.predictors import domain_predictors
from app.ai.explainability.engine import xai_engine
from app.ai.evaluation.evaluator import ai_evaluator

from app.services.ai_interaction_service import AIInteractionService
from app.services.memory_chunking_service import MemoryChunkingService
from app.services.rag_service import rag_service
from app.domain.memory import Memory
from sqlalchemy import select, delete
from uuid import UUID


router = APIRouter()


def _profile_features(user: User) -> Dict[str, Any]:
    fields = [
        "age", "education_level", "goal", "cgpa", "study_hours_per_day",
        "coding_hours_per_day", "exercise_hours_per_day", "sleep_hours",
        "attendance_percent", "certifications", "projects_completed",
        "leetcode_problems", "github_commits_month", "internships",
        "income_monthly", "monthly_expense", "savings", "mood",
    ]
    return {name: getattr(user, name, None) for name in fields}


# ============================================================
# REQUEST MODELS
# ============================================================

class TwinQueryRequest(BaseModel):
    query: str = Field(
        ...,
        min_length=1,
        max_length=5000,
    )

    provider: Optional[str] = "openrouter"


class AddMemoryRequest(BaseModel):
    memory_text: str = Field(
        ...,
        min_length=1,
        max_length=20000,
    )

    metadata: Optional[Dict[str, Any]] = None


class ScenarioRequest(BaseModel):
    what_if_query: str = Field(
        ...,
        min_length=1,
        max_length=5000,
    )


class MemoryCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)
    memory_type: str = Field(default="note", min_length=1, max_length=50)


class MemoryUpdateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)


class AIChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str = Field(..., min_length=1, max_length=50000)


class AIChatRequest(BaseModel):
    messages: List[AIChatMessage] = Field(..., min_length=1, max_length=40)
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)
    json_mode: bool = False
    use_rag: bool = False
    feature: Optional[str] = Field(default=None, max_length=64)
    provider: Optional[str] = "openrouter"


@router.post("/chat")
async def ai_chat_completion(
    request: AIChatRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    Unified authenticated LLM chat/generation endpoint for all AI workspace features.
    Uses the backend OpenRouter LLM provider and optionally enriches context via RAG.
    """
    messages: List[Dict[str, str]] = [
        {"role": item.role, "content": item.content} for item in request.messages
    ]

    last_user_message = next(
        (m["content"] for m in reversed(messages) if m["role"] == "user"),
        "",
    )

    sources: List[Dict[str, Any]] = []
    if request.use_rag and last_user_message.strip():
        try:
            retrieved = await rag_service.retrieve_context(
                db=db,
                user_id=current_user.id,
                query=last_user_message,
                top_k=4,
            )
            if retrieved:
                sources = rag_service.build_sources(retrieved)
                rag_block = rag_service.build_context(retrieved)
                rag_system = (
                    "Relevant personal memories & ingested documents for this user "
                    "(use only when relevant to the question):\n"
                    f"{rag_block}"
                )
                if messages and messages[0]["role"] == "system":
                    messages[0] = {
                        "role": "system",
                        "content": f"{messages[0]['content']}\n\n{rag_system}",
                    }
                else:
                    messages.insert(0, {"role": "system", "content": rag_system})
        except Exception:
            # Gracefully proceed without RAG if embeddings/chunks are unavailable
            sources = []

    try:
        llm = LLMFactory.get_provider(request.provider)
        llm_response = await llm.generate_messages(
            messages=messages,
            temperature=request.temperature,
            json_mode=request.json_mode,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"AI generation failed: {str(exc)}",
        )

    try:
        await AIInteractionService.create_interaction(
            db=db,
            user_id=current_user.id,
            query=last_user_message[:2000] if last_user_message else "[system prompt]",
            response=llm_response.content,
            provider=llm_response.provider,
            model=llm_response.model_version,
            metadata={"feature": request.feature or "chat", "use_rag": request.use_rag},
        )
    except Exception:
        pass

    return {
        "content": llm_response.content,
        "provider": llm_response.provider,
        "model": llm_response.model_version,
        "sources": sources,
    }


# ============================================================
# DIGITAL TWIN QUERY
# B08 + B09 + B10 + B11
# ============================================================

@router.post("/twin/query")
async def query_digital_twin(
    request: TwinQueryRequest,
    current_user: User = Depends(
        deps.get_current_active_user
    ),
    db: AsyncSession = Depends(get_db),
) -> Any:

    start_time = time.perf_counter()

    # --------------------------------------------------------
    # B08: RAG RETRIEVAL (pgvector first, keyword fallback)
    # --------------------------------------------------------

    retrieved_memory: List[Dict[str, Any]] = []
    rag_context = ""
    sources: List[Dict[str, Any]] = []

    try:
        retrieved_chunks = await rag_service.retrieve_context(
            db=db,
            user_id=current_user.id,
            query=request.query,
            top_k=5,
        )
        if retrieved_chunks:
            retrieved_memory = [
                {
                    "memory_id": str(chunk["memory_id"]),
                    "chunk_id": str(chunk["chunk_id"]),
                    "content": chunk["content"],
                    "similarity": float(chunk.get("similarity", 0.0)),
                }
                for chunk in retrieved_chunks
            ]
            rag_context = rag_service.build_context(retrieved_chunks)
            sources = rag_service.build_sources(retrieved_chunks)
    except Exception:
        retrieved_memory = []

    if not retrieved_memory:
        memory_result = await db.execute(
            select(Memory).where(
                Memory.user_id == current_user.id,
                Memory.memory_type.not_like("workspace:%"),
            )
            .order_by(Memory.created_at.desc()).limit(500)
        )
        terms = set(request.query.lower().split())
        matched = [
            m for m in memory_result.scalars().all()
            if terms.intersection(set(m.content.lower().split()))
        ][:5]
        retrieved_memory = [
            {"memory_id": str(m.id), "content": m.content, "similarity": 1.0}
            for m in matched
        ]
        rag_context = (
            "\n".join(f"[Memory {item['memory_id']}] {item['content']}" for item in retrieved_memory)
            or "No matching saved memories."
        )
        sources = [{"source_id": item["memory_id"], "content": item["content"]} for item in retrieved_memory]

    # --------------------------------------------------------
    # B09: LLM / DIGITAL TWIN
    # --------------------------------------------------------

    initial_state = AgentState(
        user_id=str(current_user.id),
        input_query=request.query,
        personal_context={**_profile_features(current_user), "retrieved_memory": retrieved_memory},
        retrieved_memory=retrieved_memory,
        rag_context=rag_context,
        sources=sources,
    )

    try:
        final_state = await coordinator_agent.process(
            initial_state
        )

    except Exception as exc:
        raise HTTPException(
            status_code=503 if "not configured" in str(exc).lower() else 502,
            detail=f"AI generation unavailable: {str(exc)}",
        )

    # --------------------------------------------------------
    # B11: AI EVALUATION
    # --------------------------------------------------------

    latency_ms = (
        time.perf_counter() - start_time
    ) * 1000

    # --------------------------------------------------------
    # Retrieval relevance
    #
    # Use the highest similarity returned by pgvector.
    # --------------------------------------------------------

    retrieval_relevance = 0.0

    if retrieved_memory:
        retrieval_relevance = max(
            float(
                item.get(
                    "similarity",
                    0.0,
                )
            )
            for item in retrieved_memory
        )

    # --------------------------------------------------------
    # Source coverage
    #
    # 1.0 = response has supporting retrieved sources.
    # 0.0 = no source was retrieved.
    # --------------------------------------------------------

    source_coverage = (
        1.0
        if sources
        else 0.0
    )

    # --------------------------------------------------------
    # Answer relevance
    #
    # Initial deterministic signal:
    # a response exists and relevant memory was retrieved.
    # --------------------------------------------------------

    answer_relevance = (
        1.0
        if (
            retrieved_memory
            and final_state.final_response
            and final_state.final_response.strip()
        )
        else 0.0
    )

    # --------------------------------------------------------
    # Groundedness
    #
    # Initial deterministic signal:
    # final answer was generated with retrieved context.
    # --------------------------------------------------------

    groundedness = (
        1.0
        if (
            retrieved_memory
            and final_state.final_response
            and final_state.final_response.strip()
        )
        else 0.0
    )

    # --------------------------------------------------------
    # Record evaluation
    # --------------------------------------------------------

    ai_evaluator.record_rag_evaluation(
        model_version="openrouter",
        retrieval_relevance=retrieval_relevance,
        answer_relevance=answer_relevance,
        groundedness=groundedness,
        source_coverage=source_coverage,
        latency_ms=latency_ms,
    )

    try:
        await AIInteractionService.create_interaction(
            db=db,
            user_id=current_user.id,
            query=request.query[:2000],
            response=final_state.final_response or "",
            provider=request.provider or "openrouter",
            model="openrouter",
            metadata={"feature": "twin_query", "source_count": len(sources)},
        )
    except Exception:
        pass

    # --------------------------------------------------------
    # Return response
    # --------------------------------------------------------

    return {
        "user_id": str(current_user.id),

        "query": request.query,

        "response": final_state.final_response,

        # B10
        "sources": final_state.sources,

        # B08
        "retrieved_memory": final_state.retrieved_memory,

        # Agent information
        "agent_outputs": final_state.agent_outputs,

        # B11
        "evaluation": {
            "retrieval_relevance": round(
                retrieval_relevance,
                4,
            ),
            "answer_relevance": round(
                answer_relevance,
                4,
            ),
            "groundedness": round(
                groundedness,
                4,
            ),
            "source_coverage": round(
                source_coverage,
                4,
            ),
            "latency_ms": round(
                latency_ms,
                2,
            ),
        },
    }


# ============================================================
# ADD MEMORY
# ============================================================

@router.post("/memory/add")
async def add_memory(
    request: AddMemoryRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(
        deps.get_current_active_user
    ),
):
    try:
        memory = Memory(user_id=current_user.id, memory_type="note", content=request.memory_text,
                        metadata_json=request.metadata or {})
        db.add(memory)
        await db.commit()
        await db.refresh(memory)

        chunk_count = 0
        try:
            chunks = await MemoryChunkingService.chunk_memory(
                db=db,
                memory_id=memory.id,
                content=request.memory_text,
            )
            chunk_count = len(chunks)
        except Exception:
            pass

        return {
            "status": "success",
            "message": "Memory saved",
            "id": str(memory.id),
            "chunk_count": chunk_count,
        }

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Memory ingestion failed: {str(exc)}",
        )


# ============================================================
# SEARCH MEMORIES
# ============================================================

@router.get("/memory/search")
async def search_memories(
    q: str = Query(
        ...,
        min_length=1,
    ),
    top_k: int = Query(
        5,
        ge=1,
        le=50,
    ),
    current_user: User = Depends(
        deps.get_current_active_user
    ),
    db: AsyncSession = Depends(get_db),
):
    try:
        try:
            retrieved_chunks = await rag_service.retrieve_context(
                db=db,
                user_id=current_user.id,
                query=q,
                top_k=top_k * 2,
            )
        except Exception:
            retrieved_chunks = []

        if retrieved_chunks:
            seen_ids = []
            for chunk in retrieved_chunks:
                mid = chunk.get("memory_id")
                if mid and mid not in seen_ids:
                    seen_ids.append(mid)
                if len(seen_ids) >= top_k:
                    break

            mem_res = await db.execute(
                select(Memory).where(
                    Memory.user_id == current_user.id,
                    Memory.id.in_([UUID(mid) for mid in seen_ids]),
                    Memory.memory_type.not_like("workspace:%"),
                )
            )
            by_id = {str(m.id): m for m in mem_res.scalars().all()}
            ordered = [by_id[mid] for mid in seen_ids if mid in by_id]
            if ordered:
                return {
                    "query": q,
                    "results": [
                        {
                            "id": str(m.id),
                            "content": m.content,
                            "memory_type": m.memory_type,
                            "created_at": m.created_at.isoformat(),
                        }
                        for m in ordered
                    ],
                }

        result = await db.execute(
            select(Memory)
            .where(
                Memory.user_id == current_user.id,
                Memory.memory_type.not_like("workspace:%"),
            )
            .order_by(Memory.created_at.desc())
            .limit(500)
        )
        query_terms = set(q.lower().split())
        memories = [m for m in result.scalars().all() if query_terms.intersection(set(m.content.lower().split()))][:top_k]

        return {
            "query": q,
            "results": [{"id": str(m.id), "content": m.content, "memory_type": m.memory_type, "created_at": m.created_at.isoformat()} for m in memories],
        }

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Memory search failed: {str(exc)}",
        )


@router.get("/memory/list")
async def list_user_memories(current_user: User = Depends(deps.get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Memory)
        .where(
            Memory.user_id == current_user.id,
            Memory.memory_type.not_like("workspace:%"),
        )
        .order_by(Memory.created_at.desc())
        .limit(200)
    )
    return {"memories": [{"id": str(m.id), "content": m.content, "memory_type": m.memory_type, "created_at": m.created_at.isoformat()} for m in result.scalars().all()]}


@router.post("/memory")
async def create_user_memory(request: MemoryCreateRequest, current_user: User = Depends(deps.get_current_active_user), db: AsyncSession = Depends(get_db)):
    memory = Memory(user_id=current_user.id, memory_type=request.memory_type, content=request.content)
    db.add(memory)
    await db.commit()
    await db.refresh(memory)
    try:
        await MemoryChunkingService.chunk_memory(db=db, memory_id=memory.id, content=request.content)
    except Exception:
        pass
    return {"id": str(memory.id), "content": memory.content, "memory_type": memory.memory_type, "created_at": memory.created_at.isoformat()}


@router.delete("/memory/{memory_id}", status_code=204)
async def delete_user_memory(memory_id: UUID, current_user: User = Depends(deps.get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(delete(Memory).where(Memory.id == memory_id, Memory.user_id == current_user.id))
    if not result.rowcount:
        raise HTTPException(status_code=404, detail="Memory not found")
    await db.commit()


# ============================================================
# TIMELINE
# ============================================================

@router.post("/timeline/generate")
async def generate_timeline(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(
        deps.get_current_active_user
    ),
):
    try:
        events = timeline_engine.generate_timeline(
            user_id=str(current_user.id),
            historical_features=_profile_features(current_user),
        )

        return {
            "user_id": str(current_user.id),
            "timeline": [
                event.model_dump()
                for event in events
            ],
        }

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=(
                f"Timeline generation failed: {str(exc)}"
            ),
        )


# ============================================================
# WHAT-IF SCENARIO
# ============================================================

@router.post("/simulation/scenario")
async def run_scenario_simulation(
    request: ScenarioRequest,
    current_user: User = Depends(
        deps.get_current_active_user
    ),
    db: AsyncSession = Depends(get_db),
):
    try:
        branch = scenario_generator.run_simulation(
            user_id=str(current_user.id),
            what_if_query=request.what_if_query,
            historical_features=_profile_features(current_user),
        )

        return branch.model_dump()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=(
                f"Scenario simulation failed: {str(exc)}"
            ),
        )


# ============================================================
# DOMAIN PREDICTION
# ============================================================

@router.get("/predict/{domain}")
async def get_domain_prediction(
    domain: str,
    current_user: User = Depends(
        deps.get_current_active_user
    ),
):
    domain_key = domain.lower()

    user_data = _profile_features(current_user)

    try:

        if domain_key == "career":
            prediction = domain_predictors.predict_career(
                user_data
            )

        elif domain_key == "academic":
            prediction = domain_predictors.predict_academic(
                user_data
            )

        elif domain_key == "health":
            prediction = domain_predictors.predict_health(
                user_data
            )

        elif domain_key == "finance":
            prediction = domain_predictors.predict_finance(
                user_data
            )

        elif domain_key == "productivity":
            prediction = (
                domain_predictors.predict_productivity(
                    user_data
                )
            )

        elif domain_key == "habit":
            prediction = domain_predictors.predict_habit(
                user_data
            )

        elif domain_key == "goal":
            prediction = domain_predictors.predict_goal(
                user_data
            )

        else:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Invalid domain. Choose from: "
                    "career, academic, health, finance, "
                    "productivity, habit, goal"
                ),
            )

        explanation = xai_engine.explain_prediction(prediction)

        return explanation.model_dump()

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(exc)}",
        )


# ============================================================
# B11: EVALUATION METRICS
# ============================================================

@router.get("/evaluation/metrics")
async def get_evaluation_metrics(
    current_user: User = Depends(
        deps.get_current_active_user
    ),
):
    try:
        return ai_evaluator.get_evaluation_summary()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=(
                f"Evaluation metrics failed: {str(exc)}"
            ),
        )
