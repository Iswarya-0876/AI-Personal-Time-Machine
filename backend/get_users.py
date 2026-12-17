import asyncio
from sqlalchemy import select
from app.db.session import SessionLocal
from app.domain.user import User

async def main():
    async with SessionLocal() as db:
        result = await db.execute(select(User).limit(5))
        users = result.scalars().all()

        for user in users:
            print(f"{user.id} | {user.email}")

asyncio.run(main())
