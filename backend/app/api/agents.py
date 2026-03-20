"""
Agents API — list agents, get agent config, list tools.
"""
from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.database import User
from app.schemas.pydantic_models import AgentConfig, AgentListResponse, ToolInfo, ToolListResponse

router = APIRouter(prefix="/agents", tags=["Agents"])


# ─── Agent Definitions ──────────────────────────────────────────────────────

AVAILABLE_AGENTS = [
    AgentConfig(
        name="ResearchAgent",
        description="Searches the web, gathers information, and produces comprehensive research summaries.",
        system_prompt="You are a research specialist. Use web search tools to find relevant information and synthesize it into clear, well-structured summaries.",
        tools=["web_search", "news_api", "http_request"],
        model="gpt-4",
    ),
    AgentConfig(
        name="DataProcessingAgent",
        description="Analyzes CSV, JSON, and structured data to extract patterns, statistics, and insights.",
        system_prompt="You are a data analysis expert. Process structured data files, compute statistics, identify patterns, and generate analytical reports.",
        tools=["file_reader", "calculator", "python_repl"],
        model="gpt-4",
    ),
    AgentConfig(
        name="EmailAgent",
        description="Drafts professional emails based on context and can send them via SMTP.",
        system_prompt="You are an email communication specialist. Draft clear, professional emails based on the given context and instructions.",
        tools=["email_sender"],
        model="gpt-4",
    ),
    AgentConfig(
        name="CodeAgent",
        description="Writes, reviews, and executes Python code snippets for data processing and automation tasks.",
        system_prompt="You are an expert Python programmer. Write clean, efficient code to solve problems. Always include error handling and comments.",
        tools=["python_repl", "calculator", "file_reader"],
        model="gpt-4",
    ),
    AgentConfig(
        name="CoordinatorAgent",
        description="Orchestrates multiple sub-agents to complete complex multi-step workflows.",
        system_prompt="You are a workflow coordinator. Break down complex tasks into subtasks, delegate them to specialized agents, and synthesize their outputs into a final result.",
        tools=["web_search", "calculator", "python_repl", "file_reader"],
        model="gpt-4",
    ),
]


# ─── Tool Definitions ───────────────────────────────────────────────────────

AVAILABLE_TOOLS = [
    ToolInfo(name="web_search", description="Search the web using Tavily or SerpAPI for real-time information.", category="Search"),
    ToolInfo(name="calculator", description="Perform mathematical calculations and expressions.", category="Utility"),
    ToolInfo(name="python_repl", description="Execute Python code in a sandboxed environment.", category="Code"),
    ToolInfo(name="file_reader", description="Read and parse PDF, CSV, TXT, and JSON files.", category="File I/O"),
    ToolInfo(name="http_request", description="Make HTTP GET/POST requests to any REST API endpoint.", category="Network"),
    ToolInfo(name="email_sender", description="Send emails via SMTP with subject, body, and attachments.", category="Communication"),
    ToolInfo(name="db_query", description="Execute SQL queries on connected user databases.", category="Database"),
    ToolInfo(name="weather_api", description="Get current weather and forecasts for any location.", category="API"),
    ToolInfo(name="news_api", description="Fetch latest news articles by topic or keyword.", category="API"),
]


# ─── Endpoints ───────────────────────────────────────────────────────────────

@router.get("", response_model=AgentListResponse)
async def list_agents(current_user: User = Depends(get_current_user)):
    """List all available agent types and their configurations."""
    return AgentListResponse(agents=AVAILABLE_AGENTS)


@router.get("/{agent_name}", response_model=AgentConfig)
async def get_agent(agent_name: str, current_user: User = Depends(get_current_user)):
    """Get a specific agent's configuration."""
    for agent in AVAILABLE_AGENTS:
        if agent.name.lower() == agent_name.lower():
            return agent
    from fastapi import HTTPException
    raise HTTPException(status_code=404, detail=f"Agent '{agent_name}' not found")


@router.get("/tools/list", response_model=ToolListResponse)
async def list_tools(current_user: User = Depends(get_current_user)):
    """List all available tools that agents can use."""
    return ToolListResponse(tools=AVAILABLE_TOOLS)
