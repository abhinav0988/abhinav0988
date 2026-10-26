# Health image and icon inventory

- PASS — `apps/web/src/assets/illustrations/care/health.svg`: original repository-authored vector illustration of clinician, ECG monitor, report, medical cross and plant. Lavender/blue background, green ECG, navy hair, purple coat. No reference screenshot crop or external image license dependency.
- PASS — `apps/mobile/src/features/selfCare/artwork.ts`, health entry: same SVG artwork used by native CareHeroBanner.
- PASS — web Lucide outline icons and existing native Ionicons: reports, heart/BP, scale, thermometer, pill, calendar, reminder, timeline and preventive care. Category tints use rose, green, blue and lavender.
- PASS — web document preview uses authenticated file route: image element for JPG/PNG/WebP, iframe for PDF, download/open fallback.
- PASS — Android images use cachedImage with authenticated download and local session cache; actual image report preview captured in android-image-report.png. PDFs use a document-type thumbnail and native sharing/document apps, not decorative photos.
- PASS — synthetic PDF fixture reused from `apps/mobile/scripts/fixtures/medicine-prescription-qa.pdf` for actual upload/replacement and native private file opening. No real medical information seeded.
- PASS — actual screenshots: `docs/self-care/design/evidence/health/`; failed attempts kept with `failure` names and corresponding result files where applicable. No mock screenshot is counted as execution evidence.
