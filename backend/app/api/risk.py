"""Nearby risk evaluation endpoint."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Request

from app.api.deps import ApiError, get_container
from app.core.config import settings
from app.core.logging import get_logger
from app.models.advisory import (
    DataQualityInfo,
    MatchInfo,
    NearbyRiskRequest,
    NearbyRiskResponse,
    UpcomingSegmentInfo,
)
from app.models.weather import SpeedObservation, WeatherCondition

router = APIRouter(prefix="/api/v1/risk", tags=["risk"])
logger = get_logger(__name__)


@router.post("/nearby", response_model=NearbyRiskResponse)
async def evaluate_nearby_risk(
    payload: NearbyRiskRequest,
    request: Request,
) -> NearbyRiskResponse:
    """Match GPS coordinate to nearest road segment and compute explainable risk advisory."""
    request_id = f"req-{uuid.uuid4().hex[:8]}"
    container = get_container(request)
    segments = container.segment_repo.list_all()

    match_result = container.segment_matcher.match(
        latitude=payload.location.latitude,
        longitude=payload.location.longitude,
        segments=segments,
        accuracy_m=payload.location.accuracy_m,
        heading_deg=payload.location.heading_deg,
        lookahead_m=payload.lookahead_m,
    )

    if match_result is None:
        logger.info(
            "No road segment matched within threshold.",
            extra={
                "extra_fields": {
                    "request_id": request_id,
                    "mode": payload.mode,
                }
            },
        )
        raise ApiError(
            status_code=404,
            code="NO_ROAD_MATCH",
            message="No suitable road segment was found within the matching threshold.",
            request_id=request_id,
        )

    target_seg = match_result.upcoming_segment
    seg_id = target_seg.properties.segment_id

    weather: WeatherCondition | None = None
    if payload.include_weather:
        try:
            weather = await container.weather_provider.get_conditions(
                latitude=payload.location.latitude,
                longitude=payload.location.longitude,
                segment_id=seg_id,
            )
        except Exception:
            logger.warning(
                "Weather provider failed; continuing with unavailable weather.",
                extra={"extra_fields": {"request_id": request_id, "segment_id": seg_id}},
            )
            weather = WeatherCondition(status="unavailable", source="unavailable")

    speed_obs: SpeedObservation | None = None
    try:
        speed_obs = await container.speed_provider.get_segment_speed(segment_id=seg_id)
    except Exception:
        logger.warning(
            "Speed provider failed; continuing with unavailable speed.",
            extra={"extra_fields": {"request_id": request_id, "segment_id": seg_id}},
        )
        speed_obs = SpeedObservation(segment_id=seg_id, status="unavailable", source="unavailable")

    risk = container.risk_engine.evaluate(
        segment=target_seg,
        match_confidence=match_result.match_confidence,
        weather=weather,
        speed_obs=speed_obs,
        include_weather=payload.include_weather,
    )
    advisory = container.advisory_builder.build(segment=target_seg, risk=risk)

    road_data_quality = (
        "current_for_demo"
        if target_seg.properties.data_kind in ("demo", "simulated")
        else target_seg.properties.data_kind
    )
    if not payload.include_weather:
        weather_quality = "excluded"
    elif weather is None:
        weather_quality = "unavailable"
    elif weather.is_simulated and weather.status == "available":
        weather_quality = "simulated_available"
    else:
        weather_quality = weather.status

    if speed_obs is None:
        speed_quality = "unavailable"
    elif speed_obs.is_simulated and speed_obs.status == "available":
        speed_quality = "simulated_available"
    else:
        speed_quality = speed_obs.status

    logger.info(
        "Evaluated nearby road risk.",
        extra={
            "extra_fields": {
                "request_id": request_id,
                "segment_id": seg_id,
                "risk_score": risk.score,
                "risk_level": risk.level,
                "mode": payload.mode,
            }
        },
    )

    return NearbyRiskResponse(
        request_id=request_id,
        generated_at=datetime.now(timezone.utc),
        calculation_mode="demo" if payload.mode == "demo" else "server",
        risk_model_version=settings.risk_model_version,
        match=MatchInfo(
            segment_id=match_result.matched_segment.properties.segment_id,
            distance_to_segment_m=match_result.distance_to_segment_m,
            match_confidence=match_result.match_confidence,
        ),
        upcoming_segment=UpcomingSegmentInfo(
            segment_id=seg_id,
            road_name=target_seg.properties.road_name,
            distance_ahead_m=match_result.distance_ahead_m,
            length_m=target_seg.properties.length_m,
        ),
        risk=risk,
        advisory=advisory,
        data_quality=DataQualityInfo(
            road_data=road_data_quality,
            weather=weather_quality,
            traffic_speed=speed_quality,
            offline=False,
        ),
    )
