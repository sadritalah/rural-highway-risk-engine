import { DEMO_WEATHER_SCENARIOS } from '../mocks/demoFixtures';
import type {
  AdvisoryPayload,
  AdvisoryPriority,
  CalculationMode,
  ConfidenceLevel,
  NearbyRiskResponse,
  RiskFactor,
  RiskLevel,
  RoadSegmentFeature,
  WeatherConditionFixture,
} from '../types/api';
import type { ClientMatchResult } from './segmentMatcher';

const RISK_MODEL_VERSION = '0.1.0';

function scoreToLevel(score: number): RiskLevel {
  if (score >= 75) return 'critical';
  if (score >= 50) return 'high';
  if (score >= 25) return 'moderate';
  return 'low';
}

function levelToPriority(level: RiskLevel): AdvisoryPriority {
  if (level === 'critical') return 'critical';
  if (level === 'high') return 'high';
  if (level === 'moderate') return 'moderate';
  return 'low';
}

/**
 * Deterministic client-side risk evaluator aligned with RISK_MODEL.md (v0.1.0).
 * Used for offline cached road packages (static attributes only) and as a
 * local fallback when the backend is unreachable in demo mode.
 */
export function evaluateOfflineOrDemoRisk(params: {
  match: ClientMatchResult;
  isOffline: boolean;
  includeWeather: boolean;
  useDemoWeatherFixtures: boolean;
}): NearbyRiskResponse {
  const { match, isOffline, includeWeather, useDemoWeatherFixtures } = params;
  const seg: RoadSegmentFeature = match.upcomingSegment;
  const props = seg.properties;
  const factors: RiskFactor[] = [];
  let score = 0;
  let missingCriticalCount = 0;

  // 1. Curvature
  if (props.curvature_class === 'sharp') {
    score += 20;
    factors.push({
      code: 'SHARP_CURVE',
      label: 'Sharp curve',
      contribution: 20,
      status: 'present',
      source: 'road_dataset',
    });
  } else if (props.curvature_class === 'moderate') {
    score += 10;
    factors.push({
      code: 'MODERATE_CURVE',
      label: 'Moderate curve',
      contribution: 10,
      status: 'present',
      source: 'road_dataset',
    });
  } else if (!props.curvature_class || props.curvature_class === 'unknown') {
    missingCriticalCount += 1;
    factors.push({
      code: 'CURVATURE_UNKNOWN',
      label: 'Road curvature unknown',
      contribution: null,
      status: 'unknown',
      source: 'road_dataset',
    });
  }

  // 2. Restricted visibility / blind curve
  if (props.visibility_class === 'blind_curve') {
    score += 20;
    factors.push({
      code: 'BLIND_CURVE',
      label: 'Blind curve / restricted sight distance',
      contribution: 20,
      status: 'present',
      source: 'road_dataset',
    });
  } else if (props.visibility_class === 'restricted') {
    score += 12;
    factors.push({
      code: 'RESTRICTED_VISIBILITY',
      label: 'Restricted visibility',
      contribution: 12,
      status: 'present',
      source: 'road_dataset',
    });
  } else if (props.overtaking_restricted) {
    score += 12;
    factors.push({
      code: 'NO_OVERTAKING',
      label: 'No-overtaking zone',
      contribution: 12,
      status: 'present',
      source: 'road_dataset',
    });
  }

  // 3. Historical crash risk
  if (props.historical_risk_level === 'high') {
    score += 20;
    factors.push({
      code: 'HISTORICAL_CRASH_HIGH',
      label: 'High historical crash-risk corridor (demo)',
      contribution: 20,
      status: 'present',
      source: 'road_dataset',
    });
  } else if (props.historical_risk_level === 'medium') {
    score += 12;
    factors.push({
      code: 'HISTORICAL_CRASH_MEDIUM',
      label: 'Elevated historical crash risk (demo)',
      contribution: 12,
      status: 'present',
      source: 'road_dataset',
    });
  } else if (props.historical_risk_level === 'low') {
    score += 4;
    factors.push({
      code: 'HISTORICAL_CRASH_LOW',
      label: 'Low historical crash risk (demo)',
      contribution: 4,
      status: 'present',
      source: 'road_dataset',
    });
  } else {
    missingCriticalCount += 1;
    factors.push({
      code: 'HISTORICAL_CRASH_UNKNOWN',
      label: 'Crash history unknown',
      contribution: null,
      status: 'unknown',
      source: 'road_dataset',
    });
  }

  // 4. Weather (ONLY when online demo fixture is allowed; NEVER in offline static mode)
  let weatherStatus = 'unavailable';
  const weather: WeatherConditionFixture | undefined =
    !isOffline && includeWeather && useDemoWeatherFixtures
      ? DEMO_WEATHER_SCENARIOS[props.segment_id]
      : undefined;

  if (!includeWeather) {
    weatherStatus = 'excluded';
  } else if (isOffline || !weather) {
    weatherStatus = 'unavailable';
    missingCriticalCount += 1;
    factors.push({
      code: 'WEATHER_UNAVAILABLE',
      label: isOffline
        ? 'Live weather unavailable offline'
        : 'Weather data unavailable',
      contribution: null,
      status: 'unknown',
      source: null,
    });
  } else {
    weatherStatus = 'simulated_available';
    if (weather.rainfall_mm_per_hour >= 10) {
      score += 12;
      factors.push({
        code: 'HEAVY_RAIN',
        label: 'Heavy rain (simulated)',
        contribution: 12,
        status: 'present',
        source: weather.source,
      });
    } else if (weather.rainfall_mm_per_hour >= 2.5) {
      score += 7;
      factors.push({
        code: 'MODERATE_RAIN',
        label: 'Moderate rain (simulated)',
        contribution: 7,
        status: 'present',
        source: weather.source,
      });
    }
    if (weather.fog || weather.visibility_m < 500) {
      score += 15;
      factors.push({
        code: 'FOG_LOW_VISIBILITY',
        label: 'Fog / low visibility (simulated)',
        contribution: 15,
        status: 'present',
        source: weather.source,
      });
    } else if (weather.visibility_m < 1000) {
      score += 8;
      factors.push({
        code: 'REDUCED_VISIBILITY',
        label: 'Reduced atmospheric visibility (simulated)',
        contribution: 8,
        status: 'present',
        source: weather.source,
      });
    }
  }

  // 5. Traffic speed (unavailable in static/demo)
  factors.push({
    code: 'SPEED_UNAVAILABLE',
    label: 'Traffic speed context unavailable',
    contribution: null,
    status: 'unknown',
    source: null,
  });

  const boundedScore = Math.min(100, Math.max(0, score));
  const level = scoreToLevel(boundedScore);

  let confidence: ConfidenceLevel = match.matchConfidence;
  if (isOffline || missingCriticalCount >= 2) {
    confidence = match.matchConfidence === 'high' ? 'medium' : 'low';
  }

  const advisory = buildAdvisory(seg, level, weather);
  const calculationMode: CalculationMode = isOffline
    ? 'offline_static'
    : 'demo';

  return {
    request_id: `local-${props.segment_id}-${Date.now()}`,
    generated_at: new Date().toISOString(),
    calculation_mode: calculationMode,
    risk_model_version: RISK_MODEL_VERSION,
    match: {
      segment_id: match.matchedSegment.properties.segment_id,
      distance_to_segment_m: match.distanceToSegmentM,
      match_confidence: match.matchConfidence,
    },
    upcoming_segment: {
      segment_id: props.segment_id,
      road_name: props.road_name,
      distance_ahead_m: match.distanceAheadM,
      length_m: props.length_m,
    },
    risk: {
      score: boundedScore,
      level,
      confidence,
      factors,
    },
    advisory,
    data_quality: {
      road_data:
        props.data_kind === 'demo' || props.data_kind === 'simulated'
          ? 'current_for_demo'
          : props.data_kind,
      weather: weatherStatus,
      traffic_speed: 'unavailable',
      offline: isOffline,
    },
  };
}

function buildAdvisory(
  segment: RoadSegmentFeature,
  level: RiskLevel,
  weather?: WeatherConditionFixture,
): AdvisoryPayload {
  const props = segment.properties;
  const priority = levelToPriority(level);
  const hasRestrictedVis =
    props.visibility_class === 'blind_curve' ||
    props.visibility_class === 'restricted' ||
    props.overtaking_restricted;

  if (hasRestrictedVis && props.curvature_class === 'sharp') {
    return {
      type: 'NO_OVERTAKING_AND_REDUCE_SPEED',
      message:
        'Sharp blind curve ahead. Do not overtake; reduce speed and proceed cautiously.',
      recommended_speed_kph: null,
      speed_advisory_basis: null,
      valid_for_m: props.length_m,
      priority,
    };
  }

  if (hasRestrictedVis) {
    return {
      type: 'NO_OVERTAKING_RESTRICTED_VISIBILITY',
      message:
        'Restricted visibility ahead. Do not overtake and adjust speed to conditions.',
      recommended_speed_kph: null,
      speed_advisory_basis: null,
      valid_for_m: props.length_m,
      priority,
    };
  }

  if (weather && (weather.fog || weather.visibility_m < 500)) {
    return {
      type: 'LOW_VISIBILITY_CAUTION',
      message:
        'Low visibility reported ahead. Slow down safely and use appropriate vehicle lighting.',
      recommended_speed_kph: null,
      speed_advisory_basis: null,
      valid_for_m: props.length_m,
      priority,
    };
  }

  if (weather && weather.rainfall_mm_per_hour >= 10) {
    return {
      type: 'WET_ROAD_CAUTION',
      message:
        'Wet-road conditions reported. Increase following distance and reduce speed as appropriate.',
      recommended_speed_kph: null,
      speed_advisory_basis: null,
      valid_for_m: props.length_m,
      priority,
    };
  }

  if (props.curvature_class === 'sharp' || props.curvature_class === 'moderate') {
    return {
      type: 'CURVE_CAUTION',
      message: `${
        props.curvature_class === 'sharp' ? 'Sharp' : 'Moderate'
      } curve ahead. Reduce speed and proceed cautiously.`,
      recommended_speed_kph: null,
      speed_advisory_basis: null,
      valid_for_m: props.length_m,
      priority,
    };
  }

  if (props.historical_risk_level === 'high') {
    return {
      type: 'HIGH_RISK_CORRIDOR',
      message:
        'High historical risk corridor ahead. Stay alert and obey posted road signs.',
      recommended_speed_kph: null,
      speed_advisory_basis: null,
      valid_for_m: props.length_m,
      priority,
    };
  }

  return {
    type: 'STANDARD_CAUTION',
    message: 'Proceed normally and obey posted speed limits and road signs.',
    recommended_speed_kph: null,
    speed_advisory_basis: null,
    valid_for_m: props.length_m,
    priority,
  };
}
