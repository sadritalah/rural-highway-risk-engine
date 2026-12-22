import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DriveControls } from './components/DriveControls';
import { OfflineBanner } from './components/OfflineBanner';
import { RiskCard } from './components/RiskCard';
import { RiskDetailPanel } from './components/RiskDetailPanel';
import { RouteMap } from './components/RouteMap';
import { SafetyDisclaimer } from './components/SafetyDisclaimer';
import { StatusHeader } from './components/StatusHeader';
import { useGpsLocation } from './hooks/useGpsLocation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  DEMO_ROAD_SEGMENTS,
  DEMO_WAYPOINTS,
  FALLBACK_DEMO_PACKAGE,
} from './mocks/demoFixtures';
import { AlertManager, type AlertHistoryItem } from './services/alertManager';
import {
  ApiClientError,
  fetchDemoRoutePackage,
  fetchNearbyRisk,
} from './services/apiClient';
import {
  loadDemoRoutePackage,
  saveDemoRoutePackage,
  type CachedPackageRecord,
} from './services/offlineCache';
import { evaluateOfflineOrDemoRisk } from './services/offlineRiskEngine';
import { matchRoadSegment } from './services/segmentMatcher';
import type {
  DriveMode,
  LocationInput,
  NearbyRiskResponse,
  RoadSegmentFeature,
} from './types/api';

export function App() {
  const isOnline = useOnlineStatus();
  const { gpsState, startTracking, stopTracking } = useGpsLocation();
  const alertManagerRef = useRef<AlertManager>(new AlertManager(20_000));

  const [driveMode, setDriveMode] = useState<DriveMode>('demo');
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  const [demoStepIndex, setDemoStepIndex] = useState(0);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const [cachedPackage, setCachedPackage] =
    useState<CachedPackageRecord | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const [assessment, setAssessment] = useState<NearbyRiskResponse | null>(null);
  const [noMatchReason, setNoMatchReason] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [alertHistory, setAlertHistory] = useState<AlertHistoryItem[]>([]);

  const speechSupported = alertManagerRef.current.isSpeechSupported();

  // Load any cached offline package from IndexedDB on startup
  useEffect(() => {
    let active = true;
    loadDemoRoutePackage().then((record) => {
      if (active && record) {
        setCachedPackage(record);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Demo auto-progression timer
  useEffect(() => {
    if (driveMode !== 'demo' || !isDemoPlaying) return;
    const timer = window.setInterval(() => {
      setDemoStepIndex((prev) => {
        if (prev + 1 >= DEMO_WAYPOINTS.length) {
          setIsDemoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [driveMode, isDemoPlaying]);

  const currentWaypoint = DEMO_WAYPOINTS[demoStepIndex];

  const activeLocation: LocationInput | null = useMemo(() => {
    if (driveMode === 'demo') {
      return {
        latitude: currentWaypoint.latitude,
        longitude: currentWaypoint.longitude,
        accuracy_m: 8,
        heading_deg: currentWaypoint.headingDeg,
        speed_kph: currentWaypoint.speedKph,
      };
    }
    return gpsState.location;
  }, [driveMode, currentWaypoint, gpsState.location]);

  const routeSegments: RoadSegmentFeature[] = useMemo(() => {
    if (cachedPackage?.packageData.features.features.length) {
      return cachedPackage.packageData.features.features;
    }
    return DEMO_ROAD_SEGMENTS.features;
  }, [cachedPackage]);

  const recordAndMaybeSpeak = useCallback(
    (response: NearbyRiskResponse) => {
      const decision = alertManagerRef.current.evaluate(response);
      if (!decision.shouldAlert) return;

      const spoken = alertManagerRef.current.speak(
        response.advisory.message,
        isMuted,
      );
      setAlertHistory((prev) => [
        {
          id: `${response.request_id}-${Date.now()}`,
          timestamp: new Date().toISOString(),
          segmentId: response.upcoming_segment.segment_id,
          advisoryType: response.advisory.type,
          riskLevel: response.risk.level,
          message: response.advisory.message,
          spoken,
        },
        ...prev.slice(0, 19),
      ]);
    },
    [isMuted],
  );

  // Evaluate risk whenever active location, connectivity, or mode changes
  useEffect(() => {
    if (!activeLocation) {
      setAssessment(null);
      setNoMatchReason(null);
      if (driveMode === 'live' && gpsState.errorMessage) {
        setErrorMessage(gpsState.errorMessage);
      } else {
        setErrorMessage(null);
      }
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const evaluateLocal = (offline: boolean) => {
      if (offline && !cachedPackage) {
        setAssessment(null);
        setNoMatchReason(null);
        setErrorMessage(
          'Offline with no cached route package. Connect to the network and download the route package first.',
        );
        return;
      }

      const segments =
        offline && cachedPackage
          ? cachedPackage.packageData.features.features
          : routeSegments;

      const match = matchRoadSegment(activeLocation, segments, 800);
      if (!match) {
        setAssessment(null);
        setNoMatchReason(
          'Current position is outside the mapped road dataset. Risk is unknown.',
        );
        return;
      }

      const localResult = evaluateOfflineOrDemoRisk({
        match,
        isOffline: offline,
        includeWeather: true,
        useDemoWeatherFixtures: !offline && driveMode === 'demo',
      });
      setNoMatchReason(null);
      setErrorMessage(null);
      setAssessment(localResult);
      recordAndMaybeSpeak(localResult);
    };

    const run = async () => {
      setIsLoading(true);
      if (!isOnline) {
        evaluateLocal(true);
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetchNearbyRisk(
          {
            location: activeLocation,
            lookahead_m: 800,
            include_weather: true,
            mode: driveMode,
          },
          controller.signal,
        );
        if (cancelled) return;
        setNoMatchReason(null);
        setErrorMessage(null);
        setAssessment(res);
        recordAndMaybeSpeak(res);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.code === 'NO_ROAD_MATCH') {
          setAssessment(null);
          setNoMatchReason(
            'Your current GPS position is outside the mapped demo corridor (22.500°N, 88.300°E). Risk is unknown.',
          );
          setErrorMessage(null);
        } else if (driveMode === 'demo' || cachedPackage) {
          // Graceful fallback to local deterministic evaluator when API server is not running
          evaluateLocal(!isOnline);
        } else {
          setAssessment(null);
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to evaluate road risk.',
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    activeLocation,
    isOnline,
    driveMode,
    cachedPackage,
    routeSegments,
    gpsState.errorMessage,
    recordAndMaybeSpeak,
  ]);

  const handleSelectMode = (mode: DriveMode) => {
    if (mode === driveMode) return;
    alertManagerRef.current.reset();
    if (mode === 'live') {
      setIsDemoPlaying(false);
      setDriveMode('live');
      setShowPermissionPrompt(true);
    } else {
      stopTracking();
      setShowPermissionPrompt(false);
      setDriveMode('demo');
    }
  };

  const handleConfirmLiveGps = () => {
    setShowPermissionPrompt(false);
    startTracking();
  };

  const handleDownloadPackage = async () => {
    setIsDownloading(true);
    try {
      const pkg = isOnline
        ? await fetchDemoRoutePackage().catch(() => FALLBACK_DEMO_PACKAGE)
        : FALLBACK_DEMO_PACKAGE;
      const saved = await saveDemoRoutePackage(pkg);
      setCachedPackage(saved);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="app-shell">
      <StatusHeader
        driveMode={driveMode}
        gpsState={gpsState}
        isOnline={isOnline}
        isMuted={isMuted}
        speechSupported={speechSupported}
        onToggleMute={() => setIsMuted((prev) => !prev)}
      />

      <OfflineBanner isOnline={isOnline} cachedPackage={cachedPackage} />

      {showPermissionPrompt && driveMode === 'live' && (
        <div
          className="permission-card"
          role="dialog"
          aria-label="Location permission explanation"
          data-testid="gps-permission-prompt"
        >
          <h2>Enable Live GPS?</h2>
          <p>
            Your location is used in memory only to match nearby road segments
            and warn about upcoming hazards. No trip history is stored.
          </p>
          <div className="demo-btn-row">
            <button
              type="button"
              className="control-btn control-btn-primary"
              onClick={handleConfirmLiveGps}
              data-testid="confirm-gps-btn"
            >
              Allow &amp; Start GPS
            </button>
            <button
              type="button"
              className="control-btn"
              onClick={() => handleSelectMode('demo')}
            >
              Use Demo Route
            </button>
          </div>
        </div>
      )}

      <main className="main-content">
        <div className="primary-column">
          <RiskCard
            assessment={assessment}
            noMatchReason={noMatchReason}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onSwitchToDemo={
              driveMode === 'live' ? () => handleSelectMode('demo') : undefined
            }
          />

          <RiskDetailPanel assessment={assessment} alertHistory={alertHistory} />
        </div>

        <div className="secondary-column">
          <RouteMap
            segments={routeSegments}
            currentLocation={activeLocation}
            matchedSegmentId={assessment?.match.segment_id ?? null}
            upcomingSegmentId={assessment?.upcoming_segment.segment_id ?? null}
            isOnline={isOnline}
          />

          <DriveControls
            driveMode={driveMode}
            isDemoPlaying={isDemoPlaying}
            demoStepIndex={demoStepIndex}
            demoTotalSteps={DEMO_WAYPOINTS.length}
            demoLabel={currentWaypoint.label}
            cachedPackage={cachedPackage}
            isDownloading={isDownloading}
            onSelectMode={handleSelectMode}
            onToggleDemoPlay={() => setIsDemoPlaying((prev) => !prev)}
            onNextDemoStep={() =>
              setDemoStepIndex((prev) => (prev + 1) % DEMO_WAYPOINTS.length)
            }
            onResetDemo={() => {
              setIsDemoPlaying(false);
              setDemoStepIndex(0);
              alertManagerRef.current.reset();
            }}
            onDownloadPackage={handleDownloadPackage}
          />
        </div>
      </main>

      <SafetyDisclaimer />
    </div>
  );
}

export default App;
