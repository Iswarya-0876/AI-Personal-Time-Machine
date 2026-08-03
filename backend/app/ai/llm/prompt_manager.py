from typing import Dict, Any
from pydantic import BaseModel

class PromptTemplate(BaseModel):
    name: str
    version: str
    system_prompt: str
    user_template: str

class PromptManager:
    def __init__(self):
        self._templates: Dict[str, PromptTemplate] = {}
        self._load_default_prompts()

    def _load_default_prompts(self):
        self.register(PromptTemplate(
            name="time_machine_coordinator",
            version="1.0.0",
            system_prompt="You are the AI Personal Time Machine Coordinator Agent. Route requests to specialized sub-agents and synthesize timelines.",
            user_template="User Intent: {intent}\nContext: {context}"
        ))
        self.register(PromptTemplate(
            name="prediction_engine",
            version="1.0.0",
            system_prompt="You are a Future Prediction Engine. Return predictions with explicit confidence scores (0.0 to 1.0) and explainable reasoning.",
            user_template="Domain: {domain}\nHistorical Features: {features}\nHorizon: {horizon}"
        ))

    def register(self, template: PromptTemplate):
        key = f"{template.name}:{template.version}"
        self._templates[key] = template

    def format(self, name: str, version: str = "1.0.0", **kwargs) -> Dict[str, str]:
        key = f"{name}:{version}"
        if key not in self._templates:
            raise ValueError(f"Prompt template {key} not found")
        template = self._templates[key]
        return {
            "system_prompt": template.system_prompt,
            "user_prompt": template.user_template.format(**kwargs)
        }

prompt_manager = PromptManager()
