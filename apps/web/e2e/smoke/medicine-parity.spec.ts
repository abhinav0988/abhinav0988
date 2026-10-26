import { test, expect } from '@playwright/test';
const date=new Date().toISOString().slice(0,10);
const input={module:'medicine',kind:'item',repeat:'none',title:'',date,time:'08:00',amount:1,status:'active',details:{stock:10,dosage:'1 recorded tablet',inventoryUnit:'tablets'}};
test('medicine editor rejects stale cross-device changes without losing the server record',async({page})=>{
 const row=await (await page.request.post('/api/self-care/entries',{data:{...input,title:`QA stale medicine ${Date.now()}`}})).json();
 try{
 await page.goto('/self-care/medicine?view=library');await page.getByRole('button',{name:new RegExp(`^${row.title}`)}).click();const dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Edit',exact:true}).click();await dialog.getByLabel('Notes',{exact:true}).fill('Unsaved browser edit');
 expect((await page.request.patch(`/api/self-care/entries/${row.id}`,{data:{notes:'Saved from another device',version:row.updatedAt}})).ok()).toBeTruthy();
 await dialog.getByRole('button',{name:'Save Medicine',exact:true}).click();await expect(dialog.getByRole('alert')).toContainText('changed on another device');expect((await (await page.request.get(`/api/self-care/entries/${row.id}`)).json()).notes).toBe('Saved from another device');
 }finally{await page.request.delete(`/api/self-care/entries/${row.id}`);}
});
test('quick dose selection links inventory and Undo restores it',async({page})=>{
 const row=await (await page.request.post('/api/self-care/entries',{data:{...input,title:`QA quick medicine ${Date.now()}`}})).json();let doseId:string|undefined;
 try{
 await page.goto('/self-care/medicine');await page.getByRole('button',{name:'Log Dose',exact:true}).click();const dialog=page.getByRole('dialog');await dialog.getByLabel('Saved medicine',{exact:true}).selectOption(row.id);await expect(dialog.getByLabel('Name',{exact:true})).toHaveValue(row.title);await dialog.getByLabel('Time',{exact:true}).fill('23:55');await dialog.getByRole('button',{name:'Save Log',exact:true}).click();await expect(dialog).not.toBeVisible();
 await expect.poll(async()=> (await (await page.request.get(`/api/self-care/entries/${row.id}`)).json()).usage.remaining).toBe(9);const doses=await (await page.request.get(`/api/self-care/entries?module=medicine&kind=log&parentId=${encodeURIComponent(row.id)}`)).json();doseId=doses.items[0].id;
 await page.getByRole('button',{name:`Undo ${row.title} 23:55`,exact:true}).click();await expect.poll(async()=> (await (await page.request.get(`/api/self-care/entries/${row.id}`)).json()).usage.remaining).toBe(10);
 }finally{if(doseId)await page.request.delete(`/api/self-care/entries/${encodeURIComponent(doseId)}`);await page.request.delete(`/api/self-care/entries/${row.id}`);}
});
