"""
Workflow CRUD API — create, read, update, delete workflows.
"""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db, get_current_user
from app.models.database import User, Workflow
from app.schemas.pydantic_models import (
    WorkflowCreate, WorkflowUpdate, WorkflowResponse,
    WorkflowListResponse, MessageResponse,
)

router = APIRouter(prefix="/workflows", tags=["Workflows"])


# ─── Pre-built Workflow Templates ────────────────────────────────────────────

WORKFLOW_TEMPLATES = [
    {
        "name": "Research & Summarize",
        "description": "Research a topic online and produce a comprehensive summary.",
        "graph_json": {
            "nodes": [
                {"id": "trigger-1", "type": "trigger", "data": {"label": "Start", "config": {"trigger_type": "manual"}}, "position": {"x": 250, "y": 0}},
                {"id": "agent-1", "type": "agent", "data": {"label": "ResearchAgent", "config": {"agent_type": "research", "model": "gpt-4"}}, "position": {"x": 250, "y": 120}},
                {"id": "output-1", "type": "output", "data": {"label": "Summary Output", "config": {"format": "markdown"}}, "position": {"x": 250, "y": 240}},
            ],
            "edges": [
                {"id": "e1", "source": "trigger-1", "target": "agent-1"},
                {"id": "e2", "source": "agent-1", "target": "output-1"},
            ],
        },
    },
    {
        "name": "Data Analysis Pipeline",
        "description": "Process CSV/JSON data, analyze patterns, and generate a report.",
        "graph_json": {
            "nodes": [
                {"id": "trigger-1", "type": "trigger", "data": {"label": "Upload Data", "config": {"trigger_type": "file_upload"}}, "position": {"x": 250, "y": 0}},
                {"id": "agent-1", "type": "agent", "data": {"label": "DataProcessingAgent", "config": {"agent_type": "data_processing"}}, "position": {"x": 250, "y": 120}},
                {"id": "agent-2", "type": "agent", "data": {"label": "CodeAgent", "config": {"agent_type": "code"}}, "position": {"x": 250, "y": 240}},
                {"id": "output-1", "type": "output", "data": {"label": "Report", "config": {"format": "pdf"}}, "position": {"x": 250, "y": 360}},
            ],
            "edges": [
                {"id": "e1", "source": "trigger-1", "target": "agent-1"},
                {"id": "e2", "source": "agent-1", "target": "agent-2"},
                {"id": "e3", "source": "agent-2", "target": "output-1"},
            ],
        },
    },
    {
        "name": "Email Automation",
        "description": "Research a topic, draft an email, and send it automatically.",
        "graph_json": {
            "nodes": [
                {"id": "trigger-1", "type": "trigger", "data": {"label": "Start", "config": {"trigger_type": "manual"}}, "position": {"x": 250, "y": 0}},
                {"id": "agent-1", "type": "agent", "data": {"label": "ResearchAgent", "config": {"agent_type": "research"}}, "position": {"x": 100, "y": 120}},
                {"id": "agent-2", "type": "agent", "data": {"label": "EmailAgent", "config": {"agent_type": "email"}}, "position": {"x": 400, "y": 120}},
                {"id": "output-1", "type": "output", "data": {"label": "Confirmation", "config": {"format": "text"}}, "position": {"x": 250, "y": 240}},
            ],
            "edges": [
                {"id": "e1", "source": "trigger-1", "target": "agent-1"},
                {"id": "e2", "source": "agent-1", "target": "agent-2"},
                {"id": "e3", "source": "agent-2", "target": "output-1"},
            ],
        },
    },
    {
        "name": "Multi-Agent Coordinator",
        "description": "A coordinator agent that delegates tasks to specialized sub-agents.",
        "graph_json": {
            "nodes": [
                {"id": "trigger-1", "type": "trigger", "data": {"label": "User Input", "config": {"trigger_type": "manual"}}, "position": {"x": 300, "y": 0}},
                {"id": "agent-coord", "type": "agent", "data": {"label": "CoordinatorAgent", "config": {"agent_type": "coordinator"}}, "position": {"x": 300, "y": 120}},
                {"id": "agent-research", "type": "agent", "data": {"label": "ResearchAgent", "config": {"agent_type": "research"}}, "position": {"x": 100, "y": 260}},
                {"id": "agent-code", "type": "agent", "data": {"label": "CodeAgent", "config": {"agent_type": "code"}}, "position": {"x": 300, "y": 260}},
                {"id": "agent-data", "type": "agent", "data": {"label": "DataAgent", "config": {"agent_type": "data_processing"}}, "position": {"x": 500, "y": 260}},
                {"id": "output-1", "type": "output", "data": {"label": "Final Result", "config": {"format": "json"}}, "position": {"x": 300, "y": 400}},
            ],
            "edges": [
                {"id": "e1", "source": "trigger-1", "target": "agent-coord"},
                {"id": "e2", "source": "agent-coord", "target": "agent-research"},
                {"id": "e3", "source": "agent-coord", "target": "agent-code"},
                {"id": "e4", "source": "agent-coord", "target": "agent-data"},
                {"id": "e5", "source": "agent-research", "target": "output-1"},
                {"id": "e6", "source": "agent-code", "target": "output-1"},
                {"id": "e7", "source": "agent-data", "target": "output-1"},
            ],
        },
    },
]


# ─── Endpoints ───────────────────────────────────────────────────────────────

@router.get("/templates", response_model=list[WorkflowResponse])
async def list_templates(db: AsyncSession = Depends(get_db)):
    """List pre-built workflow templates."""
    result = await db.execute(select(Workflow).where(Workflow.is_template == True))
    templates = result.scalars().all()

    # If no templates in DB, return the hardcoded ones
    if not templates:
        return [
            WorkflowResponse(
                id="00000000-0000-0000-0000-000000000000",
                user_id="00000000-0000-0000-0000-000000000000",
                name=t["name"],
                description=t["description"],
                graph_json=t["graph_json"],
                is_template=True,
                created_at="2024-01-01T00:00:00",
                updated_at=None,
            )
            for t in WORKFLOW_TEMPLATES
        ]
    return templates


@router.get("", response_model=WorkflowListResponse)
async def list_workflows(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all workflows for the current user."""
    query = select(Workflow).where(
        and_(Workflow.user_id == current_user.id, Workflow.is_template == False)
    )

    if search:
        query = query.where(Workflow.name.ilike(f"%{search}%"))

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()

    # Fetch paginated results
    query = query.order_by(Workflow.updated_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    workflows = result.scalars().all()

    return WorkflowListResponse(workflows=workflows, total=total)


@router.post("", response_model=WorkflowResponse, status_code=status.HTTP_201_CREATED)
async def create_workflow(
    workflow_data: WorkflowCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new workflow."""
    workflow = Workflow(
        user_id=current_user.id,
        name=workflow_data.name,
        description=workflow_data.description,
        graph_json=workflow_data.graph_json,
    )
    db.add(workflow)
    await db.commit()
    await db.refresh(workflow)
    return workflow


@router.get("/{workflow_id}", response_model=WorkflowResponse)
async def get_workflow(
    workflow_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single workflow by ID."""
    result = await db.execute(
        select(Workflow).where(
            and_(Workflow.id == workflow_id, Workflow.user_id == current_user.id)
        )
    )
    workflow = result.scalar_one_or_none()

    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")
    return workflow


@router.put("/{workflow_id}", response_model=WorkflowResponse)
async def update_workflow(
    workflow_id: UUID,
    workflow_data: WorkflowUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an existing workflow."""
    result = await db.execute(
        select(Workflow).where(
            and_(Workflow.id == workflow_id, Workflow.user_id == current_user.id)
        )
    )
    workflow = result.scalar_one_or_none()

    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    # Update only provided fields
    update_data = workflow_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(workflow, field, value)

    await db.commit()
    await db.refresh(workflow)
    return workflow


@router.delete("/{workflow_id}", response_model=MessageResponse)
async def delete_workflow(
    workflow_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a workflow."""
    result = await db.execute(
        select(Workflow).where(
            and_(Workflow.id == workflow_id, Workflow.user_id == current_user.id)
        )
    )
    workflow = result.scalar_one_or_none()

    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    await db.delete(workflow)
    await db.commit()
    return MessageResponse(message="Workflow deleted successfully")
