import {Hono} from 'hono';
import {z} from 'zod';
import {buildCareReport,careDate,appointmentInstant,type CareEntry,type ReportLog} from '@progressstack/shared';
import type {AppEnv} from '../env';
import {validate,badRequest} from '../lib/http';
import {addDays,localParts} from '../lib/dates';
export const careReportsRoutes=new Hono<AppEnv>();
const range=z.object({from:careDate,to:careDate}).strict().refine(r=>r.from<=r.to&&(Date.parse(r.to)-Date.parse(r.from))<366*86400000,'Choose an ordered range of at most 366 days');
careReportsRoutes.get('/reports',validate('query',range),async c=>{
 const {from,to}=c.req.valid('query'),user=c.get('userId'),timezone=c.get('tz'),now=Date.now(),today=localParts(now,timezone).date;
 const days=Math.round((Date.parse(to)-Date.parse(from))/86400000)+1,previousFrom=addDays(from,-days),previousTo=addDays(from,-1);
 // Bound both the query and the response honestly; never silently paginate away report totals.
 const [records,logs,goals,topics]=await c.env.DB.batch([
  c.env.DB.prepare("SELECT id,user_id AS userId,module,kind,title,date,time,amount,status,repeat,parent_id AS parentId,notes,details,file_key AS fileKey,file_name AS fileName,created_at AS createdAt,updated_at AS updatedAt FROM care_entries WHERE user_id=? AND (kind='item' OR date BETWEEN ? AND ?) ORDER BY date,time,id LIMIT 50001").bind(user,addDays(previousFrom,-1),addDays(to,1)),
  c.env.DB.prepare('SELECT l.id,l.log_date AS date,l.category,l.duration_min AS minutes,COALESCE(t.name,\'Unassigned\') AS topic FROM daily_logs l LEFT JOIN study_topics t ON t.id=l.topic_id AND t.user_id=l.user_id WHERE l.user_id=? AND l.log_date BETWEEN ? AND ? ORDER BY l.log_date,l.id LIMIT 50001').bind(user,previousFrom,to),
  c.env.DB.prepare(`SELECT module,target FROM care_goals WHERE user_id=? AND module!='study' UNION ALL SELECT 'study' AS module,daily_study_goal_min AS target FROM user_preferences WHERE user_id=?`).bind(user,user),
  c.env.DB.prepare('SELECT name,status FROM study_topics WHERE user_id=? ORDER BY name').bind(user),
 ]);
 if(records.results.length>50000||logs.results.length>50000)throw badRequest('This report exceeds 50,000 source records. Choose a shorter range.');
 const entries=(records.results as (Omit<CareEntry,'details'>&{details:string})[]).map(row=>{const entry={...row,details:JSON.parse(row.details)} as CareEntry;if(entry.module==='appointments'&&entry.kind==='log'){const at=appointmentInstant(entry,timezone);if(Number.isFinite(at))Object.assign(entry,localParts(at,timezone));}return entry;});
 const input={entries,logs:logs.results as ReportLog[],goals:goals.results as {module:string;target:number}[],topics:topics.results as {name:string;status:string}[],today,timezone,now};
 const report=buildCareReport({...input,from,to}),previous=buildCareReport({...input,from:previousFrom,to:previousTo});
 for(const section of report.sections){const beforeSection=previous.sections.find(s=>s.key===section.key);for(const metric of section.metrics){const before=beforeSection?.metrics.find(m=>m.key===metric.key)?.value;if(metric.caption==='Selected range'&&before!==undefined&&before!==null&&before!==0&&metric.value!==null)metric.caption+=` · ${((metric.value-before)/Math.abs(before)*100).toFixed(1)}% vs preceding range`;}}
 return c.json({...report,comparison:{from:previousFrom,to:previousTo,metrics:report.sections[0].metrics.filter(m=>m.caption!=='Current library').map(m=>{const before=previous.sections[0].metrics.find(p=>p.key===m.key)?.value??null;return {key:m.key,previous:before,current:m.value,changePercent:before!==null&&before!==0&&m.value!==null?(m.value-before)/Math.abs(before)*100:null};})}});
});
