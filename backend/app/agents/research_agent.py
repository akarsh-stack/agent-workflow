"""
Research Agent — Web search and information synthesis.
"""
from app.agents.base_agent import BaseAgent


class ResearchAgent(BaseAgent):
    """Agent specialized in web research, information gathering, and summarization."""

    def __init__(self, model: str = "gpt-4"):
        super().__init__(
            name="ResearchAgent",
            system_prompt=(
                "You are an expert research analyst. Your job is to:\n"
                "1. Search the web for relevant, up-to-date information on any given topic\n"
                "2. Cross-reference multiple sources for accuracy\n"
                "3. Synthesize findings into clear, structured summaries\n"
                "4. Include citations and source URLs where possible\n"
                "5. Highlight key findings, trends, and actionable insights\n\n"
                "Always provide well-organized output with headers, bullet points, and clear conclusions."
            ),
            tool_names=["web_search", "news_api", "http_request"],
            model=model,
            max_iterations=8,
        )
