"""Advisory message builder prioritizing restricted visibility and curve safety."""

from __future__ import annotations

from app.models.advisory import AdvisoryPayload, AdvisoryPriority, RiskAssessment
from app.models.road_segment import RoadSegmentFeature


class AdvisoryBuilder:
    """Generates concise, non-emergency driver-facing advisories."""

    def build(
        self,
        segment: RoadSegmentFeature,
        risk: RiskAssessment,
    ) -> AdvisoryPayload:
        props = segment.properties
        factor_map = {f.code: f for f in risk.factors}

        has_blind_or_no_overtake = (
            props.visibility_class in ("blind_curve", "restricted")
            or props.overtaking_restricted
        )
        is_sharp_curve = props.curvature_class == "sharp"
        is_moderate_curve = props.curvature_class == "moderate"

        fog_factor = factor_map.get("FOG_LOW_VISIBILITY")
        rain_factor = factor_map.get("RAIN_WET_WEATHER")
        crash_factor = factor_map.get("HISTORICAL_CRASH_RISK")
        speed_factor = factor_map.get("SPEED_ANOMALY")

        has_fog = fog_factor is not None and fog_factor.status == "present" and (fog_factor.contribution or 0) > 0
        has_rain = rain_factor is not None and rain_factor.status == "present" and (rain_factor.contribution or 0) >= 7
        has_high_crash = crash_factor is not None and crash_factor.status == "present" and (crash_factor.contribution or 0) >= 20
        has_speed_anomaly = speed_factor is not None and speed_factor.status == "present" and (speed_factor.contribution or 0) > 0

        if has_blind_or_no_overtake and is_sharp_curve:
            adv_type = "NO_OVERTAKING_AND_REDUCE_SPEED"
            message = "Sharp blind curve ahead. Do not overtake; reduce speed and proceed cautiously."
        elif has_blind_or_no_overtake:
            adv_type = "NO_OVERTAKING_RESTRICTED_VISIBILITY"
            message = "Do not overtake. Restricted visibility ahead."
        elif is_sharp_curve:
            adv_type = "SHARP_CURVE_REDUCE_SPEED"
            message = "Sharp curve ahead. Reduce speed and proceed cautiously."
        elif has_fog:
            adv_type = "LOW_VISIBILITY_CAUTION"
            message = "Low visibility reported. Slow down safely and use appropriate vehicle lighting."
        elif has_rain:
            adv_type = "WET_ROAD_CAUTION"
            message = "Wet-road conditions reported. Increase following distance and reduce speed as appropriate."
        elif has_high_crash:
            adv_type = "HIGH_RISK_CORRIDOR_CAUTION"
            message = "Elevated historical risk segment ahead. Stay alert and reduce speed as appropriate."
        elif has_speed_anomaly:
            adv_type = "SPEED_ANOMALY_CAUTION"
            message = "Traffic speeds are elevated for this segment. Stay alert and follow posted limits."
        elif is_moderate_curve:
            adv_type = "CURVE_AHEAD_CAUTION"
            message = "Moderate curve ahead. Adjust speed appropriately and follow road signs."
        else:
            adv_type = "GENERAL_CAUTION"
            message = "No major mapped hazards ahead. Drive attentively and obey posted road signs."

        priority: AdvisoryPriority = (
            risk.level if risk.level in ("low", "moderate", "high", "critical") else "low"
        )
        if has_blind_or_no_overtake and priority in ("low", "moderate"):
            priority = "high"

        # Numeric recommended speed must remain null unless validated inputs & method exist.
        return AdvisoryPayload(
            type=adv_type,
            message=message,
            recommended_speed_kph=None,
            speed_advisory_basis=None,
            valid_for_m=props.length_m,
            priority=priority,
        )
