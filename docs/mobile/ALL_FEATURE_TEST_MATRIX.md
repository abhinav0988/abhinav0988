# All-feature test matrix

Date: 15 Oct 2026. Environment: Android emulator (API 35, 1080x2400, development build from Metro) against the local Cloudflare Worker (`wrangler dev`) and local D1. Website: local Vite dev server. Test account: a synthetic local account (`qa.full.…@example.test`); throwaway accounts were created and deleted for sign-up, password reset and account deletion. No production database, deployment, commit or push. iOS was not tested.

One row per feature. Each cell is the combined result of the scenarios in that column
(see `CRUD_TEST_REPORT.md` and `SCREEN_BUTTON_TEST_REPORT.md` for the individual scenarios).
`PARTIAL` means some scenarios passed and the rest were not run.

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
| Authentication | (auth) welcome, sign-up, login | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS | PASS |
| Account lifecycle (forgot password, delete account) | login → reset password; settings/data | PASS | NOT APPLICABLE | PASS | PASS | PASS | PASS | PASS |
| Dashboard | / (home), dashboard/customise | NOT APPLICABLE | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Navigation (tabs, More hub) | (tabs) | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| My Schedule (home, task actions, missed, agenda, report, insights, plans, routines, review) | schedule/* | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Salary Intelligence (hub, profile, resume, market, practice, roadmap, offers) | salary/* | PASS | PASS | PASS | NOT TESTED | NOT APPLICABLE | PASS | PASS |
| Analytics | analytics | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Calendar | calendar | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Global search | search | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Notifications | notifications | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Developer dashboard | dev | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Settings & account | settings/* | NOT APPLICABLE | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Network & lifecycle | all | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | FAIL | FAIL |
| UI (sizes, font scale, dark theme) | key screens | NOT APPLICABLE | PASS | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Web ⇄ mobile parity | website + app | PASS | PASS | PASS | PASS | NOT APPLICABLE | PASS | PASS |
| Flow B: interview → weak point → revision | interviews, weak points, schedule | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS | PASS |
| Flow C: application → offer → negotiation | applications, offers | PASS | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Flow D: study log → topic → analytics | daily log, study plan, analytics | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS | PASS |
| Flow E: code change → journal → dev dashboard | code changes, journal, dev | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS | PASS |
| Flow F: routine → task → daily review → journal | routines, schedule, review, journal | PASS | PASS | PASS | NOT APPLICABLE | NOT APPLICABLE | PASS | PASS |
| Automated checks | — | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | FAIL | FAIL |

Feature totals: FAIL 2, PASS 39 (of 41).
