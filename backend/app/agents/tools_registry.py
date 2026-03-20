"""
Tools registry — LangChain Tool instances for agent use.
"""
from typing import Dict, Optional
from langchain.tools import Tool
import httpx
import json
import io
import csv


# ─── Tool Implementations ───────────────────────────────────────────────────

def web_search_tool(query: str) -> str:
    """Search the web for information. Requires TAVILY_API_KEY."""
    try:
        from tavily import TavilyClient
        from app.config import settings
        if not settings.TAVILY_API_KEY:
            return f"[Mock Search Result] Results for '{query}': This is a mock result. Set TAVILY_API_KEY for real search."
        client = TavilyClient(api_key=settings.TAVILY_API_KEY)
        result = client.search(query, max_results=5)
        return json.dumps(result.get("results", []), indent=2)
    except ImportError:
        return f"[Mock Search Result] Results for '{query}': Tavily not installed."
    except Exception as e:
        return f"Search error: {str(e)}"


def calculator_tool(expression: str) -> str:
    """Evaluate a mathematical expression safely."""
    try:
        # Safe evaluation of math expressions
        allowed_names = {
            "abs": abs, "round": round, "min": min, "max": max,
            "sum": sum, "pow": pow, "len": len,
        }
        import math
        for name in dir(math):
            if not name.startswith("_"):
                allowed_names[name] = getattr(math, name)
        result = eval(expression, {"__builtins__": {}}, allowed_names)
        return str(result)
    except Exception as e:
        return f"Calculation error: {str(e)}"


def python_repl_tool(code: str) -> str:
    """Execute Python code in a restricted sandbox."""
    try:
        import sys
        old_stdout = sys.stdout
        sys.stdout = buffer = io.StringIO()

        # Restricted globals
        restricted_globals = {
            "__builtins__": {
                "print": print,
                "range": range,
                "len": len,
                "str": str,
                "int": int,
                "float": float,
                "list": list,
                "dict": dict,
                "tuple": tuple,
                "set": set,
                "bool": bool,
                "type": type,
                "sorted": sorted,
                "enumerate": enumerate,
                "zip": zip,
                "map": map,
                "filter": filter,
                "sum": sum,
                "min": min,
                "max": max,
                "abs": abs,
                "round": round,
                "isinstance": isinstance,
            }
        }

        exec(code, restricted_globals)
        sys.stdout = old_stdout
        output = buffer.getvalue()
        return output if output else "Code executed successfully (no output)."
    except Exception as e:
        sys.stdout = old_stdout  # type: ignore
        return f"Execution error: {str(e)}"


def file_reader_tool(file_path: str) -> str:
    """Read and parse a file (CSV, TXT, JSON)."""
    try:
        if file_path.endswith(".csv"):
            with open(file_path, "r") as f:
                reader = csv.reader(f)
                rows = list(reader)
                return json.dumps(rows[:50])  # Limit to 50 rows
        elif file_path.endswith(".json"):
            with open(file_path, "r") as f:
                data = json.load(f)
                return json.dumps(data, indent=2)[:5000]
        else:
            with open(file_path, "r") as f:
                return f.read()[:5000]
    except Exception as e:
        return f"File read error: {str(e)}"


def http_request_tool(url: str) -> str:
    """Make an HTTP GET request to a URL."""
    try:
        with httpx.Client(timeout=10.0) as client:
            response = client.get(url)
            return f"Status: {response.status_code}\n{response.text[:3000]}"
    except Exception as e:
        return f"HTTP request error: {str(e)}"


def email_sender_tool(params: str) -> str:
    """Send an email. Input: JSON string with 'to', 'subject', 'body' keys."""
    try:
        data = json.loads(params)
        to = data.get("to", "")
        subject = data.get("subject", "")
        body = data.get("body", "")

        from app.config import settings
        if not settings.SMTP_USER:
            return f"[Mock Email] To: {to}, Subject: {subject}, Body preview: {body[:200]}"

        import smtplib
        from email.mime.text import MIMEText
        msg = MIMEText(body)
        msg["Subject"] = subject
        msg["From"] = settings.SMTP_USER
        msg["To"] = to

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)

        return f"Email sent successfully to {to}"
    except Exception as e:
        return f"Email error: {str(e)}"


def weather_api_tool(location: str) -> str:
    """Get current weather for a location."""
    from app.config import settings
    if not settings.WEATHER_API_KEY:
        return f"[Mock Weather] {location}: 22°C, Partly Cloudy, Humidity: 65%"
    try:
        with httpx.Client(timeout=10.0) as client:
            response = client.get(
                f"https://api.openweathermap.org/data/2.5/weather",
                params={"q": location, "appid": settings.WEATHER_API_KEY, "units": "metric"},
            )
            return response.text[:2000]
    except Exception as e:
        return f"Weather API error: {str(e)}"


def news_api_tool(topic: str) -> str:
    """Fetch latest news articles by topic."""
    from app.config import settings
    if not settings.NEWS_API_KEY:
        return f"[Mock News] Top headlines for '{topic}': 1. Breaking news story. 2. Another headline. 3. Latest update."
    try:
        with httpx.Client(timeout=10.0) as client:
            response = client.get(
                "https://newsapi.org/v2/everything",
                params={"q": topic, "pageSize": 5, "apiKey": settings.NEWS_API_KEY},
            )
            return response.text[:3000]
    except Exception as e:
        return f"News API error: {str(e)}"


def db_query_tool(query: str) -> str:
    """Execute a read-only SQL query. Only SELECT statements are allowed."""
    if not query.strip().upper().startswith("SELECT"):
        return "Error: Only SELECT queries are allowed for security."
    return f"[Mock DB Query] Query: {query} — Results: (mock data)"


# ─── Registry ───────────────────────────────────────────────────────────────

def get_tools_registry() -> Dict[str, Tool]:
    """Return a dictionary of all available LangChain Tool instances."""
    return {
        "web_search": Tool(
            name="web_search",
            func=web_search_tool,
            description="Search the web for current information on any topic.",
        ),
        "calculator": Tool(
            name="calculator",
            func=calculator_tool,
            description="Evaluate mathematical expressions. Input: a math expression string.",
        ),
        "python_repl": Tool(
            name="python_repl",
            func=python_repl_tool,
            description="Execute Python code. Input: Python code as a string.",
        ),
        "file_reader": Tool(
            name="file_reader",
            func=file_reader_tool,
            description="Read a file (CSV, JSON, TXT). Input: file path.",
        ),
        "http_request": Tool(
            name="http_request",
            func=http_request_tool,
            description="Make HTTP GET request to a URL. Input: URL string.",
        ),
        "email_sender": Tool(
            name="email_sender",
            func=email_sender_tool,
            description="Send an email. Input: JSON string with 'to', 'subject', and 'body' keys.",
        ),
        "db_query": Tool(
            name="db_query",
            func=db_query_tool,
            description="Execute a read-only SQL SELECT query.",
        ),
        "weather_api": Tool(
            name="weather_api",
            func=weather_api_tool,
            description="Get current weather for a location. Input: city name.",
        ),
        "news_api": Tool(
            name="news_api",
            func=news_api_tool,
            description="Get latest news on a topic. Input: search topic string.",
        ),
    }


def get_tools_by_names(tool_names: list[str]) -> list[Tool]:
    """Get a list of Tool instances from tool name strings."""
    registry = get_tools_registry()
    tools = []
    for name in tool_names:
        if name in registry:
            tools.append(registry[name])
    return tools
