import { test,expect } from '@playwright/test';
test('guided interview coach resumes, shows curated follow-up and separates scores',async({browser,baseURL})=>{
 const ctx=await browser.newContext({baseURL,storageState:{cookies:[],origins:[]}});
 try{
  const account=await ctx.request.post('/api/auth/signup',{data:{fullName:'Coach QA',email:'coach-'+Date.now()+'@example.test',password:'LocalTest1!'}});
  expect(account.status()).toBe(201);
  const page=await ctx.newPage();page.on('dialog',d=>d.accept());
  await page.goto('/interview-coach');
  await page.getByRole('heading',{name:'Interview Coach',exact:true}).waitFor();
  await page.getByRole('button',{name:/Coding & API assessment/}).click();
  await page.getByRole('button',{name:'Start interview'}).click();
  await expect(page.getByRole('heading',{name:/Given an array and d/})).toBeVisible();
  await page.getByLabel('Your answer (review before submitting)').fill('Sort and keep a sliding range; count combinations.');
  await page.getByLabel('Optional self-score').selectOption('8');
  await page.getByRole('button',{name:'Submit without AI'}).click();
  await expect(page.getByText('1 of 6 answers submitted')).toBeVisible();
  await expect(page.getByRole('heading',{name:/negative numbers, repeated values/})).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 of 6 answers submitted')).toBeVisible();
  await page.getByRole('button',{name:'Finish early'}).click();
  await expect(page.getByRole('heading',{name:'Session complete'})).toBeVisible();
  await page.getByRole('button',{name:'Back to history'}).click();
  await expect(page.getByRole('heading',{name:'Readiness by topic'})).toBeVisible();
  await expect(page.getByRole('cell',{name:'8 (1)',exact:true})).toBeVisible();
 }finally{await ctx.close();}
});
