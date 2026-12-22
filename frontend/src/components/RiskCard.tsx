import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Navigation,
} from 'lucide-react';
import type { NearbyRiskResponse, RiskLevel } from '../types/api';

interface RiskCardProps {
  assessment: NearbyRiskResponse | null;
  noMatchReason: string | null;
  isLoading: boolean;
  errorMessage: string | null;
  onSwitchToDemo?: () => void;
}

const LEVEL_LABELS: Record<RiskLevel, string> = {
  low: 'Low risk',
  moderate: 'Moderate risk',
  high: 'High risk',
  critical: 'Critical risk',
  unknown: 'Unknown risk',
};

function RiskIcon({ level }: { level: RiskLevel }) {
  switch (level) {
    case 'critical':
    case 'high':
      return <AlertOctagon size={16} strokeWidth={1.5} aria-hidden="true" />;
    case 'moderate':
      return <AlertTriangle size={16} strokeWidth={1.5} aria-hidden="true" />;
    case 'low':
      return <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />;
    default:
      return <HelpCircle size={16} strokeWidth={1.5} aria-hidden="true" />;
  }
}

export function RiskCard({
  assessment,
  noMatchReason,
  isLoading,
  errorMessage,
  onSwitchToDemo,
}: RiskCardProps) {
  if (noMatchReason) {
    return (
      <section
        className="risk-card risk-level-unknown"
        aria-live="polite"
        data-testid="risk-card"
      >
        <div className="risk-card-top">
          <div className="risk-level-pill">
            <HelpCircle size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Unknown — no road match</span>
          </div>
        </div>
        <p className="risk-action-message">{noMatchReason}</p>
        <div className="speed-advisory-box">
          No advisory available. Obey posted speed limits and road signs.
        </div>
        {onSwitchToDemo && (
          <button
            type="button"
            className="control-btn control-btn-primary"
            onClick={onSwitchToDemo}
          >
            Switch to Demo Route (SEG-A to SEG-F)
          </button>
        )}
      </section>
    );
  }

  if (errorMessage && !assessment) {
    return (
      <section
        className="risk-card risk-level-unknown"
        aria-live="polite"
        data-testid="risk-card"
      >
        <div className="risk-card-top">
          <div className="risk-level-pill">
            <HelpCircle size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Advisory unavailable</span>
          </div>
        </div>
        <p className="risk-action-message">{errorMessage}</p>
      </section>
    );
  }

  if (!assessment) {
    return (
      <section
        className="risk-card risk-level-unknown"
        aria-live="polite"
        data-testid="risk-card"
      >
        <div className="risk-card-top">
          <div className="risk-level-pill">
            <Navigation size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>{isLoading ? 'Evaluating route' : 'Ready to start'}</span>
          </div>
        </div>
        <p className="risk-action-message">
          Start the Demo Route or enable Live GPS to evaluate upcoming corridor
          risk.
        </p>
      </section>
    );
  }

  const { risk, advisory, upcoming_segment, data_quality, calculation_mode } =
    assessment;
  const activeFactors = risk.factors.filter((f) => f.status === 'present');
  const unknownFactors = risk.factors.filter((f) => f.status === 'unknown');
  const isSimulated =
    calculation_mode === 'demo' ||
    data_quality.road_data === 'current_for_demo' ||
    data_quality.weather === 'simulated_available';

  return (
    <section
      className={`risk-card risk-level-${risk.level}`}
      aria-live="polite"
      data-testid="risk-card"
    >
      <div className="risk-card-top">
        <div className="risk-level-pill" data-testid="risk-level-label">
          <RiskIcon level={risk.level} />
          <span>{LEVEL_LABELS[risk.level]}</span>
        </div>
        <div className="risk-meta-pills">
          {isSimulated && (
            <span className="pill-simulated">Simulated demo</span>
          )}
          <span className="meta-mono">Confidence: {risk.confidence}</span>
        </div>
      </div>

      <div className="telemetry-row">
        <div className="score-figure-box">
          <span className="score-figure">{risk.score}</span>
          <span className="score-figure-unit">/ 100 index</span>
        </div>
        <div className="segment-distance-col">
          <span className="segment-id-label" data-testid="upcoming-segment-id">
            {upcoming_segment.segment_id}
            {upcoming_segment.road_name ? ` · ${upcoming_segment.road_name}` : ''}
          </span>
          <span className="distance-ahead-badge" data-testid="distance-ahead">
            {upcoming_segment.distance_ahead_m > 0
              ? `${Math.round(upcoming_segment.distance_ahead_m)} m ahead`
              : 'Current segment'}
          </span>
        </div>
      </div>

      <p className="risk-action-message" data-testid="advisory-message">
        {advisory.message}
      </p>

      <div className="speed-advisory-box" data-testid="speed-advisory-box">
        {advisory.recommended_speed_kph !== null ? (
          <span>
            Prototype advisory speed: {advisory.recommended_speed_kph} km/h
            (not a legal limit)
          </span>
        ) : (
          <span>
            No numeric speed recommendation — obey posted limits and road signs.
          </span>
        )}
      </div>

      {activeFactors.length > 0 && (
        <div className="factor-chips" aria-label="Contributing risk factors">
          {activeFactors.map((factor) => (
            <span key={factor.code} className="factor-chip">
              <span>{factor.label}</span>
              {factor.contribution !== null && (
                <span className="factor-chip-weight">
                  +{factor.contribution}
                </span>
              )}
            </span>
          ))}
        </div>
      )}

      {unknownFactors.length > 0 && (
        <p className="unknown-factors-note">
          Unavailable inputs: {unknownFactors.map((f) => f.label).join(' · ')}
        </p>
      )}
    </section>
  );
}
