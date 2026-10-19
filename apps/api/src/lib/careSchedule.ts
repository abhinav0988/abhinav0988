import type { CareModule, CareScheduleItem } from '@progressstack/shared';
import { localParts } from './dates';

/** Read existing activity records; never manufacture task copies or dose completions. */
export async function careScheduleItems(db: D1Database, userId: string, from: string, to: string, timezone: string): Promise<CareScheduleItem[]> {
  const now = localParts(Date.now(), timezone);
  const rows = await db.prepare(`SELECT id AS sourceId, module, title, date, time, status FROM care_entries
    WHERE user_id = ? AND kind = 'log' AND module != 'study' AND date BETWEEN ? AND ?
    ORDER BY date, time, id`)
    .bind(userId, from, to).all<{ sourceId: string; module: CareModule; title: string; date: string; time: string; status: string }>();
  return rows.results.map(row => ({ ...row, id: `self-care:${row.sourceId}`, source: 'self-care',
    state: row.status === 'planned' && (row.date < now.date || (row.date === now.date && row.time < now.time)) ? 'overdue' : row.status,
    link: `/self-care/${row.module}?entry=${encodeURIComponent(row.sourceId)}` }));
}
