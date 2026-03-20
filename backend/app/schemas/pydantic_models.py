"""
Pydantic v2 schemas for API request/response validation.
"""
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List, Any, Dict
from datetime import datetime
from uuid import UUID
from enum import Enum


# ─── Enums ───────────────────────────────────────────────────────────────────

class UserRoleEnum(str, Enum):
    ADMIN = "admin"
    USER = "user"


class ExecutionStatusEnum(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


# ─── Auth Schemas ────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: Optional[str] = Field(None, max_length=255)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: Optional[str]
    role: str
    is_active: bool
    created_at: datetime


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenRefresh(BaseModel):
    refresh_token: str


class TokenPayload(BaseModel):
    sub: str
    exp: int
    type: str = "access"


# ─── Workflow Schemas ────────────────────────────────────────────────────────

class WorkflowCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    graph_json: Dict[str, Any] = Field(default_factory=dict)


class WorkflowUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    graph_json: Optional[Dict[str, Any]] = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    description: Optional[str]
    graph_json: Dict[str, Any]
    is_template: bool
    created_at: datetime
    updated_at: Optional[datetime]


class WorkflowListResponse(BaseModel):
    workflows: List[WorkflowResponse]
    total: int


# ─── Execution Schemas ──────────────────────────────────────────────────────

class ExecutionCreate(BaseModel):
    workflow_id: UUID
    input_data: Optional[Dict[str, Any]] = None


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    workflow_id: UUID
    user_id: UUID
    status: str
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    result_json: Optional[Dict[str, Any]]
    error_message: Optional[str]
    execution_time_ms: Optional[float]
    created_at: datetime


class ExecutionListResponse(BaseModel):
    executions: List[ExecutionResponse]
    total: int


class ExecutionLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    execution_id: UUID
    agent_name: str
    step: int
    input_text: Optional[str]
    output_text: Optional[str]
    tool_used: Optional[str]
    thinking: Optional[str]
    duration_ms: Optional[float]
    timestamp: datetime


class ExecutionDetailResponse(BaseModel):
    execution: ExecutionResponse
    logs: List[ExecutionLogResponse]


# ─── Agent Schemas ───────────────────────────────────────────────────────────

class AgentConfig(BaseModel):
    name: str
    description: str
    system_prompt: str
    tools: List[str]
    model: str = "gpt-4"


class AgentListResponse(BaseModel):
    agents: List[AgentConfig]


class ToolInfo(BaseModel):
    name: str
    description: str
    category: str


class ToolListResponse(BaseModel):
    tools: List[ToolInfo]


# ─── Dashboard / Analytics Schemas ───────────────────────────────────────────

class DashboardMetrics(BaseModel):
    total_workflows: int
    total_executions: int
    executions_today: int
    executions_this_week: int
    success_rate: float
    avg_execution_time_ms: float
    active_sessions: int


class RecentExecution(BaseModel):
    id: UUID
    workflow_name: str
    status: str
    started_at: Optional[datetime]
    duration_ms: Optional[float]


class DashboardResponse(BaseModel):
    metrics: DashboardMetrics
    recent_executions: List[RecentExecution]


# ─── Generic Schemas ─────────────────────────────────────────────────────────

class MessageResponse(BaseModel):
    message: str


class ErrorResponse(BaseModel):
    detail: str
