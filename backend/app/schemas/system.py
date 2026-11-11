from typing import Dict, Any, Optional
from pydantic import BaseModel, Field


class HealthCheckResponse(BaseModel):
    status: str = Field(default="ok", description="Status of the API service")
    app_name: str
    version: str
    timestamp: str
    database_connected: bool
    openai_configured: bool
    storage_directories_ready: bool
    storage_paths: Dict[str, str]


class SystemOverviewResponse(BaseModel):
    app_name: str
    version: str
    environment: str
    counts: Dict[str, int]
    system_readiness: Dict[str, Any]
