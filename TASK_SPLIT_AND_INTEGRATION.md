# Two-Developer Work Split and Integration Plan

## 1. Ownership

| Area | Developer 1: Intelligence/backend | Developer 2: Mobile/client |
|---|---|---|
| Primary ownership | Risk engine and data/API | Driver experience and offline client |
| Data model | Road segment, weather, speed context | Client types and local cache representation |
| Geospatial | Segment geometry and server matching | GPS acquisition and local/demo route progression |
| Risk | Scoring, confidence, factor explanations | Render risk and action clearly |
| Alerts | Advisory payload and trigger metadata | Voice, visual, duplicate suppression |
| Offline | Build route/area package endpoint | Service worker, IndexedDB, offline fallback |
| Testing | API and risk unit tests | UI, GPS/demo, offline tests |
| Documentation | Data provenance and API docs | UX and operational instructions |

## 2. Shared work

Both developers jointly own:
- API contract changes.
- Naming and units.
- Risk category definitions.
- End-to-end acceptance tests.
- Final integration and demo.
- Safety and privacy review.

Neither developer should silently change shared response fields. Propose changes in a pull request and update `API_CONTRACT.md`.

## 3. Parallel workflow

### Day 0: Agree and scaffold

Both developers:
- Read the project blueprint.
- Confirm React + TypeScript + Vite, FastAPI, and SQLite.
- Agree on API contract and sample fixtures.
- Create repository and branches.
- Run each skeleton locally.

Developer 1:
- Create FastAPI app and `/health`.
- Define Pydantic models.
- Load sample GeoJSON.

Developer 2:
- Create responsive PWA shell.
- Define matching TypeScript interfaces.
- Build static risk card and demo route screen.

### Day 1: Independent vertical slices

Developer 1:
- Segment repository.
- Nearest-segment matching.
- Deterministic risk function.
- `/risk/nearby` endpoint with fixture weather.

Developer 2:
- Map or route diagram.
- Demo route progression.
- GPS permission state.
- Static mock API service.

### Day 2: Connect

Developer 1:
- Finalize response schema.
- Add weather adapter and offline package endpoint.
- Add API tests.

Developer 2:
- Replace mock with API client.
- Add visual/voice alert manager.
- Add IndexedDB cache.

### Day 3: Offline and polish

Developer 1:
- Add stale-data handling and package metadata.
- Validate missing/invalid inputs.
- Provide stable demo fixtures.

Developer 2:
- Test airplane-mode demo.
- Suppress repeated voice alerts.
- Add connectivity and data freshness indicators.

### Final period: Test and pitch

Both:
- Run acceptance checklist.
- Rehearse demo.
- Capture screenshots.
- Explain limitations honestly.
- Freeze features before presentation.

## 4. Integration rules

1. Contract-first: use `API_CONTRACT.md` and JSON schemas.
2. Mock-first: Developer 2 can use `frontend/src/mocks` until the backend is ready.
3. Stable IDs: segment IDs must be identical in GeoJSON, API responses, and offline packages.
4. Units: coordinates are WGS84 longitude/latitude; distance in metres; speed in km/h; rainfall in mm/h; visibility in metres.
5. Time: ISO-8601 UTC timestamps.
6. Unknown is not zero: use `null` plus a status/quality field.
7. No fake integrations: mark simulated weather/speed/crash data as `demo`.
8. Version the risk rules: return `risk_model_version`.
9. Keep a working main branch. Merge small, tested changes.
10. Do not let AI tools rewrite the entire project when a focused patch is enough.

## 5. Integration checklist

- [ ] Frontend and backend agree on all field names.
- [ ] Both use the same segment IDs.
- [ ] API response validates against schema.
- [ ] GPS accuracy is handled.
- [ ] No-match result is an unknown state, not low risk.
- [ ] Voice alert only fires once per segment/severity transition.
- [ ] Offline package contains version, timestamp, and segment features.
- [ ] Offline mode does not display stale weather as live.
- [ ] Numeric speed advisory is suppressed when inputs are insufficient.
- [ ] Demo data is visibly labelled.
