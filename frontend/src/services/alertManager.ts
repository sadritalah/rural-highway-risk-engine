import type { NearbyRiskResponse, RiskLevel } from '../types/api';

const SEVERITY_RANK: Record<RiskLevel, number> = {
  unknown: 0,
  low: 1,
  moderate: 2,
  high: 3,
  critical: 4,
};

export interface AlertHistoryItem {
  id: string;
  timestamp: string;
  segmentId: string;
  advisoryType: string;
  riskLevel: RiskLevel;
  message: string;
  spoken: boolean;
}

export interface AlertDecision {
  shouldAlert: boolean;
  reason:
    | 'new_segment'
    | 'severity_increased'
    | 'advisory_changed'
    | 'cooldown_elapsed'
    | 'suppressed_duplicate'
    | 'low_risk_no_speech';
  key: string;
}

export class AlertManager {
  private lastAlertByKey = new Map<string, number>();
  private lastSegmentId: string | null = null;
  private lastAdvisoryType: string | null = null;
  private lastSeverity: RiskLevel | null = null;
  private readonly cooldownMs: number;

  constructor(cooldownMs = 20_000) {
    this.cooldownMs = cooldownMs;
  }

  public isSpeechSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    );
  }

  public evaluate(
    response: NearbyRiskResponse,
    nowMs = Date.now(),
  ): AlertDecision {
    const segmentId = response.upcoming_segment.segment_id;
    const advisoryType = response.advisory.type;
    const severity = response.risk.level;
    const key = `${segmentId}:${advisoryType}:${severity}`;

    // Do not speak routine low-risk standard messages unless escalating
    if (severity === 'low' && advisoryType === 'STANDARD_CAUTION') {
      this.lastSegmentId = segmentId;
      this.lastAdvisoryType = advisoryType;
      this.lastSeverity = severity;
      return {
        shouldAlert: false,
        reason: 'low_risk_no_speech',
        key,
      };
    }

    const isNewSegment = this.lastSegmentId !== segmentId;
    const isSeverityIncrease =
      this.lastSeverity !== null &&
      SEVERITY_RANK[severity] > SEVERITY_RANK[this.lastSeverity];
    const isAdvisoryChanged =
      this.lastSegmentId === segmentId &&
      this.lastAdvisoryType !== null &&
      this.lastAdvisoryType !== advisoryType;

    const lastSpokenAt = this.lastAlertByKey.get(key);
    const cooldownElapsed =
      lastSpokenAt === undefined || nowMs - lastSpokenAt >= this.cooldownMs;

    let reason: AlertDecision['reason'] = 'suppressed_duplicate';
    let shouldAlert = false;

    if (isNewSegment && cooldownElapsed) {
      shouldAlert = true;
      reason = 'new_segment';
    } else if (isSeverityIncrease) {
      shouldAlert = true;
      reason = 'severity_increased';
    } else if (isAdvisoryChanged) {
      shouldAlert = true;
      reason = 'advisory_changed';
    } else if (lastSpokenAt !== undefined && cooldownElapsed) {
      shouldAlert = true;
      reason = 'cooldown_elapsed';
    }

    if (shouldAlert) {
      this.lastAlertByKey.set(key, nowMs);
      this.lastSegmentId = segmentId;
      this.lastAdvisoryType = advisoryType;
      this.lastSeverity = severity;
    }

    return { shouldAlert, reason, key };
  }

  public speak(
    message: string,
    muted: boolean,
  ): boolean {
    if (muted || !this.isSpeechSupported()) {
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(message);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  public reset(): void {
    this.lastAlertByKey.clear();
    this.lastSegmentId = null;
    this.lastAdvisoryType = null;
    this.lastSeverity = null;
  }
}
