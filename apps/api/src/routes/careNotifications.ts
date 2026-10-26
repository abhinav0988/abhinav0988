import { appointmentReminderPolicy } from '../lib/appointmentReminders';
import { medicineReminderPolicy } from '../lib/medicineReminders';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../env';
import { careReminders } from '../db/schema';
import { getOwned } from '../lib/crud';
import { addDays, localParts, zonedTimeToUtc } from '../lib/dates';
import { inQuietHours } from '../lib/quietHours';
import { badRequest, validate } from '../lib/http';

export const careNotificationRoutes = new Hono<AppEnv>();
export async function buildCareNotificationPlan(db:D1Database,user:string,now=Date.now()) {
  const [rules, preferences] = await db.batch([
    db.prepare('SELECT * FROM care_reminders WHERE user_id = ? AND enabled = 1 ORDER BY time, id').bind(user),
    db.prepare('SELECT timezone, quiet_hours_enabled AS enabled, quiet_hours_start AS start, quiet_hours_end AS end FROM user_preferences WHERE user_id = ?').bind(user),
  ]);
  const pref = preferences.results[0] as { timezone: string; enabled: number; start: string; end: string } | undefined;
  const metadata=await db.prepare("SELECT id,details FROM care_entries WHERE user_id=? AND module='habits' AND json_extract(details,'$.habitsKind')='ReminderMetadata'").bind(user).all<{id:string;details:string}>();
  const skipped=new Map(metadata.results.map(r=>[r.id.replace('habit-reminder-metadata:',''),String(JSON.parse(r.details).skippedDates||'').split(',')]));
  const items: { id: string; reminderId: string; at: number; title: string; link: string; occurrenceDate:string }[] = [];
  for (const rule of rules.results as { id: string; title: string; module: string; timezone: string; date: string; time: string; repeat: string; weekdays: string; updated_at: number }[]) {
    const policy = await medicineReminderPolicy(db, user, rule.id);
    if (policy && !policy.enabled) continue;
    const appointment=await appointmentReminderPolicy(db,user,rule.id);if(appointment&&!appointment.enabled)continue;
    const today = localParts(now, rule.timezone).date;
    for (let offset = -1; offset < 7; offset++) {
      const date = addDays(today, offset);
      if(skipped.get(rule.id)?.includes(date))continue;
      if (policy?.endDate && date > policy.endDate) continue;
      if (date < rule.date || (rule.repeat === 'once' && date !== rule.date) || (!rule.weekdays && rule.repeat === 'weekly' && new Date(date).getUTCDay() !== new Date(rule.date).getUTCDay())) continue;
      if (rule.repeat !== 'once' && rule.weekdays && !rule.weekdays.split(',').includes(String(new Date(date).getUTCDay()))) continue;
      let at = zonedTimeToUtc(date, rule.time, rule.timezone);
      if(appointment&&!rule.id.startsWith('snooze:')&&at!==appointment.expectedAt)continue;
      if (pref?.enabled && inQuietHours(at, pref.timezone, pref.start, pref.end)) {
        if (pref.start === pref.end) continue;
        const local = localParts(at, pref.timezone);
        at = zonedTimeToUtc(local.time >= pref.start && pref.start > pref.end ? addDays(local.date, 1) : local.date, pref.end, pref.timezone);
      }
      // Android may deliver an inexact alarm after its nominal time. Keep
      // still-valid rules briefly so foreground polling cannot cancel it first.
      if (at <= now - 60 * 60000 || appointment && at >= appointment.deadline) continue;
      items.push({ id: `care:${user}:${rule.id}:${date}:${rule.updated_at}:${at}`, reminderId: rule.id, occurrenceDate:date, at, title: rule.title, link: appointment?.link ?? (rule.id.startsWith('habit-summary:')?'/self-care/habits?view=insights':rule.module==='habits'?`/self-care/habits?reminder=${encodeURIComponent(rule.id)}`:`/self-care/${rule.module}?view=reminders`) });
    }
  }
  return { items: items.sort((a,b) => a.at - b.at).slice(0, 64), horizonDays: 7, lateDeliveryGraceMinutes: 60, limit: 64 };
}
careNotificationRoutes.get('/notification-plan',async c=>c.json(await buildCareNotificationPlan(c.env.DB,c.get('userId'))));
careNotificationRoutes.post('/reminders/:id/snooze', validate('json', z.object({ minutes: z.number().int().min(1).max(1440) }).strict()), async c => {
  const row = await getOwned(c, careReminders, c.req.param('id'), 'reminder');
  const policy = await medicineReminderPolicy(c.env.DB, c.get('userId'), row.id);
  const appointment=await appointmentReminderPolicy(c.env.DB,c.get('userId'),row.id);
  if(appointment&&(!appointment.enabled||Date.now()+c.req.valid('json').minutes*60000>=appointment.deadline))throw badRequest('Snooze must be before the upcoming appointment');
  if (!row.enabled || (policy && !policy.enabled)) throw badRequest('Enable this reminder before snoozing.');
  const now = Date.now(); const date = localParts(now + c.req.valid('json').minutes * 60000, row.timezone);
  // A second tap moves the same one-time reminder instead of creating another.
  const id = `snooze:${row.id.replace(/^snooze:/, '')}`;
  await c.env.DB.prepare(`INSERT INTO care_reminders(id,user_id,module,title,date,time,repeat,enabled,timezone,created_at,updated_at) VALUES(?,?,?,?,?,?,'once',1,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date,time=excluded.time,enabled=1,updated_at=excluded.updated_at WHERE care_reminders.user_id=excluded.user_id`).bind(id,c.get('userId'),row.module, row.title,date.date,date.time,row.timezone,now,now).run();
  return c.json({ id, ...date });
});
