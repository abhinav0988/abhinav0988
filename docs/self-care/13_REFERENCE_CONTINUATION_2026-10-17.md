# Reference implementation continuation — 2026-10-17

Status: PARTIAL. This is an implementation and validation checkpoint, not a complete 128-flow acceptance certificate. The authoritative per-row mapping is `acceptance/128-flows.json`; `acceptance/128-CHECKLIST.md` provides the same 128 open gates for review.

## Implemented in this continuation

- Reference-informed web secondary screens: records grouped by saved date; library cards show medicine inventory, book page progress, meal macros, exercise/set summaries, health/vaccine details, private attachment previews and skincare expiry. Empty screens continue to show no invented records.
- Ordered skincare routine steps on web and native: saved product references, quantities, move-up/remove controls and completion. The shared workflow computes logged steps from completed products; the API rejects duplicate, malformed, cross-module and foreign-account product references. Product expiry dates are validated.
- Vaccination records on both clients: vaccine, dose number, administered date, next dose date and reaction notes. Invalid/reversed dates are rejected. No clinical recommendation or inferred measurement is generated.
- Appointment history: database triggers retain before/after dates, times, status, notes and details for rescheduling/cancellation/deletion. Follow-up links validate the previous appointment against the signed-in account. Both clients expose follow-up creation and change history.
- Medicine inventory adjustment on both clients: signed adjustment, required reason, version check and atomic immutable audit snapshot. Refills preserve dose history. Generic dose correction policy remains a separate pending gate.
- Fixed weekly habit expansion: explicit selected weekdays take precedence over the original weekly anchor weekday.
- Web detail sheet reads refreshed entry data after mutations, so server-owned timer changes update the surrounding amount/status display.
- Android QA driver supports a separate evidence output directory, fresh notification navigation and retries during transient hierarchy transitions. Driver failures are retained as attempts, not hidden or converted to product passes.

## Inventory rows advanced

Medicine: medicine-04, medicine-08, medicine-10 (detail, inventory, audit). Skincare: skincare-02 through skincare-07 (routine/product/usage flows). Health: health-02 through health-04 and health-11 (records and vaccination). Appointments: appointments-03 through appointments-06 and appointments-08 (create/detail/reschedule/history/follow-up). Habits: habits-09 (selected weekdays). Web list/history/library flows across the other modules also use the new record presentation. These are implementation increments, not fully accepted rows.

## Inventory measurements

All 128 original rows are preserved. Their implementation status is PARTIAL; fully certified rows remain 0, pending acceptance rows remain 128. These numbers do not describe how much existing functionality works. A row requires all its backend, web, native, CRUD, integration, visual and persistence criteria before acceptance.

Implementation completion, tested scenario coverage, visual comparison, cross-platform parity and final certification are recorded separately. No aggregate completion percentage is asserted.

## Verification

See `evidence/2026-10-17/summary.json` and individual command logs for final results. API tests include shared schema normalization and validation in isolated workerd/D1. Unit tests do not substitute for emulator interactions. API-only setup and persistence queries support UI tests but do not establish UI parity by themselves.

The first browser regression attempt was blocked by the Chromium sandbox; a separate permitted run used the local servers. A reused synthetic account then exposed non-unique test fixtures/selectors. A fresh-account regression run is recorded separately. Historical evidence is preserved; its counts are not silently inherited by this continuation.

Android ran on NovaPlay_API35, an emulator. No physical device is connected. Current-source happy-path evidence includes sign-in, quick-water persistence, restart persistence, Android editing of a web-created record, permission-allowed UI and actual OS notification delivery. Permission denial and app guidance were observed separately. All ten basic log CRUD round trips completed: rendered web create/reload, native read/edit, rendered web read/delete and native deletion read after restart. These do not certify library or specialized workflows. The workout set was completed on Android, persisted through app restart and undone through a manual UI tap verified against saved state; automated post-restart locator attempts failed and remain in the evidence. This is labelled PASS_WITH_MANUAL_UI_ASSISTANCE, not an unattended driver pass. Complete daily/weekday recurrence, snooze, edits/cancellation, foreground/background, reboot, quiet-hours/timezone/DST, duplicate delivery and notification-tap navigation still require scenario-by-scenario OS acceptance.

## Remaining implementation and unresolved issues

- Full dedicated design/control coverage and native presentation across all 128 rows.
- Complete medicine correction-reason policy and legacy duplicate reconciliation.
- Meal planning, known-source conversions, macro-goal settings and nutrition provider integration.
- Full exercise progression, personal records and body-measurement reports.
- Reusable composed skincare routine scheduling, complete product/photo lifecycle and native visual acceptance.
- Full condition/allergy/vaccination dedicated views and private-file device cases.
- Exhaustive appointment follow-up/reschedule/cancel UI and cross-device acceptance.
- Full Schedule subview, Targets/Goals and gym-task integration with stable source IDs and deduplicated completion.
- Legacy care Study/data reconciliation without duplicating canonical Study Plan or Daily Log.
- Exhaustive reminder OS matrix and bidirectional parity, errors, rapid taps, timezone and restart coverage.

## Dependencies and migration status

All 15 supplied PNGs are located in `progressDesign/` and were visually surveyed. No missing reference-image blocker remains. Exact visual matching has not been certified.

External dependencies: nutrition search/scan provider is not configured; a physical Android device is not connected. External appointment booking is unsupported. These do not excuse unfinished local features.

Migrations 0016–0018 were inspected and retained. New additive migration 0019 adds appointment audit triggers. All migrations through 0019 were applied only to disposable `/tmp/progressstack-self-care-qa-current` and isolated tests. Persistent development/production rollout still requires approval. No deployment, commit or push was performed.

Production readiness: NOT READY for the requested complete Self-Care release. Passing suites support the implemented increment; they do not certify all 128 rows.
