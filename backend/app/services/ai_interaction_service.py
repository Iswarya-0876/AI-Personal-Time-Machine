from typing import Optional, List
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.ai_interaction import AIInteraction


class AIInteractionService:
    @staticmethod
    async def create_interaction(
        db: AsyncSession,
        user_id: UUID,
        query: str,
        response: Optional[str] = None,
        provider: Optional[str] = None,
        model: Optional[str] = None,
        metadata: Optional[dict] = None,
    ) -> AIInteraction:
        interaction = AIInteraction(
            user_id=user_id,
            query=query,
            response=response,
            provider=provider,
            model=model,
            metadata_json=metadata,
        )

        db.add(interaction)
        await db.commit()
        await db.refresh(interaction)

        return interaction

    @staticmethod
    async def get_interaction(
        db: AsyncSession,
        interaction_id: UUID,
        user_id: UUID,
    ) -> Optional[AIInteraction]:
        result = await db.execute(
            select(AIInteraction).where(
                AIInteraction.id == interaction_id,
                AIInteraction.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_interactions(
        db: AsyncSession,
        user_id: UUID,
        limit: int = 100,
    ) -> List[AIInteraction]:
        result = await db.execute(
            select(AIInteraction)
            .where(AIInteraction.user_id == user_id)
            .order_by(AIInteraction.created_at.desc())
            .limit(limit)
        )
        return list(result.scalars().all())

    @staticmethod
    async def update_interaction(
        db: AsyncSession,
        interaction_id: UUID,
        user_id: UUID,
        response: Optional[str] = None,
        provider: Optional[str] = None,
        model: Optional[str] = None,
        metadata: Optional[dict] = None,
    ) -> Optional[AIInteraction]:
        interaction = await AIInteractionService.get_interaction(
            db, interaction_id, user_id
        )

        if interaction is None:
            return None

        if response is not None:
            interaction.response = response

        if provider is not None:
            interaction.provider = provider

        if model is not None:
            interaction.model = model

        if metadata is not None:
            interaction.metadata_json = metadata

        await db.commit()
        await db.refresh(interaction)

        return interaction

    @staticmethod
    async def delete_interaction(
        db: AsyncSession,
        interaction_id: UUID,
        user_id: UUID,
    ) -> bool:
        interaction = await AIInteractionService.get_interaction(
            db, interaction_id, user_id
        )

        if interaction is None:
            return False

        await db.delete(interaction)
        await db.commit()

        return True
