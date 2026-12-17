from typing import Any, Dict, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import deps
from app.api.deps import get_db
from app.domain.user import User
from app.services.ingestion_service import IngestionService


router = APIRouter()


class TextIngestionRequest(BaseModel):
    content: str = Field(
        ...,
        min_length=1,
        max_length=100000,
    )
    memory_type: str = Field(
        default="text",
        min_length=1,
        max_length=50,
    )
    metadata: Optional[Dict[str, Any]] = None


class TextIngestionResponse(BaseModel):
    id: UUID
    user_id: UUID
    memory_type: str
    content: str
    chunk_count: int


@router.post(
    "/text",
    response_model=TextIngestionResponse,
)
async def ingest_text(
    request: TextIngestionRequest,
    current_user: User = Depends(
        deps.get_current_active_user
    ),
    db: AsyncSession = Depends(get_db),
):
    try:
        memory, chunks = await IngestionService.ingest_text(
            db=db,
            user_id=current_user.id,
            content=request.content,
            memory_type=request.memory_type,
            metadata=request.metadata,
        )

        return TextIngestionResponse(
            id=memory.id,
            user_id=memory.user_id,
            memory_type=memory.memory_type,
            content=memory.content,
            chunk_count=len(chunks),
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Text ingestion failed: {str(exc)}",
        )