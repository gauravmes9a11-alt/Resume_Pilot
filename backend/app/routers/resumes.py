import shutil
import uuid
from pathlib import Path
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc
import io
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

from app.config import settings
from app.database import get_db
from app.models.entities import Resume, ResumeVersion, UserProfile
from app.schemas.resume import (
    ResumeResponse,
    ResumeVersionResponse,
    ParsedResumeContent,
)
from app.services.parser import parse_resume_file

router = APIRouter(prefix="/resumes", tags=["Resumes"])

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}


def get_or_create_user(db: Session) -> UserProfile:
    """Retrieve the primary local user profile or create one if none exists."""
    user = db.query(UserProfile).first()
    if not user:
        user = UserProfile(
            full_name="Candidate",
            email="",
            skills_inventory=[],
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Upload a resume in PDF or DOCX format.
    Parses sections, creates database records, and sets as the active resume.
    """
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{file_ext}'. Allowed formats: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    # Secure unique file name
    unique_prefix = uuid.uuid4().hex[:8]
    sanitized_name = f"{unique_prefix}_{file.filename}"
    saved_path = settings.RESUMES_DIR / sanitized_name

    # Save file to storage
    try:
        with open(saved_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to store file: {str(e)}",
        )

    # Parse resume
    try:
        parse_result = parse_resume_file(saved_path)
    except Exception as e:
        if saved_path.exists():
            saved_path.unlink()
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to parse resume document: {str(e)}",
        )

    user = get_or_create_user(db)
    parsed_content = parse_result["parsed_content"]
    contact = parsed_content.get("contact", {})

    # Auto-populate user profile from parsed contact info if currently empty
    if contact.get("full_name") and (not user.full_name or user.full_name == "Candidate"):
        user.full_name = contact["full_name"]
    if contact.get("email") and not user.email:
        user.email = contact["email"]
    if contact.get("phone") and not user.phone:
        user.phone = contact["phone"]
    if contact.get("location") and not user.location:
        user.location = contact["location"]
    if contact.get("linkedin_url") and not user.linkedin_url:
        user.linkedin_url = contact["linkedin_url"]
    if contact.get("github_url") and not user.github_url:
        user.github_url = contact["github_url"]

    # Mark existing resumes as inactive so this newly uploaded one is active
    db.query(Resume).filter(Resume.user_id == user.id).update({"is_active": False})

    # Create Resume entity
    resume_title = contact.get("full_name") or Path(file.filename).stem
    new_resume = Resume(
        user_id=user.id,
        title=f"{resume_title}'s Resume",
        original_filename=file.filename,
        file_type=file_ext.lstrip("."),
        is_active=True,
    )
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)

    # Create ResumeVersion 1
    new_version = ResumeVersion(
        resume_id=new_resume.id,
        version_number=1,
        change_summary=f"Initial upload: {file.filename}",
        is_active=True,
        raw_text=parse_result["raw_text"],
        parsed_content=parsed_content,
        pdf_path=str(saved_path) if file_ext == ".pdf" else None,
        docx_path=str(saved_path) if file_ext in [".docx", ".doc"] else None,
    )
    db.add(new_version)
    db.commit()
    db.refresh(new_version)

    return {
        "status": "success",
        "message": "Resume uploaded and parsed successfully.",
        "resume_id": new_resume.id,
        "version_id": new_version.id,
        "filename": file.filename,
        "word_count": parse_result["word_count"],
        "lines_count": parse_result["lines_count"],
        "sections_detected": [k for k, v in parsed_content.items() if v],
        "parsed_content": parsed_content,
    }


@router.get("/active")
def get_active_resume(db: Session = Depends(get_db)):
    """Retrieve the currently active resume and its latest parsed content."""
    resume = (
        db.query(Resume)
        .filter(Resume.is_active == True)
        .order_by(desc(Resume.updated_at))
        .first()
    )
    if not resume:
        return {"has_active": False, "resume": None}

    active_version = (
        db.query(ResumeVersion)
        .filter(ResumeVersion.resume_id == resume.id, ResumeVersion.is_active == True)
        .first()
    )

    if not active_version:
        active_version = (
            db.query(ResumeVersion)
            .filter(ResumeVersion.resume_id == resume.id)
            .order_by(desc(ResumeVersion.version_number))
            .first()
        )

    versions_count = (
        db.query(ResumeVersion)
        .filter(ResumeVersion.resume_id == resume.id)
        .count()
    )

    return {
        "has_active": True,
        "resume": {
            "id": resume.id,
            "title": resume.title,
            "original_filename": resume.original_filename,
            "file_type": resume.file_type,
            "created_at": resume.created_at,
            "updated_at": resume.updated_at,
            "versions_count": versions_count,
            "version": {
                "id": active_version.id if active_version else None,
                "version_number": active_version.version_number if active_version else 1,
                "change_summary": active_version.change_summary if active_version else "",
                "parsed_content": active_version.parsed_content if active_version else {},
                "raw_text": active_version.raw_text if active_version else "",
                "created_at": active_version.created_at if active_version else None,
            } if active_version else None,
        },
    }


@router.get("")
def list_resumes(db: Session = Depends(get_db)):
    """List all resumes stored in the database."""
    resumes = db.query(Resume).order_by(desc(Resume.created_at)).all()
    results = []
    for r in resumes:
        v_count = db.query(ResumeVersion).filter(ResumeVersion.resume_id == r.id).count()
        results.append({
            "id": r.id,
            "title": r.title,
            "original_filename": r.original_filename,
            "file_type": r.file_type,
            "is_active": r.is_active,
            "created_at": r.created_at,
            "versions_count": v_count,
        })
    return {"resumes": results, "total": len(results)}


@router.get("/{resume_id}")
def get_resume_by_id(resume_id: int, db: Session = Depends(get_db)):
    """Get details of a specific resume including its versions."""
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    versions = (
        db.query(ResumeVersion)
        .filter(ResumeVersion.resume_id == resume.id)
        .order_by(desc(ResumeVersion.version_number))
        .all()
    )

    return {
        "id": resume.id,
        "title": resume.title,
        "original_filename": resume.original_filename,
        "file_type": resume.file_type,
        "is_active": resume.is_active,
        "created_at": resume.created_at,
        "versions": [
            {
                "id": v.id,
                "version_number": v.version_number,
                "change_summary": v.change_summary,
                "is_active": v.is_active,
                "parsed_content": v.parsed_content,
                "created_at": v.created_at,
            }
            for v in versions
        ],
    }


@router.get("/{resume_id}/download")
def download_resume(resume_id: int, db: Session = Depends(get_db)):
    """Download the original uploaded resume file."""
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    version = (
        db.query(ResumeVersion)
        .filter(ResumeVersion.resume_id == resume.id, ResumeVersion.is_active == True)
        .first()
    )
    if not version:
        version = (
            db.query(ResumeVersion)
            .filter(ResumeVersion.resume_id == resume.id)
            .order_by(desc(ResumeVersion.version_number))
            .first()
        )

    file_path = version.pdf_path or version.docx_path if version else None
    if not file_path or not Path(file_path).exists():
        raise HTTPException(status_code=404, detail="Stored resume file not found on disk.")

    media_type = "application/pdf" if resume.file_type == "pdf" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=resume.original_filename or f"resume_{resume.id}.{resume.file_type}",
    )


@router.post("/{resume_id}/versions/{version_id}/restore")
def restore_version(resume_id: int, version_id: int, db: Session = Depends(get_db)):
    """Set a specific version as the active baseline."""
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    target_version = db.query(ResumeVersion).filter(ResumeVersion.id == version_id, ResumeVersion.resume_id == resume.id).first()
    if not target_version:
        raise HTTPException(status_code=404, detail="Version not found")

    db.query(ResumeVersion).filter(ResumeVersion.resume_id == resume.id).update({"is_active": False})
    target_version.is_active = True
    resume.is_active = True
    db.commit()

    return {
        "status": "success",
        "message": f"Restored Version {target_version.version_number} as active baseline.",
        "version_number": target_version.version_number,
    }


def generate_resume_pdf(parsed_content: dict) -> io.BytesIO:
    """Generate a clean ATS-optimized PDF document from structured resume data."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36,
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=4,
    )
    contact_style = ParagraphStyle(
        'Contact',
        parent=styles['Normal'],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#475569'),
        spaceAfter=8,
    )
    heading_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#0d9488'),
        spaceBefore=8,
        spaceAfter=3,
    )
    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#1e293b'),
    )
    bullet_style = ParagraphStyle(
        'Bullet',
        parent=styles['Normal'],
        fontSize=8.5,
        leading=11,
        leftIndent=12,
        bulletIndent=4,
        textColor=colors.HexColor('#334155'),
        spaceAfter=2,
    )

    story = []
    contact = parsed_content.get("contact", {})
    name = contact.get("full_name") or "Candidate Resume"
    story.append(Paragraph(name, title_style))

    contact_parts = []
    for k in ["email", "phone", "location", "linkedin_url", "github_url"]:
        if contact.get(k):
            contact_parts.append(str(contact[k]))
    if contact_parts:
        story.append(Paragraph(" • ".join(contact_parts), contact_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#cbd5e1'), spaceAfter=6))

    # Summary
    if parsed_content.get("summary"):
        story.append(Paragraph("PROFESSIONAL SUMMARY", heading_style))
        story.append(Paragraph(str(parsed_content["summary"]), body_style))
        story.append(Spacer(1, 4))

    # Skills
    skills = parsed_content.get("skills", [])
    if skills:
        story.append(Paragraph("TECHNICAL SKILLS", heading_style))
        story.append(Paragraph(", ".join(skills), body_style))
        story.append(Spacer(1, 4))

    # Experience
    experience = parsed_content.get("experience", [])
    if experience:
        story.append(Paragraph("WORK EXPERIENCE", heading_style))
        for exp in experience:
            title_line = f"<b>{exp.get('title', 'Role')}</b>"
            if exp.get('company'):
                title_line += f" — {exp['company']}"
            date_line = f"{exp.get('start_date', '')} - {exp.get('end_date', '')}".strip(" -")
            if date_line:
                title_line += f" ({date_line})"
            story.append(Paragraph(title_line, body_style))
            for b in exp.get('bullets', []):
                story.append(Paragraph(f"• {b}", bullet_style))
            story.append(Spacer(1, 3))

    # Projects
    projects = parsed_content.get("projects", [])
    if projects:
        story.append(Paragraph("KEY PROJECTS", heading_style))
        for proj in projects:
            p_line = f"<b>{proj.get('name', 'Project')}</b>"
            if proj.get('technologies'):
                p_line += f" [{', '.join(proj['technologies'])}]"
            story.append(Paragraph(p_line, body_style))
            for b in proj.get('bullets', []):
                story.append(Paragraph(f"• {b}", bullet_style))
            story.append(Spacer(1, 3))

    # Education
    education = parsed_content.get("education", [])
    if education:
        story.append(Paragraph("EDUCATION", heading_style))
        for edu in education:
            edu_line = f"<b>{edu.get('degree') or edu.get('institution')}</b>"
            if edu.get('degree') and edu.get('institution'):
                edu_line += f", {edu['institution']}"
            date_line = f"{edu.get('start_date', '')} - {edu.get('end_date', '')}".strip(" -")
            if date_line:
                edu_line += f" ({date_line})"
            story.append(Paragraph(edu_line, body_style))
            story.append(Spacer(1, 3))

    doc.build(story)
    buffer.seek(0)
    return buffer


@router.get("/{resume_id}/export/pdf")
def export_resume_pdf(resume_id: int, version_id: Optional[int] = None, db: Session = Depends(get_db)):
    """Dynamically generate and export an ATS-optimized PDF from parsed resume data."""
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    if version_id:
        version = db.query(ResumeVersion).filter(ResumeVersion.id == version_id, ResumeVersion.resume_id == resume.id).first()
    else:
        version = (
            db.query(ResumeVersion)
            .filter(ResumeVersion.resume_id == resume.id, ResumeVersion.is_active == True)
            .first()
        )
        if not version:
            version = (
                db.query(ResumeVersion)
                .filter(ResumeVersion.resume_id == resume.id)
                .order_by(desc(ResumeVersion.version_number))
                .first()
            )

    if not version or not version.parsed_content:
        raise HTTPException(status_code=404, detail="No parsed content available to export.")

    pdf_buffer = generate_resume_pdf(version.parsed_content)
    filename = f"ResumePilot_v{version.version_number}_{resume.original_filename or 'resume'}.pdf"
    if not filename.endswith(".pdf"):
        filename += ".pdf"

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/{resume_id}")
def delete_resume(resume_id: int, db: Session = Depends(get_db)):
    """Delete a resume and all its associated versions and files."""
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    # Clean up files on disk
    versions = db.query(ResumeVersion).filter(ResumeVersion.resume_id == resume.id).all()
    for v in versions:
        for p in [v.pdf_path, v.docx_path]:
            if p and Path(p).exists():
                try:
                    Path(p).unlink()
                except Exception:
                    pass

    db.delete(resume)
    db.commit()
    return {"status": "success", "message": f"Resume {resume_id} deleted."}
