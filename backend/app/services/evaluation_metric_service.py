from typing import Optional, List
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.evaluation_metric import EvaluationMetric


class EvaluationMetricService:
    @staticmethod
    async def create_metric(
        db: AsyncSession,
        metric_name: str,
        metric_value: Optional[float] = None,
        model_version: Optional[str] = None,
        user_id: Optional[UUID] = None,
        details: Optional[dict] = None,
    ) -> EvaluationMetric:
        metric = EvaluationMetric(
            user_id=user_id,
            metric_name=metric_name,
            metric_value=metric_value,
            model_version=model_version,
            details=details,
        )

        db.add(metric)
        await db.commit()
        await db.refresh(metric)

        return metric

    @staticmethod
    async def get_metric(
        db: AsyncSession,
        metric_id: UUID,
        user_id: Optional[UUID] = None,
    ) -> Optional[EvaluationMetric]:
        query = select(EvaluationMetric).where(
            EvaluationMetric.id == metric_id
        )

        if user_id is not None:
            query = query.where(EvaluationMetric.user_id == user_id)

        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def list_metrics(
        db: AsyncSession,
        user_id: Optional[UUID] = None,
        limit: int = 100,
    ) -> List[EvaluationMetric]:
        query = select(EvaluationMetric)

        if user_id is not None:
            query = query.where(EvaluationMetric.user_id == user_id)

        query = query.order_by(
            EvaluationMetric.created_at.desc()
        ).limit(limit)

        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def update_metric(
        db: AsyncSession,
        metric_id: UUID,
        metric_value: Optional[float] = None,
        model_version: Optional[str] = None,
        details: Optional[dict] = None,
        user_id: Optional[UUID] = None,
    ) -> Optional[EvaluationMetric]:
        metric = await EvaluationMetricService.get_metric(
            db, metric_id, user_id
        )

        if metric is None:
            return None

        if metric_value is not None:
            metric.metric_value = metric_value

        if model_version is not None:
            metric.model_version = model_version

        if details is not None:
            metric.details = details

        await db.commit()
        await db.refresh(metric)

        return metric

    @staticmethod
    async def delete_metric(
        db: AsyncSession,
        metric_id: UUID,
        user_id: Optional[UUID] = None,
    ) -> bool:
        metric = await EvaluationMetricService.get_metric(
            db, metric_id, user_id
        )

        if metric is None:
            return False

        await db.delete(metric)
        await db.commit()

        return True
