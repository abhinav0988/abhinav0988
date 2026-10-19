# API contracts

Current authenticated contracts: GET /api/self-care/summary?from&to (maximum 366 days), CRUD /api/self-care/entries, PUT /api/self-care/goals/:module, CRUD /api/self-care/reminders. Existing /api/study-topics, /api/daily-logs, /api/schedule and /api/targets remain canonical.

Current entry CRUD is not sufficient for atomic workout sets, immutable medication audit or meal serving conversions. Those contracts are NOT IMPLEMENTED. All future write contracts require shared Zod validation, owner-scoped reads, stable operation identifiers and consistent errors. Files use existing owner-private /api/uploads and /api/files routes.

GET /api/self-care/water/insights?from&to now returns totalMl, averageMl, goalMl, daysAtGoal, days, bestDayMl and time-of-day distribution. Completed water logs only; empty dates count in the daily average. Study summary totals now use canonical daily_logs; generic Study entry and goal writes return a validation error directing callers to existing Study APIs.

## Implemented and tested continuation contracts

- POST `/api/self-care/records`: shared entry validation plus account-scoped stable operation ID; identical concurrent retries return one record; conflicting reuse returns 409. Both clients use this for creates.
- GET `/api/self-care/entries/:id/audit`: account-private medicine history survives source deletion.
- POST `/api/self-care/entries/:id/workout-action` and `/session-action`: start/pause/resume/complete/cancel with `version = updatedAt`; conflicting versions return 409. Fitness/reading elapsed milliseconds are server controlled and cannot be cleared or forged through CRUD.
- GET `/api/self-care/notification-plan`: next seven days, maximum 64 events; quiet-hour-adjusted UTC instants are included in identifiers so preference changes replace alarms.
- POST `/api/self-care/reminders/:id/snooze`: 1–1440 minutes; one stable owned snooze record.
- Reminder CRUD accepts optional `weekdays`, comma-separated 0–6. Blank uses the existing repeat rule; selected days override the weekly anchor for recurring rules.
- GET `/api/schedule/items` adds a separate `care` array with source-qualified IDs, links and derived overdue state. GET `/api/calendar` includes `self_care` items linking to the same records. Ordinary task completion cannot complete a medicine record.

The previous statement that meal/set storage and medication audit were unimplemented is superseded by tested draft 0016 code. Complete clinical/product-specific acceptance and every UI interaction are still pending.

## Reference-driven continuation checkpoint

GET `/api/self-care/insights?from&to` validates at most 366 real calendar dates and returns module status totals, explicit latest measurements with period statistics, library counts, category aggregates and scheduled habit streaks. No measurements or health scores are inferred. Authentication, empty data, totals, ownership and streak behavior have test coverage in `care-insights.test.ts`.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.

POST /self-care/entries/:id/inventory-action accepts {delta, reason, version}: a finite nonzero signed delta within ±100000, a trimmed reason of 1–500 characters and the observed updatedAt version. It requires an owned medicine library item, bounds total supplied stock to 0–100000, records the existing immutable medicine audit, and returns 409 for a stale version. Skincare routine product references and appointment follow-up references are owner/module validated. Appointment audit uses the existing GET /entries/:id/audit contract.
