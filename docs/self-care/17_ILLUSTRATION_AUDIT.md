# Illustration audit

Status date: 2026-10-19.

## Previous state (FAIL)

`ReferenceArt.tsx` cropped regions of the 15 `progressDesign/*.png` mockups via SVG `viewBox` slice. That embedded dashboard chrome, mock UI text, and uneven crop edges into production heroes.

## Replacement

Standalone vector scenes (no UI chrome, no embedded mockup text):

| Module | Asset |
|---|---|
| overview | `apps/web/src/assets/illustrations/care/overview.svg` |
| water | `…/care/water.svg` |
| medicine | `…/care/medicine.svg` |
| food | `…/care/food.svg` |
| fitness | `…/care/fitness.svg` |
| skincare | `…/care/skincare.svg` |
| sleep | `…/care/sleep.svg` |
| reading | `…/care/reading.svg` |
| study | `…/care/study.svg` |
| health | `…/care/health.svg` |
| appointments | `…/care/appointments.svg` |
| habits | `…/care/habits.svg` |
| reports | `…/care/reports.svg` |

Generator: `apps/web/scripts/generate-care-illustrations.py`  
Also writes `apps/mobile/src/features/selfCare/artwork.ts` for native `CareHeroBanner`.

## Requirements check

| Requirement | Status |
|---|---|
| Consistent illustration style | PASS — shared sky/hill palette |
| High-resolution / SVG source | PASS — vector |
| Optimized mobile assets | PASS — inline SVG for RN |
| Correct aspect ratio | PASS — 480×200 |
| Readable text overlays | PASS — copy is HTML/RN text, not baked into art |
| Dark/light handling | PASS — native opacity reduces in dark; web uses mask fade |
| Clean boundaries | PASS — no mockup crop |
| No embedded UI mockup text | PASS |
| Fallback on load failure | PASS — web `onError` → overview SVG |

## Status

**PASS** for illustration replacement. Original `progressDesign` PNGs remain design references only and are no longer used as hero imagery.
