import { describe, expect, it } from 'vitest';
import { DEMO_ROAD_SEGMENTS } from '../mocks/demoFixtures';
import { matchRoadSegment } from '../services/segmentMatcher';

describe('segmentMatcher', () => {
  const segments = DEMO_ROAD_SEGMENTS.features;

  it('matches a point close to SEG-C with high confidence', () => {
    const result = matchRoadSegment(
      {
        latitude: 22.503,
        longitude: 88.3065,
        accuracy_m: 10,
        heading_deg: 20,
        speed_kph: 40,
      },
      segments,
      800,
    );

    expect(result).not.toBeNull();
    expect(result?.matchedSegment.properties.segment_id).toBe('SEG-C');
    expect(result?.matchConfidence).toBe('high');
  });

  it('returns null when GPS position is far from all road segments', () => {
    const result = matchRoadSegment(
      {
        latitude: 23.0,
        longitude: 89.0,
        accuracy_m: 10,
        heading_deg: null,
        speed_kph: null,
      },
      segments,
      800,
    );

    expect(result).toBeNull();
  });

  it('reduces match confidence to low when GPS accuracy is poor', () => {
    const result = matchRoadSegment(
      {
        latitude: 22.503,
        longitude: 88.3065,
        accuracy_m: 60,
        heading_deg: null,
        speed_kph: null,
      },
      segments,
      800,
    );

    expect(result).not.toBeNull();
    expect(result?.matchConfidence).toBe('low');
  });

  it('selects the next segment as upcoming when approaching segment end', () => {
    // Near end of SEG-A ([88.304, 22.5004])
    const result = matchRoadSegment(
      {
        latitude: 22.50039,
        longitude: 88.3038,
        accuracy_m: 8,
        heading_deg: 84,
        speed_kph: 50,
      },
      segments,
      800,
    );

    expect(result).not.toBeNull();
    expect(result?.matchedSegment.properties.segment_id).toBe('SEG-A');
    expect(result?.upcomingSegment.properties.segment_id).toBe('SEG-B');
    expect(result?.distanceAheadM).toBeGreaterThan(0);
  });
});
