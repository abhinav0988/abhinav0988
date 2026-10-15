# Web screen inventory

Source inventory, not a claim that all interaction states were visually verified. Standalone search and notifications are shell overlays; microservices are managed from Code Change Log. No extra routes were introduced.

| Screen / route | Implementation | Existing composition and workflows | Native equivalent | Scope |
|---|---|---|---|---|
| Dashboard `/` | `apps/web/src/features/dashboard/DashboardPage.tsx` | Greeting, six KPI cards, schedule/tasks, quick actions, study and activity widgets | dashboard | Medium |
| Companies `/companies` | `apps/web/src/features/jobs/CompaniesPage.tsx` | Summary cards, status tabs, search/filter/sort, table, details and create/edit sheet | companies | Medium |
| Applications `/applications` | `apps/web/src/features/jobs/ApplicationsPage.tsx` | Pipeline metrics, status list, documents and application forms | applications | Medium |
| Interviews `/interviews` | `apps/web/src/features/jobs/InterviewsPage.tsx` | Upcoming/completed interviews, scheduling forms and linked application details | interviews | Medium |
| Salary Intelligence `/salary-intelligence` | `apps/web/src/features/salary/SalaryPage.tsx` | Profile/resume, market benchmarks, offers, practice, roadmap and unchanged calculators | salary | Large |
| Study Plan `/study-plan` | `apps/web/src/features/study/StudyPlanPage.tsx` | Topic progress, milestones, plans and topic create/edit | study-plan | Medium |
| Daily Log `/daily-log` | `apps/web/src/features/study/DailyLogPage.tsx` | Date and category filters, sessions, totals and logging forms | daily-log | Medium |
| Targets `/targets` | `apps/web/src/features/goals/TargetsPage.tsx` | Goal progress, milestones, linked tasks and target forms | targets | Medium |
| My Schedule `/schedule` | `apps/web/src/features/schedule/SchedulePage.tsx` | Today, calendar, missed, study plans, progress, reports, routines and review | schedule | Large |
| Tasks `/tasks` | `apps/web/src/features/goals/TasksPage.tsx` | Task statuses, due dates, priorities, filters and task forms | tasks | Medium |
| Analytics `/analytics` | `apps/web/src/features/analytics/AnalyticsPage.tsx` | Overview, applications, interviews, study, activity, targets and time charts | analytics | Medium |
| Calendar `/calendar` | `apps/web/src/features/content/CalendarPage.tsx` | Month/day events, category filters, navigation and event forms | calendar | Medium |
| Notes `/notes` | `apps/web/src/features/content/NotesPage.tsx` | Search, category cards, rich-text editor, pinning and detail | notes | Medium |
| Resources `/resources` | `apps/web/src/features/content/ResourcesPage.tsx` | Saved resources, categories, search/filter and details/forms | resources | Medium |
| Developer Dashboard `/dev` | `apps/web/src/features/dev/DevDashboardPage.tsx` | Development summaries, recent changes, weak points, communication and quick actions | dev | Medium |
| Code Change Log `/code-changes` | `apps/web/src/features/dev/CodeChangesPage.tsx` | Changes, services, environment filters, microservice manager and change forms | code-changes | Medium |
| Daily Journal `/journal` | `apps/web/src/features/dev/JournalPage.tsx` | Reflection entries, category filters, detail and forms | journal | Medium |
| Weak Points `/weak-points` | `apps/web/src/features/dev/WeakPointsPage.tsx` | Improvement progress, status filters, assessments and stepper forms | weak-points | Medium |
| Communication `/communication` | `apps/web/src/features/dev/CommunicationPage.tsx` | Sentences, thoughts, vocabulary, grammar and speaking records/forms | communication | Medium |
| Settings/Profile `/settings` | `apps/web/src/features/settings/SettingsPage.tsx` | Overview plus profile, account, preferences, appearance, notifications, connections, data | settings | Large |

Authentication: `/login`, `/signup`, `/forgot-password` use `AuthPages.tsx`; existing hero, shared button styles and forms remain. `/*` renders the existing not-found screen. All list/detail/edit/modal variants continue to use their existing route/query/state model.
