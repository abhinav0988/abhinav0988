# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke/complete-chart-audit.spec.ts >> populated report charts and tooltip at 1440
- Location: e2e/smoke/complete-chart-audit.spec.ts:6:35

# Error details

```
Test timeout of 90000ms exceeded.
```

```
Error: locator.hover: Test timeout of 90000ms exceeded.
Call log:
  - waiting for locator('.report-donut .recharts-sector').first()
    - locator resolved to <path cx="196" cy="105" opacity="1" name="Study" stroke="#fff" tabindex="-1" fill="#635BFF" color="#635BFF" class="recharts-sector" data-recharts-item-index="0" data-recharts-item-id="recharts-pie-_r_l_" d="M 286,105↵    A 90,90,0,↵    1,0,↵    148.6211,181.5195↵  L 163.3612,157.7135↵            A 62,62,0,↵            1,1,↵            258,105 Z"></path>
  - attempting hover action
    2 × waiting for element to be visible and stable
      - element is visible and stable
      - scrolling into view if needed
      - done scrolling
      - <svg cx="50%" cy="50%" width="392" tabindex="0" height="210" role="application" viewBox="0 0 392 210" class="recharts-surface">…</svg> intercepts pointer events
    - retrying hover action
    - waiting 20ms
    2 × waiting for element to be visible and stable
      - element is visible and stable
      - scrolling into view if needed
      - done scrolling
      - <svg cx="50%" cy="50%" width="392" tabindex="0" height="210" role="application" viewBox="0 0 392 210" class="recharts-surface">…</svg> intercepts pointer events
    - retrying hover action
      - waiting 100ms
    171 × waiting for element to be visible and stable
        - element is visible and stable
        - scrolling into view if needed
        - done scrolling
        - <svg cx="50%" cy="50%" width="392" tabindex="0" height="210" role="application" viewBox="0 0 392 210" class="recharts-surface">…</svg> intercepts pointer events
      - retrying hover action
        - waiting 500ms

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - generic [ref=e3]:
      - complementary [ref=e5]:
        - link "ProgressStack" [ref=e7] [cursor=pointer]:
          - /url: /
        - navigation [ref=e13]:
          - link "Dashboard" [ref=e14] [cursor=pointer]:
            - /url: /
          - link "Companies" [ref=e20] [cursor=pointer]:
            - /url: /companies
          - link "Applications" [ref=e25] [cursor=pointer]:
            - /url: /applications
          - link "Interviews" [ref=e29] [cursor=pointer]:
            - /url: /interviews
          - link "Salary Intelligence" [ref=e35] [cursor=pointer]:
            - /url: /salary-intelligence
          - link "Study Plan" [ref=e39] [cursor=pointer]:
            - /url: /study-plan
          - link "Daily Log" [ref=e43] [cursor=pointer]:
            - /url: /daily-log
          - link "Targets" [ref=e48] [cursor=pointer]:
            - /url: /targets
          - link "My Schedule" [ref=e53] [cursor=pointer]:
            - /url: /schedule
          - link "Tasks" [ref=e56] [cursor=pointer]:
            - /url: /tasks
          - link "Analytics" [ref=e60] [cursor=pointer]:
            - /url: /analytics
          - link "Calendar" [ref=e63] [cursor=pointer]:
            - /url: /calendar
          - link "Notes" [ref=e66] [cursor=pointer]:
            - /url: /notes
          - link "Resources" [ref=e70] [cursor=pointer]:
            - /url: /resources
          - button "Dev Journal" [ref=e73]
          - button "Self-Care" [expanded] [ref=e76]
          - generic [ref=e79]:
            - link "Overview" [ref=e80] [cursor=pointer]:
              - /url: /self-care
            - link "Medicine" [ref=e83] [cursor=pointer]:
              - /url: /self-care/medicine
            - link "Water" [ref=e87] [cursor=pointer]:
              - /url: /self-care/water
            - link "Food" [ref=e91] [cursor=pointer]:
              - /url: /self-care/food
            - link "Gym & Fitness" [ref=e95] [cursor=pointer]:
              - /url: /self-care/fitness
            - link "Skincare" [ref=e102] [cursor=pointer]:
              - /url: /self-care/skincare
            - link "Sleep" [ref=e106] [cursor=pointer]:
              - /url: /self-care/sleep
            - link "Reading" [ref=e109] [cursor=pointer]:
              - /url: /self-care/reading
            - link "Study" [ref=e112] [cursor=pointer]:
              - /url: /self-care/study
            - link "Health Records" [ref=e116] [cursor=pointer]:
              - /url: /self-care/health
            - link "Appointments" [ref=e120] [cursor=pointer]:
              - /url: /self-care/appointments
            - link "Habits & Reminders" [ref=e123] [cursor=pointer]:
              - /url: /self-care/habits
            - link "Reports" [ref=e127] [cursor=pointer]:
              - /url: /self-care/reports
        - link "E" [ref=e131] [cursor=pointer]:
          - /url: /settings
      - generic [ref=e133]:
        - banner [ref=e134]:
          - button "Search" [ref=e135]:
            - generic [ref=e139]: Search companies, topics, notes...
          - generic [ref=e140]:
            - generic [ref=e141]: Fri, 23 Oct 2026
            - button "Notifications" [ref=e144]
            - button "Account menu" [ref=e148]:
              - generic [ref=e149]: E
              - generic [ref=e150]: E2E
        - main [ref=e153]:
          - generic [ref=e155]:
            - generic [ref=e161]:
              - heading "Reports & Analytics" [level=1] [ref=e162]
              - paragraph [ref=e163]: Track your progress. Find patterns in your recorded health, habits and learning.
            - generic [ref=e164]:
              - generic [ref=e165]:
                - text: Report period
                - combobox "Report period" [ref=e166]:
                  - option "Today"
                  - option "Last 7 days"
                  - option "Last 30 days"
                  - option "This month"
                  - option "Last 3 months"
                  - option "This year"
                  - option "Custom" [selected]
              - generic [ref=e167]:
                - text: From
                - textbox "Report start date" [ref=e168]: 2026-10-17
              - generic [ref=e169]:
                - text: Through
                - textbox "Report end date" [ref=e170]: 2026-10-23
              - button "Reset range" [ref=e171]
              - button "Export CSV" [ref=e172]
            - navigation "Report categories" [ref=e176]:
              - button "Overview" [pressed] [ref=e177]
              - button "Health" [ref=e178]
              - button "Fitness" [ref=e179]
              - button "Habits" [ref=e180]
              - button "Sleep" [ref=e181]
              - button "Nutrition" [ref=e182]
              - button "Appointments" [ref=e183]
              - button "Study" [ref=e184]
              - link "Productivity ↗" [ref=e185] [cursor=pointer]:
                - /url: /analytics?from=2026-10-17&to=2026-10-23
              - link "Financial ↗" [ref=e186] [cursor=pointer]:
                - /url: /salary-intelligence
              - button "Custom" [ref=e187]
            - paragraph [ref=e188]: 2026-10-17 — 2026-10-23 · Asia/Riyadh · Inclusive dates
            - generic [ref=e189]:
              - article [ref=e190]:
                - generic [ref=e195]:
                  - generic [ref=e196]: Clinical health score
                  - strong [ref=e197]: Unavailable
                  - generic [ref=e198]: No clinical score is calculated
              - article [ref=e199]:
                - generic [ref=e203]:
                  - generic [ref=e204]: Active habits
                  - strong [ref=e205]: 0 habits
                  - generic [ref=e206]: Current library
              - article [ref=e207]:
                - generic [ref=e215]:
                  - generic [ref=e216]: Workout days
                  - strong [ref=e217]: 7 days
                  - generic [ref=e218]: Selected range
              - article [ref=e219]:
                - generic [ref=e223]:
                  - generic [ref=e224]: Average sleep
                  - strong [ref=e225]: Unavailable
                  - generic [ref=e226]: Selected range
              - article [ref=e227]:
                - generic [ref=e231]:
                  - generic [ref=e232]: Appointments
                  - strong [ref=e233]: 0 visits
                  - generic [ref=e234]: Selected range
              - article [ref=e235]:
                - generic [ref=e239]:
                  - generic [ref=e240]: Study duration
                  - strong [ref=e241]: 5h 15m
                  - generic [ref=e242]: Selected range
              - article [ref=e243]:
                - generic [ref=e247]:
                  - generic [ref=e248]: Reading pages
                  - strong [ref=e249]: 0 pages
                  - generic [ref=e250]: Selected range
              - article [ref=e251]:
                - generic [ref=e256]:
                  - generic [ref=e257]: Recorded adherence
                  - strong [ref=e258]: Unavailable
                  - generic [ref=e259]: Taken / completed, skipped and past planned doses
            - generic [ref=e260]:
              - generic [ref=e261]:
                - generic [ref=e262]:
                  - heading "Activity Trend" [level=2] [ref=e263]
                  - generic [ref=e264]: Recorded minutes
                - img "Study (min), Fitness (min), Reading (min)" [ref=e265]:
                  - generic [ref=e267]:
                    - list [ref=e269]:
                      - listitem [ref=e270]:
                        - img "Fitness legend icon" [ref=e271]
                        - text: Fitness
                      - listitem [ref=e273]:
                        - img "Reading legend icon" [ref=e274]
                        - text: Reading
                      - listitem [ref=e276]:
                        - img "Study legend icon" [ref=e277]
                        - text: Study
                    - application [ref=e279]:
                      - generic [ref=e323]:
                        - generic [ref=e324]:
                          - generic [ref=e325]: 10-17
                          - generic [ref=e327]: 10-19
                          - generic [ref=e329]: 10-21
                          - generic [ref=e331]: 10-23
                        - generic [ref=e333]:
                          - generic [ref=e334]: "0"
                          - generic [ref=e336]: "15"
                          - generic [ref=e338]: "30"
                          - generic [ref=e340]: "45"
                          - generic [ref=e342]: "60"
                        - generic [ref=e344]: min
              - generic [ref=e345]:
                - heading "Habits Completion" [level=2] [ref=e347]
                - img "Completed habit occurrences by category" [ref=e348]:
                  - generic [ref=e350]:
                    - list [ref=e352]:
                      - listitem [ref=e353]:
                        - img "Custom legend icon" [ref=e354]
                        - text: Custom
                      - listitem [ref=e356]:
                        - img "Fitness legend icon" [ref=e357]
                        - text: Fitness
                      - listitem [ref=e359]:
                        - img "Health legend icon" [ref=e360]
                        - text: Health
                      - listitem [ref=e362]:
                        - img "Learning legend icon" [ref=e363]
                        - text: Learning
                      - listitem [ref=e365]:
                        - img "Personal legend icon" [ref=e366]
                        - text: Personal
                      - listitem [ref=e368]:
                        - img "Productivity legend icon" [ref=e369]
                        - text: Productivity
                    - application [ref=e371]:
                      - generic [ref=e383]:
                        - generic [ref=e384]:
                          - generic [ref=e385]: 10-17
                          - generic [ref=e387]: 10-19
                          - generic [ref=e389]: 10-21
                          - generic [ref=e391]: 10-23
                        - generic [ref=e393]:
                          - generic [ref=e394]: "0"
                          - generic [ref=e396]: "1"
                          - generic [ref=e398]: "2"
                          - generic [ref=e400]: "4"
                  - text: Completed occurrences by category; misses are listed separately.
              - generic [ref=e402]:
                - heading "Sleep Analysis" [level=2] [ref=e404]
                - paragraph [ref=e405]: No recorded measurements in this range.
              - generic [ref=e406]:
                - heading "Health Metrics" [level=2] [ref=e408]
                - generic [ref=e409]:
                  - generic [ref=e410]:
                    - text: Systolic
                    - strong [ref=e411]: Unavailable
                  - generic [ref=e412]:
                    - text: Diastolic
                    - strong [ref=e413]: Unavailable
                  - generic [ref=e414]:
                    - text: Heart rate
                    - strong [ref=e415]: Unavailable
                  - generic [ref=e416]:
                    - text: Weight
                    - strong [ref=e417]: Unavailable
                - paragraph [ref=e418]: No recorded measurements in this range.
              - generic [ref=e419]:
                - heading "Top Insights" [level=2] [ref=e421]
                - list [ref=e422]:
                  - listitem [ref=e423]:
                    - generic [ref=e424]: ↗
                    - text: 0 of 0 scheduled habit occurrences completed (0 missed).
                  - listitem [ref=e425]:
                    - generic [ref=e426]: ↗
                    - text: No sleep recorded in this range.
                  - listitem [ref=e427]:
                    - generic [ref=e428]: ↗
                    - text: 7 workout days; 161 recorded minutes.
                  - listitem [ref=e429]:
                    - generic [ref=e430]: ↗
                    - text: 315 canonical study minutes.
                  - listitem [ref=e431]:
                    - generic [ref=e432]: ↗
                    - text: 0.80 L average daily water.
                  - listitem [ref=e433]:
                    - generic [ref=e434]: ↗
                    - text: 0 reading pages recorded.
              - generic [ref=e435]:
                - heading "Category Breakdown" [level=2] [ref=e437]
                - generic [ref=e438]:
                  - application [ref=e441]
                  - generic:
                    - strong: 7h 56m
                    - generic: Canonical active time
                - list [ref=e451]:
                  - listitem [ref=e452]:
                    - button "Study 66% 5h 15m" [ref=e453]:
                      - text: Study
                      - generic [ref=e455]: 66%
                      - generic [ref=e456]: 5h 15m
                  - listitem [ref=e457]:
                    - button "Fitness 34% 2h 41m" [ref=e458]:
                      - text: Fitness
                      - generic [ref=e460]: 34%
                      - generic [ref=e461]: 2h 41m
                - group [ref=e462]:
                  - generic "How time is counted" [ref=e463]
            - paragraph [ref=e464]: Only persisted records are reported. Unavailable means no supported value was recorded. CSV contains source-qualified records, units and the selected timezone; PDF export is not currently supported.
    - region "Notifications alt+T"
  - generic [aria-hidden] [ref=e465]: "0"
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