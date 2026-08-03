from typing import List, Dict, Any
from app.ai.memory.memory_manager import memory_manager
from app.ai.llm.providers import LLMFactory

class RAGPipeline:
    def __init__(self):
        self.llm = LLMFactory.get_provider()

    async def retrieve_context(self, user_id: str, query: str) -> str:
        memories = await memory_manager.search_memories(user_id, query, top_k=3)
        context_items = [m.get("text", "") for m in memories]
        return "\n".join(context_items) if context_items else "No previous contextual memories found."

    async def generate_with_rag(self, user_id: str, prompt: str) -> Dict[str, Any]:
        context = await self.retrieve_context(user_id, prompt)
        rag_prompt = f"Relevant Personal History:\n{context}\n\nCurrent User Request:\n{prompt}"
        response = await self.llm.generate(rag_prompt, system_prompt="Answer using the user's personal context when available.")
        return {
            "query": prompt,
            "context_retrieved": context,
            "answer": response.content,
            "provider": response.provider
        }

rag_pipeline = RAGPipeline()
