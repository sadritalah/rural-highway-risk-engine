# Testing Plan and Acceptance Criteria

## 1. Backend unit tests

### Segment matching
- Point close to a segment matches expected segment.
- Point far from all roads returns no match.
- Poor GPS accuracy reduces confidence.
- Parallel-road ambiguity is not silently treated as high confidence.
- Coordinates are validated.

### Risk engine
- Factor contributions are bounded.
- Total score remains 0–100.
- Category boundaries are correct.
- Missing/stale data is marked unknown.
- Weather thresholds work at boundary values.
- Blind curve generates no-overtaking advisory.
- Numeric speed is null when required geometry is missing.
- Risk score is not described as crash probability.

### API
- Valid request returns contract-compliant JSON.
- Invalid coordinates return 422 or documented error.
- Unknown segment returns 404.
- Provider outage produces graceful response.
- Demo route package returns valid GeoJSON.

## 2. Frontend tests

- Location permission denied state is understandable.
- GPS unavailable state is shown.
- Poor accuracy is disclosed.
- Demo route works without GPS.
- Risk card displays correct category and factors.
- Voice toggle works.
- Same warning is not spoken repeatedly.
- Mute state is respected.
- Offline badge appears when network is unavailable.
- Cached data timestamp is visible.
- Stale weather is not shown as current.
- Layout works at phone viewport sizes.

## 3. End-to-end scenarios

| Scenario | Input | Expected behaviour |
|---|---|---|
| Clear straight | Straight segment, no known hazard | Low/appropriate risk, no unnecessary warning |
| Sharp curve | Sharp curve metadata | Curve warning |
| Blind curve | Restricted visibility true | Do-not-overtake warning |
| Crash hotspot | Credible high risk flag | High-risk warning and explanation |
| Heavy rain | Fresh heavy-rain fixture | Wet-road advisory |
| Fog | Low-visibility fixture | Low-visibility advisory |
| Missing weather | Weather unavailable | No live weather claim; confidence reduced |
| No road match | GPS far from dataset | Unknown/no-match state |
| Offline | Network disabled, package cached | Static advisory continues; dynamic inputs marked unavailable |
| Stale cache | Old package/weather | Stale warning and reduced confidence |

## 4. Acceptance checklist

- [ ] App launches on desktop and mobile viewport.
- [ ] Demo route runs end-to-end.
- [ ] At least four distinct risk scenarios are demonstrated.
- [ ] Voice warning is clear and not repetitive.
- [ ] Offline demo succeeds with network disabled after cache download.
- [ ] Data provenance is visible.
- [ ] All sample/simulated data is labelled.
- [ ] No false claim of physical blind-spot detection.
- [ ] No unsupported numeric speed recommendation.
- [ ] Backend tests pass.
- [ ] Frontend tests pass.
- [ ] Setup instructions work on a clean machine.
