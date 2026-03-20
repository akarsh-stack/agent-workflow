"""
Execution API — trigger, list, get detail, and analytics endpoints.
"""
from datetime import datetime, timedelta
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, and_, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_db, get_current_user
from app.models.database import User, Workflow, Execution, ExecutionLog, ExecutionStatus
from app.schemas.pydantic_models import (
    ExecutionCreate, ExecutionResponse, ExecutionListResponse,
    ExecutionDetailResponse, ExecutionLogResponse,
    DashboardMetrics, DashboardResponse, RecentExecution, MessageResponse,
)

router = APIRouter(prefix="/executions", tags=["Executions"])


@router.post("", response_model=ExecutionResponse, status_code=status.HTTP_201_CREATED)
async def create_execution(
    execution_data: ExecutionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Trigger a new workflow execution."""
    # Verify workflow exists and belongs to user
    result = await db.execute(
        select(Workflow).where(
            and_(Workflow.id == execution_data.workflow_id, Workflow.user_id == current_user.id)
        )
    )
    workflow = result.scalar_one_or_none()
    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    # Create execution record
    execution = Execution(
        workflow_id=workflow.id,
        user_id=current_user.id,
        status=ExecutionStatus.QUEUED.value,
    )
    db.add(execution)
    await db.commit()
    await db.refresh(execution)

    # TODO: Dispatch Celery task to execute the workflow
    # from app.tasks.celery_tasks import execute_workflow
    # execute_workflow.delay(str(execution.id))

    return execution


@router.get("", response_model=ExecutionListResponse)
async def list_executions(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    workflow_id: Optional[UUID] = None,
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List executions for the current user with optional filters."""
    query = select(Execution).where(Execution.user_id == current_user.id)

    if workflow_id:
        query = query.where(Execution.workflow_id == workflow_id)
    if status_filter:
        query = query.where(Execution.status == status_filter)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()

    # Fetch paginated
    query = query.order_by(Execution.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    executions = result.scalars().all()

    return ExecutionListResponse(executions=executions, total=total)


@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get dashboard metrics and recent executions."""
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())

    user_filter = Execution.user_id == current_user.id

    # Total workflows
    wf_count = await db.execute(
        select(func.count()).select_from(
            select(Workflow).where(Workflow.user_id == current_user.id).subquery()
        )
    )
    total_workflows = wf_count.scalar() or 0

    # Total executions
    exec_count = await db.execute(
        select(func.count()).select_from(
            select(Execution).where(user_filter).subquery()
        )
    )
    total_executions = exec_count.scalar() or 0

    # Executions today
    today_count = await db.execute(
        select(func.count()).select_from(
            select(Execution).where(
                and_(user_filter, Execution.created_at >= today_start)
            ).subquery()
        )
    )
    executions_today = today_count.scalar() or 0

    # Executions this week
    week_count = await db.execute(
        select(func.count()).select_from(
            select(Execution).where(
                and_(user_filter, Execution.created_at >= week_start)
            ).subquery()
        )
    )
    executions_this_week = week_count.scalar() or 0

    # Success rate
    if total_executions > 0:
        completed_count = await db.execute(
            select(func.count()).select_from(
                select(Execution).where(
                    and_(user_filter, Execution.status == ExecutionStatus.COMPLETED.value)
                ).subquery()
            )
        )
        success_rate = (completed_count.scalar() or 0) / total_executions * 100
    else:
        success_rate = 0.0

    # Average execution time
    avg_time = await db.execute(
        select(func.avg(Execution.execution_time_ms)).where(
            and_(user_filter, Execution.execution_time_ms.isnot(None))
        )
    )
    avg_execution_time_ms = avg_time.scalar() or 0.0

    # Active sessions (running executions)
    active_count = await db.execute(
        select(func.count()).select_from(
            select(Execution).where(
                and_(user_filter, Execution.status == ExecutionStatus.RUNNING.value)
            ).subquery()
        )
    )
    active_sessions = active_count.scalar() or 0

    # Recent executions (last 10)
    recent_query = (
        select(Execution, Workflow.name.label("workflow_name"))
        .join(Workflow, Execution.workflow_id == Workflow.id)
        .where(user_filter)
        .order_by(Execution.created_at.desc())
        .limit(10)
    )
    recent_result = await db.execute(recent_query)
    recent_rows = recent_result.all()

    recent_executions = [
        RecentExecution(
            id=row.Execution.id,
            workflow_name=row.workflow_name,
            status=row.Execution.status,
            started_at=row.Execution.started_at,
            duration_ms=row.Execution.execution_time_ms,
        )
        for row in recent_rows
    ]

    return DashboardResponse(
        metrics=DashboardMetrics(
            total_workflows=total_workflows,
            total_executions=total_executions,
            executions_today=executions_today,
            executions_this_week=executions_this_week,
            success_rate=round(success_rate, 1),
            avg_execution_time_ms=round(avg_execution_time_ms, 1),
            active_sessions=active_sessions,
        ),
        recent_executions=recent_executions,
    )


@router.get("/{execution_id}", response_model=ExecutionDetailResponse)
async def get_execution_detail(
    execution_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get execution detail with all logs."""
    result = await db.execute(
        select(Execution)
        .options(selectinload(Execution.logs))
        .where(and_(Execution.id == execution_id, Execution.user_id == current_user.id))
    )
    execution = result.scalar_one_or_none()

    if not execution:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Execution not found")

    return ExecutionDetailResponse(
        execution=execution,
        logs=execution.logs,
    )


@router.post("/{execution_id}/cancel", response_model=MessageResponse)
async def cancel_execution(
    execution_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a running or queued execution."""
    result = await db.execute(
        select(Execution).where(
            and_(Execution.id == execution_id, Execution.user_id == current_user.id)
        )
    )
    execution = result.scalar_one_or_none()

    if not execution:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Execution not found")

    if execution.status not in (ExecutionStatus.QUEUED.value, ExecutionStatus.RUNNING.value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel execution with status: {execution.status}",
        )

    execution.status = ExecutionStatus.CANCELLED.value
    execution.completed_at = datetime.utcnow()
    await db.commit()

    # TODO: Revoke Celery task if running

    return MessageResponse(message="Execution cancelled successfully")
