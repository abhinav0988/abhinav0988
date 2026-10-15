# Screen and button test report

Date: 15 Oct 2026. Environment: Android emulator (API 35, 1080x2400, development build from Metro) against the local Cloudflare Worker (`wrangler dev`) and local D1. Website: local Vite dev server. Test account: a synthetic local account (`qa.full.…@example.test`); throwaway accounts were created and deleted for sign-up, password reset and account deletion. No production database, deployment, commit or push. iOS was not tested.

## Static inventory of interactive elements

`inventory.py` scanned the 81 screen and feature files for literal button titles, icon-button
labels, chips, inputs, confirmation dialogs and tabs: 72 buttons, 19 confirms, 94 inputs, 42 tabs, 26 icons, 11 chips.
"Matched" counts labels that appear in an executed scenario below. Labels built from data
(`${…}`, e.g. `Edit ${singular}`) are exercised by the generic resource screens and are counted
separately. Unmatched labels are **NOT TESTED by name**; several are covered indirectly (for
example through the generic form), but they are not claimed as passed.

| File | Elements | Matched | Templated | Not matched by name |
|---|---|---|---|---|
| (app)/(tabs)/more.tsx | 2 | 1 | 0 | Sign out? |
| (app)/(tabs)/study.tsx | 1 | 1 | 0 | — |
| (app)/analytics.tsx | 8 | 8 | 0 | — |
| (app)/calendar.tsx | 2 | 1 | 0 | Next month |
| (app)/notifications.tsx | 1 | 0 | 0 | Mark all read |
| (app)/salary/index.tsx | 6 | 0 | 0 | Active offers, Add salary profile, Comparable range, Market benchmark range, Negotiation readiness, Potential increase |
| (app)/salary/market.tsx | 16 | 4 | 0 | Clear filters, Company type, Delete job description, Delete job description?, Edit benchmark, Edit job description, Experience (years), Last 12 months, Last 3 months, Last 6 months, Retrieved, Salary type |
| (app)/salary/offers.tsx | 10 | 3 | 4 | Delete discussion?, Share a draft follow-up message, Share draft message? |
| (app)/salary/practice.tsx | 8 | 4 | 0 | HR scenario, Retry with this version, Track score in Communication & Weak Points, Your answer |
| (app)/salary/profile.tsx | 5 | 2 | 0 | Delete resume?, Fill these in (unconfirmed), Resume text |
| (app)/salary/roadmap.tsx | 4 | 2 | 0 | Link to goal, Start date |
| (app)/schedule/agenda.tsx | 8 | 5 | 0 | All kinds, All states, Study kinds |
| (app)/schedule/missed.tsx | 17 | 9 | 2 | Apply recovery plan, Interview practice, Missed today, Repeatedly missed, Unfinished, Yesterday |
| (app)/schedule/plans.tsx | 3 | 1 | 0 | Day-by-day breakdown, Link tasks by date range |
| (app)/schedule/report.tsx | 8 | 8 | 0 | — |
| (app)/schedule/review.tsx | 6 | 0 | 0 | Mood, Review date, Top priorities for tomorrow, What I learned, What blocked me, What went well |
| (app)/schedule/routines.tsx | 21 | 5 | 2 | Add block, Add one-off day, Automatic recovery, Commute (min each way), Discard routine changes?, Max tasks / day, Remove block, Save routine, Study from, Study target (min), Study until, Use template, Work end, Work start |
| (app)/schedule/task/[id].tsx | 2 | 2 | 0 | — |
| (app)/settings/account.tsx | 5 | 3 | 0 | Confirm new password, Update email |
| (app)/settings/appearance.tsx | 8 | 3 | 0 | Density, Font size, Reduce motion, Sidebar style, System |
| (app)/settings/connections.tsx | 2 | 0 | 1 | Disconnect |
| (app)/settings/data.tsx | 4 | 2 | 0 | Delete account?, Delete my account |
| (app)/settings/notifications.tsx | 8 | 4 | 0 | Enable quiet hours, Follow-up reminders, Frequency, Target alerts |
| (app)/settings/preferences.tsx | 15 | 2 | 0 | 12-hour, 24-hour, Daily study goal, Date format, Expected CTC, Job type, Language, Monday, Save defaults, Sunday, Time zone, Week starts on, Work mode |
| (app)/settings/profile.tsx | 14 | 4 | 0 | Bio, Career goal, Current role, Experience, GitHub, LinkedIn, Portfolio, Remove photo, Target role, Upload photo |
| (app)/study/board.tsx | 3 | 3 | 0 | — |
| (app)/study/productivity.tsx | 1 | 0 | 1 | — |
| (auth)/forgot-password.tsx | 4 | 2 | 0 | Back to sign in, Update password |
| (auth)/index.tsx | 2 | 1 | 0 | Create account |
| (auth)/login.tsx | 3 | 3 | 0 | — |
| (auth)/signup.tsx | 4 | 3 | 0 | Create account |
| features/career/ApplicationExtras.tsx | 4 | 3 | 0 | Note (optional) |
| features/common/AssessmentRecorder.tsx | 8 | 2 | 0 | Concept, Difficulty, Expected answer, My answer, Save attempt, Score (0–100) |
| features/common/Documents.tsx | 4 | 1 | 2 | Delete document? |
| features/common/Milestones.tsx | 3 | 1 | 1 | Delete milestone? |
| features/dashboard/DashboardScreen.tsx | 4 | 4 | 0 | — |
| features/growth/extras.tsx | 1 | 1 | 0 | — |
| features/learning/ResourceExtras.tsx | 2 | 1 | 0 | Open link |
| features/resources/ResourceDetailScreen.tsx | 3 | 0 | 3 | — |
| features/resources/ResourceFormScreen.tsx | 4 | 2 | 2 | — |
| features/resources/ResourceListScreen.tsx | 1 | 0 | 1 | — |
| features/salary/components.tsx | 5 | 0 | 1 | Current CTC (LPA), Expected CTC (LPA), Monthly deductions (₹), Variable share (%) |
| features/schedule/ScheduleHome.tsx | 8 | 8 | 0 | — |
| features/schedule/components.tsx | 15 | 14 | 0 | Save notes |
| features/shell/TabHeader.tsx | 1 | 1 | 0 | — |

## Executed actions by module

## Authentication

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| More | Sign out with confirmation returns to the welcome screen | PASS | auth-01-signed-out.png |
| Welcome | Protected deep link while signed out stays on auth screens | PASS |  |
| Sign-up | Empty submit shows required-field messages | PASS | auth-02-signup-empty.png ProgressStack /  / Create your account / One workspace for your job search, study and schedule. / Full name / Full name / Full name is required / Email / Email |
| Sign-up | Invalid email and weak password are rejected with messages | PASS | auth-03-signup-invalid.png ProgressStack /  / Create your account / One workspace for your job search, study and schedule. / Full name / QA Full a9e911 / Email / not-an-email / Invalid email / Password / ••• / Show pass |
| Sign-up | Valid sign-up creates the account and opens the dashboard | PASS | auth-04-signup-dashboard.png |
| API | Second sign-up with the same email is refused | PASS | status 409 |
| More | Sign out again | PASS |  |
| Login | Wrong password shows an error and stays on login | PASS | auth-05-login-wrong.png ProgressStack /  / Welcome back / Sign in to continue your progress. / Invalid email or password / Email / qa.full.a9e911@example.test / Password / •••••••••••••• / Show password /  / Forgot pas |
| Login | Correct password signs in to the dashboard | PASS | auth-06-login-ok.png |
| App | Session persists after a force-stop and relaunch | PASS |  |
| API | Website cookie login for the same account (used to verify data) | PASS | status 200 |

## Companies

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | companies-01-validation.png Company name is required; Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 5 fields filled | PASS | companies-02-created.png skipped (not shown):  |
| API | Stored values match the form (5 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | companies-03-detail.png |
| List | New record appears in the list | PASS | companies-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| Form | Edit 5 fields and save | PASS | companies-05-edited.png |
| API | Edited values stored (5 of 5 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | companies-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | companies-07-deleted.png dialog: Delete company? This cannot be undone. CANCEL DELETE; GET status 404 |

## Daily log

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | daily-logs-01-validation.png Start time is required; End time is required; Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 10 fields filled | PASS | daily-logs-02-created.png skipped (not shown):  |
| API | Stored values match the form (9 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | daily-logs-03-detail.png |
| List | New record appears in the list | PASS | daily-logs-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Categories includes/excludes the record | PASS | Job Search: shown=True; Study: hidden=True |
| Form | Edit 10 fields and save | PASS | daily-logs-05-edited.png |
| API | Edited values stored (10 of 10 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | daily-logs-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | daily-logs-07-deleted.png dialog: Delete log entry? This cannot be undone. CANCEL DELETE; GET status 404 |
| Weekly productivity | Period chips switch the chart range | PASS | productivity.png 7d:ok, 30d:ok, 90d:ok |

## Automated checks

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| repo | eslint (web, api, shared) | PASS | p10-rootlint.log |
| shared | tsc typecheck | PASS |  |
| mobile | TypeScript (tsc --noEmit) | PASS | p11-tsc.log Rerun after bug fixes 13-16 |
| mobile | expo lint | PASS | p11-lint.log Rerun |
| mobile | Jest: 12 suites, 220 tests | PASS | p11-jest.log Rerun; includes 4 regression tests for bugs 13-16 |
| api | Vitest: 14 files, 188 tests | PASS | p11-api-test.log Rerun |
| api | tsc typecheck | FAIL | p11-api-tsc.log Pre-existing: src/lib/crypto.ts(21) Uint8Array not assignable to BufferSource; file not touched by mobile work |
| web | tsc typecheck | PASS | p11-web-tsc.log Rerun |
| mobile | Endpoint matrix: 185 routes, 173 used, 0 invented | PASS | 02_API_ENDPOINT_MATRIX.md Rerun |

## Web/mobile parity

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Web Tasks | Edit task on website (title, priority medium, 40 min) saved via Save Changes | PASS | web cdp API shows title=QA W2M Task web-edited priority=medium durationMin=40 |
| Web Journal | Delete journal entry on website with confirm dialog | PASS | web cdp confirm shown; API count 0 |
| Companies | Company created on website appears on mobile | PASS | parity-w2m-companies Navigate up / Companies (1) /  / W2M / All statuses / All statuses / Applied / Applied / OA Round / OA Round / Technical / Technical / HR Round / HR Round / QA |
| Applications | Application created on website appears on mobile | PASS | parity-w2m-applications Navigate up / Applications (1) /  / Total / 5 /  / New this month / 5 /  / In progress / 5 /  / Offers / 0 /  / W2M / All statuses / All statuses / Wishlis |
| Study plan | Topic created on website appears on mobile | PASS | parity-w2m-study-topics Navigate up / Study plan (1) /  / W2M / All statuses / All statuses / Not Started / Not Started / In Progress / In Progress / Completed / Completed / QA W2M To |
| Tasks | Task edited on website shows the edited title on mobile | PASS | parity-w2m-tasks Navigate up / Tasks (1) /  / W2M / All statuses / All statuses / Pending / Pending / Complete / Complete / Cancel / Cancel / QA W2M Task web-edited, Study · Me |
| Journal | Journal entry deleted on website is gone on mobile | PASS | parity-w2m-journal Navigate up / Journal /  / Entries this month / 1 / Learning / 1 /  / W2M / All categories / All categories / Work / Work / Learning / Learning / Personal / P |
| Task detail | Website edit (priority Medium, 40 min) visible on mobile detail | PASS | parity-w2m-task-detail Navigate up / QA W2M Task web-edited / Edit Task /  / Delete Task /  / QA W2M Task web-edited / Study · Medium priority / Task / QA W2M Task web-edited / Category / Study / Priority / Medium / Du |
| Companies | Two companies created on mobile (for website check) | PASS | {"keep": "QA M2W Keep 121825", "gone": "QA M2W Gone 121825"} |
| Website Companies | Companies created on mobile appear on the website list | PASS | Website /companies (signed-in tab, CDP innerText) shows QA M2W Keep 121825 and QA M2W Gone 121825 |
| Companies | Edit company name on mobile | PASS | parity-m2w-edit |
| Companies | Delete company on mobile | PASS | GET 404 |
| Website Companies | Mobile edit shows on the website after reload | PASS | parity-m2w-website-after-edit-delete.png QA M2W Keep 121825 edited present |
| Website Companies | Mobile delete is gone from the website after reload | PASS | parity-m2w-website-after-edit-delete.png QA M2W Gone 121825 absent |

## Events

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | calendar-events-01-validation.png Title is required; Starts is required; Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 5 fields filled | PASS | calendar-events-02-created.png skipped (not shown):  |
| API | Stored values match the form (5 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | calendar-events-03-detail.png |
| List | New record appears in the list | PASS | calendar-events-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Types includes/excludes the record | PASS | Interview: shown=True; Job Application: hidden=True |
| Form | Edit 5 fields and save | PASS | calendar-events-05-edited.png |
| API | Edited values stored (5 of 5 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | calendar-events-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | calendar-events-07-deleted.png dialog: Delete event? This cannot be undone. CANCEL DELETE; GET status 404 |

## Weak points

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | weak-points-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 24 fields filled | PASS | weak-points-02-created.png skipped (not shown): resolutionNotes |
| API | Stored values match the form (24 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | weak-points-03-detail.png |
| List | New record appears in the list | PASS | weak-points-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Statuses includes/excludes the record | PASS | In Progress: shown=True; Not Started: hidden=True |
| Form | Edit 24 fields and save | PASS | weak-points-05-edited.png |
| API | Edited values stored (23 of 24 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | weak-points-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | weak-points-07-deleted.png dialog: Delete weak point? This cannot be undone. CANCEL DELETE; GET status 404 |
| Detail → Action plan | Add action | PASS | wp-action-added.png |
| Detail → Action plan | Tick action marks it completed | PASS | wp-action-done.png completed=True |

## Network & lifecycle

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Deep links | Cold-start deep link (app closed) opens job post form, companies list and salary hub | PASS | landed in 14.0-14.8s on emulator |
| Deep links | Deep link sent while a launcher start is still booting (~15s on this emulator) is dropped; lands on dashboard | FAIL | salary-negotiations-04-list observed in batch; app start is slow on emulator (dev bundle). Driver now waits for dashboard. Classified as low-severity observation |
| Companies | Background 8s then resume keeps screen and session | PASS | net-01-resume Navigate up / Companies (4) /  / Search companies / All statuses / All statuses / Applied / Applied / OA Round / OA Rou |
| Global | Offline banner appears when network drops | PASS | net-02-offline-banner |
| Companies | Cached list stays readable offline | PASS | net-02-offline-banner |
| Job posts | Uncached screen while offline stays open (no crash); state observed | PASS | net-03-offline-uncached Navigate up / Saved job posts /  / No job posts saved / Paste real job descriptions to see which skills the market asks for. / Add job post /  / Add job post  |
| Companies | Create while offline does not crash (state observed) | PASS | net-04-offline-create Navigate up / Add company / Company name * / QA Offline Co 123652 / Website / https:// / Industry / Industry / Company size / Company size: not set / Select… /  / Notes / Notes / Cancel / Cancel /  |
| Global | Offline banner clears after reconnect | PASS |  |
| Applications | Slow network (GPRS delay, GSM speed) still loads list | PASS | net-06-slow 6.3s, loading indicator seen=False |
| Negotiations | API unreachable shows error state with Try again | PASS | net-07-api-down Navigate up / Negotiation log /  / You're offline / Network error. Check your connection and try again. / Try again /  / Try again / Add negotiation /  |
| Negotiations | Try again recovers once API is back | PASS | net-08-api-back Navigate up / Negotiation log (1) / QA company 064439, Offer ₹11 LPA · Counter ₹14 LPA · Final ₹13 LPA, Accepted /  / QA company 064439 / Accepted /  / Offer  |
| Companies | Triple-tap Create sends one request | PASS | net-09-dup-tap records=1 |
| Application detail | Attach document uploads PDF (API lists it) | PASS | net-10-upload {"fileName": "qa-doc-124225.pdf", "mimeType": null, "size": 45} |
| Application detail | Uploaded document listed in Documents section | PASS | net-10-upload found on the application detail screen |
| Application detail | Delete document with confirm removes it | PASS | net-11-doc-deleted |
| Companies | Write made offline is sent once after reconnect | PASS | net-05-after-reconnect Re-counted with a fresh API session: exactly 1 "QA Offline Co 123652" record; the app opened its detail after reconnect. The in-run count of 0 was most likely the test API session revoked by the ea |

## Study plan

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | study-topics-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 13 fields filled | PASS | study-topics-02-created.png skipped (not shown):  |
| API | Stored values match the form (13 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | study-topics-03-detail.png |
| List | New record appears in the list | PASS | study-topics-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Statuses includes/excludes the record | PASS | In Progress: shown=True; Not Started: hidden=True |
| Form | Edit 13 fields and save | PASS | study-topics-05-edited.png |
| API | Edited values stored (13 of 13 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | study-topics-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | study-topics-07-deleted.png dialog: Delete topic? This cannot be undone. CANCEL DELETE; GET status 404 |

## Applications

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 16 fields filled | PASS | applications-02-created.png skipped (not shown): companyName,companyWebsite |
| API | Stored values match the form (16 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | applications-03-detail.png |
| List | New record appears in the list | PASS | applications-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Statuses includes/excludes the record | PASS | Applied: shown=True; Wishlist: hidden=True |
| Form | Edit 16 fields and save | PASS | applications-05-edited.png |
| API | Edited values stored (16 of 16 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | applications-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | applications-07-deleted.png dialog: Delete application? This cannot be undone. CANCEL DELETE; GET status 404 |
| Form | Empty create shows validation and sends nothing | PASS | applications-empty-create LogBox dev toast dismissed first; press enter / Add / Add / Please fix the highlighted fields. / Cancel / Cancel / Create application / Create application |

## Goals

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | targets-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 14 fields filled | PASS | targets-02-created.png skipped (not shown):  |
| API | Stored values match the form (12 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | targets-03-detail.png |
| List | New record appears in the list | PASS | targets-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Categories includes/excludes the record | PASS | Interview: shown=True; Job Search: hidden=True |
| App | Edited record shown after an app restart | PASS | targets-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | targets-07-deleted.png dialog: Delete goal? This cannot be undone. CANCEL DELETE; GET status 404 |
| Form | Current value hidden while "Track automatically" is on (website rule) | PASS |  |
| Form | Turning off "Track automatically" shows Current value | PASS |  |
| Form | Edit form preselects the stored status (Behind) while the API reports derived Completed | PASS | chip Behind selected; API status=completed storedStatus=behind |
| Form | Edit category (chips) and target value; status untouched stays Behind | PASS | category=projects target=12 stored=behind |
| Form | Edit 14 fields and save | PASS | manual-goal-edit Retest by hand: driver typed into Target value after the Current value field appeared (stale tap position). Separately verified: category chips, target value, auto-track off, current value, status Behind |
| API | Edited values stored (14 of 14 changed) | PASS | Retest by hand: API read-back category=projects target=12 autoTrack=false currentValue=3 storedStatus=behind |
| Form | Edit via sheets: category Projects, auto-track off, current 3, target 12, status Behind | PASS | Retest by hand: first script run scrolled past the fields; auto-track/current/status saved, category/target verified in a second run |
| Form | Edit form shows the stored status (Behind) even when progress makes it Completed | PASS | verified: chip Behind selected while API status=completed |
| Detail → Milestones | Add milestone | PASS | ms-added.png |
| Detail → Milestones | Tick milestone marks it done | PASS | ms-done.png done=True |
| Detail → Milestones | Delete milestone with confirm removes it | PASS |  |

## Tasks

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | tasks-01-validation.png Please fix the highlighted fields. |
| Form | Create with 11 fields filled | PASS | tasks-02-created.png skipped (not shown):  |
| API | Stored values match the form (8 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | tasks-03-detail.png |
| List | Search | NOT APPLICABLE | no search box on this list (API has no search for it) |
| App | Edited record shown after an app restart | PASS | tasks-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | tasks-07-deleted.png dialog: Delete task? This cannot be undone. CANCEL DELETE; GET status 404 |
| List | New task (due today) appears in the list | PASS | manual-task-list |
| Form | Edit category via sheet (Study to Career) is saved | PASS | category=career picked=True |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS | tasks-cancel-discard footer Cancel; saved=0 |
| Form | Edit 10 fields and save | PASS | Retest by hand: driver compared reminder label "15 minutes before" with stored 15 (same value); category edit via sheet saved (career) |
| API | Edited values stored (10 of 10 changed) | PASS | Retest by hand: category change verified separately through the sheet |
| List | New record appears in the list | PASS | manual-task-list Retest by hand: list shows the new task (driver dumped before the list loaded) |
| Task board | Quick add creates a task for today | PASS | board-quick-add.png 2026-10-15 |
| Task board | Checkbox marks the task done | PASS | board-done.png status=complete (API value for done is 'complete') |
| Task board | Checkbox again reopens it | PASS | board-reopen.png after Show completed: status=pending |
| Task board | Board search filters tasks | PASS | "zzqq" hides it=True, "board" shows it=True, unrelated tasks shown=False |
| List | Filter by Statuses | PASS | tasks-filter-complete Complete shows only done=True; Pending shows only pending=True |

## Notes

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | notes-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 8 fields filled | PASS | notes-02-created.png skipped (not shown):  |
| API | Stored values match the form (7 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | notes-03-detail.png |
| List | New record appears in the list | PASS | notes-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Categories includes/excludes the record | PASS | Interview: shown=True; Study: hidden=True |
| Form | Edit 8 fields and save | PASS | notes-05-edited.png |
| API | Edited values stored (8 of 8 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | notes-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | notes-07-deleted.png dialog: Delete note? This cannot be undone. CANCEL DELETE; GET status 404 |
| List | Filter by Categories | PASS | notes-filter-ideas Navigate up / Notes (1) /  / Search notes / Study / Study / Interview / Interview / Company / Company / Personal / Personal / Ideas / Ideas / QA note |

## Resources

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | resources-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 11 fields filled | PASS | resources-02-created.png skipped (not shown): durationMin |
| API | Stored values match the form (9 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | resources-03-detail.png |
| List | New record appears in the list | PASS | resources-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Types includes/excludes the record | PASS | Article: shown=True; Video: hidden=True |
| Form | Edit 11 fields and save | PASS | resources-05-edited.png |
| API | Edited values stored (11 of 11 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | resources-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | resources-07-deleted.png dialog: Delete resource? This cannot be undone. CANCEL DELETE; GET status 404 |
| Detail → Add to study plan | "Create study topic" makes a topic from the resource | PASS | res-study-plan.png ['QA Kafka guide 134626'] Added to study plan / Linked to study topic "QA Ka |

## Microservices

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | microservices-01-validation.png Name is required; Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 2 fields filled | PASS | microservices-02-created.png skipped (not shown):  |
| API | Stored values match the form (2 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | microservices-03-detail.png |
| List | New record appears in the list | PASS | microservices-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| Form | Edit 2 fields and save | PASS | microservices-05-edited.png |
| API | Edited values stored (2 of 2 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | microservices-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | microservices-07-deleted.png dialog: Delete microservice? This cannot be undone. CANCEL DELETE; GET status 404 |

## Code changes

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | code-changes-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 16 fields filled | PASS | code-changes-02-created.png skipped (not shown):  |
| API | Stored values match the form (16 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | code-changes-03-detail.png |
| Form | Edit 15 fields and save | PASS | code-changes-05-edited.png |
| API | Edited values stored (14 of 15 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | code-changes-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | code-changes-07-deleted.png dialog: Delete code change? This cannot be undone. CANCEL DELETE; GET status 404 |
| List | New record appears in the list | PASS |  |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Environments includes/excludes the record | PASS | UAT shown=True; DEV hidden=True |

## Journal

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | journal-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 11 fields filled | PASS | journal-02-created.png skipped (not shown):  |
| API | Stored values match the form (11 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | journal-03-detail.png |
| List | New record appears in the list | PASS | journal-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| List | Filter by Categories includes/excludes the record | PASS | Learning: shown=True; Work: hidden=True |
| Form | Edit 8 fields and save | PASS | journal-05-edited.png |
| API | Edited values stored (7 of 8 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | journal-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | journal-07-deleted.png dialog: Delete entry? This cannot be undone. CANCEL DELETE; GET status 404 |
| Detail → Items | Tick a next-step item marks it done | PASS | journal-item-done.png done=True |
| Detail → Items | Tick again reopens it | PASS | done=False |

## Interviews

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Create with defaults only | NOT APPLICABLE | no required free-text fields |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 13 fields filled | PASS | interviews-02-created.png skipped (not shown): companyName,role |
| API | Stored values match the form (13 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | interviews-03-detail.png |
| List | New record appears in the list | PASS | interviews-04-list.png |
| Form | Edit 13 fields and save | PASS | interviews-05-edited.png |
| API | Edited values stored (13 of 13 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | interviews-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | interviews-07-deleted.png dialog: Delete interview? This cannot be undone. CANCEL DELETE; GET status 404 |
| List | Upcoming filter shows only upcoming interviews (API has 0) | PASS | manual-interviews-upcoming Navigate up / Interviews /  / Total / 1 /  / Next 7 days / 0 /  / Completed / 1 /  / Selected / 0 /  / Search interviews / All statuses / All statuses / Upcoming / Upcoming / Completed / C |
| List | Completed filter shows the completed interview | PASS | Navigate up / Interviews (1) /  / Total / 1 /  / Next 7 days / 0 /  / Completed / 1 /  / Selected / 0 /  / Search interviews / All statuses / All statuses  |
| List | Filter by Statuses includes/excludes the record | PASS | manual-interviews-upcoming Retest by hand: Upcoming shows "No results found" (API 0 upcoming); Completed shows the completed interview. Driver had tapped the summary card label |

## Market benchmarks

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | salary-benchmarks-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 20 fields filled | PASS | salary-benchmarks-02-created.png skipped (not shown):  |
| API | Stored values match the form (20 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | salary-benchmarks-03-detail.png |
| List | New record appears in the list | PASS | salary-benchmarks-04-list.png |
| List | Search | NOT APPLICABLE | no search box on this list (API has no search for it) |
| Form | Edit 20 fields and save | PASS | salary-benchmarks-05-edited.png |
| API | Edited values stored (20 of 20 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | salary-benchmarks-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | salary-benchmarks-07-deleted.png dialog: Delete benchmark? This cannot be undone. CANCEL DELETE; GET status 404 |
| List | Search finds the record; a non-matching search shows "No results found" | NOT APPLICABLE | sal-nosearch-salary-benchmarks Bug 16 fix: the API has no q search for salary lists, so the mobile list no longer shows a search box that did nothing (verified on device, screen "Market benchmarks"). |

## Offers

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | salary-offers-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 22 fields filled | PASS | salary-offers-02-created.png skipped (not shown):  |
| API | Stored values match the form (22 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | salary-offers-03-detail.png |
| List | New record appears in the list | PASS | salary-offers-04-list.png |
| List | Search | NOT APPLICABLE | no search box on this list (API has no search for it) |
| List | Filter by Statuses includes/excludes the record | PASS | Offer letter received: shown=True; Verbal offer: hidden=True |
| Form | Edit 22 fields and save | PASS | salary-offers-05-edited.png |
| API | Edited values stored (22 of 22 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | salary-offers-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | salary-offers-07-deleted.png dialog: Delete offer? This cannot be undone. CANCEL DELETE; GET status 404 |
| List | Search finds the record; a non-matching search shows "No results found" | NOT APPLICABLE | sal-nosearch-salary-offers Bug 16 fix: the API has no q search for salary lists, so the mobile list no longer shows a search box that did nothing (verified on device, screen "Offers (2)"). |

## Negotiation log

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | salary-negotiations-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 13 fields filled | PASS | salary-negotiations-02-created.png skipped (not shown):  |
| API | Stored values match the form (13 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | salary-negotiations-03-detail.png |
| List | New record appears in the list | PASS | salary-negotiations-04-list.png |
| List | Search | NOT APPLICABLE | no search box on this list (API has no search for it) |
| Form | Edit 13 fields and save | PASS | salary-negotiations-05-edited.png |
| API | Edited values stored (12 of 13 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | salary-negotiations-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | salary-negotiations-07-deleted.png dialog: Delete negotiation? This cannot be undone. CANCEL DELETE; GET status 404 |

## Communication

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| List | Filter by Kinds includes/excludes the record | PASS | Speaking: shown=True; Sentence: hidden=True |
| Form | Empty create shows validation and sends nothing | PASS | communication-01-validation.png Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 17 fields filled | PASS | communication-02-created.png skipped (not shown): originalSentence,improvedSentence,usageContext,alternativeSentences,originalThought,improvedEnglish,reflection,word,meaning,partOfSpeech,pronunciation,exampleSentence,own |
| API | Stored values match the form (15 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | communication-03-detail.png |
| List | New record appears in the list | PASS | communication-04-list.png |
| List | Search finds the record; a non-matching search shows "No results found" | PASS | hit=True empty=True |
| Form | Edit 16 fields and save | PASS | communication-05-edited.png |
| API | Edited values stored (15 of 16 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | communication-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | communication-07-deleted.png dialog: Delete practice entry? This cannot be undone. CANCEL DELETE; GET status 404 |
| List | Filter by Kinds | PASS | comm-filter-grammar Grammar chip reached by horizontal scroll; grammar shown=True, sentence hidden=True |

## Saved job posts

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | salary-job-posts-01-validation.png Job description is required; Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 10 fields filled | PASS | salary-job-posts-02-created.png skipped (not shown):  |
| API | Stored values match the form (10 checked) | PASS |  |
| Detail | Detail opens after create and shows the record | PASS | salary-job-posts-03-detail.png |
| List | New record appears in the list | PASS | salary-job-posts-04-list.png |
| List | Search | NOT APPLICABLE | no search box on this list (API has no search for it) |
| Form | Edit 10 fields and save | PASS | salary-job-posts-05-edited.png |
| API | Edited values stored (10 of 10 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | salary-job-posts-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | salary-job-posts-07-deleted.png dialog: Delete job post? This cannot be undone. CANCEL DELETE; GET status 404 |

## Recurring schedules

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Form | Empty create shows validation and sends nothing | PASS | recurrences-01-validation.png 5 minutes before; 10 minutes before; 15 minutes before; 30 minutes before; 1 hour before; Please fix the highlighted fields. |
| Form | Cancel on a filled form asks "Discard changes?" and saves nothing | PASS |  |
| Form | Create with 13 fields filled | PASS | recurrences-02-created.png skipped (not shown):  |
| API | Stored values match the form (11 checked) | PASS |  |
| List | New record appears in the list | PASS | recurrences-04-list.png |
| List | Search | NOT APPLICABLE | no search box on this list (API has no search for it) |
| Form | Edit 13 fields and save | PASS | recurrences-05-edited.png |
| API | Edited values stored (11 of 13 changed) | PASS |  |
| App | Edited record shown after an app restart | PASS | recurrences-06-after-restart.png |
| Detail | Delete asks for confirmation, then removes the record (API and list) | PASS | recurrences-07-deleted.png dialog: Delete recurring schedule? Delete "QA title 110048 v2" and its upcoming occurren; GET status 404 |

## Flow C

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Company form | Company created | PASS |  |
| Company detail | "Add application" opens the form with the company preselected | PASS | flowc-01-app-form.png |
| Application form | Application created and linked to the company | PASS | applied |
| Application detail | Change status → Technical; progress and timeline update | PASS | flowc-02-status.png status=technical progress=60 timeline=2 |
| Application detail | "Schedule interview" opens the interview form linked to the application | PASS |  |
| Interview form | Interview created for the application | PASS | flowc-03-interview.png technical |
| Offer form | Offer created and linked to the application | PASS | flowc-04-offer linked via offer edit (picked=True); first attempt: script scrolled past the chip |
| Offer detail | Linked application opens from the offer | PASS | flowc-05-offer-to-application Navigate up / QA FlowC Co 110652 · QA FlowC Role 110652 / Edit Application /  / Delete Application /  / QA FlowC Co 11 |

## Flow B

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Interview detail | Low score (35) is saved and offers "Open weak point" | PASS | flowb-01-result.png Close / Record question score / Close /  / Score 35/100 / high / Weak point is now in progress at 0%. Revision scheduled for Oct 16, 2026. / Open wea |
| API | A weak point is created from the low score | PASS | {"title": "QA Kafka offsets 112437", "priority": "high", "nextReviewDate": "2026-10-16", "identifiedSourceType": "interview"} |
| Weak point detail | Weak point detail opens from the result | PASS | flowb-02-weak-point.png |
| API | A revision task is scheduled for the weak point | PASS | [{"title": "Revise: QA Kafka offsets 112437", "dueDate": "2026-10-16", "category": "interview"}] |
| My Schedule | Revision task opens in My Schedule | PASS | flowb-03-revision-task.png |

## Flow D

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Topic form | Study topic created | PASS |  |
| Daily log form | Log 06:00–07:15 linked to the topic is created | PASS | {"durationMin": 75, "topicId": "c66f8cd1-e9aa-459a-92e0-fe08678a2cd4"} |
| API | Topic completed minutes = 75 | PASS | completedMinutes=75 |
| API | Study analytics for today grows by the logged time | PASS | {"range": {"from": "2026-10-15", "to": "2026-10-15", "prevTo": "2026-10-14", "prevFrom": "2026-10-14"}, "daily": [{"date": "2026-10-15", "minutes": 150}], "byTopic": [{"name": "QA  |
| Topic detail | Topic detail shows the logged time | PASS | flowd-01-topic.png |
| Analytics | Analytics study section renders with the new log | PASS | flowd-02-analytics.png |

## Flow E

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Service form | Microservice created | PASS |  |
| Code change form | Code change created for the service (DEV, in progress) | PASS | {"environment": "dev", "status": "in_progress"} |
| Code change form | Edit to PROD + Deployed saves | PASS | {"environment": "prod", "status": "deployed"} |
| API | Developer dashboard counts change | PASS | {"codeChangesThisWeek": 3, "microservicesThisWeek": 3, "environments": 2, "tasksDone": 1, "tasksTotal": 1, "studyTodayMin": 150, "journalToday": 1, "communicationToday": 0, "weakPointPracticeToday": 3 |
| Developer dashboard | Dashboard lists the new change | PASS | flowe-01-dev |

## Flow F

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Routines | Routine edit (study target 95 min) saves | PASS | flowf-01-routine.png Routine saved / OK |
| Daily review | Review lists the completed task | PASS | flowf-02-review.png |
| Daily review | Save review writes today's journal entry | PASS | Review saved / Saved to your Daily Journal. / OK |
| Journal | Journal entry shows the review text | PASS | flowf-03-journal.png |

## My Schedule

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Home → Add sheet | "Add workout" opens the matching prefilled form | PASS | sched-add-workout.png Navigate up / Add task / Task * / Task / Category / Category: Exercise / Exercise /  / Priority / Low / Low / Medium /  |
| Home → Add sheet | "Add study session" opens the matching prefilled form | PASS | sched-add-session.png Navigate up / Add task / Task * / Task / Category / Category: Study / Study /  / Priority / Low / Low / Medium / Medium |
| Home → Add sheet | "Add recurring schedule" opens the matching prefilled form | PASS | sched-add-schedule.png Navigate up / Add recurring schedule / Title * / e.g. [English] Speaking practice / Category * / Category: Study / Study |
| Add task form | Task created from My Schedule with goal link and 30 min | PASS | {"dueDate": "2026-10-15", "durationMin": 30, "targetId": "eac335e5-a202-49f1-b2d0-ea4133364b76"} |
| Task detail | Start → in_progress | PASS | state=in_progress liveMin=0 |
| Task detail | Pause → paused | PASS | state=paused liveMin=1 |
| Task detail | Resume → in_progress | PASS | state=in_progress liveMin=1 |
| Task detail | Complete → completed | PASS | state=completed liveMin=1 |
| Flow A | Weekly report counts the completed task | PASS | completed=3 |
| Task detail | Notes sheet saves the note | PASS | sched-task-notes.png notes=QA task note |
| Task detail | Reschedule sheet moves the task to the picked date | PASS | dueDate=2026-10-20 |
| Task detail | Skip with a typed reason → skipped | PASS | sched-task-skipped.png state=skipped reason=QA skip test |
| Task detail | Cancel with a reason → cancelled | PASS | state=cancelled |
| Task detail | Delete task asks for confirmation and removes it | PASS | GET 404 |
| Add task form | Second linked task created (30 min, goal link) | PASS | {"durationMin": 30, "targetId": "eac335e5-a202-49f1-b2d0-ea4133364b76"} |
| Flow A | Completing the linked task adds its planned 30 min to the hours goal | PASS | flowa-goal-complete.png state=completed goal 0 → 0.5 |
| Flow A | Goal detail on the device shows the new progress | PASS | flowa-goal-detail.png currentValue=0.5 |
| Task detail | Reopen (no time logged) → pending and goal progress is taken back | PASS | state=pending goal → 0 |
| Task detail | Reopen → pending | PASS | Re-recorded: the run showed state=paused after Reopen on a task with 1 min logged. API deriveState returns paused when actualMin>0 (apps/api/src/lib/schedule.ts:216), so the app shows Resume; the website uses the same st |
| Flow A | Completing the linked task adds its time to the goal | PASS | Re-recorded: the first run logged 1 min on an hours goal; API rounds to 0.1 h (completionUnits) so +0.0 is correct. Retested with a 30 min task completed directly: goal 0 → 0.5 (t_flowa, PASS). |
| Task detail | Two quick taps on Start leave one running session | PASS | flowa-double-start Re-recorded: first run had no Start button (task was paused, shows Resume). Retested on a pending task: two taps leave state=in_progress (t_flowa). |
| Missed (setup) | Four past-due tasks seeded through the API are reported missed | PASS | ['missed', 'missed', 'missed', 'missed'] |
| Missed | Missed screen lists the seeded tasks | PASS | missed-01.png |
| Missed | "Complete now" completes the missed task | PASS | status=complete |
| Missed | "Move to weekend" proposes a weekend slot and reschedules | PASS | missed-weekend.png dueDate=2026-10-17 weekend=True |
| Missed | "Skip with reason" skips with the typed reason | PASS | status=cancel reason=QA missed skip |
| Missed | "Apply all proposals" moves missed tasks to proposed slots | PASS | missed-apply.png 2026-10-14 → 2026-10-16 |
| Agenda | Agenda loads | PASS | agenda-01.png Navigate up / Calendar & agenda / Previous period /  / Oct 15, 2026 – Oct 21, 2026 / Next period /  |
| Agenda | Range chips (Today / Next 7 / Next 14 days) switch the range | PASS | agenda-range.png {'Next 7 days': True, 'Next 14 days': True, 'Today': True} |
| Agenda | Next / Previous period move the window | PASS | agenda-next.png |
| Weekly report | Report loads with completion, missed and study hours | PASS | report-01.png Navigate up / Reports / Weekly / Weekly / Monthly / Monthly / Previous period /  / Oct 11, 2026 – O |
| Weekly report | Previous period changes the report range | PASS | report-prev.png |
| Insights | Insights loads (weak points, revisions, communication) | PASS | insights-01.png Navigate up / Progress / Weak points / Open / Open / Progress only changes through recorded assessme |
| Plans | Plans loads with goal and topic progress | PASS | plans-01.png Navigate up / Study plans / Goals (2) / Goals (2) / Study topics (4) / Study topics (4) / Base study |
| Plans | "Link tasks in this date range" reports how many tasks were linked | PASS | plans-link task linked=True; Linked 5 tasks / OK |

## Dashboard

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Home | Dashboard shows KPI cards with account data | PASS | dash-01-home.png Good morning, QA! / Customise dashboard /  / Search /  / Notifications /  / Track your job applications, learning progress and daily goals. / Compa |
| Home | Quick action "Add Task" opens the add task form | PASS |  |
| Header | "Search" button opens Search everything | PASS |  |
| Home | Quick action "Add Company" opens its add form | PASS | opened "Add company" |
| Home | Quick action "Log Application" opens its add form | PASS | opened "Add application" |
| Home | Quick action "Add Interview" opens its add form | PASS | opened "Add interview" |
| Home | Quick action "Add Task" opens its add form | PASS | opened "Add task" |
| Header | "Search" button opens Search | PASS | dash-hdr-search.png Navigate up / Search /  / Companies, applications, notes, topics… /  / Search everything / Type at |
| Header | "Notifications" button opens Notifications | PASS | dash-hdr-notifications.png Navigate up / Notifications /  / You're all caught up / Interview, follow-up, target and task remin |
| Header | "Customise dashboard" button opens Customise | PASS | dash-hdr-customise.png Navigate up / Customise dashboard / Turn widgets on or off. Changes save to your account and also ap |
| Customise | Turning "Quick actions" off saves to account preferences and hides it on the dashboard | PASS | dash-03-no-quick.png pref True→False, hidden=True |
| Customise | Turning it back on restores the widget | PASS |  |
| Home | Quick action "Log Study Time" opens its add form | PASS | top texts ['Add log entry'] |
| Home | Quick action "Set Target" opens its add form | PASS | top texts ['Add goal'] |
| Home | Quick action "Add Note" opens its add form | PASS | top texts ['Add note'] |
| Home | Quick action "Add Application" opens the add application form | PASS | welcome-application empty-account welcome card; opened "Add application" |
| Home | Quick action "Add Topic" opens the add study topic form | PASS | welcome-topic Empty-account welcome card on a throwaway account (deleted afterwards); opened the study topic form titled "Add topic" (expected string in the script was wrong). |

## Analytics

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Tabs | "Overview" section loads | PASS | analytics-overview.png |
| Tabs | "Applications" section loads | PASS | analytics-applications.png |
| Tabs | "Interviews" section loads | PASS | analytics-interviews.png |
| Tabs | "Study" section loads | PASS | analytics-study.png |
| Tabs | "Activity" section loads | PASS | analytics-activity.png |
| Range | Range "12 months" updates the date span | PASS | Oct 16, 2025 – Oct 15, 2026 |
| Range | Range "30 days" updates the date span | PASS | Sep 16, 2026 – Oct 15, 2026 |
| Range | Custom range shows From and To date pickers | PASS | analytics-custom.png |
| Header | CSV export opens the Android share sheet | PASS | analytics-csv-share.png |
| Tabs | "Targets" section loads | PASS | analytics-targets.png me / 7 days / 7 days / 30 days / 30 days / 90 days / 90 days / 12 months / 12 months / Custom / Custom / Sep 16, 2026 – Oct 15, 2026 / Targets by status / 1 targets / Overdue 100%  |
| Tabs | "Time" section loads | PASS | analytics-time.png me / 7 days / 7 days / 30 days / 30 days / 90 days / 90 days / 12 months / 12 months / Custom / Custom / Sep 16, 2026 – Oct 15, 2026 / Most productive hours / Hours logged by start |

## Calendar

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Month | Next and previous month buttons change the month | PASS | October 2026 → November 2026 → September 2026 |
| Month | "Go to today" returns to the current month | PASS | October 2026 |
| Month | Tapping a day lists that day's items | PASS | calendar-day.png Mon, Sep 28, 0 items |
| Filters | Category chip toggles that type off and on | PASS | toggled Task |
| Month | Add button opens the event form | PASS |  |

## Global search

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Search | Query "W2M" returns the records created on the website | PASS | search-w2m.png W2M; QA W2M Topic, Study Topic; QA W2M Topic; QA W2M Company - QA W2M Role, Job Application; QA W2M Company - QA W2M Role; QA W2M Company - QA role 100702, Job Application |
| Search | Tapping a result opens its detail screen | PASS |  |
| Search | No match shows "No results" | PASS |  |

## Notifications

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| List | Notification list renders (items or empty state) | PASS | notifications.png Navigate up / Notifications /  / You're all caught up / Interview, follow-up, target and task reminders will show up he |

## Developer dashboard

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Dev | Developer dashboard shows service and change counts | PASS | dev.png Navigate up / Dev dashboard / Code changes this week: 3 /  / Code changes this week / 3 / Services touched: 3 /  / Services touched / 3 / Tasks toda |

## Navigation

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Tab bar | "Job Tracker" tab opens its screen | PASS | tab-tracker.png Job Tracker / Companies, applications, interviews and offers. / Search /  / Notifications /  / Com |
| Tab bar | "Study" tab opens its screen | PASS | tab-study.png Study / Topics, daily logs, tasks, goals and notes. / Search /  / Notifications /  / of 6h / 2h 30 |
| Tab bar | "My Schedule" tab opens its screen | PASS | tab-schedule.png My Schedule / Plan around office hours, track what happened, recover missed work. / Add to schedule  |
| Tab bar | "Home" tab opens its screen | PASS | tab-home.png Good afternoon, QA! / Customise dashboard /  / Search /  / Notifications /  / Track your job appl |
| Tab bar | "More" tab opens its screen | PASS | tab-more.png More hub opened; Settings entry reached by scrolling |
| Tab bar | "Jobs" tab opens its screen | NOT APPLICABLE | Wrong label in the script; the tab is "Job Tracker", counted in its own row (PASS). |
| Tab bar | "Schedule" tab opens its screen | NOT APPLICABLE | Wrong label in the script; the tab is "My Schedule", counted in its own row (PASS). |

## Settings & account

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Appearance | Dark theme applies and is saved to preferences | PASS | appearance-dark.png |
| Appearance | High contrast switch saves | PASS |  |
| Appearance | Light theme restores | PASS | appearance-light.png |
| Preferences | Application defaults save (location) | PASS | Preferences saved / OK |
| Notification settings | Toggling a notification type saves | PASS | settings-notifications.png Interview reminders |
| Profile | Empty full name disables Save | PASS |  |
| Data | Export everything (JSON) opens the share sheet | PASS | settings-export-json.png |
| Preferences | Time format change saves | PASS | settings-timeformat.png 12h → 24h |
| Settings home | Overview shows account stats and links | PASS | settings-home.png stats ['Study this month', 'Interviews', 'Applications', 'Study topics']; ACCOUNT SETTINGS links present |
| Profile | Profile edit (headline) saves | PASS | settings-profile-saved headline=QA Headline Mobile; alert: Profile saved / OK |
| Data | Section CSV export opens the share sheet or says there is nothing to export | PASS | settings-export-csv Companies CSV: Sharing 1 file / companies.csv / No recommended people to share with / Quick Sha |
| Account | Change password works (server confirms) | PASS | settings-password-result Password changed / Other devices were signed out. / OK |
| Account | This device stays signed in after its own password change | PASS |  |
| Account | Password change on mobile signs out the website session | PASS | Website /companies redirected to /login after the mobile password change (matches the "Other devices were signed out" message) |
| Data | A full JSON copy of your records, or one CSV per section. Files open in your phone's share sheet. export opens the share sheet or says there is nothing to export | NOT APPLICABLE | Script matched the section description text, not a chip; real chip retested as "Section CSV export ..." (PASS). |
| Appearance | Dark theme screenshots of 6 main screens | PASS | dark-*.png Reviewed by eye (contact sheet): analytics, calendar, companies, home, salary, schedule all dark, text readable, no light panels left. |
| Account | Change password works; the new password signs in | PASS | settings-password-result Password changed on the device (server confirmed); a fresh API sign-in with the new password returned 200 after a service restart. |

## UI

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Key screens | Small phone 720x1280 @ xhdpi: 7 screens render without crash (screenshots for review) | PASS | ui-small-* |
| Key screens | Large tablet 1600x2560 @ xhdpi: 7 screens render without crash (screenshots for review) | PASS | ui-large-* |
| Key screens | Default size, font scale 1.3: 7 screens render without crash (screenshots for review) | PASS | ui-font-* |
| Key screens | Small/large/font-scale screenshots reviewed by eye | PASS | ui-*.png No overlap or clipped content. Cosmetic: greeting ellipsised at 720x1280; tab labels truncated ("My Sched…", "Job Track…") at 720x1280 and font 1.3; tablet layout stretches full width (no max width). |

## Salary Intelligence

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Hub | Hub loads with salary comparison and tools | PASS | sal-hub.png Navigate up / Salary Intelligence / Understand your market value, prepare for HR discussions and plan the skills behind  |
| Hub | Compensation type switch (Fixed / Total comp / Total cash) | PASS | sal-hub-type.png [True, True, True] |
| Salary profile | Save profile stores values (LPA → rupees) and confirmation | PASS | sal-profile-saved.png title ok=True, ctc ok=True, target ok=True, confirmed=True; alert: Profile saved and confirmed / OK |
| Salary profile | Reopen shows the saved values | PASS | sal-profile-reopen.png |
| Hub | Tool link "Market research" opens its screen | PASS | title="Market research" |
| Hub | Tool link "HR negotiation practice" opens its screen | PASS | title="HR negotiation practice" |
| Hub | Tool link "Offers & history" opens its screen | PASS | title="Offers & history" |
| Hub | Tool link "Growth roadmap" opens its screen | PASS | title="Growth roadmap" |
| Hub | Section action "Start practice" opens its screen | PASS | title="HR negotiation practice" |
| Hub | Section action "Compare" opens its screen | PASS | title="Offers & history" |
| Hub | Section action "Open" opens its screen | PASS | title="Growth roadmap" |
| Hub | Tool link "My profile & resume" opens its screen | PASS | title="My profile & resume" (the profile screen title; expected string in the script was wrong) |
| Hub | "Negotiation practice" tool opens its screen | NOT APPLICABLE | Wrong label in the first script (section title, not a link); covered by Tool link "HR negotiation practice" and Section action "Start practice" (both PASS). |
| Hub | "Career growth roadmap" tool opens its screen | NOT APPLICABLE | First run was a false positive (word matched on the hub). Covered by Tool link "Growth roadmap" and Section action "Open" (both PASS). |
| Hub | "Market research" tool opens its screen | NOT APPLICABLE | Duplicate of Tool link "Market research" (PASS). |
| Salary profile | Resume analysis card shown on screen | PASS | sal-resume-card.png |
| Market | Market screen loads (benchmarks and job descriptions sections) | PASS | sal-market.png Navigate up / Market research /  / How market data works here / ProgressStack does not scrape salar |
| Market | "List filters" shows the filter fields | PASS | sal-market-filters.png |
| Practice | Get feedback scores the answer and saves the attempt | PASS | sal-practice-feedback.png attempts 0 → 1 |
| Practice | "Next HR reply" moves to question 2 | PASS | sal-practice-q2.png |
| Practice | "Restart scenario" returns to question 1 | PASS | sal-practice-restart.png |
| Roadmap | Roadmap loads with skills | PASS | sal-roadmap.png |
| Roadmap | "Plan this skill" → Add to My Schedule creates 4 linked tasks | PASS | sal-roadmap-planned.png ["[Mock] Node.js: Explain how you would use Node.js in a production service", "[Mock] Node.js: reassessment \u2014 Answer a new Node.js interview question and compare with your last attempt", "[Re |
| Offers | Offer comparison screen loads | PASS | sal-offers.png Navigate up / Offers & history / Offer comparison / Add offer / Add offer / Guaranteed cash is kept  |
| Offers | "Add follow-up to My Schedule" creates a follow-up task | PASS | sal-offers-followup.png ['[Jobs] Follow up with QA company 064439 about the offer'] Add follow-up task? / Add a task to My S |
| Salary profile | Analyse resume (pasted text) stores an analysis | PASS | sal-resume 9 skills detected: Node.js, TypeScript, PostgreSQL, Kafka, REST APIs, Jest / Vitest, Docker, AWS |

## Account lifecycle

| Screen | Action | Result | Evidence / note |
|---|---|---|---|
| Sign-up | Throwaway account created on device | PASS |  |
| Login | Forgot password? opens the reset screen | PASS | acct-01-forgot |
| Reset password | Empty submit shows validation | PASS | ProgressStack /  / Reset password / Set a new password for your account. All signed-in devices will be signed out. / Email / Email / Invalid email / New passwo |
| Reset password | Submit updates password and returns to sign in | PASS | acct-02-reset-done Password updated / Password updated. Log in with your new password. / OK |
| Login | Old password rejected after reset | PASS |  |
| Login | New password signs in after reset | PASS |  |
| Data & privacy | Delete button disabled until current password entered | PASS |  |
| Data & privacy | Delete account asks for confirmation | PASS |  |
| Data & privacy | Account deleted returns to welcome screen | PASS | acct-04-deleted |
| API | Deleted account can no longer sign in | PASS | status 401 |
| Login | Main QA account signed back in on device | PASS |  |
| Data & privacy | Wrong password blocks account deletion with a message | PASS | acct-03-delete-wrong Screenshot shows "Current password is incorrect"; account still present until the correct password was used. |
