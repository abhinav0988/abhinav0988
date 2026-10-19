# Web functional QA — 2026-10-19

## Environment

- Node 22 + Playwright Chromium (fresh install this session).
- Local API (`wrangler dev :8787`) + Vite (`:5173`) via Playwright `webServer`.
- Local D1 migrations 0016–0019 applied before final run.

## Self-Care Playwright results (final)

**12 passed, 1 skipped, 0 failed** (~2.6m)

| Spec | Result |
|---|---|
| auth.setup | PASS |
| self-care-dashboard (2) | PASS |
| self-care-parity create | PASS |
| self-care-parity native verify | SKIPPED (requires Android edit fixture) |
| self-care-reference-flows skincare | PASS |
| vaccination + appointment follow-up | PASS (after migrations) |
| medicine refill + audit history | PASS (after History tab click) |
| meal portions | PASS |
| workout lifecycle + schedule | PASS |
| workout sets + rest | PASS |
| water log/edit/goal/reminder/reports | PASS (after migrations) |
| viewport matrix 360–1920 × 13 routes | PASS |

Evidence log: `/tmp/sc-pw4.log`. Screenshots/videos retained under `apps/web/test-results/` for prior failures.

## Interactions exercised (this run)

Create/edit/delete water; goals; reminders enable/disable; reading library; CSV export; appointment types + calendar filter; reports + insights error retry; multi-module parity creates; skincare routine order; vaccination + follow-up; medicine stock adjust + audit; meal items; workout start/pause/complete/reload; set completion + rest timer.

## Gaps not covered by these specs

- Full 128-flow acceptance.
- Dark mode matrix.
- Every chart vs DB row-by-row for yearly custom ranges.
- Accessibility full axe sweep (separate e2e folders exist; not re-run here).
