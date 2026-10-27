# ProgressStack — Complete Backend Feature Inventory

Generated: `2026-10-27T11:09:16Z` (UTC)
Environment: Cloudflare Vitest pool workers (isolated local D1 + R2). Production was not modified.

## Summary
- Route modules mounted in `apps/api/src/index.ts`: **10** logical groups
- Unique method+path contracts inventoried: **228**
- `registerCrud` resources: **21** (each exposes list/create/get/patch/delete)
- D1 tables (from migrations): **54**
- Existing + new Vitest files: **29**; tests: **314 passed**

## Architecture
- Worker entry: `apps/api/src/index.ts` (`fetch` + `scheduled`)
- Auth: cookie session `ps_session` via `middleware/auth.ts` on `/api/*` except `/api/auth/*` and `/api/health`
- DB: D1 binding `DB` / database `progress_stack`
- Storage: R2 binding `FILES`
- Cron: `*/5 * * * *` → `scheduled.ts` (hourly care/task jobs on minute < 5)

## Module inventory
### Health
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| GET | /api/health | no | index.ts | PASS (smoke) |

### Auth & Account
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| GET | /api/auth/capabilities | no | auth.ts | covered by suite |
| POST | /api/auth/forgot-password | no | auth.ts | covered by suite |
| POST | /api/auth/login | no | auth.ts | covered by suite |
| POST | /api/auth/logout | no | auth.ts | covered by suite |
| GET | /api/auth/me | no | auth.ts | covered by suite |
| GET | /api/auth/oauth/:provider | no | oauth.ts | covered by suite |
| GET | /api/auth/oauth/:provider/callback | no | oauth.ts | covered by suite |
| GET | /api/auth/oauth/providers | no | oauth.ts | covered by suite |
| POST | /api/auth/signup | no | auth.ts | covered by suite |
| DELETE | /api/me | yes | me.ts | covered by suite |
| GET | /api/me/connections | yes | me.ts | covered by suite |
| DELETE | /api/me/connections/:provider | yes | me.ts | covered by suite |
| PATCH | /api/me/email | yes | me.ts | covered by suite |
| GET | /api/me/export | yes | me.ts | covered by suite |
| PATCH | /api/me/password | yes | me.ts | covered by suite |
| GET | /api/me/preferences | yes | me.ts | covered by suite |
| PATCH | /api/me/preferences | yes | me.ts | covered by suite |
| PATCH | /api/me/profile | yes | me.ts | covered by suite |
| GET | /api/me/profile-summary | yes | me.ts | covered by suite |

### Career
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| GET | /api/applications | yes | applications | covered by suite |
| POST | /api/applications | yes | applications | covered by suite |
| DELETE | /api/applications/:id | yes | applications | covered by suite |
| GET | /api/applications/:id | yes | applications | covered by suite |
| PATCH | /api/applications/:id | yes | applications | covered by suite |
| PATCH | /api/applications/:id/status | yes | applications.ts | covered by suite |
| GET | /api/applications/:id/timeline | yes | applications.ts | covered by suite |
| GET | /api/applications/stats | yes | applications.ts | covered by suite |
| GET | /api/companies | yes | companies | covered by suite |
| POST | /api/companies | yes | companies | covered by suite |
| DELETE | /api/companies/:id | yes | companies | covered by suite |
| GET | /api/companies/:id | yes | companies | covered by suite |
| PATCH | /api/companies/:id | yes | companies | covered by suite |
| GET | /api/documents | yes | files.ts | covered by suite |
| POST | /api/documents | yes | files.ts | covered by suite |
| DELETE | /api/documents/:id | yes | files.ts | covered by suite |
| GET | /api/interviews | yes | interviews | covered by suite |
| POST | /api/interviews | yes | interviews | covered by suite |
| DELETE | /api/interviews/:id | yes | interviews | covered by suite |
| GET | /api/interviews/:id | yes | interviews | covered by suite |
| PATCH | /api/interviews/:id | yes | interviews | covered by suite |
| GET | /api/interviews/stats | yes | interviews.ts | covered by suite |

### Salary
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| POST | /api/salary/:id/follow-up-task | yes | salary.ts | covered by suite |
| GET | /api/salary/benchmarks | yes | salary | covered by suite |
| POST | /api/salary/benchmarks | yes | salary | covered by suite |
| DELETE | /api/salary/benchmarks/:id | yes | salary | covered by suite |
| GET | /api/salary/benchmarks/:id | yes | salary | covered by suite |
| PATCH | /api/salary/benchmarks/:id | yes | salary | covered by suite |
| GET | /api/salary/job-posts | yes | salary | covered by suite |
| POST | /api/salary/job-posts | yes | salary | covered by suite |
| DELETE | /api/salary/job-posts/:id | yes | salary | covered by suite |
| GET | /api/salary/job-posts/:id | yes | salary | covered by suite |
| PATCH | /api/salary/job-posts/:id | yes | salary | covered by suite |
| GET | /api/salary/negotiations | yes | salary | covered by suite |
| POST | /api/salary/negotiations | yes | salary | covered by suite |
| DELETE | /api/salary/negotiations/:id | yes | salary | covered by suite |
| GET | /api/salary/negotiations/:id | yes | salary | covered by suite |
| PATCH | /api/salary/negotiations/:id | yes | salary | covered by suite |
| GET | /api/salary/offers | yes | salary | covered by suite |
| POST | /api/salary/offers | yes | salary | covered by suite |
| DELETE | /api/salary/offers/:id | yes | salary | covered by suite |
| GET | /api/salary/offers/:id | yes | salary | covered by suite |
| PATCH | /api/salary/offers/:id | yes | salary | covered by suite |
| GET | /api/salary/practice | yes | salary.ts | covered by suite |
| POST | /api/salary/practice | yes | salary.ts | covered by suite |
| GET | /api/salary/profile | yes | salary.ts | covered by suite |
| PUT | /api/salary/profile | yes | salary.ts | covered by suite |
| GET | /api/salary/resume | yes | salary.ts | covered by suite |
| POST | /api/salary/resume | yes | salary.ts | covered by suite |
| DELETE | /api/salary/resume/:id | yes | salary.ts | covered by suite |
| GET | /api/salary/roadmap | yes | salary.ts | covered by suite |
| POST | /api/salary/roadmap/plan | yes | salary.ts | covered by suite |
| GET | /api/salary/scenarios | yes | salary.ts | covered by suite |
| GET | /api/salary/summary | yes | salary.ts | covered by suite |

### Study
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| GET | /api/assessments | yes | assessments.ts | covered by suite |
| POST | /api/assessments | yes | assessments.ts | covered by suite |
| GET | /api/study-practice | yes | studyPractice.ts | covered by suite |
| POST | /api/study-practice | yes | studyPractice.ts | covered by suite |
| DELETE | /api/study-practice/:id | yes | studyPractice.ts | covered by suite |
| POST | /api/study-practice/:id/start | yes | studyPractice.ts | covered by suite |
| GET | /api/study-practice/attempts | yes | studyPractice.ts | covered by suite |
| GET | /api/study-practice/attempts/:id | yes | studyPractice.ts | covered by suite |
| PATCH | /api/study-practice/attempts/:id | yes | studyPractice.ts | covered by suite |
| POST | /api/study-practice/attempts/:id/submit | yes | studyPractice.ts | covered by suite |
| GET | /api/study-timer/:id | yes | studyTimer.ts | covered by suite |
| POST | /api/study-timer/:id | yes | studyTimer.ts | covered by suite |
| GET | /api/study-topics | yes | studyTopics | covered by suite |
| POST | /api/study-topics | yes | studyTopics | covered by suite |
| DELETE | /api/study-topics/:id | yes | studyTopics | covered by suite |
| GET | /api/study-topics/:id | yes | studyTopics | covered by suite |
| PATCH | /api/study-topics/:id | yes | studyTopics | covered by suite |
| POST | /api/study-topics/:id/milestones | yes | studyTopics.ts | covered by suite |
| DELETE | /api/study-topics/milestones/:mid | yes | studyTopics.ts | covered by suite |
| PATCH | /api/study-topics/milestones/:mid | yes | studyTopics.ts | covered by suite |
| GET | /api/study-topics/stats | yes | studyTopics.ts | covered by suite |

### Productivity
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| GET | /api/calendar | yes | feeds.ts | covered by suite |
| GET | /api/calendar-events | yes | content | covered by suite |
| POST | /api/calendar-events | yes | content | covered by suite |
| DELETE | /api/calendar-events/:id | yes | content | covered by suite |
| GET | /api/calendar-events/:id | yes | content | covered by suite |
| PATCH | /api/calendar-events/:id | yes | content | covered by suite |
| GET | /api/daily-logs | yes | dailyLogs | covered by suite |
| POST | /api/daily-logs | yes | dailyLogs | covered by suite |
| DELETE | /api/daily-logs/:id | yes | dailyLogs | covered by suite |
| GET | /api/daily-logs/:id | yes | dailyLogs | covered by suite |
| PATCH | /api/daily-logs/:id | yes | dailyLogs | covered by suite |
| GET | /api/notes | yes | content | covered by suite |
| POST | /api/notes | yes | content | covered by suite |
| DELETE | /api/notes/:id | yes | content | covered by suite |
| GET | /api/notes/:id | yes | content | covered by suite |
| PATCH | /api/notes/:id | yes | content | covered by suite |
| GET | /api/resources | yes | content | covered by suite |
| POST | /api/resources | yes | content | covered by suite |
| DELETE | /api/resources/:id | yes | content | covered by suite |
| GET | /api/resources/:id | yes | content | covered by suite |
| PATCH | /api/resources/:id | yes | content | covered by suite |
| POST | /api/resources/:id/add-to-study-plan | yes | content.ts | covered by suite |
| GET | /api/resources/stats | yes | content.ts | covered by suite |
| POST | /api/schedule/check | yes | schedule.ts | covered by suite |
| GET | /api/schedule/insights | yes | schedule.ts | covered by suite |
| GET | /api/schedule/items | yes | schedule.ts | covered by suite |
| GET | /api/schedule/missed | yes | schedule.ts | covered by suite |
| GET | /api/schedule/plans | yes | schedule.ts | covered by suite |
| GET | /api/schedule/plans/:type/:id/days | yes | schedule.ts | covered by suite |
| POST | /api/schedule/plans/topics/:id/link-range | yes | schedule.ts | covered by suite |
| POST | /api/schedule/recovery/apply | yes | schedule.ts | covered by suite |
| GET | /api/schedule/recurrences | yes | schedule.ts | covered by suite |
| POST | /api/schedule/recurrences | yes | schedule.ts | covered by suite |
| DELETE | /api/schedule/recurrences/:id | yes | schedule.ts | covered by suite |
| PATCH | /api/schedule/recurrences/:id | yes | schedule.ts | covered by suite |
| GET | /api/schedule/report | yes | schedule.ts | covered by suite |
| GET | /api/schedule/review | yes | schedule.ts | covered by suite |
| GET | /api/schedule/settings | yes | schedule.ts | covered by suite |
| PUT | /api/schedule/settings | yes | schedule.ts | covered by suite |
| POST | /api/schedule/tasks/:id/action | yes | schedule.ts | covered by suite |
| GET | /api/tags | yes | content.ts | covered by suite |
| POST | /api/tags | yes | content.ts | covered by suite |
| DELETE | /api/tags/:id | yes | content.ts | covered by suite |
| PATCH | /api/tags/:id | yes | content.ts | covered by suite |
| GET | /api/targets | yes | targets | covered by suite |
| POST | /api/targets | yes | targets | covered by suite |
| DELETE | /api/targets/:id | yes | targets | covered by suite |
| GET | /api/targets/:id | yes | targets | covered by suite |
| PATCH | /api/targets/:id | yes | targets | covered by suite |
| POST | /api/targets/:id/milestones | yes | targets.ts | covered by suite |
| DELETE | /api/targets/milestones/:mid | yes | targets.ts | covered by suite |
| PATCH | /api/targets/milestones/:mid | yes | targets.ts | covered by suite |
| GET | /api/tasks | yes | tasks | covered by suite |
| POST | /api/tasks | yes | tasks | covered by suite |
| DELETE | /api/tasks/:id | yes | tasks | covered by suite |
| GET | /api/tasks/:id | yes | tasks | covered by suite |
| PATCH | /api/tasks/:id | yes | tasks | covered by suite |
| POST | /api/tasks/study-session | yes | tasks.ts | covered by suite |

### Developer Tools
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| GET | /api/code-changes | yes | devJournal | covered by suite |
| POST | /api/code-changes | yes | devJournal | covered by suite |
| DELETE | /api/code-changes/:id | yes | devJournal | covered by suite |
| GET | /api/code-changes/:id | yes | devJournal | covered by suite |
| PATCH | /api/code-changes/:id | yes | devJournal | covered by suite |
| GET | /api/code-changes/stats | yes | devJournal.ts | covered by suite |
| GET | /api/communication | yes | communication | covered by suite |
| POST | /api/communication | yes | communication | covered by suite |
| DELETE | /api/communication/:id | yes | communication | covered by suite |
| GET | /api/communication/:id | yes | communication | covered by suite |
| PATCH | /api/communication/:id | yes | communication | covered by suite |
| GET | /api/communication/stats | yes | communication.ts | covered by suite |
| GET | /api/dashboard/dev | yes | dashboard.ts | covered by suite |
| GET | /api/journal | yes | devJournal | covered by suite |
| POST | /api/journal | yes | devJournal | covered by suite |
| DELETE | /api/journal/:id | yes | devJournal | covered by suite |
| GET | /api/journal/:id | yes | devJournal | covered by suite |
| PATCH | /api/journal/:id | yes | devJournal | covered by suite |
| PATCH | /api/journal/items/:iid | yes | devJournal.ts | covered by suite |
| GET | /api/journal/stats | yes | devJournal.ts | covered by suite |
| GET | /api/journal/summary | yes | devJournal.ts | covered by suite |
| GET | /api/microservices | yes | devJournal | covered by suite |
| POST | /api/microservices | yes | devJournal | covered by suite |
| DELETE | /api/microservices/:id | yes | devJournal | covered by suite |
| GET | /api/microservices/:id | yes | devJournal | covered by suite |
| PATCH | /api/microservices/:id | yes | devJournal | covered by suite |
| GET | /api/weak-points | yes | devJournal | covered by suite |
| POST | /api/weak-points | yes | devJournal | covered by suite |
| DELETE | /api/weak-points/:id | yes | devJournal | covered by suite |
| GET | /api/weak-points/:id | yes | devJournal | covered by suite |
| PATCH | /api/weak-points/:id | yes | devJournal | covered by suite |
| GET | /api/weak-points/:id/history | yes | devJournal.ts | covered by suite |
| GET | /api/weak-points/stats | yes | devJournal.ts | covered by suite |

### Self-Care
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| POST | /api/self-care | yes | careWorkflows.ts | covered by suite |
| DELETE | /api/self-care/:id | yes | selfCare.ts | covered by suite |
| GET | /api/self-care/entries | yes | selfCare | covered by suite |
| POST | /api/self-care/entries | yes | selfCare | covered by suite |
| DELETE | /api/self-care/entries/:id | yes | selfCare | covered by suite |
| GET | /api/self-care/entries/:id | yes | selfCare | covered by suite |
| PATCH | /api/self-care/entries/:id | yes | selfCare | covered by suite |
| GET | /api/self-care/entries/:id/audit | yes | careWorkflows.ts | covered by suite |
| POST | /api/self-care/entries/:id/inventory-action | yes | careWorkflows.ts | covered by suite |
| POST | /api/self-care/entries/:id/set-action | yes | careWorkflows.ts | covered by suite |
| GET | /api/self-care/fitness/exercises | yes | careWorkflows.ts | covered by suite |
| PUT | /api/self-care/goals/:module | yes | selfCare.ts | covered by suite |
| POST | /api/self-care/habits/:id/occurrences | yes | habits.ts | covered by suite |
| GET | /api/self-care/habits/preferences | yes | habits.ts | covered by suite |
| PUT | /api/self-care/habits/preferences | yes | habits.ts | covered by suite |
| POST | /api/self-care/habits/reminders | yes | habits.ts | covered by suite |
| GET | /api/self-care/habits/reminders/:id/metadata | yes | habits.ts | covered by suite |
| PUT | /api/self-care/habits/reminders/:id/metadata | yes | habits.ts | covered by suite |
| POST | /api/self-care/habits/reminders/:id/skip | yes | habits.ts | covered by suite |
| GET | /api/self-care/insights | yes | careInsights.ts | covered by suite |
| GET | /api/self-care/notification-plan | yes | careNotifications.ts | covered by suite |
| POST | /api/self-care/records | yes | careWorkflows.ts | covered by suite |
| GET | /api/self-care/reminders | yes | selfCare | covered by suite |
| POST | /api/self-care/reminders | yes | selfCare | covered by suite |
| DELETE | /api/self-care/reminders/:id | yes | selfCare | covered by suite |
| GET | /api/self-care/reminders/:id | yes | selfCare | covered by suite |
| PATCH | /api/self-care/reminders/:id | yes | selfCare | covered by suite |
| POST | /api/self-care/reminders/:id/snooze | yes | careNotifications.ts | covered by suite |
| GET | /api/self-care/reports | yes | careReports.ts | covered by suite |
| PUT | /api/self-care/sleep/reminders/:type | yes | careWorkflows.ts | covered by suite |
| GET | /api/self-care/summary | yes | selfCare.ts | covered by suite |
| GET | /api/self-care/water/insights | yes | selfCare.ts | covered by suite |

### Feeds & Analytics
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| GET | /api/activities | yes | feeds.ts | covered by suite |
| GET | /api/analytics/:section | yes | analytics.ts | covered by suite |
| GET | /api/analytics/export.csv | yes | analytics.ts | covered by suite |
| GET | /api/dashboard | yes | dashboard.ts | covered by suite |
| GET | /api/dashboard/dev | yes | dashboard.ts | covered by suite |
| GET | /api/notifications | yes | feeds.ts | covered by suite |
| PATCH | /api/notifications/:id/read | yes | feeds.ts | covered by suite |
| POST | /api/notifications/read-all | yes | feeds.ts | covered by suite |
| GET | /api/search | yes | feeds.ts | covered by suite |

### Storage
| Method | Path | Auth | Handler | Audit status |
|---|---|---|---|---|
| GET | /api/files/* | yes | files.ts | covered by suite |
| POST | /api/uploads | yes | files.ts | covered by suite |

## Related test suites
- `account.test.ts`
- `appointments-parity.test.ts`
- `auth.test.ts`
- `care-design.test.ts`
- `care-insights.test.ts`
- `care-workflows.test.ts`
- `complete-backend-audit.test.ts`
- `dynamic.test.ts`
- `gym-parity.test.ts`
- `habits-parity.test.ts`
- `health-parity.test.ts`
- `learning-loop.test.ts`
- `lib.test.ts`
- `medicine-parity.test.ts`
- `mockup-fidelity.test.ts`
- `ownership.test.ts`
- `qa-master.test.ts`
- `qa-modules.test.ts`
- `reading-parity.test.ts`
- `release-final.test.ts`
- `reports-parity.test.ts`
- `salary.test.ts`
- `schedule.test.ts`
- `self-care.test.ts`
- `skincare-parity.test.ts`
- `sleep-parity.test.ts`
- `study-parity.test.ts`
- `token-auth.test.ts`
- `validation.test.ts`

