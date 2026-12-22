# Safety, Privacy, and Responsible Use

## 1. Safety positioning

This project is an experimental road-risk advisory prototype. It is not a certified vehicle safety system and must not be marketed as one.

The app:
- does not control the vehicle;
- does not replace road signs or legal speed limits;
- does not guarantee detection of every hazard;
- does not physically detect vehicles in a driver's blind spot;
- may be wrong because of map, GPS, weather, or data-quality errors.

Use “blind-curve” or “restricted-visibility” warning rather than physical “blind-spot detection”.

## 2. Driver distraction

- Keep messages short.
- Prefer voice alerts for critical information.
- Avoid requiring taps while the vehicle is moving.
- Do not show long explanations on the active driving screen.
- Make the app usable with large controls before the journey.
- Provide mute and quiet modes.
- Avoid frequent repeated alerts.
- Encourage mounting the phone safely and obeying local laws.

## 3. Advisory speed versus legal speed

Always distinguish:
- **Posted/legal speed limit:** sourced and verified legal value.
- **Advisory speed:** non-binding prototype suggestion based on specified inputs.
- **No numeric recommendation:** use when evidence is insufficient.

Never invent a speed limit or show a numeric recommendation from incomplete geometry. Always instruct users to follow posted signs and official directions.

## 4. GPS and location privacy

- Ask for location permission only when the user starts live mode.
- Explain the purpose.
- Process location in memory where possible.
- Do not store raw location history by default.
- Do not log precise coordinates in production logs.
- If diagnostic logging is necessary, use coarse or redacted coordinates.
- Provide a clear stop-sharing/stop-drive control.
- Do not transmit location to third parties without explicit disclosure and a legitimate need.

## 5. Speed data privacy

- Use aggregate segment-level statistics.
- Do not retain device identifiers or individual traces.
- Enforce minimum aggregation sample sizes.
- Document retention and deletion policy.
- Do not expose individual vehicle speed, route, or identity.

## 6. Weather and data quality

- Include observation timestamps.
- Distinguish observed conditions from forecasts.
- Distinguish live, cached, stale, simulated, and unavailable data.
- Missing information is unknown, not safe.
- Show low confidence when GPS or source quality is poor.

## 7. Security

- Keep API keys server-side.
- Use HTTPS for deployed services.
- Validate all input.
- Apply rate limiting for public endpoints.
- Avoid collecting user accounts for the MVP.
- Do not include secrets in Git or AI prompts.
- Review dependency vulnerabilities before public deployment.

## 8. Required UI disclaimer

Suggested text:

“Road-risk advisories are experimental and may be incomplete or inaccurate. They are not legal speed limits or a substitute for road signs, official instructions, or careful driving. Always drive according to conditions and applicable law.”

## 9. Real-world deployment gate

Before any real-world pilot:
- Transportation/road-safety expert review.
- Validate road geometry and posted limits.
- Validate risk thresholds against representative data.
- Conduct controlled usability testing.
- Conduct privacy and security review.
- Evaluate false positives and false negatives.
- Obtain required permissions and approvals.
- Define incident reporting and system shutdown procedures.
