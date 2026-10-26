# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke/salary.spec.ts >> SMOKE-011 Salary Intelligence >> sidebar route, profile, insufficient data, scenarios, practice feedback and mobile layout
- Location: e2e/smoke/salary.spec.ts:16:3

# Error details

```
Test timeout of 90000ms exceeded.
```

```
Error: locator.click: Test timeout of 90000ms exceeded.
Call log:
  - waiting for getByRole('link', { name: 'Salary Intelligence' }).first()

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
            - paragraph [ref=f1e35]: "0"
            - paragraph [ref=f1e36]: No change this week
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
            - paragraph [ref=f1e97]:
              - text: Nothing scheduled today.
              - link "Add a task" [ref=f1e98] [cursor=pointer]:
                - /url: /tasks?new=1
          - generic [ref=f1e99]:
            - generic [ref=f1e100]:
              - heading "Study Time Goal" [level=3] [ref=f1e103]
              - link "Edit Goal" [ref=f1e105] [cursor=pointer]:
                - /url: /settings?tab=preferences
            - generic [ref=f1e106]:
              - generic [ref=f1e110]:
                - generic [ref=f1e111]: 0h 00m
                - generic [ref=f1e112]: of 6 hrs
              - list [ref=f1e113]:
                - listitem [ref=f1e114]:
                  - generic [ref=f1e115]: Study
                  - generic [ref=f1e118]: 0h 00m
                - listitem [ref=f1e119]:
                  - generic [ref=f1e120]: Applications
                  - generic [ref=f1e123]: 0h 00m
                - listitem [ref=f1e124]:
                  - generic [ref=f1e125]: Interview Prep
                  - generic [ref=f1e128]: 0h 00m
                - listitem [ref=f1e129]:
                  - generic [ref=f1e130]: Other
                  - generic [ref=f1e133]: 0h 00m
          - generic [ref=f1e134]:
            - heading "Quick Actions" [level=3] [ref=f1e138]
            - generic [ref=f1e139]:
              - button "Add Company" [ref=f1e140]
              - button "Log Application" [ref=f1e146]
              - button "Add Interview" [ref=f1e151]
              - button "Log Study Time" [ref=f1e158]
              - button "Set Target" [ref=f1e162]
              - button "Add Note" [ref=f1e168]
        - generic [ref=f1e173]:
          - generic [ref=f1e174]:
            - generic [ref=f1e175]:
              - heading "Recent Applications" [level=3] [ref=f1e178]
              - link "View All" [ref=f1e180] [cursor=pointer]:
                - /url: /applications
            - list [ref=f1e181]:
              - listitem [ref=f1e182]: No applications yet.
          - generic [ref=f1e183]:
            - generic [ref=f1e184]:
              - heading "Study Topics Progress" [level=3] [ref=f1e187]
              - link "View All" [ref=f1e189] [cursor=pointer]:
                - /url: /study-plan
            - list [ref=f1e190]:
              - listitem [ref=f1e191]: No active topics.
          - generic [ref=f1e192]:
            - generic [ref=f1e193]:
              - heading "Active Goals" [level=3] [ref=f1e196]
              - link "Edit" [ref=f1e198] [cursor=pointer]:
                - /url: /targets
            - list [ref=f1e199]:
              - listitem [ref=f1e200]: No active goals.
            - generic [ref=f1e201]:
              - generic [ref=f1e202]:
                - heading "Time Distribution (This Week)" [level=3] [ref=f1e203]
                - generic [ref=f1e204]: 0m
              - generic [ref=f1e206]:
                - generic [ref=f1e207]:
                  - text: Study
                  - generic [ref=f1e209]: 0%
                - generic [ref=f1e210]:
                  - text: Applications
                  - generic [ref=f1e212]: 0%
                - generic [ref=f1e213]:
                  - text: Interview Prep
                  - generic [ref=f1e215]: 0%
                - generic [ref=f1e216]:
                  - text: Other
                  - generic [ref=f1e218]: 0%
        - generic [ref=f1e219]:
          - generic [ref=f1e220]:
            - generic [ref=f1e221]:
              - heading "Upcoming Interviews" [level=3] [ref=f1e224]
              - link "View All" [ref=f1e226] [cursor=pointer]:
                - /url: /interviews
            - list [ref=f1e227]:
              - listitem [ref=f1e228]: No upcoming interviews.
          - generic [ref=f1e229]:
            - generic [ref=f1e230]:
              - heading "Application Status" [level=3] [ref=f1e233]
              - link "Analytics" [ref=f1e235] [cursor=pointer]:
                - /url: /analytics
            - generic [ref=f1e237]:
              - generic [ref=f1e238]:
                - application [ref=f1e241]
                - generic:
                  - generic: "0"
                  - generic: Total
              - list [ref=f1e248]:
                - listitem [ref=f1e249]:
                  - generic [ref=f1e250]: Applied
                  - generic [ref=f1e253]: "0"
                - listitem [ref=f1e254]:
                  - generic [ref=f1e255]: Interview
                  - generic [ref=f1e258]: "0"
                - listitem [ref=f1e259]:
                  - generic [ref=f1e260]: Selected
                  - generic [ref=f1e263]: "0"
                - listitem [ref=f1e264]:
                  - generic [ref=f1e265]: Rejected
                  - generic [ref=f1e268]: "0"
          - generic [ref=f1e269]:
            - generic [ref=f1e270]:
              - heading "Calendar" [level=3] [ref=f1e273]
              - link "View All" [ref=f1e275] [cursor=pointer]:
                - /url: /calendar?date=2026-10-23
            - generic [ref=f1e277]:
              - generic [ref=f1e278]:
                - generic [ref=f1e279]: October 2026
                - generic [ref=f1e280]:
                  - button "Previous month" [ref=f1e281]
                  - button "Next month" [ref=f1e284]
              - generic [ref=f1e287]:
                - generic [ref=f1e288]: Sun
                - generic [ref=f1e289]: Mon
                - generic [ref=f1e290]: Tue
                - generic [ref=f1e291]: Wed
                - generic [ref=f1e292]: Thu
                - generic [ref=f1e293]: Fri
                - generic [ref=f1e294]: Sat
              - generic [ref=f1e295]:
                - button "27" [ref=f1e296]
                - button "28" [ref=f1e297]
                - button "29" [ref=f1e298]
                - button "30" [ref=f1e299]
                - button "1" [ref=f1e300]
                - button "2" [ref=f1e301]
                - button "3" [ref=f1e302]
                - button "4" [ref=f1e303]
                - button "5" [ref=f1e304]
                - button "6" [ref=f1e305]
                - button "7" [ref=f1e306]
                - button "8" [ref=f1e307]
                - button "9" [ref=f1e308]
                - button "10" [ref=f1e309]
                - button "11" [ref=f1e310]
                - button "12" [ref=f1e311]
                - button "13" [ref=f1e312]
                - button "14" [ref=f1e313]
                - button "15" [ref=f1e314]
                - button "16" [ref=f1e315]
                - button "17" [ref=f1e316]
                - button "18" [ref=f1e317]
                - button "19" [ref=f1e318]
                - button "20" [ref=f1e319]
                - button "21" [ref=f1e320]
                - button "22" [ref=f1e321]
                - button [ref=f1e322]
                - button "24" [ref=f1e325]
                - button "25" [ref=f1e326]
                - button "26" [ref=f1e327]
                - button "27" [ref=f1e328]
                - button "28" [ref=f1e329]
                - button "29" [ref=f1e330]
                - button "30" [ref=f1e331]
                - button "31" [ref=f1e332]
          - generic [ref=f1e333]:
            - generic [ref=f1e334]:
              - heading "Recent Activities" [level=3] [ref=f1e337]
              - link "View All" [ref=f1e339] [cursor=pointer]:
                - /url: /analytics?section=activity
            - list [ref=f1e340]:
              - listitem [ref=f1e341]:
                - generic [ref=f1e342]:
                  - generic [ref=f1e347]: Deleted self-care record "QA Reading stale 1792745548113"
                  - generic [ref=f1e348]: just now
              - listitem [ref=f1e349]:
                - generic [ref=f1e350]:
                  - generic [ref=f1e355]: Deleted self-care record "QA Reading browser 1792745545210"
                  - generic [ref=f1e356]: 1 minute ago
              - listitem [ref=f1e357]:
                - generic [ref=f1e358]:
                  - generic [ref=f1e363]: Deleted self-care record "QA Reading browser 1792745545210"
                  - generic [ref=f1e364]: 1 minute ago
              - listitem [ref=f1e365]:
                - generic [ref=f1e366]:
                  - generic [ref=f1e371]: Deleted self-care record "QA Reading browser 1792745545210"
                  - generic [ref=f1e372]: 1 minute ago
              - listitem [ref=f1e373]:
                - generic [ref=f1e374]:
                  - generic [ref=f1e379]: Deleted task "<img src=x onerror=alert(1)>QA1792745533203"
                  - generic [ref=f1e380]: 1 minute ago
              - listitem [ref=f1e381]:
                - generic [ref=f1e382]:
                  - generic [ref=f1e387]: Deleted offer "<img src=x onerror=alert(1)>QA1792745533203 — Backend"
                  - generic [ref=f1e388]: 1 minute ago
        - generic [ref=f1e389]:
          - generic [ref=f1e390]:
            - paragraph [ref=f1e391]: Welcome to ProgressStack!
            - paragraph [ref=f1e392]: Start by adding your first application or study topic.
          - generic [ref=f1e393]:
            - link "Add Application" [ref=f1e394] [cursor=pointer]:
              - /url: /applications?new=1
            - link "Add Topic" [ref=f1e396] [cursor=pointer]:
              - /url: /study-plan?new=1
  - region "Notifications alt+T"
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { seedAuthedPage } from '../helpers/auth';
  3   | import { apiJson } from '../helpers/api';
  4   | import { trackRuntimeErrors } from '../helpers/console';
  5   | import { assertNoHorizontalOverflow } from '../helpers/responsive';
  6   | 
  7   | const istDate = (offsetDays = 0) =>
  8   |   new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
  9   |     new Date(Date.now() + offsetDays * 86_400_000),
  10  |   );
  11  | 
  12  | // Fixtures belong to the local e2e account only and are labelled so they are never mistaken for market data.
  13  | const FIXTURE_ROLE = 'E2E fixture backend role';
  14  | 
  15  | test.describe('SMOKE-011 Salary Intelligence', () => {
  16  |   test('sidebar route, profile, insufficient data, scenarios, practice feedback and mobile layout', async ({ page }) => {
  17  |     const runtime = trackRuntimeErrors(page);
  18  |     await seedAuthedPage(page);
  19  | 
  20  |     const existing = await apiJson<{ items: { id: string; role: string }[] }>(page.request, 'GET', '/api/salary/benchmarks?limit=200');
  21  |     for (const b of existing.items.filter((x) => x.role === FIXTURE_ROLE)) await apiJson(page.request, 'DELETE', `/api/salary/benchmarks/${b.id}`);
  22  | 
  23  |     await page.goto('/');
> 24  |     await page.getByRole('link', { name: 'Salary Intelligence' }).first().click();
      |                                                                           ^ Error: locator.click: Test timeout of 90000ms exceeded.
  25  |     await expect(page).toHaveURL(/\/salary-intelligence/);
  26  |     await expect(page.getByRole('heading', { name: 'Salary Intelligence' })).toBeVisible();
  27  |     for (const label of ['Current CTC', 'Target CTC', 'Potential increase', 'Market benchmark range', 'Active offers', 'Negotiation readiness']) {
  28  |       await expect(page.getByTestId(/salary-card-/).filter({ hasText: label })).toBeVisible();
  29  |     }
  30  | 
  31  |     // Equity-inclusive packages are never seeded here, so this comparison must report missing evidence.
  32  |     await page.getByLabel('Salary type').selectOption('total_comp');
  33  |     await expect(page).toHaveURL(/type=total_comp/);
  34  |     await expect(page.getByTestId('salary-card-market')).toContainText('Insufficient data');
  35  |     await expect(page.getByText('Insufficient market data')).toBeVisible();
  36  | 
  37  |     // Invalid profile input is rejected by the API.
  38  |     const bad = await page.request.fetch('/api/salary/profile', { method: 'PUT', data: { currentCtc: 550000, fixedAnnual: 700000 }, headers: { 'Content-Type': 'application/json' } });
  39  |     expect(bad.status()).toBe(400);
  40  | 
  41  |     await page.getByRole('tab', { name: /my profile/i }).click();
  42  |     const form = page.locator('#salary-profile');
  43  |     await form.locator('[name="currentCtc"]').fill('5.5');
  44  |     await form.locator('[name="fixedAnnual"]').fill('5');
  45  |     await form.locator('[name="targetCtc"]').fill('9');
  46  |     await form.locator('[name="experienceYears"]').fill('3');
  47  |     await form.getByLabel('I confirm these values are accurate').check();
  48  |     await page.getByRole('button', { name: 'Save profile' }).click();
  49  |     await expect(page.getByText('Profile saved and confirmed')).toBeVisible();
  50  |     const saved = await apiJson<{ profile: { currentCtc: number; fixedAnnual: number; confirmed: boolean } }>(page.request, 'GET', '/api/salary/profile');
  51  |     expect(saved.profile).toMatchObject({ currentCtc: 550_000, fixedAnnual: 500_000, confirmed: true });
  52  | 
  53  |     for (const [min, mid, max] of [
  54  |       [700_000, 900_000, 1_100_000],
  55  |       [800_000, 1_000_000, 1_200_000],
  56  |     ]) {
  57  |       await apiJson(page.request, 'POST', '/api/salary/benchmarks', {
  58  |         source: 'recruiter',
  59  |         retrievedDate: istDate(-1),
  60  |         salaryType: 'fixed',
  61  |         role: FIXTURE_ROLE,
  62  |         location: 'Hyderabad',
  63  |         experienceMin: 2,
  64  |         experienceMax: 5,
  65  |         minAnnual: min,
  66  |         medianAnnual: mid,
  67  |         maxAnnual: max,
  68  |         confidence: 'low',
  69  |         limitations: 'Automated test fixture, not real market data',
  70  |       });
  71  |     }
  72  |     await page.getByRole('tab', { name: 'Overview' }).click();
  73  |     await page.getByLabel('Salary type').selectOption('fixed');
  74  |     await expect(page).toHaveURL(/type=fixed/);
  75  |     await expect(page).toHaveURL(/tab=overview/);
  76  |     // Fixed-pay comparisons measure change against fixed pay (₹5 LPA), not CTC.
  77  |     await expect(page.getByTestId('salary-card-current')).toContainText('Current fixed pay');
  78  |     await expect(page.getByTestId('salary-card-current')).toContainText('₹5 LPA');
  79  |     await expect(page.getByTestId('salary-card-target')).toContainText('Target fixed pay');
  80  |     await expect(page.getByTestId('salary-card-target')).toContainText('₹9.5 LPA');
  81  |     await expect(page.getByTestId('salary-card-increase')).toContainText('+₹4.5 LPA');
  82  |     await expect(page.getByTestId('salary-card-increase')).toContainText('+90% vs current');
  83  |     await expect(page.getByTestId('scenario-target')).toContainText('₹9.5 LPA');
  84  |     await expect(page.getByTestId('scenario-target')).toContainText('+90%');
  85  |     // The calculator uses CTC: (9 − 5.5) / 5.5.
  86  |     await expect(page.getByTestId('calc-pct')).toContainText('+63.64%');
  87  | 
  88  |     await page.getByRole('tab', { name: /hr negotiation practice/i }).click();
  89  |     await page.getByRole('button', { name: /your expected increment is too high/i }).click();
  90  |     await expect(page.getByTestId('hr-question')).toHaveText('Your current salary is ₹5.5 LPA. Why are you expecting ₹9 LPA? That\'s a 63.64% hike.');
  91  |     await page.getByLabel('Track in Weak Points').click();
  92  |     await page.getByLabel('Your answer').fill(
  93  |       'Thank you for asking. Based on my three years building Node.js backend services and current market research for similar roles in Hyderabad, I am looking for a fixed salary in the range of 9 to 10 LPA. I am open to discussing the complete package.',
  94  |     );
  95  |     await page.getByRole('button', { name: 'Get feedback' }).click();
  96  |     await expect(page.getByText('A stronger response')).toBeVisible();
  97  |     await page.getByRole('button', { name: 'Explain in Hindi' }).click();
  98  |     await expect(page.locator('p[lang="hi"]')).toBeVisible();
  99  |     await page.getByRole('button', { name: /try again/i }).click();
  100 |     await expect(page.getByLabel('Your answer')).toBeEditable();
  101 |     await expect(page.getByText('A stronger response')).toHaveCount(0);
  102 | 
  103 |     await page.getByRole('tab', { name: /growth roadmap/i }).click();
  104 |     await expect(page.getByText('Career growth roadmap')).toBeVisible();
  105 |     await expect(page.getByText(/does not guarantee a higher offer/)).toBeVisible();
  106 | 
  107 |     await page.setViewportSize({ width: 390, height: 844 });
  108 |     await page.goto('/salary-intelligence?tab=overview&type=fixed');
  109 |     await expect(page.getByRole('heading', { name: 'Salary Intelligence' })).toBeVisible();
  110 |     await expect(page.getByTestId('scenario-target')).toBeVisible();
  111 |     await assertNoHorizontalOverflow(page);
  112 |     runtime.assertClean();
  113 |   });
  114 | 
  115 |   test('every tab fits without horizontal overflow from desktop to small phones', async ({ page }, testInfo) => {
  116 |     test.setTimeout(180_000);
  117 |     const runtime = trackRuntimeErrors(page);
  118 |     await seedAuthedPage(page);
  119 |     const tabs = ['overview', 'profile', 'market', 'practice', 'offers', 'roadmap'];
  120 |     for (const vp of [
  121 |       { width: 1440, height: 900 },
  122 |       { width: 1024, height: 768 },
  123 |       { width: 768, height: 1024 },
  124 |       { width: 390, height: 844 },
```