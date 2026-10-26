# Reports cross-platform QA

Verification: 22–23 October 2026 (Asia/Riyadh). Local synthetic accounts; no deployment, commit, push or persistent migrations.

The actual browser and emulator use the same populated synthetic account, canonical source IDs and custom range 2026-10-16 through 2026-10-22. Source seeding uses the authenticated browser test API context; source forms/checklist are used for the recorded native creations and web edits/completion. This distinction is intentional and is not described as testing every source module's entire editor.

1. PASS — canonical water created in browser test context, then observed as 0.25 L/day on native across seven days. Later a real web water-form edit to 3500 ml yields 0.5 L/day on native.
2. PASS — completed 35-minute workout created through the native Log Workout screen; both Reports show 80 total training minutes including the existing 45-minute fixture.
3. PASS — habit completed through the actual web checklist on 21 October; native Habits report's completed count matches the canonical response.
4. PASS — sleep saved through the native Log Sleep form; browser Sleep report confirms two recorded entries and the corresponding average.
5. PASS for Reports parity — canonical appointment seeded through the browser API context appears in web/native appointment totals; the source module's full appointment creation form was not rerun here.
6. PASS — one canonical Daily Log study session contributes exactly 90 minutes on web/native, with no mirrored Study or Schedule time added.
7. PASS — one canonical Reading session contributes 30 minutes / 12 recorded pages on both reports. Full Reading source editor is outside this report-specific rerun.
8. PASS — recorded Health vitals plus explicit Fitness body-composition data appear in both clients with units and selected-range statistics.
9. PASS — source water edited through the actual web form; report recalculation observed on Android.
10. PASS — synthetic food source deleted through the authenticated test API; both reports remove its recorded 650 kcal. Deletion is not claimed as a new report-side edit control.
11. PASS — same native custom dates selected through the platform date picker, matching the browser's explicit range and values.
12. PASS — browser download and Android system-share CSV files contain selected dates, timezone, units and the expected canonical Study source/duration.
13. PASS — native force-stop/restart retains its custom range and report value. Rolling preset restoration also has a component regression against an intentionally stale stored date.
14. PASS for web/D1 and native components — real empty-account web capture, native empty capture and mocked error handling are recorded. The native empty/restore sequence's final status is in android-empty-results.json; failed attempts remain separate evidence. Live emulator network-loss injection is NOT TESTED.
15. PASS for backend isolation — a second D1 account cannot see the populated account's records. Actual native account switching has its own stage result; do not substitute a mocked test for that result.

The source edit/delete/completion operations reuse canonical records. No independent report records, financial tracker, medicine-to-habit completion or Schedule projection copies were created. CSV verification is source/metric based, not naive addition of heterogeneous units.

Screenshots and per-stage JSON live in `design/evidence/reports`; current-run manifest hashes tie the results to source versions. Exact visual parity and every physical-device configuration remain outside the verified matrix.
