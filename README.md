# ResumePilot – AI-Powered Personal Resume Management Agent

ResumePilot is an intelligent, privacy-first personal resume manager. Users upload their existing resume once. As they complete projects, internships, hackathons, certifications, courses, or research, they upload supporting evidence documents. The AI analyzes the evidence, extracts verified facts, drafts ATS-optimized resume additions, and proposes changes. No changes are applied until the user explicitly reviews and approves them.

---

## Architecture Overview

```
ResumePilot/
├── backend/                  # Python FastAPI Backend
│   ├── app/
│   │   ├── models/           # SQLAlchemy Data Models (User, Resume, Version, Achievement, ProposedChange)
│   │   ├── routers/          # API Routers (Health, System diagnostics)
│   │   ├── schemas/          # Pydantic Schemas
│   │   ├── config.py         # App configuration & path resolver
│   │   ├── database.py       # SQLite connection & session manager
│   │   └── main.py           # FastAPI entrypoint & middleware
│   ├── requirements.txt      # Dependencies (FastAPI, PyMuPDF, python-docx, ReportLab, OpenAI, SQLAlchemy)
│   ├── run.py                # Server execution script (uvicorn)
│   ├── test_health.py        # Foundation endpoint test script
│   └── .env.example          # Environment variables template
├── frontend/                 # React + Vite + Tailwind CSS Frontend
│   ├── src/
│   │   ├── services/         # API integration client
│   │   ├── App.jsx           # Dark navy & teal dashboard shell
│   │   ├── main.jsx          # React DOM entrypoint
│   │   └── index.css         # Tailwind & custom typography rules
│   ├── package.json          # Node dependencies
│   ├── vite.config.js        # Vite config
│   ├── tailwind.config.js    # Custom navy & teal palette
│   └── postcss.config.js     # PostCSS setup
└── storage/                  # Local Persistent Storage
    ├── resumepilot.db        # SQLite database
    ├── resumes/              # Generated & uploaded resume files
    └── uploads/              # Supporting achievement documents
```

---

## Running the Project

### 1. Backend (FastAPI)
From the project root:
```bash
# Run using the configured virtual environment
backend\venv\Scripts\python.exe backend\run.py
```
The API server starts at `http://127.0.0.1:8000`.
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/v1/system/health`

### 2. Frontend (React + Vite)
From the `frontend/` directory:
```bash
npm.cmd run dev
```
The frontend dev server runs at `http://localhost:5173`.
