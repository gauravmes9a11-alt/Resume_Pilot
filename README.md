# ResumePilot – AI-Powered Personal Resume Management Agent

ResumePilot is an intelligent, privacy-first personal resume manager. Users upload their existing resume once. As they complete projects, internships, hackathons, certifications, courses, or research, they upload supporting evidence documents. The AI analyzes the evidence, extracts verified facts, drafts ATS-optimized resume additions, and proposes changes. No changes are applied until the user explicitly reviews and approves them.

---

## Architecture Overview

```
ResumePilot/
├── backend/                  # Python FastAPI Backend
│   ├── app/
│   │   ├── models/           # SQLAlchemy Data Models (User, Resume, Version, Achievement, ProposedChange)
│   │   ├── routers/          # API Routers (Health, Resumes, System diagnostics)
│   │   ├── schemas/          # Pydantic Schemas
│   │   ├── services/         # Resume parsers & AI agents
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

### 2. Frontend (React + Vite)
From `frontend/`:
```bash
npm run dev
```
Access the client dashboard at `http://localhost:5173`.

---

## Production Deployment Guide

ResumePilot supports multiple production deployment strategies depending on your infrastructure preferences:

### Option A: Multi-Container Docker Compose (Recommended for Self-Hosting & VPS)

This orchestrates an optimized Nginx web server for the frontend, a production Uvicorn FastAPI backend container, and persistent host volume storage for SQLite database and uploaded files.

1. **Configure Environment**:
   ```bash
   cp .env.example .env
   # Edit .env and supply your OPENAI_API_KEY
   ```

2. **Deploy with 1-Command Script**:
   - **Linux / macOS**:
     ```bash
     chmod +x deploy.sh
     ./deploy.sh
     ```
   - **Windows**:
     ```bat
     deploy.bat
     ```

   *Or manually using Docker Compose:*
   ```bash
   docker-compose up -d --build
   ```

3. **Access the Application**:
   - **Web UI**: `http://localhost` (or your server domain/IP)
   - **API Backend**: `http://localhost:8000`
   - **Swagger Docs**: `http://localhost:8000/docs`

---

### Option B: Single-Container Unified Docker Image (Render, Railway, Fly.io, Cloud Run)

For single-port container platforms where you want a single unified service handling both the SPA dashboard and API:

1. **Build and Test Locally**:
   ```bash
   docker build -t resumepilot:latest -f Dockerfile .
   docker run -d -p 8000:8000 --env-file .env -v $(pwd)/storage:/app/storage resumepilot:latest
   ```

2. **Deploy to Render**:
   - Push your repository to GitHub or GitLab.
   - On Render, select **New Blueprint Instance** and connect the repo (`render.yaml` will auto-configure web service + persistent disk).
   - Set `OPENAI_API_KEY` in Render environment secrets.

3. **Deploy to Railway**:
   - Connect your GitHub repo to Railway.
   - Railway will detect `railway.json` and build the root `Dockerfile`.
   - Add a persistent volume mounted to `/app/storage`.
   - Configure `OPENAI_API_KEY` under Service Variables.

4. **Deploy to Fly.io**:
   ```bash
   fly launch
   fly volumes create resumepilot_storage --size 1
   fly secrets set OPENAI_API_KEY=your_key_here
   fly deploy
   ```

---

### Option C: Bare Metal / Traditional VPS (Ubuntu / Debian + systemd + Nginx)

1. **Build the Frontend**:
   ```bash
   cd frontend
   npm install
   npm run build
   ```

2. **Configure Python Environment**:
   ```bash
   cd ../backend
   python3 -m venv venv
   source venv/bin/activate
   pip install --upgrade pip
   pip install -r requirements.txt
   ```

3. **Create systemd Service (`/etc/systemd/system/resumepilot.service`)**:
   ```ini
   [Unit]
   Description=ResumePilot FastAPI Service
   After=network.target

   [Service]
   User=www-data
   Group=www-data
   WorkingDirectory=/var/www/ResumePilot/backend
   EnvironmentFile=/var/www/ResumePilot/.env
   ExecStart=/var/www/ResumePilot/backend/venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
   Restart=always

   [Install]
   WantedBy=multi-user.target
   ```

4. **Nginx Reverse Proxy Block**:
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;

       location /api/ {
           proxy_pass http://127.0.0.1:8000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }

       location / {
           root /var/www/ResumePilot/frontend/dist;
           try_files $uri $uri/ /index.html;
       }
   }
   ```

---

## Environment Variables Matrix

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `ENVIRONMENT` | `production` | Operational mode (`production` / `development`) |
| `DEBUG` | `false` | Enable or disable debug error stack traces |
| `HOST` | `0.0.0.0` | Network interface to bind backend |
| `PORT` | `8000` | Port for backend API server |
| `OPENAI_API_KEY` | *(Required)* | Secret key for AI resume parsing, generation & ATS optimization |
| `DATABASE_URL` | `sqlite:///./storage/resumepilot.db` | SQLite or PostgreSQL connection string |
| `CORS_ORIGINS` | Comma-separated list | Permitted origins for frontend browser access |

