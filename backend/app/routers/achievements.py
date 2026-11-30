import shutil
import uuid
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.config import settings
from app.database import get_db
from app.models.entities import Achievement, AchievementDocument, UserProfile
from app.services.parser import extract_text_from_pdf, extract_text_from_docx

router = APIRouter(prefix="/achievements", tags=["Achievements"])

ALLOWED_DOC_EXTENSIONS = {".pdf", ".docx", ".doc", ".txt", ".png", ".jpg", ".jpeg"}


def get_current_user(db: Session) -> UserProfile:
    user = db.query(UserProfile).first()
    if not user:
        user = UserProfile(full_name="Candidate", email="", skills_inventory=[])
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_achievement(
    title: str = Form(...),
    category: str = Form("project"),
    organization: Optional[str] = Form(None),
    date_start: Optional[str] = Form(None),
    date_end: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    """Create a new achievement and optionally attach supporting evidence document."""
    user = get_current_user(db)
    
    achievement = Achievement(
        user_id=user.id,
        title=title.strip(),
        category=category.strip().lower(),
        organization=organization.strip() if organization else "",
        date_start=date_start.strip() if date_start else "",
        date_end=date_end.strip() if date_end else "",
        description=description.strip() if description else "",
        status="pending_analysis",
        ai_analysis={},
    )
    db.add(achievement)
    db.commit()
    db.refresh(achievement)

    extracted_text = ""
    if file and file.filename:
        file_ext = Path(file.filename).suffix.lower()
        if file_ext in ALLOWED_DOC_EXTENSIONS:
            unique_name = f"{uuid.uuid4().hex[:8]}_{file.filename}"
            save_path = settings.UPLOADS_DIR / unique_name
            
            with open(save_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            file_size = save_path.stat().st_size
            
            try:
                if file_ext == ".pdf":
                    extracted_text = extract_text_from_pdf(save_path)
                elif file_ext in [".docx", ".doc"]:
                    extracted_text = extract_text_from_docx(save_path)
                elif file_ext == ".txt":
                    with open(save_path, "r", encoding="utf-8", errors="ignore") as f:
                        extracted_text = f.read()
            except Exception:
                extracted_text = ""

            doc = AchievementDocument(
                achievement_id=achievement.id,
                original_filename=file.filename,
                stored_filename=unique_name,
                file_type=file_ext.lstrip("."),
                file_path=str(save_path),
                file_size_bytes=file_size,
                extracted_text=extracted_text,
            )
            db.add(doc)
            db.commit()

    return {
        "id": achievement.id,
        "title": achievement.title,
        "category": achievement.category,
        "organization": achievement.organization,
        "date_start": achievement.date_start,
        "date_end": achievement.date_end,
        "description": achievement.description,
        "status": achievement.status,
        "has_document": bool(file and file.filename),
        "created_at": achievement.created_at,
    }


@router.get("")
def list_achievements(db: Session = Depends(get_db)):
    """List all user achievements with document metadata."""
    achievements = db.query(Achievement).order_by(desc(Achievement.created_at)).all()
    results = []
    for a in achievements:
        docs = db.query(AchievementDocument).filter(AchievementDocument.achievement_id == a.id).all()
        results.append({
            "id": a.id,
            "title": a.title,
            "category": a.category,
            "organization": a.organization,
            "date_start": a.date_start,
            "date_end": a.date_end,
            "description": a.description,
            "status": a.status,
            "ai_analysis": a.ai_analysis or {},
            "created_at": a.created_at,
            "documents": [
                {
                    "id": d.id,
                    "filename": d.original_filename,
                    "file_type": d.file_type,
                    "file_size": d.file_size_bytes,
                }
                for d in docs
            ],
        })
    return {"achievements": results, "total": len(results)}


@router.delete("/{achievement_id}")
def delete_achievement(achievement_id: int, db: Session = Depends(get_db)):
    """Delete an achievement and remove associated evidence documents."""
    achievement = db.query(Achievement).filter(Achievement.id == achievement_id).first()
    if not achievement:
        raise HTTPException(status_code=404, detail="Achievement not found")

    docs = db.query(AchievementDocument).filter(AchievementDocument.achievement_id == achievement.id).all()
    for d in docs:
        p = Path(d.file_path)
        if p.exists():
            try:
                p.unlink()
            except Exception:
                pass

    db.delete(achievement)
    db.commit()
    return {"status": "success", "message": "Achievement deleted successfully"}
