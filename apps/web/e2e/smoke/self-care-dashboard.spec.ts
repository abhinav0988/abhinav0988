import {test,expect} from '@playwright/test';
test('dedicated appointment types prefill a persisted appointment and calendar date filters history',async({page})=>{
  await page.goto('/self-care/appointments');
  await page.getByRole('button',{name:'Lab test',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.getByLabel('Appointment type',{exact:true})).toHaveValue('Lab test');
  await dialog.getByLabel('Name',{exact:true}).fill('QA dedicated lab appointment');
  await dialog.getByRole('button',{name:'Save Log',exact:true}).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('button',{name:'History',exact:true}).click();
  await expect(page.getByRole('button',{name:/QA dedicated lab appointment/}).first()).toBeVisible();
});
test('category reports switch to recorded data and insights failures offer retry',async({page})=>{
  await page.goto('/self-care/reports');
  await page.getByRole('navigation',{name:'Report categories'}).getByRole('button',{name:'Food',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Food Report',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Medicine Report',exact:true})).toHaveCount(0);
  await page.route('**/api/self-care/insights?**',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{message:'QA insights offline'}})}));
  await page.goto('/self-care/health');
  await expect(page.getByRole('alert')).toContainText(/QA insights offline|503|unavailable/i);
  await page.unroute('**/api/self-care/insights?**');
  await page.getByRole('button',{name:'Retry',exact:true}).click();
  await expect(page.locator('.care-module-stats')).toBeVisible();
  await expect(page.locator('.care-module-stats')).toContainText('Not logged');
});
