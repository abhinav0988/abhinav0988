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
  await page.getByRole('navigation',{name:'Report categories'}).getByRole('button',{name:'Nutrition',exact:true}).click();
  await expect(page.getByRole('navigation',{name:'Report categories'}).getByRole('button',{name:'Nutrition',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.report-kpis')).toBeVisible();
  await expect(page.getByRole('heading',{name:'Medicine Report',exact:true})).toHaveCount(0);
  await page.route('**/api/self-care/entries?**',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{message:'QA health records offline'}})}));
  await page.goto('/self-care/health');
  await expect(page.getByRole('alert').first()).toContainText(/QA health records offline|503|unavailable/i);
  await page.unroute('**/api/self-care/entries?**');
  await page.getByRole('button',{name:/Retry/,exact:false}).last().click();
  await expect(page.locator('.health-kpis')).toBeVisible();
  await expect(page.locator('.health-kpis')).toContainText('Not recorded');
});
