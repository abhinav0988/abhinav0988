# 09 — Test report

> **Update 2026-10-15 — full functional test pass:** see `COMPLETE_FUNCTIONAL_TEST_REPORT.md` (summary), `ALL_FEATURE_TEST_MATRIX.md`, `CRUD_TEST_REPORT.md`, `SCREEN_BUTTON_TEST_REPORT.md`, `API_INTEGRATION_REPORT.md`, `WEB_MOBILE_PARITY_REPORT.md`, `UI_BUG_REPORT.md` and `FINAL_PENDING_WORK.md`. 476 scenarios on the Android emulator: 459 PASS, 2 FAIL, 15 not applicable; bugs 13–16 found and fixed. iOS still not tested.

Run dates: 2026-10-10 (Jest, static checks) and 2026-10-11 (Android emulator, checks re-run after fixes). Linux,
Node 22.22.3, in `apps/mobile`. All results below were produced by commands run in the repository. iOS was never run.

## Summary

| Check | Command | Result |
| --- | --- | --- |
| Type check | `pnpm typecheck` | Pass (0 errors) |
| Lint | `pnpm lint` | Pass (exit 0) |
| Unit, component and route tests | `pnpm test` | **12 suites, 216 tests, 216 passed, 0 failed** |
| API suite | `pnpm --filter api test` | 14 files, 188 tests, all passing (includes `token-auth.test.ts`, 7 tests, and the new calendar `endsAt` case) |
| API type check | `pnpm --filter api typecheck` | **Fails with 1 error that is already on `HEAD`**: `src/lib/crypto.ts(21,70)` (`Uint8Array<ArrayBufferLike>` vs `BufferSource`, a TypeScript lib typing change). Not touched by this work; web type check passes |
| API contract (static) | `pnpm endpoint-matrix` | Pass: 185 API routes, 173 used, **0 calls to undefined routes**, 12 unused with recorded reasons |
| Android emulator | Debug build on `NovaPlay_API35` (Android 15, x86_64) | **PARTIAL PASS** — 71 scenarios below passed after 12 fixes, including a 115-route sweep; every feature's main path ran, some secondary actions did not |
| Android physical phone | — | **NOT RUN** |
| iOS simulator / device | — | **NOT RUN** (no macOS; P1-02) |
| Live API integration | App → local `wrangler dev` (local D1, synthetic account) | **PARTIAL** — flows A–F end to end; create, edit and delete across web and mobile pass at the API level (website cookie session); website UI not rendered |
| E2E (Maestro/Detox) | — | Not set up (no new dependencies added) |

## Suites

| Suite | Tests | What it proves |
| --- | --- | --- |
| `src/app/__tests__/routes.smoke.test.tsx` | 85 | Every route file (42) mounts while data is loading and after an API 500 without crashing; route discovery works |
| `src/features/resources/__tests__/registry.test.ts` | 67 | All 20 resource configs: unique keys, every field reaches the shared Zod schema, relation targets exist, required fields reject empty input, form conversions (money LPA ⇄ rupees, benchmark range, conditional fields) |
| `src/app/(app)/salary/__tests__/salary.screens.test.tsx` | 12 | Salary hub KPIs from API data, type switching and navigation, empty-profile notice, calculator, profile validation and save, resume-text rule and pasted-text analysis, practice turn, roadmap planning, negotiation follow-up task (confirm and cancel) |
| `src/features/salary/__tests__/helpers.test.ts` | 6 | Salary formatting helpers and profile schema rules |
| `src/features/common/__tests__/parity.test.tsx` | 5 | Application and journal summaries render API stats and request the right ranges; failed summaries offer retry; resource → study plan request; tag suggestions |
| `src/core/__tests__/session.test.ts` | 5 | Logout revokes and clears token, cache and files (also when offline); a rejected token signs out with a notice; offline start keeps the session; a login without a mobile token is refused |
| `src/core/__tests__/config.test.ts` | 5 | API origin rules: https required for release, dev fallbacks, invalid values rejected |
| `src/core/__tests__/format.test.ts` | 10 | Date, time, range and duration helpers |
| `src/core/__tests__/navigation.test.ts` | 5 | Website links and entity references map to the correct mobile routes; unknown links are ignored |
| `src/features/growth/__tests__/journal.test.ts` | 2 | Journal reflection items are sent on create and not on edit |
| `src/core/__tests__/files.test.ts` | 2 | Upload bodies go through Expo's real multipart encoder with the picked file name and type, and never use the `{ uri }` part it rejects |
| `src/features/schedule/__tests__/actions.test.tsx` | 12 | Every My Schedule task action (start, pause, resume, complete, reopen, skip, reschedule, notes) posts the right body to `/schedule/tasks/:id/action`; the bare "Duplicate value" on reschedule becomes a clear message and other conflicts are kept; the task form's conflict check sends the picked slot and lists overlaps, and waits for a start time |

All API responses in these tests are mocks built from synthetic fixtures (`src/test/fixtures`). They prove client
behaviour, not server behaviour. The API's own suite (`apps/api`, Vitest) covers the server, including the
token-mode sessions added for mobile.

## Android emulator run (2026-10-11)

Setup: `./gradlew assembleDebug -PreactNativeArchitectures=x86_64`, Metro on 8081 (`adb reverse`), the app pointed at
the local API on `10.0.2.2:8787` (`wrangler dev`, local D1). A new synthetic account (`qa.mobile.*@example.test`) was
created through the app's sign-up, so no real account or production data was touched. All data entered is synthetic.
Screenshots are in `docs/mobile/evidence/android/`.

| # | Scenario | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Cold launch shows onboarding | Pass | `01-launch.png` |
| 2 | Sign-up creates the account and opens the dashboard (bearer-token mode) | Pass | `02-after-signup.png` |
| 3 | Create company | Pass | `03-company-created.png` |
| 4 | Create application from company detail (company prefilled) | Pass | `04-application-created.png` |
| 5 | Change status Applied → Technical with a note; progress set to 60 % by the server; timeline entry added | Pass | `05-status-changed.png` |
| 6 | Schedule interview from the application (native date picker) | Pass | `06-interview-created.png` |
| 7 | Record a question score of 40 → server creates a high-priority weak point with a revision date | Pass | `07-assessment-weak-point.png` |
| 8 | Weak point detail shows source, action plan and next review | Pass | `08-weak-point-detail.png` |
| 9 | My Schedule shows the routine and the revision task for tomorrow (flow B closes) | Pass | `09-schedule-home.png` |
| 10 | Job Tracker, Study and More tabs load real counts | Pass | `10-tab-*.png` |
| 11 | Daily log entry with native time pickers; Study and dashboard totals update to 1h 1m | Pass | `11-study-after-log.png`, `16-dashboard-with-data.png` |
| 12 | Analytics overview and study tab show the new data | Pass after fix 1 | `22-dark-analytics.png` |
| 13 | Analytics CSV export opens the Android share sheet with the file | Pass | `14-csv-share.png` |
| 14 | Salary hub before a profile exists: honest "Not set" and "Insufficient data" | Pass after fix 1 | `15-salary-hub-fixed.png` |
| 15 | Salary profile save; unconfirmed vs confirmed alert; hub shows ₹6 → ₹9 LPA, +50 % | Pass | `17-salary-hub-with-profile.png` |
| 16 | Create offer; comparison list and detail show guaranteed vs conditional first-year pay | Pass after fix 2 | `18-offer-comparison.png`, `19-offer-detail.png` |
| 17 | Dark theme applies across screens | Pass | `20-dark-appearance.png`, `21-dark-salary.png` |
| 18 | Sign out (confirm dialog) → welcome screen; exported CSV removed from the app cache | Pass | `23-after-logout.png`, `run-as … ls cache` |
| 19 | Deep link `progressstack://salary` while signed out stays on the welcome screen | Pass | UI dump |
| 20 | Sign in with email and password → dashboard | Pass | `24-login-dashboard.png` |
| 21 | Global search "Acme" returns company, application and interview | Pass | `25-search.png` |
| 22 | Notifications list loads (empty: nothing due within the reminder window) | Pass | `26-notifications.png` |
| 23 | Render check after fix 1: Settings, Dev dashboard, Task board (shows the revision task) and Weekly productivity | Pass (render only; no actions) | `28-*.png` |
| 24 | Flow F: create microservice, create code change, edit it to Deployed; Developer dashboard shows 1 change, 1 service and the recent change | Pass | `30-code-change-created.png`, `31-dev-dashboard-after-change.png` |
| 25 | Create goal; add two milestones (Enter key and Add button) and tick one (1/2) | Pass after fix 4 | `32-goal-milestones.png` |
| 26 | Create study topic; create study task linked to the goal and topic | Pass | UI dump |
| 27 | Flow A: task Start → Pause → Complete; goal shows 1/10 h; study time today 1 h | Pass | `33-task-started.png`, `34-task-completed.png`, `35-goal-progress.png` |
| 28 | Exercise (gym) task: create, Skip with a typed reason in a sheet, Reopen, Delete with confirmation | Pass | `36-schedule-workout.png`, `37-skip-sheet-keyboard.png` |
| 29 | Completed task stays Completed after a cold restart | Pass | UI dump; API log |
| 30 | Flow E, routine: add a one-off Busy day for today and save; My Schedule switches to the Busy template (up to 3 tasks, 45 min target) | Pass | `37-schedule-busy-override.png` |
| 31 | Flow E, log: daily log 7:00–8:30 PM linked to the topic; topic shows 1h 30m of 4h; Analytics study hours 2h 31m (= 90 + 61 min of study logs) | Pass | `38-daily-log-created.png`, `47-study-topic-minutes.png`, `39-analytics-after-log.png` |
| 32 | Task notes sheet stays above the keyboard; notes saved and shown on the task | Pass after fix 4 | `40-sheet-keyboard.png` |
| 33 | Calendar month grid and day list (log entries, application) from real data | Pass after fix 5 | `bug-calendar-grid-before.png`, `41-calendar-fixed.png` |
| 34 | Journal: create with mood and a "What I learned" item; edit mood; delete with confirmation; list empty | Pass | `42-journal-created.png`, API log |
| 35 | Note with markdown (heading, list, bold) linked to the topic renders formatted | Pass | `43-note-markdown.png` |
| 36 | Resource (video, 45 min) created; "Add to study plan" links it to the existing topic | Pass | `44-resource-study-plan.png` |
| 37 | Communication sentence practice created; list stats update | Pass | `48-communication-list.png` |
| 38 | Attach a PDF to an application; open it (authenticated download, share sheet); delete it | Pass after fix 6 | `bug-upload-network-error-before.png`, `45-document-uploaded.png` |
| 39 | Upload a profile photo; it shows in Settings → Profile | Pass after fixes 6 and 7 | `46-avatar-loaded.png` |
| 40 | Recurring schedule (Sun–Fri 9 PM, 30 min, goal and topic) saved; "25 upcoming occurrences scheduled"; today's occurrence on My Schedule | Pass | UI dump; API log |
| 41 | Missed and recovery: after 9:30 PM the occurrence is Missed; Missed screen proposes 11:00 PM in the study window; Apply (with confirm) moves it | Pass | `49-missed-proposal.png` |
| 42 | Start → Pause (after 42 s, "1m tracked") → Resume → Pause | Pass | UI dump; API log |
| 43 | Reschedule a recurring occurrence onto a day the series already uses: clear message instead of "Duplicate value"; another date succeeds | Pass after fix 8 | `50-reschedule-day-taken.png` |
| 44 | Recurrence set inactive: Paused badge, "0 upcoming occurrences", tomorrow's occurrence removed; delete with confirm | Pass | API log (200) |
| 45 | Daily review saved to the journal; reopening loads it and a second save updates the same entry | Pass | API log (POST then PATCH); journal list |
| 46 | Weekly report, insights (weak points) and plans (goal 50 % = 1/2 tasks, day-by-day breakdown) render API data | Pass after fix 10 | `51-schedule-report.png`, `51-schedule-insights.png`, `51-schedule-plans.png` |
| 47 | Calendar event (Oct 14, 1–2 PM) created and shown on its day | Pass after fix 9 | `52-calendar-event-created.png` |
| 48 | Flow D: offer linked to the Acme application; offer detail opens the application | Pass | `53-offer-linked-application.png` |
| 49 | Market benchmark: median below minimum is blocked with a field message; "Amount is too large" for an oversize value | Pass | `54-benchmark-range-error.png` |
| 50 | Market benchmark (Recruiter-provided, 8 / 10 / 14 LPA, marked as QA test data) saved; Market research lists it as Fresh, Low confidence, used in estimate | Pass | `55-benchmark-detail.png`, `56-market-benchmark-row.png` |
| 51 | Negotiation logged with figures, follow-up date, offer and application links | Pass | API log (201); detail dump |
| 52 | "Add follow-up to My Schedule" (confirm) → task on Oct 14 in the agenda; a second tap is refused by the API ("A follow-up task is already scheduled") | Pass | `57-negotiation-follow-up.png`, `58-follow-up-in-agenda.png` |
| 53 | HR practice, untracked turn: rule-based feedback (84 overall) and not added to insights | Pass | `59-practice-feedback.png` |
| 54 | HR practice, tracked turn: feedback (80); recorded as a communication assessment, shown in Schedule insights as "Salary negotiation … 80/100" | Pass | `60-practice-tracked.png`, `61-practice-in-insights.png` |
| 55 | Roadmap: plan Node.js → 4 tasks and a new salary goal; skill shows Planned with 0/4 done | Pass | `62-roadmap-plan-sheet.png`, `63-roadmap-planned.png` |
| 56 | Roadmap: plan TypeScript on the existing salary goal → 4 tasks, no second goal | Pass | Alert text; API log |
| 57 | Resume analysis from pasted synthetic text: employer 5/14, projects only 3/14, listed only 1/14, not found 5/14 | Pass | `64-resume-analysis.png` |
| 58 | Background for 20 s (Home), then reopen: same screen, still signed in | Pass | UI dump |
| 59 | Rotation forced to landscape: the app stays portrait (`orientation: portrait` in `app.json`) | Pass | `dumpsys window` (1080×2400) |
| 60 | Note edit: title and a new markdown list item; saved and rendered | Pass | `65-note-edited.png`, API log (PATCH 200) |
| 61 | Conflict check on the task form: Monday 2 PM is flagged against "Office and commute" | Pass after fix 11 | `66-conflict-check.png` |
| 62 | Leaving a filled form with Back asks "Discard changes?"; Discard returns without creating anything | Pass | UI dump; API log (no POST) |
| 63 | Sign out, then sign in with a second synthetic account created through the website's cookie sign-up | Pass | UI dump |
| 64 | Web → mobile: company, application and note created in the website session appear on mobile | Pass | `67-web-company-on-mobile.png` |
| 65 | Web → mobile: a note in the website editor's TipTap JSON renders formatted; deleted on mobile, the web session gets 404 | Pass | `69-web-tiptap-note.png`; API |
| 66 | Web edit (status → HR Round) shows on mobile; mobile edit (status → Offer, note title) shows to the web session | Pass | `68-web-edit-on-mobile.png`; API |
| 67 | Mobile → web: company created on mobile is returned to the web session | Pass | API |
| 68 | Route sweep (2026-10-13): one synthetic record seeded per feature through the website's API session, then all 115 routes opened by deep link (every tab, hub and sub-screen, and list, new form, detail and edit form for all 20 resources). A route fails on an error, offline, not-found or red-box screen, or a near-empty render | **115/115 Pass** | `evidence/android/sweep/` (one screenshot per route) |
| 69 | Global search "queue" returns the resource, study topic, daily log and interview; tapping the topic opens its detail | Pass | `70-search-query.png` |
| 70 | Notification reminder: a task starting within the reminder window plus the 5-minute cron (`wrangler dev --test-scheduled`) creates a `task_start` notification; the bell shows 1 unread; tapping it opens My Schedule and marks it read (unread back to 0) | Pass | `71-notification-list.png`; API (`readAt` set) |
| 71 | Salary hub hints read "1 benchmark recorded" and "1 offer recorded" | Pass after fix 12 | UI dump |

Scenarios 63–67 used the website's data path (cookie session, the same JSON requests as `apps/web`), not the
website UI; see `11_WEB_MOBILE_PARITY.md`.

Files used for uploads were generated for the test (`qa-test-document.pdf`, a plain blue `qa-avatar.png`). The
benchmark, negotiation and resume text are synthetic QA data, labelled as such; none of it is market research.

Not exercised on the device: resume PDF upload, communication audio and assessment, password reset, session expiry
(unit-tested only), and the website UI rendering records the app created (checked through the website's API
session only).

Observations (not defects in app code):
- Times on My Schedule use the account timezone (the server's `nowMinutes`), the same as the website. A new account
  keeps the API's default timezone, so the times can differ from the device clock until the user sets it in Settings.
- Dev builds show a Reanimated warning ("shared value's .value inside reanimated inline style"). App code does not
  use Reanimated, so it comes from a navigation library. The dev-only warning banner can cover bottom buttons; it is
  absent in release builds.
- Metro started with `CI=1` does not watch files, so edits do not reach the device until Metro restarts without it.
- Test-driver notes. A completed task once went back to Pending: the API log shows a `reopen` action sent while the
  list had two cards with a Reopen button, so the driver tapped the wrong card. Repeating Complete and restarting kept
  the task Completed (scenario 29). In debug builds, text typed with `adb shell input text` into a modal sheet can
  reload the app, because two quick "r" key events reach React Native's dev reload shortcut. This does not happen in
  release builds; sheet tests used text without a double "r".
- Calendar times: `GET /calendar` returns event times in the account timezone, while the event form and detail use
  the device timezone. The website does the same with the browser timezone, so an event made at 1 PM on a device in
  another timezone is listed at the account-timezone time (here "3:30 PM"). Not changed; noted for parity.
- The first reschedule onto a taken day, submitted about 1 s after the date picker closed, showed no alert; the
  retry showed the message. Not reproduced since; recorded rather than fixed.
- The dev-only "Open debugger to view warnings" toast (the Reanimated warning above) sits over the form footer and
  swallowed taps on Save and Cancel until dismissed. Release builds have no such toast.
- `pause` needs at least about 30 s of tracked time (rounded to whole minutes); earlier, the task stays Pending.
  Same on the website (API rule).

## Defects found and fixed during testing

| Defect | Fix | Test |
| --- | --- | --- |
| Journal items entered on create were silently dropped (Zod stripped them before conversion) | Conversion moved to `beforeParse` | `journal.test.ts` |
| Exports and downloaded documents stayed in the app cache after logout | `clearFileCache()` on every sign-out | `session.test.ts` |
| Route smoke test loaded screens with `import()`, which Jest cannot run without VM modules | Loads with `jest.requireActual` | `routes.smoke.test.tsx` |
| 1 (Android) Stat cards inside `Row` grids grew about 4× too tall and overlapped the content below (`bug-statcard-stretch-before.png`) | `StatCard` sets `alignSelf: 'stretch'`; wrapper views around stat cards removed on Salary, Analytics, Settings, Dev dashboard, Study board and Productivity | Emulator re-check on all six screens (`15-salary-hub-fixed.png`, `22-dark-analytics.png`, `28-*.png`); layout is not measurable in Jest |
| 2 (Android) Offer detail showed a raw key, "QuotedCtc" | Explicit labels, same wording as the website | Emulator re-check |
| 3 (Android) Button labels could wrap onto two lines ("Add / Task") | Button text limited to one line | Emulator re-check (`27-dashboard-add-task.png`) |
| 4 (Android) The keyboard covered focused inputs on forms and sheets. The app runs edge-to-edge, so `adjustResize` no longer shrinks the window | `Screen` wraps content in a `KeyboardAvoidingView` offset by its measured distance from the window top; `Sheet` wraps its modal content the same way | Emulator: the form scroll area ends at the keyboard top; sheet button above the keyboard (`40-sheet-keyboard.png`) |
| 5 (Android) The calendar showed six columns: Sunday wrapped to the next row and every week was shifted (`bug-calendar-grid-before.png`) | Explicit week rows with `flex: 1` cells instead of `100/7 %` widths, which round past the row width | Emulator re-check (`41-calendar-fixed.png`) |
| 6 (Android) Every file upload (documents, profile photo, resume PDF) failed with "Network error" before reaching the API. The global `fetch` is `expo/fetch`, which rejects React Native's `{ uri, name, type }` form parts | Form part exposes `bytes()` (reads the cached file with `expo-file-system`) plus the picked name and type | `files.test.ts` (Expo's encoder); emulator: upload 201, open, delete (scenario 38) |
| 7 (Android) The profile photo never showed: image requests reached the API without the bearer header and got 401 | The photo is downloaded with the session token into the app cache (cleared on logout) and shown from there | Emulator: request 200, photo shown (`46-avatar-loaded.png`) |
| 8 (Android) Rescheduling a recurring occurrence onto a day the series already uses showed only "Duplicate value" (the API's unique index on recurrence and day) | `useTaskAction` maps that 409 on reschedule to "This recurring schedule already has a task on that day. Pick another date." | `actions.test.tsx`; emulator (`50-reschedule-day-taken.png`) |
| 9 (shared, also affected the website and API) Calendar events with an end time could not be created: the shared schema capped `endsAt` at 1e12, below every millisecond timestamp after 2001, while the website's form always sends an end time | `packages/shared` `calendarEventFields.endsAt` cap raised to 4e12, matching the other timestamp fields. **Local only; changes the API's validation, so it needs your approval before deploy** | `apps/api/test/validation.test.ts` (ordered range returns 201); emulator (`52-calendar-event-created.png`) |
| 10 (Android) Plans said "1 days fully completed" | Singular/plural wording in the mobile app (the website still says "1 days"; left unchanged) | Emulator (`51-schedule-plans.png`) |
| 11 (Android) The conflict notice read "overlaps on a Working day day" (template labels already end in "day") | Mobile wording: "This slot overlaps your Working day routine:" (the website has the same doubled word; left unchanged) | `actions.test.tsx` `TaskConflicts`; emulator (`66-conflict-check.png`) |
| 12 (Android) Salary hub said "1 benchmarks recorded" and "1 offers recorded" | Singular/plural wording on mobile (the website has the same wording; left unchanged) | Emulator UI dump (scenario 71) |

Fixes 1–3 are from the first Android session, 4–7 from the second, 8–11 from the third and 12 from the route
sweep. A per-feature summary of all of this is in `13_FEATURE_TEST_REPORT.md`. After all fixes: type
check and lint pass, Jest 12 suites and 216 tests pass, the API suite passes (188), and the endpoint matrix still
has 0 undefined routes. One earlier Jest run, on a cold cache while Metro was bundling, had 2 route smoke tests fail
(27 s run); three later runs passed (about 9 s). This is treated as a timeout under load, not a code failure.

## Not covered (see `08_PENDING_FEATURES.md`)

- Device: the features listed above as not exercised; a physical Android phone; all of iOS (P1-02).
- Cross-platform data scenarios (`11_WEB_MOBILE_PARITY.md`).
- Interaction tests for create/edit/delete on the 22 features without them (P3-03).
- Accessibility audit with a screen reader; performance measurement on a device.
