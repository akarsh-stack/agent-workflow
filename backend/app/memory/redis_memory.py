"""
Redis-based memory system for agent conversations.
"""
import json
from typing import Any, Dict, List, Optional
from datetime import datetime
from uuid import UUID

import redis.asyncio as aioredis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.database import AgentMemory, MemoryType, async_session_factory


class RedisMemory:
    """Short-term memory using Redis for conversation buffering."""

    def __init__(self):
        self._redis: Optional[aioredis.Redis] = None

    async def connect(self):
        """Connect to Redis."""
        self._redis = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )

    async def disconnect(self):
        """Disconnect from Redis."""
        if self._redis:
            await self._redis.close()

    def _session_key(self, user_id: str, session_id: str) -> str:
        return f"memory:{user_id}:{session_id}"

    async def add_message(self, user_id: str, session_id: str, role: str, content: str):
        """Add a message to the conversation buffer."""
        if not self._redis:
            await self.connect()

        key = self._session_key(user_id, session_id)
        message = json.dumps({
            "role": role,
            "content": content,
            "timestamp": datetime.utcnow().isoformat(),
        })

        await self._redis.rpush(key, message)
        # Keep only the last 20 messages (window buffer)
        await self._redis.ltrim(key, -20, -1)
        # Set TTL to 24 hours
        await self._redis.expire(key, 86400)

    async def get_messages(self, user_id: str, session_id: str, limit: int = 10) -> List[Dict]:
        """Get recent messages from the conversation buffer."""
        if not self._redis:
            await self.connect()

        key = self._session_key(user_id, session_id)
        messages = await self._redis.lrange(key, -limit, -1)
        return [json.loads(m) for m in messages]

    async def clear_session(self, user_id: str, session_id: str):
        """Clear a conversation session."""
        if not self._redis:
            await self.connect()

        key = self._session_key(user_id, session_id)
        await self._redis.delete(key)

    async def publish_execution_event(self, channel: str, event: Dict[str, Any]):
        """Publish an execution event via Redis pub/sub."""
        if not self._redis:
            await self.connect()

        await self._redis.publish(channel, json.dumps(event))

    async def subscribe_execution_events(self, channel: str):
        """Subscribe to execution events via Redis pub/sub."""
        if not self._redis:
            await self.connect()

        pubsub = self._redis.pubsub()
        await pubsub.subscribe(channel)
        return pubsub


class LongTermMemory:
    """Long-term memory stored in PostgreSQL."""

    @staticmethod
    async def save(
        user_id: UUID,
        content: str,
        memory_type: str = MemoryType.LONG_TERM.value,
        session_id: Optional[str] = None,
        metadata: Optional[Dict] = None,
    ):
        """Save a memory entry to PostgreSQL."""
        async with async_session_factory() as db:
            memory = AgentMemory(
                user_id=user_id,
                session_id=session_id,
                memory_type=memory_type,
                content=content,
                metadata_=metadata,
            )
            db.add(memory)
            await db.commit()

    @staticmethod
    async def get_by_user(
        user_id: UUID,
        memory_type: Optional[str] = None,
        limit: int = 20,
    ) -> List[AgentMemory]:
        """Retrieve memories for a user."""
        async with async_session_factory() as db:
            query = select(AgentMemory).where(AgentMemory.user_id == user_id)

            if memory_type:
                query = query.where(AgentMemory.memory_type == memory_type)

            query = query.order_by(AgentMemory.created_at.desc()).limit(limit)
            result = await db.execute(query)
            return list(result.scalars().all())

    @staticmethod
    async def search(user_id: UUID, query_text: str, limit: int = 5) -> List[AgentMemory]:
        """Simple text-based memory search (semantic search can be added with embeddings)."""
        async with async_session_factory() as db:
            result = await db.execute(
                select(AgentMemory)
                .where(AgentMemory.user_id == user_id)
                .where(AgentMemory.content.ilike(f"%{query_text}%"))
                .order_by(AgentMemory.created_at.desc())
                .limit(limit)
            )
            return list(result.scalars().all())


# Singleton instance
redis_memory = RedisMemory()
long_term_memory = LongTermMemory()
