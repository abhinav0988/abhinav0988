# ProgressStack — Remaining Visual Gaps

**Date:** 2026-10-26 (continuation of final acceptance)  
**Baseline:** [PROGRESSSTACK_FINAL_UI_UX_ACCEPTANCE.md](PROGRESSSTACK_FINAL_UI_UX_ACCEPTANCE.md)

## Still open (not closed by this pass)

| ID | Gap | Platform | Severity | Notes |
| --- | --- | --- | --- | --- |
| UI-013 | Study practice attempts / storage blocked on missing local D1 migration `0020_study_practice.sql` | Android + API (web Study Tracker UI loads) | **BLOCKED** | Android Practice Test showed migration-unavailable messaging during deep-link probe; no fake attempts invented. Migration not applied (no approval). |
| GAP-ART | Premium mockup character illustrations ≠ bundled SVG workspace art | Android auth/home | **PARTIAL** | Style-aligned first-party SVGs; not pixel-matched marketing rasters. |
| GAP-POP | Populated chart/list visual certification incomplete for brand-new synthetic account | Android / MWeb / Desktop | **PARTIAL** | New QA user has empty KPIs/lists by design. Prior audits hold populated evidence; this pass emphasized empty + navigation + auth. |
| GAP-DESKTOP-REDESIGN | Desktop not redesigned to Android premium mockup | Desktop | **N/A** | Explicitly out of scope; regression only. |

## Closed or accepted this pass (not remaining defects)

| Item | Disposition |
| --- | --- |
| Android six premium auth/home screens | Conditionally accepted earlier; rechecked with live login/logout/session |
| Analytics section chips partially off-screen | **Accepted pattern** — horizontal `ScrollView`; chip swipe evidenced (`analytics-chips-scrolled.png`) |
| MWeb/Desktop horizontal document overflow at tested widths | **0 overflows** measured in authenticated Playwright sweep |
| Fake social login on Android | Intentionally omitted (policy) |

## Artwork / icon notes

- Android modules inspected with heroes/illustrations present on Companies, Analytics, Self-Care, Job Tracker, Study, Schedule (see `docs/qa/evidence/remaining-acceptance/android-modules/`).
- Existing `illustrationArtwork` / Self-Care heroes preserved; no mockup-board crops introduced.
- Category icons remain Ionicons/Lucide per platform; no new mismatched family found on sampled screens.

## What would close remaining gaps

1. Approve and apply local migration for UI-013; retest Practice attempts save/list.  
2. Optional: commission standalone character illustrations matching the App Flow mockup (non-blocking for functional acceptance).  
3. Retest chart/list visuals on an account with real populated records (without inventing production data).
