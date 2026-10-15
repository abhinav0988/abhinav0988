# 13 — Feature test report (whole app)

> **Update 2026-10-15 — full functional test pass:** see `COMPLETE_FUNCTIONAL_TEST_REPORT.md` (summary), `ALL_FEATURE_TEST_MATRIX.md`, `CRUD_TEST_REPORT.md`, `SCREEN_BUTTON_TEST_REPORT.md`, `API_INTEGRATION_REPORT.md`, `WEB_MOBILE_PARITY_REPORT.md`, `UI_BUG_REPORT.md` and `FINAL_PENDING_WORK.md`. 476 scenarios on the Android emulator: 459 PASS, 2 FAIL, 15 not applicable; bugs 13–16 found and fixed. iOS still not tested.

Run date: 2026-10-13. One section per feature: what was tested, the result, what is still untested, and what you
need to do. The detailed scenario list is in `09_TEST_REPORT.md` (scenario numbers below refer to it), scoring in
`07_PROGRESS_TRACKER.md`, open work in `08_PENDING_FEATURES.md`.

## Overall result

The app works end to end on the Android emulator against your local API: every screen opens with real data, and
the main workflow of every feature passed. It is **not release-ready**. iOS was never run, a physical phone was
never used, the website UI was not opened side by side, and four items need your approval (the token-mode API
change, the calendar `endsAt` fix, the forgot-password security fix and the device-notification decision).

| Check | Result |
| --- | --- |
| Mobile type check, lint | Pass |
| Mobile Jest (unit, component, route tests) | 12 suites, 216/216 pass |
| API test suite (`apps/api`) | 188/188 pass |
| API contract (endpoint matrix) | 185 routes, 173 used by mobile, 0 calls to routes that do not exist |
| Android emulator scenarios | 71/71 pass (after 12 fixes) |
| Route sweep: every screen opened with seeded data | **115/115 pass** |
| Web ⇄ mobile data parity (website API session) | Pass in both directions (create, edit, delete) |
| Website UI compared visually | NOT RUN |
| Physical Android phone | NOT RUN |
| iOS | **UNVERIFIED** (no macOS) |

### How the run was done

- Android 15 emulator (`NovaPlay_API35`), debug build, Metro, local API (`wrangler dev --test-scheduled`, local D1).
  The production database and your real account were never used.
- A synthetic account was created through the website's sign-up path. One record per feature was seeded through
  the same JSON requests the website sends (company, application, interview, study topic, goal, task, daily log,
  note, resource, calendar event, microservice, code change, journal, weak point, communication, recurring
  schedule, salary benchmark, offer, negotiation and job post). All values are synthetic QA data.
- A script then opened all 115 routes by deep link, recorded the visible text and saved a screenshot
  (`evidence/android/sweep/NNN-<route>.png`). A route fails on an error, offline, not-found or red-box screen, or a
  near-empty render.
- Interactions (create, edit, delete, status changes, uploads, timers) were driven on the emulator in scenarios
  1–71.

### Defects found by testing (all fixed and re-checked)

| # | Defect | Where |
| --- | --- | --- |
| 1 | Stat cards grew about 4× too tall and overlapped content | 6 screens |
| 2 | Offer detail showed a raw key "QuotedCtc" | Salary |
| 3 | Button labels wrapped onto two lines | All |
| 4 | The keyboard covered inputs on forms and sheets | All forms |
| 5 | Calendar showed six columns; weeks were shifted | Calendar |
| 6 | Every file upload failed with "Network error" | Documents, photo, resume |
| 7 | Profile photo never loaded (401) | Settings |
| 8 | Reschedule onto a taken day showed only "Duplicate value" | My Schedule |
| 9 | Calendar events with an end time were rejected (**shared schema; also broke the website**) | Calendar |
| 10 | "1 days fully completed" | My Schedule plans |
| 11 | "overlaps on a Working day day" | My Schedule |
| 12 | "1 benchmarks recorded", "1 offers recorded" | Salary hub |

Fixes 10–12 are wording fixes in the mobile app only; the website still shows the old wording.

### Status key

- **Tested** — ran on the Android emulator against the local API, with a screenshot or API log.
- **Unit-tested** — covered by a Jest test with mocked API responses only.
- **Not tested** — not run anywhere yet.
- The score is the evidence-weighted completion from `07_PROGRESS_TRACKER.md`. No feature scores 100 % because iOS
  and a physical phone have not been tested.

---

## 1. Authentication

- **Screens:** welcome, login, sign-up, forgot password (wireframes 01–06).
- **Tested:** cold launch (1); sign-up opens the dashboard (2); sign out with confirmation clears cache and files
  (18); deep link while signed out stays on the welcome screen (19); login (20); switching to a second account
  created by the website (63).
- **Unit-tested:** logout revokes the token and clears data, also offline; a rejected token signs out with a
  notice; a login without a mobile token is refused (`session.test.ts`); release builds require an https API
  (`config.test.ts`).
- **Not tested:** session expiry on the device; forgot password (deliberately not used, see below); Google/GitHub
  sign-in (not built on mobile).
- **Result:** PASS for sign-up, login, logout. **Score 57.5 %.**
- **Gaps:** **P0-01:** the API's forgot-password route resets any account's password without proving the user owns
  the email address. This affects the website too. P2-02: OAuth needs a backend change.
- **You need to:** approve deploying the API token-mode change (P1-04), without which the app cannot sign in to
  production; approve the forgot-password fix (emailed code) or disable that route in production; decide on mobile
  OAuth.

## 2. Dashboard

- **Screens:** home tab, customise widgets. Sweep 2/2.
- **Tested:** real KPIs after data entry (11, `16-dashboard-with-data.png`); Add Task button (`27-dashboard-add-task.png`).
- **Not tested:** turning widgets on and off and checking that the setting syncs to the website.
- **Result:** PASS (display). **Score 40.0 %.**
- **You need to:** nothing blocking. Optionally toggle a widget on mobile and confirm the website dashboard follows.

## 3. Companies

- **Screens:** Jobs tab, list, new, detail, edit. Sweep 5/5.
- **Tested:** create (3); a company created on the website appears on mobile (64) and vice versa (67); flow C
  (company → application → status → interview).
- **Not tested:** company delete on the device.
- **Result:** PASS. **Score 57.5 %.**

## 4. Applications

- **Screens:** list, new, detail (timeline, documents), edit. Sweep 4/4.
- **Tested:** create from company with the company prefilled (4); status change Applied → Technical with a note and
  timeline entry (5); PDF attach, open and delete (38, after fix 6); edits on web shown on mobile and back (66);
  offer linked to the application (48).
- **Unit-tested:** application summary and stats requests (`parity.test.tsx`).
- **Not tested:** application delete on the device.
- **Result:** PASS. **Score 66.1 %.**
- **Note:** the seeded application had no applied date, so Analytics "Companies applied" counted 0 for it. The
  website form fills in today's date, so this only affects records created without one. Not a defect.

## 5. Interviews

- **Screens:** list, new, detail (questions, scores), edit. Sweep 4/4.
- **Tested:** schedule from an application with the native date picker (6); a question score of 40 creates a
  high-priority weak point and a revision task (7–9, flow B); found by search (21, 69).
- **Not tested:** interview edit and delete on the device.
- **Result:** PASS. **Score 57.5 %.**

## 6. Salary Intelligence

- **Screens:** hub, profile and resume, market research, HR practice, offers and history, growth roadmap, plus
  list/new/detail/edit for benchmarks, offers, negotiations and job posts. Sweep 22/22.
- **Tested:** hub before a profile exists shows "Not set" / "Insufficient data" (14); profile save (15); offer
  create, comparison and detail (16); offer linked to an application (48, flow D); benchmark range validation and
  create (49–50); negotiation and follow-up task, with a duplicate follow-up refused (51–52); HR practice tracked
  and untracked (53–54); roadmap plan, with an existing goal reused (55–56); resume analysis from pasted text (57);
  dark theme (17); singular/plural wording (71, fix 12).
- **Unit-tested:** 12 screen tests and 6 helper tests (KPIs, type switch, calculator, profile validation and LPA
  conversion, practice turn, roadmap plan, resume text, follow-up confirm and cancel).
- **Not tested:** resume **PDF** attach on the device; benchmark edit and delete; job-post import from a pasted
  description on the device.
- **Result:** PASS. **Score 90.5 %** (highest).
- **Data honesty:** every number on these screens comes from what you enter. No market data was invented; test
  benchmarks were labelled as QA data in a local database only.
- **You need to:** enter your own profile, offers and benchmarks in the real app; decide how resume PDFs should be
  read (P2-03: an on-device PDF reader is a new dependency, server parsing is a backend change; pasting text works
  today).

## 7. Study plan

- **Screens:** Study tab, topic list, new, detail, edit. Sweep 5/5.
- **Tested:** topic create (26); minutes from a linked daily log, 1h 30m of 4h (31); resource added to a topic (36);
  search opens the topic (69).
- **Not tested:** linking a date range of plan days.
- **Result:** PASS. **Score 57.5 %.**

## 8. Daily log

- **Screens:** list, new, detail, edit, weekly productivity. Sweep 5/5.
- **Tested:** entry with native time pickers; Study and dashboard totals update (11); entry linked to a topic
  feeds the topic and Analytics (31, flow E).
- **Not tested:** daily-log edit and delete on the device.
- **Result:** PASS. **Score 57.5 %.**

## 9. Goals (targets)

- **Screens:** list, new, detail with milestones, edit. Sweep 4/4.
- **Tested:** create; add two milestones and tick one (25, after fix 4); goal hours rise when a linked task is
  completed (27, flow A); roadmap creates a salary goal (55).
- **Not tested:** goal edit and delete on the device.
- **Result:** PASS. **Score 57.5 %.**

## 10. Tasks

- **Screens:** list, new, detail, edit, task board. Sweep 5/5.
- **Tested:** create linked to a goal and topic (26); delete with confirmation (28); board shows the revision task
  (23).
- **Result:** PASS. **Score 57.5 %.**
- **Difference from wireframe 50:** the website has no task kanban, so mobile groups tasks by Overdue, Today and
  Upcoming (P3-04).

## 11. My Schedule

- **Screens:** today, agenda, routines, recurring schedules (list/new/detail/edit), task detail, missed and
  recovery, plans, report, insights, daily review. Sweep 13/13.
- **Tested:** Start, Pause, Resume, Complete, Reopen, Skip with reason, Reschedule, notes (27–28, 32, 42); completed
  task survives a restart (29); one-off Busy day switches the template (30); recurring schedule, pause and delete
  (40, 44); missed task recovery (41); reschedule onto a taken day shows a clear message (43, fix 8); daily review
  saves to the journal and updates on second save (45); report, insights, plans (46); conflict check (61, fix 11);
  notification reminder from the cron (70).
- **Unit-tested:** every task action's request body, the reschedule message and the conflict check (12 tests).
- **Not tested:** editing routine templates beyond the one-off day.
- **Result:** PASS. **Score 68.1 %.**
- **Observation:** times use the account timezone, like the website. A new account keeps the API default until you
  set your timezone in Settings → Preferences.
- **You need to:** set your timezone in Settings on the real account.

## 12. Gym / fitness (exercise category)

- **Screens:** part of My Schedule (task category "exercise").
- **Tested:** exercise task create, skip with a typed reason, reopen, delete (28, `36-schedule-workout.png`).
- **Result:** PASS. **Score 42.5 %.** The website has no separate gym module; mobile matches that.

## 13. Analytics

- **Screens:** Analytics (overview, applications, interviews, study tabs; date ranges; CSV). Sweep 1/1.
- **Tested:** overview and study tab after data entry (12, after fix 1); study hours equal the sum of logs (31);
  CSV export opens the share sheet and the file is removed at logout (13, 18).
- **Not tested:** custom date range picker on the device.
- **Result:** PASS. **Score 55.0 %.**

## 14. Calendar & events

- **Screens:** month calendar, event list/new/detail/edit. Sweep 5/5.
- **Tested:** month grid and day list from real data (33, after fix 5); event with an end time created (47, after
  fix 9).
- **Result:** PASS on the local API only. **Score 42.5 %.**
- **Important:** fix 9 is in the shared schema. **Until it is deployed, nobody can create a calendar event with an
  end time, on the website or on mobile.**
- **Observation:** event times are listed in the account timezone, while the form uses the device timezone (the
  website does the same with the browser timezone).
- **You need to:** approve deploying the shared `endsAt` fix (P1-05).

## 15. Notes

- **Screens:** list, new, detail (formatted), edit. Sweep 4/4.
- **Tested:** markdown note with a heading, list and bold, linked to a topic (35); edit (60); a note written in the
  website's editor (TipTap) renders formatted on mobile, and deleting it on mobile removes it for the website (65).
- **Result:** PASS. **Score 42.5 %.**

## 16. Resources

- **Screens:** list, new, detail, edit. Sweep 4/4.
- **Tested:** video resource create; "Add to study plan" links it to a topic (36).
- **Unit-tested:** the resource → study plan request.
- **Result:** PASS. **Score 51.7 %.**

## 17. Settings & account

- **Screens:** More tab, settings home, profile, account, appearance, preferences, notification preferences,
  connected accounts, data. Sweep 9/9.
- **Tested:** dark theme across screens (17); profile photo upload and display (39, after fixes 6–7).
- **Not tested:** password change, account deletion and data export on the device (deliberately not run as
  destructive actions); changing preferences and checking the website.
- **Result:** PASS (display, theme, photo). **Score 40.0 %.**
- **You need to:** try a password change and a data export on a test account before release.

## 18. Developer dashboard

- **Screens:** Developer dashboard. Sweep 1/1.
- **Tested:** counts and recent changes after a code change (24, flow F).
- **Result:** PASS. **Score 55.0 %.**

## 19. Code changes & microservices

- **Screens:** list/new/detail/edit for both. Sweep 8/8 (`079-r_code-changes.png` shows the seeded change with
  environment filters).
- **Tested:** service create, code change create, edit to Deployed (24).
- **Not tested:** delete on the device.
- **Result:** PASS. **Score 57.5 %.**

## 20. Journal

- **Screens:** list, new, detail, edit. Sweep 4/4.
- **Tested:** create with mood and a "What I learned" item, edit, delete (34); the schedule daily review writes here
  (45).
- **Unit-tested:** reflection items are sent on create and not on edit (this found a real bug, now fixed).
- **Result:** PASS. **Score 57.5 %.**

## 21. Weak points & assessments

- **Screens:** list, new, detail, edit. Sweep 4/4.
- **Tested:** a low interview score creates a weak point with a revision date (7–8, flow B); it shows in schedule
  insights (46, 54).
- **Not tested:** manual weak-point edit and resolve on the device.
- **Result:** PASS. **Score 57.5 %.**

## 22. Communication

- **Screens:** list, new, detail, edit. Sweep 4/4.
- **Tested:** sentence practice create; list stats update (37); HR practice tracked turn recorded here (54).
- **Not tested:** audio recording and the speaking assessment.
- **Result:** PASS for text practice. **Score 42.5 %.**

## 23. Notifications (in-app)

- **Screens:** notification list, bell badge. Sweep 1/1.
- **Tested:** empty state (22); the cron created a task reminder, the bell showed 1 unread, tapping opened My
  Schedule and marked it read (70).
- **Not tested on the device:** phone notifications (push or local) — **not built**. `expo-notifications` is
  installed but unused.
- **Result:** PASS for in-app notifications. **Score 42.5 %.**
- **You need to:** decide P2-01: build local reminders with `expo-notifications` (no backend change), add remote push
  later (backend change), or remove the package.

## 24. Global search

- **Screens:** search. Sweep 1/1.
- **Tested:** "Acme" finds the company, application and interview (21); "queue" finds the resource, topic, daily
  log and interview, and tapping a result opens it (69).
- **Result:** PASS. **Score 42.5 %.**

## 25. Cross-cutting checks

- **Web ⇄ mobile:** records created, edited and deleted on either side show up on the other (63–67), checked through
  the website's own API session. The website UI was not opened.
- **App lifecycle:** background and resume keeps the screen and session (58); portrait lock (59); "Discard
  changes?" on a dirty form (62). Offline: start-up and logout while offline are unit-tested; the offline banner and
  refetch on reconnect were not tested on the device.
- **Security:** tokens live in SecureStore, not AsyncStorage; logout clears token, cache and files; no secrets in the
  app bundle (`12_SECURITY_REVIEW.md`).

---

## Your action list

Nothing below was done without you. Ticking these off is what moves the app from "works on the emulator" to
releasable.

### Approvals (blocking)

- [ ] **Deploy the API token-mode change (P1-04).** Without it the app cannot sign in to production. Files:
      `apps/api/src/lib/session.ts`, `middleware/auth.ts`, `routes/auth.ts`, `routes/me.ts`; 7 new API tests.
- [ ] **Deploy the shared calendar `endsAt` fix (P1-05).** It also fixes event creation on the website today.
- [ ] **Forgot-password fix (P0-01).** Approve an emailed-code reset (needs an email provider), or disable the route in
      production until then.
- [ ] **Approve a commit** of `apps/mobile`, `docs/mobile` and the API/shared changes. Nothing is committed or pushed.

### Decisions

- [ ] Device notifications: build local reminders, plan remote push, or remove `expo-notifications` (P2-01).
- [ ] Resume PDFs: keep paste-only, add an on-device PDF reader, or parse on the server (P2-03).
- [ ] Mobile Google/GitHub sign-in (P2-02, backend change).
- [ ] Offline reading after a restart (P2-04, optional).
- [ ] Website wording: the website still says "1 days", "Working day day" and "1 benchmarks"; fix it there too if
      you want both to match.

### Testing only you can do

- [ ] Open the website (`pnpm --filter web dev` with the local API), sign in with a synthetic account and compare
      screens with the app (P1-03).
- [ ] Install the debug build on a **physical Android phone** and repeat the main paths.
- [ ] Test on **iOS**: needs a Mac with Xcode or an EAS development build (P1-02). Until then iOS stays UNVERIFIED.
- [ ] On a test account: password change, data export, account deletion, session expiry, communication audio.
- [ ] After deploying, run the app against production with your own account and set your timezone in Settings.

### Before a store release (`10_RELEASE_CHECKLIST.md`)

- [ ] Production API URL (https) set through `EXPO_PUBLIC_API_URL`, release signing keys, app icons checked.
- [ ] Privacy policy and store data-safety answers (the app stores salary and resume data on your server).
- [ ] Release build smoke test (debug-only warning toasts do not appear there).

### Housekeeping

- [ ] The route-sweep screenshots in `evidence/android/sweep/` are 18 MB. Keep them, compress them, or leave them out
      of the commit.
