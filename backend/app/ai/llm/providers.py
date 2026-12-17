import json
from typing import Dict, Any, List, Optional

import structlog
from openai import AsyncOpenAI

from app.ai.llm.base import BaseLLMProvider, LLMResponse
from app.ai.core.config import ai_settings


logger = structlog.get_logger()


class OpenRouterProvider(BaseLLMProvider):

    def __init__(
        self,
        model_name: str,
        provider_name: str = "openrouter",
    ):
        super().__init__(model_name)

        self.provider_name = provider_name

        if not ai_settings.OPENROUTER_API_KEY:
            raise ValueError(
                "AI_OPENROUTER_API_KEY is not configured."
            )

        self.client = AsyncOpenAI(
            api_key=ai_settings.OPENROUTER_API_KEY,
            base_url=ai_settings.OPENROUTER_BASE_URL,
        )

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        **kwargs,
    ) -> LLMResponse:

        logger.info(
            "Generating via OpenRouter",
            model=self.model_name,
        )

        messages = []

        if system_prompt:
            messages.append(
                {
                    "role": "system",
                    "content": system_prompt,
                }
            )

        messages.append(
            {
                "role": "user",
                "content": prompt,
            }
        )

        response = await self.client.chat.completions.create(
            model=self.model_name,
            messages=messages,
            temperature=temperature,
        )

        choice = response.choices[0]
        usage = response.usage

        return LLMResponse(
            content=choice.message.content or "",
            provider=self.provider_name,
            model_version=self.model_name,
            prompt_tokens=(
                usage.prompt_tokens
                if usage
                else 0
            ),
            completion_tokens=(
                usage.completion_tokens
                if usage
                else 0
            ),
            raw_response=response.model_dump(),
        )

    async def generate_messages(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> LLMResponse:
        logger.info(
            "Generating multi-turn response via OpenRouter",
            model=self.model_name,
            message_count=len(messages),
        )
        kwargs: Dict[str, Any] = {}
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}

        try:
            response = await self.client.chat.completions.create(
                model=self.model_name,
                messages=messages,
                temperature=temperature,
                **kwargs,
            )
        except Exception:
            if not json_mode:
                raise
            # Some OpenRouter models reject response_format; retry without it
            response = await self.client.chat.completions.create(
                model=self.model_name,
                messages=messages,
                temperature=temperature,
            )

        choice = response.choices[0]
        usage = response.usage

        return LLMResponse(
            content=choice.message.content or "",
            provider=self.provider_name,
            model_version=self.model_name,
            prompt_tokens=usage.prompt_tokens if usage else 0,
            completion_tokens=usage.completion_tokens if usage else 0,
            raw_response=response.model_dump(),
        )

    async def generate_json(
        self,
        prompt: str,
        schema: Dict[str, Any],
        system_prompt: Optional[str] = None,
        **kwargs,
    ) -> Dict[str, Any]:

        json_prompt = f"""
{prompt}

Return ONLY valid JSON matching this schema:

{json.dumps(schema, indent=2)}
"""

        response = await self.generate(
            prompt=json_prompt,
            system_prompt=system_prompt,
            temperature=0,
            **kwargs,
        )

        content = response.content.strip()

        if content.startswith("```json"):
            content = content[7:]

        elif content.startswith("```"):
            content = content[3:]

        if content.endswith("```"):
            content = content[:-3]

        content = content.strip()

        try:
            return json.loads(content)

        except json.JSONDecodeError as exc:
            raise ValueError(
                f"LLM returned invalid JSON: {content}"
            ) from exc


class LLMFactory:

    @staticmethod
    def get_provider(
        provider_name: Optional[str] = None,
    ) -> BaseLLMProvider:

        provider = (
            provider_name
            or ai_settings.DEFAULT_LLM_PROVIDER
        )

        # Compatibility alias.
        # "openai" requests are routed through OpenRouter.
        if provider == "openai":

            return OpenRouterProvider(
                model_name=ai_settings.OPENROUTER_MODEL,
                provider_name="openai",
            )

        # Native OpenRouter provider.
        if provider == "openrouter":

            return OpenRouterProvider(
                model_name=ai_settings.OPENROUTER_MODEL,
                provider_name="openrouter",
            )

        raise ValueError(
            f"Unsupported LLM provider: {provider}"
        )


__all__ = [
    "OpenRouterProvider",
    "LLMFactory",
]