"""Seed SQLite repository from the configured sample GeoJSON."""

from __future__ import annotations

from app.core.config import settings
from app.core.logging import get_logger
from app.repositories.segment_repository import SegmentRepository

logger = get_logger(__name__)


def seed_repository(repo: SegmentRepository) -> int:
    """Load sample road segments into the repository."""
    geojson_path = settings.resolve_path(settings.road_segments_geojson_path)
    loaded = repo.load_from_geojson(geojson_path)
    logger.info(
        "Seeded road segments into repository.",
        extra={"extra_fields": {"segment_count": loaded, "source": str(geojson_path.name)}},
    )
    return loaded
