from typing import List, Dict, Any, Optional
from datetime import datetime
from pydantic import BaseModel, Field
import uuid

from app.ai.vector_db.store import InMemoryVectorStore, MockEmbeddingService
from app.ai.vector_db.base import VectorRecord


class ShortTermMemory(BaseModel):
    user_id: str
    context_window: List[Dict[str, str]] = Field(default_factory=list)

    def add_message(self, role: str, content: str):
        self.context_window.append(
            {
                "role": role,
                "content": content,
                "timestamp": datetime.utcnow().isoformat(),
            }
        )

        if len(self.context_window) > 20:
            self.context_window.pop(0)


class KnowledgeNode(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    entity_type: str
    name: str
    attributes: Dict[str, Any] = Field(default_factory=dict)


class KnowledgeEdge(BaseModel):
    source_id: str
    target_id: str
    relationship: str
    weight: float = 1.0


class MultiTierMemoryManager:
    def __init__(self):
        self.vector_store = InMemoryVectorStore()
        self.embedding_service = MockEmbeddingService()

        self.short_term: Dict[str, ShortTermMemory] = {}
        self.nodes: Dict[str, KnowledgeNode] = {}
        self.edges: List[KnowledgeEdge] = []

    def get_short_term(self, user_id: str) -> ShortTermMemory:
        if user_id not in self.short_term:
            self.short_term[user_id] = ShortTermMemory(
                user_id=user_id
            )

        return self.short_term[user_id]

    async def add_episodic_memory(
        self,
        user_id: str,
        episode_text: str,
        metadata: Optional[Dict[str, Any]] = None,
    ):
        """
        Add an episodic memory.

        Security rule:
        The authenticated user_id is authoritative.
        A client cannot override ownership through metadata.
        """

        vector = await self.embedding_service.embed_text(
            episode_text
        )

        rec_id = str(uuid.uuid4())

        # Never allow request metadata to override ownership.
        safe_metadata = dict(metadata or {})
        safe_metadata.pop("user_id", None)

        record = VectorRecord(
            id=rec_id,
            vector=vector,
            payload={
                **safe_metadata,
                "user_id": user_id,
                "type": "episodic",
                "text": episode_text,
                "created_at": datetime.utcnow().isoformat(),
            },
        )

        # User-specific collection provides an additional
        # isolation boundary.
        await self.vector_store.upsert(
            f"memory_{user_id}",
            [record],
        )

    async def search_memories(
        self,
        user_id: str,
        query: str,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        """
        Search only the authenticated user's memory collection.
        """

        query_vec = await self.embedding_service.embed_text(
            query
        )

        results = await self.vector_store.search(
            f"memory_{user_id}",
            query_vec,
            top_k=top_k,
        )

        return [record.payload for record in results]

    def add_knowledge_node(
        self,
        entity_type: str,
        name: str,
        attributes: Optional[Dict[str, Any]] = None,
    ) -> KnowledgeNode:
        node = KnowledgeNode(
            entity_type=entity_type,
            name=name,
            attributes=attributes or {},
        )

        self.nodes[node.id] = node

        return node

    def add_knowledge_relation(
        self,
        source_id: str,
        target_id: str,
        relationship: str,
        weight: float = 1.0,
    ):
        edge = KnowledgeEdge(
            source_id=source_id,
            target_id=target_id,
            relationship=relationship,
            weight=weight,
        )

        self.edges.append(edge)

    def get_knowledge_graph_summary(
        self,
    ) -> Dict[str, Any]:
        return {
            "node_count": len(self.nodes),
            "edge_count": len(self.edges),
            "sample_nodes": [
                node.model_dump()
                for node in list(self.nodes.values())[:5]
            ],
        }


memory_manager = MultiTierMemoryManager()