# Regression test results — 15 October 2026

Run on the final redesign working tree (uncommitted), Node 22, local services only. No production deployment, database or credentials were touched.

| Check | Command | Result |
|---|---|---|
| Typecheck (shared, API, web, mobile) | `pnpm -r typecheck` | PASS |
| Lint (web, API, shared) | `pnpm lint` | PASS, no findings |
| Lint (mobile) | `npx expo lint` | PASS |
| Web production build | `pnpm build` | PASS |
| API unit/integration (Workers pool, local D1) | `npx vitest run` in `apps/api` | PASS, 189 / 189 tests, 14 files |
| Mobile unit/component (Jest, includes real-router deep-link tests) | `npx jest` in `apps/mobile` | PASS, 229 / 229 tests, 14 suites |
| Web end-to-end (Playwright, Chromium, local API + D1) | `npx playwright test` with `E2E_SKIP_WEBSERVER=1` | PASS, 90 / 90 tests, 9.3 minutes |
| Web accessibility (axe WCAG 2.1 AA + keyboard/focus specs) | included above (`e2e/a11y`) | PASS, 12 / 12 |

The first end-to-end run of this pass failed 1 of 90: the axe dark-mode test flagged the redesigned active-tab colour (3.16:1). After the contrast fix, the accessibility specs and then the full suite were rerun and passed.

## What the end-to-end suite exercises

Authentication (signup, logout, login, invalid login, forgot password); company → application → interview flow across Companies, Applications, Interviews, Dashboard and Calendar; study topic and daily log updating Study Plan and Dashboard KPIs; targets with linked tasks and completion; weak points and code changes with microservices; journal and communication dialogs; Salary Intelligence (profile, insufficient-data state, scenarios, practice feedback, calculator percentages never NaN/Infinity); My Schedule (timeline actions, missed recovery, routines); Settings persistence across reload; responsive matrices for Dashboard and Dev Dashboard; offline, slow-network and double-submit handling; error states instead of fake data; hostile text rendered as text.

## Business-logic boundary

`git diff` shows no changes under `apps/api`, `packages/shared` or migrations. Changes are limited to presentation in `apps/web/src` and `apps/mobile/src` (styles, tokens, decorative artwork, accessible names and list markup). Event handlers, queries, mutations, validation schemas, calculations and routes are unchanged.

## Not run

- iOS build and tests (no macOS).
- Android release build and on-device functional flows for this redesign; Android verification was visual (Metro development build).
- Production smoke tests (`e2e/prod`); nothing was deployed.
