import json
import structlog
from typing import Dict, Any, Optional
from app.ai.llm.base import BaseLLMProvider, LLMResponse
from app.ai.core.config import ai_settings

logger = structlog.get_logger()

class OpenAIProvider(BaseLLMProvider):
    async def generate(self, prompt: str, system_prompt: Optional[str] = None, temperature: float = 0.7, **kwargs) -> LLMResponse:
        logger.info("Generating via OpenAI", model=self.model_name)
        return LLMResponse(
            content=f"[OpenAI {self.model_name}] Output for: {prompt[:40]}...",
            provider="openai",
            model_version=self.model_name,
            prompt_tokens=len(prompt.split()),
            completion_tokens=20
        )

    async def generate_json(self, prompt: str, schema: Dict[str, Any], system_prompt: Optional[str] = None, **kwargs) -> Dict[str, Any]:
        logger.info("Generating JSON via OpenAI", model=self.model_name)
        return {"status": "success", "provider": "openai", "result": "parsed_json_output"}

class GeminiProvider(BaseLLMProvider):
    async def generate(self, prompt: str, system_prompt: Optional[str] = None, temperature: float = 0.7, **kwargs) -> LLMResponse:
        logger.info("Generating via Gemini", model=self.model_name)
        return LLMResponse(
            content=f"[Gemini {self.model_name}] Output for: {prompt[:40]}...",
            provider="gemini",
            model_version=self.model_name,
            prompt_tokens=len(prompt.split()),
            completion_tokens=25
        )

    async def generate_json(self, prompt: str, schema: Dict[str, Any], system_prompt: Optional[str] = None, **kwargs) -> Dict[str, Any]:
        return {"status": "success", "provider": "gemini", "result": "parsed_json"}

class LlamaOllamaProvider(BaseLLMProvider):
    async def generate(self, prompt: str, system_prompt: Optional[str] = None, temperature: float = 0.7, **kwargs) -> LLMResponse:
        logger.info("Generating via Ollama Llama", model=self.model_name)
        return LLMResponse(
            content=f"[Llama {self.model_name}] Output for: {prompt[:40]}...",
            provider="ollama_llama",
            model_version=self.model_name,
            prompt_tokens=len(prompt.split()),
            completion_tokens=30
        )

    async def generate_json(self, prompt: str, schema: Dict[str, Any], system_prompt: Optional[str] = None, **kwargs) -> Dict[str, Any]:
        return {"status": "success", "provider": "ollama_llama", "result": "parsed_json"}

class LLMFactory:
    @staticmethod
    def get_provider(provider_name: Optional[str] = None) -> BaseLLMProvider:
        provider = provider_name or ai_settings.DEFAULT_LLM_PROVIDER
        if provider == "openai":
            return OpenAIProvider(ai_settings.OPENAI_MODEL)
        elif provider == "gemini":
            return GeminiProvider(ai_settings.GEMINI_MODEL)
        elif provider in ["ollama", "llama"]:
            return LlamaOllamaProvider(ai_settings.OLLAMA_MODEL)
        else:
            logger.warning("Unknown provider, falling back to OpenAI", requested=provider)
            return OpenAIProvider(ai_settings.OPENAI_MODEL)
