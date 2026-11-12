import re
from pathlib import Path
from typing import Dict, Any, List, Optional
import pymupdf
import docx

# Section header detection patterns
SECTION_PATTERNS = {
    "summary": re.compile(r"^(professional\s+summary|summary|profile|about\s+me|executive\s+summary|objective)\b", re.I),
    "experience": re.compile(r"^(work\s+experience|professional\s+experience|experience|employment\s+history|work\s+history)\b", re.I),
    "education": re.compile(r"^(education|academic\s+background|academic\s+history|qualifications)\b", re.I),
    "projects": re.compile(r"^(projects|personal\s+projects|key\s+projects|technical\s+projects|academic\s+projects)\b", re.I),
    "skills": re.compile(r"^(skills|technical\s+skills|skills\s+&\s+tools|core\s+competencies|technologies)\b", re.I),
    "certifications": re.compile(r"^(certifications|certificates|licenses|certifications\s+&\s+licenses|courses\s+&\s+certifications)\b", re.I),
}

DATE_RANGE_PATTERN = re.compile(
    r"\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}/\d{4}|\d{4})\s*(?:-|–|—|to)\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}/\d{4}|\d{4}|present|current)\b",
    re.I,
)


def extract_text_from_pdf(pdf_path: Path) -> str:
    """Extract full plain text from PDF using PyMuPDF."""
    doc = pymupdf.open(str(pdf_path))
    pages_text = []
    for page in doc:
        pages_text.append(page.get_text("text"))
    doc.close()
    return "\n".join(pages_text)


def extract_text_from_docx(docx_path: Path) -> str:
    """Extract plain text from DOCX using python-docx."""
    doc = docx.Document(str(docx_path))
    lines = []
    for p in doc.paragraphs:
        if p.text.strip():
            lines.append(p.text)
    # Also extract text from tables if any
    for table in doc.tables:
        for row in table.rows:
            row_text = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_text:
                lines.append(" | ".join(row_text))
    return "\n".join(lines)


def extract_contact_info(text: str, lines: List[str]) -> Dict[str, str]:
    contact = {
        "full_name": "",
        "email": "",
        "phone": "",
        "location": "",
        "linkedin_url": "",
        "github_url": "",
        "portfolio_url": "",
    }

    # Email
    email_match = re.search(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,7}\b", text)
    if email_match:
        contact["email"] = email_match.group(0).strip()

    # Phone (handles +1-xxx-xxx-xxxx, (xxx) xxx-xxxx, xxx.xxx.xxxx, etc.)
    phone_match = re.search(r"(\+?\d{1,3}[\s.-]?)?(\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}", text)
    if phone_match:
        phone_val = phone_match.group(0).strip()
        # Ensure it looks like an actual phone number (has at least 8 digits)
        digits = re.sub(r"\D", "", phone_val)
        if 8 <= len(digits) <= 15:
            contact["phone"] = phone_val

    # LinkedIn
    linkedin_match = re.search(r"(https?://)?(www\.)?linkedin\.com/(?:in|pub)/([A-Za-z0-9_-]+)/?", text, re.I)
    if linkedin_match:
        contact["linkedin_url"] = linkedin_match.group(0).strip()

    # GitHub
    github_match = re.search(r"(https?://)?(www\.)?github\.com/([A-Za-z0-9_-]+)/?", text, re.I)
    if github_match:
        contact["github_url"] = github_match.group(0).strip()

    # Name heuristic: inspect the first 5 non-empty lines
    for line in lines[:5]:
        cleaned = line.strip()
        if not cleaned:
            continue
        # Avoid lines that contain email, phone, or section headings
        if "@" in cleaned or "linkedin" in cleaned.lower() or "github" in cleaned.lower():
            continue
        if re.search(r"\d", cleaned):
            continue
        # Check length & word count
        words = cleaned.split()
        if 1 <= len(words) <= 4 and len(cleaned) < 50:
            contact["full_name"] = cleaned
            break

    # Location heuristic: look for "City, State" or "City, Country" in early lines
    for line in lines[:8]:
        loc_match = re.search(r"\b([A-Z][a-zA-Z\s]+),\s*([A-Z]{2}|[A-Z][a-zA-Z\s]+)\b", line)
        if loc_match and not any(k in line.lower() for k in ["university", "college", "experience", "education", "developer", "engineer"]):
            contact["location"] = loc_match.group(0).strip()
            break

    return contact


def split_into_sections(lines: List[str]) -> Dict[str, List[str]]:
    """Segment resume text lines into identified sections."""
    sections: Dict[str, List[str]] = {
        "header": [],
        "summary": [],
        "experience": [],
        "education": [],
        "projects": [],
        "skills": [],
        "certifications": [],
        "other": [],
    }

    current_section = "header"

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        # Check if line is a section header (usually short, uppercase or title case)
        if len(stripped) <= 45:
            header_detected = None
            clean_hdr = re.sub(r"[:\-_#=*]+", "", stripped).strip()
            for sec_key, pattern in SECTION_PATTERNS.items():
                if pattern.match(clean_hdr):
                    header_detected = sec_key
                    break

            if header_detected:
                current_section = header_detected
                continue

        sections[current_section].append(stripped)

    return sections


def parse_skills_section(lines: List[str]) -> Dict[str, Any]:
    skills_list: List[str] = []
    skills_categorized: Dict[str, List[str]] = {}

    for line in lines:
        # Check for category colon pattern, e.g. "Languages: Python, JavaScript, Go"
        cat_match = re.match(r"^([^:]{2,30}):\s*(.+)$", line)
        if cat_match:
            category = cat_match.group(1).strip()
            items_raw = cat_match.group(2)
            items = [re.sub(r"^[•\-\*]\s*", "", item).strip() for item in re.split(r"[,|•;]", items_raw) if item.strip()]
            skills_categorized[category] = items
            skills_list.extend(items)
        else:
            # Bullet point or comma separated list
            items = [re.sub(r"^[•\-\*]\s*", "", item).strip() for item in re.split(r"[,|•;]", line) if item.strip()]
            skills_list.extend(items)

    # Deduplicate while preserving order
    seen = set()
    deduped = []
    for s in skills_list:
        clean_s = s.strip()
        if clean_s and clean_s.lower() not in seen and len(clean_s) < 40:
            seen.add(clean_s.lower())
            deduped.append(clean_s)

    return {
        "skills": deduped,
        "skills_categorized": skills_categorized
    }


def parse_experience_section(lines: List[str]) -> List[Dict[str, Any]]:
    entries: List[Dict[str, Any]] = []
    current_entry: Optional[Dict[str, Any]] = None

    for line in lines:
        date_match = DATE_RANGE_PATTERN.search(line)
        is_bullet = line.startswith(("•", "-", "*", "–", "—"))

        if date_match and not is_bullet:
            if current_entry:
                entries.append(current_entry)

            start_d = date_match.group(1)
            end_d = date_match.group(2)
            is_curr = "present" in end_d.lower() or "current" in end_d.lower()

            line_without_dates = line.replace(date_match.group(0), "").strip(" |–—,-")
            parts = [p.strip() for p in re.split(r"[|,–—]", line_without_dates) if p.strip()]

            role = parts[0] if parts else ""
            comp = parts[1] if len(parts) > 1 else ""

            current_entry = {
                "title": role,
                "company": comp,
                "location": "",
                "start_date": start_d,
                "end_date": end_d,
                "is_current": is_curr,
                "bullets": [],
            }
        elif is_bullet:
            bullet_clean = re.sub(r"^[•\-\*–—]\s*", "", line).strip()
            if current_entry:
                current_entry["bullets"].append(bullet_clean)
            elif entries:
                entries[-1]["bullets"].append(bullet_clean)
        else:
            if current_entry and not current_entry["bullets"]:
                if not current_entry["company"] and line != current_entry["title"]:
                    current_entry["company"] = line.strip()
            elif not current_entry:
                current_entry = {
                    "title": line.strip(),
                    "company": "",
                    "location": "",
                    "start_date": "",
                    "end_date": "",
                    "is_current": False,
                    "bullets": [],
                }

    if current_entry:
        entries.append(current_entry)

    return entries


def parse_education_section(lines: List[str]) -> List[Dict[str, Any]]:
    entries: List[Dict[str, Any]] = []
    current_entry: Optional[Dict[str, Any]] = None

    degree_indicators = ["bachelor", "master", "b.s.", "m.s.", "b.tech", "m.tech", "ph.d", "bba", "bsc", "msc", "degree"]

    for line in lines:
        date_match = DATE_RANGE_PATTERN.search(line)
        has_degree = any(deg in line.lower() for deg in degree_indicators)
        is_bullet = line.startswith(("•", "-", "*"))

        if has_degree or (date_match and not is_bullet and not current_entry):
            if current_entry:
                entries.append(current_entry)

            start_d = date_match.group(1) if date_match else ""
            end_d = date_match.group(2) if date_match else ""

            gpa_match = re.search(r"\bGPA:?\s*([0-4]\.\d{1,2}|[0-9]\d?\.\d{1,2}(?:/\d{1,2})?)\b", line, re.I)
            gpa = gpa_match.group(1) if gpa_match else ""

            current_entry = {
                "institution": "",
                "degree": line.strip(),
                "field_of_study": "",
                "start_date": start_d,
                "end_date": end_d,
                "gpa": gpa,
                "highlights": [],
            }
        elif current_entry:
            if is_bullet:
                current_entry["highlights"].append(re.sub(r"^[•\-\*]\s*", "", line).strip())
            elif not current_entry["institution"]:
                current_entry["institution"] = line.strip()
        else:
            current_entry = {
                "institution": line.strip(),
                "degree": "",
                "field_of_study": "",
                "start_date": "",
                "end_date": "",
                "gpa": "",
                "highlights": [],
            }

    if current_entry:
        entries.append(current_entry)

    return entries


def parse_projects_section(lines: List[str]) -> List[Dict[str, Any]]:
    entries: List[Dict[str, Any]] = []
    current_entry: Optional[Dict[str, Any]] = None

    for line in lines:
        is_bullet = line.startswith(("•", "-", "*"))
        if not is_bullet:
            if current_entry:
                entries.append(current_entry)

            parts = [p.strip() for p in re.split(r"[|–—]", line) if p.strip()]
            proj_name = parts[0] if parts else line.strip()
            techs = []
            if len(parts) > 1:
                techs = [t.strip() for t in parts[1].split(",") if t.strip()]

            current_entry = {
                "name": proj_name,
                "role": "",
                "link": "",
                "dates": "",
                "technologies": techs,
                "bullets": [],
            }
        else:
            bullet_clean = re.sub(r"^[•\-\*]\s*", "", line).strip()
            if current_entry:
                current_entry["bullets"].append(bullet_clean)

    if current_entry:
        entries.append(current_entry)

    return entries


def parse_certifications_section(lines: List[str]) -> List[Dict[str, Any]]:
    certs = []
    for line in lines:
        clean = re.sub(r"^[•\-\*]\s*", "", line).strip()
        if clean:
            parts = [p.strip() for p in re.split(r"[|–—,]", clean) if p.strip()]
            certs.append({
                "name": parts[0],
                "issuer": parts[1] if len(parts) > 1 else "",
                "date": parts[2] if len(parts) > 2 else "",
                "credential_id": "",
            })
    return certs


def parse_resume_file(file_path: Path) -> Dict[str, Any]:
    """Primary resume parsing pipeline."""
    suffix = file_path.suffix.lower()
    if suffix == ".pdf":
        raw_text = extract_text_from_pdf(file_path)
    elif suffix in [".docx", ".doc"]:
        raw_text = extract_text_from_docx(file_path)
    else:
        raise ValueError(f"Unsupported file format: {suffix}. Only .pdf and .docx are supported.")

    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    contact = extract_contact_info(raw_text, lines)
    sections = split_into_sections(lines)

    summary_text = "\n".join(sections["summary"]) if sections["summary"] else ""
    skills_data = parse_skills_section(sections["skills"])
    experience_data = parse_experience_section(sections["experience"])
    education_data = parse_education_section(sections["education"])
    projects_data = parse_projects_section(sections["projects"])
    certifications_data = parse_certifications_section(sections["certifications"])

    parsed_content = {
        "contact": contact,
        "summary": summary_text,
        "skills": skills_data["skills"],
        "skills_categorized": skills_data["skills_categorized"],
        "experience": experience_data,
        "education": education_data,
        "projects": projects_data,
        "certifications": certifications_data,
    }

    return {
        "raw_text": raw_text,
        "parsed_content": parsed_content,
        "lines_count": len(lines),
        "word_count": len(raw_text.split()),
    }
