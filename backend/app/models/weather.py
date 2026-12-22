"""Normalized weather and aggregate speed observation models."""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


ProviderStatus = Literal["available", "stale", "unavailable"]


class WeatherCondition(BaseModel):
    """Normalized weather observation matching API_CONTRACT.md section 5."""

    observed_at: Optional[datetime] = None
    source: str = "unavailable"
    is_simulated: bool = False
    rainfall_mm_per_hour: Optional[float] = Field(default=None, ge=0)
    visibility_m: Optional[float] = Field(default=None, ge=0)
    fog: Optional[bool] = None
    wind_kph: Optional[float] = Field(default=None, ge=0)
    status: ProviderStatus = "unavailable"


class SpeedObservation(BaseModel):
    """Aggregated segment-level speed observation (no individual traces)."""

    segment_id: str
    observed_at: Optional[datetime] = None
    source: str = "unavailable"
    is_simulated: bool = False
    sample_count: Optional[int] = Field(default=None, ge=0)
    median_speed_kph: Optional[float] = Field(default=None, ge=0)
    p85_speed_kph: Optional[float] = Field(default=None, ge=0)
    status: ProviderStatus = "unavailable"
