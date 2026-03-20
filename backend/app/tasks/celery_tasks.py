"""
Celery task definitions for background workflow execution.
"""
import json
from datetime import datetime
from uuid import UUID

from celery import Celery
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings

# ─── Celery App Configuration ───────────────────────────────────────────────

celery_app = Celery(
    "awp_tasks",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    result_expires=3600,
    task_soft_time_limit=300,  # 5 min soft limit
    task_time_limit=600,  # 10 min hard limit
)


# ─── Tasks ──────────────────────────────────────────────────────────────────

@celery_app.task(bind=True, name="execute_workflow")
def execute_workflow(self, execution_id: str):
    """
    Execute a workflow by running its agent graph.
    This runs in a Celery worker process.
    """
    import asyncio

    async def _run():
        # Late imports to avoid circular dependencies
        from app.models.database import async_session_factory, Execution, ExecutionLog, Workflow, ExecutionStatus
        from app.agents.base_agent import get_agent
        from app.memory.redis_memory import redis_memory

        async with async_session_factory() as db:
            # Get execution record
            result = await db.execute(
                select(Execution).where(Execution.id == execution_id)
            )
            execution = result.scalar_one_or_none()
            if not execution:
                return {"error": "Execution not found"}

            # Get workflow
            wf_result = await db.execute(
                select(Workflow).where(Workflow.id == execution.workflow_id)
            )
            workflow = wf_result.scalar_one_or_none()
            if not workflow:
                execution.status = ExecutionStatus.FAILED.value
                execution.error_message = "Workflow not found"
                await db.commit()
                return {"error": "Workflow not found"}

            # Update status to running
            execution.status = ExecutionStatus.RUNNING.value
            execution.started_at = datetime.utcnow()
            await db.commit()

            # Publish event
            await redis_memory.publish_execution_event(
                f"execution:{execution_id}",
                {
                    "type": "status_change",
                    "status": "running",
                    "execution_id": execution_id,
                    "timestamp": datetime.utcnow().isoformat(),
                },
            )

            try:
                graph_json = workflow.graph_json or {}
                nodes = graph_json.get("nodes", [])
                edges = graph_json.get("edges", [])

                # Simple sequential execution of agent nodes
                step_counter = 0
                all_outputs = []
                current_input = "Execute the workflow as instructed."

                # Find agent nodes (skip triggers, conditions, outputs for now)
                agent_nodes = [n for n in nodes if n.get("type") == "agent"]

                for node in agent_nodes:
                    node_data = node.get("data", {})
                    config = node_data.get("config", {})
                    agent_type = config.get("agent_type", "research")

                    step_counter += 1
                    agent = get_agent(agent_type)

                    # Set up real-time logging callback
                    async def step_callback(step_log):
                        await redis_memory.publish_execution_event(
                            f"execution:{execution_id}",
                            {
                                "type": "agent_step",
                                "execution_id": execution_id,
                                **step_log,
                            },
                        )

                    agent.set_step_callback(step_callback)

                    # Execute agent
                    result_data = await agent.execute(current_input)

                    # Log the step
                    log_entry = ExecutionLog(
                        execution_id=UUID(execution_id),
                        agent_name=agent.name,
                        step=step_counter,
                        input_text=current_input[:2000],
                        output_text=result_data.get("output", "")[:5000],
                        tool_used=", ".join(s.get("tool_used", "") for s in result_data.get("steps", [])),
                        thinking=json.dumps(result_data.get("steps", []))[:5000],
                        duration_ms=result_data.get("duration_ms", 0),
                    )
                    db.add(log_entry)
                    await db.flush()

                    all_outputs.append({
                        "agent": agent.name,
                        "output": result_data.get("output", ""),
                        "success": result_data.get("success", False),
                    })

                    # Chain output as next input
                    current_input = result_data.get("output", current_input)

                # Mark execution as completed
                execution.status = ExecutionStatus.COMPLETED.value
                execution.completed_at = datetime.utcnow()
                execution.execution_time_ms = (
                    execution.completed_at - execution.started_at
                ).total_seconds() * 1000
                execution.result_json = {
                    "outputs": all_outputs,
                    "total_steps": step_counter,
                }
                await db.commit()

                # Publish completion event
                await redis_memory.publish_execution_event(
                    f"execution:{execution_id}",
                    {
                        "type": "status_change",
                        "status": "completed",
                        "execution_id": execution_id,
                        "result": execution.result_json,
                        "timestamp": datetime.utcnow().isoformat(),
                    },
                )

                return execution.result_json

            except Exception as e:
                execution.status = ExecutionStatus.FAILED.value
                execution.completed_at = datetime.utcnow()
                execution.error_message = str(e)
                if execution.started_at:
                    execution.execution_time_ms = (
                        execution.completed_at - execution.started_at
                    ).total_seconds() * 1000
                await db.commit()

                await redis_memory.publish_execution_event(
                    f"execution:{execution_id}",
                    {
                        "type": "status_change",
                        "status": "failed",
                        "execution_id": execution_id,
                        "error": str(e),
                        "timestamp": datetime.utcnow().isoformat(),
                    },
                )

                return {"error": str(e)}

    # Run the async function
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(_run())
    finally:
        loop.close()
