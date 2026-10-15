# Complete functional test report — ProgressStack mobile

Date: 15 Oct 2026. Environment: Android emulator (API 35, 1080x2400, development build from Metro) against the local Cloudflare Worker (`wrangler dev`) and local D1. Website: local Vite dev server. Test account: a synthetic local account (`qa.full.…@example.test`); throwaway accounts were created and deleted for sign-up, password reset and account deletion. No production database, deployment, commit or push. iOS was not tested.

## Totals (latest result per scenario)

| Measure | Count |
|---|---|
| Features in the matrix | 41 |
| Screens / routes in the app | 99 (42 route files; the 3 generic resource routes serve 20 resources × list/detail/form) |
| Interactive elements in the static inventory | 264 |
| …exercised by name in a scenario | 124 (47.0 %) |
| …data-driven labels (exercised through generic screens) | 20 |
| …not matched by name (NOT TESTED by name) | 120 |
| Scenarios executed and recorded | 476 |
| PASS | 459 |
| FAIL | 2 |
| NOT TESTED | 0 |
| BLOCKED | 0 |
| NOT APPLICABLE | 15 |
| Bugs found / fixed in this pass | 4 / 4 |

**Verified pass rate:** 459 of 461 executable scenarios = **99.6 %**
(NOT APPLICABLE excluded; FAIL, NOT TESTED and BLOCKED count against it). This is a measured
rate over the scenarios listed in these reports, not a claim that the whole app is complete.
Element coverage is lower: only the elements counted as "exercised by name" above are proven
individually; iOS, a physical Android device and a release build were not tested.

## Platforms

| Platform | Status | Basis |
|---|---|---|
| Android (emulator API 35, dev build) | **PARTIAL — tested** | All scenarios in these reports ran on this emulator only. |
| Android physical device | NOT TESTED | No device attached. |
| Android release build (APK/AAB) | NOT TESTED | Only the development build was run. |
| iOS | **BLOCKED / NOT TESTED** | Linux host: no Xcode or iOS simulator. Nothing on iOS is claimed as passing. |

## Per-module results

| Module | PASS | FAIL | NOT TESTED | BLOCKED | N/A | Result |
|---|---|---|---|---|---|---|
| Authentication | 11 | 0 | 0 | 0 | 0 | PASS |
| Companies | 11 | 0 | 0 | 0 | 0 | PASS |
| Daily log | 13 | 0 | 0 | 0 | 0 | PASS |
| Automated checks | 8 | 1 | 0 | 0 | 0 | FAIL |
| Web/mobile parity | 14 | 0 | 0 | 0 | 0 | PASS |
| Events | 12 | 0 | 0 | 0 | 0 | PASS |
| Weak points | 14 | 0 | 0 | 0 | 0 | PASS |
| Network & lifecycle | 15 | 1 | 0 | 0 | 0 | FAIL |
| Study plan | 12 | 0 | 0 | 0 | 0 | PASS |
| Applications | 12 | 0 | 0 | 0 | 0 | PASS |
| Goals | 21 | 0 | 0 | 0 | 0 | PASS |
| Tasks | 17 | 0 | 0 | 0 | 1 | PASS |
| Notes | 13 | 0 | 0 | 0 | 0 | PASS |
| Resources | 13 | 0 | 0 | 0 | 0 | PASS |
| Microservices | 11 | 0 | 0 | 0 | 0 | PASS |
| Code changes | 12 | 0 | 0 | 0 | 0 | PASS |
| Journal | 14 | 0 | 0 | 0 | 0 | PASS |
| Interviews | 12 | 0 | 0 | 0 | 1 | PASS |
| Market benchmarks | 10 | 0 | 0 | 0 | 2 | PASS |
| Offers | 11 | 0 | 0 | 0 | 2 | PASS |
| Negotiation log | 10 | 0 | 0 | 0 | 1 | PASS |
| Communication | 13 | 0 | 0 | 0 | 0 | PASS |
| Saved job posts | 10 | 0 | 0 | 0 | 1 | PASS |
| Recurring schedules | 9 | 0 | 0 | 0 | 1 | PASS |
| Flow C | 8 | 0 | 0 | 0 | 0 | PASS |
| Flow B | 5 | 0 | 0 | 0 | 0 | PASS |
| Flow D | 6 | 0 | 0 | 0 | 0 | PASS |
| Flow E | 5 | 0 | 0 | 0 | 0 | PASS |
| Flow F | 4 | 0 | 0 | 0 | 0 | PASS |
| My Schedule | 35 | 0 | 0 | 0 | 0 | PASS |
| Dashboard | 17 | 0 | 0 | 0 | 0 | PASS |
| Analytics | 11 | 0 | 0 | 0 | 0 | PASS |
| Calendar | 5 | 0 | 0 | 0 | 0 | PASS |
| Global search | 3 | 0 | 0 | 0 | 0 | PASS |
| Notifications | 1 | 0 | 0 | 0 | 0 | PASS |
| Developer dashboard | 1 | 0 | 0 | 0 | 0 | PASS |
| Navigation | 5 | 0 | 0 | 0 | 2 | PASS |
| Settings & account | 16 | 0 | 0 | 0 | 1 | PASS |
| UI | 4 | 0 | 0 | 0 | 0 | PASS |
| Salary Intelligence | 23 | 0 | 0 | 0 | 3 | PASS |
| Account lifecycle | 12 | 0 | 0 | 0 | 0 | PASS |

## Feature matrix

| Feature | Screen | Create | View | Edit | Delete | API | UI | Result |
|---|---|---|---|---|---|---|---|---|
| Companies | r/companies (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Applications | r/applications (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Interviews | r/interviews (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Study plan | r/study-topics (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Daily log | r/daily-logs (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Goals | r/targets (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Tasks | r/tasks (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Notes | r/notes (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Resources | r/resources (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Events | r/calendar-events (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Microservices | r/microservices (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Code changes | r/code-changes (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Journal | r/journal (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Weak points | r/weak-points (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Communication | r/communication (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Market benchmarks | r/salary-benchmarks (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Offers | r/salary-offers (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Negotiation log | r/salary-negotiations (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Saved job posts | r/salary-job-posts (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Recurring schedules | r/recurrences (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Authentication | (auth) welcome, sign-up, login | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS | PASS |
| Account lifecycle (forgot password, delete account) | login → reset password; settings/data | PASS | NOT APPLICABLE | PASS | PASS | PASS | PASS | PASS |
| Dashboard | / (home), dashboard/customise | NOT APPLICABLE | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Navigation (tabs, More hub) | (tabs) | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| My Schedule (home, task actions, missed, agenda, report, insights, plans, routines, review) | schedule/* | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Salary Intelligence (hub, profile, resume, market, practice, roadmap, offers) | salary/* | PASS | PASS | PASS | NOT TESTED | NOT APPLICABLE | PASS | PASS |
| Analytics | analytics | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Calendar | calendar | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Global search | search | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Notifications | notifications | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Developer dashboard | dev | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Settings & account | settings/* | NOT APPLICABLE | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Network & lifecycle | all | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | FAIL | FAIL |
| UI (sizes, font scale, dark theme) | key screens | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Web ⇄ mobile parity | website + app | PASS | PASS | PASS | PASS | NOT APPLICABLE | PASS | PASS |
| Flow B: interview → weak point → revision | interviews, weak points, schedule | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS | PASS |
| Flow C: application → offer → negotiation | applications, offers | PASS | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Flow D: study log → topic → analytics | daily log, study plan, analytics | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS | PASS |
| Flow E: code change → journal → dev dashboard | code changes, journal, dev | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS | PASS |
| Flow F: routine → task → daily review → journal | routines, schedule, review, journal | PASS | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Automated checks | — | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | FAIL | FAIL |

## Bugs found and fixed

| # | Bug | Where | Severity | Status | Fix / retest |
|---|---|---|---|---|---|
| 13 | Goal form showed an editable "Current value" for auto-tracked goals; the server computes that value, so a typed value was silently replaced (typed 2, stored 0) | Goals form | Medium | Fixed | Field shown only when auto-track is off (`visible`); regression test in registry.test.ts; device retest PASS |
| 14 | Editing a goal prefilled the derived status (e.g. Overdue) instead of the stored status, so saving overwrote it | Goals form | Medium | Fixed | `toForm` uses `storedStatus`; regression test; device retest PASS |
| 15 | Creating a code change with files failed: "Expected object, received string" | Code changes form | High | Fixed | Files sent as `{path, sortOrder}` (`beforeParse`); regression test; device create PASS ("1 files") |
| 16 | Search box on salary lists did nothing (the API has no search for them) | Market benchmarks, Offers, Negotiations, Job posts | Low | Fixed | Search box hidden (`searchable: false`), matching the website (no search there); regression test; verified on device |

## Reports

- `ALL_FEATURE_TEST_MATRIX.md` — one row per feature
- `CRUD_TEST_REPORT.md` — every CRUD step per resource
- `SCREEN_BUTTON_TEST_REPORT.md` — element inventory and every executed action
- `API_INTEGRATION_REPORT.md` — API read-backs and automated suites
- `WEB_MOBILE_PARITY_REPORT.md` — website ⇄ app checks
- `UI_BUG_REPORT.md` — bugs, observations, UI/lifecycle/network scenarios
- `FINAL_PENDING_WORK.md` — everything that did not pass or was not run

## Method

- Device steps are driven with `adb` + `uiautomator` scripts in `apps/mobile/.devlogs/` (git-ignored); every result line is in `results.jsonl` with screenshot names under `docs/mobile/evidence/android/full/`.
- Stored values are read back from the local API after each device action; a test counts as PASS only after that read-back (or a screenshot review for visual checks).
- When a scripted check failed because of the script (wrong label, tap during scroll, toast in the way) it was re-run by hand and re-recorded with a note; the original row stays in `results.jsonl`.
- Seed data for edge cases (missed tasks, dated topics, filter fixtures) was created through the API in the synthetic account and deleted afterwards.
