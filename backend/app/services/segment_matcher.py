"""Coordinate-to-road-segment matching using projected metric CRS."""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from typing import Optional

import numpy as np
import shapely
from pyproj import Transformer
from shapely.geometry import LineString, Point

from app.core.config import settings
from app.models.advisory import ConfidenceLevel
from app.models.road_segment import RoadSegmentFeature


@dataclass(frozen=True)
class SegmentMatchResult:
    """Result of matching a WGS84 coordinate to the nearest road segment."""

    matched_segment: RoadSegmentFeature
    upcoming_segment: RoadSegmentFeature
    distance_to_segment_m: float
    distance_ahead_m: float
    match_confidence: ConfidenceLevel
    is_ambiguous: bool


@lru_cache(maxsize=64)
def _get_utm_transformer(epsg: int) -> Transformer:
    return Transformer.from_crs("EPSG:4326", f"EPSG:{epsg}", always_xy=True)


def _utm_epsg_for_point(lon: float, lat: float) -> int:
    zone = int((lon + 180.0) // 6.0) + 1
    zone = max(1, min(60, zone))
    return (32600 + zone) if lat >= 0.0 else (32700 + zone)


def _project_geometry(geom, transformer: Transformer):
    def _fn(coords: np.ndarray) -> np.ndarray:
        xx, yy = transformer.transform(coords[:, 0], coords[:, 1])
        return np.column_stack((xx, yy))

    return shapely.transform(geom, _fn)


def _segment_bearing_deg(line: LineString, dist_along: float) -> Optional[float]:
    """Compute local bearing (0=N, 90=E) of a projected LineString at dist_along."""
    if line.length <= 0:
        return None
    d1 = max(0.0, dist_along - 5.0)
    d2 = min(line.length, dist_along + 5.0)
    if math.isclose(d1, d2):
        return None
    p1 = line.interpolate(d1)
    p2 = line.interpolate(d2)
    dx = p2.x - p1.x
    dy = p2.y - p1.y
    if math.isclose(dx, 0.0) and math.isclose(dy, 0.0):
        return None
    angle_rad = math.atan2(dx, dy)
    return (math.degrees(angle_rad) + 360.0) % 360.0


def _bidirectional_heading_diff(heading_a: float, heading_b: float) -> float:
    """Minimum angular difference (0..90 deg) treating road links as bidirectional."""
    diff = abs(heading_a - heading_b) % 360.0
    if diff > 180.0:
        diff = 360.0 - diff
    if diff > 90.0:
        diff = 180.0 - diff
    return diff


class SegmentMatcher:
    """Matches a GPS coordinate to the nearest plausible road segment in metric CRS."""

    def __init__(
        self,
        max_match_distance_m: float = settings.max_match_distance_m,
        ambiguous_match_delta_m: float = settings.ambiguous_match_delta_m,
        poor_gps_accuracy_m: float = settings.poor_gps_accuracy_m,
    ) -> None:
        self.max_match_distance_m = max_match_distance_m
        self.ambiguous_match_delta_m = ambiguous_match_delta_m
        self.poor_gps_accuracy_m = poor_gps_accuracy_m

    def match(
        self,
        latitude: float,
        longitude: float,
        segments: list[RoadSegmentFeature],
        accuracy_m: Optional[float] = None,
        heading_deg: Optional[float] = None,
        lookahead_m: float = 800.0,
    ) -> Optional[SegmentMatchResult]:
        """Find nearest plausible road segment or return None if beyond max distance."""
        if not segments:
            return None

        epsg = _utm_epsg_for_point(longitude, latitude)
        transformer = _get_utm_transformer(epsg)
        pt_proj = _project_geometry(Point(longitude, latitude), transformer)

        candidates: list[tuple[float, float, RoadSegmentFeature, LineString]] = []
        for seg in segments:
            line_wgs84 = LineString(seg.geometry.coordinates)
            line_proj = _project_geometry(line_wgs84, transformer)
            dist_m = float(pt_proj.distance(line_proj))
            proj_along = float(line_proj.project(pt_proj))
            candidates.append((dist_m, proj_along, seg, line_proj))

        candidates.sort(key=lambda item: item[0])
        best_dist, best_along, best_seg, best_line = candidates[0]

        if best_dist > self.max_match_distance_m:
            return None

        # Check for parallel/nearby ambiguous segments
        is_ambiguous = False
        if len(candidates) > 1:
            second_dist, second_along, _, second_line = candidates[1]
            if (second_dist - best_dist) <= self.ambiguous_match_delta_m:
                if heading_deg is not None:
                    b1 = _segment_bearing_deg(best_line, best_along)
                    b2 = _segment_bearing_deg(second_line, second_along)
                    if b1 is not None and b2 is not None:
                        d1 = _bidirectional_heading_diff(heading_deg, b1)
                        d2 = _bidirectional_heading_diff(heading_deg, b2)
                        # If heading clearly favors candidate 2 over candidate 1, swap
                        if d2 + 20.0 < d1 and second_dist <= self.max_match_distance_m:
                            best_dist, best_along, best_seg, best_line = candidates[1]
                        elif abs(d1 - d2) < 15.0:
                            is_ambiguous = True
                    else:
                        is_ambiguous = True
                else:
                    is_ambiguous = True

        confidence = self._compute_match_confidence(
            distance_m=best_dist,
            accuracy_m=accuracy_m,
            is_ambiguous=is_ambiguous,
        )

        # Determine upcoming segment (either current matched segment or next connected one)
        upcoming_seg = best_seg
        distance_ahead_m = 0.0 if best_dist <= 5.0 else round(best_dist, 1)

        remaining_m = max(0.0, best_line.length - best_along)
        if remaining_m <= min(100.0, lookahead_m):
            next_seg = self._find_connected_next_segment(best_seg, segments)
            if next_seg is not None:
                # Only advance if heading is absent or roughly aligned with forward direction
                forward_bearing = _segment_bearing_deg(best_line, best_along)
                if heading_deg is None or forward_bearing is None:
                    upcoming_seg = next_seg
                    distance_ahead_m = round(remaining_m, 1)
                else:
                    diff = abs(heading_deg - forward_bearing) % 360.0
                    if diff > 180.0:
                        diff = 360.0 - diff
                    if diff <= 90.0:
                        upcoming_seg = next_seg
                        distance_ahead_m = round(remaining_m, 1)

        return SegmentMatchResult(
            matched_segment=best_seg,
            upcoming_segment=upcoming_seg,
            distance_to_segment_m=round(best_dist, 2),
            distance_ahead_m=distance_ahead_m,
            match_confidence=confidence,
            is_ambiguous=is_ambiguous,
        )

    @staticmethod
    def _find_connected_next_segment(
        current: RoadSegmentFeature,
        segments: list[RoadSegmentFeature],
    ) -> Optional[RoadSegmentFeature]:
        """Find a segment whose start coordinate matches current segment's end coordinate."""
        end_coord = current.geometry.coordinates[-1][:2]
        for seg in segments:
            if seg.properties.segment_id == current.properties.segment_id:
                continue
            start_coord = seg.geometry.coordinates[0][:2]
            if (
                math.isclose(end_coord[0], start_coord[0], abs_tol=1e-5)
                and math.isclose(end_coord[1], start_coord[1], abs_tol=1e-5)
            ):
                return seg
        return None

    def _compute_match_confidence(
        self,
        distance_m: float,
        accuracy_m: Optional[float],
        is_ambiguous: bool,
    ) -> ConfidenceLevel:
        if is_ambiguous:
            return "low" if (accuracy_m is not None and accuracy_m > self.poor_gps_accuracy_m) else "medium"
        if accuracy_m is not None:
            if accuracy_m > self.poor_gps_accuracy_m * 2.0:
                return "low"
            if accuracy_m > self.poor_gps_accuracy_m:
                return "medium"
        if distance_m > self.max_match_distance_m * 0.65:
            return "low"
        if distance_m > 35.0:
            return "medium"
        return "high"
