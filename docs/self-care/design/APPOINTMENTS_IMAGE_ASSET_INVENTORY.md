# Appointments image asset inventory

Verification: 22 October 2026. Local synthetic @example.test account only. No production writes, deployment, commit, push or persistent migration performed. Existing uncommitted implementation preserved.

- Primary reference: user attachment /tmp/codex-clipboard-ffa9183b-d076-4b36-b3fa-01e27e61e38e.png. Design reference only; no screenshot crops used as artwork.
- Web hero: apps/web/src/assets/illustrations/care/appointments.svg, standalone 480 × 200 vector, lavender background, calendar, person/phone and plants.
- Android hero: appointments entry in apps/mobile/src/features/selfCare/artwork.ts, same SVG geometry rendered through existing care artwork infrastructure.
- Category colors and labels: packages/shared/src/appointments.ts.
- Dental: shared APPOINTMENT_TOOTH_PATH geometry rendered as a Lucide-compatible icon on web and react-native-svg path on Android. Fixed unrelated smile/medical symbols.
- Other categories: existing outlined Lucide web icons and outlined native icons, same semantic colors. Exact stroke geometry differs by platform.
- Provider portraits: no provider-photo source/directory exists; honest initials avatar used for saved providers. No invented portraits or ratings.
- Evidence images are actual browser/emulator screenshots under design/evidence/appointments. They are QA artifacts, not application assets.
