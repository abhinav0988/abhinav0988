# Backend / API QA — 2026-10-19

## Endpoints under `/api/self-care`

| Method | Path | Fresh suite evidence |
|---|---|---|
| GET | `/summary` | Covered by API suite |
| GET | `/water/insights` | Covered |
| GET | `/insights` | `care-insights.test.ts` |
| PUT | `/goals/:module` | Covered |
| GET/POST/PATCH/DELETE | `/entries`, `/entries/:id` | Covered |
| POST | `/records` | Covered (operationId) |
| POST | `/entries/:id/inventory-action` | Covered + browser refill |
| GET | `/entries/:id/audit` | Covered after local mig 0016/0019 |
| POST | `/entries/:id/workout-action` / `session-action` / `set-action` | Covered + browser |
| GET/POST/PATCH/DELETE | `/reminders` | Covered after local mig 0018 |
| GET | `/notification-plan` | Covered in notification tests |
| POST | `/reminders/:id/snooze` | Covered |

Related: schedule/calendar care projection, cron reminders/routines.

## Migrations

| ID | Purpose | Local (this run) | Remote/prod |
|---|---|---|---|
| 0014–0015 | Base care + routines | Assumed present | Prior deploy |
| 0016 | Audit + meal/set projections | **Applied local** | Needs approval if not remote |
| 0017 | Dose slot guard | **Applied local** | Needs approval if not remote |
| 0018 | Reminder weekdays | **Applied local** | Needs approval if not remote |
| 0019 | Appointment audit | **Applied local** | Needs approval if not remote |

First Playwright run failed with `no such table: care_audit_events` and `no column named weekdays` until local migrations were applied. That is an environment gap, not an API logic failure.

## Suite result

**228/228** API tests passed (`apps/api` Vitest, 17 files).

## Calculation checks (code + tests)

- Water daily totals / distribution: shared + route math; insights tests.
- Meal `mealTotals` scaling: workflow tests + browser meal portions.
- Sleep overnight duration: DST-aware server path; rejects invalid spans.
- Medicine inventory = stock − completed dose amounts; audit retained.
- Habit `scheduledCareStreak` / weekday expansion: regressions SC-22.
- Study: care writes of `study` rejected; summary pulls Daily Log.

## Ownership / isolation

Covered by existing ownership and Self-Care tests (synthetic users). No production data used.
