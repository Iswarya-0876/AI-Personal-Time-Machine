from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
from app.ai.llm.providers import LLMFactory

class AgentState(BaseModel):
    user_id: str
    input_query: str
    active_agent: str = "coordinator"
    agent_outputs: Dict[str, Any] = Field(default_factory=dict)
    retrieved_memory: List[Dict[str, Any]] = Field(default_factory=list)
    final_response: Optional[str] = None

class BaseAgent(ABC):
    def __init__(self, name: str, description: str):
        self.name = name
        self.description = description
        self.llm = LLMFactory.get_provider()

    @abstractmethod
    async def process(self, state: AgentState) -> AgentState:
        pass
