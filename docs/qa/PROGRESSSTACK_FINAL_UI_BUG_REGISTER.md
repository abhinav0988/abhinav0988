# ProgressStack — Final UI Bug Register

**Date:** 2026-10-26  
**Rule:** Do not reset prior IDs. New IDs continue the series.

## Cumulative ledger

| ID | Title | Found | Fixed | Status |
| --- | --- | --- | --- | --- |
| IA-001 | Broken optional resource thumbnail | Prior | Yes | Fixed & retested |
| IA-002 | Category card label truncation | Prior | Yes | Fixed & retested |
| IA-003 | Self-Care hero sticky fallback | Prior | Yes | Fixed & retested |
| IA-004 | Medicine Android missing hero | Prior | Yes | Fixed & retested |
| IA-005 | Medicine dose icon wrong glyph | Prior | Yes | Fixed & retested |
| UI-006 | (prior register — see 2026-10-23 audit) | Prior | Yes | Fixed & retested |
| UI-007 | CSS grid auto-track overflow | Prior | Yes | Fixed & retested |
| UI-008 | Fixed-width toolbar overflow | Prior | Yes | Fixed & retested |
| UI-009 | Targets Measure row cramped | Prior | Yes | Fixed & retested |
| UI-010 | Study reminder checkbox layout | Prior | Yes | Fixed & retested |
| UI-011 | Settings Add Target navigation | Prior | Yes | Fixed & retested |
| UI-012 | Native Self-Care id-less entries | Prior | Yes | Fixed & retested |
| UI-013 | Study practice API / migration | Prior | No | **BLOCKED** |
| PA-001 | Splash not premium Get Started | Premium pass | Yes | Fixed & retested |
| PA-002 | Auth layout plain vs mockup | Premium pass | Yes | Fixed & retested |
| PA-003 | Forgot/reset combined vs split UI | Premium pass | Yes | Fixed & retested |
| PA-004 | Dashboard plain vs premium hero | Premium pass | Yes | Fixed & retested |
| PA-005 | expo-linear-gradient native crash | Premium pass | Yes | Fixed (SVG Gradient) |
| PA-006 | `radii.lg` BrandIllustration crash | Premium pass | Yes | Fixed & retested |
| PA-007 | Invalid Text variant `label` | Premium pass | Yes | Fixed & retested |

## This continuation pass (2026-10-26 remaining acceptance)

| ID | Title | Result |
| --- | --- | --- |
| — | New unique product UI defects requiring code fix | **0 discovered** |
| UI-013 | Reconfirmed on Android Practice deep-link (migration unavailable copy observed in hierarchy) | Still **BLOCKED** |
| GAP-ART | Artwork partial vs mockup characters | Still **PARTIAL** (not a crash defect) |

**Counts**

| Metric | Value |
| --- | ---: |
| Previous unique issues | 20 |
| Previous fixed | 19 |
| New unique issues this pass | 0 |
| New fixed this pass | 0 |
| **Total unique** | **20** |
| **Total remaining** | **1 blocked (UI-013) + non-defect PARTIAL gaps** |

## Evidence pointers

- Android auth interactions: `docs/qa/evidence/remaining-acceptance/android-auth/`
- Android modules: `docs/qa/evidence/remaining-acceptance/android-modules/`
- MWeb / Desktop: `docs/qa/evidence/remaining-acceptance/mweb/`, `.../desktop/`, `web-results.json`
