"""Unit tests for deterministic risk engine and advisory builder."""

from __future__ import annotations

from datetime import datetime, timezone

from app.core.config import Settings
from app.models.road_segment import RoadSegmentFeature
from app.models.weather import SpeedObservation, WeatherCondition
from app.services.advisory_builder import AdvisoryBuilder
from app.services.risk_engine import RiskEngine


def _make_segment(**overrides) -> RoadSegmentFeature:
    props = {
        "segment_id": "SEG-TEST",
        "road_name": "Test Rural Road",
        "road_class": "tertiary",
        "length_m": 400.0,
        "curvature_class": "straight",
        "curve_radius_m": None,
        "visibility_class": "normal",
        "overtaking_restricted": False,
        "historical_risk_level": "low",
        "posted_speed_kph": 60.0,
        "data_kind": "simulated",
        "source": "unit_test",
    }
    props.update(overrides)
    return RoadSegmentFeature.model_validate(
        {
            "type": "Feature",
            "geometry": {"type": "LineString", "coordinates": [[88.3, 22.5], [88.302, 22.5]]},
            "properties": props,
        }
    )


def _fresh_weather(
    rainfall_mm_per_hour: float | None = 0.0,
    visibility_m: float | None = 5000.0,
    fog: bool | None = False,
    status: str = "available",
) -> WeatherCondition:
    return WeatherCondition(
        observed_at=datetime.now(timezone.utc),
        source="demo_fixture",
        is_simulated=True,
        rainfall_mm_per_hour=rainfall_mm_per_hour,
        visibility_m=visibility_m,
        fog=fog,
        status=status,  # type: ignore[arg-type]
    )


def test_score_category_boundaries() -> None:
    engine = RiskEngine()
    assert engine._map_score_to_level(0) == "low"
    assert engine._map_score_to_level(24) == "low"
    assert engine._map_score_to_level(25) == "moderate"
    assert engine._map_score_to_level(49) == "moderate"
    assert engine._map_score_to_level(50) == "high"
    assert engine._map_score_to_level(74) == "high"
    assert engine._map_score_to_level(75) == "critical"
    assert engine._map_score_to_level(100) == "critical"


def test_weather_thresholds_at_boundaries() -> None:
    engine = RiskEngine()
    seg = _make_segment()

    # Rain boundaries: 0 -> 0, 0.1 -> 3, 2.5 -> 7, 10.0 -> 12
    assert engine._score_rain(_fresh_weather(rainfall_mm_per_hour=0.0), True).contribution == 0
    assert engine._score_rain(_fresh_weather(rainfall_mm_per_hour=0.1), True).contribution == 3
    assert engine._score_rain(_fresh_weather(rainfall_mm_per_hour=2.4), True).contribution == 3
    assert engine._score_rain(_fresh_weather(rainfall_mm_per_hour=2.5), True).contribution == 7
    assert engine._score_rain(_fresh_weather(rainfall_mm_per_hour=9.9), True).contribution == 7
    assert engine._score_rain(_fresh_weather(rainfall_mm_per_hour=10.0), True).contribution == 12

    # Fog boundaries: 499 -> 15, 500 -> 8, 1000 -> 8, 1001 -> 0
    assert engine._score_fog_visibility(_fresh_weather(visibility_m=499.0, fog=True), True).contribution == 15
    assert engine._score_fog_visibility(_fresh_weather(visibility_m=500.0, fog=False), True).contribution == 8
    assert engine._score_fog_visibility(_fresh_weather(visibility_m=1000.0, fog=False), True).contribution == 8
    assert engine._score_fog_visibility(_fresh_weather(visibility_m=1001.0, fog=False), True).contribution == 0


def test_missing_and_stale_data_marked_unknown_and_reduces_confidence() -> None:
    engine = RiskEngine()
    seg = _make_segment(historical_risk_level="unknown", curvature_class="unknown")
    stale_weather = _fresh_weather(status="stale")

    assessment = engine.evaluate(
        segment=seg,
        match_confidence="high",
        weather=stale_weather,
        speed_obs=SpeedObservation(segment_id="SEG-TEST", status="unavailable"),
        include_weather=True,
    )

    by_code = {f.code: f for f in assessment.factors}
    assert by_code["HISTORICAL_CRASH_RISK"].status == "unknown"
    assert by_code["HISTORICAL_CRASH_RISK"].contribution is None
    assert by_code["RAIN_WET_WEATHER"].status == "stale"
    assert by_code["FOG_LOW_VISIBILITY"].status == "stale"
    assert by_code["SPEED_ANOMALY"].status == "unknown"
    assert assessment.confidence == "low"


def test_total_score_bounded_0_to_100() -> None:
    cfg = Settings(
        weight_sharp_curve=30,
        weight_blind_curve=30,
        weight_crash_high=30,
        weight_rain_heavy=20,
        weight_fog_severe=20,
        weight_speed_anomaly=20,
    )
    engine = RiskEngine(cfg=cfg)
    seg = _make_segment(
        curvature_class="sharp",
        visibility_class="blind_curve",
        overtaking_restricted=True,
        historical_risk_level="high",
        posted_speed_kph=50.0,
    )
    speed_obs = SpeedObservation(
        segment_id="SEG-TEST",
        observed_at=datetime.now(timezone.utc),
        source="demo_fixture",
        is_simulated=True,
        sample_count=20,
        p85_speed_kph=85.0,
        status="available",
    )
    assessment = engine.evaluate(
        segment=seg,
        match_confidence="high",
        weather=_fresh_weather(rainfall_mm_per_hour=15.0, visibility_m=200.0, fog=True),
        speed_obs=speed_obs,
        include_weather=True,
    )
    assert 0 <= assessment.score <= 100
    assert assessment.score == 100
    assert assessment.level == "critical"


def test_blind_curve_produces_no_overtaking_and_null_speed() -> None:
    engine = RiskEngine()
    builder = AdvisoryBuilder()
    seg = _make_segment(
        curvature_class="sharp",
        curve_radius_m=None,
        visibility_class="blind_curve",
        overtaking_restricted=True,
        historical_risk_level="medium",
    )
    risk = engine.evaluate(segment=seg, match_confidence="high", weather=_fresh_weather())
    advisory = builder.build(segment=seg, risk=risk)

    assert "NO_OVERTAKING" in advisory.type
    assert "do not overtake" in advisory.message.lower()
    assert advisory.recommended_speed_kph is None
    assert advisory.speed_advisory_basis is None
    assert advisory.priority in ("high", "critical")
