# Medicine functional QA

Scope: existing web application, React Native Android application, local Hono API and D1. All test records were synthetic and persisted in the local QA account. No deployment, commit, push, production data change or iOS work was performed.

## Contract and implementation

The implementation reuses `care_entries`, `care_reminders`, the inventory-action endpoint, audited entry updates and the existing notification pipeline. No table migration or replacement backend was introduced. Medicine-linked reminder IDs allow schedule changes, pause and deletion to reconcile rules and snoozes. Older independent reminders retain their existing behavior.

Inventory remains derived from total stock supplied minus completed linked quantities. Adherence counts dose records, not the numeric quantity consumed: Taken divided by due non-cancelled doses. Future pending doses are excluded; overdue pending doses count in the denominator. No eligible doses displays an em dash. Missed KPI values are explicitly recorded Missed outcomes; overdue pending records remain visible in the schedule. Upcoming counts exclude past times in the account timezone.

Editors send the version captured when opened. Compare-and-swap updates return 409 on stale or concurrent writes. Older clients may omit the optional version field; the updated web/native editors provide it. Inventory adjustments retain their existing mandatory version check.

Dosage and food instructions remain user-entered prescription data. No clinical dosing recommendations or automatic interpretation of dosage text were introduced.

## Results for all eleven reference layouts

1. **Web dashboard — PASS.** Real KPI values, due-dose adherence, filters, Take/Undo, inventory/detail navigation and quick actions. Quick dose selection links the saved medicine and its inventory.
2. **Web Add/Edit — PASS.** Create, schedule edits, multiple times, cancellation, validation, stock/units, notes, prescription upload/download and stale-edit rejection.
3. **Web details — PASS.** All five tabs, recorded/audited history, remaining stock, adjustment reason, attachments, pause/resume, edit and confirmed deletion.
4. **Android list — PASS.** Web-created record visibility, native item navigation, add action and lifecycle filters. Final lifecycle evidence is in `android-crud-results.json`.
5. **Android today — PASS.** Scheduled dose rendering, progress, native Taken, Undo pathway and shared stock/history updates.
6. **Android Add/Edit — PASS.** Native creation, name edit, schedule fields, validation, inventory units and real document-picker upload. The uploaded PDF was subsequently downloaded through the authenticated file path.
7. **Android details — PASS.** Facts, tabs, schedule/history access, notes, prescription sharing sheet, inventory/reminder navigation, pause/resume and delete.
8. **Android Log Dose — PASS.** Native Taken, correction to Skipped, correction back to Taken and Snoozed were exercised. Missed maps to the existing audited outcome contract. Pending/Undo restores derived stock. Notes and correction reason are retained in the record/audit.
9. **Android history — PASS.** Calendar, day events, status filters and correction routes. Completed history remains visible after the parent medicine is deleted.
10. **Android inventory — PASS.** Derived quantities, low-stock state, adjustment form and web refill reflected on Android. Native adjustment requests and version values are covered by component tests; the shared inventory endpoint is covered by API tests.
11. **Android reminders — PASS for settings and reconciliation.** Visibility changes persist to web; Snoozed keeps inventory unchanged; repeated snooze actions retain one rule; cancellation disables both source and snooze; pause removes enabled plan entries. Weekdays, end dates and quiet hours are covered with controlled API tests. Actual future alarm delivery under OEM/background battery restrictions is **NOT TESTED** in this Medicine-specific run.

These are bounded functional results, not a claim that every possible device, file type or failure sequence was exhaustively tested. Visual differences have separate PASS/PARTIAL ratings in [MEDICINE_VISUAL_PARITY.md](../design/MEDICINE_VISUAL_PARITY.md).

## Actual web ↔ Android scenarios

1. **PASS:** created medicine through web form with two times and PDF → Android list displayed the same record.
2. **PASS:** changed name in native edit form → browser/API displayed the Android suffix.
3. **PASS:** native Take on scheduled dose → browser history and stock reflected Taken.
4. **PASS:** web Undo → stock restored from 29 to 30.
5. **PASS:** completed 08:00 dose, then web schedule change to 09:00/21:00 → completed 08:00 history remained; replacement pending times were generated.
6. **PASS:** web refill +5 → Android displayed 35 tablets after Undo.
7. **PASS:** native notification-name visibility changed → web persisted `showMedicineName: No` and generic notification titles.
8. **PASS:** native pause → web showed paused state, no enabled linked rules and no corresponding device-plan entries.
9. **PASS:** web confirmed deletion → medicine absent on both platforms, linked reminders removed, completed dose retained with null parent and private audit history.

Additional native checks: Taken → Skipped restored one inventory unit; correction back to Taken consumed it again; Snoozed left inventory unchanged; repeated Snooze taps kept one rule; Cancel disabled the rule and its snooze. Native prescription selection and download opened the system picker/sharing sheet; no file was sent to another person or app.

## Automated checks and evidence

- API: **237 tests passed / 19 files**. Includes stable-operation retries, duplicate linked-dose protection, two-time schedule preservation, concurrent version conflicts, stock decrement/Undo/restoration, ownership, private deletion history, weekday/end-date notification plans, privacy, full-day quiet hours, validation of recurring reminder settings and snooze duration, refill deduplication and source/snooze cancellation.
- Android component/unit suite: **265 tests passed / 17 suites**. Medicine-specific cases cover lifecycle filtering, scheduled Take with version, audited stock adjustment and validation; existing notification scheduling tests remain included.
- Browser: **12 scenarios passed** in the final combined run. Includes stale web edits, inventory-linked quick logging and Undo, refill audit, existing tracker regressions and seven-width overflow checks.
- Workspace typecheck, workspace lint, mobile lint and web production build: **PASS**. Logs are retained under [checks](../design/evidence/medicine/checks/).

Final web form refinement: **six additional browser layout/interaction runs passed** (360/390/1440 px, light/dark), with top/bottom screenshots and [results](../design/evidence/medicine/web-form-layout-results.json). The Medicine browser regression file was rerun: **two scenarios plus authentication setup passed**, verifying stale editor rejection and linked quick-dose inventory/Undo. Web typecheck, workspace lint, production build and `git diff --check` passed again. API and Android code were unchanged by this refinement, so their previously recorded test results were retained. Reproduce the non-saving form check with `node scripts/medicine-form-layout-qa.mjs` from `apps/web` against the local QA account; it restores the account theme afterward.

Machine-readable actual-device/browser results and screenshots are in [Medicine evidence](../design/evidence/medicine/). Key result files: `web-create-results.json`, `web-verify-results.json`, `web-final-results.json`, `web-delete-results.json`, `android-results.json`, `android-finish-results.json`, `android-correction-results.json`, `android-attachment-results.json`, `android-reminder-results.json`, `android-deletion-results.json`, `android-crud-results.json`, and `android-final-capture-results.json`.

The first browser stock run reached a successful server write but failed because its success text was outside the broken detail layout. That layout was fixed and the refill regression passed. Native automation retries addressed a restored scroll position, keyboard focus, the document picker's Recent versus Downloads folder and a stale development bundle. Failure screenshots remain diagnostic evidence; the named result JSON files record the final verified outcomes.

## Limits

- Android API 35 emulator only; no physical-device/OEM alarm delivery certification.
- PDF upload/download exercised on both platforms. Native image attachment selection, every file-size/type rejection combination and offline upload interruption were not manually rerun; server ownership/type/size and file helper tests provide additional coverage.
- Screenshot comparisons were qualitative. No pixel-perfect or numerical design-match claim.
- Cross-device reads were refreshed by route/reload/pull-to-refresh. This module does not introduce a realtime push data channel.

## Reproducing the local UI run

Use Node 22, the existing synthetic E2E account in the ignored `apps/web/e2e/.auth/account.json`, local web/API servers, Metro on 8081 and the Android development build. Reload the development bundle before verification. The Python stages run from the repository root; the web scripts run from `apps/web`.

The staged sequence is: `medicine-parity-qa.mjs create`, native `medicine-parity-flow.py`, web `medicine-parity-qa.mjs verify`, native `medicine-parity-finish.py`, web `medicine-final-qa.mjs final`, native corrections/attachment/reminders stages, web `medicine-final-qa.mjs delete`, then native deletion/CRUD stages. These scripts share `/tmp/medicine-parity-fixture.json` and intentionally use real UI writes against the local QA account. For the document picker stage, first copy `apps/mobile/scripts/fixtures/medicine-prescription-qa.pdf` to `/sdcard/Download/medicine-native-qa.pdf` with adb. Select Downloads rather than relying on Android's Recent-file index.

The final notification-permission control was exercised and confirmed enabled; [final native results](../design/evidence/medicine/android-final-capture-results.json) also confirm inline dose rows and restoration of the QA account's original dark theme and blue accent. This does not establish future OEM/background alarm delivery.
