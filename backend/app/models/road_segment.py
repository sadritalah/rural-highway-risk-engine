"""Road segment GeoJSON models matching contracts/road-segment.schema.json."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator


CurvatureClass = Literal["straight", "gentle", "moderate", "sharp", "unknown"]
VisibilityClass = Literal["normal", "restricted", "blind_curve", "unknown"]
HistoricalRiskLevel = Literal["low", "medium", "high", "unknown"]
DataKind = Literal["verified", "derived", "demo", "simulated"]


class LineStringGeometry(BaseModel):
    """GeoJSON LineString geometry in WGS84 [longitude, latitude] order."""

    type: Literal["LineString"] = "LineString"
    coordinates: list[list[float]] = Field(min_length=2)

    @field_validator("coordinates")
    @classmethod
    def validate_coordinates(cls, coords: list[list[float]]) -> list[list[float]]:
        if len(coords) < 2:
            raise ValueError("LineString must contain at least 2 coordinate pairs.")
        for idx, pt in enumerate(coords):
            if len(pt) not in (2, 3):
                raise ValueError(f"Coordinate at index {idx} must have 2 or 3 elements.")
            lon, lat = pt[0], pt[1]
            if not (-180.0 <= lon <= 180.0):
                raise ValueError(f"Longitude {lon} at index {idx} out of range [-180, 180].")
            if not (-90.0 <= lat <= 90.0):
                raise ValueError(f"Latitude {lat} at index {idx} out of range [-90, 90].")
        return coords


class RoadSegmentProperties(BaseModel):
    """Properties for a road segment feature."""

    segment_id: str = Field(min_length=1)
    road_name: Optional[str] = None
    road_class: str = Field(min_length=1)
    length_m: Optional[float] = Field(default=None, ge=0)
    curvature_class: CurvatureClass = "unknown"
    curve_radius_m: Optional[float] = Field(default=None, gt=0)
    visibility_class: VisibilityClass = "unknown"
    overtaking_restricted: bool = False
    historical_risk_level: HistoricalRiskLevel = "unknown"
    posted_speed_kph: Optional[float] = Field(default=None, ge=0)
    data_kind: DataKind
    source: Optional[str] = None


class RoadSegmentFeature(BaseModel):
    """GeoJSON Feature representing a single road segment."""

    type: Literal["Feature"] = "Feature"
    geometry: LineStringGeometry
    properties: RoadSegmentProperties


class RoadSegmentFeatureCollection(BaseModel):
    """GeoJSON FeatureCollection of road segments."""

    type: Literal["FeatureCollection"] = "FeatureCollection"
    name: Optional[str] = None
    features: list[RoadSegmentFeature] = Field(default_factory=list)
