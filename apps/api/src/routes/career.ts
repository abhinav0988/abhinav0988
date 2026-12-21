import { Hono } from 'hono';
import { z } from 'zod';
import { bodyLimit } from 'hono/body-limit';
import { careerMatch,careerMetric,careerCoachMetrics,type CareerOverview,type CareerPlan,type CareerReport,type CareerApplication,type CareerJobPost,type CareerResume,type CareerDays,type CoachTurn } from '@progressstack/shared';
import type { AppEnv } from '../env';
import type { Ctx } from '../lib/crud';
import { addDays,todayIn } from '../lib/dates';
import { badRequest,conflict,notFound,newId,validate } from '../lib/http';
const days=z.union([z.literal(3),z.literal(5),z.literal(7)]);
const version=z.number().int().nonnegative();
const id=z.string().min(1).max(100);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s;},'Choose a valid date');
const input=z.object({resumeId:id,applicationId:id.nullable().default(null),jobPostId:id.nullable().default(null),company:z.string().trim().max(120).default(''),role:z.string().trim().max(120).default(''),description:z.string().trim().max(20000).default(''),days:days.default(5)});
const create=input.extend({requestId:z.string().uuid(),expectedHash:z.string().regex(/^[a-f0-9]{64}$/).optional()});
const APPS="SELECT a.id,co.name AS company,a.role,a.status,a.applied_date AS appliedDate,a.next_step AS nextStep,a.next_step_date AS nextStepDate,a.updated_at AS updatedAt FROM applications a JOIN companies co ON co.id=a.company_id AND co.user_id=a.user_id";
const PLAN='SELECT id,application_id AS applicationId,resume_id AS resumeId,job_post_id AS jobPostId,company,role,description,report_json AS report,completed_json AS completed,version,archived_at AS archivedAt,created_at AS createdAt,updated_at AS updatedAt FROM career_plans';
type PlanRow=Omit<CareerPlan,'report'|'completed'>&{report:string;completed:string};
const planView=(p:PlanRow):CareerPlan=>({...p,report:JSON.parse(p.report) as CareerReport,completed:JSON.parse(p.completed) as string[]});
const activeStatus="a.status NOT IN ('rejected','withdrawn','selected')";
async function readPlan(c:Ctx,planId:string){const p=await c.env.DB.prepare(PLAN+' WHERE user_id=? AND id=?').bind(c.get('userId'),planId).first<PlanRow>();if(!p)throw notFound('Career plan');return planView(p);}
async function readApplication(c:Ctx,appId:string){const a=await c.env.DB.prepare(APPS+' WHERE a.user_id=? AND a.id=?').bind(c.get('userId'),appId).first<CareerApplication>();if(!a)throw notFound('Application');return a;}
async function hash(value:string){const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return [...new Uint8Array(raw)].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function prepare(c:Ctx,b:z.infer<typeof input>){
 const user=c.get('userId'),db=c.env.DB;
 const resume=await db.prepare('SELECT text FROM salary_resumes WHERE user_id=? AND id=?').bind(user,b.resumeId).first<{text:string}>();if(!resume)throw notFound('Saved resume');
 const app=b.applicationId?await readApplication(c,b.applicationId):null;
 const post=b.jobPostId?await db.prepare('SELECT company,role,description,application_id AS applicationId FROM salary_job_posts WHERE user_id=? AND id=?').bind(user,b.jobPostId).first<{company:string|null;role:string;description:string;applicationId:string|null}>():null;
 if(b.jobPostId&&!post)throw notFound('Saved job description');
 if(app&&post?.applicationId&&post.applicationId!==app.id)throw badRequest('Choose a job description linked to this application or paste the appropriate description.');
 const company=app?.company||post?.company||b.company,role=app?.role||post?.role||b.role,description=(b.description||post?.description||'').trim();
 if(!company||!role||company.length>120||role.length>120)throw badRequest('Enter company and target role.');
 if(description.length<30||description.length>20000)throw badRequest('Job description must contain 30–20,000 characters.');
 return {company,role,description,report:careerMatch(resume.text,description,role,company,b.days as CareerDays)};
}
export const careerRoutes=new Hono<AppEnv>();
careerRoutes.get('/overview',async c=>{
 const user=c.get('userId'),db=c.env.DB,today=todayIn(c.get('tz')),until=addDays(today,14);
 const [applications,resumes,posts,plans,pipeline,outcomes,followUps,counts,coding,fixed,coach]=await Promise.all([
  db.prepare(APPS+' WHERE a.user_id=? ORDER BY a.updated_at DESC LIMIT 150').bind(user).all<CareerApplication>(),
  db.prepare('SELECT id,file_name AS fileName,created_at AS createdAt FROM salary_resumes WHERE user_id=? ORDER BY created_at DESC LIMIT 20').bind(user).all<CareerResume>(),
  db.prepare('SELECT id,company,role,application_id AS applicationId,retrieved_date AS retrievedDate FROM salary_job_posts WHERE user_id=? ORDER BY retrieved_date DESC,created_at DESC LIMIT 50').bind(user).all<CareerJobPost>(),
  db.prepare("SELECT id,company,role,application_id AS applicationId,version,archived_at AS archivedAt,created_at AS createdAt,updated_at AS updatedAt,json_extract(report_json,'$.matchPercent') AS matchPercent,json_array_length(completed_json) AS done,json_array_length(report_json,'$.tasks') AS total FROM career_plans WHERE user_id=? ORDER BY updated_at DESC LIMIT 100").bind(user).all<CareerOverview['plans'][number]>(),
  db.prepare('SELECT status,COUNT(*) AS count FROM applications WHERE user_id=? GROUP BY status').bind(user).all<{status:string;count:number}>(),
  db.prepare('SELECT status,COUNT(*) AS count FROM interviews WHERE user_id=? GROUP BY status').bind(user).all<{status:string;count:number}>(),
  db.prepare(APPS+' WHERE a.user_id=? AND '+activeStatus+' AND a.next_step_date<=? ORDER BY a.next_step_date,a.id LIMIT 100').bind(user,until).all<CareerApplication>(),
  db.prepare("SELECT SUM(a.next_step_date<?) AS overdue,SUM(a.next_step_date=?) AS dueToday,SUM(a.next_step_date>? AND a.next_step_date<=?) AS upcoming FROM applications a WHERE a.user_id=? AND "+activeStatus+' AND a.next_step_date IS NOT NULL').bind(today,today,today,until,user).first<{overdue:number|null;dueToday:number|null;upcoming:number|null}>(),
  db.prepare("SELECT score FROM coding_attempts WHERE user_id=? AND status IN ('submitted','expired') AND score IS NOT NULL ORDER BY updated_at DESC LIMIT 30").bind(user).all<{score:number}>(),
  db.prepare("SELECT score FROM interview_practice_sessions WHERE user_id=? AND status IN ('submitted','expired') AND score IS NOT NULL ORDER BY updated_at DESC LIMIT 30").bind(user).all<{score:number}>(),
  db.prepare("SELECT turns_json AS turns FROM interview_coach_sessions WHERE user_id=? AND status IN ('complete','expired') ORDER BY created_at DESC LIMIT 30").bind(user).all<{turns:string}>()
 ]);
 const data:CareerOverview={today,applications:applications.results,resumes:resumes.results,jobPosts:posts.results,plans:plans.results,pipeline:pipeline.results,interviewOutcomes:outcomes.results,followUps:followUps.results,overdue:counts?.overdue??0,dueToday:counts?.dueToday??0,upcoming:counts?.upcoming??0,practice:{coding:careerMetric(coding.results.map(x=>x.score)),fixedSelf:careerMetric(fixed.results.map(x=>x.score)),...careerCoachMetrics(coach.results.map(x=>JSON.parse(x.turns) as CoachTurn[]))}};
 return c.json(data);
});
careerRoutes.post('/preview',bodyLimit({maxSize:100000}),validate('json',input),async c=>{const p=await prepare(c,c.req.valid('json'));return c.json({...p,hash:await hash(JSON.stringify(p))});});
careerRoutes.post('/plans',bodyLimit({maxSize:100000}),validate('json',create),async c=>{
 const b=c.req.valid('json'),user=c.get('userId'),db=c.env.DB,requestHash=await hash(JSON.stringify(b));
 const previous=await db.prepare('SELECT id,request_hash AS hash FROM career_plans WHERE user_id=? AND request_id=?').bind(user,b.requestId).first<{id:string;hash:string}>();
 if(previous){if(previous.hash!==requestHash)throw conflict('This request was already used for a different plan.');return c.json(await readPlan(c,previous.id));}
 const prepared=await prepare(c,b),now=Date.now(),planId=newId();
 if(b.expectedHash&&b.expectedHash!==await hash(JSON.stringify(prepared)))throw conflict('Resume or job description changed. Preview the updated plan before saving.');
 await db.prepare("INSERT INTO career_plans(id,user_id,application_id,resume_id,job_post_id,company,role,description,report_json,completed_json,version,request_id,request_hash,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,'[]',0,?,?,?,?) ON CONFLICT DO NOTHING").bind(planId,user,b.applicationId,b.resumeId,b.jobPostId,prepared.company,prepared.role,prepared.description,JSON.stringify(prepared.report),b.requestId,requestHash,now,now).run();
 const saved=await db.prepare('SELECT id,request_hash AS hash FROM career_plans WHERE user_id=? AND request_id=?').bind(user,b.requestId).first<{id:string;hash:string}>();if(!saved||saved.hash!==requestHash)throw conflict('Plan changed. Retry with a new request.');
 return c.json(await readPlan(c,saved.id),saved.id===planId?201:200);
});
careerRoutes.get('/plans/:id',async c=>c.json(await readPlan(c,c.req.param('id'))));
careerRoutes.post('/plans/:id/check',validate('json',z.object({version,taskId:z.string().min(1).max(40),done:z.boolean()})),async c=>{
 const p=await readPlan(c,c.req.param('id')),b=c.req.valid('json');if(p.version!==b.version||p.archivedAt!==null)throw conflict('Plan changed or archived. Reload.');if(!p.report.tasks.some(t=>t.id===b.taskId))throw badRequest('Task does not belong to this plan.');
 const completed=new Set(p.completed);if(b.done)completed.add(b.taskId);else completed.delete(b.taskId);
 const r=await c.env.DB.prepare('UPDATE career_plans SET completed_json=?,version=version+1,updated_at=? WHERE user_id=? AND id=? AND version=? AND archived_at IS NULL').bind(JSON.stringify([...completed]),Date.now(),c.get('userId'),p.id,b.version).run();if(!r.meta.changes)throw conflict('Plan changed. Reload.');return c.json(await readPlan(c,p.id));
});
careerRoutes.post('/plans/:id/archive',validate('json',z.object({version,archived:z.boolean()})),async c=>{
 const p=await readPlan(c,c.req.param('id')),b=c.req.valid('json'),now=Date.now();if(p.version!==b.version)throw conflict('Plan changed. Reload.');
 const r=await c.env.DB.prepare('UPDATE career_plans SET archived_at=?,version=version+1,updated_at=? WHERE user_id=? AND id=? AND version=?').bind(b.archived?now:null,now,c.get('userId'),p.id,b.version).run();if(!r.meta.changes)throw conflict('Plan changed. Reload.');return c.json(await readPlan(c,p.id));
});
careerRoutes.delete('/plans/:id',validate('json',z.object({version})),async c=>{
 const p=await readPlan(c,c.req.param('id')),b=c.req.valid('json');if(p.version!==b.version)throw conflict('Plan changed. Reload.');
 const r=await c.env.DB.prepare('DELETE FROM career_plans WHERE user_id=? AND id=? AND version=?').bind(c.get('userId'),p.id,b.version).run();if(!r.meta.changes)throw conflict('Plan changed. Reload.');return c.json({ok:true});
});
careerRoutes.post('/plans/:id/schedule',validate('json',z.object({version,startDate:date})),async c=>{
 const b=c.req.valid('json'),p=await readPlan(c,c.req.param('id')),user=c.get('userId'),db=c.env.DB,today=todayIn(c.get('tz'));
 if(p.version!==b.version||p.archivedAt!==null)throw conflict('Plan changed or archived. Reload.');
 if(b.startDate<today||b.startDate>addDays(today,180))throw badRequest('Choose a start date within the next 180 days.');
 const items=await Promise.all(p.report.tasks.map(async t=>({t,id:await hash(JSON.stringify([user,'career-plan-task',p.id,t.id])),due:addDays(b.startDate,t.day-1)})));
 const results=await db.batch(items.map(({t,id:taskId,due})=>db.prepare("INSERT INTO tasks(id,user_id,title,category,priority,due_date,duration_min,status,done,notes,created_at) SELECT ?,?,?, 'interview','medium',?,?,'pending',0,?,? WHERE EXISTS(SELECT 1 FROM career_plans WHERE id=? AND user_id=? AND version=? AND archived_at IS NULL) ON CONFLICT DO NOTHING").bind(taskId,user,('Prep: '+p.company+' — '+t.title).slice(0,200),due,t.minutes,t.activities.join('\n').slice(0,2000),Date.now(),p.id,user,b.version)));
 const records=await db.prepare('SELECT id,due_date AS dueDate,duration_min AS durationMin,status FROM tasks WHERE user_id=? AND id IN ('+items.map(()=>'?').join(',')+') ORDER BY due_date,id').bind(user,...items.map(i=>i.id)).all();
 if(records.results.length!==items.length)throw conflict('Plan changed while scheduling. Refresh the plan and schedule.');
 return c.json({created:results.reduce((n,r)=>n+(r.meta.changes??0),0),items:records.results});
});
careerRoutes.post('/follow-ups/:id',validate('json',z.object({expectedUpdatedAt:z.number().int().nonnegative(),nextStep:z.string().trim().min(1).max(200).nullable(),nextStepDate:date.nullable()}).refine(b=>(b.nextStep===null)===(b.nextStepDate===null),'Enter both action and date, or clear both.')),async c=>{
 const b=c.req.valid('json'),a=await readApplication(c,c.req.param('id'));if(a.updatedAt!==b.expectedUpdatedAt)throw conflict('Application changed. Refresh before saving.');
 if(['rejected','withdrawn','selected'].includes(a.status))throw badRequest('Follow-ups are only for active applications.');
 if(a.appliedDate&&b.nextStepDate&&b.nextStepDate<a.appliedDate)throw badRequest('Follow-up date cannot be before your applied date.');
 const r=await c.env.DB.prepare('UPDATE applications SET next_step=?,next_step_date=?,updated_at=? WHERE user_id=? AND id=? AND updated_at=? AND status NOT IN (\'rejected\',\'withdrawn\',\'selected\')').bind(b.nextStep,b.nextStepDate,Math.max(Date.now(),a.updatedAt+1),c.get('userId'),a.id,b.expectedUpdatedAt).run();if(!r.meta.changes)throw conflict('Application changed. Refresh before saving.');return c.json(await readApplication(c,a.id));
});
