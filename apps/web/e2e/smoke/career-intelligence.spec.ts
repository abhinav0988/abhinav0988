import { test,expect } from '@playwright/test';
test('career match saves plan and creates native schedule tasks',async({browser,baseURL})=>{
 const ctx=await browser.newContext({baseURL,storageState:{cookies:[],origins:[]}});
 try{
  expect((await ctx.request.post('/api/auth/signup',{data:{fullName:'Career QA',email:'career-'+Date.now()+'@example.test',password:'LocalTest1!'}})).status()).toBe(201);
  const resume=await ctx.request.post('/api/salary/resume',{data:{text:'Summary\nBackend developer with four years of experience.\nExperience\nImplemented Node.js and TypeScript REST APIs; reduced latency by 25%. Worked with Redis.\nProjects\nBuilt a MongoDB booking system.\nSkills\nRabbitMQ, JavaScript, PostgreSQL.\nEducation\nBachelor of Technology.',fileName:'Backend QA resume'}});expect(resume.status()).toBe(201);
  const page=await ctx.newPage();page.on('dialog',d=>d.accept());await page.goto('/career-intelligence');
  await page.getByRole('button',{name:'Role match',exact:true}).click();
  await page.getByLabel('Company',{exact:true}).fill('Example Co');await page.getByLabel('Target role').fill('Backend Engineer');
  await page.getByLabel('Preparation days').selectOption('3');
  await page.getByLabel('Job description',{exact:true}).fill('Backend engineer with Node.js, TypeScript, MongoDB, RabbitMQ, AWS and REST APIs.');
  await page.getByRole('button',{name:'Analyze role match'}).click();
  await expect(page.getByText('83%',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Save preparation plan'}).click();
  await expect(page.getByRole('heading',{name:'Example Co · Backend Engineer'})).toBeVisible();
  await page.getByLabel('Complete day 1').check();await expect(page.getByText('1/3 days checked off · self-tracked')).toBeVisible();
  await page.getByRole('button',{name:'Schedule preparation'}).click();await expect(page.getByText('3 new tasks created; 3 total linked task IDs found.')).toBeVisible();
  await page.reload();await expect(page.getByLabel('Complete day 1')).toBeChecked();
  await page.getByRole('link',{name:'Open role in Interview Coach'}).click();await page.getByRole('button',{name:'Use role & skills'}).click();
  await expect(page.getByLabel('Target role (optional)')).toHaveValue('Backend Engineer');
 }finally{await ctx.close();}
});
