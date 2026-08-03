from typing import Dict, Any, List
from app.ai.agents.base import BaseAgent, AgentState
from app.ai.agents.specialized import (
    MemoryAgent, ResearchAgent, CareerAgent, HealthAgent,
    FinanceAgent, AcademicAgent, GoalPlannerAgent, ProductivityCoachAgent
)
import structlog

logger = structlog.get_logger()

class CoordinatorAgent(BaseAgent):
    def __init__(self):
        super().__init__("coordinator_agent", "Orchestrates multi-agent execution DAG and synthesizes final response.")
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

    async def process(self, state: AgentState) -> AgentState:
        logger.info("Coordinator orchestrating sub-agents", query=state.input_query)
        
        state = await self.sub_agents["memory"].process(state)
        
        query_lower = state.input_query.lower()
        active_keys = []
        
        if "career" in query_lower or "job" in query_lower or "work" in query_lower:
            active_keys.append("career")
        if "health" in query_lower or "sleep" in query_lower or "fit" in query_lower:
            active_keys.append("health")
        if "finance" in query_lower or "money" in query_lower or "savings" in query_lower:
            active_keys.append("finance")
        if "academic" in query_lower or "study" in query_lower or "cert" in query_lower:
            active_keys.append("academic")
            
        if not active_keys:
            active_keys = ["career", "goal_planner", "productivity"]

        for key in active_keys:
            if key in self.sub_agents:
                state = await self.sub_agents[key].process(state)

        outputs_summary = "\n".join([f"- {k}: {v}" for k, v in state.agent_outputs.items()])
        llm_response = await self.llm.generate(
            prompt=f"User Query: {state.input_query}\nAgent Outputs:\n{outputs_summary}",
            system_prompt="Synthesize a cohesive, high-level summary response from the specialized agents."
        )
        state.final_response = llm_response.content
        return state

coordinator_agent = CoordinatorAgent()
