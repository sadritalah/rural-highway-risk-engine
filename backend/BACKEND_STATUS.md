# Backend Status — Developer 1

## Implemented Endpoints

- `GET /health` — Service health and API version (`v1`).
- `POST /api/v1/risk/nearby` — Coordinate-to-segment matching in projected UTM CRS, deterministic 0–100 risk index evaluation, separate confidence scoring, explainable factor contributions, and driver advisory generation.
- `GET /api/v1/segments/{segment_id}` — Returns validated GeoJSON Feature for a road segment or `404 SEGMENT_NOT_FOUND`.
- `GET /api/v1/packages/demo-route` — Returns bounded static GeoJSON FeatureCollection package (`demo-route-v1`) with `risk_model_version` and `data_kind: "demo_static"`.

## Commands

### Bootstrap & Run

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```

### Run Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

## Latest Test Results

- `17 passed in 1.92s` (`tests/test_api.py`, `tests/test_risk_engine.py`, `tests/test_segment_matcher.py`), including JSON schema validation against `contracts/advisory.schema.json` and `contracts/road-segment.schema.json`.

## Assumptions & Known Limitations

- **Simulated data:** Road segments (`data/sample-road-segments.geojson`) and weather scenarios (`data/sample-weather.json`) are fictional/simulated demo fixtures and labelled as such.
- **Traffic speed:** `UnavailableSpeedProvider` is active by default (`traffic_speed: "unavailable"`), as no live floating-car speed feed is integrated.
- **Numeric advisory speed:** `recommended_speed_kph` and `speed_advisory_basis` default to `null` until validated road geometry, surface friction, and transportation-engineering review are available.
- **Prototype risk index:** Risk scores (0–100) and bands (`low`, `moderate`, `high`, `critical`) are deterministic rule-engine outputs for UI/demo consistency, not calibrated crash probabilities.
- **Safety boundary:** No physical vehicle blind-spot perception is present; restricted-visibility and no-overtaking advisories are inferred from mapped road metadata.
