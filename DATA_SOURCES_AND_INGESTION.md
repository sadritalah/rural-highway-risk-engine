# Data Sources and Ingestion Plan

## 1. Principle

Data availability and licensing are likely to be harder than coding the first prototype. Build the demo so it works with a small, clearly labelled synthetic dataset, then add real sources only when provenance and terms are understood.

Never imply that a public dataset is complete, current, or sufficiently precise unless its documentation supports that claim.

## 2. Data classes

| Data | Needed fields | MVP source strategy | Important limitation |
|---|---|---|---|
| Road geometry | LineString, road class, tags | OpenStreetMap extract or synthetic GeoJSON | Tags may be incomplete or outdated |
| Curves | Radius/class, geometry | Derive from geometry only with a documented method; manually annotate demo route | Geometry quality and map simplification affect estimates |
| Crash risk | Coordinates/segment, date, severity, source | Official open dataset or manually labelled fictional demo data | Public crash data may be incomplete, aggregated, or not geocoded |
| Weather | Rain, visibility/fog, timestamp | Weather provider adapter or demo fixture | Forecast/observation resolution may not match a road segment |
| Floating-car speed | Aggregated speed statistic, segment, time window, sample count | Provider partnership or simulated aggregate fixture | Do not scrape private data or collect identifiable traces |
| Posted speed limit | Value, units, source, verification date | Verified road signage/authoritative dataset | OSM tags may be missing or not authoritative |

## 3. OpenStreetMap

Potential use:
- Road centerlines and road classification.
- Road names and selected tags.
- Some speed-limit, access, and overtaking-related tags where mapped.

Requirements:
- Follow OpenStreetMap attribution requirements.
- Review ODbL obligations for the intended distribution/use.
- Respect the chosen extract/tile provider's terms and usage policy.
- Do not assume that OSM has complete crash, curve-radius, visibility, or legal speed-limit information.

## 4. Crash data

Preferred order:
1. Official government open-data portal or road-safety agency.
2. Publicly documented research dataset with clear geography and methodology.
3. Partner-provided data with permission.
4. Synthetic data for demo only.

For each source, record:
- Dataset title and publisher.
- URL and access date.
- Coverage and observation period.
- Geographic precision.
- Fields and units.
- License/terms.
- Known gaps and caveats.
- Transformation steps.

If crash points are clustered into segments, document the spatial buffer, time window, minimum sample count, and normalization method. Do not call a segment a “blackspot” solely because a few synthetic points were added to it.

## 5. Weather integration

Create an interface such as:

```python
class WeatherProvider:
    async def get_conditions(self, latitude: float, longitude: float):
        ...
```

Normalize all providers into the internal weather schema in `API_CONTRACT.md`.

Store:
- provider name,
- observation time,
- retrieval time,
- simulated flag,
- units,
- missing fields.

Weather must be considered stale after a configurable period. The app should show stale/unavailable status and not speak a live weather warning based on an old observation.

## 6. Floating-car speed observations

The phrase “floating-car data” refers to vehicle-derived traffic observations. For this prototype:
- Prefer a licensed provider feed or an explicit partner source.
- Aggregate observations by road segment and time window.
- Apply minimum sample-size thresholds.
- Avoid storing device IDs, registration numbers, or raw individual traces.
- Do not expose individual vehicle speeds.
- Mark synthetic speed observations as simulated.

If no legitimate feed is available, implement the adapter and demonstrate it with fixture data. In the pitch, say “designed to ingest aggregated floating-car speed data” rather than claiming live integration.

## 7. Synthetic demo dataset

Use a fictional route and clearly label all attributes. Suggested segment IDs:
- `SEG-A`: straight, dry, low risk.
- `SEG-B`: moderate curve.
- `SEG-C`: sharp blind curve; overtaking restricted.
- `SEG-D`: fictional historical-risk hotspot.
- `SEG-E`: rain condition fixture.
- `SEG-F`: fog/low-visibility fixture.

The dataset should contain no real person's information and should not be represented as a real highway safety record.

## 8. Data ingestion pipeline

```text
Raw source
  -> source/license validation
  -> schema validation
  -> coordinate/unit normalization
  -> quality checks
  -> segment association
  -> normalized repository
  -> risk engine
  -> API/offline package
```

Validation checks:
- Geometry is valid and non-empty.
- Coordinates fall within expected geography.
- Segment IDs are unique.
- Units are explicit.
- Timestamps parse correctly.
- Source metadata exists.
- Missing fields remain missing rather than being guessed.
- Synthetic and real records are distinguishable.

## 9. Attribution in product

Provide a small “Data sources & limitations” panel in the app or demo:
- Road geometry source and date.
- Weather source and observation time.
- Crash dataset source and period.
- Speed data status: live, cached, simulated, or unavailable.
- Data quality and known gaps.
