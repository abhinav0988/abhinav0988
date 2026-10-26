import {test,expect} from '@playwright/test';
import {buildCareReport,type CareEntry} from '@progressstack/shared';
const row={id:'water-report',module:'water',kind:'log',title:'Synthetic Water',date:'2026-10-20',time:'10:00',amount:1750,status:'completed',details:{}} as CareEntry;
const report=buildCareReport({from:'2026-10-16',to:'2026-10-22',today:'2026-10-22',timezone:'Asia/Riyadh',entries:[row],logs:[{id:'canonical-study',date:'2026-10-20',minutes:90,category:'study',topic:'Systems'}],goals:[],topics:[],now:1});
test('Reports uses dedicated categories, valid range controls and real CSV source rows',async({page})=>{
 await page.route('**/api/self-care/reports?**',r=>r.fulfill({json:report}));
 await page.goto('/self-care/reports?period=Custom&from=2026-10-16&to=2026-10-22');
 await expect(page.getByTestId('report-metric-study')).toContainText('1h 30m');
 for(const category of ['Health','Fitness','Habits','Sleep','Nutrition','Appointments','Study','Custom']){await page.getByRole('button',{name:category,exact:true}).first().click();await expect(page.locator('.report-kpis')).toBeVisible();}
 await page.getByLabel('Custom report category').selectOption('nutrition');await expect(page.getByTestId('report-metric-water')).toBeVisible();await page.getByRole('button',{name:'Water intake',exact:true}).click();await page.getByLabel('Custom report category').selectOption('health');await expect(page.getByRole('heading',{name:'Systolic (mmHg)',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Overview',exact:true}).click();await expect(page.getByRole('button',{name:'Overview',exact:true})).toHaveAttribute('aria-pressed','true');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export CSV'}).click();const file=await download;expect(file.suggestedFilename()).toBe('progressstack-overview-2026-10-16-2026-10-22.csv');
 await page.getByLabel('Report start date').fill('2026-10-23');await expect(page.getByRole('alert')).toContainText('Choose valid dates');await expect(page.getByRole('button',{name:'Export CSV'})).toBeDisabled();
 await page.getByRole('button',{name:'Reset range'}).click();await expect(page.locator('.report-kpis')).toBeVisible();
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('Reports exposes API failure and disables stale exports, then retries',async({page})=>{
 let failed=false;await page.route('**/api/self-care/reports?**',r=>failed?r.fulfill({status:503,json:{error:{message:'Synthetic report outage'}}}):r.fulfill({json:report}));
 await page.goto('/self-care/reports');await expect(page.getByTestId('report-metric-study')).toBeVisible();failed=true;
 await page.getByLabel('Report period',{exact:true}).selectOption('Last 7 days');await expect(page.getByRole('alert')).toContainText('Synthetic report outage');await expect(page.getByRole('button',{name:'Export CSV'})).toBeDisabled();failed=false;await page.getByRole('button',{name:'Retry reports'}).click();await expect(page.getByTestId('report-metric-study')).toBeVisible();
});
