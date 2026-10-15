# 01 — Website feature inventory

Source of truth: `apps/web/src/app/router.tsx` (routes), the page components under `apps/web/src/features`, and
the API routes they call (`02_API_ENDPOINT_MATRIX.md`). Audited 2026-10-10.

| # | Feature | Website route | Main capabilities | API groups |
| --- | --- | --- | --- | --- |
| 1 | Authentication | `/login`, `/signup`, `/forgot-password` | Email and password sign-in and sign-up, password reset, OAuth sign-in (Google/GitHub when configured), remember me | `/auth/*` |
| 2 | Dashboard | `/` | KPIs, pipeline, upcoming interviews, today's schedule, goals, study, activity; widget customisation | `/dashboard`, `/me/preferences` |
| 3 | Companies | `/companies` | CRUD, status, ratings, contacts, application and interview stats | `/companies`, `/applications/stats`, `/interviews/stats` |
| 4 | Applications | `/applications` | CRUD, status changes with notes, timeline, documents, stats | `/applications`, `/documents`, `/uploads` |
| 5 | Interviews | `/interviews` | CRUD, rounds, prep notes, feedback, documents, question scoring, stats | `/interviews`, `/assessments`, `/documents` |
| 6 | Salary Intelligence | `/salary-intelligence?tab=` | Profile, resume analysis (PDF text extracted in the browser), market benchmarks, job posts, calculator, HR negotiation practice, offers and comparison, negotiations and follow-ups, skill roadmap | `/salary/*` |
| 7 | Study plan | `/study-plan` | Topics, milestones, stats, day-by-day plans | `/study-topics`, `/schedule/plans` |
| 8 | Daily log | `/daily-log` | Study log CRUD, productivity | `/daily-logs`, `/study-topics/stats` |
| 9 | Goals (targets) | `/targets` | CRUD, milestones, progress | `/targets` |
| 10 | Tasks | `/tasks` | CRUD, filters, conflict check | `/tasks`, `/schedule/check` |
| 11 | My Schedule | `/schedule` | Timeline, calendar views, task actions (start, pause, resume, complete, skip, reschedule), routines and templates, missed and overdue with recovery, plans, insights, reports, daily review, settings | `/schedule/*` |
| 12 | Gym / fitness | within `/schedule` | `exercise` schedule category with planned vs done time in reports | `/schedule/*` |
| 13 | Analytics | `/analytics` | Sections (overview, applications, interviews, study, activity, targets, time), date ranges, CSV export | `/analytics/*` |
| 14 | Calendar | `/calendar` | Combined calendar feed, events CRUD | `/calendar`, `/calendar-events` |
| 15 | Notes | `/notes` | CRUD, categories, pinning, markdown content | `/notes` |
| 16 | Resources | `/resources` | CRUD, type and category filters, category stats, bookmark, read, add to study plan | `/resources` |
| 17 | Settings | `/settings` | Profile and avatar, email, password, preferences, notification settings, connected accounts, export, delete account, appearance | `/me/*`, `/uploads` |
| 18 | Developer dashboard | `/dev` | Weekly dev KPIs, services, tasks, study | `/dashboard/dev` |
| 19 | Code changes | `/code-changes` | CRUD with files, environments, status; microservices; stats | `/code-changes`, `/microservices` |
| 20 | Journal | `/journal` | Entries with learned / challenge / next-step items, monthly stats | `/journal` |
| 21 | Weak points | `/weak-points` | CRUD, progress history, assessments | `/weak-points`, `/assessments` |
| 22 | Communication | `/communication` | Sentences, vocabulary, speaking sessions, review, stats | `/communication` |
| 23 | Notifications | header bell | List, mark read, mark all read, open link | `/notifications` |
| 24 | Global search | header search | Search across modules | `/search` |
| — | Tags | inside forms | Tag input with suggestions from existing tags | `/tags` (GET) |

Modules named in the brief as candidates (expenses, split money, borrow/lend, finance trackers, personal projects,
sprint tracking) do **not** exist in this website or API. Sprint and environment tracking exist only as part of
code changes.
