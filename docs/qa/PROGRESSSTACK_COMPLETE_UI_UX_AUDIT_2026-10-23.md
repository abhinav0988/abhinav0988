# ProgressStack complete UI/UX audit — 2026-10-23

Continued execution through 2026-10-26. Pass-1 (asset + auth/nav) and Pass-2 (responsive geometry, dialogs, Android deep-link sweep) are combined below. Counts are from retained logs and screenshots only.

## 1. Executive Summary

**Overall verdict: CONDITIONAL PASS for executed checks; complete design acceptance remains open.** One registered defect (UI-013 Study Plan local API 500) is still open/blocked pending approved local D1 migration.

- Base commit: `1b5250dd4e9d82f06aed05d067662a874fafd7e4`; dirty existing worktree (pre-existing Self-Care/Study work preserved). No commit, push, deploy, or persistent migration was performed in this audit.
- Android: `com.progressstack.app` on API 35 emulator (`emulator-5554` / NovaPlay_API35), 1080×2400; Expo SDK 57 via Metro. Debug APK + live JS; no release build.
- Web: local Vite (`127.0.0.1:5173`) + local Wrangler API (`127.0.0.1:8787`). Chromium/Playwright. Node 22 for Wrangler helpers.
- MWeb: touch Chromium at 320–414 (and tablet widths in the same sweep). No physical phone browser.
- Disposable `@example.test` accounts and synthetic long-text records only. Exclusions: iOS, production data, backend/security audit, deep metric correctness, email delivery / OAuth acceptance.

## 2. Coverage Summary

| Coverage | Exact count / interpretation |
| --- | --- |
| Website distinct main routes in Pass-2 sweep | 33 (+ auth routes in earlier suites) |
| Website×viewport settled navigations (Pass-2) | 330 (33×10 widths) |
| Website dedicated Pass-2 probe actions | 551 before fixes; 554 on regression |
| MWeb | Same route set at mobile/tablet viewports inside the 10-width matrix |
| Android route screenshots retained | 123 (parameter-free deep links; harness `/--switch` excluded) |
| Android full-sweep logged commands (session) | 243 across 121 routes |
| Android auth scenarios retested this pass | logout + Back boundary, seeded login, session on cold start |
| Authentication scenario groups (Pass-1 + Pass-2) | Prior 24 groups retained; Pass-2 adds native logout/Back/login |
| Responsive viewport widths exercised | 10 (320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920) |
| Dialog / primary-Add probes | 87 entries across 3 viewports (Pass-2 + regression) |
| Reference montages reviewed | 14 (unchanged; full sub-screen parity not claimed) |
| Native component tests (not UI interactions) | 454 passed / 26 suites after fixes |
| Web build / lint / typecheck after fixes | Vite build OK; root ESLint OK; web+mobile `tsc` OK |

Sources: [pass2/coverage-summary.json](evidence/pass2/coverage-summary.json), [pass2-regression/results.json](evidence/pass2-regression/results.json), [android/coverage-reconstructed.json](evidence/pass2/android/coverage-reconstructed.json), prior [complete-audit/coverage-summary.json](evidence/complete-audit/coverage-summary.json).

## 3. Issue Summary

| Metric | Count |
| --- | ---: |
| Total unique UI/UX issues discovered (Pass-1 + Pass-2) | 13 |
| P0 | 0 |
| P1 | 0 |
| P2 | 12 |
| P3 | 0 |
| Fully fixed and retested | 12 |
| Partially fixed | 0 |
| Still open | 0 |
| Blocked | 1 |
| New application regressions confirmed | 0 |
| Application regressions fixed | 0 |

Blocked: **UI-013** (Study Plan `/api/study-practice/attempts` → 500 because local D1 lacks migration `0020_study_practice.sql`). Not applied (audit rule: no persistent migrations without approval).

Pass-1 IDs IA-001–IA-005 and UI-006 remain fixed. Pass-2 IDs UI-007–UI-012 fixed; UI-013 blocked.

## 4. Platform Results

| Platform | Functional UI | Visual | Navigation | Authentication | Limits |
| --- | --- | --- | --- | --- | --- |
| Website | CONDITIONAL PASS | CONDITIONAL PASS | PASS for executed route/Back/Forward | PASS for executed flows | Study Plan console 500 (UI-013); not every CRUD state |
| MWeb | CONDITIONAL PASS | CONDITIONAL PASS after UI-007–011 | PASS for drawer routes sampled | PASS for executed direct scenarios | Emulated touch; no soft-keyboard acceptance |
| Android | CONDITIONAL PASS after UI-012 | CONDITIONAL PASS for captured routes | CONDITIONAL PASS (deep link + Back sampled) | PASS for logout/Back/login/restart sample | Exhaustive nested CRUD not accepted |

## 5. Complete Bug Register

### Pass-1 (previously fixed; retained)

IA-001 … IA-005 and UI-006 — see prior register in git history / [asset audit](PROGRESSSTACK_ICON_IMAGE_ASSET_AUDIT.md). Status: FIXED AND RETESTED.

### UI-007 — CSS grid auto track overflows `main`

- Module / screen: Calendar, Daily Log, Analytics (shared root cause).
- Platform / priority: Web/MWeb / P2.
- Reproduce: Seed a company with a very long name; open `/calendar`, `/daily-log`, or `/analytics` at 390px; measure `main.scrollWidth > main.clientWidth`.
- Expected: Content wraps inside the viewport; no horizontal page/main overflow.
- Actual: Month grid / chart cards / long event titles forced `main` wider than the viewport (clipped by `overflow-x-hidden`).
- Root cause: `display:grid` with default `auto` column track.
- Changed files: `CalendarPage.tsx`, `DailyLogPage.tsx`, `AnalyticsPage.tsx`.
- Fix: `grid-cols-[minmax(0,1fr)]` (and `min-w-0` where needed).
- Before: [calendar-390x844.png](evidence/pass2/calendar-390x844.png), [daily-log-390x844.png](evidence/pass2/daily-log-390x844.png), [focus/_analytics-390x844-before.png](evidence/pass2/focus/_analytics-390x844-before.png).
- After: [focus/_calendar-390x844-after.png](evidence/pass2/focus/_calendar-390x844-after.png); focus after JSON shows `main scroll == width` for calendar/daily-log/analytics.
- Retest: Pass-2 regression — geometry kinds empty.
- Final status: FIXED AND RETESTED.

### UI-008 — Fixed-width filter/search toolbars overflow

- Module: Companies, Interviews, Targets, Resources.
- Platform / priority: Web/MWeb / P2.
- Reproduce: Open `/companies` at 320 or 390; observe Filter/Sort (and search) extending past `main`.
- Expected: Controls wrap or shrink within the card.
- Actual: `flex` row with fixed `w-56` / `w-60` / `w-52` inputs overflowed.
- Root cause: Non-wrapping toolbar with fixed widths.
- Changed files: `CompaniesPage.tsx`, `InterviewsPage.tsx`, `TargetsPage.tsx`, `ResourcesPage.tsx`.
- Fix: `flex-wrap` + full-basis search on narrow widths.
- Before: [focus/_companies-390x844-before.png](evidence/pass2/focus/_companies-390x844-before.png). After: [crops/companies-toolbar-390-after.png](evidence/pass2/crops/companies-toolbar-390-after.png).
- Retest: After focus probe — zero overflow offenders on those routes.
- Final status: FIXED AND RETESTED.

### UI-009 — Targets Measure row cramped at 320

- Module / screen: Targets → Add / Edit Target.
- Platform / priority: Web/MWeb / P2.
- Reproduce: Open Add Target at 320×568; scroll to Measurement.
- Expected: Measure toggles and Target Value readable without collision.
- Actual: Two-column `grid-cols-2` squeezed Count/Hours beside Target Value.
- Root cause: Forced two-column form section on narrow sheets.
- Changed file: `TargetsPage.tsx`.
- Fix: `grid gap-3 sm:grid-cols-2`.
- Before/after: [dialog-clip/_targets-320x568-before.png](evidence/pass2/dialog-clip/_targets-320x568-before.png), [dialog-clip/_targets-320x568-after.png](evidence/pass2/dialog-clip/_targets-320x568-after.png).
- Final status: FIXED AND RETESTED.

### UI-010 — Study Task “Set Reminder” checkbox layout

- Module / screen: Study Plan → Add Study Task.
- Platform / priority: Web/MWeb / P2.
- Reproduce: Open Add Study Task; observe Reminder control.
- Expected: Compact checkbox + label.
- Actual: Full padded bordered control (grid label styles applied to checkbox).
- Root cause: `.study-practice input` rules without checkbox exception.
- Changed file: `study.css`.
- Fix: `:has(> input[type=checkbox])` flex row + compact checkbox sizing.
- After: [dialog-clip/_study-plan-390x844-after.png](evidence/pass2/dialog-clip/_study-plan-390x844-after.png).
- Final status: FIXED AND RETESTED.

### UI-011 — Settings “Add Target” did not open create drawer

- Module / screen: Settings overview empty state → Targets.
- Platform / priority: Web/MWeb / P2.
- Reproduce: Click Add Target on Settings when no targets exist.
- Expected: Targets page with Add / Edit Target sheet open.
- Actual: Navigated to `/targets` list only (`?new=1` omitted).
- Root cause: `navigate('/targets')` instead of `navigate('/targets?new=1')` despite `useUrlDrawer`.
- Changed file: `SettingsPage.tsx`.
- Fix: navigate with `?new=1`.
- After: [click-outcome-after](evidence/pass2/click-outcome-after/) — dialog title “Add / Edit Target” at 1440 and 390.
- Final status: FIXED AND RETESTED.

### UI-012 — Native Self-Care id-less entry screens

- Module / screens: Gym workout/edit, Reading session/edit/book, Sleep detail, Health vitals, Habit edit (shared root cause).
- Platform / priority: Android / P2.
- Reproduce: Deep-link `progressstack:///self-care/reading-session` (no `id`) after any prior 404 entry fetch in the same session.
- Expected: Titled empty guidance (“Choose a …”) or create form; no raw path title; no hard error for create flows.
- Actual: “Something went wrong” / “Self-care record not found”; header sometimes showed raw `self-care/...` path.
- Root cause: React Query key `['self-care','entry', undefined]` still ran or reused prior error; error branches rendered before titled empty states; some editors treated `query.error` without requiring `id`.
- Changed files: `ReadingScreens.tsx`, `SleepScreens.tsx`, `HabitScreens.tsx`, `HealthScreens.tsx`, `GymForm.tsx`, `GymScreens.tsx`.
- Fix: `enabled: Boolean(id)`; titled empty states; only surface fetch errors when `id` is present; stop id-less refetch on Gym workout AppState.
- Before: [android-before/](evidence/pass2/android-before/). After retest: [native-fix-retest.json](evidence/pass2/android/native-fix-retest.json), [native-gym-retest.json](evidence/pass2/android/native-gym-retest.json) — all listed routes `ok: true`.
- Final status: FIXED AND RETESTED.

### UI-013 — Study Plan practice attempts API 500

- Module / screen: `/study-plan`.
- Platform / priority: Web/MWeb / P2 (console / network); Blocked for full closure.
- Reproduce: Authenticated GET `/api/study-practice/attempts` on local API without migration 0020.
- Expected: 200 with empty list, or UI degrades without a 500.
- Actual: HTTP 500 Internal Server Error on every viewport sample (10/10 in regression findings).
- Root cause: Local D1 missing `study_tests` / `study_test_attempts` tables (`0020_study_practice.sql` pending).
- Fix: Not applied in this audit (no persistent migration without approval). UI still renders Study Plan heading.
- Evidence: Pass-2 and regression console findings on `/study-plan`.
- Final status: BLOCKED (awaiting approved local migrate).

## 6. Login and Registration Results

- Pass-1 desktop/MWeb auth suite and direct interaction results remain valid (signup, logout, login, invalid, forgot/reset form mismatch, refresh).
- Pass-2 Android: Sign out → confirm → onboarding; hardware Back after logout does not restore authenticated dashboard (lands on launcher); Sign in with disposable seeded account restores “Good afternoon, Pass!”; cold Metro reconnect shows dashboard. Screenshots: `evidence/pass2/android/auth-*.png`.
- Gaps unchanged: native forgot/reset submission, exhaustive duplicate-submit timing, physical soft keyboard, email verification routes (not present in routers).

## 7. Navigation Matrix

Pass-1 matrix (desktop/MWeb/Android main routes) remains the baseline. Pass-2 additions:

| Check | Web | MWeb | Android |
| --- | --- | --- | --- |
| 33 main routes × 10 widths (geometry) | Executed | Executed | N/A (native deep links instead) |
| Sidebar / drawer navigation (Pass-1) | PASS | PASS | N/A |
| Canonical `/self-care/study` → `/study-plan` | PASS (prior) | PASS (prior) | Study tab / `/study` |
| Android 123 deep-link captures + Back | N/A | N/A | Captured; UI-012 retested PASS |
| Auth Back after logout | Prior | Prior | PASS this pass |

Full route list: [UI_UX_SCREEN_INVENTORY.md](UI_UX_SCREEN_INVENTORY.md).

## 8. Design and Responsive Findings

- Pass-2 geometry defects UI-007–UI-010 fixed; regression shows no remaining `clipped-by-main` / `control-offscreen-x` kinds.
- Salary “Add benchmarks” and Notes “New Note” are intentional non-dialog flows (verified), not defects.
- Native Reanimated “shared value `.value` in inline style” warning floods Metro; no `useSharedValue` in app source — likely a dependency; not counted as an application UI defect without a user-visible failure.
- Reference montage sampling and chart empty-state work from Pass-1 unchanged; no full reference parity claim.

## 9. Before/After Evidence

- Pass-1: `docs/qa/evidence/asset-audit/`, `docs/qa/evidence/complete-audit/`.
- Pass-2: `docs/qa/evidence/pass2/` (focus, crops, dialog-clip, click-outcome, android, android-before), `docs/qa/evidence/pass2-regression/`.

## 10. Remaining Work

1. Apply local migration `0020_study_practice.sql` (with approval) and retest Study Plan network/console (UI-013).
2. Exhaustive native CRUD / uploads for every career and Self-Care nested screen.
3. Full-resolution reference sub-screen parity; every icon pressed/disabled state.
4. Populated charts across all modules at short heights; date-picker/tooltip clipping matrix.
5. Physical mobile browser and soft-keyboard acceptance.
6. Restore a durable full Android `results.json` for the 121-route sweep (reconstructed index only today).

## 11. Final Verdict

- Website UI/UX: **CONDITIONAL PASS**
- MWeb UI/UX: **CONDITIONAL PASS**
- Android UI/UX: **CONDITIONAL PASS**
- Authentication UI: **CONDITIONAL PASS**
- Navigation: **CONDITIONAL PASS**
- Visual Design: **CONDITIONAL PASS**
- Overall Design QA: **CONDITIONAL PASS** — not complete application-wide acceptance; **1 blocked** defect (UI-013).
