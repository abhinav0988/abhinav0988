import {test,expect} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {CARE,CARE_MODULES} from '@progressstack/shared';
test('create synthetic parity records through each rendered module editor',async({page})=>{
  test.setTimeout(180000);
  const rows:unknown[]=[];
  for(const module of CARE_MODULES.filter(m=>['water','food','health','appointments'].includes(m))){
    await page.goto(`/self-care/${module}`);
    // Habits uses dedicated forms and is covered by habits-lifecycle.spec.ts and the web/native habits-parity-qa scripts.
    // Exercise the shared record editor here.
    if(module==='health')await page.getByRole('button',{name:/Log Vitals BP/}).click();
    else await page.getByRole('button',{name:module==='appointments'?'Add Appointment':'Add Activity',exact:true}).first().click();
    const dialog=page.getByRole('dialog'),title=`QA platform parity ${module}`;
    await dialog.getByLabel('Name',{exact:true}).fill(title);
    await dialog.getByLabel(CARE[module].amount,{exact:true}).fill('10');
    const saved=page.waitForResponse(r=>r.url().includes('/api/self-care/records')&&r.request().method()==='POST');
    await dialog.getByRole('button',{name:'Save Log',exact:true}).click();
    const response=await saved;expect(response.ok()).toBe(true);const entry=await response.json();rows.push({module,id:entry.id,title,webCreatedAmount:10});
    await expect(dialog).not.toBeVisible();
    await page.reload();await expect(page.getByRole('button',{name:new RegExp(title)}).first()).toBeVisible();
  }
  writeFileSync('/tmp/progressstack-module-parity.json',JSON.stringify({scope:'Synthetic records created using rendered web forms; native round trip pending',rows},null,2));
});

test('verify native edits on rendered web details and delete parity records',async({page})=>{
  test.skip(process.env.E2E_CARE_VERIFY_NATIVE!=='1','Run after the actual emulator has edited the synthetic parity records');
  test.setTimeout(180000);
  const {readFileSync}=await import('node:fs');
  const path='/tmp/progressstack-module-parity.json';
  const evidence=JSON.parse(readFileSync(path,'utf8'));
  for(const row of evidence.rows){
    expect(row.nativeReadEdit).toBe('PASS');
    if(row.webDeletion==='PASS')continue;
    const existing=await page.request.get(`/api/self-care/entries/${encodeURIComponent(row.id)}`);
    if(existing.status()===404 && row.webReadNativeEdit==='PASS'){row.webDeletion='PASS';writeFileSync(path,JSON.stringify(evidence,null,2));continue;}
    await page.goto(`/self-care/${row.module}?entry=${encodeURIComponent(row.id)}`);
    const dialog=page.getByRole('dialog',{name:row.title,exact:true});
    await expect(dialog.getByText(`11 ${CARE[row.module as keyof typeof CARE].unit}`,{exact:true})).toBeVisible();
    row.webReadNativeEdit='PASS';
    writeFileSync(path,JSON.stringify(evidence,null,2));
    const removed=page.waitForResponse(r=>decodeURIComponent(r.url()).endsWith(row.id)&&r.request().method()==='DELETE');
    await dialog.getByRole('button',{name:'Delete',exact:true}).click();
    await page.getByRole('dialog',{name:'Are you sure?'}).getByRole('button',{name:'Delete',exact:true}).click();
    expect((await removed).ok()).toBe(true);
    row.webDeletion='PASS';
    writeFileSync(path,JSON.stringify(evidence,null,2));
  }
});
