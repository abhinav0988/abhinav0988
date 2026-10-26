# Android Premium Design Gap Analysis

**Date:** 2026-10-26  
**Reference:** `ProgressStack App Flow Mockup(1).png` → `docs/qa/evidence/premium-android/reference-mockup.jpg`  
**Emulator:** NovaPlay_API35 (API 35), 1080×2400  
**Scope:** Android Splash/Onboarding, Login, Create Account, Forgot Password, Reset Password, Home Dashboard  

## Method

Compared existing Expo Router auth + `DashboardScreen` implementation against the six-panel mockup before redesign. Before evidence reused prior complete-audit / pass2 / asset-audit Android captures where still available; after evidence captured on the same emulator after implementation.

## Gap register (pre-fix)

| ID | Screen | Gap vs mockup | Severity | Resolution |
| --- | --- | --- | --- | --- |
| PA-001 | Splash / Welcome | Icon carousel, not illustrated Get Started panel with tagline and gradient CTA | P1 | Redesigned `(auth)/index.tsx` as single illustrated onboarding |
| PA-002 | Login / Signup | Flat `AuthLayout`; no branded illustration, gradient CTA, or premium inputs | P1 | `PremiumAuthLayout`, `GradientButton`, `PremiumTextInput`, `PasswordInput` |
| PA-003 | Forgot Password | Single screen collected email + new password; mockup splits request vs reset | P1 | Email-only forgot → `/reset-password` (same `forgotPasswordSchema` / API) |
| PA-004 | Reset Password | No dedicated route / lock illustration / live requirements checklist | P1 | Added `(auth)/reset-password.tsx` with real password policy rules |
| PA-005 | Home | Plain `TabHeader` + `StatCard` grid; weak hierarchy vs mockup hero/KPI/quick actions | P1 | `DashboardTopBar`, `DashboardHero`, `DashboardQuickActions`, `PremiumKpiCard`, `ScheduleTaskCard` |
| PA-006 | Shared | Attempted `expo-linear-gradient` crashed (native ViewManager missing) | P0 | SVG `Gradient` via `react-native-svg` (no native rebuild) |
| PA-007 | Shared | `radii.lg` typo crashed BrandIllustration | P0 | Use existing `radius.lg` token |
| GAP-ART | All illustrated panels | Mockup uses bespoke character art; product uses existing SVG `illustrationArtwork.dashboard` + new envelope/lock SVGs | P2 | Acceptable style-aligned substitutes; not pixel-identical characters |
| GAP-SOCIAL | Login | Mockup shows Google/Apple/Microsoft; Android has no social providers | P3 | Honest caption only — no fake OAuth buttons |
| GAP-DOTS | Onboarding | Mockup shows 3 dots; app has single Get Started panel (no carousel implemented) | P3 | Decorative 1-of-1 indicator; no fake multi-slide carousel |
| GAP-REMEMBER | Login | Remember me existed in schema but not in UI | P2 | Wired checkbox to `loginSchema.remember` |

## Before screenshots

| Screen | Path |
| --- | --- |
| Login (prior) | `docs/qa/evidence/premium-android/before/02-login.png` |
| Login error (prior) | `docs/qa/evidence/premium-android/before/02-login-error.png` |
| Signup (prior) | `docs/qa/evidence/premium-android/before/03-signup.png` |
| Forgot (prior) | `docs/qa/evidence/premium-android/before/04-forgot.png` |
| Dashboard (prior) | `docs/qa/evidence/premium-android/before/06-dashboard.png` |
| Login pass2 | `docs/qa/evidence/premium-android/before/02-login-pass2.png` |

## After screenshots

See `docs/qa/evidence/premium-android/after/` (`01-splash-onboarding.png`, `02-login-*.png`, `03-signup-*.png`, `04-forgot*.png`, `05-reset*.png`, `06-home-*.png`).

## Out of scope (per brief)

- Desktop website redesign  
- iOS  
- Nonfunctional social login  
- Invented dashboard statistics  
- Production deploy / commit / migrations without approval  
