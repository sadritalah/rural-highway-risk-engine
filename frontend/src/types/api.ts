/**
 * Typed interfaces matching API_CONTRACT.md, advisory.schema.json,
 * and road-segment.schema.json (v1).
 */

export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical' | 'unknown';
export type ConfidenceLevel = 'low' | 'medium' | 'high';
export type FactorStatus = 'present' | 'absent' | 'unknown' | 'stale';
export type AdvisoryPriority = 'low' | 'moderate' | 'high' | 'critical';
export type CalculationMode = 'server' | 'offline_static' | 'demo';
export type DriveMode = 'demo' | 'live';

export type CurvatureClass =
  | 'straight'
  | 'gentle'
  | 'moderate'
  | 'sharp'
  | 'unknown';

export type VisibilityClass =
  | 'normal'
  | 'restricted'
  | 'blind_curve'
  | 'unknown';

export type HistoricalRiskLevel = 'low' | 'medium' | 'high' | 'unknown';
export type SegmentDataKind = 'verified' | 'derived' | 'demo' | 'simulated';

export interface RoadSegmentProperties {
  segment_id: string;
  road_name: string | null;
  road_class: string;
  length_m: number | null;
  curvature_class?: CurvatureClass;
  curve_radius_m?: number | null;
  visibility_class?: VisibilityClass;
  overtaking_restricted?: boolean;
  historical_risk_level?: HistoricalRiskLevel;
  posted_speed_kph?: number | null;
  data_kind: SegmentDataKind;
  source?: string | null;
}

export interface LineStringGeometry {
  type: 'LineString';
  coordinates: [number, number][]; // [longitude, latitude] in WGS84
}

export interface RoadSegmentFeature {
  type: 'Feature';
  geometry: LineStringGeometry;
  properties: RoadSegmentProperties;
}

export interface RoadSegmentFeatureCollection {
  type: 'FeatureCollection';
  name?: string;
  features: RoadSegmentFeature[];
}

export interface LocationInput {
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  heading_deg: number | null;
  speed_kph: number | null;
}

export interface NearbyRiskRequest {
  location: LocationInput;
  lookahead_m: number;
  include_weather: boolean;
  mode: DriveMode;
}

export interface MatchInfo {
  segment_id: string;
  distance_to_segment_m: number;
  match_confidence: ConfidenceLevel;
}

export interface UpcomingSegmentInfo {
  segment_id: string;
  road_name: string | null;
  distance_ahead_m: number;
  length_m: number | null;
}

export interface RiskFactor {
  code: string;
  label: string;
  contribution: number | null;
  status: FactorStatus;
  source: string | null;
}

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  confidence: ConfidenceLevel;
  factors: RiskFactor[];
}

export interface AdvisoryPayload {
  type: string;
  message: string;
  recommended_speed_kph: number | null;
  speed_advisory_basis: string | null;
  valid_for_m: number | null;
  priority: AdvisoryPriority;
}

export interface DataQualityInfo {
  road_data: string;
  weather: string;
  traffic_speed: string;
  offline: boolean;
}

export interface NearbyRiskResponse {
  request_id: string;
  generated_at: string;
  calculation_mode: CalculationMode;
  risk_model_version: string;
  match: MatchInfo;
  upcoming_segment: UpcomingSegmentInfo;
  risk: RiskAssessment;
  advisory: AdvisoryPayload;
  data_quality: DataQualityInfo;
}

export interface DemoRoutePackageResponse {
  package_id: string;
  created_at: string;
  expires_at: string | null;
  data_kind: string;
  risk_model_version: string;
  features: RoadSegmentFeatureCollection;
}

export interface HealthResponse {
  status: string;
  service: string;
  api_version: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    request_id?: string | null;
  };
}

export interface WeatherConditionFixture {
  segment_id: string;
  observed_at: string;
  source: string;
  is_simulated: boolean;
  rainfall_mm_per_hour: number;
  visibility_m: number;
  fog: boolean;
}
