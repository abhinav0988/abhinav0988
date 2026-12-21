import { rateReview } from '../lib/revision';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { curriculumSchema, curriculumSummary, type Curriculum, type LearningDayStatus } from '@progressstack/shared';
import type { AppEnv } from '../env';
import type { Ctx } from '../lib/crud';
import { badRequest, conflict, notFound, validate } from '../lib/http';
import { todayIn } from '../lib/dates';
import bundled from '../data/interview-curriculum.json';
const MAX_BYTES=1_750_000;
const sha=async (s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const keySchema=z.string().regex(/^[a-z0-9][a-z0-9-]{0,119}$/);
const importBody=z.object({builtin:z.literal(true).optional(),manifest:z.unknown().optional(),expectedHash:z.string().regex(/^[a-f0-9]{64}$/).optional()}).refine(b=>Boolean(b.builtin)!==(b.manifest!==undefined),'Choose one curriculum source');
async function decode(body:z.infer<typeof importBody>){
 const parsed=curriculumSchema.safeParse(body.builtin?bundled:body.manifest);
 if(!parsed.success)throw badRequest(parsed.error.issues.slice(0,4).map(i=>i.message).join('; '));
 const json=JSON.stringify(parsed.data);
 if(new TextEncoder().encode(json).length>MAX_BYTES)throw badRequest('Course exceeds the supported import size');
 return {course:parsed.data,json,hash:await sha(json)};
}
type NativeTopic={id:string;name:string;status:string};
type NativeTask={id:string;title:string;status:string;studyTopicId:string|null};
const matching=<T,>(rows:T[],names:(string|undefined)[],get:(r:T)=>string)=>rows.filter(r=>names.includes(get(r)));
async function nativeRows(c:Ctx,course:Curriculum){
 const user=c.get('userId');
 const names=(items:{title:string;previousTitle?:string}[])=>JSON.stringify([...new Set(items.flatMap(i=>[i.title,...(i.previousTitle?[i.previousTitle]:[])]))]);
 const [ts,tasks]=await c.env.DB.batch([
  c.env.DB.prepare('SELECT id,name,status FROM study_topics WHERE user_id=? AND name IN (SELECT value FROM json_each(?))').bind(user,names(course.days)),
  c.env.DB.prepare('SELECT id,title,status,study_topic_id AS studyTopicId FROM tasks WHERE user_id=? AND title IN (SELECT value FROM json_each(?))').bind(user,names(course.tasks)),
 ]);
 return {topics:ts.results as NativeTopic[],tasks:tasks.results as NativeTask[]};
}
function dayMatch(course:Curriculum,day:Curriculum['days'][number],rows:Awaited<ReturnType<typeof nativeRows>>){
 const topics=matching(rows.topics,[day.title,day.previousTitle],r=>r.name);
 const topic=topics.length===1?topics[0]:null;
 let conflictFound=topics.length>1;
 const tasks=day.taskKeys.map(k=>{
  const item=course.tasks.find(t=>t.key===k)!;
  const matches=matching(rows.tasks,[item.title,item.previousTitle],r=>r.title);
  const match=matches.length===1?matches[0]:null;
  if(matches.length>1||(match?.studyTopicId&&match.studyTopicId!==topic?.id))conflictFound=true;
  return {item,match};
 });
 return {topic,tasks,conflict:conflictFound};
}
async function stored(c:Ctx,key:string){
 if(!keySchema.safeParse(key).success)throw badRequest('Invalid course key');
 const row=await c.env.DB.prepare('SELECT manifest_json AS json,content_hash AS hash FROM learning_curricula WHERE user_id=? AND import_key=?').bind(c.get('userId'),key).first<{json:string;hash:string}>();
 if(!row)throw notFound('Course');
 // Only schema-validated snapshots are written by /import. Avoid repeatedly validating 1 MB of notes.
 return {course:JSON.parse(row.json) as Curriculum,hash:row.hash};
}
export const learningHubRoutes=new Hono<AppEnv>();
learningHubRoutes.get('/courses',async c=>{
 const r=await c.env.DB.prepare('SELECT import_key AS key,title,content_hash AS hash,updated_at AS updatedAt FROM learning_curricula WHERE user_id=? ORDER BY updated_at DESC').bind(c.get('userId')).all();
 return c.json({items:r.results,builtinTitle:bundled.metadata.title});
});
learningHubRoutes.post('/preview',bodyLimit({maxSize:MAX_BYTES+25000,onError:c=>c.json({error:'Course file too large'},413)}),validate('json',importBody),async c=>{
 const {course,hash}=await decode(c.req.valid('json'));
 const previous=await c.env.DB.prepare('SELECT content_hash AS hash FROM learning_curricula WHERE user_id=? AND import_key=?').bind(c.get('userId'),course.metadata.importKey).first<{hash:string}>();
 const rows=await nativeRows(c,course);
 const status=course.days.map(d=>dayMatch(course,d,rows));
 return c.json({summary:curriculumSummary(course),hash,action:!previous?'create':previous.hash===hash?'unchanged':'update',nativeMatchedDays:status.filter(d=>d.topic).length,nativeMatchedTasks:status.reduce((n,d)=>n+d.tasks.filter(t=>t.match).length,0),conflictDays:status.filter(d=>d.conflict).length});
});
learningHubRoutes.post('/import',bodyLimit({maxSize:MAX_BYTES+25000,onError:c=>c.json({error:'Course file too large'},413)}),validate('json',importBody),async c=>{
 const body=c.req.valid('json');
 const {course,json,hash}=await decode(body);
 if(body.expectedHash!==hash)throw conflict('Preview this exact course before importing.');
 const user=c.get('userId'),k=course.metadata.importKey;
 const previous=await c.env.DB.prepare('SELECT content_hash AS hash FROM learning_curricula WHERE user_id=? AND import_key=?').bind(user,k).first<{hash:string}>();
 // Preserve every native record and user progress. Curriculum snapshot is the only write.
 const res=await c.env.DB.prepare(`INSERT INTO learning_curricula(user_id,import_key,title,content_hash,manifest_json,updated_at)
 VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,import_key) DO UPDATE SET title=excluded.title,content_hash=excluded.content_hash,manifest_json=excluded.manifest_json,updated_at=excluded.updated_at
 WHERE learning_curricula.content_hash<>excluded.content_hash AND learning_curricula.content_hash=?`).bind(user,k,course.metadata.title,hash,json,Date.now(),previous?.hash??'').run();
 if(!res.meta.changes&&previous?.hash!==hash)throw conflict('Course was changed concurrently; preview again');
 return c.json({summary:curriculumSummary(course),hash,changed:Boolean(res.meta.changes)},previous?200:201);
});
learningHubRoutes.get('/courses/:key',async c=>{
 const {course,hash}=await stored(c,c.req.param('key')), rows=await nativeRows(c,course);
 const status:LearningDayStatus[]=course.days.map(d=>{
  const m=dayMatch(course,d,rows);
  return {key:d.key,topicId:m.topic?.id??null,matchedTasks:m.tasks.filter(t=>t.match).length,completedTasks:m.tasks.filter(t=>t.match?.status==='complete').length,conflict:m.conflict,nativeTaskIds:Object.fromEntries(m.tasks.filter(t=>t.match).map(t=>[t.item.key,t.match!.id]))};
 });
 return c.json({course,hash,status});
});
const activateBody=z.object({date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;})});
learningHubRoutes.post('/courses/:key/days/:dayKey/activate',validate('json',activateBody),async c=>{
 const {course}=await stored(c,c.req.param('key'));
 const d=course.days.find(x=>x.key===c.req.param('dayKey'));
 if(!d)throw notFound('Day');
 const rows=await nativeRows(c,course),m=dayMatch(course,d,rows);
 if(m.conflict)throw conflict('Ambiguous existing records. Resolve duplicate or cross-topic titles in Study Plan/Tasks first.');
 const user=c.get('userId'),now=Date.now(),date=c.req.valid('json').date;
 const id=async (k:string)=>sha(JSON.stringify([user,course.metadata.importKey,k]));
 const topicId=m.topic?.id??await id(d.key);
 const statements:D1PreparedStatement[]=[];
 if(!m.topic)statements.push(c.env.DB.prepare(`INSERT INTO study_topics(id,user_id,name,category,status,estimated_hours,planning_role,start_date,target_date,created_at,updated_at)
 VALUES(?,?,?,?, 'not_started',?,'day',?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind(topicId,user,d.title,d.category,d.plannedMinutes/60,date,date,now,now));
 for(const t of m.tasks){
  if(t.match)continue;
  statements.push(c.env.DB.prepare(`INSERT INTO tasks(id,user_id,title,category,priority,due_date,duration_min,status,study_topic_id,notes,created_at)
 VALUES(?,?,?,'study',?,?,?,'pending',?,?,?) ON CONFLICT(id) DO NOTHING`).bind(await id(t.item.key),user,t.item.title,t.item.priority==='critical'?'high':(['low','medium','high'].includes(t.item.priority)?t.item.priority:'medium'),date,t.item.durationMinutes,topicId,t.item.description,now));
 }
 // Each day is atomic, retries are deterministic; matched existing records are never overwritten.
 const result=statements.length?await c.env.DB.batch(statements):[];
 return c.json({topicId,created:result.reduce((n,r)=>n+(r.meta.changes??0),0),preserved: m.tasks.filter(t=>t.match).length+(m.topic?1:0)});
});
const draftSchema=z.object({language:z.enum(['javascript','typescript','python','sql','mongodb','text']),draft:z.string().max(40000),selfScore:z.number().int().min(0).max(30).nullable()});
learningHubRoutes.get('/drills/:key',async c=>{
 const parsed=keySchema.safeParse(c.req.param('key')); if(!parsed.success)throw badRequest('Invalid drill key');
 const k=parsed.data; const r=await c.env.DB.prepare('SELECT language,draft,self_score AS selfScore,updated_at AS updatedAt FROM learning_drill_drafts WHERE user_id=? AND drill_key=?').bind(c.get('userId'),k).first();
 return c.json(r??null);
});
learningHubRoutes.put('/drills/:key',validate('json',draftSchema),async c=>{
 const k=keySchema.safeParse(c.req.param('key'));if(!k.success)throw badRequest('Invalid drill key');
 const d=c.req.valid('json');
 await c.env.DB.prepare(`INSERT INTO learning_drill_drafts(user_id,drill_key,language,draft,self_score,updated_at) VALUES(?,?,?,?,?,?)
 ON CONFLICT(user_id,drill_key) DO UPDATE SET language=excluded.language,draft=excluded.draft,self_score=excluded.self_score,updated_at=excluded.updated_at`).bind(c.get('userId'),k.data,d.language,d.draft,d.selfScore,Date.now()).run();
 return c.json({ok:true});
});
learningHubRoutes.get('/reviews',async c=>{
 const today=todayIn(c.get('tz'));
 const r=await c.env.DB.prepare('SELECT id,concept,prompt,answer,due_date AS dueDate,step,version FROM learning_reviews WHERE user_id=? AND archived_at IS NULL ORDER BY due_date,id LIMIT 500').bind(c.get('userId')).all();
 return c.json({today,items:r.results});
});
learningHubRoutes.post('/reviews/:id/rate',validate('json',z.object({remembered:z.boolean(),version:z.number().int().nonnegative()})),async c=>{
 const body=c.req.valid('json');return c.json(await rateReview(c,c.req.param('id'),body.version,body.remembered?'good':'again'));
});
