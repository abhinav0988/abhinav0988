# Habits final acceptance

Verification: 22 October 2026 (Asia/Riyadh). Local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

**Overall: PARTIAL — full module completion is not declared.** The web dashboard and eight dedicated Android layouts exist and the critical tested reminder lifecycle is verified against canonical D1 state, the browser, native registrations, AlarmManager and real background OS delivery. Exact visual parity and the exhaustive requested matrix remain open.

## Verified changes

- Server inbox delivery now respects skipped habit-reminder occurrences, matching the native plan; the next scheduled day still delivers exactly once.
- Habit-owned reminders now offer daily/weekly recurrence only; the backend rejects unsupported one-time recurrence before it can corrupt the habit definition. Standalone reminders still support one-time schedules.
- Editing recurrence through a habit-owned reminder preserves past schedule history and the original habit start date.
- Android scheduling counts exclude elapsed occurrences that were never registered, and scheduling/cancellation errors clear obsolete success counts and timestamps.
- Native home has a floating Add Habit action, gesture-safe bottom navigation and an honest 0% ring. Web cards are denser, custom names are selectable on web, and custom category counts match native.
- Browser regression selectors identify canonical reminder IDs, so a snoozed child with the same title cannot be edited accidentally by the QA script.

## Independently verified gates

- Backend persistence: PASS — 27 test files / 294 tests, including 12 focused Habits tests using disposable D1.
- Native component regression: PASS — 25 files / 434 tests; focused Habits/notification tests 16/16.
- Browser lifecycle: PASS — 3/3 (repeated toggles, rejected save, concurrent editor conflict).
- Existing Self-Care browser rerun: PASS for 6 executed tests; 1 conditional native follow-up SKIPPED.
- Reminder activate/deactivate/reactivate: PASS for the recorded canonical-rule and native pending-identity scenarios.
- Snooze/skip/schedule changes/delete: PASS for the fresh native stages and associated API assertions.
- OS background delivery: PASS for the tested occurrence, observed once in the active NotificationRecord and shade.
- Notification tap: PASS after emulator bundle-host correction; the earlier failure is retained.
- App restart: PASS for actual AlarmManager restoration at distinct source times. Full OS reboot NOT TESTED.
- Notification permission revoked/restored: PASS on the emulator, with saved preference distinct from delivery status.
- Schedule-aware streak/missed math: PASS for the tested custom-weekday, paused-day and historical recurrence cases.
- All workspace typechecks, repository lint, Expo lint and production web build: PASS. No deployment occurred.

## Nine reference layouts

Web dashboard, native Home, Add/Edit Habit, Habit Details, Reminders List, Reminder Details, Calendar, Insights and Settings are implemented and captured. Visual status for all nine is PARTIAL: shared icons/colors, cards, ring, calendar dots and original desk artwork are present; existing app chrome, accessible native spacing, chart detail and artwork do not establish exact reference fidelity. See `../design/HABITS_REFERENCE_GAP_MATRIX.md` for per-screen functionality, assets, gaps and tests.

## Remaining acceptance gaps

- Measured visual comparison, board-level artwork/chart refinement and exact spacing/type parity.
- Every native calendar/settings/insights interaction, category rename/removal semantics, and screenshot evidence of every loading/empty/error state.
- Live concurrent web/native edits, rapid emulator toggles, emulator offline transitions and real OS scheduling/cancellation-failure injection. Browser/API or mocked tests are not substituted for these OS cases.
- Physical devices, all Doze/battery restrictions, full reboot, DST/timezone changes and exact midnight rollover.
- Every cross-module linked behavior and every notification-shade action. A Medicine dose is not independently marked as a habit by this work.

The Android local plan is seven days and capped at 64 items. Delivery is inexact and requires permission. Remote changes take effect on the device after synchronization; a disconnected/background device cannot be assumed to have canceled alarms. Sound remains managed by Android's channel settings; the daily summary is a scheduled review prompt opening live insights.

## Evidence and failed attempts

Current logs, screenshots, stage results, source hashes and timestamps are listed in `../design/evidence/habits/current-run-manifest.json`. Historical artifacts outside the current manifest are not fresh evidence. Initial failures included stale generic-editor expectations, immediate-checkbox test semantics, duplicate-title QA selection, offscreen permission confirmation, disconnected Metro and timestamp-only alarm correlation. Corrections and reruns are recorded in the individual reports. Authentication throttling stopped repeated QA session creation; the final screenshot pass uses the existing native session instead of weakening protections.

No production writes, persistent migrations, deployment, commit or push were performed. Existing unrelated uncommitted work was retained.
