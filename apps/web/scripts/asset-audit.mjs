import { chromium } from '@playwright/test';
import fs from 'node:fs';
const out='../../docs/qa/evidence/asset-audit';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true});const context=await browser.newContext();const page=await context.newPage();
const account={email:`asset-audit-${Date.now()}@example.test`,password:'Secret1!',fullName:'Asset Audit'};
const signup=await context.request.post('http://127.0.0.1:5173/api/auth/signup',{data:account});if(!signup.ok())throw Error(`Signup ${signup.status()} ${await signup.text()}`);
fs.writeFileSync('/tmp/progressstack-asset-audit-account.json',JSON.stringify(account),{mode:0o600});
const routes=['','companies','applications','interviews','salary-intelligence','study-plan','daily-log','targets','schedule','tasks','analytics','calendar','notes','resources','settings','dev','code-changes','journal','weak-points','communication','self-care',...['medicine','water','food','fitness','skincare','sleep','reading','health','appointments','habits','reports'].map(x=>'self-care/'+x)];
const results=[],errors=[];page.on('pageerror',e=>errors.push(String(e)));
for(const width of [320,360,375,390,414,768,1024,1280,1440,1920]){
 await page.setViewportSize({width,height:900});
 for(const route of routes){
 await page.goto('http://127.0.0.1:5173/'+route);await page.waitForLoadState('networkidle');await page.waitForTimeout(300);await page.locator('h1').first().waitFor({timeout:15000}).catch(()=>{});
 await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.complete?null:new Promise(r=>{i.onload=r;i.onerror=r;setTimeout(r,1500)})))});
 const audit=await page.evaluate(()=>({url:location.pathname,title:document.querySelector('h1')?.textContent,overflow:document.documentElement.scrollWidth>innerWidth,images:[...document.images].map(i=>({src:i.getAttribute('src'),alt:i.alt,broken:i.complete&&i.naturalWidth===0,width:i.clientWidth,height:i.clientHeight,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight})),loading:/Loading (your|Medicine|Gym|Water|Food|Reading|Skincare|Sleep)/.test(document.body.innerText),charts:[...document.querySelectorAll('.recharts-wrapper')].map(e=>({width:e.clientWidth,height:e.clientHeight})),svgCount:document.querySelectorAll('svg').length}));
 const name=route.replaceAll('/','-')||'dashboard';if([320,390,1440].includes(width)){await page.screenshot({path:`${out}/${name}-${width}.png`});}
 results.push({route,width,...audit});
 }
 fs.writeFileSync(`${out}/web-results.json`,JSON.stringify({results,errors},null,2));console.log('width complete',width);
}
await browser.close();
