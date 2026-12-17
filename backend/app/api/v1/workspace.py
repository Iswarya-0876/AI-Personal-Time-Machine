from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import deps
from app.api.deps import get_db
from app.domain.memory import Memory
from app.domain.user import User

router = APIRouter()

ALLOWED_COLLECTIONS = {
    "goals_tasks",
    "planner_tasks",
    "study_notes",
    "flashcard_sets",
    "study_roadmaps",
    "career_roadmaps",
    "quiz_attempts",
    "interview_records",
    "assistant_sessions",
    "learning_sessions",
    "insights_history",
    "documents",
}


class WorkspaceSyncRequest(BaseModel):
    items: List[Dict[str, Any]] = Field(default_factory=list)


def _validate_collection(collection: str) -> str:
    if collection not in ALLOWED_COLLECTIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported workspace collection '{collection}'.",
        )
    return f"workspace:{collection}"


def _extract_summary(item: Dict[str, Any], collection: str) -> str:
    for key in ("title", "name", "subject", "role", "goal", "topic", "content"):
        value = item.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()[:500]
    return f"{collection} item"


@router.get("/{collection}")
async def get_workspace_items(
    collection: str,
    current_user: User = Depends(deps.get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    memory_type = _validate_collection(collection)
    result = await db.execute(
        select(Memory)
        .where(
            Memory.user_id == current_user.id,
            Memory.memory_type == memory_type,
        )
        .order_by(Memory.created_at.asc())
    )
    rows = result.scalars().all()
    indexed_items = []
    for row in rows:
        meta = row.metadata_json if isinstance(row.metadata_json, dict) else {}
        data = meta.get("data")
        if isinstance(data, dict):
            order_index = meta.get("order_index", 0)
            indexed_items.append((order_index, data))

    indexed_items.sort(key=lambda pair: pair[0])
    return {"collection": collection, "items": [pair[1] for pair in indexed_items]}


@router.put("/{collection}")
async def sync_workspace_items(
    collection: str,
    payload: WorkspaceSyncRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    memory_type = _validate_collection(collection)

    await db.execute(
        delete(Memory).where(
            Memory.user_id == current_user.id,
            Memory.memory_type == memory_type,
        )
    )

    for index, item in enumerate(payload.items):
        item_id = str(item.get("id") or f"{collection}-{index}")
        row = Memory(
            user_id=current_user.id,
            memory_type=memory_type,
            content=_extract_summary(item, collection),
            metadata_json={
                "item_id": item_id,
                "order_index": index,
                "data": item,
            },
        )
        db.add(row)

    await db.commit()
    return {"collection": collection, "count": len(payload.items), "items": payload.items}
