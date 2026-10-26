# UI/UX screen and interaction inventory

Source inventory: 2026-10-23. Tested base commit `1b5250dd4e9d82f06aed05d067662a874fafd7e4` with existing uncommitted changes. No route is certified complete by source enumeration.

## Web routes

- `/` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/companies` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/applications` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/interviews` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/salary-intelligence` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/study-plan` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/daily-log` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/targets` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/schedule` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/tasks` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/analytics` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/calendar` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/notes` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/resources` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/settings` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/dev` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/code-changes` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/journal` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/weak-points` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/communication` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/medicine` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/water` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/food` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/fitness` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/skincare` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/sleep` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/reading` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/health` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/appointments` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/habits` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/reports` — main route captured at ten widths; direct sidebar flow sampled; interaction coverage comes from named suite results.
- `/self-care/study` — canonical redirect to `/study-plan`, direct desktop/MWeb check passed.
- `/login`, `/signup`, `/forgot-password` — actual authentication routes; executed flows are listed in the complete report.
- `*` — existing 404 fallback; no dedicated complete state acceptance.

## Android source routes

- `(app)/(tabs)/index.tsx` → `/` — main route snapshot available.
- `(app)/(tabs)/jobs.tsx` → `/jobs` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/(tabs)/more.tsx` → `/more` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/(tabs)/schedule.tsx` → `/schedule` — main route snapshot available.
- `(app)/(tabs)/study.tsx` → `/study` — main route snapshot available.
- `(app)/analytics.tsx` → `/analytics` — main route snapshot available.
- `(app)/calendar.tsx` → `/calendar` — main route snapshot available.
- `(app)/dashboard/customise.tsx` → `/dashboard/customise` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/dev.tsx` → `/dev` — main route snapshot available.
- `(app)/notifications.tsx` → `/notifications` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/r/[resource]/[id].tsx` → `/r/[resource]/[id]` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/r/[resource]/edit.tsx` → `/r/[resource]/edit` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/r/[resource]/index.tsx` → `/r/[resource]` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/salary/__tests__/salary.screens.test.tsx` → `/salary/__tests__/salary.screens.test` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/salary/index.tsx` → `/salary` — main route snapshot available.
- `(app)/salary/market.tsx` → `/salary/market` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/salary/offers.tsx` → `/salary/offers` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/salary/practice.tsx` → `/salary/practice` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/salary/profile.tsx` → `/salary/profile` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/salary/roadmap.tsx` → `/salary/roadmap` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/schedule/agenda.tsx` → `/schedule/agenda` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/schedule/insights.tsx` → `/schedule/insights` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/schedule/missed.tsx` → `/schedule/missed` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/schedule/plans.tsx` → `/schedule/plans` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/schedule/report.tsx` → `/schedule/report` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/schedule/review.tsx` → `/schedule/review` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/schedule/routines.tsx` → `/schedule/routines` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/schedule/task/[id].tsx` → `/schedule/task/[id]` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/search.tsx` → `/search` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/[module].tsx` → `/self-care/[module]` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/appointment-add.tsx` → `/self-care/appointment-add` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/appointment-calendar.tsx` → `/self-care/appointment-calendar` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/appointment-details.tsx` → `/self-care/appointment-details` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/appointment-history.tsx` → `/self-care/appointment-history` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/appointment-provider.tsx` → `/self-care/appointment-provider` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/appointment-reminders.tsx` → `/self-care/appointment-reminders` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/appointment-time.tsx` → `/self-care/appointment-time` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/detail.tsx` → `/self-care/detail` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/edit.tsx` → `/self-care/edit` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/gym-edit.tsx` → `/self-care/gym-edit` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/gym-exercise.tsx` → `/self-care/gym-exercise` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/gym-goals.tsx` → `/self-care/gym-goals` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/gym-history.tsx` → `/self-care/gym-history` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/gym-library.tsx` → `/self-care/gym-library` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/gym-progress.tsx` → `/self-care/gym-progress` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/gym-set.tsx` → `/self-care/gym-set` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/gym-workout.tsx` → `/self-care/gym-workout` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/habit-calendar.tsx` → `/self-care/habit-calendar` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/habit-details.tsx` → `/self-care/habit-details` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/habit-edit.tsx` → `/self-care/habit-edit` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/habit-insights.tsx` → `/self-care/habit-insights` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/habit-reminder.tsx` → `/self-care/habit-reminder` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/habit-reminders.tsx` → `/self-care/habit-reminders` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/habit-settings.tsx` → `/self-care/habit-settings` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/health-add.tsx` → `/self-care/health-add` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/health-appointments.tsx` → `/self-care/health-appointments` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/health-insights.tsx` → `/self-care/health-insights` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/health-medicines.tsx` → `/self-care/health-medicines` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/health-record.tsx` → `/self-care/health-record` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/health-timeline.tsx` → `/self-care/health-timeline` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/health-vitals.tsx` → `/self-care/health-vitals` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/index.tsx` → `/self-care` — main route snapshot available.
- `(app)/self-care/medicine-history.tsx` → `/self-care/medicine-history` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/medicine-inventory.tsx` → `/self-care/medicine-inventory` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/medicine-log.tsx` → `/self-care/medicine-log` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/medicine-settings.tsx` → `/self-care/medicine-settings` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/medicine-today.tsx` → `/self-care/medicine-today` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reading-book.tsx` → `/self-care/reading-book` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reading-edit.tsx` → `/self-care/reading-edit` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reading-goals.tsx` → `/self-care/reading-goals` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reading-history.tsx` → `/self-care/reading-history` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reading-insights.tsx` → `/self-care/reading-insights` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reading-library.tsx` → `/self-care/reading-library` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reading-notes.tsx` → `/self-care/reading-notes` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reading-session.tsx` → `/self-care/reading-session` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/reminder.tsx` → `/self-care/reminder` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/report-appointments.tsx` → `/self-care/report-appointments` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/report-fitness.tsx` → `/self-care/report-fitness` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/report-habits.tsx` → `/self-care/report-habits` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/report-health.tsx` → `/self-care/report-health` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/report-nutrition.tsx` → `/self-care/report-nutrition` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/report-sleep.tsx` → `/self-care/report-sleep` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/report-study.tsx` → `/self-care/report-study` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/skin-edit.tsx` → `/self-care/skin-edit` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/skin-log.tsx` → `/self-care/skin-log` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/skin-photos.tsx` → `/self-care/skin-photos` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/skin-product.tsx` → `/self-care/skin-product` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/skin-progress.tsx` → `/self-care/skin-progress` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/skin-reminders.tsx` → `/self-care/skin-reminders` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/skin-routine.tsx` → `/self-care/skin-routine` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/sleep-detail.tsx` → `/self-care/sleep-detail` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/sleep-edit.tsx` → `/self-care/sleep-edit` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/sleep-history.tsx` → `/self-care/sleep-history` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/sleep-insights.tsx` → `/self-care/sleep-insights` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/sleep-settings.tsx` → `/self-care/sleep-settings` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/sleep-tips.tsx` → `/self-care/sleep-tips` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/self-care/sleep-trends.tsx` → `/self-care/sleep-trends` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/settings/account.tsx` → `/settings/account` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/settings/appearance.tsx` → `/settings/appearance` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/settings/connections.tsx` → `/settings/connections` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/settings/data.tsx` → `/settings/data` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/settings/index.tsx` → `/settings` — main route snapshot available.
- `(app)/settings/notifications.tsx` → `/settings/notifications` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/settings/preferences.tsx` → `/settings/preferences` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/settings/profile.tsx` → `/settings/profile` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/board.tsx` → `/study/board` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/notes.tsx` → `/study/notes` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/practice.tsx` → `/study/practice` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/productivity.tsx` → `/study/productivity` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/progress.tsx` → `/study/progress` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/task.tsx` → `/study/task` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/timer.tsx` → `/study/timer` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/topic.tsx` → `/study/topic` — not individually accepted; auth/form coverage may cover selected states.
- `(app)/study/topics.tsx` → `/study/topics` — not individually accepted; auth/form coverage may cover selected states.
- `(auth)/forgot-password.tsx` → `/forgot-password` — not individually accepted; auth/form coverage may cover selected states.
- `(auth)/index.tsx` → `/` — main route snapshot available.
- `(auth)/login.tsx` → `/login` — not individually accepted; auth/form coverage may cover selected states.
- `(auth)/signup.tsx` → `/signup` — not individually accepted; auth/form coverage may cover selected states.
- `+not-found.tsx` → `/+not-found` — not individually accepted; auth/form coverage may cover selected states.
- `__tests__/deeplinks.test.tsx` → `/__tests__/deeplinks.test` — not individually accepted; auth/form coverage may cover selected states.
- `__tests__/routes.smoke.test.tsx` → `/__tests__/routes.smoke.test` — not individually accepted; auth/form coverage may cover selected states.

Native route-source files (excluding layouts): **121**. Dynamic resource routes expand into actual resource modules below.

## Generic native resource modules

- `/r/companies`; `/r/companies/edit`; `/r/companies/:id`; `/r/companies/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/applications`; `/r/applications/edit`; `/r/applications/:id`; `/r/applications/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/interviews`; `/r/interviews/edit`; `/r/interviews/:id`; `/r/interviews/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/study-topics`; `/r/study-topics/edit`; `/r/study-topics/:id`; `/r/study-topics/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/daily-logs`; `/r/daily-logs/edit`; `/r/daily-logs/:id`; `/r/daily-logs/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/targets`; `/r/targets/edit`; `/r/targets/:id`; `/r/targets/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/tasks`; `/r/tasks/edit`; `/r/tasks/:id`; `/r/tasks/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/notes`; `/r/notes/edit`; `/r/notes/:id`; `/r/notes/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/resources`; `/r/resources/edit`; `/r/resources/:id`; `/r/resources/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/code-changes`; `/r/code-changes/edit`; `/r/code-changes/:id`; `/r/code-changes/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/microservices`; `/r/microservices/edit`; `/r/microservices/:id`; `/r/microservices/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/journal`; `/r/journal/edit`; `/r/journal/:id`; `/r/journal/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/weak-points`; `/r/weak-points/edit`; `/r/weak-points/:id`; `/r/weak-points/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.
- `/r/communication`; `/r/communication/edit`; `/r/communication/:id`; `/r/communication/:id/edit` — form/keyboard/Back sampled; exhaustive CRUD not accepted. Company additionally has native create/detail/reopen/Back evidence.

## Required interaction states per applicable screen

- Load, loading/error/empty/populated state; correct reference/asset/module correspondence.
- List/cards/detail; add/edit/delete; persisted save; cancellation and unsaved changes.
- Search, filter, sort, tabs, pagination, dropdowns and long options.
- Buttons, disabled/loading/pressed states, checkboxes, switches and validation.
- Date/time pickers; sheets/dialogs; Escape/hardware Back; keyboard and safe areas.
- Charts, axes/units, legends/tooltips, empty metrics and responsive geometry.
- Image previews, upload/replace/remove/fallback/persistence and download/export.
- Sidebar/drawer/bottom navigation; browser history; refresh/restart; logout boundary.
- Ten widths plus short heights, long content and no overlap/clipping.

Check definitions are not execution results. See [complete audit](PROGRESSSTACK_COMPLETE_UI_UX_AUDIT_2026-10-23.md) and its action/test logs for actual coverage.

## Pass-2 execution addendum (2026-10-23 → 2026-10-26)

Additional real UI execution after the inventory above. Evidence under [evidence/pass2](evidence/pass2/) and [evidence/pass2-regression](evidence/pass2-regression/).

### Web / MWeb geometry probe

- 33 authenticated main routes × 10 requested widths (320–1920, with short and tall heights) = 330 settled navigations.
- Stress data: synthetic long company/role titles and a large salary range on a disposable `@example.test` account.
- Primary Add/New dialogs probed at 320×568, 390×844 and 1440×900 where a matching main-area button exists.
- Logged successful probe actions: 551 (before fixes) and 554 (regression).
- Regression after layout fixes: geometry kinds cleared to zero; `/study-plan` still logs HTTP 500 on `/api/study-practice/attempts` at all 10 widths (local migration `0020_study_practice.sql` not applied; see open UI-013).

### Android deep-link sweep

- Emulator: NovaPlay_API35, `com.progressstack.app`, Metro on 8081.
- Auth: logout → hardware Back stays on launcher (no authenticated UI) → login with seeded disposable account → dashboard restored. Screenshots: `evidence/pass2/android/auth-*.png`.
- 123 retained parameter-free route screenshots (`evidence/pass2/android/route-*.png`, excluding harness artifact `/--switch`).
- Session log of the full sweep: 121 routes, 243 logged commands; six Self-Care id-less entry screens initially failed with “Something went wrong”; all six retested PASS after UI-012 (see `android/native-fix-retest.json`, `android/native-gym-retest.json`).
- Original full `results.json` was overwritten by a partial retest; reconstructed index: [android/coverage-reconstructed.json](evidence/pass2/android/coverage-reconstructed.json).

### Interactions that are NOT dialogs

Confirmed by click-outcome captures (not defects):

- Salary “Add benchmarks” switches to the Market Research tab (inline empty state + Add benchmark).
- Notes “New Note” opens the inline Create Note panel (`?new=1`), not a `role=dialog`.
- Settings “Add Target” now opens `/targets?new=1` with the Add/Edit Target sheet (UI-011).
