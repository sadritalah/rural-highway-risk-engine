import type {
  DemoRoutePackageResponse,
  RoadSegmentFeatureCollection,
  WeatherConditionFixture,
} from '../types/api';

/**
 * Fictional Demo Route — Simulated Data.
 * Mirrors data/sample-road-segments.geojson and data/sample-weather.json
 * with identical segment IDs (SEG-A through SEG-F) for contract parity.
 */
export const DEMO_ROAD_SEGMENTS: RoadSegmentFeatureCollection = {
  type: 'FeatureCollection',
  name: 'Fictional Demo Route — Simulated Data',
  features: [
    {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [88.3, 22.5],
          [88.302, 22.5002],
          [88.304, 22.5004],
        ],
      },
      properties: {
        segment_id: 'SEG-A',
        road_name: 'Fictional Demo Rural Link',
        road_class: 'tertiary',
        length_m: 350,
        curvature_class: 'straight',
        curve_radius_m: null,
        visibility_class: 'normal',
        overtaking_restricted: false,
        historical_risk_level: 'low',
        posted_speed_kph: null,
        data_kind: 'simulated',
        source: 'fictional_hackathon_demo_fixture',
      },
    },
    {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [88.304, 22.5004],
          [88.305, 22.501],
          [88.306, 22.502],
        ],
      },
      properties: {
        segment_id: 'SEG-B',
        road_name: 'Fictional Demo Rural Link',
        road_class: 'tertiary',
        length_m: 280,
        curvature_class: 'moderate',
        curve_radius_m: 180,
        visibility_class: 'normal',
        overtaking_restricted: false,
        historical_risk_level: 'low',
        posted_speed_kph: null,
        data_kind: 'simulated',
        source: 'fictional_hackathon_demo_fixture',
      },
    },
    {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [88.306, 22.502],
          [88.3065, 22.503],
          [88.307, 22.504],
        ],
      },
      properties: {
        segment_id: 'SEG-C',
        road_name: 'Fictional Demo Rural Link',
        road_class: 'tertiary',
        length_m: 420,
        curvature_class: 'sharp',
        curve_radius_m: 65,
        visibility_class: 'blind_curve',
        overtaking_restricted: true,
        historical_risk_level: 'medium',
        posted_speed_kph: null,
        data_kind: 'simulated',
        source: 'fictional_hackathon_demo_fixture',
      },
    },
    {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [88.307, 22.504],
          [88.309, 22.5045],
          [88.311, 22.505],
        ],
      },
      properties: {
        segment_id: 'SEG-D',
        road_name: 'Fictional Demo Rural Link',
        road_class: 'tertiary',
        length_m: 500,
        curvature_class: 'gentle',
        curve_radius_m: 300,
        visibility_class: 'normal',
        overtaking_restricted: false,
        historical_risk_level: 'high',
        posted_speed_kph: null,
        data_kind: 'simulated',
        source: 'fictional_hackathon_demo_fixture',
      },
    },
    {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [88.311, 22.505],
          [88.313, 22.5052],
          [88.315, 22.5054],
        ],
      },
      properties: {
        segment_id: 'SEG-E',
        road_name: 'Fictional Demo Rural Link',
        road_class: 'tertiary',
        length_m: 450,
        curvature_class: 'gentle',
        curve_radius_m: 350,
        visibility_class: 'normal',
        overtaking_restricted: false,
        historical_risk_level: 'low',
        posted_speed_kph: null,
        data_kind: 'simulated',
        source: 'fictional_hackathon_demo_fixture',
      },
    },
    {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [88.315, 22.5054],
          [88.317, 22.506],
          [88.319, 22.507],
        ],
      },
      properties: {
        segment_id: 'SEG-F',
        road_name: 'Fictional Demo Rural Link',
        road_class: 'tertiary',
        length_m: 390,
        curvature_class: 'moderate',
        curve_radius_m: 150,
        visibility_class: 'restricted',
        overtaking_restricted: true,
        historical_risk_level: 'medium',
        posted_speed_kph: null,
        data_kind: 'simulated',
        source: 'fictional_hackathon_demo_fixture',
      },
    },
  ],
};

export const DEMO_WEATHER_SCENARIOS: Record<string, WeatherConditionFixture> = {
  'SEG-A': {
    segment_id: 'SEG-A',
    observed_at: '2026-12-22T12:00:00Z',
    source: 'demo_fixture',
    is_simulated: true,
    rainfall_mm_per_hour: 0.0,
    visibility_m: 5000,
    fog: false,
  },
  'SEG-E': {
    segment_id: 'SEG-E',
    observed_at: '2026-12-22T12:00:00Z',
    source: 'demo_fixture',
    is_simulated: true,
    rainfall_mm_per_hour: 12.0,
    visibility_m: 1800,
    fog: false,
  },
  'SEG-F': {
    segment_id: 'SEG-F',
    observed_at: '2026-12-22T12:00:00Z',
    source: 'demo_fixture',
    is_simulated: true,
    rainfall_mm_per_hour: 1.0,
    visibility_m: 350,
    fog: true,
  },
};

export interface DemoWaypoint {
  index: number;
  label: string;
  targetSegmentId: string;
  latitude: number;
  longitude: number;
  headingDeg: number;
  speedKph: number;
}

/**
 * Deterministic waypoints along SEG-A -> SEG-F so the hackathon demo
 * progresses through every scenario without requiring physical GPS.
 */
export const DEMO_WAYPOINTS: DemoWaypoint[] = [
  {
    index: 0,
    label: 'SEG-A (Straight, Dry)',
    targetSegmentId: 'SEG-A',
    latitude: 22.5001,
    longitude: 88.301,
    headingDeg: 84,
    speedKph: 52,
  },
  {
    index: 1,
    label: 'Approaching SEG-B (Moderate Curve)',
    targetSegmentId: 'SEG-B',
    latitude: 22.5004,
    longitude: 88.304,
    headingDeg: 58,
    speedKph: 50,
  },
  {
    index: 2,
    label: 'SEG-B (Moderate Curve)',
    targetSegmentId: 'SEG-B',
    latitude: 22.5012,
    longitude: 88.3052,
    headingDeg: 45,
    speedKph: 46,
  },
  {
    index: 3,
    label: 'SEG-C (Sharp Blind Curve)',
    targetSegmentId: 'SEG-C',
    latitude: 22.5028,
    longitude: 88.3064,
    headingDeg: 25,
    speedKph: 38,
  },
  {
    index: 4,
    label: 'SEG-D (Crash Hotspot)',
    targetSegmentId: 'SEG-D',
    latitude: 22.5044,
    longitude: 88.3086,
    headingDeg: 75,
    speedKph: 44,
  },
  {
    index: 5,
    label: 'SEG-E (Heavy Rain)',
    targetSegmentId: 'SEG-E',
    latitude: 22.5052,
    longitude: 88.313,
    headingDeg: 84,
    speedKph: 42,
  },
  {
    index: 6,
    label: 'SEG-F (Fog / Restricted Visibility)',
    targetSegmentId: 'SEG-F',
    latitude: 22.5061,
    longitude: 88.3172,
    headingDeg: 62,
    speedKph: 34,
  },
];

export const FALLBACK_DEMO_PACKAGE: DemoRoutePackageResponse = {
  package_id: 'demo-route-v1',
  created_at: '2026-12-22T12:00:00Z',
  expires_at: null,
  data_kind: 'demo_static',
  risk_model_version: '0.1.0',
  features: DEMO_ROAD_SEGMENTS,
};
