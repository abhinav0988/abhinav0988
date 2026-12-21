import { describe,expect,it } from 'vitest';
import { env } from 'cloudflare:test';
import { signup } from './helpers';
import { revisionPlan,revisionStep,COACH_BANK,type RevisionCard,type RevisionSuggestion } from '@progressstack/shared';
const root='/revision';
const personal=()=>({concept:'Node.js',prompt:'Explain the event loop',answer:'It coordinates asynchronous work',requestId:crypto.randomUUID()});
describe('Revision Center',()=>{
 it('calculates spaced repetition and a budgeted overdue-first plan',()=>{
  expect(revisionStep(0,'again')).toEqual({step:0,days:1});
  expect(revisionStep(0,'hard')).toEqual({step:0,days:1});
  expect(revisionStep(0,'good')).toEqual({step:1,days:3});
  expect(revisionStep(0,'easy')).toEqual({step:2,days:7});
  expect(revisionStep(4,'easy')).toEqual({step:4,days:30});
  const card=(id:string,dueDate:string,sourceKind:RevisionCard['sourceKind'],archivedAt:number|null=null)=>({id,dueDate,sourceKind,archivedAt,step:0,version:0,concept:'x',prompt:'x',answer:'x',sourceKey:null,updatedAt:0});
  const out=revisionPlan([card('future','2030-01-02','manual'),card('coding','2029-12-30','coding'),card('interview','2029-12-31','interview'),card('manual','2030-01-01','manual'),card('archived','2029-12-29','mcq',1)],11,'2030-01-01');
  expect(out.plan.map(c=>c.id)).toEqual(['coding','manual']);expect(out.plannedMinutes).toBe(11);
 });
 it('creates private personal cards, rates once, records history and deducts estimated minutes',async()=>{
  const {client}=await signup(),{client:other}=await signup();
  expect((await client.post(root+'/preferences',{minutes:45})).status).toBe(200);expect((await client.get(root+'/overview')).json.budget).toBe(45);expect((await other.get(root+'/overview')).json.budget).toBe(30);
  const body=personal(),first=await client.post(root+'/cards',body);expect(first.status).toBe(201);const c=first.json;
  expect((await client.post(root+'/cards',body)).json.id).toBe(c.id);
  const before=await client.get(root+'/overview?minutes=15');expect(before.status).toBe(200);expect(before.json.plan[0].id).toBe(c.id);expect(before.json.due).toBe(1);expect(before.json.plannedMinutes).toBe(3);
  expect((await other.post(root+'/cards/'+c.id+'/rate',{version:0,rating:'good'})).status).toBe(404);
  const rated=await client.post(root+'/cards/'+c.id+'/rate',{version:0,rating:'easy'});expect(rated.status).toBe(200);expect(rated.json.step).toBe(2);
  expect((await client.post(root+'/cards/'+c.id+'/rate',{version:0,rating:'again'})).status).toBe(409);
  const after=await client.get(root+'/overview?minutes=15');expect(after.json.reviewedToday).toBe(1);expect(after.json.reviewedMinutesToday).toBe(3);expect(after.json.remainingMinutes).toBe(12);expect(after.json.due).toBe(0);expect(after.json.activity).toHaveLength(14);
  const dump=await client.get('/me/export?format=json');expect(dump.json.revision_events).toHaveLength(1);expect(dump.json.revision_events[0].rating).toBe('easy');expect((await other.get(root+'/cards')).json.items).toHaveLength(0);
 });
 it('uses the existing MCQ review card and legacy rating endpoint; archive and restore are versioned',async()=>{
  const {client,user}=await signup();
  const today=(await client.get(root+'/overview')).json.today,id=crypto.randomUUID();
  await env.DB.prepare('INSERT INTO learning_reviews(id,user_id,concept,prompt,answer,due_date,step,version,updated_at) VALUES(?,?,?,?,?,?,0,0,?)').bind(id,user.id,'SQL','What is an index?','A query access path',today,Date.now()).run();
  const legacy=await client.get('/learning-hub/reviews');expect(legacy.json.items[0].id).toBe(id);
  expect((await client.post('/learning-hub/reviews/'+id+'/rate',{version:0,remembered:false})).status).toBe(200);
  expect((await client.get(root+'/overview')).json.reviewedToday).toBe(1);
  expect((await client.post(root+'/cards/'+id+'/archive',{version:1,archived:true})).status).toBe(200);
  expect((await client.get('/learning-hub/reviews')).json.items).toHaveLength(0);
  expect((await client.get(root+'/cards?status=archived&source=mcq')).json.total).toBe(1);
  expect((await client.post(root+'/cards/'+id+'/rate',{version:2,rating:'good'})).status).toBe(409);
  expect((await client.post(root+'/cards/'+id+'/archive',{version:2,archived:false})).status).toBe(200);
  expect((await client.get(root+'/cards?source=mcq')).json.items[0].id).toBe(id);
 });
 it('filters cards, edits active personal cards and rejects stale or foreign edits',async()=>{
  const {client}=await signup(),{client:other}=await signup();
  const c=(await client.post(root+'/cards',personal())).json;
  const changes={concept:'MongoDB',prompt:'Explain compound indexes',answer:'Index prefixes',version:0};
  expect((await other.patch(root+'/cards/'+c.id,changes)).status).toBe(404);
  expect((await client.patch(root+'/cards/'+c.id,changes)).status).toBe(200);
  expect((await client.patch(root+'/cards/'+c.id,changes)).status).toBe(409);
  expect((await client.get(root+'/cards?q=mongodb&source=manual&status=due')).json.total).toBe(1);
  expect((await client.get(root+'/cards?q=Node.js')).json.total).toBe(0);
 });
 it('generates suggestions from latest rated practice, excludes solved or already-added questions',async()=>{
  const {client,user}=await signup(),{client:other}=await signup();const now=Date.now();
  const insert=async(answers:unknown,at:number)=>env.DB.prepare("INSERT INTO coding_attempts(id,user_id,mode,pack_key,title,problem_ids,answers_json,status,version,created_at,submitted_at,updated_at) VALUES(?,?,'practice','seed','Seed','[]',?,'submitted',1,?,?,?)").bind(crypto.randomUUID(),user.id,JSON.stringify(answers),at,at,at).run();
  await insert({'two-sum':{passed:1,total:5},'count-pairs':{passed:2,total:5}},now-1000);
  await insert({'two-sum':{passed:5,total:5},'coupon-validation':{passed:1,total:5}},now);
  await env.DB.prepare("INSERT INTO interview_practice_sessions(id,user_id,pack_key,title,question_ids,answers_json,status,version,created_at,deadline_at,submitted_at,updated_at) VALUES(?,?,'seed','Seed','[]',?,'submitted',1,?,?,?,?)").bind(crypto.randomUUID(),user.id,JSON.stringify({'event-loop':{text:'my answer',selfScore:3}}),now,now+1000,now,now).run();
  const suggestions=(await client.get(root+'/overview')).json.suggestions;
  expect(suggestions.some((x:RevisionSuggestion)=>x.key==='coding:two-sum')).toBe(false);
  expect(suggestions.find((x:RevisionSuggestion)=>x.key==='coding:coupon-validation').reason).toContain('1/5');
  expect(suggestions.find((x:RevisionSuggestion)=>x.key==='interview:event-loop').reason).toContain('3/10');
  expect((await other.get(root+'/overview')).json.suggestions.find((x:RevisionSuggestion)=>x.key==='coding:coupon-validation').reason).toContain('Starter');
  const added=await client.post(root+'/suggestions',{key:'coding:coupon-validation'});expect(added.status).toBe(201);
  expect((await client.post(root+'/suggestions',{key:'coding:coupon-validation'})).json.id).toBe(added.json.id);
  expect((await client.get(root+'/overview')).json.suggestions.some((x:RevisionSuggestion)=>x.key==='coding:coupon-validation')).toBe(false);
 });
 it('uses adaptive interview ratings but does not treat unrated answers as weaknesses',async()=>{
  const {client,user}=await signup(),now=Date.now(),base=COACH_BANK.find(x=>x.id==='coupon')!,other=COACH_BANK.find(x=>x.id==='redis')!;
  const turns=[{question:base.question,base,followUp:false,answer:'An answer',selfScore:9,evaluation:{accuracy:3,depth:4,clarity:5,strengths:[],improvements:['More detail'],followUp:'Explain boundaries'}},{question:other.question,base:other,followUp:false,answer:'Unrated answer',selfScore:null}];
  await env.DB.prepare("INSERT INTO interview_coach_sessions(id,user_id,profile,role,context,mode,plan_json,turns_json,status,version,created_at,deadline_at,updated_at) VALUES(?,?,'backend','','','ai',?,?,'complete',1,?,?,?)").bind(crypto.randomUUID(),user.id,JSON.stringify([base,other]),JSON.stringify(turns),now,now+1000,now).run();
  const s=(await client.get(root+'/overview')).json.suggestions;
  expect(s.find((x:RevisionSuggestion)=>x.key==='interview:coupon').reason).toContain('AI coaching: 4/10');
  expect(s.find((x:RevisionSuggestion)=>x.key==='interview:redis').reason).toContain('Starter');
 });
 it('creates one canonical task per local day and refuses stale dates or empty plans',async()=>{
  const {client,user}=await signup(),today=(await client.get(root+'/overview')).json.today;
  expect((await client.post(root+'/schedule',{today,minutes:30})).status).toBe(400);
  await client.post(root+'/cards',personal());
  expect((await client.post(root+'/schedule',{today:'2000-01-01',minutes:30})).status).toBe(409);
  const r=await client.post(root+'/schedule',{today,minutes:30,time:'19:30'});expect(r.status).toBe(201);expect(r.json.dueDate).toBe(today);expect(r.json.dueTime).toBe('19:30');
  const repeat=await client.post(root+'/schedule',{today,minutes:60,time:'08:00'});expect(repeat.json.id).toBe(r.json.id);expect(repeat.json.durationMin).toBe(30);
  const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM tasks WHERE user_id=?').bind(user.id).first<{n:number}>();expect(count?.n).toBe(1);
  expect((await client.get(root+'/overview')).json.scheduleTask.id).toBe(r.json.id);
 });
});
