import { chromium, expect } from '@playwright/test';
import fs from 'node:fs';
const out='../../docs/self-care/design/evidence/medicine';fs.mkdirSync(out,{recursive:true});
const account=JSON.parse(fs.readFileSync('e2e/.auth/account.json','utf8'));
const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1440,height:900}});
expect((await context.request.post('http://127.0.0.1:5173/api/auth/login',{data:account})).ok()).toBeTruthy();
const page=await context.newPage(),results=[];page.on('pageerror',e=>results.push({name:'Browser exception',status:'FAIL',error:String(e)}));
const check=async(name,fn)=>{try{await fn();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});throw e;}};
const request=async(path,method='get',data)=>{const r=await context.request[method]('http://127.0.0.1:5173/api'+path,data?{data}:{});expect(r.ok(),await r.text()).toBeTruthy();return r.json();};
const shot=async(name)=>{await page.screenshot({path:`${out}/${name}.png`});};
const load=async()=>{await page.goto('http://127.0.0.1:5173/self-care/medicine');await page.locator('.medicine-kpis').waitFor();};
const original=(await request('/auth/me')).preferences.theme;
try {
await page.goto('http://127.0.0.1:5173/settings?tab=appearance');await page.getByRole('button',{name:/^Light Clean and bright/}).click();
if(process.argv[2]==='create') {
 await load();await shot('web-dashboard-before-fixture');
 await page.getByRole('button',{name:'Add Medicine',exact:true}).first().click();const dialog=page.getByRole('dialog');
 await shot('web-add-empty');
 const title=`QA Medicine parity ${Date.now()}`;
 await dialog.getByLabel('Medicine name',{exact:true}).fill(title);await dialog.getByLabel('Dosage',{exact:true}).fill('1 recorded tablet');await dialog.getByLabel('Category',{exact:true}).selectOption('Vitamin / Supplement');await dialog.getByLabel('Frequency',{exact:true}).selectOption('daily');await dialog.getByLabel('Dose time 1',{exact:true}).fill('08:00');await dialog.getByRole('button',{name:'+ Add time',exact:true}).click();await dialog.getByLabel('Dose time 2',{exact:true}).fill('20:00');await dialog.getByLabel('Instructions',{exact:true}).selectOption('After food');await dialog.getByLabel('Total stock supplied',{exact:true}).fill('30');await dialog.getByLabel('Reminder at scheduled times').check();await dialog.getByLabel('Refill reminder',{exact:true}).check();await dialog.getByLabel('Notes',{exact:true}).fill('Synthetic parity QA; follow recorded prescription.');
 await dialog.locator('input[type=file]').setInputFiles({name:'medicine-qa.pdf',mimeType:'application/pdf',buffer:fs.readFileSync('../mobile/scripts/fixtures/medicine-prescription-qa.pdf')});await expect(dialog.getByText('Uploading attachment…')).toHaveCount(0);await expect(dialog.getByRole('link',{name:'medicine-qa.pdf'})).toBeVisible();
 await shot('web-add-filled');await dialog.getByRole('button',{name:'Save Medicine',exact:true}).click();await expect(dialog).not.toBeVisible();
 const items=await request('/self-care/entries?module=medicine&kind=item&limit=500'),item=items.items.find(r=>r.title===title);expect(item).toBeTruthy();fs.writeFileSync('/tmp/medicine-parity-fixture.json',JSON.stringify({id:item.id,title,date:item.date,fileKey:item.fileKey}));
 await check('Web form creates medicine with two times and prescription',async()=>{expect(item.details.extraTimes).toBe('20:00');expect(item.usage.remaining).toBe(30);expect((await request('/self-care/reminders?module=medicine')).items.filter(r=>r.id.startsWith(`medicine:${item.id}:`)&&r.enabled)).toHaveLength(2);const file=await context.request.get(`http://127.0.0.1:5173/api/files/${item.fileKey}`);expect(file.ok()).toBeTruthy();expect((await file.body()).toString()).toContain('%PDF');});
} else if(process.argv[2]==='verify') {
 const fixture=JSON.parse(fs.readFileSync('/tmp/medicine-parity-fixture.json','utf8'));
 await check('Android edit and Taken dose visible on web',async()=>{const item=await request(`/self-care/entries/${encodeURIComponent(fixture.id)}`);expect(item.title).toContain('Android');expect(item.usage.remaining).toBe(29);const doses=await request(`/self-care/entries?module=medicine&kind=log&from=${fixture.date}&to=${fixture.date}&limit=500`);expect(doses.items.some(r=>r.parentId===fixture.id&&r.status==='completed')).toBeTruthy();});
 await load();const item=await request(`/self-care/entries/${encodeURIComponent(fixture.id)}`);const undo=page.getByRole('button',{name:`Undo ${item.title} 08:00`,exact:true});await undo.click();await check('Web Undo restores dose stock',async()=>{await expect.poll(async()=> (await request(`/self-care/entries/${encodeURIComponent(item.id)}`)).usage.remaining).toBe(30);});
 await page.locator('.care-library-preview button').filter({hasText:item.title}).click();const dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Inventory',exact:true}).click();await dialog.getByLabel('Stock adjustment (positive to add, negative to remove)',{exact:true}).fill('5');await dialog.getByLabel('Adjustment reason',{exact:true}).fill('Web parity refill');await dialog.getByRole('button',{name:'Save stock adjustment',exact:true}).click();await dialog.getByText(/Stock adjustment saved/).scrollIntoViewIfNeeded();await expect(dialog.getByText(/Stock adjustment saved/)).toBeVisible();await check('Web stock action persists',async()=>{expect((await request(`/self-care/entries/${encodeURIComponent(item.id)}`)).usage.remaining).toBe(35);});
}
await load();await check('Six real Medicine KPIs render',async()=>{await expect(page.locator('.medicine-kpis .care-stat')).toHaveCount(6);});
for(const width of [1440,390]) {
 await page.setViewportSize({width,height:900});await load();await shot(`web-${width}-dashboard-after`);
 await page.locator('main').evaluate(el=>el.scrollTop=el.scrollHeight);await shot(`web-${width}-dashboard-bottom`);await page.locator('main').evaluate(el=>el.scrollTop=0);
 const fixture=JSON.parse(fs.readFileSync('/tmp/medicine-parity-fixture.json','utf8'));const item=await request(`/self-care/entries/${encodeURIComponent(fixture.id)}`);
 await page.locator('.care-library-preview button').filter({hasText:item.title}).click();const dialog=page.getByRole('dialog');for(const tab of ['Overview','Schedule','History','Inventory','Notes']){await dialog.getByRole('button',{name:tab,exact:true}).click();await shot(`web-${width}-detail-${tab.toLowerCase()}`);}
 await dialog.getByRole('button',{name:'Edit',exact:true}).click();await shot(`web-${width}-edit-after`);await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
}
await page.setViewportSize({width:1440,height:900});await page.goto('http://127.0.0.1:5173/settings?tab=appearance');await page.getByRole('button',{name:/^Dark Easy on the eyes/}).click();await load();await shot('web-dark-dashboard');
} finally {
 fs.writeFileSync(`${out}/web-${process.argv[2]??'verify'}-results.json`,JSON.stringify(results,null,2));
 await request('/me/preferences','patch',{theme:original});await browser.close();
}
