import { describe, expect, it, vi } from 'vitest';
import { AlertManager } from '../services/alertManager';
import type { NearbyRiskResponse } from '../types/api';

function makeResponse(
  segmentId: string,
  level: NearbyRiskResponse['risk']['level'],
  advisoryType = 'CURVE_CAUTION',
): NearbyRiskResponse {
  return {
    request_id: 'req-test',
    generated_at: '2026-12-22T12:00:00Z',
    calculation_mode: 'demo',
    risk_model_version: '0.1.0',
    match: {
      segment_id: segmentId,
      distance_to_segment_m: 5,
      match_confidence: 'high',
    },
    upcoming_segment: {
      segment_id: segmentId,
      road_name: 'Demo Link',
      distance_ahead_m: 120,
      length_m: 300,
    },
    risk: {
      score: level === 'high' ? 60 : 30,
      level,
      confidence: 'high',
      factors: [],
    },
    advisory: {
      type: advisoryType,
      message: 'Caution ahead.',
      recommended_speed_kph: null,
      speed_advisory_basis: null,
      valid_for_m: 300,
      priority: level === 'unknown' ? 'low' : level,
    },
    data_quality: {
      road_data: 'current_for_demo',
      weather: 'unavailable',
      traffic_speed: 'unavailable',
      offline: false,
    },
  };
}

describe('AlertManager', () => {
  it('suppresses repeated alerts for the same segment, advisory, and severity within cooldown', () => {
    const manager = new AlertManager(20_000);
    const res = makeResponse('SEG-B', 'moderate');

    const first = manager.evaluate(res, 1_000);
    expect(first.shouldAlert).toBe(true);
    expect(first.reason).toBe('new_segment');

    const second = manager.evaluate(res, 5_000);
    expect(second.shouldAlert).toBe(false);
    expect(second.reason).toBe('suppressed_duplicate');
  });

  it('re-alerts when severity increases on the same segment', () => {
    const manager = new AlertManager(20_000);
    expect(manager.evaluate(makeResponse('SEG-C', 'moderate'), 1_000).shouldAlert).toBe(true);

    const escalated = manager.evaluate(makeResponse('SEG-C', 'high'), 3_000);
    expect(escalated.shouldAlert).toBe(true);
    expect(escalated.reason).toBe('severity_increased');
  });

  it('respects mute state when speaking', () => {
    const manager = new AlertManager();
    const speakSpy = vi.spyOn(window.speechSynthesis, 'speak');

    expect(manager.speak('Sharp curve ahead', true)).toBe(false);
    expect(speakSpy).not.toHaveBeenCalled();

    expect(manager.speak('Sharp curve ahead', false)).toBe(true);
    expect(speakSpy).toHaveBeenCalledTimes(1);
  });
});
