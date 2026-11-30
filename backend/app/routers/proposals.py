import copy
import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Body, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models.entities import (
    ProposedChange,
    Achievement,
    Resume,
    ResumeVersion,
    UserProfile,
)

router = APIRouter(prefix="/proposals", tags=["Proposed Changes & Approvals"])


@router.get("")
def list_proposals(status_filter: Optional[str] = None, db: Session = Depends(get_db)):
    """List all proposed resume changes with achievement details."""
    query = db.query(ProposedChange).order_by(desc(ProposedChange.created_at))
    if status_filter:
        query = query.filter(ProposedChange.status == status_filter)
    proposals = query.all()

    results = []
    for p in proposals:
        ach = db.query(Achievement).filter(Achievement.id == p.achievement_id).first()
        results.append({
            "id": p.id,
            "achievement_id": p.achievement_id,
            "achievement_title": ach.title if ach else "Achievement",
            "achievement_category": ach.category if ach else "project",
            "resume_version_id": p.resume_version_id,
            "target_section": p.target_section,
            "change_type": p.change_type,
            "original_content": p.original_content,
            "proposed_content": p.proposed_content,
            "rationale": p.rationale,
            "source_evidence": p.source_evidence,
            "status": p.status,
            "rejection_reason": p.rejection_reason,
            "created_at": p.created_at,
            "reviewed_at": p.reviewed_at,
        })
    return {"proposals": results, "total": len(results)}


@router.post("/{proposal_id}/approve")
def approve_proposal(proposal_id: int, db: Session = Depends(get_db)):
    """
    Approve a proposed change:
    Integrates the addition into a new immutable ResumeVersion, sets it as active,
    and updates the user profile skills inventory.
    """
    proposal = db.query(ProposedChange).filter(ProposedChange.id == proposal_id).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposed change not found")

    if proposal.status == "approved":
        return {"status": "already_approved", "message": "This proposal has already been approved."}

    # Retrieve active resume
    active_resume = db.query(Resume).filter(Resume.is_active == True).first()
    if not active_resume:
        raise HTTPException(status_code=400, detail="No active resume found to update")

    # Retrieve current active version
    curr_version = (
        db.query(ResumeVersion)
        .filter(ResumeVersion.resume_id == active_resume.id, ResumeVersion.is_active == True)
        .first()
    )
    if not curr_version:
        curr_version = (
            db.query(ResumeVersion)
            .filter(ResumeVersion.resume_id == active_resume.id)
            .order_by(desc(ResumeVersion.version_number))
            .first()
        )

    # Clone parsed content and integrate proposed changes
    new_content = copy.deepcopy(curr_version.parsed_content) if curr_version and curr_version.parsed_content else {}

    achievement = db.query(Achievement).filter(Achievement.id == proposal.achievement_id).first()
    achievement_title = achievement.title if achievement else "achievement"

    if proposal.change_type == "add_entry":
        section = proposal.target_section
        if section not in new_content:
            new_content[section] = []
        # Prepend new entry so latest accomplishments appear on top
        if isinstance(new_content[section], list):
            new_content[section].insert(0, proposal.proposed_content)

    elif proposal.change_type == "add_skill":
        skills_list = new_content.get("skills", [])
        new_skills = proposal.proposed_content.get("new_skills", [])
        for s in new_skills:
            if s not in skills_list:
                skills_list.append(s)
        new_content["skills"] = skills_list

        # Also update user profile skills inventory
        user = db.query(UserProfile).first()
        if user:
            current_inv = list(user.skills_inventory or [])
            for s in new_skills:
                if s not in current_inv:
                    current_inv.append(s)
            user.skills_inventory = current_inv

    # Determine next version number
    highest_v = (
        db.query(ResumeVersion.version_number)
        .filter(ResumeVersion.resume_id == active_resume.id)
        .order_by(desc(ResumeVersion.version_number))
        .first()
    )
    next_v_num = (highest_v[0] + 1) if highest_v else 2

    # Deactivate current versions
    db.query(ResumeVersion).filter(ResumeVersion.resume_id == active_resume.id).update({"is_active": False})

    # Create new ResumeVersion
    change_desc = f"Approved & integrated {proposal.target_section} update from '{achievement_title}'"
    new_version = ResumeVersion(
        resume_id=active_resume.id,
        version_number=next_v_num,
        change_summary=change_desc,
        is_active=True,
        raw_text=curr_version.raw_text if curr_version else "",
        parsed_content=new_content,
        pdf_path=curr_version.pdf_path if curr_version else None,
        docx_path=curr_version.docx_path if curr_version else None,
    )
    db.add(new_version)

    # Mark proposal as approved
    proposal.status = "approved"
    proposal.reviewed_at = datetime.datetime.utcnow()

    # Mark achievement as integrated
    if achievement:
        achievement.status = "integrated"

    db.commit()
    db.refresh(new_version)

    return {
        "status": "success",
        "message": f"Change approved! Created Resume Version {next_v_num}.",
        "new_version_number": next_v_num,
        "version_id": new_version.id,
    }


@router.post("/{proposal_id}/reject")
def reject_proposal(
    proposal_id: int,
    rejection_reason: Optional[str] = Body(None, embed=True),
    db: Session = Depends(get_db),
):
    """Reject a proposed change with an optional reason."""
    proposal = db.query(ProposedChange).filter(ProposedChange.id == proposal_id).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposed change not found")

    proposal.status = "rejected"
    proposal.rejection_reason = rejection_reason or "Declined by user."
    proposal.reviewed_at = datetime.datetime.utcnow()
    db.commit()

    return {"status": "success", "message": "Proposal rejected."}
