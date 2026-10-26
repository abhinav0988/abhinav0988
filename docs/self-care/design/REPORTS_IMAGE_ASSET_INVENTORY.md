# Reports image asset inventory

Verification: 22–23 October 2026 (Asia/Riyadh). Existing ProgressStack architecture; local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

- Reference: `progressDesign/ProgressStack Health Analytics Dashboard.png`; supplied clipboard attachment is the same Reports visual family. Used for inspection only, not shipped as an image crop.
- Web report hero: `apps/web/src/assets/illustrations/care/reports.svg`, original 480×200 desk/person/plants/window vector adapted from the existing standalone Habits artwork with a report graph on the wall. No full-dashboard crop, stock licence dependency or generated screenshot is used.
- Native artwork: `careHeroArtwork.reports` in `apps/mobile/src/features/selfCare/artwork.ts` mirrors the vector. Native Reports Home follows the reference's ring-led mobile composition rather than stretching the desktop banner.
- Semantic series colors and metric contracts: `packages/shared/src/reports.ts`. Web renders Recharts SVG and Lucide outline icons; native renders SVG plots and existing Ionicons. Both use the same category/series colors; exact icon geometry differs intentionally with existing platform conventions.
- Screenshots under `design/evidence/reports` are actual local Playwright/ADB QA captures, not production artwork. The manifest records paths, modification times and hashes. No external fonts, chart-image services or new image dependencies were introduced.
