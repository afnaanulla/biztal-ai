"""
Debug/utility routes — for diagnostics only.
GET /debug/info  — shows current AI provider configuration
"""
import os
from fastapi import APIRouter

router = APIRouter(prefix="/debug", tags=["debug"])


@router.get("/info")
def debug_info():
    """
    Returns the current AI provider configuration (keys redacted).
    """
    groq_key = os.getenv("GROQ_API_KEY", "")
    groq_model = os.getenv("GROQ_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct")
    database_url = os.getenv("DATABASE_URL", "sqlite:///./biztel.db")

    return {
        "ai_provider": "Groq",
        "groq_model": groq_model,
        "groq_key_configured": bool(groq_key) and len(groq_key) > 10,
        "groq_key_preview": f"{groq_key[:8]}..." if len(groq_key) > 8 else "NOT SET",
        "database_backend": "PostgreSQL" if "postgresql" in database_url else "SQLite",
    }
