import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=True, default="")
    email = Column(String(255), nullable=True, default="")
    phone = Column(String(50), nullable=True, default="")
    location = Column(String(150), nullable=True, default="")
    linkedin_url = Column(String(255), nullable=True, default="")
    github_url = Column(String(255), nullable=True, default="")
    portfolio_url = Column(String(255), nullable=True, default="")
    target_role = Column(String(150), nullable=True, default="")
    skills_inventory = Column(JSON, default=list)  # list of verified skills
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    achievements = relationship("Achievement", back_populates="user", cascade="all, delete-orphan")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user_profiles.id"), nullable=True)
    title = Column(String(255), default="Primary Resume")
    original_filename = Column(String(255), nullable=True)
    file_type = Column(String(50), nullable=True)  # pdf, docx
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    user = relationship("UserProfile", back_populates="resumes")
    versions = relationship("ResumeVersion", back_populates="resume", cascade="all, delete-orphan", order_by="desc(ResumeVersion.version_number)")


class ResumeVersion(Base):
    __tablename__ = "resume_versions"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id"), nullable=False)
    version_number = Column(Integer, default=1, index=True)
    change_summary = Column(Text, default="Initial upload")
    is_active = Column(Boolean, default=False)
    raw_text = Column(Text, nullable=True)
    parsed_content = Column(JSON, default=dict)  # structured resume schema
    pdf_path = Column(String(500), nullable=True)
    docx_path = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    resume = relationship("Resume", back_populates="versions")
    proposed_changes = relationship("ProposedChange", back_populates="resume_version")


class Achievement(Base):
    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user_profiles.id"), nullable=True)
    title = Column(String(255), nullable=False)
    category = Column(String(100), default="project")  # project, internship, hackathon, certification, course, research, award
    organization = Column(String(255), nullable=True)
    date_start = Column(String(50), nullable=True)
    date_end = Column(String(50), nullable=True)
    description = Column(Text, nullable=True)
    ai_analysis = Column(JSON, default=dict)  # verified facts, extracted metrics, verified skills
    status = Column(String(50), default="pending_analysis")  # pending_analysis, analyzed, changes_proposed, integrated
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    user = relationship("UserProfile", back_populates="achievements")
    documents = relationship("AchievementDocument", back_populates="achievement", cascade="all, delete-orphan")
    proposed_changes = relationship("ProposedChange", back_populates="achievement", cascade="all, delete-orphan")


class AchievementDocument(Base):
    __tablename__ = "achievement_documents"

    id = Column(Integer, primary_key=True, index=True)
    achievement_id = Column(Integer, ForeignKey("achievements.id"), nullable=False)
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False)  # pdf, docx, etc.
    file_path = Column(String(500), nullable=False)
    file_size_bytes = Column(Integer, default=0)
    extracted_text = Column(Text, nullable=True)
    uploaded_at = Column(DateTime, default=datetime.datetime.utcnow)

    achievement = relationship("Achievement", back_populates="documents")


class ProposedChange(Base):
    __tablename__ = "proposed_changes"

    id = Column(Integer, primary_key=True, index=True)
    achievement_id = Column(Integer, ForeignKey("achievements.id"), nullable=False)
    resume_version_id = Column(Integer, ForeignKey("resume_versions.id"), nullable=False)
    target_section = Column(String(100), nullable=False)  # experience, projects, skills, certifications, education
    change_type = Column(String(50), default="add_entry")  # add_bullet, edit_bullet, add_entry, add_skill
    original_content = Column(JSON, nullable=True)
    proposed_content = Column(JSON, nullable=False)
    rationale = Column(Text, nullable=True)
    source_evidence = Column(Text, nullable=True)  # Quote / metric directly from the uploaded document
    status = Column(String(50), default="pending")  # pending, approved, rejected
    rejection_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    reviewed_at = Column(DateTime, nullable=True)

    achievement = relationship("Achievement", back_populates="proposed_changes")
    resume_version = relationship("ResumeVersion", back_populates="proposed_changes")
