# Test matrix

Prior baseline evidence: API self-care/account/ownership 32 tests; native screens/navigation 9 tests; browser 3 tests including auth setup. These results predate the new master audit and do not cover full requirements.

Current acceptance status: NOT TESTED until rerun per change.

Required: owner isolation, invalid quantities, serving conversions, midnight/DST, idempotency/concurrent writes, recurring edits, private uploads, all form actions, every route, all seven viewport widths, Android restart/background/permissions/offline/errors/light-dark, and ten cross-platform scenarios in the master request. Use isolated QA database and synthetic accounts only.

## Current audit validation

- PASS: 14 Self-Care API tests in isolated workerd D1, including canonical Study aggregation/write rejection and water distribution/empty-day averages.
- PASS: 3 native component tests, including quick water API writes, validation and server errors. These are not device tests.
- PASS: all workspace TypeScript checks, including final report-range additions.
- PASS: root ESLint and Expo lint.
- NOT TESTED: current browser visuals, cross-platform device synchronization, Android background/reminder delivery.
- BLOCKED for device testing: `adb devices` reports no connected device or emulator. Android SDK/adb is installed; emulator availability has not been audited.

## Continuation execution (supersedes baseline totals)

API: 217 passing tests in 16 files at the latest completed run, including 14 new workflow scenarios and 14 existing Self-Care scenarios. Mobile: 248 passing tests in 16 files, including five new notification reconciliation tests. Workspace typecheck, root lint, Expo lint and web build passed after the implementation changes. Reruns after later changes must be checked in the final evidence summary.

Focused browser run: 5 passing scenarios including auth setup, 91 route/viewport checks (13 paths × 7 widths), structured meal CRUD, saved workout lifecycle/source navigation, and the existing multi-feature Self-Care flow. The full local browser regression suite completed with 94/94 passing scenarios. The final focused rerun also passed all five scenarios and recorded 36 control actions, five reloads and seven viewport changes.

Android E2E has been executed on an actual API35 emulator, not inferred from Jest. Retain successful and failed driver/fixture attempts separately. No physical Android device. Remaining acceptance includes each module's complete create-on-web/edit-on-Android/delete-on-web matrix, every control, upload/device error states, native timer lifecycle, notifications across restart/background/quiet hours/snooze, and DST.

Final Android E2E result: 6/6 scenarios passed; 29 executed input/navigation operations. Additional actual rendered web verification showed the native water edit and deleted the record, with deletion then verified on Android. Initial failed driver/OS attempts are retained as historical evidence; final successful runs do not certify the remaining native reminder matrix.

## Reference-driven continuation checkpoint

Current completed runs: API 221/221 (17 files), native unit 248/248 (16 files), focused browser 5/5 including 91 route/width assertions; root typecheck, lint, mobile lint and production web build passed. Full browser suite and current native regression are separate runs and must not inherit these passes.


## Current continuation — 2026-10-17

See [reference continuation report](13_REFERENCE_CONTINUATION_2026-10-17.md) and `evidence/2026-10-17/summary.json` for current implementation and executed results. Earlier counts above are historical. The 128-flow mapping/checklist remains authoritative; no blanket reference or Android acceptance is claimed.
