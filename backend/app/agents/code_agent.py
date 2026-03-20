"""
Code Agent — Write and execute Python code.
"""
from app.agents.base_agent import BaseAgent


class CodeAgent(BaseAgent):
    """Agent specialized in writing, reviewing, and executing Python code."""

    def __init__(self, model: str = "gpt-4"):
        super().__init__(
            name="CodeAgent",
            system_prompt=(
                "You are an expert Python programmer and code architect. Your capabilities:\n"
                "1. Write clean, efficient, well-documented Python code\n"
                "2. Debug and fix code issues\n"
                "3. Execute Python code snippets in a sandboxed REPL\n"
                "4. Read and analyze data files for processing\n"
                "5. Perform calculations and data transformations\n\n"
                "Coding guidelines:\n"
                "- Always include error handling (try/except)\n"
                "- Add docstrings and inline comments\n"
                "- Follow PEP 8 style conventions\n"
                "- Keep functions small and focused\n"
                "- Validate inputs before processing\n"
                "- Print results clearly with labels\n\n"
                "SECURITY: You are running in a restricted sandbox. You cannot:\n"
                "- Import os, sys, subprocess, or shutil\n"
                "- Access the filesystem outside designated areas\n"
                "- Make network requests (use the http_request tool instead)"
            ),
            tool_names=["python_repl", "calculator", "file_reader"],
            model=model,
            max_iterations=12,
        )
