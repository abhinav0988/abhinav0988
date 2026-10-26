# Habits cross-platform QA

Verification: 22 October 2026 (Asia/Riyadh). Local synthetic `@example.test` accounts only. No deployment, commit, push or persistent migrations.

The website and emulator used one isolated local Habits account for the explicit round trip. Existing records and source-qualified IDs were reused; no medicine dose or unrelated feature was automatically treated as a completed habit.

1. PASS — browser creates habit; native login/checklist reads it.
2. PASS — native edits habit name; browser reads the edit.
3. PASS — native completes habit; browser and canonical log show completion.
4. PASS — web undo; native restart shows the same occurrence as planned.
5. PASS — web creates standalone reminder; native reads and operates on that rule.
6. PARTIAL — native activation persists enabled=true and matches pending native identities; a separate browser repaint assertion immediately after native activation was not recorded.
7. PASS — browser disable; native refresh cancels matching pending IDs.
8. PASS — native reactivation restores exactly one registration per future occurrence (a recurring rule has multiple future dates, not one alarm for the entire series).
9. PASS — browser edit time; native pending IDs match the replacement plan.
10. PASS — browser changes recurrence/weekdays; native reads the new rule/plan.
11. PASS — native delete confirms backend 404 and no matching source/snooze registration.
12. PASS — repeated native snooze produces one child row and one pending child notification.
13. PASS — app force-stop/restart restores actual AlarmManager registrations, distinct from Expo identifier storage.
14. PASS — actual permission revocation/restoration shows blocked status while preserving enabled preference.
15. PARTIAL — D1 tests prove scheduled misses/custom-weekday/paused-day streak calculations; exhaustive native historical corrections/timezone rollovers are not executed.
16. PARTIAL — real browser repeated toggle writes and mocked native serialization pass; rapid real-emulator switches NOT TESTED.
17. PARTIAL — real browser stale-editor conflict and native draft/version component tests pass; simultaneous live web/native source edits NOT TESTED.

Existing Self-Care regression rerun: 6 PASS, 1 SKIPPED (conditional native follow-up, not claimed as tested). Full native suite: 434 PASS. Full backend suite: 294 PASS. Dedicated browser lifecycle suite: 3 PASS.

My Schedule/Calendar use existing canonical sources and stable IDs. The general regression exercises source navigation and existing workflows; every Water/Medicine/Gym/Skincare/Reading/Sleep/Study cross-link combination is NOT TESTED. No exhaustive cross-module acceptance claim is made.
