#!/usr/bin/env bash
set -euo pipefail

echo "=================================================="
echo "    ResumePilot - Production Deployment Script   "
echo "=================================================="

# Check if docker is installed
if ! command -v docker &> /dev/null; then
    echo "Error: Docker is not installed. Please install Docker first."
    exit 1
fi

# Ensure .env file exists
if [ ! -f .env ]; then
    echo "Creating .env from .env.example..."
    cp .env.example .env
    echo "NOTE: Please set your OPENAI_API_KEY in .env before running production AI features."
fi

# Create persistent storage directories
echo "Ensuring persistent storage directories exist..."
mkdir -p storage/resumes storage/uploads

# Mode selection
MODE="${1:-compose}"

if [ "$MODE" = "single" ]; then
    echo "Building and launching single-container deployment..."
    docker build -t resumepilot:latest -f Dockerfile .
    docker stop resumepilot-app 2>/dev/null || true
    docker rm resumepilot-app 2>/dev/null || true
    docker run -d \
        --name resumepilot-app \
        -p 8000:8000 \
        --env-file .env \
        -v "$(pwd)/storage:/app/storage" \
        --restart unless-stopped \
        resumepilot:latest
    echo "ResumePilot is online at http://localhost:8000"
else
    echo "Deploying via Docker Compose..."
    if command -v docker-compose &> /dev/null; then
        COMPOSE_CMD="docker-compose"
    else
        COMPOSE_CMD="docker compose"
    fi

    $COMPOSE_CMD down
    $COMPOSE_CMD up -d --build
    echo "ResumePilot multi-container stack deployed!"
    echo "Frontend UI: http://localhost"
    echo "Backend API: http://localhost:8000"
    echo "Swagger Docs: http://localhost:8000/docs"
fi

echo "Deployment complete."

