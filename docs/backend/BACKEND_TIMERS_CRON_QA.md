# Backend Timers & Cron QA

Generated: `2026-10-27T11:09:16Z`

## Cron
- Trigger: `*/5 * * * *`
- Entry: `scheduled.ts` → `runScheduled`
- Every tick: task start reminders, self-care reminders, quiet-hours delivery filter
- Hourly (UTC minute < 5): care routines, recurrences, missed-task reschedule, schedule reminders, interview/follow-up/target notifications

| Check | Result |
|---|---|
| Interview reminder idempotent | PASS (n=1 after double tick) |
| Quiet hours / digest window | PASS (release-final / qa-master) |
| Study timer pause/resume/version | PASS (study-parity) |
| Fitness/reading session timers | PASS (gym/reading parity + care-workflows) |
| Production notifications | NOT triggered (local only) |
