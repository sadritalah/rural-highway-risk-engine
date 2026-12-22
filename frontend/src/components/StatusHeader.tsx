import {
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { DriveMode } from '../types/api';
import type { GpsState } from '../hooks/useGpsLocation';

interface StatusHeaderProps {
  driveMode: DriveMode;
  gpsState: GpsState;
  isOnline: boolean;
  isMuted: boolean;
  speechSupported: boolean;
  onToggleMute: () => void;
}

function formatAccuracy(acc: number | null | undefined): string {
  if (!acc) return '';
  if (acc >= 1000) return ` ±${(acc / 1000).toFixed(1)}km`;
  return ` ±${Math.round(acc)}m`;
}

export function StatusHeader({
  driveMode,
  gpsState,
  isOnline,
  isMuted,
  speechSupported,
  onToggleMute,
}: StatusHeaderProps) {
  const renderGpsBadge = () => {
    if (driveMode === 'demo') {
      return (
        <span className="badge badge-demo" data-testid="gps-status">
          <span className="status-dot" aria-hidden="true" />
          Demo GPS (Simulated)
        </span>
      );
    }

    switch (gpsState.status) {
      case 'active': {
        const acc = gpsState.location?.accuracy_m;
        return (
          <span className="badge badge-ok" data-testid="gps-status">
            <span className="status-dot" aria-hidden="true" />
            GPS Active{formatAccuracy(acc)}
          </span>
        );
      }
      case 'low_accuracy': {
        const acc = gpsState.location?.accuracy_m;
        return (
          <span className="badge badge-warn" data-testid="gps-status">
            <span className="status-dot" aria-hidden="true" />
            Low GPS Accuracy{formatAccuracy(acc)}
          </span>
        );
      }
      case 'acquiring':
        return (
          <span className="badge badge-neutral" data-testid="gps-status">
            <span className="status-dot" aria-hidden="true" />
            Acquiring GPS
          </span>
        );
      case 'denied':
        return (
          <span className="badge badge-danger" data-testid="gps-status">
            <span className="status-dot" aria-hidden="true" />
            GPS Permission Denied
          </span>
        );
      case 'unavailable':
      case 'error':
        return (
          <span className="badge badge-danger" data-testid="gps-status">
            <span className="status-dot" aria-hidden="true" />
            GPS Unavailable
          </span>
        );
      default:
        return (
          <span className="badge badge-neutral" data-testid="gps-status">
            <span className="status-dot" aria-hidden="true" />
            GPS Idle
          </span>
        );
    }
  };

  return (
    <header className="status-header">
      <div className="brand-block">
        <div className="brand-mark" aria-hidden="true">
          <ShieldAlert size={16} strokeWidth={1.5} />
        </div>
        <div>
          <h1 className="brand-title">Rural Highway Risk Engine</h1>
          <p className="brand-subtitle">
            Motor-insurance corridor exposure and driver advisory
          </p>
        </div>
      </div>

      <div className="header-right">
        <div className="status-badges">
          {renderGpsBadge()}
          <span
            className={`badge ${isOnline ? 'badge-ok' : 'badge-offline'}`}
            data-testid="connectivity-status"
          >
            <span className="status-dot" aria-hidden="true" />
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className={`voice-toggle-btn ${isMuted ? 'is-muted' : 'is-unmuted'}`}
          aria-pressed={!isMuted}
          aria-label={isMuted ? 'Unmute voice alerts' : 'Mute voice alerts'}
          data-testid="voice-toggle"
        >
          {isMuted || !speechSupported ? (
            <VolumeX size={16} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Volume2 size={16} strokeWidth={1.5} aria-hidden="true" />
          )}
          <span>
            {!speechSupported
              ? 'Voice N/A'
              : isMuted
                ? 'Muted'
                : 'Voice On'}
          </span>
        </button>
      </div>
    </header>
  );
}
