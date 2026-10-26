import { appointmentOffsets, appointmentInstant } from '@progressstack/shared';
import { localParts } from './dates';
import type { Ctx } from './crud';

/** Read the current source, so post-mutation retries reconcile against its latest version. */
export async function syncAppointmentReminders(c:Ctx,row:Record<string,unknown>){
 if(row.module!=='appointments'||row.kind!=='log')return;
 const source=await c.env.DB.prepare('SELECT id,title,date,time,status,details FROM care_entries WHERE id=? AND user_id=?').bind(row.id,c.get('userId')).first<{id:string;title:string;date:string;time:string;status:string;details:string}>();
 const prefix=`appointment:${row.id}:`,snooze=`snooze:${prefix}`,details=source?JSON.parse(source.details):{};
 const offsets=source?.status==='planned'&&details.reminderEnabled==='Yes'?appointmentOffsets(details.reminderOffsets):[];
 const timezone=String(details.timezone||c.get('tz')),now=Date.now();
 const start=source?appointmentInstant({...source,details},timezone):NaN;
 const keep=offsets.map(offset=>prefix+offset);
 const existing=await c.env.DB.prepare('SELECT id,date,time,timezone FROM care_reminders WHERE user_id=? AND substr(id,1,?)=?').bind(c.get('userId'),prefix.length,prefix).all<{id:string;date:string;time:string;timezone:string}>();
 const statements:D1PreparedStatement[]=[];
 // A reschedule invalidates snoozed copies as well as original alarm times.
 const changed=existing.results.some(rule=>{if(!source)return true;const minutes=Number(rule.id.slice(prefix.length)),at=localParts(start-minutes*60000,timezone);return !keep.includes(rule.id)||rule.date!==at.date||rule.time!==at.time||rule.timezone!==timezone;});
 if(!keep.length||changed)statements.push(c.env.DB.prepare('DELETE FROM care_reminders WHERE user_id=? AND substr(id,1,?)=?').bind(c.get('userId'),snooze.length,snooze));
 for(const rule of existing.results)if(!keep.includes(rule.id))statements.push(c.env.DB.prepare('DELETE FROM care_reminders WHERE user_id=? AND id=?').bind(c.get('userId'),rule.id));
 if(source&&Number.isFinite(start))for(const offset of offsets){
  const at=localParts(start-offset*60000,timezone);
  statements.push(c.env.DB.prepare(`INSERT INTO care_reminders(id,user_id,module,title,date,time,repeat,enabled,timezone,created_at,updated_at) VALUES(?,?,'appointments',?,?,?,'once',1,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,date=excluded.date,time=excluded.time,enabled=1,timezone=excluded.timezone,updated_at=MAX(excluded.updated_at,care_reminders.updated_at+1) WHERE care_reminders.user_id=excluded.user_id AND (care_reminders.title!=excluded.title OR care_reminders.date!=excluded.date OR care_reminders.time!=excluded.time OR care_reminders.enabled!=1 OR care_reminders.timezone!=excluded.timezone)`).bind(prefix+offset,c.get('userId'),source.title,at.date,at.time,timezone,now,now));
 }
 if(statements.length)await c.env.DB.batch(statements);
}
export async function appointmentReminderPolicy(db:D1Database,userId:string,id:string){
 const match=/^appointment:(.+):(\d+)$/.exec(id.replace(/^snooze:/,''));if(!match)return null;
 const row=await db.prepare("SELECT date,time,status,details FROM care_entries WHERE user_id=? AND id=? AND module='appointments' AND kind='log'").bind(userId,match[1]).first<{date:string;time:string;status:string;details:string}>();
 if(!row)return {enabled:false,link:'',deadline:0};
 const details=JSON.parse(row.details),deadline=appointmentInstant({...row,details});
 return {enabled:row.status==='planned'&&details.reminderEnabled==='Yes'&&appointmentOffsets(details.reminderOffsets).includes(Number(match[2]))&&deadline>Date.now(),deadline,expectedAt:deadline-Number(match[2])*60000,link:`/self-care/appointments?entry=${encodeURIComponent(match[1])}`};
}
