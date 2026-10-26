# Habits backend QA

Verification: 22 October 2026 (Asia/Riyadh). Local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations. Existing unrelated work was preserved.

PASS — full local Workers/D1 suite: 27 files, 294 tests after the backend corrections. Focused Habits suite: 12 tests. These execute migrations only in disposable test D1, not the persistent application database.

Covered: stable habit creation/occurrence IDs, repeated completion/undo, ownership, stale-version rejection, history retention on pause/delete, canonical source reminders, activate/deactivate/reactivate, snooze removal on schedule changes, preferences and review-prompt rules, skip metadata, custom-weekday and paused-day calculations.

New regressions prove that a skipped occurrence is absent from both native plans and the server inbox, the next scheduled day still produces exactly one inbox notification, and changing reminder recurrence preserves past habit misses/original start date. Delivery logs are never used as completion logs.

The seven-day device plan has a 64-item cap and a late-delivery grace period. Server-generated preferences/plans are not OS delivery evidence. Generic reminder and source-habit updates still span existing service steps; exhaustive simultaneous cross-resource transactions/recovery are NOT TESTED. No persistent migration was applied.

Source: `apps/api/test/habits-parity.test.ts`. Full output: `design/evidence/habits/current-backend-regression.log`.
