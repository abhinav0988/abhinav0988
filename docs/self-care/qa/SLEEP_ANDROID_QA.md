# Sleep Android QA

Functional **PASS in exercised emulator scope**; visual **PARTIAL**. Expo/RN app on Android API35 emulator; local Hono/D1, shared synthetic account. iOS excluded. Eight dedicated routes, no generic dashboard substituted for a requested native screen.

## Real interactions

Web-created overnight log read in native History. Native Edit changed exact title, latency 30, quality Great; server stored 420 minutes and restart showed 7h 0m. Native goal 450 and native TimePicker bedtime 21:45 read back on website. Day/Week/calendar-month History, source-linked Food/Caffeine tip filtering/details and actual Week/30-day trend averages were checked. Expected averages were computed independently from included API records, not from the rendering helper. User Plan completion persists as a zero-minute Plan row. A real intervening API edit produced stale-version rejection with unsaved notes retained. Invalid latency did not overwrite persisted duration; correcting it saved successfully.

[Edit continuation/restart](../design/evidence/sleep/android-reminder-results.json), [filters and aggregates](../design/evidence/sleep/android-filters-results.json), [independent values](../design/evidence/sleep/android-independent-trend-values.json), [errors and Plan](../design/evidence/sleep/android-errors-results.json), [web-deletion reconciliation](../design/evidence/sleep/android-deleted-results.json).

## Actual OS notification evidence

Notification permission was confirmed granted. Both bedtime and wake occurrences were scheduled in the saved Asia/Kolkata timezone, deferred to the real account quiet-hours end, registered again after app restart and delivered while the app was backgrounded. Exactly one active Android notification record per occurrence was observed. Disabling rules removed future planned occurrences. Original rules/preferences restored.

[OS check](../design/evidence/sleep/android-os-check-results.json), [OS records](../design/evidence/sleep/android-sleep-os-notification-records.txt), [notification shade screenshot](../design/evidence/sleep/android-sleep-os-delivered.png).

The first observation attempt expired during an approval delay; its archived FAIL describes an invalid test window, not successful delivery. It is superseded by the combined configuration/observation PASS. Earlier exact-picker-label and multiline/select harness errors were corrected; final results are separate. Historical failure screenshots remain available for traceability.

## Screens and appearance

All eight layouts captured in light/dark, including lower scroll positions. Safe-area/header/navigation remain existing native primitives. Typography and controls are larger than the compact board. The original hero is shared with web. Ring uses actual duration/goal, not fabricated score. Native in-content navigation replaces the reference fixed bottom bar. Category selection uses a native sheet, with real semantic icons and expandable tip details. Long forms/settings intentionally scroll.

1. Dashboard: functional PASS; visual PARTIAL. Actual duration, quality, bed/wake, reported deep, streak, Plan, hero and actions.
2. Log Sleep: functional PASS; visual PARTIAL. Native dates/time, quality, latency, notes, analytics/reminder options; explicit timezone/stage/factor details available.
3. History: functional PASS; visual PARTIAL. Date/month navigation and real row data, quality and exclusions.
4. Details: functional PASS; visual PARTIAL. Actual bed/wake interval and reported values; no invented physiological timeline.
5. Trends: functional PASS; visual PARTIAL. Actual bars/target and recorded-day statistics; unsupported score tab omitted.
6. Settings: functional PASS for supported controls; visual PARTIAL. Actual reminder/permission/quiet-hours/goal/time display; unavailable sensor integration is labelled.
7. Insights: functional PASS; visual PARTIAL. Descriptive summaries and recorded factors; no clinical/causal claims.
8. Tips: functional PASS; visual PARTIAL. Native category sheet replaces compact chips; details link to NHLBI.

For each supported layout: API PASS, persistence PASS and cross-platform PASS within the workflows above; static tips use shared content rather than a persistence endpoint. Actual files are linked in the [comparison](../design/evidence/sleep/reference-comparison.html). Native component suite: **330 tests /20 suites PASS**. Three rapid native Save taps persisted exactly one record, then the exact disposable row was removed. API and browser lost-response retries independently verify operation-ID idempotency. No physical-device, prolonged doze, OEM battery-policy or force-stop delivery guarantee. Exact-time delivery is not promised.
