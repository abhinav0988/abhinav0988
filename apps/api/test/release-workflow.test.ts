import {describe,expect,it} from 'vitest';
import {env} from 'cloudflare:test';
import {signup,PASSWORD} from './helpers';
import {utf8ByteLength,type CareerOverview,type RevisionOverview} from '@progressstack/shared';
describe('Phase 1-5 release workflow and export',()=>{
 it('counts UTF-8 bytes without host-specific globals, including Unicode and lone surrogate',()=>{
  const examples=['ASCII','नमस्ते','مرحبا','😀','混合 text','\uD800','a\uDC00b'];
  for(const value of examples)expect(utf8ByteLength(value)).toBe(new TextEncoder().encode(value).length);
 });
 it('runs a single-account learning, coding, coach, revision, career and scheduling journey',async()=>{
  const {client,user}=await signup(),{client:other}=await signup();
  const preview=await client.post('/learning-hub/preview',{builtin:true});expect(preview.status).toBe(200);
  expect(preview.json.summary).toMatchObject({days:30,tasks:210,minutes:9000,subjects:21});
  expect((await client.post('/learning-hub/import',{builtin:true,expectedHash:preview.json.hash})).status).toBe(201);
  const course=await client.get('/learning-hub/courses/'+preview.json.summary.key),day=course.json.course.days[0];
  const overview=await client.get('/revision/overview');expect(overview.status).toBe(200);const today=overview.json.today;
  const activate=await client.post('/learning-hub/courses/'+preview.json.summary.key+'/days/'+day.key+'/activate',{date:today});expect(activate.status).toBe(200);
  const coding=await client.post('/coding-assessments/attempts',{mode:'practice',key:'coupon-validation'});expect(coding.status).toBe(201);
  const url='/coding-assessments/attempts/'+coding.json.id;
  expect((await client.patch(url,{version:0,problemId:'coupon-validation',code:'function solve() { return null; }',passed:1})).status).toBe(200);
  expect((await client.post(url+'/submit',{version:1})).status).toBe(200);
  const coach=await client.post('/interview-coach/sessions',{profile:'assessment',mode:'guided',minutes:15});expect(coach.status).toBe(201);
  const coachUrl='/interview-coach/sessions/'+coach.json.id;
  const answer=await client.post(coachUrl+'/answer',{version:1,answer:'I would start with a brute-force solution.',selfScore:3});expect(answer.status).toBe(200);
  expect((await client.post(coachUrl+'/finish',{version:answer.json.version})).status).toBe(200);
  const reviews=(await client.get('/revision/overview')).json as RevisionOverview;
  expect(reviews.suggestions.some(s=>s.key==='coding:coupon-validation'&&s.reason.includes('1/'))).toBe(true);
  expect(reviews.suggestions.some(s=>s.key==='interview:triplet-window'&&s.reason.includes('3/10'))).toBe(true);
  const card=await client.post('/revision/suggestions',{key:'coding:coupon-validation'});expect(card.status).toBe(201);
  expect((await client.post('/revision/cards/'+card.json.id+'/rate',{version:0,rating:'good'})).status).toBe(200);
  const resume=await client.post('/salary/resume',{text:'Summary\nBackend developer with four years of experience.\nExperience\nImplemented Node.js and TypeScript REST APIs; reduced latency by 25%. Worked with Redis.\nProjects\nBuilt a MongoDB booking system.\nSkills\nRabbitMQ, JavaScript, PostgreSQL.\nEducation\nBachelor of Technology.',fileName:'QA backend resume'});expect(resume.status).toBe(201);
  const app=await client.post('/applications',{companyName:'Audit Company',role:'Backend Engineer',status:'applied'});expect(app.status).toBe(201);
  const payload={resumeId:resume.json.id,applicationId:app.json.id,days:3,description:'Backend engineer with Node.js, TypeScript, REST APIs, MongoDB and RabbitMQ.'};
  const match=await client.post('/career/preview',payload);expect(match.status).toBe(200);
  const plan=await client.post('/career/plans',{...payload,requestId:crypto.randomUUID(),expectedHash:match.json.hash});expect(plan.status).toBe(201);
  expect((await client.post('/career/plans/'+plan.json.id+'/schedule',{version:0,startDate:today})).json.created).toBe(3);
  const career=(await client.get('/career/overview')).json as CareerOverview;
  expect(career.practice.coding.count).toBe(1);expect(career.practice.coachSelf).toEqual({count:1,average:3});
  expect(career.applications.find(a=>a.id===app.json.id)?.company).toBe('Audit Company');
  const dump=await client.get('/me/export?format=json');expect(dump.status).toBe(200);
  expect(dump.json.learning_curricula).toHaveLength(1);expect(dump.json.coding_attempts).toHaveLength(1);expect(dump.json.interview_coach_sessions).toHaveLength(1);
  expect(dump.json.revision_events).toHaveLength(1);expect(dump.json.career_plans).toHaveLength(1);expect(dump.json.salary_resumes).toHaveLength(1);expect(dump.json.tasks.length).toBeGreaterThanOrEqual(10);
  expect((await other.get('/me/export?format=json')).json.salary_resumes).toHaveLength(0);
  expect((await other.get('/career/plans/'+plan.json.id)).status).toBe(404);
  expect((await client.del('/me',{currentPassword:PASSWORD})).status).toBe(200);
  for(const table of ['learning_curricula','coding_attempts','interview_coach_sessions','learning_reviews','revision_events','career_plans','salary_resumes','tasks']){
   const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM '+table+' WHERE user_id=?').bind(user.id).first<{n:number}>();expect(count?.n,table).toBe(0);
  }
 });
 it('exports additional supported records without credentials and neutralizes CSV formula text',async()=>{
  const {client}=await signup(),{client:other}=await signup();
  const co=await client.post('/companies',{name:'=1+1'});expect(co.status).toBe(201);
  const core=await client.get('/me/export?format=json');expect(core.status).toBe(200);expect(core.json.companies[0].name).toBe('=1+1');expect(core.json.sessions).toBeUndefined();expect(core.json.password_reset_tokens).toBeUndefined();
  expect(core.json.study_tests).toEqual([]);expect(core.json.salary_resumes).toEqual([]);
  const more=await client.get('/me/export?format=json&group=additional');expect(more.status).toBe(200);expect(more.json.user_preferences).toHaveLength(1);expect(more.json.tags).toEqual([]);expect(more.json.sessions).toBeUndefined();
  expect((await client.get('/me/export?format=json&group=invalid')).status).toBe(400);
  expect((await client.get('/me/export?entity=__proto__')).status).toBe(404);
  const csv=await client.get('/me/export?entity=companies');expect(csv.status).toBe(200);expect(csv.json).toContain("'=1+1");expect((await other.get('/me/export?entity=companies')).json).toBeNull();
  expect((await client.get('/me/export?entity=salary_profiles')).status).toBe(200);
 });
});
