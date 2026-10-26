# Appointments integration QA

Verification: 22 October 2026. Local synthetic @example.test account only. No production writes, deployment, commit, push or persistent migration performed. Existing uncommitted implementation preserved.

PASS — web form → Android source read; Android title edit → independent web read; native restart → same persisted source; web reschedule → original schedule ID exactly once and changed reminder plan; completion → Health Records canonical appointment; custom category display from canonical data; timezone-aware ordering and DST validation; repeated API operation returns one row; stale version rejects update; failed browser request recovers.

PARTIAL — Calendar/My Schedule integration: schedule API source identity/date/dedup verified with actual D1 and browser driver; Calendar UI interaction after reschedule NOT TESTED. Self-Care overview upcoming source display not separately exercised. PASS — Android reminder offset toggle persisted and browser displayed matching checked/unchecked states. Native reschedule picker interaction and native concurrent rejection NOT TESTED. Native cancellation evidence is recorded in Android QA.

NOT TESTED — exhaustive timezone transitions on running OS; all 14 scenarios with UI assertions on both platforms. No unsupported medical booking service is represented as integrated.

PASS — actual Android cancellation independently read on web; matching source reminders absent. Evidence: web-verify-cancel-results.json and web-native-cancel.png.
