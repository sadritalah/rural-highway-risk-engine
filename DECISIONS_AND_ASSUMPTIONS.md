# Decisions and Assumptions Log

Update this file whenever the team makes a meaningful design decision.

## Initial decisions

| ID | Decision | Reason | Revisit when |
|---|---|---|---|
| D-001 | Build a modular monolith | Fastest path for a two-person hackathon team | Scale or deployment constraints require separation |
| D-002 | React + TypeScript + Vite PWA | One mobile-first codebase, browser GPS, installable app | Native device capability becomes essential |
| D-003 | FastAPI backend | Typed Python APIs and simple integration with geospatial libraries | Team stack constraints change |
| D-004 | SQLite for MVP | Low setup overhead | Dataset/query volume requires PostGIS |
| D-005 | Rule-based risk index | Explainable and testable with limited data | Representative labelled data and validation become available |
| D-006 | Synthetic demo route | Repeatable and honest demonstration | Verified local data is available |
| D-007 | “Blind-curve advisory” wording | No physical blind-spot sensors in MVP | Validated sensor/perception subsystem is added |
| D-008 | Offline static-risk fallback | Live weather/traffic cannot be guaranteed offline | Robust sync and freshness strategy is implemented |

## Assumptions to verify

- [ ] Hackathon permits a PWA/web app rather than requiring native Android.
- [ ] The team can use the chosen map library and tile provider under their terms.
- [ ] A suitable weather API or demo fixture is available.
- [ ] Official geocoded crash data is accessible for the intended demonstration geography.
- [ ] A legitimate floating-car data source is not assumed; fixture mode is acceptable.
- [ ] Both developers can run Python and Node.js locally.
- [ ] The final demo environment has a reliable fallback route if GPS or internet fails.

## Change log

Add entries in this format:

### YYYY-MM-DD — Decision title
- Context:
- Options considered:
- Decision:
- Consequences:
- Owner:
