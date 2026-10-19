# Pending work — validated continuation

Status: PARTIAL. None of the 128 feature/screen-flow rows has complete reference + web + Android acceptance evidence. This means 0 fully certified rows, not zero implemented functionality.

1. Overview: category-specific reference illustrations, upcoming reminder summaries, schedule-aware completion/streak presentation and full dashboard controls.
2. Medicine: complete dedicated inventory/refill/correction/schedule UX, explicit inventory adjustments, immutable correction reason policy, migration/legacy-duplicate reconciliation and full native slot flows.
3. Water: dedicated history/settings/report layouts, all date/filter/goal/chart/error controls and complete deletion parity.
4. Food: meal planning, explicit known-source serving conversion UX, macro-goal settings, dedicated report/details parity. Food search/scan provider remains absent; manual source-labelled nutrition stays supported.
5. Fitness: exercise detail/library progression, per-set/rest timer UX, personal records/body-measurement reporting, existing gym task references and full native persisted lifecycle.
6. Skincare: composed routines with product order/quantity, full usage/progress/photo flows and dedicated reminders.
7. Sleep: detailed settings/insights/history layouts, explicit dated timezone/DST duration semantics; never infer sleep stages or sensor measurements.
8. Reading: full book queue/progress/note/highlight/bookmark layouts and native timed-session acceptance.
9. Study: keep canonical Study Plan/Daily Log; review recoverable legacy care study rows; verify every linked learning flow without duplicate sessions.
10. Health: dedicated vitals/condition/allergy/vaccination/report and private-file workflows with complete device tests.
11. Appointments: dedicated calendar/follow-up/reschedule/history flows; external booking is unsupported.
12. Habits/reminders: schedule-aware streaks, delivery history/missed semantics and all native permission/snooze/tap/update/cancel/reboot/background cases. Selected weekdays now exist.
13. Reports: all category-specific metrics/date ranges/exports, canonical productivity dedupe, chart totals and Android parity.

Cross-cutting: link applicable existing Targets/Goals/tasks; reconcile gym tasks; finish all Schedule subviews; test 10 modules' full web-create/native-edit/web-delete matrix; every rendered interaction, timezone/DST, failed requests/retry, rapid taps, light/dark and persistence. Supplied Self-Care reference images were not found in the inspected workspace; their location was requested. Exact visual parity cannot be certified without them. Physical-device testing is BLOCKED; emulator testing is available and has begun.

No production data touched. Migration rollout, deployment, commit and push still require approval; only disposable QA schema setup was performed.

Reference update: the user identified `progressDesign/`. All 15 local PNGs are available; the previous missing-reference blocker is resolved. `acceptance/128-flows.json` maps every inventory row to its reference and acceptance criteria. Visual parity remains unverified until the implementation is compared.

## Reference-driven continuation checkpoint

Reference location is resolved. Web category dashboards and live insights are implemented as a reviewable increment; detailed module screens, native dedicated presentation, all 128 flow criteria, complete platform round trips, notification matrix and physical-device validation remain pending. Do not replace these with an aggregate test pass count.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.
