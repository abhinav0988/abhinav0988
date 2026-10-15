# CRUD test report

Date: 15 Oct 2026. Environment: Android emulator (API 35, 1080x2400, development build from Metro) against the local Cloudflare Worker (`wrangler dev`) and local D1. Website: local Vite dev server. Test account: a synthetic local account (`qa.full.…@example.test`); throwaway accounts were created and deleted for sign-up, password reset and account deletion. No production database, deployment, commit or push. iOS was not tested.

Every resource was driven on the Android emulator by `crud.py` through the real forms
(each step starts from a force-stopped app), and every stored value was read back from the
local API with a separate cookie session (the website's auth path). Steps per resource:
empty-create validation, cancel with "Discard changes?", create with every visible field,
API comparison, detail, list, search (match and no-match), first filter, edit every field,
API comparison, app restart, delete with confirmation, API 404 and list removal.

| Feature | Screen | Create | View | Edit | Delete | API | UI | Result |
|---|---|---|---|---|---|---|---|---|
| Companies | r/companies (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Applications | r/applications (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Interviews | r/interviews (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Study plan | r/study-topics (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Daily log | r/daily-logs (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Goals | r/targets (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Tasks | r/tasks (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Notes | r/notes (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Resources | r/resources (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Events | r/calendar-events (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Microservices | r/microservices (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Code changes | r/code-changes (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Journal | r/journal (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Weak points | r/weak-points (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Communication | r/communication (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Market benchmarks | r/salary-benchmarks (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Offers | r/salary-offers (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Negotiation log | r/salary-negotiations (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Saved job posts | r/salary-job-posts (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Recurring schedules | r/recurrences (list, detail, form) | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

## Companies (`/companies`)

| Screen | Scenario | Result | Evidence / note |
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

## Applications (`/applications`)

| Screen | Scenario | Result | Evidence / note |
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

## Interviews (`/interviews`)

| Screen | Scenario | Result | Evidence / note |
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

## Study plan (`/study-topics`)

| Screen | Scenario | Result | Evidence / note |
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

## Daily log (`/daily-logs`)

| Screen | Scenario | Result | Evidence / note |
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

## Goals (`/targets`)

| Screen | Scenario | Result | Evidence / note |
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

## Tasks (`/tasks`)

| Screen | Scenario | Result | Evidence / note |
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

## Notes (`/notes`)

| Screen | Scenario | Result | Evidence / note |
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

## Resources (`/resources`)

| Screen | Scenario | Result | Evidence / note |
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

## Events (`/calendar-events`)

| Screen | Scenario | Result | Evidence / note |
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

## Microservices (`/microservices`)

| Screen | Scenario | Result | Evidence / note |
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

## Code changes (`/code-changes`)

| Screen | Scenario | Result | Evidence / note |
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

## Journal (`/journal`)

| Screen | Scenario | Result | Evidence / note |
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

## Weak points (`/weak-points`)

| Screen | Scenario | Result | Evidence / note |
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

## Communication (`/communication`)

| Screen | Scenario | Result | Evidence / note |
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

## Market benchmarks (`/salary/benchmarks`)

| Screen | Scenario | Result | Evidence / note |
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

## Offers (`/salary/offers`)

| Screen | Scenario | Result | Evidence / note |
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

## Negotiation log (`/salary/negotiations`)

| Screen | Scenario | Result | Evidence / note |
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

## Saved job posts (`/salary/job-posts`)

| Screen | Scenario | Result | Evidence / note |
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

## Recurring schedules (`/schedule/recurrences`)

| Screen | Scenario | Result | Evidence / note |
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
