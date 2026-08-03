from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class VectorRecord(BaseModel):
    id: str
    vector: List[float]
    payload: Dict[str, Any]

class BaseEmbeddingService(ABC):
    @abstractmethod
    async def embed_text(self, text: str) -> List[float]:
        pass

    @abstractmethod
    async def embed_batch(self, texts: List[str]) -> List[List[float]]:
        pass

class BaseVectorStore(ABC):
    @abstractmethod
    async def upsert(self, collection_name: str, records: List[VectorRecord]) -> bool:
        pass

    @abstractmethod
    async def search(self, collection_name: str, query_vector: List[float], top_k: int = 5) -> List[VectorRecord]:
        pass
