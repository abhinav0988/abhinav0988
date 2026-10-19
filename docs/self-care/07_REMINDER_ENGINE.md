# Reminder engine

PARTIAL: Cloudflare scheduler creates timezone-aware in-app notifications for once/daily/weekly rules, with unique dedupe keys and account delivery windows. Source: apps/api/src/lib/selfCareReminders.ts and scheduled.ts.

Pending: selected weekdays, snooze, explicit delivery history, missed reminders, direct dose links and Android delivery. Expo notifications is installed but no native Self-Care delivery is verified. Exact-time OS delivery must not be guaranteed. Test DST gaps/folds and timezone edits before PASS.

## Continuation implementation

Android implementation is present in `apps/mobile/src/features/selfCare/notifications.ts`: opt-in permission/channel, serialized reconciliation, stable alarm identifiers, removal of obsolete alarms, response links, snooze action, refresh on foreground and logout cleanup. Plans cover seven days and at most 64 events; refresh requires opening the app. No claim of guaranteed delivery or unlimited background refresh.

Both backend inbox and device plans support selected weekdays. Snooze updates one owned one-time rule. Quiet-hour-adjusted instants are part of alarm identifiers, fixing stale alarms after preference changes. API and native component checks cover these mechanisms; emulator delivery results are reported independently. Full denial/settings recovery, snooze/tap, recurrence edits, reboot/background/DST and delivery-history acceptance remain open.

Late-delivery behavior: the device plan includes a one-hour grace window and the previous day when needed for quiet-hour deferral. Already-due alarms are not newly scheduled by the client, but existing valid alarms are retained so foreground polling does not preempt inexact OS delivery. Delivery beyond this window remains unguaranteed.

## Reference-driven continuation checkpoint

Dashboard reminder cards open the owned reminder editor and display enabled state, time and timezone. The new insights API does not change alarm scheduling. Existing native delivery evidence remains historical until the current emulator regression completes; device delivery is never guaranteed.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.

Current-source API35 emulator evidence observed permission denial with native guidance, permission allowed and one actual scheduled OS delivery. The complete OS matrix is in evidence/2026-10-17/notification-matrix.json; unexecuted recurrence, snooze, reboot, quiet-hour/timezone/DST and tap-navigation cases remain unaccepted.
