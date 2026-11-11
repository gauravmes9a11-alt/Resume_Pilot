import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.config import settings
from app.database import get_db
from app.schemas.system import HealthCheckResponse, SystemOverviewResponse
from app.models.entities import Resume, ResumeVersion, Achievement, ProposedChange

router = APIRouter(prefix="/system", tags=["System & Health"])


@router.get("/health", response_model=HealthCheckResponse)
def get_health(db: Session = Depends(get_db)):
    """Health check endpoint to verify backend, database, and storage state."""
    db_connected = False
    try:
        db.execute(text("SELECT 1"))
        db_connected = True
    except Exception:
        db_connected = False

    storage_ready = (
        settings.STORAGE_DIR.exists()
        and settings.RESUMES_DIR.exists()
        and settings.UPLOADS_DIR.exists()
    )

    return HealthCheckResponse(
        status="ok" if db_connected and storage_ready else "degraded",
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        timestamp=datetime.datetime.utcnow().isoformat(),
        database_connected=db_connected,
        openai_configured=bool(settings.OPENAI_API_KEY.strip()),
        storage_directories_ready=storage_ready,
        storage_paths={
            "storage_dir": str(settings.STORAGE_DIR),
            "resumes_dir": str(settings.RESUMES_DIR),
            "uploads_dir": str(settings.UPLOADS_DIR),
        },
    )


@router.get("/overview", response_model=SystemOverviewResponse)
def get_system_overview(db: Session = Depends(get_db)):
    """Overview of loaded data counters and system readiness."""
    resume_count = db.query(Resume).count()
    version_count = db.query(ResumeVersion).count()
    achievement_count = db.query(Achievement).count()
    pending_changes_count = db.query(ProposedChange).filter(ProposedChange.status == "pending").count()

    return SystemOverviewResponse(
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment="development" if settings.DEBUG else "production",
        counts={
            "resumes": resume_count,
            "versions": version_count,
            "achievements": achievement_count,
            "pending_changes": pending_changes_count,
        },
        system_readiness={
            "pdf_extraction": "PyMuPDF ready",
            "docx_extraction": "python-docx ready",
            "pdf_generation": "ReportLab ready",
            "docx_generation": "python-docx ready",
            "ai_integration": "OpenAI client installed (awaiting API key configuration)" if not settings.OPENAI_API_KEY else "OpenAI configured",
        },
    )
