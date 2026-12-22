"""Unit tests for coordinate-to-road-segment matching."""

from __future__ import annotations

from pathlib import Path

from app.models.road_segment import RoadSegmentFeature
from app.repositories.segment_repository import SegmentRepository
from app.services.segment_matcher import SegmentMatcher


REPO_ROOT = Path(__file__).resolve().parents[2]
SAMPLE_GEOJSON = REPO_ROOT / "data" / "sample-road-segments.geojson"


def _load_sample_segments() -> list[RoadSegmentFeature]:
    repo = SegmentRepository(":memory:")
    repo.load_from_geojson(SAMPLE_GEOJSON)
    segments = repo.list_all()
    repo.close()
    return segments


def test_matches_closest_segment_within_threshold() -> None:
    segments = _load_sample_segments()
    matcher = SegmentMatcher()

    # Point right on SEG-C (midpoint ~ 88.3065, 22.503)
    res = matcher.match(latitude=22.503, longitude=88.3065, segments=segments, accuracy_m=10.0)
    assert res is not None
    assert res.matched_segment.properties.segment_id == "SEG-C"
    assert res.distance_to_segment_m < 10.0
    assert res.match_confidence == "high"


def test_distant_point_returns_no_match() -> None:
    segments = _load_sample_segments()
    matcher = SegmentMatcher(max_match_distance_m=150.0)

    # ~10 km away from demo route
    res = matcher.match(latitude=22.60, longitude=88.40, segments=segments)
    assert res is None


def test_poor_gps_accuracy_reduces_confidence() -> None:
    segments = _load_sample_segments()
    matcher = SegmentMatcher(poor_gps_accuracy_m=35.0)

    res_med = matcher.match(latitude=22.5002, longitude=88.302, segments=segments, accuracy_m=45.0)
    assert res_med is not None
    assert res_med.match_confidence == "medium"

    res_low = matcher.match(latitude=22.5002, longitude=88.302, segments=segments, accuracy_m=90.0)
    assert res_low is not None
    assert res_low.match_confidence == "low"


def test_parallel_road_ambiguity_not_high_confidence() -> None:
    seg1 = RoadSegmentFeature.model_validate(
        {
            "type": "Feature",
            "geometry": {"type": "LineString", "coordinates": [[88.300, 22.500], [88.302, 22.500]]},
            "properties": {
                "segment_id": "PAR-1",
                "road_class": "tertiary",
                "data_kind": "simulated",
                "source": "test",
            },
        }
    )
    # Parallel road ~5.5m north
    seg2 = RoadSegmentFeature.model_validate(
        {
            "type": "Feature",
            "geometry": {"type": "LineString", "coordinates": [[88.300, 22.50005], [88.302, 22.50005]]},
            "properties": {
                "segment_id": "PAR-2",
                "road_class": "tertiary",
                "data_kind": "simulated",
                "source": "test",
            },
        }
    )
    matcher = SegmentMatcher(ambiguous_match_delta_m=15.0)
    res = matcher.match(latitude=22.50001, longitude=88.301, segments=[seg1, seg2], accuracy_m=8.0)
    assert res is not None
    assert res.is_ambiguous is True
    assert res.match_confidence in ("medium", "low")
    assert res.match_confidence != "high"
