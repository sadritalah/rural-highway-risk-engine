# Project Blueprint
## Rural Highway Risk Engine: Dynamic Speed & Blind-Spot Alerts

**Theme:** Road Safety — Theme 01  
**Build model:** Two-person team, AI-assisted development  
**Primary outcome:** A working prototype that converts road, crash, weather, and speed-context data into timely, explainable driver advisories.

---

## 1. Executive summary

Rural highways can contain hazardous curves, limited sight distance, changing surface conditions, fog-prone stretches, poorly lit areas, and historically high-risk crash locations. Drivers may receive little advance warning, particularly where roadside infrastructure and connectivity are limited.

The Rural Highway Risk Engine is a context-aware advisory system. It combines four main classes of information:

1. **Road geometry:** curvature, road class, segment length, junctions, mapped restrictions, and available visibility metadata.
2. **Historical crash risk:** crash locations or road stretches identified from credible public/partner datasets.
3. **Environmental conditions:** rain, fog, visibility, wind, and other relevant weather signals.
4. **Observed traffic behaviour:** anonymized, aggregated vehicle speeds where a legitimate data source exists.

The engine associates the driver's current GPS position with a road segment, evaluates the upcoming segment, and returns a risk level and a short advisory. The client presents this as a visual card and, when enabled and supported, a spoken alert.

The central product idea is **anticipatory road-risk communication**: warn before a hazardous section rather than simply reacting after the driver enters it.

## 2. Problem statement

Rural roads may have limited intelligent transport infrastructure. A driver can approach a sharp bend, a crash-prone stretch, a fog-affected section, or a road with restricted overtaking visibility without receiving a timely, location-specific warning. Expensive gantries and continuous roadside sensors are not practical on every rural road.

A low-bandwidth, software-first solution can reuse existing geospatial data, weather feeds, and appropriately aggregated traffic observations to provide useful advisories on ordinary smartphones.

The hackathon problem statement should be framed as:

> How might we provide timely, explainable, location-aware speed and restricted-overtaking advisories on rural highways using affordable data sources and an offline-capable mobile application?

Do not present any single headline statistic as universally applicable unless the team can trace it to a named report, year, denominator, and geographic scope. Verify the exact figures in the final pitch before using them.

## 3. Goals

### Product goals

- Identify the road segment the user is travelling on or approaching.
- Estimate risk for the next relevant segment, not just the current GPS point.
- Generate an explainable risk category: Low, Moderate, High, or Critical.
- Recommend a cautious advisory speed only when road data and a defensible rule support it.
- Warn about mapped blind curves, restricted sight distance, and no-overtaking risk.
- Account for relevant weather conditions.
- Work with cached data when connectivity is intermittent.
- Communicate uncertainty and data freshness.

### Engineering goals

- Keep backend and frontend independently developable.
- Use documented JSON contracts and deterministic risk calculations.
- Use a small sample dataset for a repeatable demo.
- Make all external data sources replaceable.
- Avoid dependence on paid services for the basic demo.
- Include unit tests for risk rules and GPS-to-road matching.

## 4. Non-goals and boundaries

The MVP will not:

- Control a vehicle, brake, steer, or override the driver.
- Claim to be a certified ADAS or collision-avoidance system.
- Detect pedestrians, vehicles, or physical blind spots using a phone camera.
- Guarantee that a road is safe or that an accident will not occur.
- Replace legal speed limits, road signs, police instructions, or official warnings.
- Predict crashes using an unvalidated machine-learning model.
- Depend on continuous cellular data.
- Collect personally identifiable trip histories or raw individual speed traces.
- Automatically infer a legal speed limit from curvature alone.

**Terminology:** Use “blind-curve / restricted-visibility / no-overtaking advisory” in product copy. “Blind-spot detection” normally implies sensing an area around a vehicle; this MVP does not do that.

## 5. Users and primary use case

### Primary user

A driver travelling on a rural or semi-rural highway who has a smartphone mounted safely and can receive concise voice advisories.

### Secondary users

- Road-safety researchers and local authorities evaluating risk-prone segments.
- Fleet operators interested in aggregated risk hotspots.
- Hackathon judges evaluating technical feasibility and social impact.

### Core user journey

1. Driver launches the app.
2. App explains the purpose and requests location permission.
3. Driver chooses Live Drive or Demo Route.
4. App obtains GPS coordinates and accuracy.
5. Client map-matches the location to a road segment.
6. Client requests risk information for the current/upcoming segment.
7. Backend evaluates geometry, crash history, weather, and available traffic-speed context.
8. Backend returns a risk score, category, factors, confidence, timestamp, and advisory.
9. Client displays the warning and speaks it if voice alerts are enabled.
10. If offline, client uses cached segment and weather context, visibly marking the result as offline/stale.

## 6. Functional requirements

### FR-01: Location acquisition

- Ask for permission only after explaining why location is needed.
- Show GPS state: unavailable, acquiring, active, low accuracy.
- Display accuracy in metres when available.
- Do not imply high precision when GPS accuracy is poor.
- Provide a demo-location mode so the hackathon demo does not depend on outdoor GPS.

### FR-02: Road-segment matching

- Match current coordinates to the nearest plausible road segment.
- Consider distance to segment and, where available, travel direction/heading.
- Reject implausibly distant matches.
- Return match confidence and the selected segment identifier.
- Avoid sudden switching between parallel roads; use a small amount of temporal smoothing.

### FR-03: Risk calculation

Calculate a deterministic score from documented inputs. The score must be explainable, bounded, and tested. See `RISK_MODEL.md`.

### FR-04: Speed advisory

- Never label the recommendation as a legal speed limit.
- Show the posted/legal limit only if sourced and verified.
- If a verified advisory speed is unavailable, show a qualitative instruction such as “Reduce speed and approach cautiously”.
- A curvature-based speed estimate must be clearly labelled as a prototype advisory and must use conservative, documented assumptions.
- Do not display a numeric speed when the input geometry is missing, implausible, or low confidence.

### FR-05: Restricted-overtaking advisory

Trigger an advisory when mapped metadata indicates a blind curve, restricted sight distance, sharp curve, crest, junction, or an explicitly mapped no-overtaking zone. Do not claim to detect an oncoming vehicle.

### FR-06: Weather context

- Use a weather provider adapter so the provider can be changed.
- Store observation time and source.
- Treat missing/stale weather as unknown, not as safe.
- Rain/fog alerts must be based on explicit thresholds and documented units.
- Provide a manual/demo override for predictable judging.

### FR-07: Voice and visual alerts

- Keep messages short, specific, and actionable.
- Avoid repeatedly speaking the same warning.
- Provide a mute control and visible alert history.
- Do not require the driver to interact with the phone while moving.
- Use a prominent visual state and optional spoken warning.

### FR-08: Offline mode

- Cache the app shell.
- Allow a user to download a bounded route/area risk package.
- Store road segments and their static attributes locally.
- Mark cached weather and dynamic speed data with age/freshness.
- When offline, use static road geometry and crash-risk context; do not pretend that live weather or live traffic is available.
- Show “Offline — using downloaded road data” and a data timestamp.

### FR-09: Transparency

Each advisory should include:
- Risk level and score.
- Main contributing factors.
- Data timestamp.
- Online/offline state.
- Confidence or quality indicator.
- A plain-language explanation.

## 7. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Local advisory evaluation should feel responsive; target under 500 ms for cached segment evaluation on a typical phone. |
| Connectivity | Core cached-road advisory should function without network access. |
| Reliability | Missing data must not be silently interpreted as zero risk. |
| Privacy | No account required for the demo; no raw trip history retained by default. |
| Accessibility | High contrast, large touch targets, concise text, voice option. |
| Battery | Avoid unnecessary high-frequency GPS polling; allow configurable sampling. |
| Maintainability | Typed contracts, modular adapters, tests, documented setup. |
| Explainability | Show which factors raised the risk score. |

## 8. Recommended MVP scope

### Must-have

1. Mobile-first PWA.
2. Demo route with simulated GPS progression.
3. Road-segment GeoJSON dataset.
4. Segment matching.
5. Deterministic risk engine.
6. Curve and restricted-overtaking warnings.
7. Weather risk input (live provider if feasible; deterministic demo fixture otherwise).
8. Visual and voice advisories.
9. Offline cached sample route.
10. Explainable risk factors and timestamps.

### Should-have

- Live browser GPS.
- Weather API adapter.
- Map display with road-segment overlays.
- Aggregated speed anomaly input.
- Downloadable route package.

### Could-have

- More detailed road surface/lighting attributes.
- Admin dashboard for data review.
- User-reported hazard submissions with moderation.
- Fleet-level aggregate analytics.

### Explicitly defer

- Deep learning crash prediction.
- Camera-based vehicle/pedestrian detection.
- Real-time vehicle-to-vehicle communication.
- Automated legal speed-limit determination.
- Large-scale production ingestion pipelines.

## 9. System workflow

```text
Road/crash/geometry/weather inputs
             |
             v
      Data normalization
             |
             v
    Road segment repository
             |
             v
 GPS coordinate -> segment matching
             |
             v
   Upcoming segment selection
             |
             v
  Risk factors + confidence checks
             |
             v
       Risk score engine
             |
             v
   Advisory generation service
             |
       API / local cache
             |
             v
  Map + alert card + voice warning
```

## 10. Risk score interpretation

The MVP uses a transparent weighted rule system rather than machine learning. The score is a prioritization aid for the prototype, not a calibrated probability of a crash.

Suggested categories:
- 0–24: Low
- 25–49: Moderate
- 50–74: High
- 75–100: Critical

These bands are initial product thresholds, not scientifically validated injury-risk boundaries. They must be tuned using expert review and validation data before real-world deployment.

The engine should expose the factor contributions so a judge can understand why the score changed. See `RISK_MODEL.md`.

## 11. Data strategy

Use a layered strategy:

1. **Synthetic demo data:** hand-authored GeoJSON for a short, fictional rural route. Use this to guarantee a repeatable demonstration.
2. **Open geospatial data:** OpenStreetMap road geometry and tags where appropriate, subject to OSM attribution and licensing requirements.
3. **Official crash data:** use only if the dataset is accessible, documented, and sufficiently geocoded. Record source, period, coverage, and limitations.
4. **Weather:** provider API or static fixture; record source and observation time.
5. **Speed observations:** use only a legitimate provider or synthetic aggregate demo data. Never fabricate a claim that live floating-car data is connected.

A dataset must have a source record, license/terms note, geographic coverage, update timestamp, and known limitations. Details are in `DATA_SOURCES_AND_INGESTION.md`.

## 12. Demo route design

Create a short fictional route with at least six distinguishable segments:

- Segment A: straight, low historical risk, dry weather.
- Segment B: moderate curve.
- Segment C: sharp blind curve with restricted visibility.
- Segment D: historical crash-risk hotspot.
- Segment E: rain-affected segment.
- Segment F: fog/low-visibility segment.

The demo controller advances the simulated GPS position along the route. At each segment transition, the app should update the risk card and speak only when a new, materially different warning is warranted.

The app must visibly label the route and environmental values as simulated. Do not use invented crash records as real-world facts.

## 13. User interface outline

### Main drive screen

- Top: GPS/connectivity state and voice toggle.
- Map: current position, route, next risk segment.
- Main advisory card: risk category, recommended action, distance to segment.
- Factor chips: “Sharp curve”, “Crash history”, “Heavy rain”, “Low visibility”.
- Bottom: Demo Route / Live Drive / Download Area controls.

### Risk detail panel

- Risk score and category.
- Contributing factors and their weights/contributions.
- Data freshness.
- Confidence/quality.
- Explanation of why a numeric speed advisory is or is not shown.

### Offline indicator

A persistent, unambiguous label: “Offline — using downloaded road data”. Clearly distinguish cached static data from unavailable live data.

## 14. Suggested delivery milestones

| Milestone | Deliverable |
|---|---|
| M0 — Contract | API schemas, repository, mock fixtures, agreed stack |
| M1 — Skeleton | FastAPI health endpoint and PWA shell |
| M2 — Intelligence | Segment model, matching, risk calculation, advisory endpoint |
| M3 — Driver UI | Map, demo route, GPS state, alert card |
| M4 — Integration | API integration, voice alerts, offline cache |
| M5 — Hardening | Tests, failure states, accessibility, privacy review |
| M6 — Demo | Scripted route, screenshots, pitch, architecture explanation |

## 15. Definition of done

The MVP is done when:

- A new developer can follow the README and run it locally.
- The demo route can be replayed deterministically.
- Each test segment produces the expected category and advisory.
- A blind-curve segment triggers a no-overtaking warning.
- Rain/fog fixtures alter the risk result in the expected direction.
- Missing or stale data is disclosed.
- The app can run the downloaded demo route in airplane mode.
- The UI distinguishes legal limits from advisory speeds.
- No screen claims physical blind-spot detection.
- No live-data integration is claimed unless it is actually configured and working.
- The team can explain data provenance, risk calculation, limitations, and future validation needs.
