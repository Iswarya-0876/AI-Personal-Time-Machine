import math
from typing import List, Dict, Any
from app.ai.vector_db.base import BaseEmbeddingService, BaseVectorStore, VectorRecord

class MockEmbeddingService(BaseEmbeddingService):
    def __init__(self, dimension: int = 128):
        self.dimension = dimension

    async def embed_text(self, text: str) -> List[float]:
        val = sum(ord(c) for c in text) % 100 / 100.0
        return [val] * self.dimension

    async def embed_batch(self, texts: List[str]) -> List[List[float]]:
        return [await self.embed_text(t) for t in texts]

class InMemoryVectorStore(BaseVectorStore):
    def __init__(self):
        self._collections: Dict[str, List[VectorRecord]] = {}

    async def upsert(self, collection_name: str, records: List[VectorRecord]) -> bool:
        if collection_name not in self._collections:
            self._collections[collection_name] = []
        
        existing_ids = {r.id for r in self._collections[collection_name]}
        for rec in records:
            if rec.id in existing_ids:
                self._collections[collection_name] = [r for r in self._collections[collection_name] if r.id != rec.id]
            self._collections[collection_name].append(rec)
        return True

    async def search(self, collection_name: str, query_vector: List[float], top_k: int = 5) -> List[VectorRecord]:
        if collection_name not in self._collections:
            return []

        def cosine_similarity(v1, v2):
            dot = sum(a * b for a, b in zip(v1, v2))
            norm1 = math.sqrt(sum(a * a for a in v1))
            norm2 = math.sqrt(sum(b * b for b in v2))
            return dot / (norm1 * norm2 + 1e-9)

        records = self._collections[collection_name]
        scored = [(rec, cosine_similarity(query_vector, rec.vector)) for rec in records]
        scored.sort(key=lambda x: x[1], reverse=True)
        return [item[0] for item in scored[:top_k]]
