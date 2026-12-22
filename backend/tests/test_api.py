"""API integration and JSON schema compliance tests."""

from __future__ import annotations

import json
from pathlib import Path

import jsonschema
import pytest
from fastapi.testclient import TestClient

from app.adapters.speed_provider import UnavailableSpeedProvider
from app.adapters.weather_provider import (
    DemoFixtureWeatherProvider,
    UnavailableWeatherProvider,
    WeatherProvider,
)
from app.main import ServiceContainer, create_app
from app.repositories.segment_repository import SegmentRepository, SegmentValidationError
from app.services.advisory_builder import AdvisoryBuilder
from app.services.package_builder import PackageBuilder
from app.services.risk_engine import RiskEngine
from app.services.segment_matcher import SegmentMatcher


REPO_ROOT = Path(__file__).resolve().parents[2]
SAMPLE_GEOJSON = REPO_ROOT / "data" / "sample-road-segments.geojson"
SAMPLE_WEATHER = REPO_ROOT / "data" / "sample-weather.json"
ADVISORY_SCHEMA = json.loads((REPO_ROOT / "contracts" / "advisory.schema.json").read_text(encoding="utf-8"))
ROAD_SEGMENT_SCHEMA = json.loads((REPO_ROOT / "contracts" / "road-segment.schema.json").read_text(encoding="utf-8"))


class FailingWeatherProvider(WeatherProvider):
    async def get_conditions(self, latitude: float, longitude: float, segment_id=None, now=None):
        raise RuntimeError("Simulated provider outage")


def _build_test_client(weather_provider: WeatherProvider | None = None) -> TestClient:
    repo = SegmentRepository(":memory:")
    repo.load_from_geojson(SAMPLE_GEOJSON)
    container = ServiceContainer(
        segment_repo=repo,
        segment_matcher=SegmentMatcher(),
        risk_engine=RiskEngine(),
        advisory_builder=AdvisoryBuilder(),
        package_builder=PackageBuilder(repo),
        weather_provider=weather_provider or DemoFixtureWeatherProvider(fixture_path=SAMPLE_WEATHER),
        speed_provider=UnavailableSpeedProvider(),
    )
    app = create_app(container=container)
    return TestClient(app)


def test_health_endpoint() -> None:
    with _build_test_client() as client:
        resp = client.get("/health")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "ok"
        assert body["service"] == "rural-highway-risk-engine"
        assert body["api_version"] == "v1"


def test_nearby_risk_valid_request_and_schema_compliance() -> None:
    with _build_test_client() as client:
        # Point on SEG-C (sharp blind curve)
        resp = client.post(
            "/api/v1/risk/nearby",
            json={
                "location": {
                    "latitude": 22.503,
                    "longitude": 88.3065,
                    "accuracy_m": 10.0,
                    "heading_deg": 25.0,
                    "speed_kph": 48.0,
                },
                "lookahead_m": 800,
                "include_weather": True,
                "mode": "demo",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        jsonschema.validate(instance=data, schema=ADVISORY_SCHEMA)
        assert data["match"]["segment_id"] == "SEG-C"
        assert data["advisory"]["recommended_speed_kph"] is None
        assert "NO_OVERTAKING" in data["advisory"]["type"]
        assert data["calculation_mode"] == "demo"


def test_nearby_risk_invalid_coordinates_returns_422() -> None:
    with _build_test_client() as client:
        resp = client.post(
            "/api/v1/risk/nearby",
            json={
                "location": {
                    "latitude": 95.0,
                    "longitude": 88.3065,
                }
            },
        )
        assert resp.status_code == 422
        body = resp.json()
        assert body["error"]["code"] == "INVALID_COORDINATES"


def test_nearby_risk_no_road_match_returns_404() -> None:
    with _build_test_client() as client:
        resp = client.post(
            "/api/v1/risk/nearby",
            json={
                "location": {
                    "latitude": 22.90,
                    "longitude": 88.90,
                }
            },
        )
        assert resp.status_code == 404
        body = resp.json()
        assert body["error"]["code"] == "NO_ROAD_MATCH"


def test_nearby_risk_weather_provider_outage_graceful_degradation() -> None:
    with _build_test_client(weather_provider=FailingWeatherProvider()) as client:
        resp = client.post(
            "/api/v1/risk/nearby",
            json={
                "location": {
                    "latitude": 22.5052,
                    "longitude": 88.313,
                    "accuracy_m": 8.0,
                },
                "include_weather": True,
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["data_quality"]["weather"] == "unavailable"
        assert data["risk"]["confidence"] in ("medium", "low")


def test_segment_lookup_and_not_found() -> None:
    with _build_test_client() as client:
        ok_resp = client.get("/api/v1/segments/SEG-C")
        assert ok_resp.status_code == 200
        seg = ok_resp.json()
        jsonschema.validate(instance=seg, schema=ROAD_SEGMENT_SCHEMA)
        assert seg["properties"]["segment_id"] == "SEG-C"

        miss_resp = client.get("/api/v1/segments/SEG-DOES-NOT-EXIST")
        assert miss_resp.status_code == 404
        assert miss_resp.json()["error"]["code"] == "SEGMENT_NOT_FOUND"


def test_demo_route_package_valid_geojson() -> None:
    with _build_test_client() as client:
        resp = client.get("/api/v1/packages/demo-route")
        assert resp.status_code == 200
        pkg = resp.json()
        assert pkg["package_id"] == "demo-route-v1"
        assert pkg["data_kind"] == "demo_static"
        features = pkg["features"]["features"]
        assert len(features) == 6
        for feat in features:
            jsonschema.validate(instance=feat, schema=ROAD_SEGMENT_SCHEMA)


def test_repository_rejects_duplicate_ids_and_missing_source() -> None:
    repo = SegmentRepository(":memory:")
    try:
        from app.models.road_segment import RoadSegmentFeature

        f1 = RoadSegmentFeature.model_validate(
            {
                "type": "Feature",
                "geometry": {"type": "LineString", "coordinates": [[88.3, 22.5], [88.301, 22.5]]},
                "properties": {
                    "segment_id": "DUP-1",
                    "road_class": "tertiary",
                    "data_kind": "simulated",
                    "source": "test",
                },
            }
        )
        with pytest.raises(SegmentValidationError, match="Duplicate segment_id"):
            repo.replace_all([f1, f1])

        f_no_src = RoadSegmentFeature.model_validate(
            {
                "type": "Feature",
                "geometry": {"type": "LineString", "coordinates": [[88.3, 22.5], [88.301, 22.5]]},
                "properties": {
                    "segment_id": "NO-SRC",
                    "road_class": "tertiary",
                    "data_kind": "simulated",
                    "source": None,
                },
            }
        )
        with pytest.raises(SegmentValidationError, match="missing source metadata"):
            repo.replace_all([f_no_src])
    finally:
        repo.close()
