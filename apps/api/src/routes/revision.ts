import { Hono } from 'hono';
import { z } from 'zod';
import { REVISION_SOURCES,REVISION_RATINGS,revisionPlan,type RevisionCard,type RevisionBudget,type RevisionDay,type RevisionSource,type RevisionOverview } from '@progressstack/shared';
import type { AppEnv } from '../env';
import { addDays,todayIn } from '../lib/dates';
import { newId,badRequest,conflict,notFound,validate } from '../lib/http';
import { rateReview,REVIEW_SELECT,revisionTaskId } from '../lib/revision';
import { revisionSuggestions } from '../lib/revisionSuggestions';
const budget=z.union([z.literal(15),z.literal(30),z.literal(45),z.literal(60),z.literal(90)]);
const version=z.number().int().nonnegative();
const manual=z.object({concept:z.string().trim().min(1).max(100),prompt:z.string().trim().min(1).max(4000),answer:z.string().trim().min(1).max(8000)});
const taskSelect='SELECT id,due_date AS dueDate,due_time AS dueTime,duration_min AS durationMin,status FROM tasks WHERE id=? AND user_id=?';
export const revisionRoutes=new Hono<AppEnv>();
revisionRoutes.get('/overview',async c=>{
 const user=c.get('userId'),db=c.env.DB,today=todayIn(c.get('tz')),override=c.req.query('minutes');
 const pref=override===undefined?await db.prepare('SELECT daily_minutes AS minutes FROM revision_preferences WHERE user_id=?').bind(user).first<{minutes:number}>():null;
 const b=budget.safeParse(Number(override??pref?.minutes??30));if(!b.success)throw badRequest('Choose a supported revision budget');
 const minutes=b.data as RevisionBudget,id=await revisionTaskId(user,today);
 const [counts,due,activity,suggestions,upcoming,scheduleTask]=await Promise.all([
  db.prepare("SELECT source_kind AS source,SUM(CASE WHEN archived_at IS NULL THEN 1 ELSE 0 END) AS active,SUM(CASE WHEN archived_at IS NULL AND due_date<=? THEN 1 ELSE 0 END) AS due,SUM(CASE WHEN archived_at IS NULL AND due_date<? THEN 1 ELSE 0 END) AS overdue,SUM(CASE WHEN archived_at IS NOT NULL THEN 1 ELSE 0 END) AS archived FROM learning_reviews WHERE user_id=? GROUP BY source_kind").bind(today,today,user).all<{source:RevisionSource;active:number;due:number;overdue:number;archived:number}>(),
  db.prepare(REVIEW_SELECT+' WHERE user_id=? AND archived_at IS NULL AND due_date<=? ORDER BY due_date,step,id LIMIT 100').bind(user,today).all<RevisionCard>(),
  db.prepare("SELECT rated_date AS date,SUM(rating='again') AS again,SUM(rating='hard') AS hard,SUM(rating='good') AS good,SUM(rating='easy') AS easy,COUNT(*) AS total,SUM(CASE source_kind WHEN 'coding' THEN 8 WHEN 'interview' THEN 5 ELSE 3 END) AS estimatedMinutes FROM revision_events WHERE user_id=? AND rated_date BETWEEN ? AND ? GROUP BY rated_date ORDER BY rated_date").bind(user,addDays(today,-13),today).all<RevisionDay>(),
  revisionSuggestions(c),
  db.prepare("SELECT co.name AS company,a.role,i.round,i.scheduled_at AS scheduledAt,i.prep_topics AS prepTopics FROM interviews i JOIN applications a ON a.id=i.application_id AND a.user_id=i.user_id JOIN companies co ON co.id=a.company_id AND co.user_id=i.user_id WHERE i.user_id=? AND i.status='upcoming' AND i.scheduled_at>=? ORDER BY i.scheduled_at LIMIT 1").bind(user,Date.now()).first<RevisionOverview['upcoming']>(),
  db.prepare(taskSelect).bind(id,user).first<NonNullable<RevisionOverview['scheduleTask']>>()
 ]);
 const sources=REVISION_SOURCES.map(source=>{const v=counts.results.find(x=>x.source===source);return {source,active:v?.active??0,due:v?.due??0};});
 const sum=(key:'active'|'due'|'overdue'|'archived')=>counts.results.reduce((n,r)=>n+r[key],0);
 const days=Array.from({length:14},(_,i)=>{const date=addDays(today,i-13);return activity.results.find(x=>x.date===date)??{date,again:0,hard:0,good:0,easy:0,total:0,estimatedMinutes:0};});
 const reviewedMinutesToday=days[13]!.estimatedMinutes,remainingMinutes=Math.max(0,minutes-reviewedMinutesToday);
 const output:RevisionOverview={today,budget:minutes,...revisionPlan(due.results,remainingMinutes,today),reviewedMinutesToday,remainingMinutes,totalActive:sum('active'),due:sum('due'),overdue:sum('overdue'),archived:sum('archived'),reviewedToday:days[13]!.total,activity:days,sources,suggestions,upcoming,scheduleTask};
 return c.json(output);
});
revisionRoutes.post('/preferences',validate('json',z.object({minutes:budget})),async c=>{
 const {minutes}=c.req.valid('json'),now=Date.now();await c.env.DB.prepare('INSERT INTO revision_preferences(user_id,daily_minutes,created_at,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET daily_minutes=excluded.daily_minutes,updated_at=excluded.updated_at').bind(c.get('userId'),minutes,now,now).run();return c.json({ok:true,minutes});
});
revisionRoutes.get('/cards',async c=>{
 const user=c.get('userId'),today=todayIn(c.get('tz')),query=z.object({status:z.enum(['active','due','future','archived']).default('active'),source:z.enum(['all',...REVISION_SOURCES]).default('all'),q:z.string().trim().max(100).default(''),page:z.coerce.number().int().min(1).max(10000).default(1)}).safeParse(c.req.query());
 if(!query.success)throw badRequest('Invalid card filter');const {status,source,q,page}=query.data;
 const where=['user_id=?',status==='archived'?'archived_at IS NOT NULL':'archived_at IS NULL'],args:(string|number)[]=[user];
 if(status==='due'||status==='future'){where.push(status==='due'?'due_date<=?':'due_date>?');args.push(today);}
 if(source!=='all'){where.push('source_kind=?');args.push(source);}
 if(q){where.push('(instr(lower(concept),lower(?))>0 OR instr(lower(prompt),lower(?))>0)');args.push(q,q);}
 const sql=' WHERE '+where.join(' AND '),db=c.env.DB;
 const [count,rows]=await Promise.all([db.prepare('SELECT COUNT(*) AS n FROM learning_reviews'+sql).bind(...args).first<{n:number}>(),db.prepare(REVIEW_SELECT+sql+' ORDER BY due_date,step,id LIMIT 50 OFFSET ?').bind(...args,(page-1)*50).all<RevisionCard>()]);
 return c.json({today,total:count?.n??0,items:rows.results,page});
});
revisionRoutes.post('/cards',validate('json',manual.extend({requestId:z.string().uuid()})),async c=>{
 const b=c.req.valid('json'),user=c.get('userId'),now=Date.now(),key='manual:'+b.requestId;
 const existing=await c.env.DB.prepare(REVIEW_SELECT+' WHERE user_id=? AND source_key=?').bind(user,key).first<RevisionCard>();if(existing){if(existing.concept!==b.concept||existing.prompt!==b.prompt||existing.answer!==b.answer)throw conflict('Save request already used for different content.');return c.json(existing);}
 await c.env.DB.prepare("INSERT INTO learning_reviews(id,user_id,concept,prompt,answer,due_date,step,version,updated_at,source_kind,source_key) VALUES(?,?,?,?,?,?,0,0,?,'manual',?) ON CONFLICT DO NOTHING").bind(newId(),user,b.concept,b.prompt,b.answer,todayIn(c.get('tz')),now,key).run();
 const row=await c.env.DB.prepare(REVIEW_SELECT+' WHERE user_id=? AND source_key=?').bind(user,key).first<RevisionCard>();if(!row)throw conflict('Unable to create card');return c.json(row,201);
});
revisionRoutes.post('/suggestions',validate('json',z.object({key:z.string().min(1).max(120)})),async c=>{
 const {key}=c.req.valid('json'),user=c.get('userId'),db=c.env.DB;
 const existing=await db.prepare(REVIEW_SELECT+' WHERE user_id=? AND source_key=?').bind(user,key).first<RevisionCard>();if(existing)return c.json(existing);
 const card=(await revisionSuggestions(c)).find(s=>s.key===key);if(!card)throw badRequest('Suggestion is no longer available; refresh');
 await db.prepare('INSERT INTO learning_reviews(id,user_id,concept,prompt,answer,due_date,step,version,updated_at,source_kind,source_key) VALUES(?,?,?,?,?,?,0,0,?,?,?) ON CONFLICT DO NOTHING').bind(newId(),user,card.concept,card.prompt,card.answer,todayIn(c.get('tz')),Date.now(),card.sourceKind,key).run();
 const row=await db.prepare(REVIEW_SELECT+' WHERE user_id=? AND source_key=?').bind(user,key).first<RevisionCard>();if(!row)throw conflict('Unable to add suggestion');return c.json(row,201);
});
revisionRoutes.patch('/cards/:id',validate('json',manual.extend({version})),async c=>{
 const b=c.req.valid('json'),user=c.get('userId'),id=c.req.param('id'),db=c.env.DB;
 const row=await db.prepare(REVIEW_SELECT+' WHERE id=? AND user_id=?').bind(id,user).first<RevisionCard>();if(!row)throw notFound('Review');
 if(row.sourceKind!=='manual'||row.archivedAt!==null)throw badRequest('Only active personal cards can be edited');
 const r=await db.prepare("UPDATE learning_reviews SET concept=?,prompt=?,answer=?,step=0,due_date=?,version=version+1,updated_at=? WHERE id=? AND user_id=? AND version=? AND archived_at IS NULL AND source_kind='manual'").bind(b.concept,b.prompt,b.answer,todayIn(c.get('tz')),Date.now(),id,user,b.version).run();
 if(!r.meta.changes)throw conflict('Card changed. Reload.');return c.json(await db.prepare(REVIEW_SELECT+' WHERE id=? AND user_id=?').bind(id,user).first<RevisionCard>());
});
revisionRoutes.post('/cards/:id/archive',validate('json',z.object({version,archived:z.boolean()})),async c=>{
 const b=c.req.valid('json'),user=c.get('userId'),id=c.req.param('id'),db=c.env.DB,now=Date.now();
 const row=await db.prepare(REVIEW_SELECT+' WHERE id=? AND user_id=?').bind(id,user).first<RevisionCard>();if(!row)throw notFound('Review');
 if(row.version!==b.version)throw conflict('Card changed. Reload.');
 const r=await db.prepare('UPDATE learning_reviews SET archived_at=?,version=version+1,updated_at=? WHERE id=? AND user_id=? AND version=?').bind(b.archived?now:null,now,id,user,b.version).run();
 if(!r.meta.changes)throw conflict('Card changed. Reload.');return c.json({ok:true});
});
revisionRoutes.post('/cards/:id/rate',validate('json',z.object({version,rating:z.enum(REVISION_RATINGS)})),async c=>{const b=c.req.valid('json');return c.json(await rateReview(c,c.req.param('id'),b.version,b.rating));});
revisionRoutes.post('/schedule',validate('json',z.object({minutes:budget,today:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional()})),async c=>{
 const b=c.req.valid('json'),user=c.get('userId'),today=todayIn(c.get('tz'));if(b.today!==today)throw conflict('Your local date changed. Refresh the plan.');
 const db=c.env.DB,id=await revisionTaskId(user,today),existing=await db.prepare(taskSelect).bind(id,user).first();if(existing)return c.json(existing);
 const due=await db.prepare('SELECT id FROM learning_reviews WHERE user_id=? AND archived_at IS NULL AND due_date<=? LIMIT 1').bind(user,today).first();if(!due)throw badRequest('No due cards to schedule');
 await db.prepare("INSERT INTO tasks(id,user_id,title,category,priority,due_date,due_time,duration_min,status,done,notes,created_at) VALUES(?,?,'Daily interview revision','revision','medium',?,?,?,'pending',0,'Review due flashcards in Revision Center. Mark this task complete manually after your session.',?) ON CONFLICT DO NOTHING").bind(id,user,today,b.time??null,b.minutes,Date.now()).run();
 const row=await db.prepare(taskSelect).bind(id,user).first();if(!row)throw conflict('Could not create the revision task');return c.json(row,201);
});
