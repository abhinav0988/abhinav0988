# Android Premium Asset Inventory

**Date:** 2026-10-26  
**Reference:** `docs/qa/evidence/premium-android/reference-mockup.jpg`  

## Brand / chrome

| Asset | Source | Path / construction | Usage | Verification |
| --- | --- | --- | --- | --- |
| ProgressStack mark (3 bars) | Original for this pass (SVG-free View + `Gradient`) | `apps/mobile/src/features/auth/premium.tsx` → `PremiumLogo` | Splash, auth headers, dashboard top bar | PASS — sharp, transparent surroundings, matches mockup motif |
| Blue→purple gradient | Design tokens `#345CFF` → `#8137F5` | `apps/mobile/src/ui/Gradient.tsx` (react-native-svg) | Primary CTAs, logo fill, Add Application | PASS — no native LinearGradient dependency |
| Soft lavender background | `#F7F9FF` | `premium.background` + `theme/tokens` light `background` | Auth + tab scenes | PASS |

## Illustrations

| Asset | Source / provenance | Path | Usage | Verification |
| --- | --- | --- | --- | --- |
| Workspace / laptop scene | Existing ProgressStack SVG set (`illustrationArtwork.dashboard`) | `apps/mobile/src/ui/illustrationArtwork.ts` | Splash, Login, Signup, Dashboard hero | PASS style; PARTIAL vs mockup character (shared product SVG, not mockup raster crop) |
| Envelope / reset-mail | Original SVG authored this pass (flat, brand colors) | Inline in `premium.tsx` (`envelopeArt`) | Forgot Password | PASS — transparent, sharp, not a screenshot crop |
| Lock / security | Original SVG authored this pass | Inline in `premium.tsx` (`lockArt`) | Reset Password | PASS |

**Licensing:** Workspace art is existing first-party ProgressStack illustration XML. Envelope/lock SVGs are original geometric illustrations created for this redesign (no third-party stock raster). Mockup JPG is design reference only and is **not** bundled into the app binary.

## Icons

| Purpose | Family | Notes | Result |
| --- | --- | --- | --- |
| Auth inputs (mail, lock, eye, person, back) | Ionicons (Expo vector) | Consistent stroke family already used app-wide | PASS |
| Dashboard KPI icons | Ionicons | Colored soft chips behind icons | PASS |
| Bottom tabs | Ionicons outline/filled | Home / Schedule / Jobs / Study / More preserved | PASS |
| Notification bell + unread dot | Existing `IconButton` + overlay | Red unread indicator retained | PASS |

## Intentionally not shipped

| Mockup element | Reason |
| --- | --- |
| Google / Apple / Microsoft buttons | Not implemented on Android; caption directs users to website |
| Multi-slide onboarding carousel | Product had no real multi-page onboarding content; single Get Started panel |
| Fake schedule rows | Empty state uses `PremiumEmptyState` with real CTA |

## Density / fit checks (emulator)

| Check | Result |
| --- | --- |
| Illustrations not stretched | PASS (`SvgXml` contain in fixed height boxes) |
| No mockup panel crops as runtime assets | PASS |
| Logo not distorted | PASS |
| Broken image / missing file | None observed on six redesigned screens |
