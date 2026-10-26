import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

test.use({storageState:{cookies:[],origins:[]}});
const fixture=process.env.HABITS_QA_ACCOUNT?JSON.parse(readFileSync(process.env.HABITS_QA_ACCOUNT,'utf8')):null;
const credentials=fixture?{email:fixture.email,password:fixture.password}:{email:`habits-lifecycle-${Date.now()}@example.test`,password:'SyntheticHabit1!'};
const operationId=`browser-toggle-${Date.now()}`;
let reminderId:string,historyCount:number;
test.beforeAll(async({request})=>{
 expect(credentials.email).toMatch(/@example\.test$/);
 if(fixture)return;
 const response=await request.post('/api/auth/signup',{data:{...credentials,fullName:'Habit Lifecycle QA'}});
 expect(response.ok(),await response.text()).toBeTruthy();
});
test.beforeEach(async({page})=>{
 const response=await page.request.post('/api/auth/login',{data:credentials});
 expect(response.ok(),await response.text()).toBeTruthy();
 const created=await page.request.post('/api/self-care/habits/reminders',{data:{operationId,input:{module:'habits',title:'Lifecycle reminder',date:'2026-10-01',time:'21:00',repeat:'daily',timezone:'UTC',enabled:true}}});
 expect(created.ok(),await created.text()).toBeTruthy();
 reminderId=(await created.json()).id;
 historyCount=(await (await page.request.get('/api/self-care/entries?module=habits&kind=log')).json()).items.length;
 await page.goto('/self-care/habits');
});

test('confirmed toggles survive reload and replace the notification plan without changing history',async({page})=>{
 const toggle=page.getByRole('switch',{name:'Enable Lifecycle reminder',exact:true});
 for(const enabled of [false,true,false,true]){
  await toggle.click();
  await expect(toggle).toBeEnabled();
  await expect(toggle).toBeChecked({checked:enabled});
  const plan=await (await page.request.get('/api/self-care/notification-plan')).json();
  expect(plan.items.some((i:{reminderId:string})=>i.reminderId===reminderId)).toBe(enabled);
  expect(new Set(plan.items.map((i:{id:string})=>i.id)).size).toBe(plan.items.length);
 }
 await page.reload();await expect(toggle).toBeChecked();
 expect((await (await page.request.get('/api/self-care/entries?module=habits&kind=log')).json()).items).toHaveLength(historyCount);
});

test('failed toggle preserves the saved enabled state and exposes the API error',async({page})=>{
 const toggle=page.getByRole('switch',{name:'Enable Lifecycle reminder',exact:true});
 await expect(toggle).toBeChecked();
 await page.route('**/api/self-care/reminders/**',route=>route.request().method()==='PATCH'?route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{message:'Synthetic offline toggle'}})}):route.continue());
 await toggle.click();
 await expect(page.getByRole('alert')).toContainText('Synthetic offline toggle');
 await expect(toggle).toBeChecked();
 await page.unroute('**/api/self-care/reminders/**');
 await page.reload();await expect(toggle).toBeChecked();
});

test('concurrent edit is rejected and retains the local reminder draft',async({page})=>{
 await page.locator('.habit-reminder button').filter({hasText:'Lifecycle reminder'}).click();
 const dialog=page.getByRole('dialog');await dialog.getByLabel('Reminder title',{exact:true}).fill('Local unsaved title');
 const rule=await (await page.request.get('/api/self-care/reminders/'+encodeURIComponent(reminderId))).json();
 expect((await page.request.patch('/api/self-care/reminders/'+encodeURIComponent(rule.id),{data:{version:rule.updatedAt,title:'Remote title'}})).ok()).toBeTruthy();
 await dialog.getByRole('button',{name:'Save Reminder',exact:true}).click();
 await expect(dialog.getByRole('alert')).toContainText(/changed|refresh/i);
 await expect(dialog.getByLabel('Reminder title',{exact:true})).toHaveValue('Local unsaved title');
 expect((await (await page.request.get('/api/self-care/reminders/'+encodeURIComponent(rule.id))).json()).title).toBe('Remote title');
});

test.afterAll(async({request})=>{
 if(!reminderId)return;
 const login=await request.post('/api/auth/login',{data:credentials});
 if(login.ok())expect((await request.delete('/api/self-care/reminders/'+encodeURIComponent(reminderId))).ok()).toBeTruthy();
});
