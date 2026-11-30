from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.config import settings
from app.database import get_db
from app.schemas.system import HealthResponse, SystemOverview
from app.models.entities import Resume, Achievement, ProposedChange, UserProfile

router = APIRouter(prefix="/system", tags=["System Diagnostics"])


@router.get("/health", response_model=HealthResponse)
def check_health(db: Session = Depends(get_db)):
    """Comprehensive health check for DB, Storage, and AI configuration."""
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    storage_ok = (
        settings.STORAGE_DIR.exists()
        and settings.RESUMES_DIR.exists()
        and settings.UPLOADS_DIR.exists()
    )

    api_key = settings.OPENAI_API_KEY.strip() if settings.OPENAI_API_KEY else ""
    openai_ready = bool(
        api_key
        and len(api_key) > 8
        and api_key != "your_openai_api_key_here"
    )

    overall_status = "ok" if (db_ok and storage_ok) else "degraded"

    return HealthResponse(
        status=overall_status,
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        database_connected=db_ok,
        storage_directories_ready=storage_ok,
        openai_configured=openai_ready,
        details={
            "storage_path": str(settings.STORAGE_DIR),
            "resumes_path": str(settings.RESUMES_DIR),
            "uploads_path": str(settings.UPLOADS_DIR),
        },
    )


@router.get("/overview", response_model=SystemOverview)
def get_system_overview(db: Session = Depends(get_db)):
    """Returns real-time aggregate counts for dashboard badges."""
    resumes_count = db.query(Resume).count()
    achievements_count = db.query(Achievement).count()
    proposed_pending = db.query(ProposedChange).filter(ProposedChange.status == "pending").count()
    user = db.query(UserProfile).first()

    return SystemOverview(
        resumes_count=resumes_count,
        achievements_count=achievements_count,
        proposed_changes_pending=proposed_pending,
        user_name=user.full_name if user else "Candidate",
    )
