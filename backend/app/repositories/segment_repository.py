"""SQLite-backed road segment repository with GeoJSON validation."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Iterable, Optional

from shapely.geometry import LineString

from app.models.road_segment import (
    RoadSegmentFeature,
    RoadSegmentFeatureCollection,
)


class SegmentValidationError(ValueError):
    """Raised when GeoJSON segment data fails structural or domain validation."""


class SegmentRepository:
    """Repository for storing and retrieving road segments in SQLite."""

    def __init__(self, db_path: Path | str = ":memory:") -> None:
        self.db_path = str(db_path)
        if self.db_path != ":memory:":
            Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(self.db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self) -> None:
        with self._conn:
            self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS road_segments (
                    segment_id TEXT PRIMARY KEY,
                    road_name TEXT,
                    road_class TEXT NOT NULL,
                    length_m REAL,
                    curvature_class TEXT NOT NULL,
                    curve_radius_m REAL,
                    visibility_class TEXT NOT NULL,
                    overtaking_restricted INTEGER NOT NULL,
                    historical_risk_level TEXT NOT NULL,
                    posted_speed_kph REAL,
                    data_kind TEXT NOT NULL,
                    source TEXT,
                    geometry_json TEXT NOT NULL
                )
                """
            )

    def close(self) -> None:
        """Close the SQLite connection."""
        self._conn.close()

    @staticmethod
    def validate_feature(feature: RoadSegmentFeature) -> None:
        """Validate geometry and required metadata for a road segment feature."""
        geom = LineString(feature.geometry.coordinates)
        if not geom.is_valid or geom.is_empty:
            raise SegmentValidationError(
                f"Segment '{feature.properties.segment_id}' has invalid or empty geometry."
            )
        if not feature.properties.source:
            raise SegmentValidationError(
                f"Segment '{feature.properties.segment_id}' is missing source metadata."
            )

    def replace_all(self, features: Iterable[RoadSegmentFeature]) -> int:
        """Validate and replace all stored segments atomically."""
        seen_ids: set[str] = set()
        rows: list[tuple] = []
        for feat in features:
            seg_id = feat.properties.segment_id
            if seg_id in seen_ids:
                raise SegmentValidationError(f"Duplicate segment_id detected: '{seg_id}'.")
            seen_ids.add(seg_id)
            self.validate_feature(feat)
            p = feat.properties
            rows.append(
                (
                    p.segment_id,
                    p.road_name,
                    p.road_class,
                    p.length_m,
                    p.curvature_class,
                    p.curve_radius_m,
                    p.visibility_class,
                    1 if p.overtaking_restricted else 0,
                    p.historical_risk_level,
                    p.posted_speed_kph,
                    p.data_kind,
                    p.source,
                    feat.geometry.model_dump_json(),
                )
            )

        with self._conn:
            self._conn.execute("DELETE FROM road_segments")
            self._conn.executemany(
                """
                INSERT INTO road_segments (
                    segment_id, road_name, road_class, length_m,
                    curvature_class, curve_radius_m, visibility_class,
                    overtaking_restricted, historical_risk_level,
                    posted_speed_kph, data_kind, source, geometry_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                rows,
            )
        return len(rows)

    def load_from_geojson(self, geojson_path: Path) -> int:
        """Load and validate a GeoJSON FeatureCollection from disk."""
        if not geojson_path.exists():
            raise FileNotFoundError(f"GeoJSON file not found: {geojson_path}")
        raw = json.loads(geojson_path.read_text(encoding="utf-8"))
        collection = RoadSegmentFeatureCollection.model_validate(raw)
        if not collection.features:
            raise SegmentValidationError("GeoJSON FeatureCollection contains no features.")
        return self.replace_all(collection.features)

    @staticmethod
    def _row_to_feature(row: sqlite3.Row) -> RoadSegmentFeature:
        geometry = json.loads(row["geometry_json"])
        return RoadSegmentFeature.model_validate(
            {
                "type": "Feature",
                "geometry": geometry,
                "properties": {
                    "segment_id": row["segment_id"],
                    "road_name": row["road_name"],
                    "road_class": row["road_class"],
                    "length_m": row["length_m"],
                    "curvature_class": row["curvature_class"],
                    "curve_radius_m": row["curve_radius_m"],
                    "visibility_class": row["visibility_class"],
                    "overtaking_restricted": bool(row["overtaking_restricted"]),
                    "historical_risk_level": row["historical_risk_level"],
                    "posted_speed_kph": row["posted_speed_kph"],
                    "data_kind": row["data_kind"],
                    "source": row["source"],
                },
            }
        )

    def get_by_id(self, segment_id: str) -> Optional[RoadSegmentFeature]:
        """Fetch a single road segment by ID."""
        cur = self._conn.execute(
            "SELECT * FROM road_segments WHERE segment_id = ?",
            (segment_id,),
        )
        row = cur.fetchone()
        return self._row_to_feature(row) if row is not None else None

    def list_all(self) -> list[RoadSegmentFeature]:
        """Return all stored road segments ordered by segment_id."""
        cur = self._conn.execute("SELECT * FROM road_segments ORDER BY segment_id ASC")
        return [self._row_to_feature(row) for row in cur.fetchall()]

    def count(self) -> int:
        """Return total number of stored road segments."""
        cur = self._conn.execute("SELECT COUNT(*) AS c FROM road_segments")
        return int(cur.fetchone()["c"])
