import { Hono } from 'hono';
import { z } from 'zod';
import { CODING_BANK,CODING_ASSESSMENTS } from '@progressstack/shared';
import { badRequest,conflict,newId,notFound,validate } from '../lib/http';
import type { AppEnv } from '../env';
import type { Ctx } from '../lib/crud';

type Answer={code:string;passed:number|null;total:number;testedAt:number|null};
type Attempt={id:string;mode:'practice'|'timed';packKey:string;title:string;problemIds:string;answers:string;status:'in_progress'|'submitted'|'expired';score:number|null;version:number;createdAt:number;deadlineAt:number|null;submittedAt:number|null;updatedAt:number};
const SELECT='SELECT id,mode,pack_key AS packKey,title,problem_ids AS problemIds,answers_json AS answers,status,score,version,created_at AS createdAt,deadline_at AS deadlineAt,submitted_at AS submittedAt,updated_at AS updatedAt FROM coding_attempts';
const bank=new Map(CODING_BANK.map(p=>[p.id,p]));
const scoreOf=(a:Attempt)=>{
 const ids=JSON.parse(a.problemIds) as string[],answers=JSON.parse(a.answers) as Record<string,Answer>;
 const total=ids.reduce((n,id)=>n+(bank.get(id)?.cases.length??0),0),passed=ids.reduce((n,id)=>n+(answers[id]?.passed??0),0);
 return total?Math.round(passed/total*100):0;
};
const view=(a:Attempt)=>({...a,problemIds:JSON.parse(a.problemIds) as string[],answers:JSON.parse(a.answers) as Record<string,Answer>,serverNow:Date.now(),scoreSource:'browser_practice' as const});
async function read(c:Ctx,id:string){
 const a=await c.env.DB.prepare(SELECT+' WHERE id=? AND user_id=?').bind(id,c.get('userId')).first<Attempt>();
 if(!a)throw notFound('Coding attempt');return a;
}
async function expire(c:Ctx,a:Attempt){
 if(a.status==='in_progress'&&a.deadlineAt!==null&&Date.now()>=a.deadlineAt){
  const now=Date.now();
  await c.env.DB.prepare("UPDATE coding_attempts SET status='expired',score=?,submitted_at=?,updated_at=?,version=version+1 WHERE id=? AND user_id=? AND status='in_progress' AND version=? AND deadline_at<=?").bind(scoreOf(a),now,now,a.id,c.get('userId'),a.version,now).run();
  return read(c,a.id);
 }return a;
}
async function settleExpired(c:Ctx){
 const r=await c.env.DB.prepare(SELECT+" WHERE user_id=? AND status='in_progress' AND deadline_at<=? LIMIT 10").bind(c.get('userId'),Date.now()).all<Attempt>();
 for(const a of r.results)await expire(c,a);
}
export const codingAssessmentRoutes=new Hono<AppEnv>();
codingAssessmentRoutes.get('/attempts',async c=>{
 await settleExpired(c);
 const rows=await c.env.DB.prepare(SELECT+' WHERE user_id=? ORDER BY updated_at DESC LIMIT 100').bind(c.get('userId')).all<Attempt>();
 // Lifetime practice status is computed across saved final attempts, not just the
 // recent 100 shown in history. All test results remain explicitly browser-reported.
 const solved=await c.env.DB.prepare(`SELECT j.key AS problemId,MAX(CASE WHEN json_extract(j.value,'$.passed')=json_extract(j.value,'$.total') AND json_extract(j.value,'$.total')>0 AND a.status IN ('submitted','expired') THEN 1 ELSE 0 END) AS solved,
 COUNT(*) AS attempts FROM coding_attempts a,json_each(a.answers_json) j WHERE a.user_id=? GROUP BY j.key`).bind(c.get('userId')).all<{problemId:string;solved:number;attempts:number}>();
 return c.json({items:rows.results.map(a=>{const v=view(a);return {...v,answers:Object.fromEntries(Object.entries(v.answers).map(([k,x])=>[k,{passed:x.passed,total:x.total,testedAt:x.testedAt}]))};}),progress:solved.results,serverNow:Date.now()});
});
codingAssessmentRoutes.post('/attempts',validate('json',z.object({mode:z.enum(['practice','timed']),key:z.string().max(80)})),async c=>{
 const {mode,key}=c.req.valid('json');let problemIds:string[],title:string,minutes:number|null;
 if(mode==='practice'){const p=bank.get(key);if(!p)throw notFound('Problem');problemIds=[p.id];title=p.title;minutes=null;}
 else{const p=CODING_ASSESSMENTS.find(x=>x.id===key);if(!p)throw notFound('Assessment');problemIds=[...p.problemIds];title=p.title;minutes=p.minutes;}
 await settleExpired(c);
 const user=c.get('userId'),now=Date.now(),id=newId(),deadline=minutes===null?null:now+minutes*60000;
 await c.env.DB.prepare(`INSERT INTO coding_attempts(id,user_id,mode,pack_key,title,problem_ids,created_at,deadline_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`).bind(id,user,mode,key,title,JSON.stringify(problemIds),now,deadline,now).run();
 const a=await c.env.DB.prepare(SELECT+" WHERE user_id=? AND mode=? AND pack_key=? AND status='in_progress'").bind(user,mode,key).first<Attempt>();
 if(!a)throw conflict('Attempt changed; retry');
 return c.json(view(a),a.id===id?201:200);
});
codingAssessmentRoutes.get('/attempts/:id',async c=>c.json(view(await expire(c,await read(c,c.req.param('id'))))));
const draft=z.object({version:z.number().int().nonnegative(),problemId:z.string().max(80),code:z.string().max(20000),passed:z.number().int().nonnegative().nullable()});
codingAssessmentRoutes.patch('/attempts/:id',validate('json',draft),async c=>{
 const a=await expire(c,await read(c,c.req.param('id'))),b=c.req.valid('json');
 if(a.status!=='in_progress'||a.version!==b.version)throw conflict('Attempt ended or changed; reload it');
 const ids=JSON.parse(a.problemIds) as string[],p=bank.get(b.problemId);
 if(!p||!ids.includes(b.problemId))throw badRequest('Problem is not in this attempt');
 if(b.passed!==null&&b.passed>p.cases.length)throw badRequest('Invalid test result');
 const answers=JSON.parse(a.answers) as Record<string,Answer>;
 answers[p.id]={code:b.code,passed:b.passed,total:p.cases.length,testedAt:b.passed===null?null:Date.now()};
 const now=Date.now();
 const result=await c.env.DB.prepare("UPDATE coding_attempts SET answers_json=?,version=version+1,updated_at=? WHERE id=? AND user_id=? AND version=? AND status='in_progress' AND (deadline_at IS NULL OR deadline_at>?)").bind(JSON.stringify(answers),now,a.id,c.get('userId'),b.version,now).run();
 if(!result.meta.changes)throw conflict('Attempt ended or changed; reload it');
 return c.json(view(await read(c,a.id)));
});
codingAssessmentRoutes.post('/attempts/:id/submit',validate('json',z.object({version:z.number().int().nonnegative()})),async c=>{
 const a=await expire(c,await read(c,c.req.param('id'))),b=c.req.valid('json');
 if(a.status!=='in_progress')return c.json(view(a));
 if(a.version!==b.version)throw conflict('Attempt changed; reload');
 const now=Date.now(),result=await c.env.DB.prepare("UPDATE coding_attempts SET status='submitted',score=?,submitted_at=?,updated_at=?,version=version+1 WHERE id=? AND user_id=? AND version=? AND status='in_progress' AND (deadline_at IS NULL OR deadline_at>?)").bind(scoreOf(a),now,now,a.id,c.get('userId'),b.version,now).run();
 if(!result.meta.changes)throw conflict('Attempt ended or changed; reload');
 return c.json(view(await read(c,a.id)));
});
