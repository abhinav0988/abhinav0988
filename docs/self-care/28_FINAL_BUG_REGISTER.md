# Final bug register — audit 2026-10-19

Prior register (`09_BUG_REGISTER.md`) remains historical. New findings from this audit:

| ID | Module | Platform | Sev | Issue | Fix | Regression | Status |
|---|---|---|---|---|---|---|---|
| SC-A01 | Water/Medicine/Food | Android | P1 | Reminder deep link `?view=reminders` ignored | Seed view from `useLocalSearchParams` | Jest still PASS; emulator NOT TESTED | FIXED (code) |
| SC-A02 | Water/Medicine/Food | Android | P2 | History with period=Today only showed 1 day | Expand to 30 days like Premium/web | Code | FIXED (code) |
| SC-A03 | Habits | Web | P2 | Week/calendar dots used only current period rows | Fetch 31-day calendar logs | Playwright habits not dedicated; code | FIXED (code) |
| SC-A04 | Fitness/Reading | Android | P2 | Timeline toggle fired on active sessions | Guard when session/workout state set | Code | FIXED (code) |
| SC-A05 | Study | Android | P2 | Edit always redirected to daily-logs | Redirect by `kind` item→study / log→daily-logs | Code | FIXED (code) |
| SC-A06 | Deep links | Android | P3 | Non-reminder `view` dropped | Forward allowed views in `webLinkToHref` | Code | FIXED (code) |
| SC-A07 | Medicine | Web | P3 | History tab duplicated InventoryAdjustment | `WorkflowDetail mode="audit"`; e2e clicks History | Playwright medicine refill PASS | FIXED |
| SC-A08 | Medicine | API | P2 | Outcome overrode cancelled status | Skip outcome mapping when `status==='cancelled'` | API suite PASS | FIXED (code) |
| SC-A09 | Local QA env | All | P1 | Local D1 missing 0016–0019 → audit/reminders 500 | `pnpm db:migrate:local` | Playwright 12 PASS after | FIXED (env) |

## Open / unchanged from prior pending

- Targets / gym-task reconciliation.
- Food search/scan provider (NOT IMPLEMENTED).
- External appointment booking (NOT IMPLEMENTED).
- Full 128-flow visual+device certification.
- Android emulator re-run (BLOCKED).
- Remote migration approval if production missing 0016–0019.

## Severity triage this session

- P0 found: **0**
- P1 fixed: 2 (deep link, local schema)
- P2 fixed: 4
- P3 fixed: 2
