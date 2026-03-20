"""
Base agent class — foundation for all specialized agents.
"""
import asyncio
from typing import Any, Dict, List, Optional, Callable
from datetime import datetime

from langchain.agents import AgentExecutor, create_react_agent
from langchain.memory import ConversationBufferWindowMemory
from langchain_openai import ChatOpenAI
from langchain.prompts import PromptTemplate

from app.agents.tools_registry import get_tools_by_names
from app.config import settings


# ─── ReAct Prompt Template ──────────────────────────────────────────────────

REACT_PROMPT = PromptTemplate.from_template("""
{system_prompt}

You have access to the following tools:

{tools}

Use the following format:

Question: the input question you must answer
Thought: you should always think about what to do
Action: the action to take, should be one of [{tool_names}]
Action Input: the input to the action
Observation: the result of the action
... (this Thought/Action/Action Input/Observation can repeat N times)
Thought: I now know the final answer
Final Answer: the final answer to the original input question

Begin!

Question: {input}
Thought:{agent_scratchpad}
""")


class BaseAgent:
    """Base class for all agents in the workflow platform."""

    def __init__(
        self,
        name: str,
        system_prompt: str,
        tool_names: List[str],
        model: str = "gpt-4",
        max_iterations: int = 10,
        verbose: bool = True,
    ):
        self.name = name
        self.system_prompt = system_prompt
        self.tool_names = tool_names
        self.model = model
        self.max_iterations = max_iterations
        self.verbose = verbose
        self.execution_log: List[Dict[str, Any]] = []
        self._step_callback: Optional[Callable] = None

    def set_step_callback(self, callback: Callable):
        """Set a callback function to be called after each agent step."""
        self._step_callback = callback

    def _create_llm(self) -> ChatOpenAI:
        """Create the LLM instance."""
        return ChatOpenAI(
            model=self.model,
            temperature=0.1,
            api_key=settings.OPENAI_API_KEY or "sk-mock-key",
            max_tokens=2000,
        )

    def _create_executor(self) -> AgentExecutor:
        """Create the LangChain agent executor."""
        llm = self._create_llm()
        tools = get_tools_by_names(self.tool_names)

        prompt = REACT_PROMPT.partial(system_prompt=self.system_prompt)

        agent = create_react_agent(llm=llm, tools=tools, prompt=prompt)

        memory = ConversationBufferWindowMemory(
            memory_key="chat_history",
            return_messages=True,
            k=5,
        )

        return AgentExecutor(
            agent=agent,
            tools=tools,
            memory=memory,
            max_iterations=self.max_iterations,
            verbose=self.verbose,
            return_intermediate_steps=True,
            handle_parsing_errors=True,
        )

    async def execute(self, input_text: str) -> Dict[str, Any]:
        """Execute the agent with the given input."""
        self.execution_log = []
        start_time = datetime.utcnow()

        try:
            executor = self._create_executor()

            # Run in thread pool since LangChain is not fully async
            result = await asyncio.to_thread(
                executor.invoke, {"input": input_text}
            )

            # Parse intermediate steps for logging
            for step_idx, (action, observation) in enumerate(result.get("intermediate_steps", [])):
                step_log = {
                    "step": step_idx + 1,
                    "agent_name": self.name,
                    "tool_used": action.tool,
                    "input_text": action.tool_input,
                    "output_text": str(observation),
                    "thinking": action.log if hasattr(action, "log") else "",
                    "timestamp": datetime.utcnow().isoformat(),
                }
                self.execution_log.append(step_log)

                if self._step_callback:
                    await self._step_callback(step_log)

            end_time = datetime.utcnow()
            duration_ms = (end_time - start_time).total_seconds() * 1000

            return {
                "success": True,
                "output": result.get("output", ""),
                "steps": self.execution_log,
                "duration_ms": duration_ms,
            }

        except Exception as e:
            end_time = datetime.utcnow()
            duration_ms = (end_time - start_time).total_seconds() * 1000

            return {
                "success": False,
                "output": f"Agent execution failed: {str(e)}",
                "steps": self.execution_log,
                "duration_ms": duration_ms,
                "error": str(e),
            }


# ─── Specialized Agent Factories ────────────────────────────────────────────

def create_research_agent() -> BaseAgent:
    return BaseAgent(
        name="ResearchAgent",
        system_prompt="You are a research specialist. Use web search tools to find relevant information and synthesize it into clear, well-structured summaries with citations.",
        tool_names=["web_search", "news_api", "http_request"],
    )


def create_data_processing_agent() -> BaseAgent:
    return BaseAgent(
        name="DataProcessingAgent",
        system_prompt="You are a data analysis expert. Process structured data files, compute statistics, identify patterns, and generate analytical reports.",
        tool_names=["file_reader", "calculator", "python_repl"],
    )


def create_email_agent() -> BaseAgent:
    return BaseAgent(
        name="EmailAgent",
        system_prompt="You are an email communication specialist. Draft clear, professional emails based on the given context and instructions.",
        tool_names=["email_sender"],
    )


def create_code_agent() -> BaseAgent:
    return BaseAgent(
        name="CodeAgent",
        system_prompt="You are an expert Python programmer. Write clean, efficient code to solve problems. Always include error handling and comments.",
        tool_names=["python_repl", "calculator", "file_reader"],
    )


def create_coordinator_agent() -> BaseAgent:
    return BaseAgent(
        name="CoordinatorAgent",
        system_prompt="You are a workflow coordinator. Break down complex tasks into subtasks, analyze the requirements, and produce a structured plan of action with results.",
        tool_names=["web_search", "calculator", "python_repl", "file_reader"],
        max_iterations=15,
    )


# Agent type mapping
AGENT_FACTORY = {
    "research": create_research_agent,
    "data_processing": create_data_processing_agent,
    "email": create_email_agent,
    "code": create_code_agent,
    "coordinator": create_coordinator_agent,
}


def get_agent(agent_type: str) -> BaseAgent:
    """Get an agent instance by type name."""
    factory = AGENT_FACTORY.get(agent_type)
    if not factory:
        raise ValueError(f"Unknown agent type: {agent_type}")
    return factory()
