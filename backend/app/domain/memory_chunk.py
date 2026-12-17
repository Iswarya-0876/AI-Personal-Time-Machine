from sqlalchemy import Column, Integer, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector

import uuid
from datetime import datetime

from app.db.base_class import Base


class MemoryChunk(Base):
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    memory_id = Column(
        UUID(as_uuid=True),
        ForeignKey("memory.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)

    # 1536 dimensions for OpenAI-style embeddings.
    # Change this later if your selected embedding model uses another dimension.
    embedding = Column(Vector(1536), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    memory = relationship(
        "Memory",
        back_populates="chunks",
    )