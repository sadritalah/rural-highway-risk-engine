"""Health check endpoint."""

from fastapi import APIRouter

from app.core.config import settings

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    """Return service health and API version."""
    return {
        "status": "ok",
        "service": settings.app_name,
        "api_version": settings.api_version,
    }
