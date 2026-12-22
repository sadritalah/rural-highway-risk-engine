# Risk Model — Explainable Rules for MVP

## 1. Purpose

The MVP needs a transparent, testable method for combining heterogeneous risk signals. Use a deterministic weighted rule model. Do not train a machine-learning model on synthetic or tiny data and claim predictive validity.

The output is a **prototype risk index from 0 to 100**, not a probability of a crash.

## 2. Candidate factors and initial weights

These are starting design weights for a hackathon prototype. They are not validated empirical coefficients.

| Factor | Initial maximum contribution | Example evidence |
|---|---:|---|
| Sharp curvature | 20 | Verified curve class or measured radius |
| Restricted visibility / blind curve | 20 | Mapped sight restriction or verified road attribute |
| Historical crash-risk indicator | 20 | Credible, geocoded crash history or documented blackspot designation |
| Rain / wet-weather condition | 12 | Current normalized rainfall or wet-road observation |
| Fog / low visibility | 15 | Current visibility or fog observation |
| Speed anomaly | 13 | Legitimate aggregated speed distribution indicating unusually high speeds |
| **Maximum** | **100** | |

Do not award a factor's maximum just because a field is missing. Missing data contributes zero to the arithmetic only if the response also records that the factor is unknown and reduces confidence. A missing factor must never be described as evidence of safety.

## 3. Example rule definitions

The team must document exact thresholds in code and tests. Suggested demo rules:

### Curvature
- `sharp`: 20
- `moderate`: 10
- `gentle` or verified straight: 0
- `unknown`: no contribution; lower confidence

If using radius, define and test thresholds appropriate to the assumed road class and speed context. Do not treat one radius threshold as universally safe for all roads.

### Restricted visibility
- Verified blind curve / restricted sight distance / mapped no-overtaking zone: 20
- Known crest or junction with constrained visibility: configurable partial contribution
- Unknown: no contribution and lower confidence

### Historical crash risk
Use a normalized, documented segment-level index or official blackspot designation:
- high: 20
- medium: 12
- low: 4
- no reliable data: unknown, not “zero crashes”

If using raw counts, normalize by exposure (traffic volume, road length, and observation period) where possible. A raw count alone can mislead.

### Rain
Example demo-only bands:
- heavy rain: 12
- moderate rain: 7
- light rain: 3
- no rain observed: 0
- unavailable/stale: unknown

Thresholds must be configurable and clearly marked as prototype values.

### Fog / visibility
Example:
- visibility below 500 m: 15
- 500–1000 m: 8
- above 1000 m: 0
- unavailable/stale: unknown

These are illustrative trigger bands, not legal or universal operational limits. Align any real deployment thresholds with authoritative local guidance and validation.

### Speed anomaly
Only use legitimate aggregate observations. Example approach:
- Compare a robust aggregate speed statistic (e.g., median or 85th percentile) to a verified posted limit or a validated road-context threshold.
- Do not use an individual driver's speed trace as a public traffic statistic.
- If there is no trusted speed source or no valid reference limit, mark unavailable.

## 4. Score and category

`score = min(100, sum(factor_contributions))`

Initial categories:
- 0–24: `low`
- 25–49: `moderate`
- 50–74: `high`
- 75–100: `critical`

These bands are for interface behaviour and demo consistency only. They are not calibrated crash-risk levels.

## 5. Confidence

Confidence is separate from score.

Suggested rules:
- `high`: reliable road match, geometry available, and most relevant factors have fresh/credible data.
- `medium`: road match is plausible but one or more major inputs are unavailable or stale.
- `low`: poor GPS accuracy, ambiguous road match, sparse road attributes, or mostly missing dynamic inputs.

A high risk score can have low confidence. Show both.

## 6. Advisory mapping

| Condition | Advisory |
|---|---|
| Restricted visibility or blind curve | “Do not overtake. Restricted visibility ahead.” |
| Sharp curve | “Sharp curve ahead. Reduce speed and proceed cautiously.” |
| High/critical risk | Stronger visual/voice warning; explain contributing factors |
| Rain | “Wet-road conditions reported. Increase following distance and reduce speed as appropriate.” |
| Fog/low visibility | “Low visibility reported. Slow down safely and use appropriate vehicle lighting.” |
| Speed anomaly on segment | “Traffic speeds are elevated for this segment. Stay alert and follow posted limits.” |

Do not instruct a driver to make a sudden manoeuvre. Wording should encourage gradual, safe action.

## 7. Numeric speed advisory

The safest MVP choice is to avoid numeric recommended speed unless a defensible method and adequate data exist.

If the team implements a curve-based advisory:
- Treat it as a prototype engineering estimate, not a legal limit.
- Require a credible curve radius, road context, and valid units.
- Use a documented lateral-acceleration assumption reviewed by a qualified road-safety/transportation expert.
- Apply conservative rounding and safety margins.
- Never exceed a verified posted limit.
- Suppress the number if radius, geometry, match confidence, or road context is inadequate.
- Display “Advisory only — obey posted speed limits and road signs.”

A possible physics relationship is `v = sqrt(a_lat * R)`, where `v` is speed in m/s, `a_lat` is assumed lateral acceleration in m/s², and `R` is curve radius in metres. This equation alone does not produce a safe or legally appropriate speed. It omits superelevation, friction, vehicle class, road surface, grade, weather, driver behaviour, and local standards. Do not use it as a production safety recommendation without engineering validation.

## 8. Alert suppression

- Alert when entering the configured look-ahead window, not on every GPS update.
- Use a key such as `segment_id + advisory_type + severity_band`.
- Re-alert only if severity increases, the advisory changes materially, or the driver has left and re-entered the segment after a cooldown.
- Keep a short cooldown to avoid alert fatigue.
- Do not suppress a new restricted-overtaking warning merely because a generic curve warning was already spoken.

## 9. Required tests

- Each factor threshold boundary.
- Missing weather does not create a “safe” claim.
- Unknown crash history is not labelled zero crashes.
- Score is always between 0 and 100.
- Category mapping is correct at 24/25, 49/50, 74/75.
- Confidence decreases when critical inputs are missing.
- No numeric speed when curve radius is missing.
- Blind curve always produces restricted-overtaking advisory when verified metadata exists.
- Duplicate alert suppression works.
