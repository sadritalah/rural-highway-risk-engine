# Architecture and Technical Design

## 1. Architecture choice

Use a modular monolith for the hackathon. One FastAPI backend and one PWA frontend are enough. Keep internal modules separate so the system can evolve without the overhead of microservices.

```mermaid
flowchart LR
  subgraph Inputs
    OSM[Road geometry / tags]
    CR[Crash-risk dataset]
    WX[Weather provider]
    SP[Aggregate speed observations]
    DEMO[Demo fixtures]
  end

  subgraph Backend
    ING[Ingestion and normalization]
    DB[(SQLite repository)]
    MATCH[Road segment matching]
    RISK[Risk engine]
    ADV[Advisory builder]
    API[FastAPI]
    ING --> DB
    DB --> MATCH
    DB --> RISK
    WX --> RISK
    SP --> RISK
    MATCH --> ADV
    RISK --> ADV
    ADV --> API
  end

  subgraph Client
    PWA[React PWA]
    GPS[Browser GPS]
    CACHE[IndexedDB + service worker]
    MAP[Map and route display]
    ALERT[Visual / voice alert manager]
    GPS --> PWA
    PWA <--> API
    PWA <--> CACHE
    PWA --> MAP
    PWA --> ALERT
  end

  OSM --> ING
  CR --> ING
  DEMO --> ING
```

## 2. Backend modules

Suggested structure:

```text
backend/
├── app/
│   ├── main.py
│   ├── api/
│   │   ├── health.py
│   │   ├── segments.py
│   │   ├── risk.py
│   │   └── packages.py
│   ├── core/
│   │   ├── config.py
│   │   └── logging.py
│   ├── models/
│   │   ├── road_segment.py
│   │   ├── weather.py
│   │   └── advisory.py
│   ├── services/
│   │   ├── segment_matcher.py
│   │   ├── risk_engine.py
│   │   ├── advisory_builder.py
│   │   └── package_builder.py
│   ├── repositories/
│   │   └── segment_repository.py
│   ├── adapters/
│   │   ├── weather_provider.py
│   │   └── speed_provider.py
│   └── data/
│       └── seed_demo_data.py
├── tests/
├── requirements.txt
└── .env.example
```

### Backend responsibilities

- Validate all input with Pydantic.
- Keep risk calculations deterministic and side-effect free.
- Keep provider-specific logic inside adapters.
- Store road segment geometry and metadata.
- Expose versioned API routes under `/api/v1`.
- Return explicit errors for unknown segment IDs and invalid coordinates.
- Do not expose provider API keys to the client.
- Add CORS only for configured development origins.

## 3. Frontend modules

Suggested structure:

```text
frontend/
├── src/
│   ├── app/
│   ├── components/
│   │   ├── RiskCard.tsx
│   │   ├── MapView.tsx
│   │   ├── GpsStatus.tsx
│   │   ├── ConnectivityBadge.tsx
│   │   └── AlertSettings.tsx
│   ├── features/
│   │   ├── drive/
│   │   ├── demo-route/
│   │   ├── advisories/
│   │   └── offline/
│   ├── services/
│   │   ├── api.ts
│   │   ├── geolocation.ts
│   │   ├── speech.ts
│   │   └── roadMatcher.ts
│   ├── storage/
│   │   └── offlineDb.ts
│   ├── types/
│   └── tests/
├── public/
│   └── manifest.webmanifest
└── package.json
```

### Frontend responsibilities

- Request and manage GPS permission.
- Show GPS accuracy and connectivity.
- Match the current position to local/downloaded segments when offline.
- Request backend risk when online.
- Fall back to cached static data when offline.
- Avoid duplicate voice alerts.
- Keep all controls large and easy to understand.
- Provide a deterministic demo mode.

## 4. Data flow

### Online

1. Browser emits GPS coordinate, accuracy, and optional heading.
2. Client sends coordinate to `/api/v1/risk/nearby`.
3. Backend matches the nearest plausible segment.
4. Backend evaluates the next segment and risk factors.
5. Backend returns advisory JSON.
6. Client checks whether this warning is new or materially changed.
7. Client updates the map/card and optionally speaks the warning.

### Offline

1. PWA shell is served by the service worker.
2. Client reads a downloaded road package from IndexedDB.
3. Local matcher selects the nearest plausible segment.
4. Local rule subset calculates static risk from geometry and crash history.
5. Weather and speed factors are omitted or marked stale/unknown unless cached and still within their freshness window.
6. Client displays an offline warning and timestamp.

The frontend and backend should share the same documented risk-rule version. If duplicating the complete risk algorithm in TypeScript becomes error-prone, keep offline logic intentionally conservative and limited to static rules; include a `calculation_mode` field such as `server`, `offline_static`, or `demo`.

## 5. Geospatial implementation

For the MVP, store each segment as a LineString with:
- `segment_id`
- `road_name`
- `road_class`
- `coordinates`
- `length_m`
- `curvature_class`
- `curve_radius_m` when available
- `visibility_class`
- `overtaking_restricted`
- `historical_risk_index`
- `posted_speed_kph` only when verified
- `source_metadata`

Use a geospatial library such as Shapely for point-to-line distance and segment operations. Convert coordinates to a suitable projected CRS for metric calculations; do not calculate metre distances directly from latitude/longitude degrees.

For a small demo dataset, a simple nearest-segment search is adequate. Add a spatial index if needed. Avoid implementing a sophisticated map matcher unless the demo proves the simple approach inadequate.

## 6. API versioning and error handling

All routes live under `/api/v1`. Use consistent error JSON:

```json
{
  "error": {
    "code": "SEGMENT_NOT_FOUND",
    "message": "No suitable road segment was found.",
    "request_id": "optional-id"
  }
}
```

Do not return a fabricated low-risk result when matching fails. Return a clear unknown state.

## 7. Security and configuration

- Store API keys in backend environment variables.
- Commit `.env.example`, never `.env`.
- Validate and bound all incoming values.
- Apply rate limits if public deployment is used.
- Do not log precise user coordinates by default.
- Do not store individual speed traces.
- Pin dependencies and use a lockfile.
- Restrict CORS to local development and deployment origins.

## 8. Deployment

For the hackathon, deploy frontend and backend separately or use one host with a reverse proxy. The demo must also run locally. Include a single documented command or script to start both services if practical.

A map tile service may require network access and may have usage policies. Offline map tiles are optional for the MVP; offline risk advisories can work with a simplified route diagram if full offline mapping is too costly or complex.
