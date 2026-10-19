/** In-app reminders use the existing notification delivery/quiet-hours pipeline. */
export async function selfCareReminders(db: D1Database, now: number) {
  const result = await db.prepare(`SELECT id, user_id, module, title, date, time, repeat, timezone, weekdays FROM care_reminders WHERE enabled = 1`).all<{ id: string; user_id: string; module: string; title: string; date: string; time: string; repeat: string; timezone: string; weekdays: string }>();
  const statements: D1PreparedStatement[] = [];
  for (const r of result.results) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: r.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
    const part = (name: string) => parts.find(p => p.type === name)?.value;
    const date = `${part('year')}-${part('month')}-${part('day')}`;
    const time = `${part('hour')}:${part('minute')}`;
    if (date < r.date || (date === r.date && time < r.time)) continue;
    if (r.repeat !== 'once' && time < r.time) continue;
    if (r.repeat !== 'once' && r.weekdays && !r.weekdays.split(',').includes(String(new Date(date).getUTCDay()))) continue;
    if (!r.weekdays && r.repeat === 'weekly' && new Date(date).getUTCDay() !== new Date(r.date).getUTCDay()) continue;
    const key = `self-care:${r.id}:${r.repeat === 'once' ? r.date : date}`;
    statements.push(db.prepare(`INSERT OR IGNORE INTO notifications (id,user_id,kind,title,link,dedupe_key,created_at) VALUES (?,?, 'self_care_reminder',?,?,?,?)`).bind(crypto.randomUUID(), r.user_id, r.title, `/self-care/${r.module}?view=reminders`, key, now));
  }
  for (let i = 0; i < statements.length; i += 50) await db.batch(statements.slice(i, i + 50));
}
