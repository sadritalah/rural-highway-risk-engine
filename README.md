# Rural Highway Risk Engine
## Dynamic Speed & Blind-Spot Alerts — Theme 01: Road Safety

A two-developer, AI-assisted software prototype for context-aware rural-road risk advisories. The system combines road geometry, historical crash-risk locations, weather conditions, and (where available) anonymized aggregate vehicle-speed observations to generate driver-facing speed and overtaking advisories.

> **Safety boundary:** This is a research/demo decision-support prototype, not a certified Advanced Driver Assistance System (ADAS), navigation authority, or substitute for road signs, safe driving, or official weather warnings. It must never claim to detect a physical vehicle blind spot unless appropriate sensors and validated perception are actually present. In this project, “blind-spot alert” means a **blind-curve / restricted-visibility / no-overtaking-risk advisory** inferred from mapped road geometry and metadata.

## Quick start for the AI coding tools

1. Read `PROJECT_BLUEPRINT.md` completely.
2. Read `ARCHITECTURE.md`, `API_CONTRACT.md`, `RISK_MODEL.md`, and `SAFETY_AND_PRIVACY.md`.
3. Read the relevant developer prompt:
   - Developer 1: `prompts/DEVELOPER_1_MASTER_PROMPT.md`
   - Developer 2: `prompts/DEVELOPER_2_MASTER_PROMPT.md`
4. Read `TASK_SPLIT_AND_INTEGRATION.md` before changing shared interfaces.
5. Follow `DEVELOPMENT_WORKFLOW.md` and update `DECISIONS_AND_ASSUMPTIONS.md` when making material architectural changes.

## Proposed MVP stack

- **Client:** React + TypeScript + Vite, responsive mobile-first PWA.
- **Map:** Leaflet with OpenStreetMap-compatible tiles or MapLibre if the team has a suitable tile source.
- **Location:** Browser Geolocation API, with explicit permission and a visible GPS status.
- **Offline:** Service worker for app shell; IndexedDB for downloaded road-risk GeoJSON and recent advisories.
- **Voice:** Browser speech synthesis where supported; visual/haptic fallback where available.
- **Backend:** Python + FastAPI + Pydantic.
- **Data store:** SQLite for the hackathon MVP; keep repository/data-access boundaries so PostgreSQL/PostGIS can replace it later.
- **Data exchange:** GeoJSON for road segments and JSON for risk/advisory responses.
- **Testing:** Pytest for backend; Vitest/React Testing Library for frontend; Playwright for end-to-end smoke tests.

The stack is deliberately lightweight. Do not add Kafka, Kubernetes, microservices, a complex ML pipeline, or a paid map SDK unless a demonstrated requirement justifies it.

## Repository layout

```text
rural-highway-risk-engine/
├── README.md
├── PROJECT_BLUEPRINT.md
├── ARCHITECTURE.md
├── TASK_SPLIT_AND_INTEGRATION.md
├── API_CONTRACT.md
├── RISK_MODEL.md
├── DATA_SOURCES_AND_INGESTION.md
├── SAFETY_AND_PRIVACY.md
├── TESTING_AND_ACCEPTANCE.md
├── DEMO_AND_HACKATHON_STORY.md
├── DEVELOPMENT_WORKFLOW.md
├── DECISIONS_AND_ASSUMPTIONS.md
├── prompts/
│   ├── DEVELOPER_1_MASTER_PROMPT.md
│   └── DEVELOPER_2_MASTER_PROMPT.md
├── contracts/
│   ├── road-segment.schema.json
│   └── advisory.schema.json
├── data/
│   ├── sample-road-segments.geojson
│   └── sample-weather.json
├── backend/
└── frontend/
```

## MVP success criteria

A successful demo should show this complete journey:

1. User opens the app and grants location permission or selects a demo location.
2. The map shows the user's position and upcoming road segments.
3. The engine identifies the next relevant road segment.
4. The app displays a clear risk level and a recommended advisory speed when the data supports one.
5. A sharp curve, historical crash-risk segment, fog/rain condition, or restricted-visibility segment triggers an understandable warning.
6. The app can demonstrate a pre-downloaded offline route/area and continue generating local advisories without a network connection.
7. The demo clearly labels simulated data and explains limitations.

## First commands

Create the repository and have both developers work on separate branches. Suggested branches:

- `backend-risk-engine`
- `frontend-driver-app`

Agree on the JSON contracts before implementation. Use mock responses until the two modules are ready to integrate.
