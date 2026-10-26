import type {Context} from 'hono';
import type {AppEnv} from '../env';
/** Habit-owned rules share the canonical reminder table; history remains in care_entries. */
export async function syncHabitReminders(c:Context<AppEnv>,row:Record<string,unknown>){
 if(row.module!=='habits'||row.kind!=='item')return;
 const user=c.get('userId'),id=`habit:${row.id}`;
 const source=await c.env.DB.prepare("SELECT title,date,time,repeat,status,details FROM care_entries WHERE user_id=? AND id=?").bind(user,row.id).first<{title:string;date:string;time:string;repeat:string;status:string;details:string}>();
 await c.env.DB.prepare('DELETE FROM care_reminders WHERE user_id=? AND id=?').bind(user,`snooze:${id}`).run();
 const details=JSON.parse(source?.details??'{}');
 if(!source||source.status!=='active'||source.repeat==='none'||details.reminderEnabled!=='Yes'||details.habitsKind){await c.env.DB.prepare('DELETE FROM care_reminders WHERE user_id=? AND id=?').bind(user,id).run();return;}
 const pref=await c.env.DB.prepare('SELECT timezone FROM user_preferences WHERE user_id=?').bind(user).first<{timezone:string}>(),now=Date.now();
 await c.env.DB.prepare(`INSERT INTO care_reminders(id,user_id,module,title,date,time,repeat,enabled,timezone,weekdays,created_at,updated_at) VALUES(?,?,'habits',?,?,?,?,1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,date=excluded.date,time=excluded.time,repeat=excluded.repeat,enabled=1,timezone=excluded.timezone,weekdays=excluded.weekdays,updated_at=MAX(care_reminders.updated_at+1,excluded.updated_at) WHERE care_reminders.user_id=excluded.user_id`).bind(id,user,source.title,source.date,source.time,source.repeat,pref?.timezone??'UTC',String(details.weekdays??''),now,now).run();
}
