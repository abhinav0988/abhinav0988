# Habits Android QA

Verification: 22 October 2026 (Asia/Riyadh). Local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations. Existing unrelated work was preserved.

PASS — complete native suite: 25 files, 434 tests. Focused Habits/notification suite: 16 tests. Includes stale-form drafts, canonical save, rejected toggles, metadata retry identity, denied permission, schedule/cancel failures, queue serialization, restart registrations and elapsed-grace-period counts. OS failures are mocked in these tests.

Actual emulator: NovaPlay_API35, existing ProgressStack Android development build with current Metro JavaScript. Native create/edit/complete/undo, disable/activate, repeat snooze, skip, permission and restart/deletion results are individually recorded by stage; only freshly timestamped results in the current manifest count for this run.

The first live-hierarchy login reader failed; standard UI hierarchy succeeded. Notification preparation initially missed an offscreen confirmation; the QA script now scrolls to it. Tap initially resumed Settings while Metro was disconnected; the emulator's bundle host was corrected through its developer menu and tap passed with the current bundle. Failure screenshots are retained. A timestamp-only restart assertion initially included another synthetic rule at the same times; recurrence was moved to a distinct time before retesting.

All eight screens are captured in `design/evidence/habits/android-*.png`. Final captures must follow current bundle loading. Visual status PARTIAL: accessible native spacing, picker behavior, headers and simplified chart differ from the board. Full reboot, physical devices, exhaustive Doze, offline/concurrent native switching, and timezone transitions are NOT TESTED.
