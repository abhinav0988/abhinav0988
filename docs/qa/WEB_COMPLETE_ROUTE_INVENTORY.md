# Web Complete Route Inventory

**Date:** 2026-10-26  
**Source of truth:** `apps/web/src/app/router.tsx` + `apps/web/src/components/layout/nav.ts`  
**Local:** `http://127.0.0.1:5173` → API `8787`  
**Live reference (read-only):** `https://progressstack.blobforges.workers.dev`

Status columns start as **PENDING** and are updated as the audit progresses. Do not treat file existence as PASS.

| Legend | Meaning |
| --- | --- |
| Visual / Functional | PENDING · IN_PROGRESS · PASS · PARTIAL · FAIL · BLOCKED |

---

## A. Authentication (no sidebar)

| ID | URL | Component | Nav | Actions | API | Required states | Visual | Functional |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W-A01 | `/login` | `AuthPages.LoginPage` | Auth | Login, show password, remember, forgot link | `POST /auth/login`, capabilities | empty/focus/filled/invalid/error/success | **PASS** (WEB-001) | **PASS** |
| W-A02 | `/signup` | `AuthPages.SignupPage` | Auth | Create account, password rules | `POST /auth/signup` | empty→valid→submit | **PASS** (WEB-001) | **PASS** |
| W-A03 | `/forgot-password` | `AuthPages.ForgotPasswordPage` | Auth | Reset password (email+new) | `POST /auth/forgot-password` | empty/invalid/404/success | **PASS** (WEB-001) | **PASS** |
| — | `/reset-password` | **Not implemented** | — | Combined into forgot-password | — | N/A | N/A | N/A |

Shared control: `AuthInput` in `AuthPages.tsx` (not `components/ui/form.tsx`).

---

## B. Main shell routes (`AppShell`)

| ID | URL | Component | Nav | Actions | API (typical) | Required states | Visual | Functional |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W-B01 | `/` | `DashboardPage` | Main | Widgets, links | dashboard aggregates | empty/populated | **PASS** | **PASS** smoke |
| W-B02 | `/companies` | `CompaniesPage` | Main | CRUD sheet, filter, search | `/companies` | empty/CRUD | **PASS** | **PASS** |
| W-B03 | `/applications` | `ApplicationsPage` | Main | CRUD, filters | `/applications` | empty/CRUD | **PASS** | **PASS** e2e |
| W-B04 | `/interviews` | `InterviewsPage` | Main | CRUD | `/interviews` | empty/CRUD | **PASS** | **PASS** e2e |
| W-B05 | `/salary-intelligence` | `SalaryPage` | Main | Tabs `?tab=` | `/salary/*` | each tab | **PASS** | **PASS** e2e |
| W-B06 | `/study-plan` | `StudyPlanPage` | Main | Topics, practice, timer | `/study-*` | CRUD + practice | **PASS** | **PASS** e2e |
| W-B07 | `/daily-log` | `DailyLogPage` | Main | CRUD | `/daily-logs` | CRUD | **PASS** | **PASS** e2e |
| W-B08 | `/targets` | `TargetsPage` | Main | CRUD | `/targets` | CRUD | **PASS** | **PASS** e2e |
| W-B09 | `/schedule` | `SchedulePage` | Main | Tabs overview…review | `/schedule/*` | each tab | **PASS** | **PASS** e2e |
| W-B10 | `/tasks` | `TasksPage` | Main | CRUD | `/tasks` | CRUD | **PASS** | **PASS** e2e |
| W-B11 | `/analytics` | `AnalyticsPage` | Main | Charts, filters | analytics APIs | empty/populated | **PASS** | **PASS** smoke |
| W-B12 | `/calendar` | `CalendarPage` | Main | Events | `/calendar-events` | CRUD | **PASS** | **PARTIAL** |
| W-B13 | `/notes` | `NotesPage` | Main | Editor CRUD | `/notes` | CRUD | **PASS** | **PARTIAL** |
| W-B14 | `/resources` | `ResourcesPage` | Main | CRUD | `/resources` | CRUD | **PASS** | **PARTIAL** |
| W-B15 | `/settings` | `SettingsPage` | Footer / avatar | Profile, prefs, password | `/settings`, `/auth/*` | forms | **PASS** | **PASS** e2e |
| W-B16 | `/dev` | `DevDashboardPage` | Dev | Overview | dev aggregates | populated | **PASS** | **PARTIAL** |
| W-B17 | `/code-changes` | `CodeChangesPage` | Dev | CRUD | `/code-changes` | CRUD | **PASS** | **PARTIAL** |
| W-B18 | `/journal` | `JournalPage` | Dev | CRUD | `/journal` | CRUD | **PASS** | **PARTIAL** |
| W-B19 | `/weak-points` | `WeakPointsPage` | Dev | CRUD | `/weak-points` | CRUD | **PASS** | **PARTIAL** |
| W-B20 | `/communication` | `CommunicationPage` | Dev | CRUD | `/communication` | CRUD | **PASS** | **PARTIAL** |
| W-B21 | `*` (404) | inline `NotFound` | — | Back to dashboard | — | invalid URL | **PASS** | **PASS** |

---

## C. Self-Care (`SelfCarePage` + dedicated dashboards)

| ID | URL | UI | Nav | Notes | Visual | Functional |
| --- | --- | --- | --- | --- | --- | --- |
| W-C00 | `/self-care` | Overview | Self-Care | KPIs | **PASS** | **PASS** smoke |
| W-C01 | `/self-care/medicine` | `MedicineDashboard` | Self-Care | List/schedules/inventory | **PASS** | **PASS** smoke |
| W-C02 | `/self-care/water` | Dedicated + `WaterInsights` | Self-Care | Intake/goal | **PASS** | **PASS** smoke |
| W-C03 | `/self-care/food` | Dedicated | Self-Care | Meals | **PASS** | **PASS** smoke |
| W-C04 | `/self-care/fitness` | `GymDashboard` | Self-Care | Workouts/sets | **PASS** | **PASS** smoke |
| W-C05 | `/self-care/skincare` | `SkincareDashboard` | Self-Care | Products→usage | **PASS** | **PASS** smoke |
| W-C06 | `/self-care/sleep` | `SleepDashboard` | Self-Care | Logs | **PASS** | **PASS** smoke |
| W-C07 | `/self-care/reading` | `ReadingDashboard` | Self-Care | Books/sessions | **PASS** | **PASS** smoke |
| W-C08 | `/self-care/study` | Redirect → `/study-plan` | Self-Care | Soft alias | **PASS** | **PASS** |
| W-C09 | `/self-care/health` | `HealthDashboard` | Self-Care | Records | **PASS** | **PARTIAL** |
| W-C10 | `/self-care/appointments` | `AppointmentsDashboard` | Self-Care | Appointments | **PASS** | **PARTIAL** |
| W-C11 | `/self-care/habits` | `HabitsDashboard` | Self-Care | Habits/reminders | **PASS** | **PASS** smoke |
| W-C12 | `/self-care/reports` | `ReportsDashboard` | Self-Care | `?tab=` `?period=` | **PASS** | **PASS** smoke |
| W-C13 | `/self-care/{unknown}` | In-page unknown | — | Error state | PENDING | PENDING |

Nested sheets/dialogs (add/edit/detail/history) are exercised per module during functional audit; they are not separate router paths.

---

## D. Soft / nested query surfaces (same route file)

| Surface | Parent route | Mechanism |
| --- | --- | --- |
| Salary tabs | `/salary-intelligence` | `?tab=` |
| Schedule tabs | `/schedule` | `?tab=` |
| Reports filters | `/self-care/reports` | `?tab=` `?period=` |
| Command “new” | several | `?new=1` |
| Search / notifications | shell overlays | AppShell (not routes) |

---

## Totals

| Metric | Count |
| --- | ---: |
| Distinct router path patterns | **25** (+ catch-all) |
| Auth pages | **3** (no separate reset-password) |
| Main + Dev + Settings pages | **20** |
| Self-Care URL surfaces | **14** (incl. overview, reports, study redirect, unknown) |
| Reachable from sidebar/footer | All authenticated feature routes above |

---

## Inventory notes

1. Notifications and global Search are **shell overlays**, not dedicated routes.  
2. Profile editing lives under **Settings**, not `/profile`.  
3. Audit must click sidebar items; deep-link-only checks are insufficient for navigation PASS.
