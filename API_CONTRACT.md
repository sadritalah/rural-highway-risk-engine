# API Contract — Version 1

Base path: `/api/v1`

All timestamps use ISO-8601 UTC. Coordinates use WGS84: longitude, latitude. Speeds are km/h; distances are metres. Missing values are `null`, never silently replaced with zero.

## 1. Health

`GET /health`

Example:
```json
{
  "status": "ok",
  "service": "rural-highway-risk-engine",
  "api_version": "v1"
}
```

## 2. Nearby risk

`POST /api/v1/risk/nearby`

Request:
```json
{
  "location": {
    "latitude": 22.5726,
    "longitude": 88.3639,
    "accuracy_m": 12.0,
    "heading_deg": 85.0,
    "speed_kph": 48.0
  },
  "lookahead_m": 800,
  "include_weather": true,
  "mode": "live"
}
```

Rules:
- `latitude`: -90 to 90.
- `longitude`: -180 to 180.
- `accuracy_m`: positive, nullable.
- `heading_deg`: 0 to less than 360, nullable.
- `speed_kph`: non-negative, nullable.
- `lookahead_m`: bounded, suggested 100–3000.
- `mode`: `live` or `demo`.

Response:
```json
{
  "request_id": "req-demo-001",
  "generated_at": "2026-12-22T12:00:00Z",
  "calculation_mode": "server",
  "risk_model_version": "0.1.0",
  "match": {
    "segment_id": "SEG-C",
    "distance_to_segment_m": 34.2,
    "match_confidence": "high"
  },
  "upcoming_segment": {
    "segment_id": "SEG-C",
    "road_name": "Demo Rural Link",
    "distance_ahead_m": 180,
    "length_m": 420
  },
  "risk": {
    "score": 68,
    "level": "high",
    "confidence": "medium",
    "factors": [
      {
        "code": "SHARP_CURVE",
        "label": "Sharp curve",
        "contribution": 24,
        "status": "present",
        "source": "road_dataset"
      },
      {
        "code": "RESTRICTED_VISIBILITY",
        "label": "Restricted visibility",
        "contribution": 18,
        "status": "present",
        "source": "road_dataset"
      }
    ]
  },
  "advisory": {
    "type": "NO_OVERTAKING_AND_REDUCE_SPEED",
    "message": "Sharp blind curve ahead. Do not overtake; reduce speed and proceed cautiously.",
    "recommended_speed_kph": null,
    "speed_advisory_basis": null,
    "valid_for_m": 420,
    "priority": "high"
  },
  "data_quality": {
    "road_data": "current_for_demo",
    "weather": "available",
    "traffic_speed": "unavailable",
    "offline": false
  }
}
```

`recommended_speed_kph` must be null unless the implementation has sufficient validated inputs and a documented calculation basis. Do not substitute a guessed number.

## 3. Segment lookup

`GET /api/v1/segments/{segment_id}`

Returns segment attributes and geometry, or `404 SEGMENT_NOT_FOUND`.

## 4. Route/area package

`GET /api/v1/packages/demo-route`

Returns a bounded GeoJSON FeatureCollection plus package metadata:

```json
{
  "package_id": "demo-route-v1",
  "created_at": "2026-12-22T12:00:00Z",
  "expires_at": null,
  "data_kind": "demo_static",
  "risk_model_version": "0.1.0",
  "features": {
    "type": "FeatureCollection",
    "features": []
  }
}
```

In the actual implementation, `features` contains valid GeoJSON features. The package must be small enough for mobile caching.

## 5. Weather adapter model

Internal normalized weather object:
```json
{
  "observed_at": "2026-12-22T11:45:00Z",
  "source": "demo_fixture",
  "is_simulated": true,
  "rainfall_mm_per_hour": 8.0,
  "visibility_m": 450.0,
  "fog": true,
  "wind_kph": null
}
```

## 6. Error format

```json
{
  "error": {
    "code": "INVALID_COORDINATES",
    "message": "Latitude must be between -90 and 90.",
    "request_id": "req-optional"
  }
}
```

Expected codes:
- `INVALID_COORDINATES`
- `SEGMENT_NOT_FOUND`
- `NO_ROAD_MATCH`
- `WEATHER_PROVIDER_UNAVAILABLE`
- `PACKAGE_NOT_FOUND`
- `VALIDATION_ERROR`

## 7. Contract rules

- Do not rename fields without updating this document and both clients.
- Do not return a fabricated risk score for a failed road match.
- `confidence` must reflect data quality and match quality, not subjective certainty.
- `data_quality` must disclose simulated, unavailable, stale, or cached inputs.
- `risk.score` is a rule-engine index, not crash probability.
- `priority` controls alert prominence; it is not an emergency classification.
