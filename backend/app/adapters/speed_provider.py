"""Aggregated floating-car speed provider abstraction and fixture/unavailable states."""

from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Optional

from app.core.config import settings
from app.models.weather import SpeedObservation


class SpeedProvider(ABC):
    """Abstract provider for aggregated segment-level speed observations."""

    @abstractmethod
    async def get_segment_speed(
        self,
        segment_id: str,
        now: Optional[datetime] = None,
    ) -> SpeedObservation:
        """Return aggregated speed statistics for a segment (never individual traces)."""


class UnavailableSpeedProvider(SpeedProvider):
    """Default provider when no legitimate floating-car speed feed is configured."""

    async def get_segment_speed(
        self,
        segment_id: str,
        now: Optional[datetime] = None,
    ) -> SpeedObservation:
        return SpeedObservation(
            segment_id=segment_id,
            observed_at=None,
            source="unavailable",
            is_simulated=False,
            sample_count=None,
            median_speed_kph=None,
            p85_speed_kph=None,
            status="unavailable",
        )


class DemoFixtureSpeedProvider(SpeedProvider):
    """Deterministic simulated aggregate speed provider for demo/testing."""

    def __init__(
        self,
        fixtures: Optional[dict[str, dict]] = None,
        stale_after_seconds: int = settings.speed_stale_seconds,
        min_sample_count: int = settings.speed_min_sample_count,
    ) -> None:
        self.fixtures = fixtures or {}
        self.stale_after_seconds = stale_after_seconds
        self.min_sample_count = min_sample_count

    async def get_segment_speed(
        self,
        segment_id: str,
        now: Optional[datetime] = None,
    ) -> SpeedObservation:
        item = self.fixtures.get(segment_id)
        if not item:
            return SpeedObservation(
                segment_id=segment_id,
                observed_at=None,
                source="demo_fixture",
                is_simulated=True,
                status="unavailable",
            )

        ref_now = now or datetime.now(timezone.utc)
        observed_at = item.get("observed_at") or ref_now
        if isinstance(observed_at, str):
            observed_at = datetime.fromisoformat(observed_at.replace("Z", "+00:00"))

        sample_count = item.get("sample_count", 0)
        if sample_count < self.min_sample_count:
            return SpeedObservation(
                segment_id=segment_id,
                observed_at=observed_at,
                source=item.get("source", "demo_fixture"),
                is_simulated=True,
                sample_count=sample_count,
                median_speed_kph=None,
                p85_speed_kph=None,
                status="unavailable",
            )

        age_seconds = (ref_now - observed_at).total_seconds()
        is_stale = age_seconds > self.stale_after_seconds

        return SpeedObservation(
            segment_id=segment_id,
            observed_at=observed_at,
            source=item.get("source", "demo_fixture"),
            is_simulated=True,
            sample_count=sample_count,
            median_speed_kph=item.get("median_speed_kph"),
            p85_speed_kph=item.get("p85_speed_kph"),
            status="stale" if is_stale else "available",
        )
