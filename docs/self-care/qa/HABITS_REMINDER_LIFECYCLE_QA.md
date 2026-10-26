# Habits reminder lifecycle QA

Verification: 22 October 2026 (Asia/Riyadh). Local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

PASS — canonical create/edit/enable/disable/reactivate, stale versions, ownership, idempotent creation, snooze cleanup, metadata and source synchronization execute against disposable real D1. The backend suite passes 294 tests including 12 Habits cases.

PASS — web disable followed by Android synchronization removes matching source registrations. Native activation persists the enabled preference and registers exactly the future canonical IDs. Recurrence/time edits replace the old IDs. Repeated snooze produces one child rule and one corresponding pending registration. Native skip removes the next occurrence without adding/changing completion logs. Native confirmed deletion removes the backend rule and matching source/snooze registrations.

PASS — actual background delivery was observed once for the tested occurrence ID in Android's active NotificationRecord and notification shade. This evidence is independent of server enabled state and Expo's stored pending IDs. Notification tap passed on the current bundle after correcting the emulator's disconnected Metro bundle location; the initial failure remains documented.

PASS — actual app force-stop/restart restores AlarmManager registrations at the source's distinct scheduled instants, one per expected future occurrence. An initial timestamp-only assertion also counted an independent synthetic rule using the same times. The distinct-time rerun passed. This does not establish full OS reboot behavior.

PASS — revoking POST_NOTIFICATIONS keeps the canonical enabled preference while displaying blocked-delivery status; the actual native permission action restores scheduling. Notification registration/cancellation failure and recovery, queue serialization, stale-account rejection, and rejected toggles pass mocked component tests. New count tests exclude elapsed unregistered grace rows and clear obsolete success counts after an error.

PASS — the in-app server delivery pipeline now honors the same persisted skip as the device plan. The next scheduled day still generates one notification and retries remain deduplicated. Changing a habit-owned reminder's recurrence preserves earlier habit schedule history and start date.

PARTIAL — rapid ON/OFF/ON and concurrent edits have real browser/API evidence plus mocked native queue/form evidence. Simultaneous live web/native edits and rapid emulator switching are NOT TESTED. Offline UI toggles use a synthetic rejected request; real emulator network loss and real OS cancellation-error injection are NOT TESTED.

NOT TESTED — every Doze/battery mode, physical devices, complete reboot, DST and timezone transitions, precise midnight rollover, and every notification action (including notification-shade snooze). Background changes cannot cancel already registered alarms on a disconnected device until it synchronizes. Scheduling is inexact, the local plan covers seven days with a 64-item cap, and a running server cannot prove OS delivery from a saved preference.

Evidence: current-run manifest, `android-*-results.json`, `android-*-pending-identifiers.json`, `android-os-notification-record.txt`, `android-restart-alarm-records.txt`, `current-browser-lifecycle.log`, and current backend/native logs. Only files freshly timestamped in the manifest count for this run.
