# Cross-feature integration QA — 2026-10-19

| Integration | Status | Evidence |
|---|---|---|
| Overview → modules | PARTIAL | Nav links + Playwright route matrix |
| Self-Care → Schedule | PARTIAL | Workout lifecycle opens schedule source (browser PASS) |
| Self-Care → Calendar | PARTIAL | Appointment calendar filter PASS; Targets still pending |
| Self-Care → Tasks / gym tasks | NOT IMPLEMENTED / PENDING | Prior pending list |
| Self-Care → Targets/Goals | PENDING | Open |
| Self-Care → Reports | PARTIAL | Reports switch + CSV export PASS |
| Study → Study Plan / Daily Log | PASS redirect | No care Study writes |
| Medicine dose vs inventory | PASS | Separate audit + inventory-action |
| Habit → streaks | PARTIAL | Insights streaks + week dots (31d fetch) |
| Appointment follow-up | PASS | Browser reference-flow |

## Double-count checks

- Study excluded from care entry writes.
- Medicine inventory uses stock − doses, not double-counting timeline amounts into stock.
- Session completion uses server elapsed minutes (stale version rejected).
