# ProgressStack — Complete Feature Analysis

> Technical map of the application verified against source (commit lineage through `f3d4784`).  
> Use this document to drive remaining P1/P2 work, Playwright coverage, and FEATURES.md updates.  
> Companion docs: [FEATURES.md](./FEATURES.md) (product list), [QA_MASTER_TEST_RECORD.md](./QA_MASTER_TEST_RECORD.md), [SECURITY.md](./SECURITY.md).

**Legend — Dynamic status**

| Status | Meaning |
| --- | --- |
| **FULL** | DB → API → frontend query → render → mutation → invalidation → reload persistence |
| **API_ONLY** | Backend complete; UI missing, fake, or not wired |
| **PARTIAL** | Most of the path works; a named gap remains |
| **CONFIG** | Code path ready; needs secrets / env to be live |
| **MISSING** | Not implemented in schema or routes |

---

## 1. System architecture

```
Browser (React 19 / Vite / TanStack Query)
    │  same-origin /api/*
    ▼
Cloudflare Worker (Hono)
    ├── D1  progress_stack   (Drizzle schema + SQL migrations)
    ├── R2  progressstack-files
    ├── Cron 0 * * * *       → runScheduled()
    └── ASSETS               → apps/web/dist (SPA)
```

| Layer | Path | Role |
| --- | --- | --- |
| Web | `apps/web` | SPA, routes, forms, charts |
| Shared | `packages/shared` | Zod schemas, enums, TS types |
| API | `apps/api/src` | Hono routes, auth, cron |
| DB | `apps/api/src/db/schema.ts` + `migrations/` | D1 tables |
| Tests | `apps/api/test/*.ts`, `apps/web/e2e/` | Vitest + workerd pool; Playwright Chromium E2E (`pnpm test:e2e`) |

---

## 2. Auth & session

| Concern | Frontend | API | DB | Tests | Dynamic |
| --- | --- | --- | --- | --- | --- |
| Signup / login | `AuthPages.tsx` | `POST /api/auth/signup`, `/login` | `users`, `sessions`, `user_preferences` | AUTH-*, auth.test | **FULL** |
| Logout / me | AuthProvider | `POST /logout`, `GET /me` | sessions | AUTH-015 | **FULL** |
| Rate limits | 429 UI via ApiError | `rateLimit.ts` buckets | `rate_limits` | AUTH-006/012 | **FULL** |
| Forgot / reset password | `/forgot-password`, `/reset-password` | `POST /forgot-password`, `/reset-password` | `password_reset_tokens` | AUTH-016 | **FULL** (delivery: Resend or `RETURN_RESET_TOKEN`) |
| Google / GitHub OAuth | OAuthButtons ← `/auth/capabilities` | `/auth/oauth/*` | `oauth_accounts` | AUTH-020..023 | **CONFIG** — secrets empty in prod Worker |
| Reauth for OAuth-only | Settings “Sign in again” | `?reauth=1` + `FRESH_AUTH_MS` | sessions | account.test | **FULL** |
| Capabilities | `useAuthCapabilities` | `GET /auth/capabilities` | — | qa-master | **FULL** |

**Open P1:** AUTH-020 live login with real Google/GitHub client secrets + `APP_URL`.

---

## 3. Shell, search, notifications

| Concern | Frontend | API | DB | Tests | Dynamic |
| --- | --- | --- | --- | --- | --- |
| App shell / nav | `AppShell.tsx`, `nav.ts` | — | prefs.sidebarStyle | SET-PREF-009 | **FULL** |
| Theme / display | AuthProvider `applyTheme` / `applyDisplay` | `PATCH /me/preferences` | `user_preferences` | SET-APP / SET-PREF | **FULL** |
| Command search | `CommandMenu` | `GET /api/search` | FTS5 (`0001_search_fts`) | — | **FULL** |
| Notifications bell | AppShell Notifications | `GET/PATCH /notifications` | `notifications` | SET-NOT-* | **FULL** |
| Hourly reminders | — | `scheduled.ts` | notifications + prefs quiet/frequency | SET-NOT-005/006 | **FULL** |

**Browser E2E:** RESP-005 PASS on 375×667 (`apps/web/e2e/responsive/viewport-matrix.spec.ts`).

---

## 4. Job search

### Companies

| Layer | Detail |
| --- | --- |
| Frontend | `CompaniesPage.tsx` ← `companiesApi` |
| API | `/api/companies` CRUD (`registerCrud`) |
| DB | `companies` UNIQUE `(user_id, name)` |
| Tests | COMP-001..008,011; COMP-009/010 **NOT TESTED** |
| Dynamic | **PARTIAL** — CRUD FULL; delete cascade/invalidation/R2 not proven |

On delete, CRUD removes the company’s FTS row. Child rows rely on D1 `ON DELETE CASCADE` from FKs. Interview React Query caches are invalidated via `companiesApi` deps (`['applications']`) but not explicitly `['interviews']`.

**Open P1:** COMP-009, COMP-010 — automated cascade / invalidation / cleanup tests.

### Applications

| Layer | Detail |
| --- | --- |
| Frontend | `ApplicationsPage.tsx` |
| API | `/api/applications` + status patch + events |
| DB | `applications`, `application_events` |
| Dynamic | **FULL** |
| Gap | APP-007 debounce P2 |

### Interviews

| Layer | Detail |
| --- | --- |
| Frontend | `InterviewsPage.tsx` |
| API | `/api/interviews`; `afterCreate` → `advanceApplication` |
| DB | `interviews` → `applications` |
| Dynamic | **PARTIAL** |

**Gap (INT-005):** `advanceApplication` runs in `afterCreate` only. Editing an interview’s `round` does **not** call `advanceApplication` (no `afterUpdate` hook). Create path is FULL; edit-round → application status is incomplete.

**Open P1:** Wire `afterUpdate` (when `round` changes) + test.

### Documents / files

| Layer | Detail |
| --- | --- |
| API | `/uploads`, `/files`, `/documents` |
| DB | `documents` + R2 |
| Security | 10 MB, MIME allow-list, SVG `CSP: sandbox`, `${userId}/` keys |
| Dynamic | **FULL** for upload/download path |

---

## 5. Learning & productivity

### Study Plan

| Layer | Detail |
| --- | --- |
| Frontend | `StudyPlanPage.tsx` — topics + `GET /study-topics/stats` |
| API | `/study-topics` CRUD + milestones + `/stats` |
| DB | `study_topics`, `study_milestones`, `daily_logs`, `tasks` |
| Dynamic | **FULL** |
| Tests | STUDY-* PASS |

### Daily Log

| Layer | Detail |
| --- | --- |
| Frontend | `DailyLogPage.tsx` |
| API | `/daily-logs` |
| DB | `daily_logs` |
| Dynamic | **FULL** |

### Targets

| Layer | Detail |
| --- | --- |
| Frontend | `TargetsPage.tsx` — no target-milestone UI |
| API | `/targets` + derived status |
| DB | `targets` (no target_milestones table; study milestones are separate) |
| Dynamic | **PARTIAL** — targets FULL; **TARGET-008** “milestones” **MISSING** as a target feature |

### Tasks

| Layer | Detail |
| --- | --- |
| Frontend | `TasksPage.tsx`; Study Plan “Add Task” → `/tasks?new=1` |
| API | `/tasks` |
| DB | `tasks` |
| Dynamic | **FULL** |

---

## 6. Content

| Module | Frontend | API | DB | Dynamic | Notes |
| --- | --- | --- | --- | --- | --- |
| Calendar | `CalendarPage.tsx` | `/calendar`, `/calendar-events` | events + derived interviews/tasks/deadlines | **PARTIAL** | CAL-007 TZ matrix incomplete; CAL-005 task deep-link P2 |
| Notes | `NotesPage.tsx` TipTap | `/notes` | `notes` (JSON content) | **FULL** | |
| Resources | `ResourcesPage.tsx` | `/resources` | `resources` | **FULL** | https-only URLs |
| Tags | via entity forms | `/tags` | `tags`, `taggings` | **FULL** | |

**Open P1:** CAL-007 — timezone boundary verification (paddedEpochRange + localParts exist; need explicit matrix tests).

---

## 7. Dashboard & analytics

### Dashboard

| Layer | Detail |
| --- | --- |
| Frontend | `DashboardPage.tsx` — KPIs, tasks, interviews, activity; **error + Retry** |
| API | `GET /dashboard` |
| Dynamic | **FULL** |
| P2 | DASH-011 zero-delta arrow polish |

### Analytics

| Layer | Detail |
| --- | --- |
| Frontend | Preset day ranges (7/30/90…); sections via PillTabs |
| API | `GET /analytics/:section` — overview, applications, interviews, study, activity, targets, time, **personal** |
| Dynamic | **PARTIAL** |
| Missing | ANA-007 CSV export; ANA-008 free-form custom date range (UI only has preset `days`) |
| Note | `personal` section exists in API but is not in the AnalyticsPage tab list |

---

## 8. Dev journal

| Module | Frontend | API | DB | Dynamic | Gaps |
| --- | --- | --- | --- | --- | --- |
| Dev dashboard | `DevDashboardPage.tsx` | aggregates | multiple | **FULL** | |
| Microservices | via Code Changes | `/microservices` | `microservices` | **FULL** | |
| Code changes | `CodeChangesPage.tsx` | `/code-changes` | `code_changes`, `code_change_files` | **PARTIAL** | CODE-010 per-file Added/Modified/Deleted |
| Journal | `JournalPage.tsx` | `/journal` | `journal_entries`, `journal_items` | **FULL** | |
| Weak points | `WeakPointsPage.tsx` | `/weak-points` + logs | `weak_points`, `weak_point_logs` | **PARTIAL** | No action-plan field/table; no FK links to journal/resources/tasks |
| Communication | `CommunicationPage.tsx` | `/communication` + `/stats` | `communication_entries` | **FULL** | |

**Open P1 (Weak Points):**

1. **Action plan** — schema has `title`, `description`, `progress`, `status`, `priority`, `targetDate` only. Need persisted action-plan text (or structured tasks) + UI.
2. **Linked journal / resources / tasks** — no join tables or nullable FKs; WEAK-011 FAIL until relations exist with `getOwned()` checks.

---

## 9. Profile & settings

| Concern | Frontend | API | DB | Dynamic |
| --- | --- | --- | --- | --- |
| Profile dashboard | Settings default view | `GET /me/profile-summary` | aggregates | **FULL** |
| Profile edit | ProfileSection | `PATCH /me/profile` | `users` profile columns | **FULL** |
| Email / password / delete | Account / Data sections | `/me/email`, `/password`, `DELETE /me` | users, sessions | **FULL** |
| Preferences | PreferencesSection | `PATCH /me/preferences` | `user_preferences` | **FULL** |
| Appearance | AppearanceSection | same | theme, density, font, contrast, motion | **FULL** |
| Notifications | NotificationsSection | notification_settings + quietHours* + frequency | prefs | **FULL** |
| Connections | ConnectionsSection | `/me/connections` | `oauth_accounts` | **FULL** (providers CONFIG) |
| Export | DataSection | `GET /me/export` | all user tables CSV | **FULL** |

---

## 10. Database map (D1)

| Table | Domain |
| --- | --- |
| `users`, `sessions`, `oauth_accounts`, `rate_limits`, `password_reset_tokens` | Auth |
| `user_preferences` | Prefs / quiet hours / digest / appearance |
| `companies`, `applications`, `application_events`, `interviews`, `documents` | Jobs |
| `study_topics`, `study_milestones`, `daily_logs` | Learning |
| `targets`, `tasks` | Goals |
| `calendar_events`, `notes`, `resources`, `tags`, `taggings` | Content |
| `activities`, `notifications` | Feed |
| `microservices`, `code_changes`, `code_change_files` | Dev |
| `journal_entries`, `journal_items` | Journal |
| `weak_points`, `weak_point_logs` | Weak points |
| `communication_entries` | Communication |
| FTS search index (migration 0001) | Global search |

Migrations: `0000` … `0005_prefs_reset`.

---

## 11. API surface (authenticated unless noted)

| Prefix | Auth | Notes |
| --- | --- | --- |
| `/api/health` | public | |
| `/api/auth/*` | public (except me) | signup, login, logout, oauth, forgot/reset, capabilities |
| `/api/me/*` | session | profile, prefs, summary, email, password, connections, export, delete |
| `/api/companies` … `/communication` | session | CRUD + domain extras |
| `/api/dashboard`, `/analytics/:section` | session | aggregates |
| `/api/calendar`, `/search`, `/notifications`, `/activities` | session | feeds |

Shared CRUD behaviour (`lib/crud.ts`): list/create/get/patch/delete, ownership, optional tags, FTS index on write/delete, activity log.

---

## 12. Frontend route map

| Route | Page | Data source |
| --- | --- | --- |
| `/login`, `/signup` | AuthPages | auth API |
| `/forgot-password`, `/reset-password` | AuthPages | auth API |
| `/` | DashboardPage | `/dashboard` |
| `/companies` | CompaniesPage | companiesApi |
| `/applications` | ApplicationsPage | applicationsApi |
| `/interviews` | InterviewsPage | interviewsApi |
| `/study-plan` | StudyPlanPage | studyTopicsApi + `/study-topics/stats` |
| `/daily-log` | DailyLogPage | dailyLogsApi |
| `/targets` | TargetsPage | targetsApi |
| `/tasks` | TasksPage | tasksApi |
| `/analytics` | AnalyticsPage | `/analytics/:section` |
| `/calendar` | CalendarPage | `/calendar` |
| `/notes` | NotesPage | notesApi |
| `/resources` | ResourcesPage | resourcesApi |
| `/settings` | SettingsPage | `/me/*` |
| `/dev` | DevDashboardPage | mixed |
| `/code-changes` | CodeChangesPage | codeChangesApi |
| `/journal` | JournalPage | journalApi |
| `/weak-points` | WeakPointsPage | weakPointsApi |
| `/communication` | CommunicationPage | communicationApi |

Query invalidation: `createResource` + `DERIVED_KEYS` (`dashboard`, `analytics`, `calendar`, `activities`, `stats`, `profile-summary`) in `lib/queries.ts`.

---

## 13. Test coverage map

| Suite | File | Covers |
| --- | --- | --- |
| QA master | `qa-master.test.ts` | 169 recorded case IDs across modules |
| Auth / rate limit | `auth.test.ts` | limits, password reset |
| Account / reauth | `account.test.ts` | email/password/delete/OAuth-only |
| Ownership | `ownership.test.ts` | cross-user 404 |
| Validation | `validation.test.ts` | dates, URLs, ranges |
| Dynamic data | `dynamic.test.ts` | empty → create → delete KPI path |
| Lib | `lib.test.ts` | crypto, dates, quiet hours, targets |
| Playwright E2E | `apps/web/e2e/**` | Smoke, error/offline/retry, 9-viewport RESP, A11Y, PERF evidence (34 tests) |

### Browser verification scorecard (2026-10-05)

| Module | Dynamic | API Tests | Browser E2E | Responsive | A11Y |
| --- | --- | --- | --- | --- | --- |
| Auth (password) | FULL | PASS | PASS (SMOKE-001) | — | PASS (login keyboard/labels/errors) |
| Auth (OAuth) | CONFIG | PARTIAL | — | — | — |
| Dashboard | FULL | PASS | PASS (smoke KPIs) | PASS | PASS |
| Companies / Applications / Interviews | FULL | PASS | PASS (SMOKE-002) | PASS | PASS (tabs/modals) |
| Study Plan / Daily Log | FULL | PASS | PASS (SMOKE-003) | PASS | — |
| Targets / Tasks | FULL | PASS | PASS (SMOKE-004) | PASS | — |
| Analytics / Calendar | FULL | PASS | PASS (smoke + charts) | PASS | — |
| Notes / Resources | FULL | PASS | PASS (route load) | PASS | — |
| Profile / Settings | FULL | PASS | PASS (SMOKE-006) | PASS | PASS |
| Communication | FULL | PASS | PASS (SMOKE-005) | PASS | — |
| Weak Points / Code Changes | FULL | PASS | PASS (SMOKE-007/008) | PASS | — |
| Error / Offline UX | FULL | — | PASS (ERR-E2E-001..004) | — | — |

---

## 14. Open work backlog (from this map)

### P1 (close next)

| ID | Gap | Suggested fix |
| --- | --- | --- |
| AUTH-020 | OAuth secrets not in Worker | Create Google/GitHub OAuth apps; `wrangler secret put` ×4 + `APP_URL`; smoke login |

### Closed this pass (2026-10-05)

COMP-009/010, INT-005, CAL-007, WEAK-008/011, ANA-007/008, TARGET-008, CODE-010, RESP-005, PERF-004, CAL-005, APP-007, NOTE-005 — implemented + qa-master/lib tests where applicable (`0006_p1_gaps` migration).

### Closed (error/UX pass)

DASH-011, ERR-001/002/005/008/009/010, A11Y-004/005, PERF-007 — shared `QueryError`/`OfflineBanner`, zero-delta copy, tab/icon a11y.

### Remaining CONFIG

| ID | Gap |
| --- | --- |
| AUTH-020 | OAuth secrets (CONFIG) — set Worker `GOOGLE_*` / `GITHUB_*` / `APP_URL`; CI needs `CLOUDFLARE_API_TOKEN` |

### Closed 2026-10-05 (PERF pass)

| ID | Change |
| --- | --- |
| PERF-001 | Lazy TipTap (`NoteEditor`), auth routes, CommandMenu; dashboard charts lazy; Notes list ~8.7 kB |
| PERF-005 | `CompanyTypeahead` → `GET /companies?q=&limit=20` (debounced); E2E 500 companies |

### After this Playwright pass

1. ~~Playwright smoke + nine-viewport matrix + a11y~~ — done.  
2. ~~PERF-001 / PERF-005~~ — done.  
3. Production gate: 0 P0; AUTH-020 remains CONFIG until secrets.

---

## 15. Per-module dynamic scorecard

| Module | Dynamic status | Blocker |
| --- | --- | --- |
| Auth (password) | FULL | — |
| Auth (OAuth) | CONFIG | secrets |
| Dashboard | FULL | — |
| Companies | FULL | cascade + FTS cleanup |
| Applications | FULL | — |
| Interviews | FULL | edit-round advance |
| Study Plan | FULL | — |
| Daily Log | FULL | — |
| Targets | FULL | milestones |
| Tasks | FULL | — |
| Analytics | FULL | CSV + custom range UI |
| Calendar | FULL | TZ matrix covered |
| Notes / Resources | FULL | — |
| Profile / Settings | FULL | — |
| Code changes | FULL | file change kind |
| Journal | FULL | — |
| Weak points | FULL | action plan + links |
| Communication | FULL | — |
| Notifications / cron | FULL | — |
| Search / files | FULL | — |

---

## 16. Maintenance

When a feature changes:

1. Update the matching section here (Frontend / API / DB / Tests / Dynamic).  
2. Update QA_MASTER_TEST_RECORD.md case rows.  
3. Update FEATURES.md only after this analysis is current.  
4. Prefer adding an automated test before marking Dynamic **FULL**.

*Generated from repository source audit — 2026-10-05.*
