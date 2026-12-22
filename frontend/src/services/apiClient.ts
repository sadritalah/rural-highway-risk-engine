import type {
  ApiErrorEnvelope,
  DemoRoutePackageResponse,
  HealthResponse,
  NearbyRiskRequest,
  NearbyRiskResponse,
  RoadSegmentFeature,
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string | null;

  constructor(
    message: string,
    status: number,
    code: string,
    requestId?: string | null,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T;
  }

  let code = 'HTTP_ERROR';
  let message = `Request failed with status ${response.status}`;
  let requestId: string | null | undefined;

  try {
    const body = (await response.json()) as Partial<ApiErrorEnvelope>;
    if (body.error) {
      code = body.error.code || code;
      message = body.error.message || message;
      requestId = body.error.request_id;
    }
  } catch {
    // Keep generic message if error body is not JSON
  }

  throw new ApiClientError(message, response.status, code, requestId);
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`, { signal });
  return parseJsonOrThrow<HealthResponse>(res);
}

export async function fetchNearbyRisk(
  payload: NearbyRiskRequest,
  signal?: AbortSignal,
): Promise<NearbyRiskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/risk/nearby`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  return parseJsonOrThrow<NearbyRiskResponse>(res);
}

export async function fetchSegment(
  segmentId: string,
  signal?: AbortSignal,
): Promise<RoadSegmentFeature> {
  const res = await fetch(
    `${API_BASE}/api/v1/segments/${encodeURIComponent(segmentId)}`,
    { signal },
  );
  return parseJsonOrThrow<RoadSegmentFeature>(res);
}

export async function fetchDemoRoutePackage(
  signal?: AbortSignal,
): Promise<DemoRoutePackageResponse> {
  const res = await fetch(`${API_BASE}/api/v1/packages/demo-route`, { signal });
  return parseJsonOrThrow<DemoRoutePackageResponse>(res);
}
