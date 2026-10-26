import { appointmentReminderPolicy } from './appointmentReminders';
import { medicineReminderPolicy } from './medicineReminders';
/** In-app reminders use the existing notification delivery/quiet-hours pipeline. */
export async function selfCareReminders(db: D1Database, now: number) {
  // The in-app inbox must honor the same occurrence skips as the device plan.
  // Metadata is account-scoped because notification rules are processed for all users.
  const metadata = await db.prepare("SELECT user_id,id,details FROM care_entries WHERE module='habits' AND json_extract(details,'$.habitsKind')='ReminderMetadata'").all<{user_id:string;id:string;details:string}>();
  const skipped = new Map(metadata.results.map(row => [JSON.stringify([row.user_id,row.id.slice('habit-reminder-metadata:'.length)]), String(JSON.parse(row.details).skippedDates || '').split(',')]));
  const result = await db.prepare(`SELECT id, user_id, module, title, date, time, repeat, timezone, weekdays FROM care_reminders WHERE enabled = 1`).all<{ id: string; user_id: string; module: string; title: string; date: string; time: string; repeat: string; timezone: string; weekdays: string }>();
  const statements: D1PreparedStatement[] = [];
  for (const r of result.results) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: r.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
    const part = (name: string) => parts.find(p => p.type === name)?.value;
    const date = `${part('year')}-${part('month')}-${part('day')}`;
    const time = `${part('hour')}:${part('minute')}`;
    if (r.module === 'habits' && skipped.get(JSON.stringify([r.user_id,r.id]))?.includes(r.repeat === 'once' ? r.date : date)) continue;
    const appointment=await appointmentReminderPolicy(db,r.user_id,r.id);if(appointment&&!appointment.enabled)continue;
    const policy = await medicineReminderPolicy(db, r.user_id, r.id);
    if (policy && (!policy.enabled || (policy.endDate && date > policy.endDate))) continue;
    if (date < r.date || (date === r.date && time < r.time)) continue;
    if (r.repeat !== 'once' && time < r.time) continue;
    if (r.repeat !== 'once' && r.weekdays && !r.weekdays.split(',').includes(String(new Date(date).getUTCDay()))) continue;
    if (!r.weekdays && r.repeat === 'weekly' && new Date(date).getUTCDay() !== new Date(r.date).getUTCDay()) continue;
    const key = `self-care:${r.id}:${r.repeat === 'once' ? r.date : date}`;
    statements.push(db.prepare(`INSERT OR IGNORE INTO notifications (id,user_id,kind,title,link,dedupe_key,created_at) VALUES (?,?, 'self_care_reminder',?,?,?,?)`).bind(crypto.randomUUID(), r.user_id, r.title, appointment?.link ?? `/self-care/${r.module}?view=reminders`, key, now));
  }
  const low = await db.prepare(`SELECT e.id,e.user_id,CASE WHEN json_extract(e.details,'$.showMedicineName')='No' THEN 'Medicine' ELSE e.title END AS title,e.updated_at FROM care_entries e WHERE e.module='medicine' AND e.kind='item' AND e.status='active' AND json_extract(e.details,'$.refillEnabled')='Yes' AND json_extract(e.details,'$.stock') IS NOT NULL AND MAX(0,json_extract(e.details,'$.stock') - COALESCE((SELECT SUM(d.amount) FROM care_entries d WHERE d.parent_id=e.id AND d.user_id=e.user_id AND d.status='completed'),0)) <= COALESCE(json_extract(e.details,'$.refillAt'),5)`).all<{id:string;user_id:string;title:string;updated_at:number}>();
  for(const item of low.results) statements.push(db.prepare("INSERT OR IGNORE INTO notifications(id,user_id,kind,title,link,dedupe_key,created_at) VALUES(?,?,'self_care_reminder',?,?,?,?)").bind(crypto.randomUUID(),item.user_id,`Refill alert: ${item.title}`,`/self-care/medicine?entry=${encodeURIComponent(item.id)}`,`medicine-refill:${item.id}:${item.updated_at}`,now));
  for (let i = 0; i < statements.length; i += 50) await db.batch(statements.slice(i, i + 50));
}
