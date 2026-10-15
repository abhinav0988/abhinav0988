# 00 — Master audit: ProgressStack mobile app

> **Update 2026-10-15 — full functional test pass:** see `COMPLETE_FUNCTIONAL_TEST_REPORT.md` (summary), `ALL_FEATURE_TEST_MATRIX.md`, `CRUD_TEST_REPORT.md`, `SCREEN_BUTTON_TEST_REPORT.md`, `API_INTEGRATION_REPORT.md`, `WEB_MOBILE_PARITY_REPORT.md`, `UI_BUG_REPORT.md` and `FINAL_PENDING_WORK.md`. 476 scenarios on the Android emulator: 459 PASS, 2 FAIL, 15 not applicable; bugs 13–16 found and fixed. iOS still not tested.

Date: 2026-10-10. Status: **code complete for all website modules; not device-verified.** All mobile work is local
and uncommitted (`apps/mobile`, `docs/mobile`). Nothing was deployed. One backend extension was made locally because
mobile cannot use the website's httpOnly cookie: an opt-in bearer-token session mode (`apps/api/src/lib/session.ts`,
`middleware/auth.ts`, `routes/auth.ts`, `routes/me.ts`, tested by `apps/api/test/token-auth.test.ts`). It does not change
cookie behaviour for the website, and no schema was changed. **It is not deployed**, so the app can sign in only against
local `wrangler dev` until you approve a deployment.

Android testing also found a bug shared by the website and the API: calendar events with an end time were always
rejected by the shared Zod schema. It is fixed locally in `packages/shared/src/schemas.ts` (one field limit, with an
API test) and is **not deployed** (P1-05).

## What exists

- An Expo (React Native, TypeScript) app in `apps/mobile`:
  - 42 screens covering all 24 website features (`01_WEBSITE_FEATURE_INVENTORY.md`);
  - all 76 numbered wireframe screens (`03_MOBILE_SCREEN_INVENTORY.md`; the boards skip 39–40);
  - the modules missing from the wireframes: My Schedule, Salary Intelligence, and gym as the `exercise` schedule category.
- The app uses the existing Cloudflare Worker API with bearer-token sessions. It calls 173 of the 185 API routes
  and no undefined ones. The other 12 are explained in `02_API_ENDPOINT_MATRIX.md`; the website does not use 9 of them.
- Architecture: feature folders, a config-driven resource engine for CRUD modules, TanStack Query, shared Zod
  schemas, SecureStore, light and dark themes, and an offline banner (`04_ARCHITECTURE.md`, `05_DESIGN_SYSTEM.md`).

## Evidence

| Check | Result |
| --- | --- |
| Typecheck, lint (mobile) | Pass |
| API suite (`apps/api`, includes token-auth) | 14 files, 188 tests, all passing. The API type check has 1 error in `src/lib/crypto.ts` that is already on `HEAD` and was not touched |
| Jest | 12 suites, 216 tests, all passing (`09_TEST_REPORT.md`) |
| Endpoint contract (static) | 0 undefined calls |
| Android | **PARTIAL**: emulator (Android 15) against local `wrangler dev`, 71 scenarios passed after 12 fixes, including all 115 routes opened with seeded data; main path of all 24 features, all My Schedule and Salary Intelligence sections, and flows A–F; some secondary actions and a physical phone not tested |
| iOS | **UNVERIFIED**: not run; not possible on this machine |
| Evidence-weighted completion | **54.0 %**, scored per `07_PROGRESS_TRACKER.md` (52.8 % after the second Android session, 40.4 % after the first, 27.8 % before) |

## Most important open items

1. **P0, security:** `POST /api/auth/forgot-password` resets any account's password with no verification and reveals
   whether an email is registered (`12_SECURITY_REVIEW.md` S-01). This affects the website as well as the app.
   The fix is a backend change and needs your approval.
2. **P1:** Deploy the token-mode API change and the calendar `endsAt` fix (approval needed) so the app works with
   the production Worker and both clients can create calendar events.
3. **P1:** Finish the Android run (secondary actions listed in P1-01). Web/mobile data parity passes at the API
   level in both directions; the website UI still needs a browser sign-in by you to compare visually (P1-03).
   iOS needs macOS or EAS.
4. **P2:**
   - device notifications (no device-token API; `expo-notifications` installed but unused);
   - OAuth sign-in on mobile;
   - resume PDF text extraction;
   - offline reading after restart.

The full list is in `08_PENDING_FEATURES.md`.

## Document index

| File | Content |
| --- | --- |
| `01_WEBSITE_FEATURE_INVENTORY.md` | Website features, routes and API groups |
| `02_API_ENDPOINT_MATRIX.md` | Generated route-by-route usage (`pnpm endpoint-matrix`) |
| `03_MOBILE_SCREEN_INVENTORY.md` | Wireframe and module → mobile route mapping |
| `04_ARCHITECTURE.md` | Structure, data flow, auth, offline, notifications |
| `05_DESIGN_SYSTEM.md` | Tokens, themes, components, accessibility |
| `06_IMPLEMENTATION_PLAN.md` | Stages and next steps |
| `07_PROGRESS_TRACKER.md` | Evidence-weighted scores and function-level matrix |
| `08_PENDING_FEATURES.md` | P0–P3 items with acceptance criteria |
| `09_TEST_REPORT.md` | Executed checks and suites |
| `10_RELEASE_CHECKLIST.md` | Release readiness |
| `11_WEB_MOBILE_PARITY.md` | Feature parity and cross-platform scenarios |
| `12_SECURITY_REVIEW.md` | Security findings and checklist |
| `13_FEATURE_TEST_REPORT.md` | Whole-app test report, one section per feature, with your action list |
