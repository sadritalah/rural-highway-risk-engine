"""Offline route/area package endpoint."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Request

from app.api.deps import ApiError, get_container
from app.models.advisory import DemoRoutePackageResponse

router = APIRouter(prefix="/api/v1/packages", tags=["packages"])


@router.get("/demo-route", response_model=DemoRoutePackageResponse)
async def get_demo_route_package(request: Request) -> DemoRoutePackageResponse:
    """Return a bounded static GeoJSON package for offline fallback."""
    container = get_container(request)
    package = container.package_builder.build_demo_route_package()
    if not package.features.features:
        raise ApiError(
            status_code=404,
            code="PACKAGE_NOT_FOUND",
            message="Demo route package has no available road segments.",
            request_id=f"req-{uuid.uuid4().hex[:8]}",
        )
    return package
