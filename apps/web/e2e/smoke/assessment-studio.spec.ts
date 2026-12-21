import { test,expect } from '@playwright/test';
import { CODING_BANK } from '@progressstack/shared';

test('Coding Lab runs real WASM cases, saves a submission and restores history',async({browser,baseURL})=>{
 const ctx=await browser.newContext({baseURL,storageState:{cookies:[],origins:[]}});
 try{
  const account=await ctx.request.post('/api/auth/signup',{data:{fullName:'Coding QA',email:'coding-'+Date.now()+'@example.test',password:'LocalTest1!'}});
  expect(account.status()).toBe(201);
  const page=await ctx.newPage();page.on('dialog',d=>d.accept());
  await page.goto('/coding-lab');
  await page.getByRole('heading',{name:'Coding Lab',exact:true}).waitFor();
  await page.getByLabel('Search problems').fill('Two Sum');
  await page.getByRole('button',{name:'Solve',exact:true}).click();
  const p=CODING_BANK.find(x=>x.id==='two-sum')!;
  await page.getByLabel('JavaScript solution').fill(p.solution);
  await page.getByRole('button',{name:'Run test cases'}).click();
  await expect(page.getByText('Case 5: Passed')).toBeVisible({timeout:30000});
  await page.getByRole('button',{name:'Submit attempt'}).click();
  await expect(page.getByText('100% practice score')).toBeVisible();
  await page.reload();
  await expect(page.getByText('100% practice score')).toBeVisible();
  await expect(page.getByLabel('JavaScript solution')).toHaveValue(p.solution);
 }finally{await ctx.close();}
});
test('Interview Studio saves and submits textual answers without AI configuration',async({browser,baseURL})=>{
 const ctx=await browser.newContext({baseURL,storageState:{cookies:[],origins:[]}});
 try{
  const account=await ctx.request.post('/api/auth/signup',{data:{fullName:'Interview QA',email:'interview-'+Date.now()+'@example.test',password:'LocalTest1!'}});
  expect(account.status()).toBe(201);
  const page=await ctx.newPage();page.on('dialog',d=>d.accept());
  await page.goto('/interview-studio');
  await page.getByRole('heading',{name:'Interview Studio',exact:true}).waitFor();
  const pack=page.locator('section').filter({has:page.getByRole('heading',{name:'API, payments & security',exact:true})});
  await pack.getByRole('button',{name:'Start / resume'}).click();
  await page.getByLabel('Interview text answer').fill('Validate the coupon date, minimum, currency and usage. Redeem atomically.');
  await page.getByLabel('Self-score out of 10',{exact:true}).fill('8');
  await page.getByRole('button',{name:'Save answer'}).click();
  await page.getByText('Answer saved',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Finish interview'}).click();
  await expect(page.getByText('16% self-assessment')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Interview text answer')).toHaveValue('Validate the coupon date, minimum, currency and usage. Redeem atomically.');
 }finally{await ctx.close();}
});
