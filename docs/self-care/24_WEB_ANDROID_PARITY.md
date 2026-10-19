# Web ↔ Android parity — 2026-10-19

## Shared contract

Both clients use `/api/self-care/*`, shared Zod schemas, and the same D1 tables. Type-level parity is strong.

## Executed this run

| Direction | Result |
|---|---|
| Web multi-module create (`self-care-parity`) | PASS |
| Web verify of native edits | SKIPPED — Android edit step not run |
| Web delete parity fixture | SKIPPED with above |

## Code-level parity gaps (confirmed)

| Area | Web | Android | Status |
|---|---|---|---|
| Medicine detail tabs | Overview/Schedule/History/Inventory | Flat detail + WorkflowDetail | PARTIAL |
| Habit week dots | 31-day calendar fetch (fixed) | Premium list only | PARTIAL |
| Reminder deep link `?view=reminders` | N/A sheet | Fixed for Water/Medicine/Food | FIXED (code) |
| History when period=Today | Expands to 30d | Fixed for Water/Medicine/Food | FIXED (code) |
| Timed session toggle | Disabled when active | Guarded (no-op) | FIXED (code) |
| Study open | study-plan / daily-log by kind | Aligned edit redirect | FIXED (code) |
| OS notifications | Inbox only | Device plan + permission | Intentional asymmetry |

## Verdict

**PARTIAL.** API parity holds. Full create→native-edit→web-delete matrix **not re-certified** without emulator.
