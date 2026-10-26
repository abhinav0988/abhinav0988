# Sleep website QA

Functional **PASS in exercised scope**; visual **PARTIAL**. Final source is linked to actual screenshots by [hash manifest](../design/evidence/sleep/source-final.json). [Nine-layout comparison](../design/evidence/sleep/reference-comparison.html).

## Verified behavior

Actual Chromium UI created three synthetic overnight records, optional reported stages/factors, a goal and a recurring user plan. Android read the new log, changed latency/quality/title, goal and reminder; website independently read those values. Day and calendar-month history show saved records. Independent 7/30-day averages match included daily API totals. Set Bedtime opens supported settings; buffered time fields save through explicit buttons and preserve one stable rule. Log, edit, cancel, history, details, trends, tips/filter/source and settings controls open real flows. Schedule shows the saved completed Sleep record; Reports renders the shared data. Deletion is separately recorded in [results](../design/evidence/sleep/web-delete-results.json).

Full selected browser regressions: **16 PASS**, covering Sleep, Skincare, Gym, Medicine and general self-care. Final focused Sleep rerun after settings/tip styling: **2 PASS**. This includes an actual committed write with its response lost in transit: retry creates exactly one record with the stable operation ID. An intervening write makes the stale form fail without losing unsaved notes. No unreported clinical score is fabricated.

[Create results](../design/evidence/sleep/web-create-results.json), [Android-to-web verification](../design/evidence/sleep/web-verify-results.json), [aggregates/Schedule/Reports](../design/evidence/sleep/web-reconcile-results.json), [capture results](../design/evidence/sleep/web-capture-results.json).

## Visual review

1440px dashboard has original sleeping-person/window/lamp/plant art, six semantic KPIs, real duration ring, stage legend, actual bars/target, four colored quick actions, descriptive insights and plan/factors. Existing header, expanded tracker controls and sidebar add vertical space compared with the compact board. Cards are taller, body type larger, and artwork differs in detail. Score is explicitly unavailable; quality is user-reported. Only actual reported deep/REM/light values appear. No fake stage timeline.

390px stacks the existing responsive shell and cards, with horizontally scrollable tracker navigation. The hero is compact/faded to preserve text; forms/details use responsive sheets. Main content has no horizontal overflow at either width. The long 390px page is an intentional responsive adaptation, not the native eight-screen UI. Light and dark captures checked; no pixel-perfect claim.

[1440 dashboard](../design/evidence/sleep/web-1440-dashboard.png), [390 dashboard](../design/evidence/sleep/web-390-dashboard.png), [form](../design/evidence/sleep/web-1440-log-form.png), [details](../design/evidence/sleep/web-1440-details.png), [dark](../design/evidence/sleep/web-dark-dashboard.png).

## Fixed and limited

Fixed time-input per-keystroke persistence by buffering reminder times behind Save. Fixed fractional average hour rollover and empty draft-date handling, with regression coverage. Source-linked NHLBI general tips have semantic icons. Clinical score, automatic stage timeline and device tracking are unavailable. Keyboard/screen-reader coverage is component-level rather than a full independent accessibility audit. Exhaustive every-browser/device/interactive permutation is NOT TESTED; the listed actual workflows define PASS scope.
