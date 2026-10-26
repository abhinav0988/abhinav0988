import { Hono } from 'hono';
import { z } from 'zod';
import { careDate, scheduledCareStreak, readingBooks, readingProgress, readingStats, type CareEntry, type CareModule, type CareModuleStats, type CareMeasurement } from '@progressstack/shared';
import type { AppEnv } from '../env';
import { localParts } from '../lib/dates';
import { validate } from '../lib/http';

export const careInsightsRoutes=new Hono<AppEnv>();
const range=z.object({from:careDate,to:careDate}).refine(v=>v.from<=v.to && Date.parse(v.to)-Date.parse(v.from)<366*86400000,'Choose up to 366 days');
careInsightsRoutes.get('/insights',validate('query',range),async c=>{
  const {from,to}=c.req.valid('query'), user=c.get('userId');
  const now=localParts(Date.now(),c.get('tz'));
  const [logs,library,measurements,categories,habits]=await c.env.DB.batch([
    c.env.DB.prepare(`SELECT module, SUM(status='completed') AS completed, SUM(status='planned') AS planned, SUM(status='skipped') AS skipped, SUM(status='cancelled') AS cancelled,
      SUM(status='planned' AND (date < ? OR (date = ? AND time < ?))) AS overdue,
      COALESCE(SUM(CASE WHEN status='completed' THEN amount ELSE 0 END),0) AS total,
      SUM(CASE WHEN status='completed' THEN COALESCE(json_extract(details,'$.pages'),0) ELSE 0 END) AS pages,
      SUM(CASE WHEN status='completed' THEN COALESCE(json_extract(details,'$.calories'),0) ELSE 0 END) AS calories,
      AVG(CASE WHEN status='completed' THEN amount END) AS average FROM care_entries WHERE user_id=? AND kind='log' AND module!='study' AND NOT (module='reading' AND COALESCE(json_extract(details,'$.readingKind'),'Session') IN ('Annotation','Goals')) AND NOT (module='sleep' AND (COALESCE(json_extract(details,'$.includeAnalytics'),'Yes')='No' OR COALESCE(json_extract(details,'$.sleepKind'),'Sleep')='Plan')) AND date BETWEEN ? AND ? GROUP BY module`).bind(now.date,now.date,now.time,user,from,to),
    c.env.DB.prepare(`SELECT module,SUM(status='active') AS activeItems,SUM(status='completed') AS finishedItems FROM care_entries WHERE user_id=? AND kind='item' AND module!='study' AND NOT (module='reading' AND COALESCE(json_extract(details,'$.readingKind'),'Session') IN ('Annotation','Goals')) AND NOT (module='fitness' AND COALESCE(json_extract(details,'$.fitnessKind'),'Exercise') IN ('Goal','Measurement')) GROUP BY module`).bind(user),
    c.env.DB.prepare(`SELECT module,field,value,date,time,average,minimum,maximum FROM (
      SELECT e.module,j.key AS field,j.atom AS value,e.date,e.time,
      AVG(CASE WHEN e.date>=? THEN j.atom END) OVER(PARTITION BY e.module,j.key) AS average,
      MIN(CASE WHEN e.date>=? THEN j.atom END) OVER(PARTITION BY e.module,j.key) AS minimum,
      MAX(CASE WHEN e.date>=? THEN j.atom END) OVER(PARTITION BY e.module,j.key) AS maximum,
      ROW_NUMBER() OVER(PARTITION BY e.module,j.key ORDER BY e.date DESC,e.time DESC,e.created_at DESC,e.id DESC) AS rank
      FROM care_entries e,json_each(e.details) j WHERE e.user_id=? AND ((e.kind='log' AND e.status='completed' AND NOT (e.module='sleep' AND (COALESCE(json_extract(e.details,'$.includeAnalytics'),'Yes')='No' OR COALESCE(json_extract(e.details,'$.sleepKind'),'Sleep')='Plan'))) OR (e.module='fitness' AND e.kind='item' AND json_extract(e.details,'$.fitnessKind')='Measurement')) AND e.date<=? AND j.type IN ('integer','real')
      AND j.key IN ('bodyWeight','bodyFat','chest','waist','arms','thighs','weight','heartRate','systolic','diastolic','temperature','score','latency','deep','rem')) WHERE rank=1`).bind(from,from,from,user,to),
    c.env.DB.prepare(`SELECT module,COALESCE(json_extract(details,'$.category'),json_extract(details,'$.workoutType'),json_extract(details,'$.mealType'),json_extract(details,'$.recordType'),'Other') AS category,COUNT(*) AS count,SUM(amount) AS total FROM care_entries WHERE user_id=? AND module!='study' AND NOT (module='reading' AND COALESCE(json_extract(details,'$.readingKind'),'Session') IN ('Annotation','Goals')) AND ((kind='log' AND status='completed' AND NOT (module='sleep' AND (COALESCE(json_extract(details,'$.includeAnalytics'),'Yes')='No' OR COALESCE(json_extract(details,'$.sleepKind'),'Sleep')='Plan')) AND date BETWEEN ? AND ?) OR (kind='item' AND status='active')) GROUP BY module,category,kind`).bind(user,from,to),
    c.env.DB.prepare(`SELECT parent_id AS parentId,date,COUNT(*) AS scheduled,SUM(status='completed') AS completed,SUM(status='skipped') AS skipped FROM care_entries WHERE user_id=? AND module='habits' AND kind='log' AND parent_id IS NOT NULL AND status!='cancelled' AND date BETWEEN ? AND ? GROUP BY parent_id,date ORDER BY date`).bind(user,from,to),
  ]);
  const byModule=new Map<string,CareModuleStats>();
  for(const row of logs.results as (Omit<CareModuleStats,'activeItems'|'finishedItems'>)[]) byModule.set(row.module,{...row,activeItems:0,finishedItems:0});
  for(const row of library.results as {module:CareModule;activeItems:number;finishedItems:number}[]) byModule.set(row.module,{completed:0,planned:0,skipped:0,cancelled:0,overdue:0,total:0,pages:0,calories:0,average:null,...byModule.get(row.module),...row});
  // Reading completion is derived from the same saved page ranges on both clients and Reports.
  if(byModule.has('reading')){
    const result=await c.env.DB.prepare(`SELECT id,user_id AS userId,module,kind,repeat,title,date,time,amount,status,parent_id AS parentId,notes,details,file_key AS fileKey,file_name AS fileName,created_at AS createdAt,updated_at AS updatedAt FROM care_entries WHERE user_id=? AND module='reading'`).bind(user).all<Omit<CareEntry,'details'> & {details:string}>();
    const rows:CareEntry[]=result.results.map(e=>({...e,details:JSON.parse(e.details)})),books=readingBooks(rows),stats=readingStats(books,rows,'0000-01-01','9999-12-31'),current=byModule.get('reading')!;
    byModule.set('reading',{...current,finishedItems:stats.finished.length,activeItems:books.filter(b=>b.status==='active'&&!readingProgress(b,rows).finished).length});
  }
  const groups=new Map<string,{date:string;scheduled:number;completed:number;skipped:number}[]>();
  for(const row of habits.results as {parentId:string;date:string;scheduled:number;completed:number;skipped:number}[]) groups.set(row.parentId,[...(groups.get(row.parentId)??[]),row]);
  return c.json({from,to,stats:[...byModule.values()],measurements:measurements.results as CareMeasurement[],categories:categories.results,habitStreaks:[...groups].map(([parentId,rows])=>({parentId,...scheduledCareStreak(rows,now.date)}))});
});
