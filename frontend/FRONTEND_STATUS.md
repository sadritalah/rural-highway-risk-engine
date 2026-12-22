# Frontend Status — Developer 2

## Implemented Features

- **Mobile-First Responsive PWA (`frontend/`):**
  - Installable PWA manifest (`vite-plugin-pwa`) with Workbox app-shell caching and offline tile fallback.
  - High-contrast active drive screen prioritizing GPS/connectivity status, upcoming segment + distance, risk category, qualitative action, contributing factor chips, and voice mute control.
- **API Client & Contract Parity (`src/types/api.ts`, `src/services/apiClient.ts`):**
  - Typed interfaces matching `API_CONTRACT.md` (`v1`), `contracts/advisory.schema.json`, and `contracts/road-segment.schema.json`.
  - Connects to `/health`, `POST /api/v1/risk/nearby`, `GET /api/v1/segments/{segment_id}`, and `GET /api/v1/packages/demo-route`.
- **Demo Route & Live GPS (`src/mocks/demoFixtures.ts`, `src/hooks/useGpsLocation.ts`):**
  - Deterministic 7-waypoint demo progression across `SEG-A` through `SEG-F` without requiring physical GPS.
  - Live GPS mode requests location permission only after displaying a clear privacy/purpose explanation, and explicitly handles permission denied, unavailable, and poor accuracy (`> 35 m`).
- **Voice & Visual Alert Manager (`src/services/alertManager.ts`):**
  - Uses browser `SpeechSynthesis` where supported, with mute toggle and visual fallback.
  - Deduplicates alerts by `segment_id + advisory_type + risk_level` with a 20-second cooldown, re-alerting immediately on severity escalation or material advisory change.
- **Offline Package Cache & Static Evaluator (`src/services/offlineCache.ts`, `src/services/segmentMatcher.ts`, `src/services/offlineRiskEngine.ts`):**
  - Downloads and stores `demo-route-v1` in IndexedDB (`idb`) with a client-side download timestamp.
  - Runs client-side geospatial matching and conservative static risk evaluation offline, explicitly marking `calculation_mode: "offline_static"` and `weather: "unavailable"`.

## Commands

### Install & Run Dev Server

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

### Build & Typecheck

```bash
cd frontend
npm run lint
npm run build
```

### Run Tests

```bash
cd frontend
npm test
```

## Supported Browsers

- Modern Chromium (Chrome/Edge desktop & Android) — full PWA installability, Geolocation, IndexedDB, and `SpeechSynthesis`.
- Firefox / Safari (iOS & macOS) — Geolocation and IndexedDB supported; `SpeechSynthesis` availability depends on OS/browser voice packs (app degrades gracefully to visual-only alerts when unavailable).

## Known Limitations

- **Simulated Demo Data:** Demo route segments (`SEG-A`..`SEG-F`) and demo weather fixtures are fictional/simulated and visibly badged `SIMULATED DEMO`.
- **Numeric Speed Advisory:** `recommended_speed_kph` remains `null` until validated road geometry and transportation-engineering review exist; the UI displays qualitative guidance and instructs drivers to obey posted limits.
- **Map Tiles Offline:** OpenStreetMap tiles are cached opportunistically when viewed online (`NetworkFirst`); offline areas without pre-viewed tiles fall back to the dark canvas and segment progress strip.
- **Safety Boundary:** No physical vehicle blind-spot sensing is performed; warnings reflect mapped blind-curve and restricted-visibility metadata only.
