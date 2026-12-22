import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LocationInput, RoadSegmentFeature } from '../types/api';

interface RouteMapProps {
  segments: RoadSegmentFeature[];
  currentLocation: LocationInput | null;
  matchedSegmentId: string | null;
  upcomingSegmentId: string | null;
  isOnline: boolean;
}

function getSegmentColor(
  segment: RoadSegmentFeature,
  isUpcoming: boolean,
  isMatched: boolean,
): string {
  if (isUpcoming) return '#e5a93c';
  if (isMatched) return '#ededed';
  const props = segment.properties;
  if (
    props.visibility_class === 'blind_curve' ||
    props.curvature_class === 'sharp'
  ) {
    return '#e5484d';
  }
  if (props.historical_risk_level === 'high') {
    return '#d97706';
  }
  return '#52525b';
}

export function RouteMap({
  segments,
  currentLocation,
  matchedSegmentId,
  upcomingSegmentId,
  isOnline,
}: RouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    try {
      const map = L.map(container, {
        center: [22.503, 88.308],
        zoom: 15,
        zoomControl: false,
        attributionControl: true,
      });

      if (isOnline) {
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 18,
        }).addTo(map);
      }

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    } catch {
      // Headless/jsdom environments may lack canvas/layout metrics
    }

    return () => {
      try {
        if (mapRef.current) {
          mapRef.current.remove();
        }
      } catch {
        // Ignore cleanup errors in headless/jsdom environments
      } finally {
        mapRef.current = null;
        layerGroupRef.current = null;
        markerRef.current = null;
      }
    };
  }, [isOnline]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    try {
      group.clearLayers();

      for (const segment of segments) {
        const latLngs: [number, number][] = segment.geometry.coordinates.map(
          ([lon, lat]) => [lat, lon],
        );
        const isUpcoming = segment.properties.segment_id === upcomingSegmentId;
        const isMatched = segment.properties.segment_id === matchedSegmentId;
        const color = getSegmentColor(segment, isUpcoming, isMatched);

        L.polyline(latLngs, {
          color,
          weight: isUpcoming ? 6 : 4,
          opacity: isUpcoming ? 0.95 : 0.75,
        })
          .bindTooltip(segment.properties.segment_id, { sticky: true })
          .addTo(group);
      }

      if (currentLocation) {
        const pos: [number, number] = [
          currentLocation.latitude,
          currentLocation.longitude,
        ];
        if (!markerRef.current) {
          markerRef.current = L.circleMarker(pos, {
            radius: 7,
            color: '#141415',
            weight: 2,
            fillColor: '#e5a93c',
            fillOpacity: 1,
          }).addTo(map);
        } else {
          markerRef.current.setLatLng(pos);
        }
        map.panTo(pos, { animate: true, duration: 0.4 });
      }
    } catch {
      // Ignore rendering errors in headless/jsdom environments
    }
  }, [segments, currentLocation, matchedSegmentId, upcomingSegmentId]);

  return (
    <div className="route-map-wrapper">
      <div className="route-map-header">
        <span className="route-map-title">Corridor telemetry map</span>
        <span className="meta-mono">
          {upcomingSegmentId ?? matchedSegmentId ?? 'No active segment'}
        </span>
      </div>
      <div
        ref={mapContainerRef}
        className="route-map-canvas"
        aria-label="Route risk map"
      />
      <div className="route-strip" aria-label="Route segment progress">
        {segments.map((seg) => {
          const id = seg.properties.segment_id;
          const isUpcoming = id === upcomingSegmentId;
          const isMatched = id === matchedSegmentId;
          return (
            <span
              key={id}
              className={`route-strip-node ${isUpcoming ? 'is-upcoming' : ''} ${
                isMatched ? 'is-matched' : ''
              }`}
            >
              {id}
            </span>
          );
        })}
      </div>
    </div>
  );
}
