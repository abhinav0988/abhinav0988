# Appointments Android QA

Verification: 22 October 2026. Local synthetic @example.test account only. No production writes, deployment, commit, push or persistent migration performed. Existing uncommitted implementation preserved.

PASS — actual NovaPlay_API35 emulator, installed com.progressstack.app debug application using current Metro bundle. Browser-created synthetic account login; source appointment read; all eight dedicated screens captured; actual provider/title edit through date/time save; same source reloaded after force-stop/restart. Native edit independently read on web. See android-login-results.json, android-capture-results.json and android-edit-results.json.

PASS — full component suite: 24 suites / 409 tests. Three appointment-specific tests cover missing-ID recovery, custom-category manual creation, and editing/rescheduling a server record with server-only fields stripped while retaining optimistic version. Unit tests are not evidence of OS delivery.

PASS — type checks, repository lint and Expo lint. The emulator initially loaded slowly and presented an unresponsive-app dialog; after current Metro compilation/restart native screens worked. Real Edit/Reschedule crash reproduced and fixed: strict input validation rejected id/userId/createdAt/updatedAt. Failed screenshots retained for traceability.

OS notification and cancellation results will be appended after actual device checks. Remaining native cases: exhaustive date/search/history controls, stale/concurrent update UI, notification snooze/tap navigation, quiet-hours and timezone transitions, cancellation of already-registered future OS alarms and reboot persistence are NOT TESTED unless explicitly recorded below.

## Actual notification delivery — PASS after fix

Permission grant initially left no OS alarm registered when the query plan remained unchanged. Fixed requestCareNotificationPermission to fetch and explicitly synchronize the plan after permission is granted. New regression test verifies registration independently of query data identity. Full native suite now 409/409.

Actual Android alarm service showed the scheduled appointment occurrence. The emulator then delivered exactly one matching active notification while the app was backgrounded. Evidence: ../design/evidence/appointments/android-notification-prepare-results.json, android-notification-check-results.json, android-os-notification-record.txt, android-notification-permission.png and android-notification-delivered.png. Android alarms are inexact; this is evidence of observed delivery, not an exact-time guarantee. Earlier failed notification-check screenshot retained.

PASS — three repeated real Android Save taps create exactly one canonical custom-category visit. Evidence: android-rapid-save-results.json and android-rapid-save.png.

PASS — actual native Cancel Appointment action displayed confirmation; confirmed cancellation persisted and removed all source reminders. Evidence: android-cancel-results.json and android-cancelled.png. Backend plan removal verified. Removal of already-registered future alarms on the OS was not separately asserted.
