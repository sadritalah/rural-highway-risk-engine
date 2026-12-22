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
  const [isOpen, setIsOpen] = useState(false);

  if (!assessment) return null;

  return (
    <section className="detail-panel" data-testid="risk-detail-panel">
      <button
        type="button"
        className="detail-toggle-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <span>
          Risk Details &amp; Data Freshness (Score {assessment.risk.score}/100)
        </span>
        {isOpen ? (
          <ChevronUp size={18} aria-hidden="true" />
        ) : (
          <ChevronDown size={18} aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="detail-panel-body">
          <div className="detail-grid">
            <div>
              <strong>Prototype Index</strong>
              <p>
                {assessment.risk.score} / 100 ({assessment.risk.level}) — rule
                index, not crash probability
              </p>
            </div>
            <div>
              <strong>Model &amp; Mode</strong>
              <p>
                v{assessment.risk_model_version} · {assessment.calculation_mode}
              </p>
            </div>
            <div>
              <strong>Confidence</strong>
              <p>{assessment.risk.confidence}</p>
            </div>
            <div>
              <strong>Generated At</strong>
              <p>{new Date(assessment.generated_at).toLocaleTimeString()}</p>
            </div>
          </div>

          <h4>Data Quality &amp; Provenance</h4>
          <ul className="quality-list">
            <li>Road data: {assessment.data_quality.road_data}</li>
            <li>Weather: {assessment.data_quality.weather}</li>
            <li>Traffic speed: {assessment.data_quality.traffic_speed}</li>
            <li>Offline mode: {assessment.data_quality.offline ? 'Yes' : 'No'}</li>
          </ul>

          <h4>Factor Contributions</h4>
          <ul className="factor-detail-list">
            {assessment.risk.factors.map((f) => (
              <li key={f.code}>
                <span>{f.label}</span>
                <span className="factor-detail-meta">
                  {f.status}
                  {f.contribution !== null ? ` (+${f.contribution})` : ''}
                  {f.source ? ` · ${f.source}` : ''}
                </span>
              </li>
            ))}
          </ul>

          <h4>Speed Advisory Explanation</h4>
          <p className="detail-note">
            {assessment.advisory.recommended_speed_kph === null
              ? 'Numeric recommended_speed_kph is suppressed (null) because validated road geometry, surface friction, and engineering review are not available.'
              : `Basis: ${assessment.advisory.speed_advisory_basis ?? 'documented rule'}`}
          </p>

          {alertHistory.length > 0 && (
            <>
              <h4>Recent Alert Log</h4>
              <ul className="alert-history-list">
                {alertHistory.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <span>
                      [{item.segmentId}] {item.riskLevel.toUpperCase()} —{' '}
                      {item.spoken ? 'Spoken' : 'Visual only'}
                    </span>
                    <small>{new Date(item.timestamp).toLocaleTimeString()}</small>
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
