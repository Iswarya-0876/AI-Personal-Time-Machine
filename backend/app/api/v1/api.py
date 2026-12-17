from fastapi import APIRouter

from app.api.v1 import auth, users, ai, ingestion, workspace


api_router = APIRouter()

api_router.include_router(
    auth.router,
    prefix="/auth",
    tags=["auth"],
)

api_router.include_router(
    users.router,
    prefix="/users",
    tags=["users"],
)

api_router.include_router(
    ai.router,
    prefix="/ai",
    tags=["ai"],
)

api_router.include_router(
    ingestion.router,
    prefix="/ingestion",
    tags=["ingestion"],
)

api_router.include_router(
    workspace.router,
    prefix="/workspace",
    tags=["workspace"],
)