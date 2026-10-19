# Database design

Existing care_entries, care_goals and care_reminders are introduced by draft migrations 0014 and 0015. These supported the earlier generic core and were applied locally before the new master request. They are not deployed.

Reuse study_topics, study_milestones, daily_logs, tasks, targets, calendar_events, notifications, user_preferences and R2 uploads. Study summaries must derive from daily_logs and its existing preference goal.

Planned normalized child entities: meal_items with explicit serving units and source nutrition; workout_exercises and workout_sets with unique client operation IDs; medicine_dose_events and inventory adjustments with append-only correction references; reading_notes with note/highlight/bookmark kind; reminder deliveries referencing existing notifications. Add indexes on user/date, parent/order and unique operation IDs. Multi-record writes use D1 batch atomicity.

No new migration applied in this audit. Existing generic study rows need a separately reviewed reconciliation policy; never silently delete or double-count them.

## Validated continuation storage

Draft 0016 already existed at continuation start. Its medicine audit triggers and atomic meal-item/workout-set projections are now exercised against actual isolated D1, including replacement, deletion, correction and owner isolation. JSON entry details remain the canonical write input; child tables are projections, not separate write authorities.

Draft 0017 adds account/parent/date/time medicine-slot guards without deleting legacy duplicates. A conflicting new dose returns 409. Completed-dose totals remain the inventory source; undo/correction recalculates remaining stock. Recurrence now keys medicine slots by time and avoids existing source slots.

Draft 0018 adds selected reminder weekdays with an empty-string compatibility default. Both delivery paths use the same weekday semantics. These migrations are tested locally, not approved/applied to the persistent development or production database. Legacy data reconciliation and a separately reviewed migration rollout remain pending.

## Reference-driven continuation checkpoint

The new insights route aggregates existing `care_entries` and library state using owner-scoped D1 queries and numeric JSON measurements. No extra table or migration was introduced for dashboards.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.

Migration 0019 adds appointment create/update/delete audit triggers to the existing care_audit_events table. Before/after appointment dates, times, statuses and notes remain available after deletion, scoped to the original owner. Structured skincare steps remain validated JSON in the source record; no persistent database rollout was performed.
