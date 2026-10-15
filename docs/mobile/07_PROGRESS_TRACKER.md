# 07 — Progress tracker

Last updated: 2026-10-11. Every number below comes from evidence in the repository: the endpoint
matrix (`02_API_ENDPOINT_MATRIX.md`, generated from the real router), Jest runs, and an Android emulator run
against the local API, all recorded in `09_TEST_REPORT.md` (screenshots in `evidence/android/`). iOS has never run.

## Overall status

| Item | Value |
| --- | --- |
| Website features audited | 24 (see `01_WEBSITE_FEATURE_INVENTORY.md`) |
| Mapped to mobile screens | 24 of 24 |
| Fully implemented and verified | **0** — no feature has device verification or a verified cross-module flow |
| Implemented, partially verified | 24 |
| Not started | 0 |
| Blocked | 0 features; specific actions are blocked (see `08_PENDING_FEATURES.md`) |
| Verified on Android | **PARTIAL** — main path of all 24 features exercised on an Android 15 emulator against local `wrangler dev` (71 scenarios, flows A–F, all 115 routes opened with seeded data); some secondary actions and a physical phone not tested |
| Verified on iOS | **UNVERIFIED** — no macOS/Xcode available; never run |
| Evidence-weighted completion | **54.0 %** (mean of the 24 rows below; 52.8 % after the second Android session, 40.4 % after the first, 27.8 % before any device run) |
| Remaining P0 | 1 (password reset without verification — backend) |
| Backend changes for mobile | Opt-in bearer-token sessions (local, not deployed; API suite 188/188 passing) |
| Shared fixes found by mobile testing | Calendar `endsAt` limit in `packages/shared` (local, not deployed; P1-05) |

## Completion methodology

Weights: UI 15, API 25, functional workflow 25, cross-module 15, automated tests 10, device 10.
Points are awarded only for the evidence listed here.

| Criterion | Points awarded | Evidence required |
| --- | --- | --- |
| UI (15) | 7.5 | Every screen of the feature mounts in its loading and error states (route smoke test). |
| | 15 | Additionally, a test renders the screen with API data and asserts what is shown. |
| API (25) | 12.5 | Every call the feature makes matches a real API route (`02_API_ENDPOINT_MATRIX.md`, 0 mismatches). |
| | 25 | Additionally exercised from the app against the running local API (Android run, `09_TEST_REPORT.md`). |
| Workflow (25) | 25 × tested ÷ listed actions | An automated interaction, payload or store test passes for the action (device runs do not count here). Authentication lists login, sign-up, reset, logout and expiry (logout and expiry tested). |
| Cross-module (15) | 15 | The feature takes part in a flow A–F that was run end to end on Android: A (goal → study topic → linked schedule task → completion → goal hours), B (interview → assessment → weak point → revision task in My Schedule), C (company → application → status → interview), E (routine override → schedule template → daily log → topic minutes and analytics) and F (microservice → code change → developer dashboard) and D (salary profile → offer → linked application, opened from the offer). Records were checked from the website's cookie API session (create, edit, delete both ways), not in the website UI. |
| Tests (10) | 2.5 / 5 / 10 | Smoke only / smoke plus config or unit tests / feature-specific interaction tests. |
| Device (10) | 5 | The feature's main path ran on the Android emulator with a screenshot. 10 needs iOS too, which has not run. |

No criterion was treated as N/A, so no weights were normalised.

## Feature matrix

| Feature | UI | API | Workflow | Cross-module | Tests | Device | Completion | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Authentication | 7.5 | 25 | 10 (2/5) | 0 | 10 | 5 | 57.5 % | Android: sign-up, logout, login, guarded deep link |
| Dashboard | 7.5 | 25 | 0 | 0 | 2.5 | 5 | 40.0 % | Android: real KPIs after data entry |
| Companies | 7.5 | 25 | 0 | 15 | 5 | 5 | 57.5 % | Android: create; flow C |
| Applications | 7.5 | 25 | 3.6 (1/7) | 15 | 10 | 5 | 66.1 % | Android: create, status change with timeline; flow C |
| Interviews | 7.5 | 25 | 0 | 15 | 5 | 5 | 57.5 % | Android: create from application, record score; flows B, C |
| Salary Intelligence | 15 | 25 | 20.5 (9/11) | 15 | 10 | 5 | 90.5 % | Android: profile, hub KPIs, offers, benchmark (with range validation), negotiation and follow-up task, practice (tracked and untracked), roadmap, resume text analysis; flow D |
| Study plan | 7.5 | 25 | 0 | 15 | 5 | 5 | 57.5 % | Android: topic create; minutes from daily log; flows A, E |
| Daily log | 7.5 | 25 | 0 | 15 | 5 | 5 | 57.5 % | Android: create with native time pickers and topic; flow E |
| Goals (targets) | 7.5 | 25 | 0 | 15 | 5 | 5 | 57.5 % | Android: create, milestones add and toggle, hours from completed task; flow A |
| Tasks | 7.5 | 25 | 0 | 15 | 5 | 5 | 57.5 % | Android: create linked to goal and topic, delete with confirm; flow A |
| My Schedule | 7.5 | 25 | 5.6 (2/9) | 15 | 10 | 5 | 68.1 % | Android: every task action, conflict check, recurring schedule, missed and recovery, report, insights, plans, daily review, one-off routine day; flows A, B, E |
| Gym / fitness (exercise category) | 7.5 | 25 | 0 | 0 | 5 | 5 | 42.5 % | Android: exercise task create, skip, reopen, delete |
| Analytics | 7.5 | 25 | 0 | 15 | 2.5 | 5 | 55.0 % | Android: overview, study tab, CSV export; study hours match the logs; flow E |
| Calendar & events | 7.5 | 25 | 0 | 0 | 5 | 5 | 42.5 % | Android: month grid (after fix) and day list from real data; event create (after the shared-schema fix) |
| Notes | 7.5 | 25 | 0 | 0 | 5 | 5 | 42.5 % | Android: create with markdown rendering and topic link; edit |
| Resources | 7.5 | 25 | 4.2 (1/6) | 0 | 10 | 5 | 51.7 % | Android: create video resource, link to study topic |
| Settings & account | 7.5 | 25 | 0 | 0 | 2.5 | 5 | 40.0 % | Android: dark theme; profile photo upload and display (after fixes) |
| Developer dashboard | 7.5 | 25 | 0 | 15 | 2.5 | 5 | 55.0 % | Android: counts and recent changes after a code change; flow F |
| Code changes & microservices | 7.5 | 25 | 0 | 15 | 5 | 5 | 57.5 % | Android: service create, code change create and edit; flow F |
| Journal | 7.5 | 25 | 10 (2/5) | 0 | 10 | 5 | 57.5 % | Android: create with mood and learned item, edit, delete |
| Weak points & assessments | 7.5 | 25 | 0 | 15 | 5 | 5 | 57.5 % | Android: low score created weak point and revision; flow B |
| Communication | 7.5 | 25 | 0 | 0 | 5 | 5 | 42.5 % | Android: sentence practice create; list stats |
| Notifications (in-app) | 7.5 | 25 | 0 | 0 | 5 | 5 | 42.5 % | Android: empty state; cron task reminder shown, opened and marked read |
| Global search | 7.5 | 25 | 0 | 0 | 5 | 5 | 42.5 % | Android: finds company, application, interview, resource, topic and daily log; result opens detail |

"Implemented" means the screens and API calls exist in code. It does not mean verified. No feature is COMPLETE:
none has iOS evidence, and most actions still lack automated tests.

## Function-level matrix (features with tested actions)

Endpoints for every other feature are listed per call site in `02_API_ENDPOINT_MATRIX.md`.

### Salary Intelligence

| Action | Implementation | Endpoint | Test | Result |
| --- | --- | --- | --- | --- |
| Load summary and KPIs | `src/app/(app)/salary/index.tsx` | `GET /salary/summary` | `salary.screens.test.tsx` "loads the summary for the selected salary type…" | Pass |
| Switch salary type, open sub-screens | same | `GET /salary/summary?type=` | "refetches with the new type and opens sections from KPI cards" | Pass |
| Expected-CTC calculator | `features/salary/components.tsx` `Calculator` | none (local maths) | "calculator derives the change from the user inputs only" | Pass |
| Profile validation blocks save | `salary/profile.tsx` | `PUT /salary/profile` | "blocks inconsistent figures on the device and does not call the API" | Pass |
| Profile save converts LPA to rupees | same | `PUT /salary/profile` | "saves LPA inputs as whole rupees" | Pass |
| HR practice answer and next turn | `salary/practice.tsx` | `POST /salary/practice` | "posts the answer for the current turn and shows the server feedback" | Pass |
| Plan a roadmap skill | `salary/roadmap.tsx` | `POST /salary/roadmap/plan` | "plans a skill into My Schedule with a new goal" | Pass |
| Resume analysis (pasted text) | `salary/profile.tsx` `ResumeSection` | `POST /salary/resume` | "sends pasted resume text for analysis without a file"; Android run (`64-resume-analysis.png`) | Pass; PDF attach path not run on the device |
| Market benchmark create/edit/delete | `salary/market.tsx`, generic forms | `/salary/benchmarks` | Config/schema tests (range rule); Android run (range error, create, list row) | Verified on Android only (create); edit and delete not run |
| Offer comparison | `salary/offers.tsx` | `GET /salary/offers` | Smoke only; Android run (create offer, comparison, detail, linked application) | Verified on Android only |
| Negotiation follow-up task | `salary/offers.tsx` | `POST /salary/negotiations/:id/follow-up-task` | "adds the follow-up to My Schedule only after confirmation", "does not call the API when the confirmation is cancelled"; Android run (task in agenda; second tap refused by the API) | Pass |

### My Schedule

| Action | Implementation | Endpoint | Test | Result |
| --- | --- | --- | --- | --- |
| Load day/week/month items | `features/schedule/ScheduleHome.tsx` | `GET /schedule/items` | Smoke only; Android run | Verified on Android only |
| Start / pause / resume / complete / skip / reschedule | `features/schedule/components.tsx`, `schedule/missed.tsx` (`useTaskAction`) | `POST /schedule/tasks/:id/action` | `actions.test.tsx` (body for every action; reschedule conflict message); Android run (all actions) | Pass |
| Conflict check while editing | `features/schedule/components.tsx` `TaskConflicts` | `POST /schedule/check` | `actions.test.tsx` `TaskConflicts` (request and notice; no request without a time); Android run (`66-conflict-check.png`) | Pass |
| Routine templates and one-off days | `schedule/routines.tsx` | `GET/PUT /schedule/settings` | Smoke only; Android run (one-off Busy day changed today's template and study target) | Verified on Android only |
| Recurring tasks CRUD | `recurrences` config | `/schedule/recurrences` | Registry schema tests; Android run (create, pause, delete) | Verified on Android only |
| Missed and overdue, recovery | `schedule/missed.tsx` | `GET /schedule/missed`, `POST /schedule/recovery/apply` | Smoke only; Android run (proposal applied) | Verified on Android only |
| Study plan day breakdown and range linking | `schedule/plans.tsx` | `/schedule/plans…` | Smoke only; Android run (day breakdown; range linking not run) | Partly verified on Android only |
| Insights, report, daily review | `schedule/insights.tsx`, `report.tsx`, `review.tsx` | `/schedule/insights`, `/schedule/report`, `/schedule/review` | Smoke only; Android run (all three; review create then update) | Verified on Android only |
| Exercise (gym) category | shared `SCHEDULE_CATEGORIES` enum | same endpoints | Enum shared with API; Android run (create, skip, reopen, delete) | Verified on Android only |

### Changes in this milestone

- Added list summaries matching the website's stats strips: applications, interviews, resources,
  code changes, journal (current month) and communication.
- Added "Add to study plan" on resource detail (`POST /resources/:id/add-to-study-plan`).
- Added a category filter on resources and existing-tag suggestions in tag fields (`GET /tags`).
- Added the endpoint matrix generator and the parity tests (`features/common/__tests__/parity.test.tsx`).
- Logout and session expiry now also delete cached exports and downloads; covered by `core/__tests__/session.test.ts`.
- Android emulator run against local `wrangler dev` (2026-10-11). It found three layout and label defects, all fixed:
  see `09_TEST_REPORT.md`.
- Added `core/__tests__/config.test.ts` for API URL rules (https required in release builds).
- Second Android session (2026-10-11): flows A, E and F, schedule actions, gym, routines, calendar, notes,
  resources, journal, communication, document and photo upload. It found four more defects, all fixed: the keyboard
  covering inputs, the calendar's missing Sunday column, every file upload failing, and the profile photo never
  loading. Added `core/__tests__/files.test.ts` for the upload body.
- Third Android session (2026-10-11): recurring schedules, missed and recovery, resume and reschedule, report,
  insights, plans, daily review, calendar event, flow D and the rest of Salary Intelligence (benchmark,
  negotiation and follow-up task, practice, roadmap, resume text). It found three defects, all fixed: a bare
  "Duplicate value" on reschedule, calendar events with an end time rejected by the shared schema (website too;
  local fix awaiting approval), "1 days" on Plans, and "Working day day" in the conflict notice. Also checked: conflict
  check, note edit, the discard prompt, background/foreground and the portrait lock. Added
  `features/schedule/__tests__/actions.test.tsx` and three salary screen tests (resume text, follow-up confirm and cancel).
