# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke/jobs.spec.ts >> SMOKE-002 Company → Application → Interview >> seeded job flow appears on companies, applications, interviews, dashboard, calendar
- Location: e2e/smoke/jobs.spec.ts:7:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  getByText(/companies applied|interviews/i).first()
Expected: visible
Received: hidden
Timeout:  15000ms

Call log:
  - Expect "toBeVisible" getByText(/companies applied|interviews/i).first() with timeout 15000ms
  - waiting for getByText(/companies applied|interviews/i).first()
    32 × locator resolved to <span class="min-w-0 truncate">Interviews</span>
       - unexpected value "hidden"

```

```yaml
- banner:
  - button "Open menu"
  - button "Search"
  - button "Notifications"
  - button "Account menu": E
- main:
  - heading "Good Afternoon, E2E!" [level=1]
  - paragraph: Track your job applications, learning progress and daily goals.
  - paragraph: Companies Applied
  - paragraph: "1"
  - paragraph: No change this week
  - paragraph: Interviews
  - paragraph: "1"
  - paragraph: 1 upcoming
  - paragraph: Offers / Selected
  - paragraph: "0"
  - paragraph: No new offers this month
  - paragraph: Rejected
  - paragraph: "0"
  - paragraph:
    - link "View all":
      - /url: /applications?status=rejected
  - paragraph: Study Goal (Today)
  - paragraph: 0 / 6 hrs
  - text: 0%
  - paragraph: Total Study Time
  - paragraph: 0 hrs
  - paragraph: This Month
  - heading "Today's Schedule & Tasks" [level=3]
  - link "View All":
    - /url: /tasks
  - button "Add Task"
  - paragraph:
    - text: Nothing scheduled today.
    - link "Add a task":
      - /url: /tasks?new=1
  - heading "Study Time Goal" [level=3]
  - link "Edit Goal":
    - /url: /settings?tab=preferences
  - img
  - text: 0h 00m of 6 hrs
  - list:
    - listitem: Study 0h 00m
    - listitem: Applications 0h 00m
    - listitem: Interview Prep 0h 00m
    - listitem: Other 0h 00m
  - heading "Quick Actions" [level=3]
  - button "Add Company"
  - button "Log Application"
  - button "Add Interview"
  - button "Log Study Time"
  - button "Set Target"
  - button "Add Note"
  - heading "Recent Applications" [level=3]
  - link "View All":
    - /url: /applications
  - list:
    - listitem:
      - button "A Acme 1792745443276 Engineer 1792745443276 Technical"
      - button "Row actions"
  - heading "Study Topics Progress" [level=3]
  - link "View All":
    - /url: /study-plan
  - list:
    - listitem: No active topics.
  - heading "Active Goals" [level=3]
  - link "Edit":
    - /url: /targets
  - list:
    - listitem: No active goals.
  - heading "Time Distribution (This Week)" [level=3]
  - text: 0m Study 0% Applications 0% Interview Prep 0% Other 0%
  - heading "Upcoming Interviews" [level=3]
  - link "View All":
    - /url: /interviews
  - list:
    - listitem:
      - button "A Acme 1792745443276 Engineer 1792745443276 24 Oct 2:20 PM"
      - button "Row actions"
  - heading "Application Status" [level=3]
  - link "Analytics":
    - /url: /analytics
  - application
  - text: 1 Total
  - list:
    - listitem: Applied 0 (0%)
    - listitem: Interview 1 (100%)
    - listitem: Selected 0 (0%)
    - listitem: Rejected 0 (0%)
  - heading "Calendar" [level=3]
  - link "View All":
    - /url: /calendar?date=2026-10-23
  - text: October 2026
  - button "Previous month"
  - button "Next month"
  - text: Sun Mon Tue Wed Thu Fri Sat
  - button "27"
  - button "28"
  - button "29"
  - button "30"
  - button "1"
  - button "2"
  - button "3"
  - button "4"
  - button "5"
  - button "6"
  - button "7"
  - button "8"
  - button "9"
  - button "10"
  - button "11"
  - button "12"
  - button "13"
  - button "14"
  - button "15"
  - button "16"
  - button "17"
  - button "18"
  - button "19"
  - button "20"
  - button "21"
  - button "22"
  - button "23"
  - button "24"
  - button "25"
  - button "26"
  - button "27"
  - button "28"
  - button "29"
  - button "30"
  - button "31"
  - heading "Recent Activities" [level=3]
  - link "View All":
    - /url: /analytics?section=activity
  - list:
    - listitem:
      - link "Interview scheduled with Acme 1792745443276 just now":
        - /url: /interviews?id=621299ec-8737-438c-acf5-1fdaa7fd4cc6
    - listitem:
      - link "Applied to Acme 1792745443276 just now":
        - /url: /applications?id=5814e9a2-00b8-4802-91f5-de252377d68b
    - listitem:
      - link "Added company \"Acme 1792745443276\" just now":
        - /url: /companies?id=cacc04d6-96bb-444b-8e9c-73002d8abbc9
    - listitem: Deleted self-care record "QA Gym custom 1792745432629" just now
    - listitem: Deleted self-care record "QA Gym conflict 1792745429627 recovered" just now
    - listitem: Added self-care record "QA Gym conflict 1792745429627" just now
- region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { seedAuthedPage } from '../helpers/auth';
  3  | import { apiJson, seedJobFlow } from '../helpers/api';
  4  | import { trackRuntimeErrors } from '../helpers/console';
  5  | 
  6  | test.describe('SMOKE-002 Company → Application → Interview', () => {
  7  |   test('seeded job flow appears on companies, applications, interviews, dashboard, calendar', async ({ page }) => {
  8  |     const runtime = trackRuntimeErrors(page);
  9  |     await seedAuthedPage(page);
  10 |     const suffix = Date.now();
  11 |     const { company, application, interview } = await seedJobFlow(page.request, suffix);
  12 | 
  13 |     await page.goto('/companies');
  14 |     await expect(page.getByText(company.name).first()).toBeVisible({ timeout: 15_000 });
  15 | 
  16 |     await page.goto('/applications');
  17 |     await expect(page.getByText(application.role).first()).toBeVisible();
  18 | 
  19 |     await page.goto('/interviews');
  20 |     await expect(page.getByText(company.name).first()).toBeVisible();
  21 | 
  22 |     await page.goto('/');
> 23 |     await expect(page.getByText(/companies applied|interviews/i).first()).toBeVisible();
     |                                                                           ^ Error: expect(locator).toBeVisible() failed
  24 | 
  25 |     await page.goto('/calendar');
  26 |     await expect(page.getByRole('heading', { name: /calendar/i })).toBeVisible();
  27 | 
  28 |     // cleanup
  29 |     await apiJson(page.request, 'DELETE', `/api/interviews/${interview.id}`);
  30 |     await apiJson(page.request, 'DELETE', `/api/applications/${application.id}`);
  31 |     await apiJson(page.request, 'DELETE', `/api/companies/${company.id}`);
  32 |     runtime.assertClean();
  33 |   });
  34 | 
  35 |   test('UI create company+application', async ({ page }) => {
  36 |     await seedAuthedPage(page);
  37 |     const name = `UI Co ${Date.now()}`;
  38 |     await page.goto('/companies');
  39 |     await page.getByRole('button', { name: /add company/i }).first().click();
  40 |     await page.getByPlaceholder('e.g. Google').fill(name);
  41 |     await page.getByPlaceholder('e.g. Software Engineer').fill('SDE');
  42 |     await page.getByRole('button', { name: /^add company$/i }).click();
  43 |     await expect(page.getByText(name).first()).toBeVisible({ timeout: 15_000 });
  44 |   });
  45 | });
  46 | 
```