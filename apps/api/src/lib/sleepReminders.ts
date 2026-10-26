import { careReminders } from '../db/schema';
import { getOwned, type Ctx } from './crud';
export async function saveSleepReminder(c:Ctx,type:'bedtime'|'wake',data:{date:string;time:string;timezone:string;enabled:boolean}){
 const id=`sleep:${c.get('userId')}:${type}`,now=Date.now();
 await c.env.DB.prepare(`INSERT INTO care_reminders(id,user_id,module,title,date,time,repeat,enabled,timezone,created_at,updated_at) VALUES(?,?,'sleep',?,?,?,'daily',?,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date,time=excluded.time,enabled=excluded.enabled,timezone=excluded.timezone,updated_at=MAX(excluded.updated_at,care_reminders.updated_at+1) WHERE care_reminders.user_id=excluded.user_id AND (care_reminders.date!=excluded.date OR care_reminders.time!=excluded.time OR care_reminders.enabled!=excluded.enabled OR care_reminders.timezone!=excluded.timezone)`).bind(id,c.get('userId'),type==='bedtime'?'Sleep Bedtime':'Sleep Wake-up',data.date,data.time,data.enabled?1:0,data.timezone,now,now).run();
 return getOwned(c,careReminders,id,'sleep reminder');
}
export async function syncSleepBedReminder(c:Ctx,row:Record<string,unknown>){const details=(row.details??{}) as Record<string,unknown>;if(row.module==='sleep'&&row.kind==='log'&&details.bedReminder==='Yes'&&details.bedtime)await saveSleepReminder(c,'bedtime',{date:String(details.bedDate??row.date),time:String(details.bedtime),timezone:String(details.timezone??c.get('tz')),enabled:true});}
