import type {
  ConfidenceLevel,
  LocationInput,
  RoadSegmentFeature,
} from '../types/api';

const EARTH_RADIUS_M = 6_371_000;
export const MAX_MATCH_DISTANCE_M = 150;
export const POOR_GPS_ACCURACY_M = 35;

export interface ClientMatchResult {
  matchedSegment: RoadSegmentFeature;
  upcomingSegment: RoadSegmentFeature;
  distanceToSegmentM: number;
  distanceAheadM: number;
  matchConfidence: ConfidenceLevel;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceM(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Equirectangular projection around reference latitude for accurate
 * point-to-segment distance in metres over short rural-road spans.
 */
function projectToLocalM(
  lat: number,
  lon: number,
  refLat: number,
  refLon: number,
): [number, number] {
  const x = toRad(lon - refLon) * Math.cos(toRad(refLat)) * EARTH_RADIUS_M;
  const y = toRad(lat - refLat) * EARTH_RADIUS_M;
  return [x, y];
}

function pointToSegmentDistanceM(
  lat: number,
  lon: number,
  aLonLat: [number, number],
  bLonLat: [number, number],
): number {
  const [px, py] = projectToLocalM(lat, lon, lat, lon);
  const [ax, ay] = projectToLocalM(aLonLat[1], aLonLat[0], lat, lon);
  const [bx, by] = projectToLocalM(bLonLat[1], bLonLat[0], lat, lon);

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function distanceToLineStringM(
  lat: number,
  lon: number,
  coordinates: [number, number][],
): number {
  if (coordinates.length === 0) return Infinity;
  if (coordinates.length === 1) {
    return haversineDistanceM(lat, lon, coordinates[0][1], coordinates[0][0]);
  }
  let minDist = Infinity;
  for (let i = 0; i < coordinates.length - 1; i++) {
    const d = pointToSegmentDistanceM(
      lat,
      lon,
      coordinates[i],
      coordinates[i + 1],
    );
    if (d < minDist) minDist = d;
  }
  return minDist;
}

/**
 * Matches a client GPS position to the nearest road segment in a cached
 * FeatureCollection, and selects the upcoming segment within lookahead_m
 * when the driver is approaching the end of the current segment.
 */
export function matchRoadSegment(
  location: LocationInput,
  segments: RoadSegmentFeature[],
  lookaheadM = 800,
): ClientMatchResult | null {
  if (segments.length === 0) return null;

  const ranked = segments
    .map((segment, index) => ({
      segment,
      index,
      distanceM: distanceToLineStringM(
        location.latitude,
        location.longitude,
        segment.geometry.coordinates,
      ),
    }))
    .sort((a, b) => a.distanceM - b.distanceM);

  const best = ranked[0];
  if (!best || best.distanceM > MAX_MATCH_DISTANCE_M) {
    return null;
  }

  let matchConfidence: ConfidenceLevel = 'high';
  const second = ranked[1];
  const isAmbiguous = second && second.distanceM - best.distanceM < 15;
  const isPoorGps =
    location.accuracy_m !== null && location.accuracy_m > POOR_GPS_ACCURACY_M;

  if (isPoorGps || best.distanceM > 75) {
    matchConfidence = 'low';
  } else if (isAmbiguous || best.distanceM > 35) {
    matchConfidence = 'medium';
  }

  // Determine upcoming segment along ordered route if approaching segment end
  let upcomingSegment = best.segment;
  let distanceAheadM = 0;

  const coords = best.segment.geometry.coordinates;
  const endCoord = coords[coords.length - 1];
  if (endCoord && best.index + 1 < segments.length) {
    const distToEndM = haversineDistanceM(
      location.latitude,
      location.longitude,
      endCoord[1],
      endCoord[0],
    );
    if (distToEndM <= Math.min(lookaheadM, 120)) {
      upcomingSegment = segments[best.index + 1];
      distanceAheadM = Math.round(distToEndM);
    }
  }

  return {
    matchedSegment: best.segment,
    upcomingSegment,
    distanceToSegmentM: Math.round(best.distanceM * 10) / 10,
    distanceAheadM,
    matchConfidence,
  };
}
