@echo off
echo ==================================================
echo     ResumePilot - Production Deployment Script
echo ==================================================

REM Check if docker is available
where docker >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Docker is not installed or not in PATH. Please install Docker Desktop.
    exit /b 1
)

REM Copy .env if not exists
if not exist .env (
    echo Creating .env from .env.example...
    copy .env.example .env
    echo NOTE: Please set your OPENAI_API_KEY in .env before running production AI features.
)

REM Ensure local storage directories exist
if not exist storage\resumes mkdir storage\resumes
if not exist storage\uploads mkdir storage\uploads

echo Deploying via Docker Compose...
docker-compose down
docker-compose up -d --build

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ==================================================
    echo Deployment succeeded!
    echo Frontend UI:  http://localhost
    echo Backend API:  http://localhost:8000
    echo API Docs:     http://localhost:8000/docs
    echo ==================================================
) else (
    echo Deployment encountered an error. Check Docker output above.
)

