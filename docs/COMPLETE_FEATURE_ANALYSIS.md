# ProgressStack — Complete Feature Analysis

**Analysis date:** 2026-10-05 (UTC)  
**Git commit:** baseline `46851f1` + master full-stack audit fixes (task `status` open-list exclusion, invalidation, A11Y, visual suite; migration `0008_task_status`)  
**Environment analyzed:** Local repository source (apps/web, apps/api, packages/shared, D1 migrations, wrangler.jsonc, tests).  
**Method:** Trace UI → React Query → `/api` client → Hono routes → Zod/shared schemas → Drizzle/D1/R2. Claims below reflect implemented code, not design intent.  
**Prior docs consulted (supporting only):** `docs/FEATURES.md`, `docs/QA_MASTER_TEST_RECORD.md`, `docs/SECURITY.md`, `docs/OAUTH_SETUP.md`, `docs/MASTER_FULLSTACK_QA_REPORT.md`. Where they conflict with source, **source wins**.

**Modules discovered:** ~28 user-facing feature areas across 20 SPA routes + auth routes, ~38 DB tables (+ FTS5 virtual table), and a Worker API with generic CRUD plus specialized aggregates.

**Master audit (2026-10-05):** P0=0, P1=0 open, P2 fixed for cancelled-task open lists / pickers / reminders, Tasks status UX, A11Y-001 stability, visual key-page screenshots. Release: **READY WITH ACCEPTED ITEMS** (OAuth secrets, CSRF Origin allow-list, full 15×N visual matrix, some capped pickers). See `docs/MASTER_FULLSTACK_QA_REPORT.md`.

---

## 1. SYSTEM ARCHITECTURE

### Overview

ProgressStack is a **monorepo SPA + Cloudflare Worker API**:

| Layer | Technology | Location |
|---|---|---|
| Frontend | React 19, Vite 8, React Router 7, TanStack Query 5, Tailwind 4, TipTap, Recharts, Radix, react-hook-form | `apps/web` |
| Shared | Zod schemas, enums, labels, TypeScript types | `packages/shared` |
| Backend | Hono on Cloudflare Workers (`nodejs_compat`) | `apps/api` |
| Database | Cloudflare D1 (SQLite) via Drizzle ORM | `apps/api/src/db/schema.ts`, migrations `0000`–`0008` |
| Files | Cloudflare R2 (`FILES` binding) | `apps/api/src/routes/files.ts` |
| Auth | HttpOnly cookie session (`ps_session`), PBKDF2 passwords, optional Google/GitHub OAuth | `auth.ts`, `oauth.ts`, `session.ts` |
| Automation | Hourly cron (`0 * * * *`) | `apps/api/src/scheduled.ts`, `wrangler.jsonc` triggers |
| Assets | Worker serves `apps/web/dist` as SPA (`ASSETS`), `run_worker_first: ["/api/*"]` | `wrangler.jsonc` |

### Request flow

```
Browser
  → React SPA (Vite; lazy route pages)
  → api.get/post/patch/del/upload (`apps/web/src/lib/api.ts`, credentials: same-origin)
  → Hono Worker (`/api/*`)
  → secureHeaders() + D1 client binding
  → authMiddleware (except public auth/health)
  → Zod validate (shared schemas) where registered
  → Business logic / registerCrud
  → D1 and/or R2
  → JSON response
  → TanStack Query cache
  → UI (with QueryState / toasts / invalidation)
```

### Frontend layer

- **Routing:** `createBrowserRouter` in `apps/web/src/app/router.tsx`. Auth pages are public; everything under `/` uses `AppShell`, which redirects unauthenticated users to `/login`.
- **Code splitting:** Feature pages lazy-loaded via `React.lazy` + `Suspense`. TipTap (`NoteEditor`), Recharts donut (`DonutChart`), auth pages, and `CommandMenu` are separately lazy-loaded.
- **State:** Server state via TanStack Query. Auth/preferences via `AuthProvider` (`['me']`). URL list filters often via `useUrlState`. No Redux.
- **Styling:** Tailwind CSS 4 + CSS variables; theme/color applied by `applyTheme` / `applyDisplay` from preferences.
- **Editors/charts:** TipTap StarterKit for notes (JSON storage). Recharts for dashboard/analytics charts.

### Backend layer

- **Entry:** `apps/api/src/index.ts` — mounts public `/api/health`, `/api/auth/*`, then auth-gated `/api/*` sub-routers; unmatched `/api/*` → 404 JSON; everything else → `ASSETS.fetch` (SPA).
- **CRUD pattern:** `registerCrud` (`lib/crud.ts`) provides list/get/create/patch/delete with ownership (`user_id`), paging, filters, tags, FTS indexing, activity logging.
- **Errors:** `HTTPException` → JSON; UNIQUE → 409; FK → 400; else 500.

### Database / files / validation / auth / cron

- **D1:** All user entities scoped by `user_id` (cascade delete from `users`).
- **R2:** Keys prefixed `{userId}/{purpose}/…`; download rejects other users’ prefixes.
- **Validation:** `@progressstack/shared` Zod schemas; date/time/URL helpers (http(s) only).
- **Sessions:** Cookie stores raw token; DB stores SHA-256. Sliding refresh for remember-me; absolute max 90 days.
- **Cron:** Hourly reminders + cleanup (sessions, rate limits, reset tokens, old read notifications).

---

## 2. ROUTE MAP

| Route | Page | Purpose | Auth Required | Status |
|---|---|---|---|---|
| `/login` | `LoginPage` | Email/password + OAuth entry | No | COMPLETE |
| `/signup` | `SignupPage` | Create account | No | COMPLETE |
| `/forgot-password` | `ForgotPasswordPage` | Request reset email | No | COMPLETE (needs email secrets) |
| `/reset-password` | `ResetPasswordPage` | Set new password from token | No | COMPLETE |
| `/` | `DashboardPage` | Job-search dashboard + widgets | Yes | COMPLETE |
| `/companies` | `CompaniesPage` | Company CRUD + counts | Yes | COMPLETE |
| `/applications` | `ApplicationsPage` | Application pipeline | Yes | COMPLETE |
| `/interviews` | `InterviewsPage` | Interview schedule | Yes | COMPLETE |
| `/study-plan` | `StudyPlanPage` | Topics, milestones, study stats | Yes | COMPLETE |
| `/daily-log` | `DailyLogPage` | Time logs | Yes | COMPLETE |
| `/targets` | `TargetsPage` | Goals + milestones | Yes | COMPLETE |
| `/tasks` | `TasksPage` | Task list / quick add | Yes | COMPLETE (route works; omitted from sidebar unless already on `/tasks`) |
| `/analytics` | `AnalyticsPage` | Sectioned analytics + CSV | Yes | COMPLETE |
| `/calendar` | `CalendarPage` | Aggregated calendar | Yes | COMPLETE |
| `/notes` | `NotesPage` + lazy `NoteEditor` | TipTap notes | Yes | COMPLETE |
| `/resources` | `ResourcesPage` | Learning resources | Yes | COMPLETE |
| `/settings` | `SettingsPage` | Profile + account + prefs (tabs) | Yes | PARTIAL (some COMING SOON controls) |
| `/dev` | `DevDashboardPage` | Developer dashboard | Yes | COMPLETE |
| `/code-changes` | `CodeChangesPage` | Code change log | Yes | COMPLETE |
| `/journal` | `JournalPage` | Daily journal | Yes | COMPLETE |
| `/weak-points` | `WeakPointsPage` | Weak-point tracker | Yes | PARTIAL (no history UI) |
| `/communication` | `CommunicationPage` | Language practice (API-backed) | Yes | COMPLETE |
| `*` (under shell) | `NotFound` | 404 | Yes | COMPLETE |

**Note:** There is **no** `/profile` route. Profile UI lives in Settings (`?tab=` / internal tabs) and consumes `GET /me/profile-summary`.

---

## 3. API MAP

Auth note: routes under `/api` (except `/api/health` and most `/api/auth/*`) require `authMiddleware`. OAuth start/callback are public.

| Module | Method | Endpoint | Handler | Auth | Validation | Tables | Status |
|---|---|---|---|---|---|---|---|
| Health | GET | `/api/health` | `index.ts` | No | — | — | COMPLETE |
| Auth | POST | `/api/auth/signup` | `auth.ts` | No | `signupSchema` | users, sessions, user_preferences | COMPLETE |
| Auth | POST | `/api/auth/login` | `auth.ts` | No | `loginSchema` | users, sessions, rate_limits | COMPLETE |
| Auth | POST | `/api/auth/logout` | `auth.ts` | Cookie optional | — | sessions | COMPLETE |
| Auth | GET | `/api/auth/me` | `auth.ts` | Yes | — | users, user_preferences | COMPLETE |
| Auth | GET | `/api/auth/capabilities` | `auth.ts` | No | — | — | COMPLETE |
| Auth | POST | `/api/auth/forgot-password` | `auth.ts` | No | `forgotPasswordSchema` | password_reset_tokens, rate_limits | COMPLETE* |
| Auth | POST | `/api/auth/reset-password` | `auth.ts` | No | `resetPasswordSchema` | password_reset_tokens, users, sessions | COMPLETE |
| OAuth | GET | `/api/auth/oauth/providers` | `oauth.ts` | No | — | — | COMPLETE |
| OAuth | GET | `/api/auth/oauth/:provider` | `oauth.ts` | No | — | — | COMPLETE* |
| OAuth | GET | `/api/auth/oauth/:provider/callback` | `oauth.ts` | No | — | oauth_accounts, users, sessions | COMPLETE* |
| Me | GET/PATCH | `/api/me/preferences` | `me.ts` | Yes | `preferencesSchema` | user_preferences | COMPLETE |
| Me | PATCH | `/api/me/profile` | `me.ts` | Yes | `profileSchema` | users | COMPLETE |
| Me | GET | `/api/me/profile-summary` | `me.ts` | Yes | — | many (aggregates) | COMPLETE |
| Me | PATCH | `/api/me/email` | `me.ts` | Yes | `emailChangeSchema` | users, sessions | COMPLETE |
| Me | PATCH | `/api/me/password` | `me.ts` | Yes | `passwordChangeSchema` | users, sessions | COMPLETE |
| Me | GET | `/api/me/connections` | `me.ts` | Yes | — | oauth_accounts | COMPLETE |
| Me | DELETE | `/api/me/connections/:provider` | `me.ts` | Yes | — | oauth_accounts | COMPLETE |
| Me | GET | `/api/me/export` | `me.ts` | Yes | query entity/format | many | COMPLETE |
| Me | DELETE | `/api/me` | `me.ts` | Yes | `accountDeleteSchema` | users (+ cascade), R2, search_index | COMPLETE |
| Companies | GET | `/api/companies` | `companies.ts` | Yes | query | companies, applications, interviews | COMPLETE (custom list) |
| Companies | GET/POST/PATCH/DELETE | `/api/companies`, `/:id` | `registerCrud` | Yes | `companySchema` | companies | COMPLETE |
| Applications | GET…CRUD | `/api/applications` | `applications.ts` | Yes | `applicationSchema*` | applications, companies, events | COMPLETE |
| Applications | GET | `/api/applications/stats` | `applications.ts` | Yes | — | applications | COMPLETE |
| Applications | GET | `/api/applications/:id/timeline` | `applications.ts` | Yes | — | application_events | COMPLETE |
| Applications | PATCH | `/api/applications/:id/status` | `applications.ts` | Yes | `applicationStatusSchema` | applications, events | COMPLETE |
| Interviews | CRUD + GET `/stats` | `/api/interviews` | `interviews.ts` | Yes | `interviewSchema*` | interviews, applications | COMPLETE |
| Documents | GET/POST/DELETE | `/api/documents` | `files.ts` | Yes | multipart | documents, R2 | COMPLETE |
| Uploads | POST | `/api/uploads` | `files.ts` | Yes | multipart | R2 | COMPLETE |
| Files | GET | `/api/files/*` | `files.ts` | Yes | ownership prefix | R2 | COMPLETE |
| Study | CRUD + milestones + `/stats` | `/api/study-topics` | `studyTopics.ts` | Yes | `studyTopicSchema*`, `milestoneSchema*` | study_topics, milestones, daily_logs | COMPLETE |
| Daily logs | CRUD | `/api/daily-logs` | `dailyLogs.ts` | Yes | `dailyLogSchema*` | daily_logs | COMPLETE |
| Targets | CRUD + milestones | `/api/targets` | `targets.ts` | Yes | `targetSchema*`, milestone schemas | targets, target_milestones | COMPLETE |
| Tasks | CRUD | `/api/tasks` | `tasks.ts` | Yes | `taskSchema*` | tasks | COMPLETE |
| Calendar events | CRUD | `/api/calendar-events` | `content.ts` | Yes | `calendarEventSchema*` | calendar_events | COMPLETE |
| Calendar | GET | `/api/calendar` | `feeds.ts` | Yes | from/to/types | many (aggregate) | COMPLETE |
| Notes | CRUD | `/api/notes` | `content.ts` | Yes | `noteSchema*` | notes | COMPLETE |
| Resources | CRUD + `/stats` | `/api/resources` | `content.ts` | Yes | `resourceSchema*` | resources | COMPLETE |
| Resources | POST | `/api/resources/:id/add-to-study-plan` | `content.ts` | Yes | `{ topicId? }` | resources, study_topics | COMPLETE (UI on ResourcesPage) |
| Tags | GET/POST/PATCH/DELETE | `/api/tags` | `content.ts` | Yes | `tagSchema` | tags, taggings | COMPLETE |
| Activities | GET | `/api/activities` | `feeds.ts` | Yes | — | activities | COMPLETE |
| Notifications | GET, PATCH `/:id/read`, POST `/read-all` | `/api/notifications` | `feeds.ts` | Yes | — | notifications | COMPLETE |
| Search | GET | `/api/search?q=` | `feeds.ts` | Yes | — | search_index (FTS5) | COMPLETE |
| Dashboard | GET `/`, GET `/dev` | `/api/dashboard` | `dashboard.ts` | Yes | — | many | COMPLETE |
| Analytics | GET `/:section`, GET `/export.csv` | `/api/analytics` | `analytics.ts` | Yes | from/to | many | COMPLETE |
| Microservices | CRUD | `/api/microservices` | `devJournal.ts` | Yes | `microserviceSchema*` | microservices | COMPLETE |
| Code changes | CRUD + `/stats` + tags | `/api/code-changes` | `devJournal.ts` | Yes | `codeChangeSchema*` | code_changes, files | COMPLETE |
| Journal | CRUD + `/stats`, `/summary`, item patch | `/api/journal` | `devJournal.ts` | Yes | `journalEntrySchema*` | journal_entries, items | COMPLETE |
| Weak points | CRUD + nested actions/milestones/links + `/stats`, history | `/api/weak-points` | `devJournal.ts` | Yes | `weakPointSchema*` | weak_points, logs, actions, milestones, links | COMPLETE |
| Communication | CRUD + typed fields + tags + `/stats` + audio metadata | `/api/communication` | `communication.ts` | Yes | `communicationEntrySchema*` | communication_entries + R2 audio | COMPLETE |

\*OAuth/password-reset **code** is complete; production usability depends on Worker secrets (`GOOGLE_*`, `GITHUB_*`, email/`APP_URL`).

---

## 4. DATABASE MAP

Schema source: `apps/api/src/db/schema.ts` + SQL migrations `0000_init` … `0006_p1_gaps`. FTS table `search_index` from `0001_search_fts.sql`.

### Table: users

**Purpose:** Account identity and profile fields.  
**Ownership:** Root; PK `id`.  
**Important columns:** `full_name`, `email` (unique), `password_hash`, `avatar_key`, headline/location/roles/experience/career_goal/bio, `social_links` (JSON), timestamps.  
**Relationships:** Cascades to nearly all user-owned tables.  
**Indexes:** Unique email.  
**Delete behavior:** Cascade children; account delete also clears R2 prefix + search_index.  
**Used by:** Auth, me/profile, settings.  
**Concerns:** OAuth-only users may use a non-PBKDF2 placeholder hash (`hasPassword` flag).

### Table: sessions

**Purpose:** Server-side sessions (hashed token as id).  
**Ownership:** `user_id` → users CASCADE.  
**Important:** `expires_at`, `remember`, `user_agent`, `created_at`.  
**Indexes:** `idx_sessions_user`.  
**Used by:** authMiddleware, login/logout, rotate on credential change. Cron deletes expired.

### Table: rate_limits

**Purpose:** Fixed-window auth throttles. Key = `<bucket>:<sha256(subject)>` (never raw email/IP).  
**Indexes:** `idx_rate_limits_reset`. Cron sweeps expired.

### Table: password_reset_tokens

**Purpose:** One-time reset; stores `token_hash` only.  
**Indexes:** unique token_hash, user, expires. Cron cleans used/expired.

### Table: oauth_accounts

**Purpose:** Linked Google/GitHub identities.  
**PK:** `(provider, provider_user_id)`.  
**Ownership:** `user_id` CASCADE.

### Table: user_preferences

**Purpose:** Theme, locale, timezone, week start, study goal, dashboard widgets, notification settings, quiet hours, density/font/sidebar/a11y flags.  
**PK:** `user_id`.

### Table: companies

**Purpose:** Per-user companies.  
**Unique:** `(user_id, name)`.  
**FK:** applications cascade on delete; logo in R2.  
**Used by:** Companies, applications, notes/logs links.

### Table: applications

**Purpose:** Job applications.  
**FK:** `company_id` → companies CASCADE.  
**Status enum:** wishlist→…→selected/rejected/withdrawn.  
**Indexes:** user+status, applied, next_step, company.  
**Related:** `application_events` timeline.

### Table: application_events

**Purpose:** Status transition history.  
**FK:** application CASCADE.

### Table: interviews

**Purpose:** Interview rounds linked to applications.  
**FK:** `application_id` CASCADE.  
**Checks:** mode/status enums. Duration optional minutes.

### Table: documents

**Purpose:** Files attached to applications/interviews (R2 keys).  
**FK:** application/interview SET via cascade null/delete as defined.

### Table: study_topics / study_milestones

**Purpose:** Learning plan + checklist milestones.  
**Milestones** FK topic CASCADE (no user_id on milestones; ownership via topic).

### Table: daily_logs

**Purpose:** Time tracking; `duration_min` computed server-side from start/end.  
**FK:** topic/company SET NULL on delete. Categories: study, job_search, interview_prep, other.

### Table: targets / target_milestones

**Purpose:** Count/hours goals with period, auto_track, current/target values.  
**Milestones** CASCADE from target.

### Table: tasks

**Purpose:** To-dos; optional `target_id` SET NULL.

### Table: calendar_events

**Purpose:** Manual calendar entries (epoch ms start/end).

### Table: notes

**Purpose:** TipTap JSON (or legacy text) notes; optional company/application/topic FKs SET NULL.

### Table: resources

**Purpose:** Links/PDFs/videos; optional `r2_key`, topic FK.

### Table: tags / taggings

**Purpose:** User tags; taggings PK `(tag_id, entity_type, entity_id)`. Tag delete cascades taggings.

### Table: activities

**Purpose:** Activity feed rows written on creates/key actions.

### Table: notifications

**Purpose:** In-app reminders; unique `(user_id, dedupe_key)` for idempotent cron.

### Table: microservices / code_changes / code_change_files

**Purpose:** Dev change log. Files CASCADE from change; change CASCADE from microservice.

### Table: journal_entries / journal_items

**Purpose:** Journal with learned/challenge/next_step items. Optional `code_change_id` SET NULL.

### Table: weak_points / weak_point_logs

**Purpose:** Skill gaps + progress snapshots. Optional links to journal/resource/task SET NULL.

### Table: communication_entries

**Purpose:** Unified practice rows discriminated by `kind` (sentence/thought/vocabulary/speaking/grammar).

### Virtual: search_index (FTS5)

**Purpose:** Global search; maintained on CRUD via `lib/search.ts`. Deleted entities removed from index in beforeDelete / company cascade cleanup.

---

## 5. AUTHENTICATION

### Feature: Signup

#### User Flow
User submits full name, email, password → account created → session cookie → redirect into app.

#### Frontend
`AuthPages.tsx` `SignupPage`; `AuthProvider.signup` → `POST /auth/signup`.

#### API / Backend / Validation / DB
`signupSchema` → `createUser` + default preferences + `createSession`. Rate limits: signup IP/email.

#### Security
Password hashed (PBKDF2). Duplicate email → 409.

#### Tests
`auth.test.ts` signup throttling; e2e `smoke/auth.spec.ts`.

#### Current Status
**COMPLETE**

### Feature: Login

#### User Flow
Email/password + optional Remember me → session cookie.

#### Frontend
`LoginPage`; remember checkbox maps to `remember` boolean.

#### Backend
Dummy hash for unknown/OAuth-only users (timing). Failed login increments email counter; success resets. IP + email limits.

#### Session
Remember=true: persistent cookie + TTL days (env `SESSION_TTL_DAYS`, default 30). Remember=false: session cookie, 24h server TTL.

#### Current Status
**COMPLETE**

### Feature: Logout

`POST /auth/logout` destroys session row + cookie; frontend clears Query cache except safely resetting `me`.

**Status:** COMPLETE

### Feature: Remember me / Sessions / Rotation

Sliding expiry when past half-life (remember sessions only); absolute cap `SESSION_MAX_AGE_MS` (90d). Credential changes call `rotateSessions` (revoke all, issue new).

**Status:** COMPLETE

### Feature: Rate limiting

D1 `rate_limits`; rules in `AUTH_LIMITS` (login IP/email, signup, reauth, forgot).

**Status:** COMPLETE (tested in `auth.test.ts`)

### Feature: Forgot / Reset password

Requires email configuration (`passwordResetConfigured`: `RESEND_API_KEY` **or** `RETURN_RESET_TOKEN=1` for local/test URL return). Generic response (no account enumeration). Token SHA-256 stored, 1h TTL. Reset clears all sessions. When `RETURN_RESET_TOKEN=1`, response may include `resetUrl` (dev/test only).

**Frontend:** Pages exist; UI respects `capabilities.passwordReset`.

**Status:** COMPLETE code; **PARTIAL** in environments without email/`RETURN_RESET_TOKEN` (capability false → UI explains).

### Feature: Google / GitHub OAuth

Routes: providers list, start (`?link=1` / `?reauth=1`), callback. Links or creates users; state cookie CSRF.

**Status:** **PARTIAL** overall — implementation COMPLETE, production login depends on `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET`, `APP_URL`. Without secrets, capabilities return false and buttons disable. Do not mark AUTH-020 PASS without live credentials.

### Feature: Provider linking / unlinking

Settings Connections: link via OAuth with `link=1`; disconnect `DELETE /me/connections/:provider` refuses last login method.

**Status:** COMPLETE (for Google/GitHub when configured)

### Feature: Fresh re-auth

OAuth-only sensitive actions require session younger than `FRESH_AUTH_MS` (10 min) or password confirmation for password accounts (`reauth_required` code).

**Status:** COMPLETE

### Feature: Password / email change / account deletion

Settings Account + Data tabs. Email/password change rotate sessions. Delete clears R2 + search + user cascade.

**Status:** COMPLETE (API + UI + `account.test.ts`)

---

## 6. DASHBOARD

**Page:** `DashboardPage.tsx`  
**API:** `GET /api/dashboard`  
**Query key:** `['dashboard']` (via `useApiQuery`)  
**Widgets toggled by:** `preferences.dashboardWidgets` (keys in `widgets.ts`)

### Applications / companies KPI

- **Source:** `applications`  
- **Calc:** `COUNT(DISTINCT company_id)` where `status != 'wishlist'`; `companiesThisWeek` where `applied_date >= weekStart` (user TZ + weekStart).  
- **Frontend:** KPI cards when `show('kpis')`.

### Offer KPI

- **Offers (open):** `SUM(status IN ('offer','selected'))` on applications.  
- **Offers this month:** distinct applications with events `to_status IN ('offer','selected')` and `occurred_at >= monthStartMs`.  
- **Rejected:** count status=rejected.

### Interview KPI

- Total interviews; `upcoming` = status upcoming and `scheduled_at >= now`.

### Study KPI

- `studyTodayMin` / `studyMonthMin` from `daily_logs` category=study; goal from `user_preferences.daily_study_goal_min` (default 360).

### Upcoming interviews / tasks / mini calendar / activity / topics / targets / status chart / week time

All returned from the same dashboard payload (SQL in `dashboard.ts`). Mini calendar uses `GET /api/calendar` (`MiniCalendar.tsx`). Activities from `recentActivities`. Targets enriched with `withTargetProgress`.

### Empty / error / retry

`QueryState` / error UI patterns used; offline banner in AppShell.

### Dev dashboard

`GET /api/dashboard/dev` → `DevDashboardPage` (code changes, journal, weak points, tasks).

### Dynamic?

**Yes** — fully API-driven; mutations invalidate `dashboard` via `DERIVED_KEYS`.

### Hardcoded?

No sample KPI arrays in current DashboardPage (verified path uses API fields). Widget visibility defaults to shown when key absent (`!== false`).

---

## 7. COMPANIES

| Action | Implementation |
|---|---|
| List/search/filter/sort/page | Custom `GET /companies` with latest application + counts |
| Create/Edit | CRUD + `companySchema`; unique name per user → 409 |
| Delete | Cascades applications/interviews; cleanup FTS/tags; deletes logo from R2 |
| Logo | Upload `/uploads?purpose=logos` then `logoKey` (must be own prefix) |
| Fields | name, website, industry, size, notes, logo |
| Counts | applicationCount, interviewCount, offerCount, latest* fields |

**Ownership:** `user_id` on every row.  
**Frontend:** `CompaniesPage.tsx`, `companiesApi`.  
**Status:** COMPLETE

---

## 8. APPLICATIONS

**Lifecycle statuses:** `wishlist → applied → oa → technical → hr → offer → selected` (+ `rejected`, `withdrawn`). Progress % from `APPLICATION_STATUS_PROGRESS`.

| Capability | Status |
|---|---|
| CRUD + search/filters/pagination | COMPLETE |
| Status patch + timeline events | COMPLETE (`/:id/status`, `/:id/timeline`) |
| Company resolve/create by name | COMPLETE |
| Tags, documents, notes fields | COMPLETE |
| Stats endpoint | COMPLETE |
| Invalidates | companies, interviews, targets, derived keys |

**Downstream:** Dashboard KPIs, analytics funnel, calendar applied/follow-up, activity feed, auto target progress (job_search).

---

## 9. INTERVIEWS

Fields: application (or companyName+role auto-creates application), round, mode, scheduledAt, durationMin, interviewer, meetingLink, prep/preparation/feedback, status, notes, tags.

**Auto-advance:** On create/update, `advanceApplication` may move parent application to oa/technical/hr based on round if not terminal and rank increases.

**Integrations:** Dashboard upcoming, calendar interviews, analytics, cron 24h reminders, application relation.

**Validation:** Shared interview schema (duration, dates, URLs).

**Status:** COMPLETE

---

## 10. STUDY PLAN

**API:** CRUD `/study-topics`, milestones subroutes, `GET /study-topics/stats`.

| Metric | Source | Calculation |
|---|---|---|
| completedMinutes (per topic) | daily_logs | SUM duration where topic_id |
| today/week/month minutes | daily_logs study | Date windows in user TZ |
| goalPct | prefs.daily_study_goal_min | todayMinutes/goal*100 |
| streak | distinct study log dates | `streakFrom` |
| week series | 7 days from weekStart | minutes per day (0 if none) |
| byTopic / daily charts | daily_logs | grouped sums |
| upcomingTasks | tasks | category=study, not done |

**Frontend:** `StudyPlanPage.tsx` consumes stats API — not hardcoded streak/goal (goal comes from preferences).

**Milestones:** Fully supported API + UI.

**Hardcoded?** Labels/categories only. **Fully dynamic:** YES.

---

## 11. DAILY LOG

- Create/edit/delete via `dailyLogsApi`.  
- **Duration:** Server computes `minutesBetween(start, end)`; rejects end≤start.  
- Categories + optional topic/company (ownership checked).  
- Timezone: `log_date` is a date string; “today” elsewhere uses `todayIn(tz)`.  
- Impacts: study stats, dashboard study KPIs, analytics study/time, target auto hours/count, calendar study entries, profile study minutes/streak.

**Status:** COMPLETE

---

## 12. TARGETS

- Types: `count` | `hours`; periods daily/weekly/monthly/custom.  
- **Auto-track:** `autoValue` from daily_logs / applications / interviews by category; status derived: completed / overdue / behind / in_progress.  
- **Milestones:** `target_milestones` CRUD — **implemented** (not missing).  
- Calendar deadlines + profile rings use progress fields.  
- Manual `currentValue` when not auto.

**Status:** COMPLETE

---

## 13. TASKS

CRUD with done, priority, category, due date/time, duration, optional target. Quick-add on Tasks page. Dashboard today’s tasks; calendar task events; cron `task_due` when due today and not done; activity on complete.

**Status:** COMPLETE

---

## 14. CALENDAR

**Aggregation** `GET /api/calendar?from&to&types=`:

| Source | Type |
|---|---|
| interviews | interview |
| applications.applied_date | application |
| applications.next_step_date | follow_up |
| tasks | task |
| daily_logs (study) | study |
| calendar_events | event type field |
| targets.target_date | deadline |
| study_topics.target_date | deadline |

Month navigation + type filters on `CalendarPage`. **`CalendarPage` respects `preferences.weekStart`**; dashboard **`MiniCalendar` hardcodes Sunday** (`weekStartsOn: 0`) — preference not applied there. Epoch events converted with `localParts(..., tz)`. Deep links via entity routes / query ids on some pages.

Manual events: `/calendar-events` CRUD.

**Status:** COMPLETE (with MiniCalendar week-start gap)

---

## 15. NOTES

- TipTap JSON stringified in `notes.content`.  
- Categories, tags, pin, optional company/application/topic.  
- Search/filter on list API.  
- **XSS:** Content rendered through TipTap/ProseMirror document model (JSON), not `dangerouslySetInnerHTML` of raw HTML. StarterKit only.  
- List previews use `noteText()` plain extraction (`noteContent.ts`) without loading TipTap.

**Status:** COMPLETE

---

## 16. RESOURCES

CRUD + stats; types video/article/pdf/link; URL via `httpUrl` (blocks javascript:); optional R2 file; topic relation; bookmark/read flags; search.  
**Add to study plan:** `POST /resources/:id/add-to-study-plan` links an existing topic or creates one (category map in `content.ts`); ResourcesPage calls this API.

**Status:** COMPLETE

---

## 17. TAGS

- Schema: `tags` (name unique per user, optional color) + `taggings`.  
- Modules using tags (taggable CRUD): applications, interviews, daily_logs, notes, resources (and others registered with `taggable: true`).  
- `TagInput` loads `GET /tags`. Filter lists with `?tag=`.  
- Delete tag cascades taggings.

**Status:** COMPLETE

---

## 18. ANALYTICS

**Endpoint:** `GET /api/analytics/:section` where section ∈ `overview | applications | interviews | study | activity | targets | time | personal`.  
**Range:** `from`/`to` (default last 30 days in user TZ) + previous period for deltas.  
**Export:** `GET /api/analytics/export.csv`.

| Section | Data nature | Frontend tab |
|---|---|---|
| overview | Real KPIs + period comparison from DB | Yes |
| applications | Funnel from status + events; by source/work mode — **derived** | Yes |
| interviews | By round/mode/status/week — **real** | Yes |
| study | Minutes series / by topic — **real** | Yes |
| activity | Activity/log patterns — **real** | Yes |
| targets | Progress from `withTargetProgress` — **derived** | Yes |
| time | Daily log rollups — **real** | Yes |
| personal | Journal/communication/code — **real** | **No** — API exists; `AnalyticsPage` SECTIONS omits it |

**Frontend:** `AnalyticsPage.tsx` loads section via API. No hardcoded chart series for primary metrics.

**Insights (overview):** Server builds `insights[]` from live KPIs/funnel thresholds (e.g. OA conversion &lt; 30%, study drop vs previous period). Copy is templated; **values are dynamic** — not sample/mock series.

**Status:** PARTIAL (personal section API-only)

---

## 19. PROFILE

Implemented inside **Settings** (profile tab + summary), not a standalone route.

**Editable fields:** name, avatar (R2), headline, location, experience, current/target role, career goal, bio, social links (github/linkedin/portfolio URLs). Email via separate account endpoint.

**`GET /me/profile-summary` fields consumed in Settings UI:** career (apps/interviews/offers/rejected), learning (study minutes, topics, streak), productivity (tasks/targets), personalDevelopment (journal, weak points, communication + streak), development (code changes), focus topic names, activeTargets rings.

**Status:** COMPLETE for implemented widgets; all listed summary fields are API-backed.

---

## 20. SETTINGS

### Profile Information — WORKING
PATCH `/me/profile`, avatar upload `/uploads`.

### Email & Password — WORKING
PATCH `/me/email`, `/me/password` with reauth rules.

### Notifications — WORKING (persisted + cron-applied)
Toggles in `notificationSettings` JSON; quiet hours + `notificationFrequency` used by hourly cron (`scheduled.ts` + `quietHours.ts`). Bell menu reads `/notifications`.

### Preferences — mixed

| Control | Classification |
|---|---|
| Timezone, dailyStudyGoalMin | WORKING (reshape server aggregates; invalidate queries) |
| weekStart | WORKING (partial) — CalendarPage + server windows; **MiniCalendar ignores** (always Sunday) |
| dateFormat, timeFormat | WORKING (applied in `format.ts`) |
| applicationDefaults | WORKING (prefill application form) |
| dashboardWidgets | WORKING (DashboardPage `show()`) |
| language | PERSISTED BUT NOT APPLIED (sets `document.documentElement.lang` only; no i18n catalog) |

### Appearance — WORKING
theme, primaryColor → `applyTheme` (+ localStorage cache `ps-theme`/`ps-color` for FOUC; also read by `public/theme-init.js` before paint). density, fontSize, reduceMotion, highContrast → `applyDisplay` data attributes. sidebarStyle → AppShell collapsed mode.

### Connections — mixed

| Control | Classification |
|---|---|
| Google / GitHub connect/disconnect | WORKING when secrets configured; else disabled |
| LinkedIn, Gmail, Notion, Calendar | COMING SOON (toast only) |
| “Account Permissions” copy | FAKE/NO-OP / COMING SOON |

### Data & Privacy — mixed

| Control | Classification |
|---|---|
| Download My Data (JSON export) | WORKING (`/me/export?format=json`) |
| View My Data | FAKE/NO-OP (toast only; no viewer) |
| Delete account | WORKING |
| Data We Collect / Privacy Policy / 2FA / Active Sessions / Login Activity buttons | COMING SOON (toast.info) |
| `EXPORT_ENTITIES` constant in SettingsPage | Dead code (unused) |

---

## 21. CODE CHANGE LOG

**Tables:** microservices, code_changes, code_change_files.  
**UI:** `CodeChangesPage` — create microservice, log change with env/status/type/files/additions/deletions/commit/PR/ticket/purpose, filters, search, stats.  
**API stats:** `thisWeek` (weekStart…today) plus a fixed-length rolling **`sprint`** window (`SPRINT_DAYS`, returned as `sprint.days`) with changes/files/microservices counts; also byService / byEnvironment / byStatus.  
**Supported vs design:** No `sprint` column or named sprints on `code_changes` — only a rolling stats window. Diff/snippet stored as per-file `note` + path/kind/line counts — not a full VCS diff viewer. Comments as free-text notes only.

**Status:** COMPLETE for implemented schema; sprint entity **NOT IMPLEMENTED**.

---

## 22. DAILY JOURNAL

Entries: date, title, body, category, mood, optional codeChange link, items (learned/challenge/next_step with done/due). Stats + summary APIs (week/month counts, mood distribution — **no duration/hours field** in model). Streak-like summaries from entry dates in summary endpoint.

**Frontend:** Does not invent hours.  

**Status:** COMPLETE

---

## 23. WEAK POINTS

| Sub-feature | Backend | Frontend | Overall |
|---|---|---|---|
| Title/description/action plan/progress/status/priority/target date | Yes | Yes | COMPLETE |
| Linked journal/resource/task IDs | Yes | Manual ID fields (not pickers) | PARTIAL UX |
| Practice history logs | `weak_point_logs` + GET `/:id/history` + write on progress change | **No history UI** | PARTIAL |
| improvement30d | Computed on list enrich | **Not shown in UI** | PARTIAL |
| Stats | `/weak-points/stats` | Used | COMPLETE |

---

## 24. COMMUNICATION

### Backend capability — COMPLETE
Table `communication_entries`; CRUD + filters (kind, favorite, done, q); `GET /communication/stats` (counts, speaking minutes, streak, activeDays30).

### Frontend — COMPLETE (API-backed)
`CommunicationPage.tsx` uses `communicationApi` (`createResource('/communication')`) + `useApiQuery` for stats. **No localStorage business data** (repo-wide localStorage only theme/color cache in AuthProvider).

**Browser TTS:** Sentence practice can call `speechSynthesis.speak` (client-only; not persisted).

### Overall feature
**COMPLETE** (fully dynamic). Earlier docs that claimed localStorage for communication are **obsolete** relative to this commit. No `sessionStorage` under `apps/web/src`.

---

## 25. FILE UPLOADS

| Aspect | Implementation |
|---|---|
| Avatar / logo / resources / docs | `POST /uploads` purpose enum |
| Documents | `POST /documents` with applicationId or interviewId ownership check |
| Download | `GET /files/*` requires key prefix `userId/` |
| MIME allowlist | images (incl svg), pdf, plain, doc/docx |
| Max size | 10 MB |
| SVG | CSP sandbox on serve |
| Delete | Document delete removes R2 object; company delete removes logo; account delete lists prefix |

**Status:** COMPLETE

---

## 26. GLOBAL SEARCH

- **UI:** Ctrl/Cmd+K → lazy `CommandMenu`; debounced query → `GET /search?q=`.  
- **Engine:** FTS5 `search_index`; prefix query builder. Queries shorter than **2 characters** return `{ items: [] }`.  
- **Indexed:** Entities with `searchBody` in registerCrud (companies/apps/interviews/notes/etc. as configured).  
- **Deletes:** `removeFromIndex` on delete; company cascade cleans child app/interview index rows.  
- **Nav:** `ENTITY_ROUTES` map.

**Status:** COMPLETE

---

## 27. NOTIFICATIONS

- Table + bell in AppShell: list, mark read, read-all.  
- Preference keys: `interviewReminders`, `followUpReminders`, `targetAlerts`, `taskReminders` (missing key = enabled).  
- Quiet hours + digest frequency enforced in cron after insert (delete this tick’s rows for blocked users).  
- **No email push** in code — in-app only.

**Status:** COMPLETE for in-app; email digest **NOT IMPLEMENTED**.

---

## 28. AUTOMATION / CRON

**Trigger:** `0 * * * *` → `runScheduled`.

| Job | Query / behavior | Prefs | Idempotency |
|---|---|---|---|
| Interview reminders | upcoming, scheduled in next 24h | interviewReminders | dedupe `interview:{id}:24h` |
| Follow-ups | next_step_date today/tomorrow, non-terminal | followUpReminders | `followup:{id}:{date}` |
| Overdue targets | target_date < today, not completed, auto_track=0, under value | targetAlerts | `target:{id}:overdue` |
| Due tasks | due today, not done | taskReminders | `task:{id}:{date}` |
| Quiet/digest filter | delete inserts from this `created_at=nowMs` for blocked users | quiet hours + frequency | — |
| Expired sessions | DELETE expires_at < now | — | — |
| Rate-limit cleanup | reset_at < now | — | — |
| Password reset cleanup | expired or used | — | — |
| Old notifications | read_at older than 30d | — | — |

---

## 29. SECURITY

| Control | Actual implementation |
|---|---|
| Password hashing | PBKDF2 (`lib/crypto.ts`) |
| Sessions | HttpOnly, Secure on HTTPS, SameSite=Lax; hashed at rest |
| Rate limits | D1 fixed window; subjects hashed |
| Re-auth | Password or fresh session |
| Ownership / IDOR | `getOwned` + user_id on lists; FK targets ownership-checked |
| File ownership | Key prefix + `assertOwnFileKey` |
| URL validation | `httpUrl` http(s) only |
| Date validation | Shared calendar validators |
| Headers | `secureHeaders()` on `/api/*` |
| SVG | Sandboxed CSP on file response |
| Secrets | Worker env (OAuth, email); never returned by capabilities beyond booleans |
| Account enumeration | Mitigated on login/forgot |

Aligns with `docs/SECURITY.md` themes; this analysis verified the code paths above.

---

## 30. DYNAMIC DATA ANALYSIS

| Module | DB-backed | API-backed | Frontend uses API | Hardcoded Data | localStorage Business Data | Fully Dynamic |
|---|---|---|---|---|---|---|
| Auth/session | Yes | Yes | Yes | No | No (theme cache only) | Yes |
| Dashboard | Yes | Yes | Yes | No | No | Yes |
| Companies | Yes | Yes | Yes | No | No | Yes |
| Applications | Yes | Yes | Yes | No | No | Yes |
| Interviews | Yes | Yes | Yes | No | No | Yes |
| Study plan | Yes | Yes | Yes | No | No | Yes |
| Daily log | Yes | Yes | Yes | No | No | Yes |
| Targets | Yes | Yes | Yes | No | No | Yes |
| Tasks | Yes | Yes | Yes | No | No | Yes |
| Calendar | Yes | Yes | Yes | No | No | Yes |
| Notes | Yes | Yes | Yes | No | No | Yes |
| Resources | Yes | Yes | Yes | No | No | Yes |
| Analytics | Yes | Yes | Yes | No | No | Yes |
| Profile summary | Yes | Yes | Yes | No | No | Yes |
| Settings prefs | Yes | Yes | Yes | No | Theme keys only | Mostly |
| Code changes | Yes | Yes | Yes | No | No | Yes |
| Journal | Yes | Yes | Yes | No | No | Yes |
| Weak points | Yes | Yes | Partial (no history) | No | No | Partial |
| Communication | Yes | Yes | Yes | No | No | Yes |
| Notifications | Yes | Yes | Yes | No | No | Yes |
| Search | Yes | Yes | Yes | No | No | Yes |
| OAuth | Yes | Yes | Yes | No | No | Partial (config) |
| LinkedIn/etc integrations | No | No | Coming soon UI | N/A | No | No |

---

## 31. CROSS-MODULE DEPENDENCIES

| Change | Propagates to |
|---|---|
| Application created/status | Company counts, dashboard KPIs/status chart, analytics funnel, activities, calendar apply/follow-up, job_search targets |
| Interview created | Application auto-advance, dashboard upcoming, calendar, analytics, reminders |
| Daily log (study) | Dashboard study, study-plan stats/streak, analytics study/time, profile learning, hours targets |
| Target CRUD/progress | Dashboard targets, calendar deadlines, profile rings, analytics targets |
| Task done/due | Dashboard today/upcoming, calendar, cron, activities |
| Code change | Dev dashboard, profile development stats, analytics personal |
| Communication entry | Communication stats, profile communication streak/count |
| Company delete | Cascades apps/interviews + FTS/tags/logo |
| Preferences TZ/week/goal | All date-window aggregates after invalidation |

---

## 32. QUERY INVALIDATION MAP

| Mutation | Query Keys Invalidated | Missing / risks |
|---|---|---|
| `createResource` save/remove | resource root + `related` + always `dashboard`, `analytics`, `calendar`, `activities`, `stats`, `profile-summary` | Broad invalidation (safe, slightly chatty) |
| Notifications read | `['notifications']` | — |
| Preferences (data-shaping) | all except `me` | — |
| Preferences (display-only) | optimistic `me` only | OK |
| OAuth disconnect | `connections` | — |
| Study milestone local | `study-topics` item | list/stats covered via related on topic save |
| Documents in shared.tsx | document query key only | Dashboard not tied to docs (OK) |
| Weak point history | N/A (no UI mutation beyond save) | History not fetched |

**Stale-data risk:** Low for core entities due to DERIVED_KEYS. Tags list staleTime 60s — acceptable.

---

## 33. ERROR HANDLING

| Concern | Implementation |
|---|---|
| Loading | Skeletons / Suspense “Loading…” |
| Empty | `EmptyState` components |
| 400/409 | Toast from ApiError message; field errors on forms |
| 401 | `onUnauthorized` clears session; AppShell → login |
| 404 | API JSON; SPA NotFound page |
| 429 | Retry-After from rate limiter; auth forms surface error |
| 500 | Query error + retry controls (`QueryState`) |
| Offline | `OfflineBanner`; ApiError status 0 message |
| RQ retries | Default RQ retry; some auth queries `retry: false` |

**Gaps:** Some “coming soon” settings fail open as toasts (intentional). Analytics section error UX depends on page guards.

---

## 34. RESPONSIVE BEHAVIOR

- AppShell: mobile drawer (`Open menu` / `Close menu`), collapsible sidebar preference.  
- E2E: `e2e/responsive/viewport-matrix.spec.ts` + helpers.  
- Known risks (from code structure, not re-run here): dense DataTables, chart widths, FormSheets on small screens, notification dropdown.

**Live re-test:** Not performed in this documentation pass. Prior QA recorded responsive coverage in `docs/QA_MASTER_TEST_RECORD.md`.

---

## 35. ACCESSIBILITY

- TipTap toolbar buttons have `aria-label`.  
- Radix dialogs/menus used for overlays.  
- E2E: `e2e/a11y/accessibility.spec.ts`.  
- `reduceMotion` / `highContrast` preferences applied as data attributes (CSS-dependent).  
- Gaps: some icon-only controls rely on titles; full WCAG audit not claimed from this static pass.

---

## 36. PERFORMANCE

| Area | Actual |
|---|---|
| Lazy routes | All main feature pages |
| TipTap / charts / CommandMenu / auth | Lazy chunks |
| Company typeahead | `GET /companies?q=&limit=20` (server-backed) |
| Search | Debounced |
| Lists | Server pagination (`parsePaging`) |
| Aggregations | SQL on Worker (dashboard/analytics/stats) — avoids huge client fetches for KPIs |
| Invalidation | Broad derived keys — correctness over minimal refetch |

E2E perf: `e2e/perf/perf.spec.ts` (bundle/typeahead checks from prior PERF work).

---

## 37. TEST COVERAGE

| Feature | Unit | Integration | Ownership | Frontend/E2E | Status |
|---|---|---|---|---|---|
| Auth/rate limit/reset | lib/auth tests | `auth.test.ts` | — | `smoke/auth.spec.ts` | Strong |
| Account security | — | `account.test.ts` | — | settings smoke | Strong |
| Validation/URLs/dates | `validation.test.ts` | API validation | — | — | Strong |
| Ownership/FK/files | — | `ownership.test.ts` | Yes | — | Strong |
| Communication/profile/prefs/study/weak/journal/calendar | — | `dynamic.test.ts` | Yes | `communication.spec.ts` etc. | Strong API |
| Jobs CRUD smoke | — | qa-master / dynamic | — | `smoke/jobs.spec.ts` | Good |
| Study/targets/tasks | dynamic study/targets | — | — | smoke specs | Good |
| Settings | prefs in dynamic | — | — | `settings.spec.ts` | Good |
| Weak/code | dynamic weak/code | — | — | `weak-code.spec.ts` | Good |
| Error/offline | — | — | — | `error-offline.spec.ts` | Present |
| A11y/responsive/perf/prod | — | — | — | dedicated e2e folders | Present |
| OAuth live providers | — | disconnect logic only | — | — | Partial (no live IdP in CI without secrets) |
| Cron reminders | quietHours lib tests | — | — | — | Partial end-to-end |

---

## 38. FEATURE STATUS MATRIX

| Feature | Frontend | API | DB | Dynamic | Security | Tests | Overall |
|---|---|---|---|---|---|---|---|
| Signup/Login/Logout | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | COMPLETE | COMPLETE |
| Remember me / sessions | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | COMPLETE | COMPLETE |
| Password reset | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | COMPLETE | PARTIAL* |
| Google/GitHub OAuth | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | PARTIAL | PARTIAL* |
| Dashboard | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | PARTIAL E2E | COMPLETE |
| Companies | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | E2E smoke | COMPLETE |
| Applications | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | E2E smoke | COMPLETE |
| Interviews | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | E2E smoke | COMPLETE |
| Study plan | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | API+E2E | COMPLETE |
| Daily log | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | E2E | COMPLETE |
| Targets + milestones | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | E2E | COMPLETE |
| Tasks | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | E2E | COMPLETE |
| Calendar | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | API | COMPLETE |
| Notes (TipTap) | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | Partial E2E | COMPLETE |
| Resources | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | Partial | COMPLETE |
| Analytics | PARTIAL (no personal tab) | COMPLETE | COMPLETE | Yes | COMPLETE | API | PARTIAL |
| Profile/settings core | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | E2E | COMPLETE |
| Settings coming-soon rows | PARTIAL | N/A | N/A | No | N/A | — | PARTIAL |
| Code changes | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | API+E2E | COMPLETE |
| Journal | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | API+E2E | COMPLETE |
| Weak points | PARTIAL | COMPLETE | COMPLETE | Partial | COMPLETE | API | PARTIAL |
| Communication | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | API+E2E | COMPLETE |
| Files/R2 | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | ownership | COMPLETE |
| Search | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | Partial | COMPLETE |
| Notifications + cron | COMPLETE | COMPLETE | COMPLETE | Yes | COMPLETE | Partial | COMPLETE |
| Extra OAuth (LinkedIn…) | NOT IMPLEMENTED | NOT IMPLEMENTED | — | — | — | — | NOT IMPLEMENTED |

\*Config-dependent in production.

---

## 39. OPEN DEFECTS / GAPS

| ID | Severity | Module | Problem | Files | Recommended Fix |
|---|---|---|---|---|---|
| GAP-001 | P2 | OAuth | Live Google/GitHub require Worker secrets; otherwise AUTH remains config-blocked | `oauth.ts`, env | Configure secrets per `docs/OAUTH_SETUP.md`; smoke real IdP |
| GAP-002 | P2 | Password reset | Requires email binding/secrets | `email.ts`, `auth.ts` | Configure provider; keep capability gating |
| GAP-003 | P3 | Weak points | History chart / improvement30d still not shown on cards; some link `entityId` fields are free-text | `WeakPointsPage.tsx` | Add history panel + richer entity pickers |
| GAP-004 | P3 | Settings | Language persisted but UI not translated | `AuthProvider.tsx`, Settings | i18n or remove control |
| GAP-005 | P3 | Settings | Coming-soon connection/privacy/2FA affordances look interactive; View My Data is toast-only | `SettingsPage.tsx` | Hide or clearly disable |
| GAP-009 | P3 | Calendar | MiniCalendar ignores weekStart (always Sunday) | `MiniCalendar.tsx` | Pass preference like CalendarPage |
| GAP-010 | P3 | Analytics | `personal` section implemented in API but no Analytics UI tab | `AnalyticsPage.tsx`, `analytics.ts` | Add tab or drop unused route |
| GAP-011 | P3 | Nav | `/tasks` hidden from sidebar (`SIDEBAR_HIDDEN`) though route works | `AppShell.tsx` | Show in nav or document intentional |
| GAP-006 | P3 | Code changes | Sprint is a free-text field (not a sprint entity); diff text stored but not executed/rendered as a viewer | `devJournal.ts`, UI | Optional sprint entity / read-only diff viewer |
| GAP-007 | P3 | Docs drift | Older FEATURES/QA text may still imply communication localStorage | `FEATURES.md` etc. | Align docs to API-backed communication |
| GAP-008 | P2 | CI deploy | Empty `CLOUDFLARE_API_TOKEN` fails CI deploy (local wrangler can still work) | `.github` workflows | Set repo secret |
| GAP-012 | P3 | Communication | Client-side microphone recording not implemented; speaking audio is upload-only (R2) | `CommunicationPage.tsx` | Optional MediaRecorder UX |
| GAP-013 | P3 | A11Y | `Field` labels are not always `htmlFor`-linked to controls | `form.tsx` | Wire ids for getByLabel / screen readers |

No P0 broken core CRUD paths identified in static analysis of this commit.

---

## 40. PRODUCTION READINESS

| Area | Mark | Notes |
|---|---|---|
| Authentication | READY | Email/password solid |
| Authorization | READY | Ownership enforced |
| Validation | READY | Shared Zod |
| Dynamic data | READY | Core modules API-backed |
| No fake user data | READY | Sample data not shipped in UI paths reviewed |
| Database migrations | READY | Through `0006_p1_gaps` |
| Responsive UI | PARTIAL | E2E exists; not re-run this pass |
| Error handling | READY | Query/offline/429 patterns |
| Build | READY | Vite + Worker deploy path |
| Tests | READY | API vitest + Playwright suite |
| Security | READY | See §29 |
| Deployment | PARTIAL | App deployable; OAuth/email optional secrets; CI token |
| OAuth social login | PARTIAL / NOT READY without secrets | |

---

## 41. FINAL SUMMARY

| Metric | Count / assessment |
|---|---|
| Total modules (matrix rows) | 24 |
| Complete | 18 |
| Partial | 5 (OAuth/reset config, weak-point UX, settings extras, analytics personal tab missing, deploy/CI secrets) |
| Broken | 0 |
| Not implemented | 1+ (LinkedIn/Gmail/Notion/Calendar integrations; 2FA; email digests; i18n) |

| Dimension | Assessment |
|---|---|
| Frontend completion | High — all primary routes wired to APIs |
| Backend completion | High — CRUD + aggregates + cron |
| DB completion | High — schema matches features |
| Dynamic-data completion | High — communication fully API; localStorage not used for business data |
| Security completion | High for session app model |
| Automated-test coverage | Strong on API ownership/auth; good Playwright smoke/a11y/responsive/perf |
| Responsive verification | Covered by e2e suite historically; not re-executed in this doc pass |

### Strongest Areas

- End-to-end ownership model and shared Zod validation  
- Job-search core (companies/applications/interviews) with timeline + auto-advance  
- Study/daily-log/target auto-progress and dashboard aggregates  
- Communication and profile/dev modules on D1 (not mocks)  
- Auth hardening (rate limits, session rotation, re-auth)

### Biggest Remaining Gaps

- Production OAuth/email secret configuration  
- Weak-point history UX  
- Settings “coming soon” surfaces  
- True i18n  
- CI Cloudflare token for automated deploys  

### Production Blockers

- None for **password-auth** core product usage if D1/R2/migrations deployed.  
- **Social login** and **email password-reset** blocked until secrets configured.  
- Do not treat AUTH-020 as PASS without live OAuth evidence.

### Recommended Next Work Order

1. Configure and smoke Google/GitHub OAuth + password-reset email in the target environment.  
2. Set `CLOUDFLARE_API_TOKEN` for CI deploy.  
3. Weak-point history UI + entity pickers.  
4. Remove or quarantine coming-soon settings controls.  
5. Optional: i18n or drop language selector claim.

---

*End of analysis for commit `1ea25a6`. Documentation-only; no application code was modified for this report.*
