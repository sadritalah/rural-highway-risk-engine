"""Segment lookup endpoint."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Request

from app.api.deps import ApiError, get_container
from app.models.road_segment import RoadSegmentFeature

router = APIRouter(prefix="/api/v1/segments", tags=["segments"])


@router.get("/{segment_id}", response_model=RoadSegmentFeature)
async def get_segment(segment_id: str, request: Request) -> RoadSegmentFeature:
    """Return segment attributes and geometry, or 404 SEGMENT_NOT_FOUND."""
    container = get_container(request)
    segment = container.segment_repo.get_by_id(segment_id)
    if segment is None:
        raise ApiError(
            status_code=404,
            code="SEGMENT_NOT_FOUND",
            message=f"No road segment found for segment_id '{segment_id}'.",
            request_id=f"req-{uuid.uuid4().hex[:8]}",
        )
    return segment
