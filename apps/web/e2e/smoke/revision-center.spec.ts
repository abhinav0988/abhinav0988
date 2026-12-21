import {test,expect} from '@playwright/test';
test('revision card, review history and explicit schedule block',async({browser,baseURL})=>{
 const ctx=await browser.newContext({baseURL,storageState:{cookies:[],origins:[]}});
 try{
  const result=await ctx.request.post('/api/auth/signup',{data:{fullName:'Revision QA',email:'revision-'+Date.now()+'@example.test',password:'LocalTest1!'}});expect(result.status()).toBe(201);
  const page=await ctx.newPage();page.on('dialog',d=>d.accept());await page.goto('/revision-center');
  await expect(page.getByRole('heading',{name:'Revision Center'})).toBeVisible();
  await page.getByRole('button',{name:'New flashcard'}).click();await page.getByLabel('Topic',{exact:true}).fill('Redis');
  await page.getByLabel('Question',{exact:true}).fill('Explain cache-aside');await page.getByLabel('Reference answer').fill('Load missing values from the database and cache them.');
  await page.getByRole('button',{name:'Save card'}).click();await expect(page.getByRole('heading',{name:'Explain cache-aside'})).toBeVisible();
  await page.getByRole('button',{name:'Today',exact:true}).click();await page.getByRole('button',{name:'Add revision block'}).click();await expect(page.getByText('Open scheduled task')).toBeVisible();
  await page.getByRole('button',{name:'Reveal answer'}).click();await page.getByRole('button',{name:'Good 3 days'}).click();
  await expect(page.getByText('Nothing due right now')).toBeVisible();
  await page.getByRole('button',{name:'History',exact:true}).click();await expect(page.getByText('1 reviews',{exact:true})).toBeVisible();
  await page.reload();await expect(page.getByText('3 / 30 estimated minutes reviewed')).toBeVisible();
 }finally{await ctx.close();}
});
