import {
  MapPin,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  AlertTriangle,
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
          <MapPin size={15} aria-hidden="true" />
          Demo GPS (Simulated)
        </span>
      );
    }

    switch (gpsState.status) {
      case 'active': {
        const acc = gpsState.location?.accuracy_m;
        return (
          <span className="badge badge-ok" data-testid="gps-status">
            <MapPin size={15} aria-hidden="true" />
            GPS Active{acc ? ` ±${Math.round(acc)}m` : ''}
          </span>
        );
      }
      case 'low_accuracy': {
        const acc = gpsState.location?.accuracy_m;
        return (
          <span className="badge badge-warn" data-testid="gps-status">
            <AlertTriangle size={15} aria-hidden="true" />
            Low GPS Accuracy{acc ? ` ±${Math.round(acc)}m` : ''}
          </span>
        );
      }
      case 'acquiring':
        return (
          <span className="badge badge-neutral" data-testid="gps-status">
            <MapPin size={15} aria-hidden="true" />
            Acquiring GPS...
          </span>
        );
      case 'denied':
        return (
          <span className="badge badge-danger" data-testid="gps-status">
            <AlertTriangle size={15} aria-hidden="true" />
            GPS Permission Denied
          </span>
        );
      case 'unavailable':
      case 'error':
        return (
          <span className="badge badge-danger" data-testid="gps-status">
            <AlertTriangle size={15} aria-hidden="true" />
            GPS Unavailable
          </span>
        );
      default:
        return (
          <span className="badge badge-neutral" data-testid="gps-status">
            <MapPin size={15} aria-hidden="true" />
            GPS Idle
          </span>
        );
    }
  };

  return (
    <header className="status-header">
      <div className="status-badges">
        {renderGpsBadge()}
        <span
          className={`badge ${isOnline ? 'badge-ok' : 'badge-offline'}`}
          data-testid="connectivity-status"
        >
          {isOnline ? (
            <>
              <Wifi size={15} aria-hidden="true" />
              Online
            </>
          ) : (
            <>
              <WifiOff size={15} aria-hidden="true" />
              Offline
            </>
          )}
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
          <VolumeX size={20} aria-hidden="true" />
        ) : (
          <Volume2 size={20} aria-hidden="true" />
        )}
        <span>
          {!speechSupported
            ? 'Voice N/A'
            : isMuted
              ? 'Muted'
              : 'Voice On'}
        </span>
      </button>
    </header>
  );
}
