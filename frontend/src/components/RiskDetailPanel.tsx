import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { NearbyRiskResponse } from '../types/api';
import type { AlertHistoryItem } from '../services/alertManager';

interface RiskDetailPanelProps {
  assessment: NearbyRiskResponse | null;
  alertHistory: AlertHistoryItem[];
}

export function RiskDetailPanel({
  assessment,
  alertHistory,
}: RiskDetailPanelProps) {
  const [isOpen, setIsOpen] = useState(true);

  if (!assessment) return null;

  return (
    <section className="detail-panel" data-testid="risk-detail-panel">
      <button
        type="button"
        className="detail-toggle-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <span>Factor contribution ledger and data provenance</span>
        {isOpen ? (
          <ChevronUp size={16} strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="detail-panel-body">
          <div className="detail-grid">
            <div>
              <strong>Prototype risk index</strong>
              <p>
                {assessment.risk.score} / 100 ({assessment.risk.level})
              </p>
            </div>
            <div>
              <strong>Model and mode</strong>
              <p>
                v{assessment.risk_model_version} · {assessment.calculation_mode}
              </p>
            </div>
            <div>
              <strong>Assessment confidence</strong>
              <p>{assessment.risk.confidence}</p>
            </div>
            <div>
              <strong>Generated at</strong>
              <p>{new Date(assessment.generated_at).toLocaleTimeString()}</p>
            </div>
          </div>

          <h4>Factor contributions</h4>
          <ul className="factor-ledger">
            {assessment.risk.factors.map((f) => {
              const pct =
                f.contribution !== null
                  ? Math.min(100, Math.round((f.contribution / 20) * 100))
                  : 0;
              return (
                <li key={f.code} className="factor-ledger-row">
                  <div className="factor-ledger-top">
                    <span>{f.label}</span>
                    <span className="factor-detail-meta">
                      {f.contribution !== null
                        ? `+${f.contribution} pts`
                        : f.status}
                    </span>
                  </div>
                  <div className="factor-ledger-bar-track">
                    <div
                      className="factor-ledger-bar-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <h4>Data quality and provenance</h4>
          <ul className="quality-list">
            <li>
              <span>Road data</span>
              <span className="factor-detail-meta">
                {assessment.data_quality.road_data}
              </span>
            </li>
            <li>
              <span>Weather</span>
              <span className="factor-detail-meta">
                {assessment.data_quality.weather}
              </span>
            </li>
            <li>
              <span>Traffic speed</span>
              <span className="factor-detail-meta">
                {assessment.data_quality.traffic_speed}
              </span>
            </li>
            <li>
              <span>Offline mode</span>
              <span className="factor-detail-meta">
                {assessment.data_quality.offline ? 'Yes' : 'No'}
              </span>
            </li>
          </ul>

          <h4>Speed advisory basis</h4>
          <p className="detail-note">
            {assessment.advisory.recommended_speed_kph === null
              ? 'Numeric recommended_speed_kph is suppressed (null) because validated road geometry, surface friction, and engineering review are not available.'
              : `Basis: ${assessment.advisory.speed_advisory_basis ?? 'documented rule'}`}
          </p>

          {alertHistory.length > 0 && (
            <>
              <h4>Recent alert log</h4>
              <ul className="alert-history-list">
                {alertHistory.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.segmentId} · {item.riskLevel} ·{' '}
                      {item.spoken ? 'Spoken' : 'Visual only'}
                    </span>
                    <span className="factor-detail-meta">
                      {new Date(item.timestamp).toLocaleTimeString()}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}
