import json
import structlog
from typing import Optional, Any
import redis.asyncio as redis
from app.core.config import settings

logger = structlog.get_logger()

class RedisCacheManager:
    def __init__(self):
        self.redis_client: Optional[redis.Redis] = None

    async def connect(self):
        try:
            self.redis_client = redis.from_url(settings.REDIS_URL, encoding="utf-8", decode_responses=True)
            await self.redis_client.ping()
            logger.info("Connected to Redis Cache Engine")
        except Exception as e:
            logger.warning("Redis Connection Warning, fallback to no-op cache", error=str(e))
            self.redis_client = None

    async def get(self, key: str) -> Optional[Any]:
        if not self.redis_client:
            return None
        try:
            val = await self.redis_client.get(key)
            return json.loads(val) if val else None
        except Exception:
            return None

    async def set(self, key: str, value: Any, ttl_seconds: int = 3600) -> bool:
        if not self.redis_client:
            return False
        try:
            await self.redis_client.set(key, json.dumps(value), ex=ttl_seconds)
            return True
        except Exception:
            return False

cache_manager = RedisCacheManager()
