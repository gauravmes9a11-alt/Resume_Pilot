from typing import Optional, Dict, Any
from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    database_connected: bool
    storage_directories_ready: bool
    openai_configured: bool
    details: Optional[Dict[str, Any]] = None


class SystemOverview(BaseModel):
    resumes_count: int
    achievements_count: int
    proposed_changes_pending: int
    user_name: Optional[str] = ""
