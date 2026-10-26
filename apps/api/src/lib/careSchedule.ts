import {appointmentInstant,type CareModule,type CareScheduleItem} from '@progressstack/shared';
import {localParts,addDays} from './dates';
/** Existing source IDs are projected into the viewer's zone; no task/event copies. */
export async function careScheduleItems(db:D1Database,userId:string,from:string,to:string,timezone:string):Promise<CareScheduleItem[]>{
 const now=localParts(Date.now(),timezone);
 const rows=await db.prepare(`SELECT id AS sourceId,module,title,date,time,status,details FROM care_entries WHERE user_id=? AND kind='log' AND module!='study' AND ((module='appointments' AND date BETWEEN ? AND ?) OR (module!='appointments' AND date BETWEEN ? AND ?)) ORDER BY date,time,id`).bind(userId,addDays(from,-1),addDays(to,1),from,to).all<{sourceId:string;module:CareModule;title:string;date:string;time:string;status:string;details:string}>();
 return rows.results.map(({details,...row})=>{
  if(row.module==='appointments'){const at=appointmentInstant({...row,details:JSON.parse(details)},timezone);if(Number.isFinite(at))Object.assign(row,localParts(at,timezone));}
  return {...row,id:`self-care:${row.sourceId}`,source:'self-care' as const,state:row.status==='planned'&&(row.date<now.date||row.date===now.date&&row.time<now.time)?'overdue':row.status,link:`/self-care/${row.module}?entry=${encodeURIComponent(row.sourceId)}`};
 }).filter(r=>r.date>=from&&r.date<=to).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)||a.id.localeCompare(b.id));
}
