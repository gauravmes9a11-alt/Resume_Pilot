from app.routers.health import router as health_router
from app.routers.resumes import router as resumes_router
from app.routers.achievements import router as achievements_router
from app.routers.analysis import router as analysis_router
from app.routers.proposals import router as proposals_router
from app.routers.profile import router as profile_router

__all__ = [
    "health_router",
    "resumes_router",
    "achievements_router",
    "analysis_router",
    "proposals_router",
    "profile_router",
]
