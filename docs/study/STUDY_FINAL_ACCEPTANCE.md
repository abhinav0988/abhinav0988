# Study final acceptance — 21 October 2026

Overall: **PARTIAL**. The one web dashboard and eight dedicated Android layouts are implemented on the existing Study architecture. Named browser/native interactions and regressions pass. Exact visual equivalence and every resource/reminder flow are not claimed complete.

## Verification

- **PASS** — API regression: 24 files, **274 tests**, including six Study integration tests.
- **PASS** — native component regression: 22 suites, **374 tests**. Seven focused Study tests were rerun after the final Notes interoperability fix, including a structured-content round trip.
- **PASS** — related Playwright regression: **8 cases** including authentication setup, jobs, Schedule, Study, Targets/tasks and Weak Points/code changes.
- **PASS** — workspace type checks, web/API/shared lint, native Expo lint, web production build.
- **PASS** — detailed browser runtime: timer start/break/pause/reload, actual practice answers/submission/review and server-derived Weak Points, actual Targets creation.
- **PASS** — canonical browser/native reconciliation: web-created topic read on Android; native topic edit, milestone completion and Note save read on web; Android-created task completed on web; retry-safe rapid saves; Calendar deletion reconciliation.
- **PASS** — actual Android process force-stop/restart recovers running focus state; pause, short/long breaks and Stop & Log update the same canonical task; practice Previous/Next, selected answers, submit/results/review work.
- **PASS** — fresh web 1440px/390px and all eight Android screenshots. Browser 390px overflow assertion passes.

## Layout acceptance

All nine layouts have **PARTIAL visual** acceptance: coherent cards, icons, rings and chart hierarchy are implemented; identical artwork, shell geometry and a measured pixel-difference threshold remain outstanding.

1. Web dashboard: tested controls **PASS**, backend **PASS**, cross-platform named records **PASS**; [desktop](evidence/web-1440.png), [responsive](evidence/web-390.png).
2. Android dashboard: real-data read/navigation **PASS**, backend **PASS**, web-completed task read **PASS**; [capture](evidence/android-01-dashboard.png).
3. Android task form: save **PASS**, backend retry-safe task **PASS**, web/Schedule reconciliation **PASS**; [capture](evidence/android-02-task.png). Native reminder delivery **NOT TESTED**.
4. Android topic list: web-created topic read **PASS**, backend **PASS**, cross-platform read **PASS**; [capture](evidence/android-03-topics.png). Search/filter edge-case emulator coverage **PARTIAL**.
5. Android topic details: edit, milestone completion and topic Note association **PASS**, backend **PASS**, web reconciliation **PASS**; [capture](evidence/android-04-topic.png). Every resource operation **NOT TESTED**.
6. Android timer: restart, pause, both breaks, completion **PASS**, backend **PASS**, shared browser-created Task **PASS**; [capture](evidence/android-05-timer.png). Original database availability **BLOCKED** pending migration approval.
7. Android Notes: native save/topic association and web read **PASS**, backend **PASS**, structured Note edit and canonical deletion **PASS**, history/search edge cases **PARTIAL**; [capture](evidence/android-06-notes.png). Supported formatting uses Markdown syntax; a rich toolbar is not implemented.
8. Android practice: answers/navigation/submission/review **PASS**, backend grading/version/ownership **PASS**, shared authored bank **PASS**; [capture](evidence/android-07-practice.png). Original database availability **BLOCKED** pending migration approval.
9. Android progress/goals: live-data tabs/chart presentation **PASS**, backend **PASS**, actual native goal editing/deletion **PASS**; [capture](evidence/android-08-progress.png).

## Bugs addressed

Shared reference subject colors and action tints replace monochrome Study accents; KPI/progress tracks are styled; the web timer ring reflects actual progress; current-topic milestones toggle their canonical records; old/completed deadlines are excluded; scheduled Test/Practice tasks appear as upcoming; goal comparison is present across chart periods; native month goals use elapsed calendar days; native timer errors provide recovery; the Study Notes editor now reuses the existing Markdown/TipTap adapter so structured web notes remain readable and supported formatting round-trips; topic categories use horizontal filters with an honest empty result state. Required Targets-label selectors and clipped/overlay-obstructed native QA taps were corrected in the test drivers.

## Remaining work and approval boundary

The supplied reference is not reproduced pixel for pixel: existing shell/navigation, equivalent vector hero, Android touch-target density and Markdown Notes are intentional qualifications. Resource CRUD, Notes history/search edge cases and actual reminder delivery need further explicit acceptance coverage. Actual native structured Note editing/deletion and Targets editing/deletion pass in [additional native results](evidence/android-edit-results.json). No screenshot-only route is used to claim these controls pass.

Prepared migration: [0020_study_practice.sql](../../apps/api/migrations/0020_study_practice.sql), [review](STUDY_MIGRATION_REVIEW.md). It adds task-bound timer controls and authored practice/attempt storage without replacing existing Study records. It was applied only in isolated tests and disposable `/tmp` QA storage. **Applying it to the existing local or remote database requires approval under the user's strict rules.** No deployment, commit or push was performed.

Evidence: [comparison page](evidence/reference-comparison.html), [parity](STUDY_REFERENCE_PARITY.md), [web QA](STUDY_WEB_VISUAL_QA.md), [Android QA](STUDY_ANDROID_VISUAL_QA.md), [backend QA](STUDY_BACKEND_QA.md), [integration QA](STUDY_INTEGRATION_QA.md). Failed-attempt screenshots are retained; current passing JSON results and the final evidence manifest identify the accepted run.
