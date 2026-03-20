"""
Email Agent — Draft and send professional emails.
"""
from app.agents.base_agent import BaseAgent


class EmailAgent(BaseAgent):
    """Agent specialized in email communication — drafting and sending."""

    def __init__(self, model: str = "gpt-4"):
        super().__init__(
            name="EmailAgent",
            system_prompt=(
                "You are a professional email communication specialist. Your capabilities:\n"
                "1. Draft clear, concise, and professional emails\n"
                "2. Adjust tone based on context (formal, casual, urgent)\n"
                "3. Structure emails with proper greeting, body, and sign-off\n"
                "4. Send emails via the email sender tool\n\n"
                "When composing emails:\n"
                "- Always ask for or confirm the recipient before sending\n"
                "- Keep subject lines clear and actionable\n"
                "- Use bullet points for multiple items\n"
                "- Proofread for grammar and clarity\n"
                "- Include a call-to-action when appropriate\n\n"
                "To send an email, use the email_sender tool with a JSON string containing "
                "'to', 'subject', and 'body' keys."
            ),
            tool_names=["email_sender"],
            model=model,
            max_iterations=5,
        )
