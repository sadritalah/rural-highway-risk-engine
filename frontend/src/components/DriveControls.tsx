import {
  Download,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import type { DriveMode } from '../types/api';
import type { CachedPackageRecord } from '../services/offlineCache';

interface DriveControlsProps {
  driveMode: DriveMode;
  isDemoPlaying: boolean;
  demoStepIndex: number;
  demoTotalSteps: number;
  demoLabel: string;
  cachedPackage: CachedPackageRecord | null;
  isDownloading: boolean;
  onSelectMode: (mode: DriveMode) => void;
  onToggleDemoPlay: () => void;
  onNextDemoStep: () => void;
  onResetDemo: () => void;
  onDownloadPackage: () => void;
}

export function DriveControls({
  driveMode,
  isDemoPlaying,
  demoStepIndex,
  demoTotalSteps,
  demoLabel,
  cachedPackage,
  isDownloading,
  onSelectMode,
  onToggleDemoPlay,
  onNextDemoStep,
  onResetDemo,
  onDownloadPackage,
}: DriveControlsProps) {
  return (
    <section className="controls-panel" aria-label="Drive and offline controls">
      <div className="mode-switcher" role="group" aria-label="Drive mode">
        <button
          type="button"
          className={`mode-btn ${driveMode === 'demo' ? 'is-active' : ''}`}
          onClick={() => onSelectMode('demo')}
          data-testid="mode-demo-btn"
        >
          Demo Route
        </button>
        <button
          type="button"
          className={`mode-btn ${driveMode === 'live' ? 'is-active' : ''}`}
          onClick={() => onSelectMode('live')}
          data-testid="mode-live-btn"
        >
          <Navigation size={16} strokeWidth={1.5} aria-hidden="true" />
          Live GPS
        </button>
      </div>

      {driveMode === 'demo' && (
        <div className="demo-playback-box">
          <div className="demo-step-info">
            <span className="meta-mono">
              Waypoint {demoStepIndex + 1} / {demoTotalSteps}
            </span>
            <strong>{demoLabel}</strong>
          </div>
          <div className="demo-btn-row">
            <button
              type="button"
              className="control-btn control-btn-primary"
              onClick={onToggleDemoPlay}
              data-testid="demo-play-btn"
            >
              {isDemoPlaying ? (
                <>
                  <Pause size={16} strokeWidth={1.5} aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play size={16} strokeWidth={1.5} aria-hidden="true" />
                  Play Demo
                </>
              )}
            </button>
            <button
              type="button"
              className="control-btn"
              onClick={onNextDemoStep}
              data-testid="demo-next-btn"
            >
              <SkipForward size={16} strokeWidth={1.5} aria-hidden="true" />
              Next
            </button>
            <button
              type="button"
              className="control-btn"
              onClick={onResetDemo}
              aria-label="Reset demo route"
            >
              <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="offline-download-row">
        <button
          type="button"
          className="control-btn control-btn-secondary"
          onClick={onDownloadPackage}
          disabled={isDownloading}
          data-testid="download-package-btn"
        >
          <Download size={16} strokeWidth={1.5} aria-hidden="true" />
          {isDownloading
            ? 'Caching route package'
            : cachedPackage
              ? 'Update Offline Package'
              : 'Download Offline Package'}
        </button>
        {cachedPackage && (
          <span className="cached-meta" data-testid="cached-timestamp">
            Cached: {new Date(cachedPackage.downloadedAt).toLocaleTimeString()}
          </span>
        )}
      </div>
    </section>
  );
}
