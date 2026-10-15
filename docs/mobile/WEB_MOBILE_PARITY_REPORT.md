# Web / mobile parity report

Date: 15 Oct 2026. Environment: Android emulator (API 35, 1080x2400, development build from Metro) against the local Cloudflare Worker (`wrangler dev`) and local D1. Website: local Vite dev server. Test account: a synthetic local account (`qa.full.…@example.test`); throwaway accounts were created and deleted for sign-up, password reset and account deletion. No production database, deployment, commit or push. iOS was not tested.

Both clients ran against the same local Worker and D1 database with one test account: the
website (Vite, cookie session) in the Cursor browser, the app on the Android emulator (bearer
token). Changes on one side were looked up on the other side's UI, not only through the API.

| Screen | Check | Result | Note |
|---|---|---|---|
| Web Tasks | Edit task on website (title, priority medium, 40 min) saved via Save Changes | PASS | API shows title=QA W2M Task web-edited priority=medium durationMin=40 |
| Web Journal | Delete journal entry on website with confirm dialog | PASS | confirm shown; API count 0 |
| Companies | Company created on website appears on mobile | PASS | Navigate up / Companies (1) /  / W2M / All statuses / All statuses / Applied / Applied / OA Round / OA Round / Technical / Technical / HR Round / HR Round / QA |
| Applications | Application created on website appears on mobile | PASS | Navigate up / Applications (1) /  / Total / 5 /  / New this month / 5 /  / In progress / 5 /  / Offers / 0 /  / W2M / All statuses / All statuses / Wishlis |
| Study plan | Topic created on website appears on mobile | PASS | Navigate up / Study plan (1) /  / W2M / All statuses / All statuses / Not Started / Not Started / In Progress / In Progress / Completed / Completed / QA W2M To |
| Tasks | Task edited on website shows the edited title on mobile | PASS | Navigate up / Tasks (1) /  / W2M / All statuses / All statuses / Pending / Pending / Complete / Complete / Cancel / Cancel / QA W2M Task web-edited, Study · Me |
| Journal | Journal entry deleted on website is gone on mobile | PASS | Navigate up / Journal /  / Entries this month / 1 / Learning / 1 /  / W2M / All categories / All categories / Work / Work / Learning / Learning / Personal / P |
| Task detail | Website edit (priority Medium, 40 min) visible on mobile detail | PASS | Navigate up / QA W2M Task web-edited / Edit Task /  / Delete Task /  / QA W2M Task web-edited / Study · Medium priority / Task / QA W2M Task web-edited / Category / Study / Priority / Medium / Due d |
| Companies | Two companies created on mobile (for website check) | PASS | {"keep": "QA M2W Keep 121825", "gone": "QA M2W Gone 121825"} |
| Website Companies | Companies created on mobile appear on the website list | PASS | Website /companies (signed-in tab, CDP innerText) shows QA M2W Keep 121825 and QA M2W Gone 121825 |
| Companies | Edit company name on mobile | PASS |  |
| Companies | Delete company on mobile | PASS | GET 404 |
| Website Companies | Mobile edit shows on the website after reload | PASS | QA M2W Keep 121825 edited present |
| Website Companies | Mobile delete is gone from the website after reload | PASS | QA M2W Gone 121825 absent |

Covered: website → app (company, application, topic created on the website; task edited; journal entry deleted) and app → website (two companies created, one edited, one deleted on the device, then checked on the website after reload). A password change on the device signed the website session out, as the app's message states.
