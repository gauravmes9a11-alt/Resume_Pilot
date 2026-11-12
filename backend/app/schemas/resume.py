from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field


class ContactInfo(BaseModel):
    full_name: Optional[str] = ""
    email: Optional[str] = ""
    phone: Optional[str] = ""
    location: Optional[str] = ""
    linkedin_url: Optional[str] = ""
    github_url: Optional[str] = ""
    portfolio_url: Optional[str] = ""


class ExperienceEntry(BaseModel):
    title: str = ""
    company: str = ""
    location: Optional[str] = ""
    start_date: Optional[str] = ""
    end_date: Optional[str] = ""
    is_current: bool = False
    bullets: List[str] = Field(default_factory=list)


class EducationEntry(BaseModel):
    institution: str = ""
    degree: str = ""
    field_of_study: Optional[str] = ""
    start_date: Optional[str] = ""
    end_date: Optional[str] = ""
    gpa: Optional[str] = ""
    highlights: List[str] = Field(default_factory=list)


class ProjectEntry(BaseModel):
    name: str = ""
    role: Optional[str] = ""
    link: Optional[str] = ""
    dates: Optional[str] = ""
    technologies: List[str] = Field(default_factory=list)
    bullets: List[str] = Field(default_factory=list)


class CertificationEntry(BaseModel):
    name: str = ""
    issuer: Optional[str] = ""
    date: Optional[str] = ""
    credential_id: Optional[str] = ""


class ParsedResumeContent(BaseModel):
    contact: ContactInfo = Field(default_factory=ContactInfo)
    summary: Optional[str] = ""
    skills: List[str] = Field(default_factory=list)
    skills_categorized: Dict[str, List[str]] = Field(default_factory=dict)
    experience: List[ExperienceEntry] = Field(default_factory=list)
    education: List[EducationEntry] = Field(default_factory=list)
    projects: List[ProjectEntry] = Field(default_factory=list)
    certifications: List[CertificationEntry] = Field(default_factory=list)


class ResumeVersionResponse(BaseModel):
    id: int
    resume_id: int
    version_number: int
    change_summary: str
    is_active: bool
    parsed_content: Dict[str, Any]
    raw_text: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ResumeResponse(BaseModel):
    id: int
    title: str
    original_filename: str
    file_type: str
    is_active: bool
    created_at: datetime
    active_version: Optional[ResumeVersionResponse] = None
    versions_count: int = 0

    class Config:
        from_attributes = True
