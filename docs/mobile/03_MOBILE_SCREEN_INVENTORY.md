# 03 — Mobile screen inventory

Sources: the two wireframe boards (screens 01–78, groups A–O) and the website routes in
`apps/web/src/app/router.tsx`. Route paths are relative to `apps/mobile/src/app`. Generic resource screens use one
route set for every resource: `r/[resource]/index.tsx` (list), `r/[resource]/[id].tsx` (detail) and
`r/[resource]/edit.tsx` (create, or edit when `id` is passed).

**Numbering:** the boards skip **39 and 40**. Group G ends at 38 and group H starts at 41, so there are
76 numbered wireframe screens; no screen is missing from the boards.

**Status values:** *Implemented* means the screen exists, calls real API routes and passes the route smoke test
(mounts while loading and after an API error). Screens exercised on the Android emulator are listed with
screenshots in `09_TEST_REPORT.md`; every other screen is UNVERIFIED on Android, and every screen is UNVERIFIED on iOS.
*Different* means the screen exists but differs from the wireframe for a documented reason.

## Wireframe screens

| # | Wireframe | Mobile route | Status / note |
| --- | --- | --- | --- |
| 01 | Splash | `expo-splash-screen` (app.json) + `_layout.tsx` session bootstrap | Implemented |
| 02 | Onboarding | `(auth)/index.tsx` | Implemented |
| 03 | Login | `(auth)/login.tsx` | Implemented |
| 04 | Sign up | `(auth)/signup.tsx` | Implemented |
| 05 | Forgot password | `(auth)/forgot-password.tsx` | Implemented; backend flow is insecure (P0-01) |
| 06 | Reset password | Same screen as 05 | Different: the API has no token-based reset (P3-05) |
| 07 | Bottom navigation | `(app)/(tabs)/_layout.tsx` — Home, My Schedule, Job Tracker, Study, More | Implemented |
| 08 | Global search | `(app)/search.tsx` | Implemented |
| 09 | Notifications | `(app)/notifications.tsx` | Implemented (in-app; no device push, P2-01) |
| 10 | Side menu | `(app)/(tabs)/more.tsx` | Different: a More tab replaces the drawer |
| 11 | Theme settings | `(app)/settings/appearance.tsx` | Implemented |
| 12 | Empty search state | `(app)/search.tsx` empty state | Implemented |
| 13 | Main dashboard | `(app)/(tabs)/index.tsx` (`features/dashboard/DashboardScreen.tsx`) | Implemented |
| 14 | Dashboard empty | Dashboard empty states | Implemented |
| 15 | Dashboard loading | Dashboard skeletons | Implemented (smoke-tested) |
| 16 | Dashboard error | Dashboard `ErrorState` with retry | Implemented (smoke-tested) |
| 17 | Customise widgets | `(app)/dashboard/customise.tsx` | Implemented |
| 18 | Dashboard configuration | `(app)/dashboard/customise.tsx` | Same screen as 17 |
| 19 | Companies list | `r/companies` | Implemented (search + status filter) |
| 20 | Company detail | `r/companies/[id]` | Implemented |
| 21 | Add/edit company | `r/companies/edit` | Implemented |
| 22 | Delete company confirmation | Confirm dialog on detail | Implemented |
| 23 | Company filters | Filter chips on the list | Implemented |
| 24 | Applications list | `r/applications` (with stats summary) | Implemented |
| 25 | Application detail | `r/applications/[id]` (timeline, documents) | Implemented |
| 26 | Add application | `r/applications/edit` | Implemented |
| 27 | Edit application | `r/applications/edit?id=` | Implemented |
| 28 | Change application status | `StatusChanger` on detail (`PATCH /applications/:id/status`) | Implemented |
| 29 | Interview list | `r/interviews` (with stats summary) | Implemented |
| 30 | Interview detail | `r/interviews/[id]` | Implemented |
| 31 | Add/edit interview | `r/interviews/edit` | Implemented |
| 32 | Attach interview document | `Documents` on interview detail | Implemented |
| 33 | Interview preparation and feedback | Interview fields + `AssessmentRecorder` (`POST /assessments`) | Implemented |
| 34 | Study plan list | `(app)/(tabs)/study.tsx`, `r/study-topics` | Implemented |
| 35 | Study topic detail | `r/study-topics/[id]` (milestones, plan days) | Implemented |
| 36 | Add study topic | `r/study-topics/edit` | Implemented |
| 37 | Study resources list | `r/resources` (stats, type and category filters) | Implemented |
| 38 | Add study resource | `r/resources/edit` | Implemented |
| 39–40 | *Not on the boards* | — | — |
| 41 | Daily log overview | `r/daily-logs` | Implemented |
| 42 | Add daily log entry | `r/daily-logs/edit` | Implemented |
| 43 | Edit daily log entry | `r/daily-logs/edit?id=` | Implemented |
| 44 | Weekly productivity | `(app)/study/productivity.tsx` | Implemented |
| 45 | Calendar view | `(app)/calendar.tsx` | Implemented |
| 46 | Tasks list | `r/tasks` | Implemented |
| 47 | Add task | `r/tasks/edit` (live conflict check) | Implemented |
| 48 | Edit task | `r/tasks/edit?id=` | Implemented |
| 49 | Task detail | `r/tasks/[id]`, `(app)/schedule/task/[id].tsx` | Implemented |
| 50 | Kanban board | `(app)/study/board.tsx` | Different: grouped by Overdue/Today/Upcoming; the website has no kanban (P3-04) |
| 51 | Goals list | `r/targets` | Implemented |
| 52 | Goal detail | `r/targets/[id]` | Implemented |
| 53 | Add/edit goal | `r/targets/edit` | Implemented |
| 54 | Milestones timeline | `Milestones` on goal and study topic detail | Implemented |
| 55 | Weekly plan | My Schedule week view + `(app)/schedule/plans.tsx` | Implemented |
| 56 | Notes list | `r/notes` | Implemented |
| 57 | Note detail | `r/notes/[id]` | Implemented |
| 58 | Add/edit note | `r/notes/edit` | Implemented |
| 59 | Search notes | Search on `r/notes` + global search | Implemented |
| 60 | Resources library | `r/resources` | Implemented |
| 61 | Analytics dashboard | `(app)/analytics.tsx` (overview, CSV export) | Implemented |
| 62 | Applications analytics | `analytics?section=applications` | Implemented |
| 63 | Study analytics | `analytics?section=study` | Implemented |
| 64 | Personal growth | `analytics?section=targets`, `activity`, `time` | Implemented |
| 65 | Developer dashboard | `(app)/dev.tsx` | Implemented |
| 66 | Code changes list | `r/code-changes` (with stats summary) | Implemented |
| 67 | Add code change | `r/code-changes/edit` (files, environment, status) | Implemented |
| 68 | Code change detail | `r/code-changes/[id]` | Implemented |
| 69 | Journal list | `r/journal` (with monthly summary) | Implemented |
| 70 | Add journal entry | `r/journal/edit` | Implemented |
| 71 | Weak points tracker | `r/weak-points` (progress history and updates) | Implemented |
| 72 | Communication practice | `r/communication` (with stats summary) | Implemented |
| 73 | Profile settings | `(app)/settings/profile.tsx` (avatar upload) | Implemented |
| 74 | App settings | `(app)/settings/preferences.tsx`, `appearance.tsx` | Implemented |
| 75 | Security & account | `(app)/settings/account.tsx`, `connections.tsx`, `data.tsx` | Implemented |
| 76 | Notification settings | `(app)/settings/notifications.tsx` | Implemented |
| 77 | Error / delete confirmation | Shared `ErrorState` and `confirm()` | Implemented |
| 78 | Final empty state | Shared `EmptyState` | Implemented |

## Website modules not on the wireframes

| Module | Mobile routes | Status / note |
| --- | --- | --- |
| My Schedule | `(tabs)/schedule.tsx` (today timeline; today/week/month summaries), `schedule/agenda.tsx` (calendar and agenda for any range), `routines.tsx` (recurring and templates), `missed.tsx` (missed, overdue, recovery), `plans.tsx`, `insights.tsx`, `report.tsx`, `review.tsx`, `task/[id].tsx` | Implemented |
| Salary Intelligence | `salary/index.tsx` (overview, calculator), `profile.tsx` (profile, resume analysis), `market.tsx`, `practice.tsx` (HR negotiation coach), `offers.tsx` (offers, comparison, negotiations), `roadmap.tsx`; add/edit through `r/salary-*` | Implemented; resume needs pasted text (P2-03) |
| Gym / fitness | The schedule category `exercise` (shared enum) in My Schedule, routines and reports | Implemented as a category; the API has no dedicated workout endpoints, so no separate gym screens were built |
| Microservices | `r/microservices` | Implemented |
| Calendar events | `r/calendar-events`, `(app)/calendar.tsx` | Implemented |
| Expenses, split money, borrow/lend, finance, personal projects | — | Not present in this website or API; nothing to port |

## Counts

- Wireframe screens: 76 numbered (01–78 without 39–40). Mapped: 76. Different by design: 4 (06, 10, 50, 18 shares 17).
- App route files: 42 screens (excluding layouts), all covered by the route smoke test.
