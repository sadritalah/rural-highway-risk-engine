import { useCallback, useEffect, useRef, useState } from 'react';
import { POOR_GPS_ACCURACY_M } from '../services/segmentMatcher';
import type { LocationInput } from '../types/api';

export type GpsStatus =
  | 'idle'
  | 'acquiring'
  | 'active'
  | 'low_accuracy'
  | 'denied'
  | 'unavailable'
  | 'error';

export interface GpsState {
  status: GpsStatus;
  location: LocationInput | null;
  errorMessage: string | null;
  lastUpdatedAt: string | null;
}

export function useGpsLocation() {
  const [gpsState, setGpsState] = useState<GpsState>({
    status: 'idle',
    location: null,
    errorMessage: null,
    lastUpdatedAt: null,
  });
  const watchIdRef = useRef<number | null>(null);

  const stopTracking = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      'geolocation' in navigator
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsState({
      status: 'idle',
      location: null,
      errorMessage: null,
      lastUpdatedAt: null,
    });
  }, []);

  const startTracking = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsState({
        status: 'unavailable',
        location: null,
        errorMessage: 'Geolocation is not supported by this browser.',
        lastUpdatedAt: null,
      });
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setGpsState((prev) => ({
      ...prev,
      status: 'acquiring',
      errorMessage: null,
    }));

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, heading, speed } =
          position.coords;
        const accuracyM =
          typeof accuracy === 'number' && accuracy > 0 ? accuracy : null;
        const headingDeg =
          typeof heading === 'number' &&
          !Number.isNaN(heading) &&
          heading >= 0 &&
          heading < 360
            ? heading
            : null;
        const speedKph =
          typeof speed === 'number' && !Number.isNaN(speed) && speed >= 0
            ? Math.round(speed * 3.6 * 10) / 10
            : null;

        const isPoor =
          accuracyM !== null && accuracyM > POOR_GPS_ACCURACY_M;

        setGpsState({
          status: isPoor ? 'low_accuracy' : 'active',
          location: {
            latitude,
            longitude,
            accuracy_m: accuracyM,
            heading_deg: headingDeg,
            speed_kph: speedKph,
          },
          errorMessage: isPoor
            ? `GPS accuracy is poor (±${Math.round(accuracyM)} m).`
            : null,
          lastUpdatedAt: new Date().toISOString(),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsState({
            status: 'denied',
            location: null,
            errorMessage:
              'Location permission denied. Enable location access or use Demo Route.',
            lastUpdatedAt: null,
          });
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsState({
            status: 'unavailable',
            location: null,
            errorMessage: 'GPS position is currently unavailable.',
            lastUpdatedAt: null,
          });
        } else {
          setGpsState({
            status: 'error',
            location: null,
            errorMessage: err.message || 'Unable to acquire GPS signal.',
            lastUpdatedAt: null,
          });
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 10000,
      },
    );
  }, []);

  useEffect(() => {
    return () => {
      if (
        watchIdRef.current !== null &&
        typeof navigator !== 'undefined' &&
        'geolocation' in navigator
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return { gpsState, startTracking, stopTracking };
}
