from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import UserProfile, Resume, ResumeVersion

router = APIRouter(prefix="/profile", tags=["Profile & Skills"])


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    target_role: Optional[str] = None
    skills_inventory: Optional[List[str]] = None


def get_or_create_user(db: Session) -> UserProfile:
    user = db.query(UserProfile).first()
    if not user:
        user = UserProfile(
            full_name="Candidate",
            email="",
            target_role="Software Engineer",
            skills_inventory=[],
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


@router.get("")
def get_profile(db: Session = Depends(get_db)):
    """Retrieve candidate profile and verified skills inventory."""
    user = get_or_create_user(db)
    
    # Also fetch skills from active resume if inventory is empty
    active_resume = db.query(Resume).filter(Resume.is_active == True).first()
    resume_skills = []
    if active_resume:
        active_version = (
            db.query(ResumeVersion)
            .filter(ResumeVersion.resume_id == active_resume.id, ResumeVersion.is_active == True)
            .first()
        )
        if active_version and active_version.parsed_content:
            resume_skills = active_version.parsed_content.get("skills", [])

    all_skills = list(dict.fromkeys((user.skills_inventory or []) + resume_skills))

    return {
        "id": user.id,
        "full_name": user.full_name or "Candidate Name",
        "email": user.email or "",
        "phone": user.phone or "",
        "location": user.location or "",
        "linkedin_url": user.linkedin_url or "",
        "github_url": user.github_url or "",
        "portfolio_url": user.portfolio_url or "",
        "target_role": user.target_role or "Software Engineer",
        "skills_inventory": all_skills,
        "skills_count": len(all_skills),
        "created_at": user.created_at,
    }


@router.put("")
def update_profile(data: ProfileUpdateRequest, db: Session = Depends(get_db)):
    """Update profile information and verified skills inventory."""
    user = get_or_create_user(db)

    if data.full_name is not None:
        user.full_name = data.full_name.strip()
    if data.email is not None:
        user.email = data.email.strip()
    if data.phone is not None:
        user.phone = data.phone.strip()
    if data.location is not None:
        user.location = data.location.strip()
    if data.linkedin_url is not None:
        user.linkedin_url = data.linkedin_url.strip()
    if data.github_url is not None:
        user.github_url = data.github_url.strip()
    if data.portfolio_url is not None:
        user.portfolio_url = data.portfolio_url.strip()
    if data.target_role is not None:
        user.target_role = data.target_role.strip()
    if data.skills_inventory is not None:
        user.skills_inventory = [s.strip() for s in data.skills_inventory if s.strip()]

    db.commit()
    db.refresh(user)

    return {"status": "success", "message": "Profile updated successfully", "user": user}


@router.post("/skills")
def add_skill(skill: str = Body(..., embed=True), db: Session = Depends(get_db)):
    """Add a new verified skill to the candidate's profile."""
    user = get_or_create_user(db)
    current = list(user.skills_inventory or [])
    clean_skill = skill.strip()
    if clean_skill and clean_skill not in current:
        current.append(clean_skill)
        user.skills_inventory = current
        db.commit()
    return {"status": "success", "skills_inventory": user.skills_inventory}


@router.delete("/skills/{skill_name}")
def remove_skill(skill_name: str, db: Session = Depends(get_db)):
    """Remove a skill from the candidate's verified inventory."""
    user = get_or_create_user(db)
    current = list(user.skills_inventory or [])
    if skill_name in current:
        current.remove(skill_name)
        user.skills_inventory = current
        db.commit()
    return {"status": "success", "skills_inventory": user.skills_inventory}
