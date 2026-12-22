"""Weather provider abstraction and deterministic demo fixture implementation."""

from __future__ import annotations

import json
from abc import ABC, abstractmethod
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from app.core.config import settings
from app.models.weather import WeatherCondition


class WeatherProvider(ABC):
    """Abstract weather provider interface."""

    @abstractmethod
    async def get_conditions(
        self,
        latitude: float,
        longitude: float,
        segment_id: Optional[str] = None,
        now: Optional[datetime] = None,
    ) -> WeatherCondition:
        """Fetch normalized weather conditions for the given location/segment."""


class UnavailableWeatherProvider(WeatherProvider):
    """Fallback provider when weather data is unavailable."""

    async def get_conditions(
        self,
        latitude: float,
        longitude: float,
        segment_id: Optional[str] = None,
        now: Optional[datetime] = None,
    ) -> WeatherCondition:
        return WeatherCondition(
            observed_at=None,
            source="unavailable",
            is_simulated=False,
            rainfall_mm_per_hour=None,
            visibility_m=None,
            fog=None,
            wind_kph=None,
            status="unavailable",
        )


class DemoFixtureWeatherProvider(WeatherProvider):
    """Deterministic weather provider backed by data/sample-weather.json."""

    def __init__(
        self,
        fixture_path: Optional[Path] = None,
        stale_after_seconds: int = settings.weather_stale_seconds,
        use_live_demo_clock: bool = True,
    ) -> None:
        self.fixture_path = fixture_path or settings.resolve_path(settings.weather_fixture_path)
        self.stale_after_seconds = stale_after_seconds
        self.use_live_demo_clock = use_live_demo_clock
        self._scenarios: dict[str, dict] = {}
        self._load()

    def _load(self) -> None:
        if not self.fixture_path.exists():
            return
        raw = json.loads(self.fixture_path.read_text(encoding="utf-8"))
        for item in raw.get("demo_scenarios", []):
            seg_id = item.get("segment_id")
            if seg_id:
                self._scenarios[seg_id] = item

    async def get_conditions(
        self,
        latitude: float,
        longitude: float,
        segment_id: Optional[str] = None,
        now: Optional[datetime] = None,
    ) -> WeatherCondition:
        if not segment_id or segment_id not in self._scenarios:
            return WeatherCondition(
                observed_at=None,
                source="demo_fixture",
                is_simulated=True,
                rainfall_mm_per_hour=None,
                visibility_m=None,
                fog=None,
                wind_kph=None,
                status="unavailable",
            )

        item = self._scenarios[segment_id]
        ref_now = now or datetime.now(timezone.utc)

        if self.use_live_demo_clock:
            observed_at = ref_now
        else:
            raw_ts = item.get("observed_at")
            observed_at = (
                datetime.fromisoformat(raw_ts.replace("Z", "+00:00"))
                if raw_ts
                else ref_now
            )

        age_seconds = (ref_now - observed_at).total_seconds()
        is_stale = age_seconds > self.stale_after_seconds

        return WeatherCondition(
            observed_at=observed_at,
            source=item.get("source", "demo_fixture"),
            is_simulated=bool(item.get("is_simulated", True)),
            rainfall_mm_per_hour=item.get("rainfall_mm_per_hour"),
            visibility_m=item.get("visibility_m"),
            fog=item.get("fog"),
            wind_kph=item.get("wind_kph"),
            status="stale" if is_stale else "available",
        )
