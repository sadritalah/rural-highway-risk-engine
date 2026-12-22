"""Request, response, and error models matching API_CONTRACT.md and advisory.schema.json."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field, field_validator

from app.models.road_segment import RoadSegmentFeatureCollection


RiskLevel = Literal["low", "moderate", "high", "critical", "unknown"]
ConfidenceLevel = Literal["low", "medium", "high"]
FactorStatus = Literal["present", "absent", "unknown", "stale"]
AdvisoryPriority = Literal["low", "moderate", "high", "critical"]


class LocationInput(BaseModel):
    """Client location payload."""

    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    accuracy_m: Optional[float] = Field(default=None, gt=0)
    heading_deg: Optional[float] = Field(default=None, ge=0.0, lt=360.0)
    speed_kph: Optional[float] = Field(default=None, ge=0.0)


class NearbyRiskRequest(BaseModel):
    """POST /api/v1/risk/nearby request body."""

    location: LocationInput
    lookahead_m: float = Field(default=800.0, ge=100.0, le=3000.0)
    include_weather: bool = True
    mode: Literal["live", "demo"] = "live"


class MatchInfo(BaseModel):
    """Road segment match metadata."""

    segment_id: str
    distance_to_segment_m: float = Field(ge=0)
    match_confidence: ConfidenceLevel


class UpcomingSegmentInfo(BaseModel):
    """Upcoming road segment summary."""

    segment_id: str
    road_name: Optional[str] = None
    distance_ahead_m: float = Field(ge=0)
    length_m: Optional[float] = Field(default=None, ge=0)


class RiskFactor(BaseModel):
    """Individual explainable risk factor."""

    code: str
    label: str
    contribution: Optional[int] = Field(default=None, ge=0)
    status: FactorStatus
    source: Optional[str] = None


class RiskAssessment(BaseModel):
    """Deterministic risk index assessment (0-100, not crash probability)."""

    score: int = Field(ge=0, le=100)
    level: RiskLevel
    confidence: ConfidenceLevel
    factors: list[RiskFactor] = Field(default_factory=list)


class AdvisoryPayload(BaseModel):
    """Driver-facing advisory payload."""

    type: str
    message: str
    recommended_speed_kph: Optional[float] = Field(default=None, ge=0)
    speed_advisory_basis: Optional[str] = None
    valid_for_m: Optional[float] = Field(default=None, ge=0)
    priority: AdvisoryPriority


class DataQualityInfo(BaseModel):
    """Disclosure of input data freshness and availability."""

    road_data: str
    weather: str
    traffic_speed: str
    offline: bool = False


class NearbyRiskResponse(BaseModel):
    """POST /api/v1/risk/nearby response body."""

    request_id: str
    generated_at: datetime
    calculation_mode: Literal["server", "offline_static", "demo"] = "server"
    risk_model_version: str
    match: MatchInfo
    upcoming_segment: UpcomingSegmentInfo
    risk: RiskAssessment
    advisory: AdvisoryPayload
    data_quality: DataQualityInfo


class DemoRoutePackageResponse(BaseModel):
    """GET /api/v1/packages/demo-route response body."""

    package_id: str
    created_at: datetime
    expires_at: Optional[datetime] = None
    data_kind: str
    risk_model_version: str
    features: RoadSegmentFeatureCollection


class ErrorDetail(BaseModel):
    """Standard API error detail."""

    code: str
    message: str
    request_id: Optional[str] = None


class ErrorResponse(BaseModel):
    """Standard API error envelope."""

    error: ErrorDetail
