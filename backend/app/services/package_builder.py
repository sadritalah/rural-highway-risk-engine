"""Offline route/area package builder."""

from __future__ import annotations

from datetime import datetime, timezone

from app.core.config import settings
from app.models.advisory import DemoRoutePackageResponse
from app.models.road_segment import RoadSegmentFeatureCollection
from app.repositories.segment_repository import SegmentRepository


class PackageBuilder:
    """Builds bounded static GeoJSON packages for offline client fallback."""

    def __init__(self, repo: SegmentRepository) -> None:
        self.repo = repo

    def build_demo_route_package(self) -> DemoRoutePackageResponse:
        features = self.repo.list_all()
        collection = RoadSegmentFeatureCollection(
            type="FeatureCollection",
            name="Fictional Demo Route — Static Offline Package (Simulated Data)",
            features=features,
        )
        return DemoRoutePackageResponse(
            package_id="demo-route-v1",
            created_at=datetime.now(timezone.utc),
            expires_at=None,
            data_kind="demo_static",
            risk_model_version=settings.risk_model_version,
            features=collection,
        )
