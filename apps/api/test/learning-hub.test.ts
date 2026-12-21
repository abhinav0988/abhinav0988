import { describe, expect, it } from 'vitest';
import { signup } from './helpers';
import { env } from 'cloudflare:test';
describe('Learning Hub',()=>{
 it('validates, previews, imports and activates without duplicating or overwriting progress',async()=>{
  const {client,user}=await signup(), {client:other}=await signup();
  const p=await client.post('/learning-hub/preview',{builtin:true});
  expect(p.status,JSON.stringify(p.json)).toBe(200);
  expect(p.json.summary).toMatchObject({days:30,tasks:210,minutes:9000,subjects:21,resources:36,notes:104,tests:6});
  const url='/learning-hub/courses/'+p.json.summary.key;
  expect((await client.post('/learning-hub/import',{builtin:true,expectedHash:'0'.repeat(64)})).status).toBe(409);
  expect((await client.post('/learning-hub/import',{builtin:true,expectedHash:p.json.hash})).status).toBe(201);
  expect((await client.post('/learning-hub/import',{builtin:true,expectedHash:p.json.hash})).json.changed).toBe(false);
  expect((await other.get(url)).status).toBe(404);
  expect((await client.post('/learning-hub/preview',{manifest:{metadata:{}}})).status).toBe(400);
  const course=await client.get(url);
  expect(course.status).toBe(200);
  const day=course.json.course.days[0],t=course.json.course.tasks[0];
  expect((await client.post(url+'/days/'+day.key+'/activate',{date:'2027-02-30'})).status).toBe(400);
  const topic=await client.post('/study-topics',{name:day.previousTitle,category:day.category,estimatedHours:5});
  expect(topic.status,JSON.stringify(topic.json)).toBe(201);
  const existing=await client.post('/tasks',{title:t.previousTitle,category:'study',studyTopicId:topic.json.id,durationMin:t.durationMinutes,dueDate:'2027-01-01'});
  expect(existing.status).toBe(201);
  await env.DB.prepare("UPDATE tasks SET status='complete' WHERE id=? AND user_id=?").bind(existing.json.id,user.id).run();
  const next=await client.post(url+'/days/'+day.key+'/activate',{date:'2027-01-03'});
  expect(next.status,JSON.stringify(next.json)).toBe(200);expect(next.json).toMatchObject({created:6,preserved:2});
  expect((await client.post(url+'/days/'+day.key+'/activate',{date:'2027-01-04'})).json.created).toBe(0);
  const after=await client.get(url);expect(after.json.status[0]).toMatchObject({matchedTasks:7,completedTasks:1,topicId:topic.json.id});
  const untouched=await env.DB.prepare('SELECT due_date,status FROM tasks WHERE id=?').bind(existing.json.id).first();
  expect(untouched).toEqual({due_date:'2027-01-01',status:'complete'});
  const newDay=await client.post(url+'/days/day-02/activate',{date:'2027-01-04'});
  expect(newDay.status,JSON.stringify(newDay.json)).toBe(200);expect(newDay.json.created).toBe(8);
 });
 it('counts only actual planned topics rather than roll-ups and references',async()=>{
  const {client}=await signup();
  for(const [name,role,estimatedHours] of [['Master','rollup',150],['Reference','reference',40],['Day 1','day',5],['Other','standalone',3]] as const){
   expect((await client.post('/study-topics',{name,category:'other',planningRole:role,estimatedHours})).status).toBe(201);
  }
  expect((await client.get('/study-topics/stats')).json.totals).toMatchObject({plannedHours:8,referenceHours:40});
 });
 it('keeps draft content private and schedules missed questions with optimistic concurrency',async()=>{
  const {client}=await signup(),{client:other}=await signup();
  expect((await client.put('/learning-hub/drills/triplets-within-d',{language:'javascript',draft:'return 3;',selfScore:20})).status).toBe(200);
  expect((await client.get('/learning-hub/drills/triplets-within-d')).json.draft).toBe('return 3;');
  expect((await other.get('/learning-hub/drills/triplets-within-d')).json).toBeNull();
  const test=await client.post('/study-practice',{title:'Review QA',questions:[{concept:'Coupon dates',prompt:'Which date boundary is inclusive?',options:['Start','Never','Both','None'],correct:0,explanation:'The start boundary is inclusive.'}]});
  expect(test.status).toBe(201);
  const attempt=await client.post('/study-practice/'+test.json.id+'/start');
  expect((await client.patch('/study-practice/attempts/'+attempt.json.id,{version:0,answers:[1]})).status).toBe(200);
  expect((await client.post('/study-practice/attempts/'+attempt.json.id+'/submit',{version:1})).status).toBe(200);
  const r=(await client.get('/learning-hub/reviews')).json.items[0];expect(r.concept).toBe('Coupon dates');
  expect((await other.post('/learning-hub/reviews/'+r.id+'/rate',{version:0,remembered:true})).status).toBe(404);
  const rated=await client.post('/learning-hub/reviews/'+r.id+'/rate',{version:r.version,remembered:true});expect(rated.status).toBe(200);
  expect(rated.json.dueDate>r.dueDate).toBe(true);
  expect((await client.post('/learning-hub/reviews/'+r.id+'/rate',{version:r.version,remembered:false})).status).toBe(409);
 });
 it('prevents stale note saves and exports private learning data',async()=>{
  const {client}=await signup();
  const n=await client.post('/notes',{title:'Markdown',category:'study',content:'# Heading'});
  expect(n.status).toBe(201);
  const next=await client.patch('/notes/'+n.json.id,{content:'# Updated',version:n.json.updatedAt});
  expect(next.status).toBe(200);
  expect((await client.patch('/notes/'+n.json.id,{content:'stale',version:n.json.updatedAt})).status).toBe(409);
  expect((await client.get('/notes/'+n.json.id)).json.content).toBe('# Updated');
  await client.put('/learning-hub/drills/test',{language:'text',draft:'private',selfScore:10});
  const dump=await client.get('/me/export?format=json');
  expect(dump.status).toBe(200);expect(dump.json.learning_drill_drafts[0].draft).toBe('private');
 });
 it('handles a 100-question failed test in one bounded batch',async()=>{
  const {client}=await signup();
  const test=await client.post('/study-practice',{title:'Large test',questions:Array.from({length:100},(_,i)=>({concept:'Concept '+i,prompt:'Question '+i,options:['A','B','C','D'],correct:0,explanation:'A is correct.'}))});
  expect(test.status).toBe(201);
  const a=await client.post('/study-practice/'+test.json.id+'/start');
  expect((await client.patch('/study-practice/attempts/'+a.json.id,{version:0,answers:Array(100).fill(1)})).status).toBe(200);
  const submitted=await client.post('/study-practice/attempts/'+a.json.id+'/submit',{version:1});
  expect(submitted.status,JSON.stringify(submitted.json)).toBe(200);
  const rows=(await client.get('/learning-hub/reviews')).json.items;
  expect(rows).toHaveLength(100);
  expect((await client.post('/study-practice/attempts/'+a.json.id+'/submit',{version:1})).status).toBe(200);
  expect((await client.get('/learning-hub/reviews')).json.items.every((r:{version:number})=>r.version===0)).toBe(true);
 });
});
