import { describe, expect, it } from 'vitest';
import { DEMO_ROAD_SEGMENTS } from '../mocks/demoFixtures';
import { evaluateOfflineOrDemoRisk } from '../services/offlineRiskEngine';
import type { ClientMatchResult } from '../services/segmentMatcher';

describe('offlineRiskEngine', () => {
  const segC = DEMO_ROAD_SEGMENTS.features.find(
    (s) => s.properties.segment_id === 'SEG-C',
  )!;

  const matchC: ClientMatchResult = {
    matchedSegment: segC,
    upcomingSegment: segC,
    distanceToSegmentM: 4,
    distanceAheadM: 0,
    matchConfidence: 'high',
  };

  it('generates no-overtaking advisory for blind curve SEG-C with null numeric speed', () => {
    const result = evaluateOfflineOrDemoRisk({
      match: matchC,
      isOffline: false,
      includeWeather: true,
      useDemoWeatherFixtures: true,
    });

    expect(result.advisory.type).toBe('NO_OVERTAKING_AND_REDUCE_SPEED');
    expect(result.advisory.recommended_speed_kph).toBeNull();
    expect(result.risk.score).toBeGreaterThanOrEqual(50);
    expect(result.risk.score).toBeLessThanOrEqual(100);
    expect(result.risk.level).toBe('high');
  });

  it('marks weather unavailable and offline=true in offline static mode', () => {
    const segE = DEMO_ROAD_SEGMENTS.features.find(
      (s) => s.properties.segment_id === 'SEG-E',
    )!;
    const result = evaluateOfflineOrDemoRisk({
      match: {
        matchedSegment: segE,
        upcomingSegment: segE,
        distanceToSegmentM: 2,
        distanceAheadM: 0,
        matchConfidence: 'high',
      },
      isOffline: true,
      includeWeather: true,
      useDemoWeatherFixtures: true, // Should still be ignored when offline!
    });

    expect(result.calculation_mode).toBe('offline_static');
    expect(result.data_quality.offline).toBe(true);
    expect(result.data_quality.weather).toBe('unavailable');
    expect(result.data_quality.traffic_speed).toBe('unavailable');
    expect(result.risk.confidence).toBe('medium');
  });
});
