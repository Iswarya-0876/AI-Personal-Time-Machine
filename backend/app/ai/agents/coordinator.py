from typing import Dict

import structlog

from app.ai.agents.base import BaseAgent, AgentState
from app.ai.agents.specialized import (
    MemoryAgent,
    ResearchAgent,
    CareerAgent,
    HealthAgent,
    FinanceAgent,
    AcademicAgent,
    GoalPlannerAgent,
    ProductivityCoachAgent,
)


logger = structlog.get_logger()


class CoordinatorAgent(BaseAgent):

    def __init__(self):
        super().__init__(
            "coordinator_agent",
            "Orchestrates multi-agent execution and synthesizes a grounded response.",
        )

        self.sub_agents: Dict[str, BaseAgent] = {
            "memory": MemoryAgent(),
            "research": ResearchAgent(),
            "career": CareerAgent(),
            "health": HealthAgent(),
            "finance": FinanceAgent(),
            "academic": AcademicAgent(),
            "goal_planner": GoalPlannerAgent(),
            "productivity": ProductivityCoachAgent(),
        }

    async def process(
        self,
        state: AgentState,
    ) -> AgentState:

        logger.info(
            "Coordinator processing query",
            query=state.input_query,
        )

        # ----------------------------------------------------
        # Memory agent
        # ----------------------------------------------------

        state = await self.sub_agents["memory"].process(state)

        query_lower = state.input_query.lower()

        # ----------------------------------------------------
        # Determine explicitly requested domains
        # ----------------------------------------------------

        active_keys = []

        if any(
            word in query_lower
            for word in ["career", "job", "work"]
        ):
            active_keys.append("career")

        if any(
            word in query_lower
            for word in ["health", "sleep", "fitness"]
        ):
            active_keys.append("health")

        if any(
            word in query_lower
            for word in ["finance", "money", "savings"]
        ):
            active_keys.append("finance")

        if any(
            word in query_lower
            for word in ["academic", "study", "certification"]
        ):
            active_keys.append("academic")

        if any(word in query_lower for word in ["goal", "plan", "milestone"]):
            active_keys.append("goal_planner")
        if any(word in query_lower for word in ["productivity", "focus", "habit", "routine"]):
            active_keys.append("productivity")

        # ----------------------------------------------------
        # Only run domain agents when explicitly relevant.
        #
        # Do NOT automatically run career/goal/productivity
        # agents for a general personal-memory question.
        # ----------------------------------------------------

        for key in active_keys:

            if key in self.sub_agents:
                state = await self.sub_agents[key].process(
                    state
                )

        if any(word in query_lower for word in ["research", "study", "evidence"]):
            state = await self.sub_agents["research"].process(state)

        # ----------------------------------------------------
        # Build grounded context
        # ----------------------------------------------------

        retrieved_context = state.rag_context

        if not retrieved_context:
            retrieved_context = (
                "No relevant personal memories were retrieved."
            )

        # Agent outputs are explicitly marked as auxiliary.
        # They must NOT be treated as verified personal facts.
        outputs_summary = "\n".join(
            [
                f"- {key}: {value}"
                for key, value in state.agent_outputs.items()
            ]
        )

        if not outputs_summary:
            outputs_summary = "No auxiliary agent output."

        # ----------------------------------------------------
        # Strong grounding prompt
        # ----------------------------------------------------

        prompt = f"""
You are answering a question for a personal digital twin.

USER QUERY:
{state.input_query}

VERIFIED PERSONAL PROFILE:
{state.personal_context}

VERIFIED PERSONAL MEMORY SOURCES:
{retrieved_context}

AUXILIARY AGENT OUTPUT:
{outputs_summary}

GROUNDING RULES:

1. The supplied Verified Personal Profile and retrieved memory are the ONLY
   authoritative sources for personal facts about the user.

2. Do NOT treat auxiliary agent output as evidence of
   personal facts.

3. Do NOT invent names, dates, goals, achievements,
   schedules, preferences, career plans, health information,
   financial information, or other personal details.

4. If the supplied personal data contains the answer, answer directly using it.

5. If the supplied profile and memories do not contain enough information,
   explicitly say that the available memories do not provide
   enough information.

6. Do not fill missing information using assumptions.

7. Keep the answer concise and directly related to the query.

8. Preserve the meaning of the retrieved memory and do not
   exaggerate what it proves.

9. Source attribution is provided separately by the API.
   Do not invent source IDs.

Return only the final natural-language answer.
"""

        # ----------------------------------------------------
        # Generate final response
        # ----------------------------------------------------

        llm_response = await self.llm.generate(
            prompt=prompt,
            system_prompt=(
                "You are a grounded personal digital twin "
                "assistant. Personal facts must come only "
                "from retrieved verified memories. Never "
                "fabricate missing personal information."
            ),
        )

        state.final_response = llm_response.content

        return state


coordinator_agent = CoordinatorAgent()


__all__ = [
    "CoordinatorAgent",
    "coordinator_agent",
]
