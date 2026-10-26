# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke/complete-chart-audit.spec.ts >> populated report charts and tooltip at 390
- Location: e2e/smoke/complete-chart-audit.spec.ts:6:35

# Error details

```
Test timeout of 90000ms exceeded.
```

```
Error: locator.hover: Test timeout of 90000ms exceeded.
Call log:
  - waiting for locator('.report-donut .recharts-sector').first()
    - locator resolved to <path cx="168" cy="105" opacity="1" name="Study" stroke="#fff" tabindex="-1" fill="#635BFF" color="#635BFF" class="recharts-sector" data-recharts-item-index="0" data-recharts-item-id="recharts-pie-_r_i_" d="M 258,105↵    A 90,90,0,↵    1,0,↵    120.6211,181.5195↵  L 135.3612,157.7135↵            A 62,62,0,↵            1,1,↵            230,105 Z"></path>
  - attempting hover action
    2 × waiting for element to be visible and stable
      - element is visible and stable
      - scrolling into view if needed
      - done scrolling
      - <svg cx="50%" cy="50%" width="336" tabindex="0" height="210" role="application" viewBox="0 0 336 210" class="recharts-surface">…</svg> intercepts pointer events
    - retrying hover action
    - waiting 20ms
    2 × waiting for element to be visible and stable
      - element is visible and stable
      - scrolling into view if needed
      - done scrolling
      - <svg cx="50%" cy="50%" width="336" tabindex="0" height="210" role="application" viewBox="0 0 336 210" class="recharts-surface">…</svg> intercepts pointer events
    - retrying hover action
      - waiting 100ms
    168 × waiting for element to be visible and stable
        - element is visible and stable
        - scrolling into view if needed
        - done scrolling
        - <svg cx="50%" cy="50%" width="336" tabindex="0" height="210" role="application" viewBox="0 0 336 210" class="recharts-surface">…</svg> intercepts pointer events
      - retrying hover action
        - waiting 500ms
    - waiting for element to be visible and stable

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - generic [ref=e4]:
      - banner [ref=e5]:
        - button "Open menu" [ref=e6]
        - button "Search" [ref=e8]
        - generic [ref=e12]:
          - button "Notifications" [ref=e13]
          - button "Account menu" [ref=e17]:
            - generic [ref=e18]: E
      - main [ref=e19]:
        - generic [ref=e21]:
          - generic [ref=e27]:
            - heading "Reports & Analytics" [level=1] [ref=e28]
            - paragraph [ref=e29]: Track your progress. Find patterns in your recorded health, habits and learning.
          - generic [ref=e30]:
            - generic [ref=e31]:
              - text: Report period
              - combobox "Report period" [ref=e32]:
                - option "Today"
                - option "Last 7 days"
                - option "Last 30 days"
                - option "This month"
                - option "Last 3 months"
                - option "This year"
                - option "Custom" [selected]
            - generic [ref=e33]:
              - text: From
              - textbox "Report start date" [ref=e34]: 2026-10-17
            - generic [ref=e35]:
              - text: Through
              - textbox "Report end date" [ref=e36]: 2026-10-23
            - button "Reset range" [ref=e37]
            - button "Export CSV" [ref=e38]
          - navigation "Report categories" [ref=e42]:
            - button "Overview" [pressed] [ref=e43]
            - button "Health" [ref=e44]
            - button "Fitness" [ref=e45]
            - button "Habits" [ref=e46]
            - button "Sleep" [ref=e47]
            - button "Nutrition" [ref=e48]
            - button "Appointments" [ref=e49]
            - button "Study" [ref=e50]
            - link "Productivity ↗" [ref=e51] [cursor=pointer]:
              - /url: /analytics?from=2026-10-17&to=2026-10-23
            - link "Financial ↗" [ref=e52] [cursor=pointer]:
              - /url: /salary-intelligence
            - button "Custom" [ref=e53]
          - paragraph [ref=e54]: 2026-10-17 — 2026-10-23 · Asia/Riyadh · Inclusive dates
          - generic [ref=e55]:
            - article [ref=e56]:
              - generic [ref=e61]:
                - generic [ref=e62]: Clinical health score
                - strong [ref=e63]: Unavailable
                - generic [ref=e64]: No clinical score is calculated
            - article [ref=e65]:
              - generic [ref=e69]:
                - generic [ref=e70]: Active habits
                - strong [ref=e71]: 0 habits
                - generic [ref=e72]: Current library
            - article [ref=e73]:
              - generic [ref=e81]:
                - generic [ref=e82]: Workout days
                - strong [ref=e83]: 7 days
                - generic [ref=e84]: Selected range
            - article [ref=e85]:
              - generic [ref=e89]:
                - generic [ref=e90]: Average sleep
                - strong [ref=e91]: Unavailable
                - generic [ref=e92]: Selected range
            - article [ref=e93]:
              - generic [ref=e97]:
                - generic [ref=e98]: Appointments
                - strong [ref=e99]: 0 visits
                - generic [ref=e100]: Selected range
            - article [ref=e101]:
              - generic [ref=e105]:
                - generic [ref=e106]: Study duration
                - strong [ref=e107]: 5h 15m
                - generic [ref=e108]: Selected range
            - article [ref=e109]:
              - generic [ref=e113]:
                - generic [ref=e114]: Reading pages
                - strong [ref=e115]: 0 pages
                - generic [ref=e116]: Selected range
            - article [ref=e117]:
              - generic [ref=e122]:
                - generic [ref=e123]: Recorded adherence
                - strong [ref=e124]: Unavailable
                - generic [ref=e125]: Taken / completed, skipped and past planned doses
          - generic [ref=e126]:
            - generic [ref=e127]:
              - generic [ref=e128]:
                - heading "Activity Trend" [level=2] [ref=e129]
                - generic [ref=e130]: Recorded minutes
              - img "Study (min), Fitness (min), Reading (min)" [ref=e131]:
                - generic [ref=e133]:
                  - list [ref=e135]:
                    - listitem [ref=e136]:
                      - img "Fitness legend icon" [ref=e137]
                      - text: Fitness
                    - listitem [ref=e139]:
                      - img "Reading legend icon" [ref=e140]
                      - text: Reading
                    - listitem [ref=e142]:
                      - img "Study legend icon" [ref=e143]
                      - text: Study
                  - application [ref=e145]:
                    - generic [ref=e189]:
                      - generic [ref=e190]:
                        - generic [ref=e191]: 10-17
                        - generic [ref=e193]: 10-19
                        - generic [ref=e195]: 10-21
                        - generic [ref=e197]: 10-23
                      - generic [ref=e199]:
                        - generic [ref=e200]: "0"
                        - generic [ref=e202]: "15"
                        - generic [ref=e204]: "30"
                        - generic [ref=e206]: "45"
                        - generic [ref=e208]: "60"
                      - generic [ref=e210]: min
            - generic [ref=e211]:
              - heading "Habits Completion" [level=2] [ref=e213]
              - img "Completed habit occurrences by category" [ref=e214]:
                - generic [ref=e216]:
                  - list [ref=e218]:
                    - listitem [ref=e219]:
                      - img "Custom legend icon" [ref=e220]
                      - text: Custom
                    - listitem [ref=e222]:
                      - img "Fitness legend icon" [ref=e223]
                      - text: Fitness
                    - listitem [ref=e225]:
                      - img "Health legend icon" [ref=e226]
                      - text: Health
                    - listitem [ref=e228]:
                      - img "Learning legend icon" [ref=e229]
                      - text: Learning
                    - listitem [ref=e231]:
                      - img "Personal legend icon" [ref=e232]
                      - text: Personal
                    - listitem [ref=e234]:
                      - img "Productivity legend icon" [ref=e235]
                      - text: Productivity
                  - application [ref=e237]:
                    - generic [ref=e249]:
                      - generic [ref=e250]:
                        - generic [ref=e251]: 10-17
                        - generic [ref=e253]: 10-19
                        - generic [ref=e255]: 10-21
                        - generic [ref=e257]: 10-23
                      - generic [ref=e259]:
                        - generic [ref=e260]: "0"
                        - generic [ref=e262]: "1"
                        - generic [ref=e264]: "2"
                        - generic [ref=e266]: "3"
                        - generic [ref=e268]: "4"
                - text: Completed occurrences by category; misses are listed separately.
            - generic [ref=e270]:
              - heading "Sleep Analysis" [level=2] [ref=e272]
              - paragraph [ref=e273]: No recorded measurements in this range.
            - generic [ref=e274]:
              - heading "Health Metrics" [level=2] [ref=e276]
              - generic [ref=e277]:
                - generic [ref=e278]:
                  - text: Systolic
                  - strong [ref=e279]: Unavailable
                - generic [ref=e280]:
                  - text: Diastolic
                  - strong [ref=e281]: Unavailable
                - generic [ref=e282]:
                  - text: Heart rate
                  - strong [ref=e283]: Unavailable
                - generic [ref=e284]:
                  - text: Weight
                  - strong [ref=e285]: Unavailable
              - paragraph [ref=e286]: No recorded measurements in this range.
            - generic [ref=e287]:
              - heading "Top Insights" [level=2] [ref=e289]
              - list [ref=e290]:
                - listitem [ref=e291]:
                  - generic [ref=e292]: ↗
                  - text: 0 of 0 scheduled habit occurrences completed (0 missed).
                - listitem [ref=e293]:
                  - generic [ref=e294]: ↗
                  - text: No sleep recorded in this range.
                - listitem [ref=e295]:
                  - generic [ref=e296]: ↗
                  - text: 7 workout days; 161 recorded minutes.
                - listitem [ref=e297]:
                  - generic [ref=e298]: ↗
                  - text: 315 canonical study minutes.
                - listitem [ref=e299]:
                  - generic [ref=e300]: ↗
                  - text: 0.80 L average daily water.
                - listitem [ref=e301]:
                  - generic [ref=e302]: ↗
                  - text: 0 reading pages recorded.
            - generic [ref=e303]:
              - heading "Category Breakdown" [level=2] [ref=e305]
              - generic [ref=e306]:
                - application [ref=e309]
                - generic:
                  - strong: 7h 56m
                  - generic: Canonical active time
              - list [ref=e319]:
                - listitem [ref=e320]:
                  - button "Study 66% 5h 15m" [ref=e321]:
                    - text: Study
                    - generic [ref=e323]: 66%
                    - generic [ref=e324]: 5h 15m
                - listitem [ref=e325]:
                  - button "Fitness 34% 2h 41m" [ref=e326]:
                    - text: Fitness
                    - generic [ref=e328]: 34%
                    - generic [ref=e329]: 2h 41m
              - group [ref=e330]:
                - generic "How time is counted" [ref=e331]
          - paragraph [ref=e332]: Only persisted records are reported. Unavailable means no supported value was recorded. CSV contains source-qualified records, units and the selected timezone; PDF export is not currently supported.
    - region "Notifications alt+T"
  - generic [aria-hidden] [ref=e333]: "0"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { buildCareReport, type CareEntry } from '@progressstack/shared';
  3  | const dates=['2026-10-17','2026-10-18','2026-10-19','2026-10-20','2026-10-21','2026-10-22','2026-10-23'];
  4  | const rows=dates.flatMap((date,i)=>[{id:'water-'+i,module:'water',kind:'log',title:'Synthetic audit hydration',date,time:'10:00',amount:500+i*100,status:'completed',details:{}},{id:'gym-'+i,module:'fitness',kind:'log',title:'Synthetic audit workout',date,time:'12:00',amount:20+i,status:'completed',details:{}}] as CareEntry[]);
  5  | const report=buildCareReport({from:dates[0],to:dates[6],today:dates[6],timezone:'Asia/Riyadh',entries:rows,logs:dates.map((date,i)=>({id:'study-'+i,date,minutes:30+i*5,category:'study',topic:'Synthetic audit topic'})),goals:[],topics:[],now:1});
  6  | for(const width of [320,390,1440])test(`populated report charts and tooltip at ${width}`,async({page})=>{
  7  |  await page.setViewportSize({width,height:700});await page.route('**/api/self-care/reports?**',r=>r.fulfill({json:report}));await page.goto('/self-care/reports?period=Custom&from=2026-10-17&to=2026-10-23');await expect(page.locator('.report-kpis')).toBeVisible();
  8  |  const charts=page.locator('.recharts-wrapper');expect(await charts.count()).toBeGreaterThan(0);
  9  |  for(let i=0;i<await charts.count();i++){const chart=charts.nth(i);await chart.scrollIntoViewIfNeeded();const box=await chart.boundingBox();expect(box?.width).toBeGreaterThan(0);expect(box?.height).toBeGreaterThan(0);expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width+1);}
> 10 |  const pie=page.locator('.report-donut .recharts-sector').first();await pie.scrollIntoViewIfNeeded();await pie.hover();await expect(page.locator('.report-donut .recharts-tooltip-wrapper')).toBeVisible();await page.screenshot({path:`../../docs/qa/evidence/complete-audit/chart-tooltip-${width}.png`});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
     |                                                                                                                ^ Error: locator.hover: Test timeout of 90000ms exceeded.
  11 | });
  12 | 
```