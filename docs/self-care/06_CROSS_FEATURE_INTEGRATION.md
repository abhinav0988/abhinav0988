# Cross-feature integration

Existing Study Plan uses study_topics plus daily_logs; study stats include milestones, tasks and preference goal. Existing My Schedule already has tasks, recurring rules and timer tracking. Reuse these rather than copying records.

Pending: read-model union of care scheduled occurrences into schedule/calendar with source-qualified IDs and source links, Targets linkage and deduplicated productivity metrics. Medicine actions must open their dose rather than mark a generic task completed. Legacy care study rows must remain recoverable pending reconciliation.

## Implemented continuation projection

My Schedule's overview timeline and the unified Calendar now read existing care logs and link to their source details on both clients. IDs are qualified `self-care:<entryId>`. The API derives overdue from the account wall clock without changing saved completion state. Completed/skipped/cancelled source state remains authoritative; care events never become task rows. Canonical Study remains excluded from the care projection.

API tests cover account isolation, source completion reflected by Calendar and rejection of task actions on a care ID. A browser workout test follows its Schedule link back to persisted details. Targets/Goals linkage, existing gym-task reconciliation, all Schedule calendar subviews, snooze/reschedule history and deduplicated productivity reporting remain pending.

## Reference-driven continuation checkpoint

New dashboards use the existing source entry IDs, timer actions and canonical Study redirect. They create no task, study-session or goal copies. Existing source-linked Schedule/Calendar behavior remains the basis; every module round trip and Tasks/Goals acceptance is still required.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.

The dated continuation completed ten basic web-create/native-read-edit/web-read-delete/native-deletion checks. This verifies shared log persistence, not exhaustive Schedule, Targets, Goals, aggregate totals or reverse-direction parity. Those acceptance gates remain open.
