import asyncio
import structlog
from typing import Dict, Any

logger = structlog.get_logger()

class BackgroundTaskQueue:
    def __init__(self):
        self._queue = asyncio.Queue()

    async def enqueue_task(self, task_name: str, payload: Dict[str, Any]):
        logger.info("Enqueueing background task", task_name=task_name, payload=payload)
        await self._queue.put({"name": task_name, "payload": payload})

    async def start_worker(self):
        logger.info("Starting Background Worker Loop...")
        while True:
            task = await self._queue.get()
            try:
                logger.info("Processing task", task_name=task["name"])
                await asyncio.sleep(0.5)
                logger.info("Task completed successfully", task_name=task["name"])
            except Exception as e:
                logger.error("Task execution error", task_name=task["name"], error=str(e))
            finally:
                self._queue.task_done()

task_queue = BackgroundTaskQueue()
