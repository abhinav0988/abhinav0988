import { careFields, type CareModule } from '@progressstack/shared';

type Routine = { id: string; user_id: string; module: CareModule; title: string; date: string; time: string; amount: number; status: string; repeat: string; details: string; notes: string; timezone: string; updated_at: number };
function localDate(now: number, timezone: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
/** Stable occurrence IDs make concurrent writes and cron retries idempotent. Completed history is never overwritten. */
export async function syncCareRoutines(db: D1Database, now = Date.now(), itemId?: string) {
  const rows = await db.prepare(`SELECT e.*, COALESCE(p.timezone, 'UTC') AS timezone FROM care_entries e LEFT JOIN user_preferences p ON p.user_id = e.user_id WHERE e.kind = 'item' ${itemId ? 'AND e.id = ?' : "AND e.repeat != 'none'"}`).bind(...(itemId ? [itemId] : [])).all<Routine>();
  for (const item of rows.results) {
    const today = localDate(now, item.timezone);
    // Rebuild only today's/future pending occurrences after edits; preserve completed, skipped and historical records.
    if (itemId) await db.prepare("DELETE FROM care_entries WHERE user_id = ? AND parent_id = ? AND substr(id,1,?) = ? AND status = 'planned' AND NOT (module = 'fitness' AND COALESCE(json_extract(details,'$.workoutState'),'planned') IN ('in_progress','paused')) AND date >= ?").bind(item.user_id, item.id, `routine:${item.id}:`.length, `routine:${item.id}:`, today).run();
    if (item.module === 'medicine' && itemId) await syncMedicineReminders(db, item, now);
    if (item.module === 'study' || item.status !== 'active' || item.repeat === 'none') continue;
    const allowed = careFields(item.module, 'log');
    const itemDetails = JSON.parse(item.details) as Record<string, string | number>;
    const times = [...new Set([item.time, ...(item.module === 'medicine' && itemDetails.extraTimes ? String(itemDetails.extraTimes).split(',').map(t => t.trim()) : [])])];
    const details = Object.fromEntries(Object.entries(itemDetails).filter(([key]) => allowed.some(f => f.key === key)));
    const writes: D1PreparedStatement[] = [];
    for (let offset = 0; offset < 15; offset++) {
      const date = new Date(`${today}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + offset);
      const key = date.toISOString().slice(0, 10);
      if ((itemDetails.endDate && key > String(itemDetails.endDate)) || (itemDetails.weekdays && !String(itemDetails.weekdays).split(',').includes(String(date.getUTCDay()))) || key < item.date || (item.repeat === 'weekly' && !itemDetails.weekdays && date.getUTCDay() !== new Date(item.date).getUTCDay())) continue;
      for (const [index, time] of times.entries()) writes.push(db.prepare(`INSERT OR IGNORE INTO care_entries (id,user_id,module,kind,title,date,time,amount,status,parent_id,notes,details,created_at,updated_at) SELECT ?,?,?,'log',?,?,?,?,'planned',?,?,?,?,? WHERE EXISTS (SELECT 1 FROM care_entries WHERE id = ? AND status = 'active' AND repeat = ? AND updated_at = ?) AND NOT EXISTS (SELECT 1 FROM care_entries WHERE user_id = ? AND parent_id = ? AND date = ? AND time = ?)`).bind(`routine:${item.id}:${key}${item.module === 'medicine' || index ? ':' + time : ''}`, item.user_id, item.module, item.title, key, time, item.amount, item.id, item.notes, JSON.stringify(details), now, now, item.id, item.repeat, item.updated_at, item.user_id, item.id, key, time));
    }
    for (let offset = 0; offset < writes.length; offset += 40) await db.batch(writes.slice(offset, offset + 40));
  }
}

/** Medicine-owned reminder IDs reuse the existing rule table and notification delivery. */
async function syncMedicineReminders(db: D1Database, item: Routine, now: number) {
  const details = JSON.parse(item.details) as Record<string, string | number>;
  const prefix = `medicine:${item.id}:`;
  // Invalidate obsolete rules and snoozes on edits or pause. Stable IDs prevent duplicates.
  await db.prepare("UPDATE care_reminders SET enabled = 0, updated_at = ? WHERE user_id = ? AND (substr(id,1,?) = ? OR substr(id,1,?) = ?)").bind(now,item.user_id,prefix.length,prefix,('snooze:'+prefix).length,'snooze:'+prefix).run();
  if (item.status !== 'active' || item.repeat === 'none' || details.reminderEnabled !== 'Yes') return;
  const times = [...new Set([item.time,...String(details.extraTimes ?? '').split(',').map(t=>t.trim()).filter(Boolean)])];
  for (const time of times) {
    const id = prefix + time;
    const title = details.showMedicineName === 'No' ? 'Medicine reminder' : item.title;
    await db.prepare(`INSERT INTO care_reminders(id,user_id,module,title,date,time,repeat,enabled,timezone,weekdays,created_at,updated_at) SELECT ?,?,'medicine',?,?,?,?,1,?,?,?,? WHERE EXISTS (SELECT 1 FROM care_entries WHERE id = ? AND status = 'active' AND updated_at = ?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,date=excluded.date,time=excluded.time,repeat=excluded.repeat,enabled=1,timezone=excluded.timezone,weekdays=excluded.weekdays,updated_at=excluded.updated_at`).bind(id,item.user_id,title,item.date,time,item.repeat,item.timezone,String(details.weekdays??''),now,now,item.id,item.updated_at).run();
  }
}
