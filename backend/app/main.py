"""
Agentic Workflow Platform — FastAPI Application Entry Point.

All routers registered, CORS configured, lifespan for DB & Redis init,
WebSocket endpoint for real-time execution streaming.
"""
import json
import asyncio
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.models.database import init_db, close_db
from app.memory.redis_memory import redis_memory
from app.api.deps import get_current_user_ws


# ─── Lifespan ────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Startup
    print("🚀 Starting Agentic Workflow Platform...")
    await init_db()
    await redis_memory.connect()
    print("✅ Database tables created")
    print("✅ Redis connected")
    yield
    # Shutdown
    print("🛑 Shutting down...")
    await redis_memory.disconnect()
    await close_db()
    print("✅ Cleanup complete")


# ─── App ─────────────────────────────────────────────────────────────────────

app = FastAPI(
    title=settings.APP_NAME,
    description="A platform for creating, managing, and monitoring autonomous multi-agent workflow systems.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)


# ─── CORS Middleware ─────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Register Routers ───────────────────────────────────────────────────────

from app.api.auth import router as auth_router
from app.api.workflows import router as workflows_router
from app.api.executions import router as executions_router
from app.api.agents import router as agents_router

app.include_router(auth_router, prefix=settings.API_V1_PREFIX)
app.include_router(workflows_router, prefix=settings.API_V1_PREFIX)
app.include_router(executions_router, prefix=settings.API_V1_PREFIX)
app.include_router(agents_router, prefix=settings.API_V1_PREFIX)


# ─── Health Check ────────────────────────────────────────────────────────────

@app.get("/health", tags=["Health"])
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": "1.0.0",
        "environment": settings.APP_ENV,
    }


# ─── WebSocket — Real-time Execution Streaming ──────────────────────────────

class ConnectionManager:
    """Manage active WebSocket connections per execution."""

    def __init__(self):
        self.active_connections: dict[str, list[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, execution_id: str):
        await websocket.accept()
        if execution_id not in self.active_connections:
            self.active_connections[execution_id] = []
        self.active_connections[execution_id].append(websocket)

    def disconnect(self, websocket: WebSocket, execution_id: str):
        if execution_id in self.active_connections:
            self.active_connections[execution_id].remove(websocket)
            if not self.active_connections[execution_id]:
                del self.active_connections[execution_id]

    async def broadcast(self, execution_id: str, message: dict):
        if execution_id in self.active_connections:
            dead_connections = []
            for ws in self.active_connections[execution_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead_connections.append(ws)
            for ws in dead_connections:
                self.active_connections[execution_id].remove(ws)


ws_manager = ConnectionManager()


@app.websocket("/ws/executions/{execution_id}")
async def websocket_execution_stream(
    websocket: WebSocket,
    execution_id: str,
    token: Optional[str] = Query(None),
):
    """
    WebSocket endpoint for streaming real-time execution logs.
    Connect with: ws://host/ws/executions/{execution_id}?token=JWT_TOKEN
    """
    # Authenticate
    user = await get_current_user_ws(websocket, token)
    if not user:
        return

    await ws_manager.connect(websocket, execution_id)

    try:
        # Subscribe to Redis pub/sub for this execution
        pubsub = await redis_memory.subscribe_execution_events(f"execution:{execution_id}")

        async def listen_redis():
            """Listen for Redis pub/sub messages and forward to WebSocket."""
            try:
                async for message in pubsub.listen():
                    if message["type"] == "message":
                        data = json.loads(message["data"])
                        await ws_manager.broadcast(execution_id, data)

                        # Stop listening if execution is done
                        if data.get("type") == "status_change" and data.get("status") in (
                            "completed", "failed", "cancelled"
                        ):
                            break
            except asyncio.CancelledError:
                pass
            finally:
                await pubsub.unsubscribe(f"execution:{execution_id}")

        # Run Redis listener as background task
        redis_task = asyncio.create_task(listen_redis())

        # Keep connection alive, handle client messages
        while True:
            try:
                data = await websocket.receive_text()
                # Client can send ping/pong or commands
                if data == "ping":
                    await websocket.send_json({"type": "pong"})
            except WebSocketDisconnect:
                break

    except WebSocketDisconnect:
        pass
    finally:
        ws_manager.disconnect(websocket, execution_id)
        if "redis_task" in locals():
            redis_task.cancel()


# ─── Root ────────────────────────────────────────────────────────────────────

@app.get("/", tags=["Root"])
async def root():
    return {
        "message": f"Welcome to {settings.APP_NAME}",
        "docs": "/docs",
        "health": "/health",
    }
