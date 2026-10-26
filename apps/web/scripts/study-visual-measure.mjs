import { chromium, expect } from '@playwright/test';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true}), context=await browser.newContext({viewport:{width:1440,height:1000}}), page=await context.newPage();
try {
 const response=await context.request.post('http://127.0.0.1:5173/api/auth/login',{data:JSON.parse(fs.readFileSync('/tmp/study-parity-account.json'))});expect(response.ok()).toBeTruthy();
 await page.goto('http://127.0.0.1:5173/study-plan');await expect(page.locator('.study-kpis > div')).toHaveCount(6);
 const boxes={};for(const selector of ['.study-dashboard','.study-hero','.study-kpis','.study-grid > .study-panel:first-child','.study-grid > .study-stack:last-child']) boxes[selector]=await page.locator(selector).boundingBox();
 const hero=boxes['.study-hero'],rail=boxes['.study-grid > .study-stack:last-child'];expect(Math.abs(hero.y-rail.y)).toBeLessThan(2);expect(hero.x+hero.width).toBeLessThan(rail.x);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
 const report={date:'2026-10-21',viewport:{width:1440,height:1000},actual:boxes,reference:{width:1536,height:1024,observations:['Hero and six KPIs occupy the three main columns.','Current Topic/deadline rail begins level with the hero.','Reference sidebar and artwork differ from the existing application shell.']},checks:['PASS: right rail begins level with hero','PASS: hero does not overlap right rail','PASS: no desktop horizontal overflow'],scope:'Measured actual DOM geometry and reference hierarchy; no pixel-perfect claim.'};
 fs.writeFileSync('../../docs/study/evidence/web-layout-measurements.json',JSON.stringify(report,null,2));
} finally {await browser.close();}
