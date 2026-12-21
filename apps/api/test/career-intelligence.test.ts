import { describe,expect,it } from 'vitest';
import { env } from 'cloudflare:test';
import { signup,type Client } from './helpers';
import { careerMatch,careerCoachMetrics,COACH_BANK,type CareerApplication } from '@progressstack/shared';
const root='/career';
const resumeText='Summary\nBackend developer with four years of experience.\nExperience\nImplemented Node.js and TypeScript REST APIs; reduced latency by 25%. Worked with Redis.\nProjects\nBuilt a MongoDB booking system.\nSkills\nRabbitMQ, JavaScript, PostgreSQL.\nEducation\nBachelor of Technology.';
const jd='Backend developer with Node.js, TypeScript, MongoDB, RabbitMQ and AWS experience; design secure REST APIs.';
const fresh=async(client:Client)=>{const r=await client.post('/salary/resume',{text:resumeText,fileName:'Backend resume'});expect(r.status).toBe(201);return r.json.id as string;};
const application=async(client:Client)=>{const r=await client.post('/applications',{companyName:'Example Company',role:'Backend Engineer',status:'applied'});expect(r.status).toBe(201);return r.json.id as string;};
const form=(resumeId:string,applicationId:string|null=null)=>({resumeId,applicationId,company:'Sandbox Company',role:'Software Engineer',description:jd,days:3,requestId:crypto.randomUUID()});
describe('Career Intelligence',()=>{
 it('calculates transparent text match, evidence weighting and honest no-keyword result',()=>{
  const r=careerMatch(resumeText,jd,'Backend','Example Company',5);
  expect(r.total).toBe(6);expect(r.matched).toBe(5);expect(r.matchPercent).toBe(83);expect(r.evidencePercent).toBe(68);
  expect(r.skills.find(s=>s.key==='mongodb')?.evidence).toBe('project');expect(r.skills.find(s=>s.key==='rabbitmq')?.evidence).toBe('listed');expect(r.skills.find(s=>s.key==='aws')?.evidence).toBe('missing');
  expect(r.tasks).toHaveLength(5);expect(r.questions.length).toBeGreaterThan(3);
  const empty=careerMatch(resumeText,'We need an excellent communicator with sound judgment.','Generalist','Example',3);
  expect(empty.matchPercent).toBeNull();expect(empty.evidencePercent).toBeNull();expect(empty.tasks).toHaveLength(3);
  expect(careerMatch('Experience\nWorked on graph nodes.','Design a tree node and take a rest.','Engineer','Co',3).total).toBe(0);
 });
 it('reuses saved resumes and canonical application context; saves only derived report, protects ownership and retries',async()=>{
  const {client}=await signup(),{client:other}=await signup(),resumeId=await fresh(client),appId=await application(client),b=form(resumeId,appId);
  expect((await other.post(root+'/preview',b)).status).toBe(404);
  const preview=await client.post(root+'/preview',b);expect(preview.status).toBe(200);expect(preview.json.company).toBe('Example Company');expect(preview.json.role).toBe('Backend Engineer');expect(JSON.stringify(preview.json)).not.toContain('reduced latency by 25%');
  expect((await client.get(root+'/overview')).json.plans).toHaveLength(0);
  expect((await client.post(root+'/plans',{...b,expectedHash:'0'.repeat(64)})).status).toBe(409);
  const savedBody={...b,expectedHash:preview.json.hash};const created=await client.post(root+'/plans',savedBody);expect(created.status).toBe(201);const p=created.json;
  expect(p.report).toEqual(preview.json.report);expect(p.resumeId).toBe(resumeId);
  expect((await client.post(root+'/plans',savedBody)).json.id).toBe(p.id);
  expect((await client.post(root+'/plans',{...savedBody,days:5})).status).toBe(409);
  expect((await other.get(root+'/plans/'+p.id)).status).toBe(404);
  expect((await other.post(root+'/plans/'+p.id+'/check',{version:0,taskId:'day-1',done:true})).status).toBe(404);
  const overview=await client.get(root+'/overview');expect(overview.status).toBe(200);expect(overview.json.plans[0].id).toBe(p.id);expect(overview.json.resumes[0].id).toBe(resumeId);
  const dump=await client.get('/me/export?format=json');expect(dump.json.career_plans[0].id).toBe(p.id);
 });
 it('reads a saved JD without copying another account record and rejects mismatched application links',async()=>{
  const {client,user}=await signup(),{client:other}=await signup(),rid=await fresh(client),aid=await application(client),oid=await fresh(other),postId=crypto.randomUUID();
  await env.DB.prepare('INSERT INTO salary_job_posts(id,user_id,company,role,retrieved_date,description,application_id,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(postId,user.id,'Example Company','Backend Engineer','2026-01-01',jd,aid,Date.now()).run();
  const b={...form(rid,aid),jobPostId:postId,description:''};expect((await client.post(root+'/preview',b)).status).toBe(200);
  expect((await other.post(root+'/preview',{...b,resumeId:oid,applicationId:null})).status).toBe(404);
  const another=await client.post('/applications',{companyName:'Other Co',role:'Product Engineer',status:'applied'});
  expect((await client.post(root+'/preview',{...b,applicationId:another.json.id})).status).toBe(400);
 });
 it('updates checklist and archive state with version checks; deletion keeps underlying records',async()=>{
  const {client}=await signup(),resumeId=await fresh(client),appId=await application(client),p=(await client.post(root+'/plans',form(resumeId,appId))).json,url=root+'/plans/'+p.id;
  expect((await client.post(url+'/check',{version:0,taskId:'unknown',done:true})).status).toBe(400);
  const checked=await client.post(url+'/check',{version:0,taskId:'day-1',done:true});expect(checked.status).toBe(200);expect(checked.json.completed).toEqual(['day-1']);
  expect((await client.post(url+'/check',{version:0,taskId:'day-2',done:true})).status).toBe(409);
  const archived=await client.post(url+'/archive',{version:1,archived:true});expect(archived.json.archivedAt).not.toBeNull();
  expect((await client.post(url+'/check',{version:2,taskId:'day-2',done:true})).status).toBe(409);
  expect((await client.post(url+'/archive',{version:2,archived:false})).json.archivedAt).toBeNull();
  expect((await client.del(url,{version:3})).status).toBe(200);expect((await client.get(url)).status).toBe(404);expect((await client.get('/applications/'+appId)).status).toBe(200);expect((await client.get(root+'/overview')).json.resumes[0].id).toBe(resumeId);
 });
 it('schedules native tasks once without overwriting dates; validates timing and ownership',async()=>{
  const {client,user}=await signup(),{client:other}=await signup(),rid=await fresh(client),p=(await client.post(root+'/plans',form(rid))).json,url=root+'/plans/'+p.id,today=(await client.get(root+'/overview')).json.today;
  expect((await client.post(url+'/schedule',{version:0,startDate:'2000-01-01'})).status).toBe(400);
  expect((await other.post(url+'/schedule',{version:0,startDate:today})).status).toBe(404);
  const first=await client.post(url+'/schedule',{version:0,startDate:today});expect(first.status).toBe(200);expect(first.json.created).toBe(3);expect(first.json.items[0].dueDate).toBe(today);
  const again=await client.post(url+'/schedule',{version:0,startDate:today});expect(again.json.created).toBe(0);expect(again.json.items).toEqual(first.json.items);
  const n=await env.DB.prepare('SELECT COUNT(*) AS n FROM tasks WHERE user_id=?').bind(user.id).first<{n:number}>();expect(n?.n).toBe(3);
  await client.del(url,{version:0});expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM tasks WHERE user_id=?').bind(user.id).first<{n:number}>())?.n).toBe(3);
 });
 it('updates existing follow-up date, counts due entries and rejects stale or foreign changes',async()=>{
  const {client}=await signup(),{client:other}=await signup(),aid=await application(client),o=(await client.get(root+'/overview')).json,a=o.applications.find((x:CareerApplication)=>x.id===aid),body={expectedUpdatedAt:a.updatedAt,nextStep:'Ask about OA',nextStepDate:o.today};
  expect((await other.post(root+'/follow-ups/'+aid,body)).status).toBe(404);
  const r=await client.post(root+'/follow-ups/'+aid,body);expect(r.status).toBe(200);expect(r.json.nextStepDate).toBe(o.today);
  expect((await client.post(root+'/follow-ups/'+aid,body)).status).toBe(409);
  const next=(await client.get(root+'/overview')).json;expect(next.dueToday).toBe(1);expect(next.followUps[0].nextStep).toBe('Ask about OA');expect(next.pipeline[0].count).toBe(1);
  expect((await client.post(root+'/follow-ups/'+aid,{expectedUpdatedAt:r.json.updatedAt,nextStep:null,nextStepDate:null})).status).toBe(200);expect((await client.get(root+'/overview')).json.dueToday).toBe(0);
 });
 it('keeps adaptive AI scores and self-scores separate and unscored answers out of averages',()=>{
  const base=COACH_BANK[0]!,rows=[[{question:base.question,base,followUp:false,answer:'answer',selfScore:5,evaluation:{accuracy:9,depth:8,clarity:7,strengths:[],improvements:['detail'],followUp:'follow-up'}},{question:base.followUp,base,followUp:true,answer:'unrated'}]];
  const m=careerCoachMetrics(rows);expect(m.coachAI).toEqual({count:1,average:8});expect(m.coachSelf).toEqual({count:1,average:5});expect(m.topics[0]?.ai.count).toBe(1);
 });
});
