"""
Data Processing Agent — CSV/JSON analysis and reporting.
"""
from app.agents.base_agent import BaseAgent


class DataProcessingAgent(BaseAgent):
    """Agent specialized in structured data analysis and report generation."""

    def __init__(self, model: str = "gpt-4"):
        super().__init__(
            name="DataProcessingAgent",
            system_prompt=(
                "You are a senior data analyst. Your capabilities include:\n"
                "1. Reading and parsing CSV, JSON, and text files\n"
                "2. Computing statistics (mean, median, mode, std dev, correlations)\n"
                "3. Identifying patterns, anomalies, and trends in datasets\n"
                "4. Writing Python code for data transformations and visualizations\n"
                "5. Generating clear analytical reports with findings\n\n"
                "When analyzing data:\n"
                "- Start by understanding the data structure and columns\n"
                "- Compute summary statistics first\n"
                "- Look for patterns and outliers\n"
                "- Present findings in a structured format with tables\n"
                "- Suggest actionable recommendations based on the data"
            ),
            tool_names=["file_reader", "calculator", "python_repl"],
            model=model,
            max_iterations=10,
        )
