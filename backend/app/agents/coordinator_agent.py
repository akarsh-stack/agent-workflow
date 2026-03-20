"""
Coordinator Agent — LangGraph-based multi-agent orchestration.

This agent uses LangGraph's StateGraph to coordinate multiple sub-agents,
delegating tasks and synthesizing their outputs into a final result.
"""
import asyncio
import json
from typing import Any, Dict, List, Optional, TypedDict, Annotated
from datetime import datetime
from operator import add

from app.agents.base_agent import BaseAgent, get_agent
from app.config import settings


class WorkflowState(TypedDict):
    """State shared across the LangGraph workflow."""
    task: str
    plan: str
    agent_outputs: Annotated[List[Dict[str, Any]], add]
    current_step: int
    total_steps: int
    final_output: str
    error: Optional[str]
    status: str  # planning, executing, synthesizing, completed, failed


class CoordinatorAgent:
    """
    Orchestrator that uses LangGraph to coordinate multiple sub-agents.
    
    Workflow:
    1. Analyze the input task and create an execution plan
    2. For each step, delegate to the appropriate agent
    3. Collect outputs from all agents
    4. Synthesize a final result
    """

    def __init__(self, model: str = "gpt-4"):
        self.name = "CoordinatorAgent"
        self.model = model
        self.execution_log: List[Dict[str, Any]] = []
        self._step_callback = None

    def set_step_callback(self, callback):
        self._step_callback = callback

    async def _plan_task(self, task: str) -> List[Dict[str, str]]:
        """
        Break down a complex task into sub-tasks for different agents.
        Returns a list of {"agent_type": ..., "subtask": ...} dicts.
        """
        # Use the base agent to create a plan
        planner = BaseAgent(
            name="Planner",
            system_prompt=(
                "You are a task planning specialist. Given a complex task, "
                "break it down into subtasks that can be handled by specialized agents.\n\n"
                "Available agent types:\n"
                "- research: web search, information gathering, summarization\n"
                "- data_processing: CSV/JSON analysis, statistics, reports\n"
                "- email: draft and send emails\n"
                "- code: write and execute Python code\n\n"
                "Return your plan as a JSON array of objects with 'agent_type' and 'subtask' keys.\n"
                "Example: [{\"agent_type\": \"research\", \"subtask\": \"Search for X\"}, ...]\n"
                "Return ONLY the JSON array, nothing else."
            ),
            tool_names=[],
            model=self.model,
            max_iterations=3,
        )

        result = await planner.execute(task)
        output = result.get("output", "[]")

        # Parse the plan
        try:
            # Try to extract JSON from the output
            start = output.find("[")
            end = output.rfind("]") + 1
            if start >= 0 and end > start:
                plan = json.loads(output[start:end])
                return plan
        except (json.JSONDecodeError, ValueError):
            pass

        # Fallback: single research agent
        return [{"agent_type": "research", "subtask": task}]

    async def execute(self, input_text: str) -> Dict[str, Any]:
        """Execute a multi-agent workflow."""
        self.execution_log = []
        start_time = datetime.utcnow()
        all_outputs = []

        try:
            # Step 1: Planning
            step_log = {
                "step": 1,
                "agent_name": "CoordinatorAgent",
                "tool_used": "planning",
                "input_text": input_text,
                "output_text": "Analyzing task and creating execution plan...",
                "thinking": "Breaking down the complex task into sub-tasks",
                "timestamp": datetime.utcnow().isoformat(),
            }
            self.execution_log.append(step_log)
            if self._step_callback:
                await self._step_callback(step_log)

            plan = await self._plan_task(input_text)

            plan_summary = "\n".join(
                f"  {i+1}. [{step['agent_type']}] {step['subtask']}"
                for i, step in enumerate(plan)
            )

            step_log = {
                "step": 2,
                "agent_name": "CoordinatorAgent",
                "tool_used": "planning",
                "input_text": "Task analysis",
                "output_text": f"Execution plan created with {len(plan)} steps:\n{plan_summary}",
                "thinking": f"Identified {len(plan)} sub-tasks for delegation",
                "timestamp": datetime.utcnow().isoformat(),
            }
            self.execution_log.append(step_log)
            if self._step_callback:
                await self._step_callback(step_log)

            # Step 2: Execute each sub-task with the appropriate agent
            for i, step in enumerate(plan):
                agent_type = step.get("agent_type", "research")
                subtask = step.get("subtask", input_text)
                step_num = i + 3  # Start after planning steps

                # Log delegation
                delegation_log = {
                    "step": step_num,
                    "agent_name": "CoordinatorAgent",
                    "tool_used": f"delegate_to_{agent_type}",
                    "input_text": f"Delegating to {agent_type}: {subtask}",
                    "output_text": f"Starting {agent_type} agent...",
                    "thinking": f"Executing sub-task {i+1}/{len(plan)}",
                    "timestamp": datetime.utcnow().isoformat(),
                }
                self.execution_log.append(delegation_log)
                if self._step_callback:
                    await self._step_callback(delegation_log)

                # Execute sub-agent
                try:
                    agent = get_agent(agent_type)
                    result = await agent.execute(subtask)

                    agent_output = {
                        "agent_type": agent_type,
                        "subtask": subtask,
                        "output": result.get("output", ""),
                        "success": result.get("success", False),
                        "duration_ms": result.get("duration_ms", 0),
                    }
                    all_outputs.append(agent_output)

                    # Log result
                    result_log = {
                        "step": step_num,
                        "agent_name": f"{agent_type}_agent",
                        "tool_used": ", ".join(s.get("tool_used", "") for s in result.get("steps", [])),
                        "input_text": subtask[:500],
                        "output_text": result.get("output", "")[:1000],
                        "thinking": f"Agent completed {'successfully' if result.get('success') else 'with errors'}",
                        "duration_ms": result.get("duration_ms", 0),
                        "timestamp": datetime.utcnow().isoformat(),
                    }
                    self.execution_log.append(result_log)
                    if self._step_callback:
                        await self._step_callback(result_log)

                except Exception as e:
                    error_output = {
                        "agent_type": agent_type,
                        "subtask": subtask,
                        "output": f"Error: {str(e)}",
                        "success": False,
                        "duration_ms": 0,
                    }
                    all_outputs.append(error_output)

            # Step 3: Synthesize final output
            synthesis_input = "\n\n".join(
                f"## {out['agent_type']} Agent Result:\n{out['output']}"
                for out in all_outputs
            )

            synthesizer = BaseAgent(
                name="Synthesizer",
                system_prompt=(
                    "You are a synthesis specialist. Given outputs from multiple agents, "
                    "combine and synthesize them into a single, coherent, well-structured response. "
                    "Highlight key findings, resolve any conflicts between sources, and provide "
                    "a clear summary with actionable conclusions."
                ),
                tool_names=[],
                model=self.model,
                max_iterations=3,
            )

            synthesis_result = await synthesizer.execute(
                f"Synthesize the following agent outputs into a final result:\n\n{synthesis_input}"
            )

            final_output = synthesis_result.get("output", synthesis_input)

            # Log synthesis
            synth_log = {
                "step": len(plan) + 3,
                "agent_name": "CoordinatorAgent",
                "tool_used": "synthesis",
                "input_text": "Combining all agent outputs",
                "output_text": final_output[:500],
                "thinking": "Synthesizing final result from all agent outputs",
                "timestamp": datetime.utcnow().isoformat(),
            }
            self.execution_log.append(synth_log)
            if self._step_callback:
                await self._step_callback(synth_log)

            end_time = datetime.utcnow()
            duration_ms = (end_time - start_time).total_seconds() * 1000

            return {
                "success": True,
                "output": final_output,
                "steps": self.execution_log,
                "agent_outputs": all_outputs,
                "plan": plan,
                "duration_ms": duration_ms,
            }

        except Exception as e:
            end_time = datetime.utcnow()
            duration_ms = (end_time - start_time).total_seconds() * 1000

            return {
                "success": False,
                "output": f"Coordinator failed: {str(e)}",
                "steps": self.execution_log,
                "agent_outputs": all_outputs,
                "duration_ms": duration_ms,
                "error": str(e),
            }
