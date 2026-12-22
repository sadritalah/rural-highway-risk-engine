"""Application configuration and configurable risk-engine parameters."""

from __future__ import annotations

from pathlib import Path
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = BASE_DIR.parent


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "rural-highway-risk-engine"
    api_version: str = "v1"
    risk_model_version: str = "0.1.0"
    environment: str = "development"
    log_level: str = "INFO"

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"

    road_segments_geojson_path: str = str(REPO_ROOT / "data" / "sample-road-segments.geojson")
    weather_fixture_path: str = str(REPO_ROOT / "data" / "sample-weather.json")
    sqlite_db_path: str = str(BASE_DIR / "data" / "risk_engine.db")

    # Geospatial matching thresholds
    max_match_distance_m: float = Field(default=150.0, gt=0)
    ambiguous_match_delta_m: float = Field(default=15.0, ge=0)
    poor_gps_accuracy_m: float = Field(default=35.0, gt=0)
    default_lookahead_m: float = Field(default=800.0, ge=100, le=3000)

    # Provider modes & freshness
    weather_provider_mode: str = "demo_fixture"
    speed_provider_mode: str = "unavailable"
    weather_stale_seconds: int = Field(default=1800, gt=0)
    speed_stale_seconds: int = Field(default=900, gt=0)
    weather_api_key: str = ""

    # Prototype risk weights and thresholds (RISK_MODEL.md)
    weight_sharp_curve: int = 20
    weight_moderate_curve: int = 10
    weight_blind_curve: int = 20
    weight_restricted_visibility: int = 12
    weight_crash_high: int = 20
    weight_crash_medium: int = 12
    weight_crash_low: int = 4
    weight_rain_heavy: int = 12
    weight_rain_moderate: int = 7
    weight_rain_light: int = 3
    weight_fog_severe: int = 15
    weight_fog_moderate: int = 8
    weight_speed_anomaly: int = 13

    rain_heavy_mm_per_hr: float = 10.0
    rain_moderate_mm_per_hr: float = 2.5
    fog_severe_visibility_m: float = 500.0
    fog_moderate_visibility_m: float = 1000.0

    # Speed anomaly thresholds (only used when legitimate aggregate speed is available)
    speed_min_sample_count: int = 5
    speed_anomaly_excess_kph: float = 15.0
    default_rural_reference_speed_kph: float = 60.0

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def resolve_path(self, raw_path: str) -> Path:
        path = Path(raw_path)
        if not path.is_absolute():
            return (BASE_DIR / path).resolve()
        return path


settings = Settings()
