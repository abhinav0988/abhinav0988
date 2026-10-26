import {chromium,expect} from '@playwright/test';import fs from 'node:fs';
const phase=process.argv[2]??'before',out='../../docs/qa/evidence/asset-audit',browser=await chromium.launch(),context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
const a=JSON.parse(fs.readFileSync('/tmp/progressstack-asset-audit-account.json'));let r=await context.request.post('http://127.0.0.1:5173/api/auth/login',{data:a});expect(r.ok()).toBeTruthy();
let item;try{
r=await context.request.post('http://127.0.0.1:5173/api/resources',{data:{title:'QA unavailable thumbnail',type:'article',url:'https://example.test/qa',thumbnailUrl:'https://example.test/missing-audit-thumbnail.png'}});expect(r.ok(),await r.text()).toBeTruthy();item=await r.json();
await page.route('**/missing-audit-thumbnail.png',route=>route.fulfill({status:404,body:'Missing QA image'}));
for(const width of [1440,390]){await page.setViewportSize({width,height:900});await page.goto('http://127.0.0.1:5173/resources');await page.getByText('QA unavailable thumbnail',{exact:true}).first().waitFor();await page.waitForTimeout(500);const broken=await page.locator('img').evaluateAll(xs=>xs.filter(i=>i.complete&&!i.naturalWidth).length);await page.screenshot({path:`${out}/thumbnail-${phase}-${width}.png`});console.log(JSON.stringify({phase,width,broken}));if(phase==='after')expect(broken).toBe(0);}
}finally{if(item?.id)await context.request.delete('http://127.0.0.1:5173/api/resources/'+item.id);await browser.close();}
