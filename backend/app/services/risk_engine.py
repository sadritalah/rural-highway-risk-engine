"""Deterministic, explainable rule-based risk engine (0-100 prototype index)."""

from __future__ import annotations

from typing import Optional

from app.core.config import Settings, settings
from app.models.advisory import ConfidenceLevel, RiskAssessment, RiskFactor, RiskLevel
from app.models.road_segment import RoadSegmentFeature
from app.models.weather import SpeedObservation, WeatherCondition


class RiskEngine:
    """Computes a deterministic 0-100 prototype risk index and separate confidence."""

    def __init__(self, cfg: Settings = settings) -> None:
        self.cfg = cfg

    def evaluate(
        self,
        segment: RoadSegmentFeature,
        match_confidence: ConfidenceLevel,
        weather: Optional[WeatherCondition] = None,
        speed_obs: Optional[SpeedObservation] = None,
        include_weather: bool = True,
    ) -> RiskAssessment:
        """Evaluate all risk factors independently and combine into a bounded score."""
        factors: list[RiskFactor] = [
            self._score_curvature(segment),
            self._score_visibility(segment),
            self._score_historical_crash_risk(segment),
            self._score_rain(weather, include_weather=include_weather),
            self._score_fog_visibility(weather, include_weather=include_weather),
            self._score_speed_anomaly(segment, speed_obs),
        ]

        raw_sum = sum(f.contribution for f in factors if f.contribution is not None)
        score = max(0, min(100, int(raw_sum)))
        level = self._map_score_to_level(score)
        confidence = self._compute_confidence(
            match_confidence=match_confidence,
            factors=factors,
            segment=segment,
        )

        return RiskAssessment(
            score=score,
            level=level,
            confidence=confidence,
            factors=factors,
        )

    def _score_curvature(self, segment: RoadSegmentFeature) -> RiskFactor:
        curv = segment.properties.curvature_class
        if curv == "sharp":
            return RiskFactor(
                code="SHARP_CURVE",
                label="Sharp curve",
                contribution=self.cfg.weight_sharp_curve,
                status="present",
                source="road_dataset",
            )
        if curv == "moderate":
            return RiskFactor(
                code="SHARP_CURVE",
                label="Moderate curve",
                contribution=self.cfg.weight_moderate_curve,
                status="present",
                source="road_dataset",
            )
        if curv in ("gentle", "straight"):
            return RiskFactor(
                code="SHARP_CURVE",
                label="Curvature",
                contribution=0,
                status="absent",
                source="road_dataset",
            )
        return RiskFactor(
            code="SHARP_CURVE",
            label="Curvature unknown",
            contribution=None,
            status="unknown",
            source="road_dataset",
        )

    def _score_visibility(self, segment: RoadSegmentFeature) -> RiskFactor:
        vis = segment.properties.visibility_class
        if vis == "blind_curve" or segment.properties.overtaking_restricted:
            return RiskFactor(
                code="RESTRICTED_VISIBILITY",
                label="Blind curve / overtaking restricted",
                contribution=self.cfg.weight_blind_curve,
                status="present",
                source="road_dataset",
            )
        if vis == "restricted":
            return RiskFactor(
                code="RESTRICTED_VISIBILITY",
                label="Restricted visibility",
                contribution=self.cfg.weight_restricted_visibility,
                status="present",
                source="road_dataset",
            )
        if vis == "normal":
            return RiskFactor(
                code="RESTRICTED_VISIBILITY",
                label="Visibility",
                contribution=0,
                status="absent",
                source="road_dataset",
            )
        return RiskFactor(
            code="RESTRICTED_VISIBILITY",
            label="Visibility unknown",
            contribution=None,
            status="unknown",
            source="road_dataset",
        )

    def _score_historical_crash_risk(self, segment: RoadSegmentFeature) -> RiskFactor:
        level = segment.properties.historical_risk_level
        if level == "high":
            return RiskFactor(
                code="HISTORICAL_CRASH_RISK",
                label="High historical crash-risk indicator",
                contribution=self.cfg.weight_crash_high,
                status="present",
                source="road_dataset",
            )
        if level == "medium":
            return RiskFactor(
                code="HISTORICAL_CRASH_RISK",
                label="Medium historical crash-risk indicator",
                contribution=self.cfg.weight_crash_medium,
                status="present",
                source="road_dataset",
            )
        if level == "low":
            return RiskFactor(
                code="HISTORICAL_CRASH_RISK",
                label="Low historical crash-risk indicator",
                contribution=self.cfg.weight_crash_low,
                status="present",
                source="road_dataset",
            )
        return RiskFactor(
            code="HISTORICAL_CRASH_RISK",
            label="Historical crash risk unknown",
            contribution=None,
            status="unknown",
            source="road_dataset",
        )

    def _score_rain(
        self,
        weather: Optional[WeatherCondition],
        include_weather: bool,
    ) -> RiskFactor:
        if not include_weather or weather is None or weather.status == "unavailable":
            return RiskFactor(
                code="RAIN_WET_WEATHER",
                label="Rain / wet weather unavailable",
                contribution=None,
                status="unknown",
                source=weather.source if weather else "unavailable",
            )
        if weather.status == "stale":
            return RiskFactor(
                code="RAIN_WET_WEATHER",
                label="Rain / wet weather stale",
                contribution=None,
                status="stale",
                source=weather.source,
            )
        rain = weather.rainfall_mm_per_hour
        if rain is None:
            return RiskFactor(
                code="RAIN_WET_WEATHER",
                label="Rain / wet weather unknown",
                contribution=None,
                status="unknown",
                source=weather.source,
            )
        if rain >= self.cfg.rain_heavy_mm_per_hr:
            return RiskFactor(
                code="RAIN_WET_WEATHER",
                label="Heavy rain reported",
                contribution=self.cfg.weight_rain_heavy,
                status="present",
                source=weather.source,
            )
        if rain >= self.cfg.rain_moderate_mm_per_hr:
            return RiskFactor(
                code="RAIN_WET_WEATHER",
                label="Moderate rain reported",
                contribution=self.cfg.weight_rain_moderate,
                status="present",
                source=weather.source,
            )
        if rain > 0.0:
            return RiskFactor(
                code="RAIN_WET_WEATHER",
                label="Light rain reported",
                contribution=self.cfg.weight_rain_light,
                status="present",
                source=weather.source,
            )
        return RiskFactor(
            code="RAIN_WET_WEATHER",
            label="No rain reported",
            contribution=0,
            status="absent",
            source=weather.source,
        )

    def _score_fog_visibility(
        self,
        weather: Optional[WeatherCondition],
        include_weather: bool,
    ) -> RiskFactor:
        if not include_weather or weather is None or weather.status == "unavailable":
            return RiskFactor(
                code="FOG_LOW_VISIBILITY",
                label="Fog / atmospheric visibility unavailable",
                contribution=None,
                status="unknown",
                source=weather.source if weather else "unavailable",
            )
        if weather.status == "stale":
            return RiskFactor(
                code="FOG_LOW_VISIBILITY",
                label="Fog / atmospheric visibility stale",
                contribution=None,
                status="stale",
                source=weather.source,
            )
        vis_m = weather.visibility_m
        fog = weather.fog
        if vis_m is None and fog is None:
            return RiskFactor(
                code="FOG_LOW_VISIBILITY",
                label="Fog / atmospheric visibility unknown",
                contribution=None,
                status="unknown",
                source=weather.source,
            )
        if (vis_m is not None and vis_m < self.cfg.fog_severe_visibility_m) or (
            fog is True and vis_m is None
        ):
            return RiskFactor(
                code="FOG_LOW_VISIBILITY",
                label="Severe low visibility / fog",
                contribution=self.cfg.weight_fog_severe,
                status="present",
                source=weather.source,
            )
        if vis_m is not None and vis_m <= self.cfg.fog_moderate_visibility_m:
            return RiskFactor(
                code="FOG_LOW_VISIBILITY",
                label="Reduced visibility",
                contribution=self.cfg.weight_fog_moderate,
                status="present",
                source=weather.source,
            )
        return RiskFactor(
            code="FOG_LOW_VISIBILITY",
            label="Clear atmospheric visibility",
            contribution=0,
            status="absent",
            source=weather.source,
        )

    def _score_speed_anomaly(
        self,
        segment: RoadSegmentFeature,
        speed_obs: Optional[SpeedObservation],
    ) -> RiskFactor:
        if speed_obs is None or speed_obs.status == "unavailable":
            return RiskFactor(
                code="SPEED_ANOMALY",
                label="Aggregate traffic speed unavailable",
                contribution=None,
                status="unknown",
                source=speed_obs.source if speed_obs else "unavailable",
            )
        if speed_obs.status == "stale":
            return RiskFactor(
                code="SPEED_ANOMALY",
                label="Aggregate traffic speed stale",
                contribution=None,
                status="stale",
                source=speed_obs.source,
            )

        observed = speed_obs.p85_speed_kph or speed_obs.median_speed_kph
        if observed is None or (speed_obs.sample_count or 0) < self.cfg.speed_min_sample_count:
            return RiskFactor(
                code="SPEED_ANOMALY",
                label="Insufficient aggregate speed samples",
                contribution=None,
                status="unknown",
                source=speed_obs.source,
            )

        ref_speed = (
            segment.properties.posted_speed_kph
            or self.cfg.default_rural_reference_speed_kph
        )
        if observed > ref_speed + self.cfg.speed_anomaly_excess_kph:
            return RiskFactor(
                code="SPEED_ANOMALY",
                label="Elevated aggregate traffic speeds",
                contribution=self.cfg.weight_speed_anomaly,
                status="present",
                source=speed_obs.source,
            )
        return RiskFactor(
            code="SPEED_ANOMALY",
            label="Normal aggregate traffic speeds",
            contribution=0,
            status="absent",
            source=speed_obs.source,
        )

    @staticmethod
    def _map_score_to_level(score: int) -> RiskLevel:
        if score <= 24:
            return "low"
        if score <= 49:
            return "moderate"
        if score <= 74:
            return "high"
        return "critical"

    @staticmethod
    def _compute_confidence(
        match_confidence: ConfidenceLevel,
        factors: list[RiskFactor],
        segment: RoadSegmentFeature,
    ) -> ConfidenceLevel:
        unknown_or_stale = sum(1 for f in factors if f.status in ("unknown", "stale"))
        static_unknown = sum(
            1
            for f in factors
            if f.code in ("SHARP_CURVE", "RESTRICTED_VISIBILITY", "HISTORICAL_CRASH_RISK")
            and f.status == "unknown"
        )
        if match_confidence == "low" or unknown_or_stale >= 3 or static_unknown >= 2:
            return "low"
        if match_confidence == "medium" or unknown_or_stale >= 1 or segment.properties.length_m is None:
            return "medium"
        return "high"
