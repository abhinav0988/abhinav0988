# Reminder & notification QA — 2026-10-19

## In-app reminders

| Scenario | Platform | Result |
|---|---|---|
| Create reminder | Web | PASS (`self-care.spec`) after mig 0018 |
| Disable / persist across reload | Web | PASS |
| CRUD schemas + weekdays | API | PASS (suite) |
| Notification plan generation | API | Covered in suite / prior matrix |

## Android OS notifications

| Scenario | Result |
|---|---|
| Permission opt-in | NOT TESTED this run (emulator blocked) |
| Schedule / deliver | NOT TESTED |
| Snooze API | Code present; API tests only |
| Tap → module Remind tab | Code fix: Water/Medicine/Food honor `?view=reminders` — **device unverified** |
| Quiet hours / reboot / DST | NOT TESTED |

## Known intentional limits

- Web delivers to in-app inbox; OS push is Android-only.
- Full notification matrix from `evidence/2026-10-17/notification-matrix.json` is historical.

## Verdict

Reminder **data path** PASS under API + web smoke. **OS delivery acceptance** BLOCKED this session.
