# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke/schedule.spec.ts >> SMOKE-010 My Schedule >> sidebar route, timeline actions, missed recovery and routines
- Location: e2e/smoke/schedule.spec.ts:12:3

# Error details

```
Test timeout of 90000ms exceeded.
```

```
Error: locator.click: Test timeout of 90000ms exceeded.
Call log:
  - waiting for getByRole('link', { name: 'My Schedule' }).first()

```

# Page snapshot

```yaml
- generic [ref=f1e2]:
  - generic [ref=f1e4]:
    - banner [ref=f1e5]:
      - button "Open menu" [ref=f1e6]
      - button "Search" [ref=f1e8]
      - generic [ref=f1e12]:
        - button "Notifications" [ref=f1e13]
        - button "Account menu" [ref=f1e17]:
          - generic [ref=f1e18]: E
    - main [ref=f1e19]:
      - generic [ref=f1e21]:
        - generic [ref=f1e23]:
          - heading "Good Afternoon, E2E!" [level=1] [ref=f1e24]: Good Afternoon, E2E! 👋
          - paragraph [ref=f1e25]: Track your job applications, learning progress and daily goals.
        - generic [ref=f1e26]:
          - generic [ref=f1e33]:
            - paragraph [ref=f1e34]: Companies Applied
            - paragraph [ref=f1e35]: "1"
            - paragraph [ref=f1e36]: ↑ +1 this week
          - generic [ref=f1e42]:
            - paragraph [ref=f1e43]: Interviews
            - paragraph [ref=f1e44]: "0"
            - paragraph [ref=f1e45]: 0 upcoming
          - generic [ref=f1e54]:
            - paragraph [ref=f1e55]: Offers / Selected
            - paragraph [ref=f1e56]: "0"
            - paragraph [ref=f1e57]: No new offers this month
          - generic [ref=f1e64]:
            - paragraph [ref=f1e65]: Rejected
            - paragraph [ref=f1e66]: "0"
            - paragraph [ref=f1e67]:
              - link "View all" [ref=f1e68] [cursor=pointer]:
                - /url: /applications?status=rejected
          - generic [ref=f1e73]:
            - paragraph [ref=f1e74]: Study Goal (Today)
            - paragraph [ref=f1e75]: 0 / 6 hrs
            - generic [ref=f1e76]: 0%
          - generic [ref=f1e84]:
            - paragraph [ref=f1e85]: Total Study Time
            - paragraph [ref=f1e86]: 0 hrs
            - paragraph [ref=f1e87]: This Month
        - generic [ref=f1e88]:
          - generic [ref=f1e89]:
            - generic [ref=f1e90]:
              - heading "Today's Schedule & Tasks" [level=3] [ref=f1e91]
              - generic [ref=f1e92]:
                - link "View All" [ref=f1e93] [cursor=pointer]:
                  - /url: /tasks
                - button "Add Task" [ref=f1e94]
            - list [ref=f1e97]:
              - listitem [ref=f1e98]:
                - checkbox "Mark [DSA] Today block 1792745741590 complete" [ref=f1e99] [cursor=pointer]
                - generic [ref=f1e100]: 11:30 PM
                - generic [ref=f1e101]:
                  - generic [ref=f1e102]: "[DSA] Today block 1792745741590"
                  - generic [ref=f1e103]: 25 mins
                - button "Row actions" [ref=f1e104]
          - generic [ref=f1e109]:
            - generic [ref=f1e110]:
              - heading "Study Time Goal" [level=3] [ref=f1e113]
              - link "Edit Goal" [ref=f1e115] [cursor=pointer]:
                - /url: /settings?tab=preferences
            - generic [ref=f1e116]:
              - generic [ref=f1e120]:
                - generic [ref=f1e121]: 0h 00m
                - generic [ref=f1e122]: of 6 hrs
              - list [ref=f1e123]:
                - listitem [ref=f1e124]:
                  - generic [ref=f1e125]: Study
                  - generic [ref=f1e128]: 0h 00m
                - listitem [ref=f1e129]:
                  - generic [ref=f1e130]: Applications
                  - generic [ref=f1e133]: 0h 00m
                - listitem [ref=f1e134]:
                  - generic [ref=f1e135]: Interview Prep
                  - generic [ref=f1e138]: 0h 00m
                - listitem [ref=f1e139]:
                  - generic [ref=f1e140]: Other
                  - generic [ref=f1e143]: 0h 00m
          - generic [ref=f1e144]:
            - heading "Quick Actions" [level=3] [ref=f1e148]
            - generic [ref=f1e149]:
              - button "Add Company" [ref=f1e150]
              - button "Log Application" [ref=f1e156]
              - button "Add Interview" [ref=f1e161]
              - button "Log Study Time" [ref=f1e168]
              - button "Set Target" [ref=f1e172]
              - button "Add Note" [ref=f1e178]
        - generic [ref=f1e183]:
          - generic [ref=f1e184]:
            - generic [ref=f1e185]:
              - heading "Recent Applications" [level=3] [ref=f1e188]
              - link "View All" [ref=f1e190] [cursor=pointer]:
                - /url: /applications
            - list [ref=f1e191]:
              - listitem [ref=f1e192]:
                - button "U UI Co 1792745641394 SDE Applied" [ref=f1e193]:
                  - generic [ref=f1e194]: U
                  - generic [ref=f1e195]:
                    - generic [ref=f1e196]: UI Co 1792745641394
                    - generic [ref=f1e197]: SDE
                  - generic [ref=f1e198]: Applied
                - button "Row actions" [ref=f1e201]
          - generic [ref=f1e206]:
            - generic [ref=f1e207]:
              - heading "Study Topics Progress" [level=3] [ref=f1e210]
              - link "View All" [ref=f1e212] [cursor=pointer]:
                - /url: /study-plan
            - list [ref=f1e213]:
              - listitem [ref=f1e214]: No active topics.
          - generic [ref=f1e215]:
            - generic [ref=f1e216]:
              - heading "Active Goals" [level=3] [ref=f1e219]
              - link "Edit" [ref=f1e221] [cursor=pointer]:
                - /url: /targets
            - list [ref=f1e222]:
              - listitem [ref=f1e223]: No active goals.
            - generic [ref=f1e224]:
              - generic [ref=f1e225]:
                - heading "Time Distribution (This Week)" [level=3] [ref=f1e226]
                - generic [ref=f1e227]: 0m
              - generic [ref=f1e229]:
                - generic [ref=f1e230]:
                  - text: Study
                  - generic [ref=f1e232]: 0%
                - generic [ref=f1e233]:
                  - text: Applications
                  - generic [ref=f1e235]: 0%
                - generic [ref=f1e236]:
                  - text: Interview Prep
                  - generic [ref=f1e238]: 0%
                - generic [ref=f1e239]:
                  - text: Other
                  - generic [ref=f1e241]: 0%
        - generic [ref=f1e242]:
          - generic [ref=f1e243]:
            - generic [ref=f1e244]:
              - heading "Upcoming Interviews" [level=3] [ref=f1e247]
              - link "View All" [ref=f1e249] [cursor=pointer]:
                - /url: /interviews
            - list [ref=f1e250]:
              - listitem [ref=f1e251]: No upcoming interviews.
          - generic [ref=f1e252]:
            - generic [ref=f1e253]:
              - heading "Application Status" [level=3] [ref=f1e256]
              - link "Analytics" [ref=f1e258] [cursor=pointer]:
                - /url: /analytics
            - generic [ref=f1e260]:
              - generic [ref=f1e261]:
                - application [ref=f1e264]
                - generic:
                  - generic: "1"
                  - generic: Total
              - list [ref=f1e271]:
                - listitem [ref=f1e272]:
                  - generic [ref=f1e273]: Applied
                  - generic [ref=f1e276]: 1 (100%)
                - listitem [ref=f1e277]:
                  - generic [ref=f1e278]: Interview
                  - generic [ref=f1e281]: 0 (0%)
                - listitem [ref=f1e282]:
                  - generic [ref=f1e283]: Selected
                  - generic [ref=f1e286]: 0 (0%)
                - listitem [ref=f1e287]:
                  - generic [ref=f1e288]: Rejected
                  - generic [ref=f1e291]: 0 (0%)
          - generic [ref=f1e292]:
            - generic [ref=f1e293]:
              - heading "Calendar" [level=3] [ref=f1e296]
              - link "View All" [ref=f1e298] [cursor=pointer]:
                - /url: /calendar?date=2026-10-23
            - generic [ref=f1e300]:
              - generic [ref=f1e301]:
                - generic [ref=f1e302]: October 2026
                - generic [ref=f1e303]:
                  - button "Previous month" [ref=f1e304]
                  - button "Next month" [ref=f1e307]
              - generic [ref=f1e310]:
                - generic [ref=f1e311]: Sun
                - generic [ref=f1e312]: Mon
                - generic [ref=f1e313]: Tue
                - generic [ref=f1e314]: Wed
                - generic [ref=f1e315]: Thu
                - generic [ref=f1e316]: Fri
                - generic [ref=f1e317]: Sat
              - generic [ref=f1e318]:
                - button "27" [ref=f1e319]
                - button "28" [ref=f1e320]
                - button "29" [ref=f1e321]
                - button "30" [ref=f1e322]
                - button "1" [ref=f1e323]
                - button "2" [ref=f1e324]
                - button "3" [ref=f1e325]
                - button "4" [ref=f1e326]
                - button "5" [ref=f1e327]
                - button "6" [ref=f1e328]
                - button "7" [ref=f1e329]
                - button "8" [ref=f1e330]
                - button "9" [ref=f1e331]
                - button "10" [ref=f1e332]
                - button "11" [ref=f1e333]
                - button "12" [ref=f1e334]
                - button "13" [ref=f1e335]
                - button "14" [ref=f1e336]
                - button "15" [ref=f1e337]
                - button "16" [ref=f1e338]
                - button "17" [ref=f1e339]
                - button "18" [ref=f1e340]
                - button "19" [ref=f1e341]
                - button "20" [ref=f1e342]
                - button "21" [ref=f1e343]
                - button [ref=f1e344]
                - button [ref=f1e347]
                - button "24" [ref=f1e351]
                - button "25" [ref=f1e352]
                - button "26" [ref=f1e353]
                - button "27" [ref=f1e354]
                - button "28" [ref=f1e355]
                - button "29" [ref=f1e356]
                - button "30" [ref=f1e357]
                - button "31" [ref=f1e358]
          - generic [ref=f1e359]:
            - generic [ref=f1e360]:
              - heading "Recent Activities" [level=3] [ref=f1e363]
              - link "View All" [ref=f1e365] [cursor=pointer]:
                - /url: /analytics?section=activity
            - list [ref=f1e366]:
              - listitem [ref=f1e367]:
                - link "Added task \"[Study] Missed block 1792745741590\" just now" [ref=f1e368] [cursor=pointer]:
                  - /url: /tasks?id=faec2493-5231-494b-83e5-11d2a0e067c1
                  - generic [ref=f1e373]: Added task "[Study] Missed block 1792745741590"
                  - generic [ref=f1e374]: just now
              - listitem [ref=f1e375]:
                - link "Added task \"[DSA] Today block 1792745741590\" just now" [ref=f1e376] [cursor=pointer]:
                  - /url: /tasks?id=289aa617-c6da-46e0-b0a1-81dfac039836
                  - generic [ref=f1e381]: Added task "[DSA] Today block 1792745741590"
                  - generic [ref=f1e382]: just now
              - listitem [ref=f1e383]:
                - link "Applied to UI Co 1792745641394 2 minutes ago" [ref=f1e384] [cursor=pointer]:
                  - /url: /applications?id=3740a6ea-6204-4d33-b937-f24dc70ca517
                  - generic [ref=f1e389]: Applied to UI Co 1792745641394
                  - generic [ref=f1e390]: 2 minutes ago
              - listitem [ref=f1e391]:
                - link "Added new company - UI Co 1792745641394 2 minutes ago" [ref=f1e392] [cursor=pointer]:
                  - /url: /companies?id=7a971849-85d2-4e1a-b617-84259732cf67
                  - generic [ref=f1e398]: Added new company - UI Co 1792745641394
                  - generic [ref=f1e399]: 2 minutes ago
              - listitem [ref=f1e400]:
                - generic [ref=f1e401]:
                  - generic [ref=f1e407]: Deleted company "Acme 1792745635317"
                  - generic [ref=f1e408]: 2 minutes ago
              - listitem [ref=f1e409]:
                - generic [ref=f1e410]:
                  - generic [ref=f1e415]: Deleted application "Acme 1792745635317 - Engineer 1792745635317"
                  - generic [ref=f1e416]: 2 minutes ago
  - region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { seedAuthedPage } from '../helpers/auth';
  3  | import { apiJson } from '../helpers/api';
  4  | import { trackRuntimeErrors } from '../helpers/console';
  5  | 
  6  | const istDate = (offsetDays = 0) =>
  7  |   new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
  8  |     new Date(Date.now() + offsetDays * 86_400_000),
  9  |   );
  10 | 
  11 | test.describe('SMOKE-010 My Schedule', () => {
  12 |   test('sidebar route, timeline actions, missed recovery and routines', async ({ page }) => {
  13 |     const runtime = trackRuntimeErrors(page);
  14 |     await seedAuthedPage(page);
  15 |     const stamp = Date.now();
  16 |     const todayTitle = `[DSA] Today block ${stamp}`;
  17 |     const missedTitle = `[Study] Missed block ${stamp}`;
  18 |     await apiJson(page.request, 'POST', '/api/tasks', { title: todayTitle, dueDate: istDate(), dueTime: '23:30', durationMin: 25, status: 'pending' });
  19 |     await apiJson(page.request, 'POST', '/api/tasks', { title: missedTitle, category: 'study', dueDate: istDate(-1), dueTime: '21:00', durationMin: 60, status: 'pending' });
  20 | 
  21 |     await page.goto('/');
> 22 |     await page.getByRole('link', { name: 'My Schedule' }).first().click();
     |                                                                   ^ Error: locator.click: Test timeout of 90000ms exceeded.
  23 |     await expect(page).toHaveURL(/\/schedule/);
  24 |     await expect(page.getByRole('heading', { name: 'My Schedule' })).toBeVisible();
  25 |     await expect(page.getByText('Study hours completed')).toBeVisible();
  26 | 
  27 |     const row = page.locator('li', { hasText: todayTitle }).first();
  28 |     await expect(row).toBeVisible({ timeout: 15_000 });
  29 |     await row.getByRole('button', { name: /^start$/i }).click();
  30 |     await expect(row.getByText('In Progress')).toBeVisible();
  31 |     await row.getByRole('button', { name: /^complete$/i }).click();
  32 |     await expect(row.getByText('Completed')).toBeVisible();
  33 | 
  34 |     await page.getByRole('tab', { name: /missed & overdue/i }).click();
  35 |     const missed = page.locator('li', { hasText: missedTitle }).first();
  36 |     await expect(missed).toBeVisible();
  37 |     await expect(missed.getByText(/previous misses/i)).toBeVisible();
  38 |     await missed.getByRole('button', { name: /skip with reason/i }).click();
  39 |     await page.getByPlaceholder('e.g. Office ran late').fill('E2E skip');
  40 |     await page.getByRole('button', { name: /^skip task$/i }).click();
  41 |     await expect(page.locator('li', { hasText: missedTitle })).toHaveCount(0);
  42 | 
  43 |     await page.getByRole('tab', { name: /routines/i }).click();
  44 |     await expect(page.getByText('Routine templates')).toBeVisible();
  45 |     const before = await apiJson<{ autoRecover: boolean }>(page.request, 'GET', '/api/schedule/settings');
  46 |     await page.getByRole('switch').first().click();
  47 |     await page.getByRole('button', { name: /save routine/i }).click();
  48 |     await expect(page.getByText('Routine saved')).toBeVisible();
  49 |     const after = await apiJson<{ autoRecover: boolean }>(page.request, 'GET', '/api/schedule/settings');
  50 |     expect(after.autoRecover).toBe(!before.autoRecover);
  51 | 
  52 |     await page.getByRole('tab', { name: /calendar/i }).click();
  53 |     await page.getByRole('tab', { name: 'Month', exact: true }).click();
  54 |     await expect(page.getByRole('button', { name: /tasks, \d+ done/ }).first()).toBeVisible();
  55 | 
  56 |     await page.reload();
  57 |     await expect(page).toHaveURL(/tab=calendar/);
  58 |     runtime.assertClean();
  59 |   });
  60 | });
  61 | 
```