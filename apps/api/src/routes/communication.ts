import { Hono } from 'hono';
import { communicationEntrySchema, communicationEntryUpdateSchema } from '@progressstack/shared';
import { communicationEntries } from '../db/schema';
import type { AppEnv } from '../env';
import { registerCrud, type Row } from '../lib/crud';
import { addDays, todayIn } from '../lib/dates';
import { streakFrom } from '../lib/streak';

export const communicationRoutes = new Hono<AppEnv>();

const KIND_NOUN: Record<string, string> = {
  sentence: 'sentence',
  thought: 'thought',
  vocabulary: 'word',
  speaking: 'speaking session',
  grammar: 'grammar topic',
};

communicationRoutes.get('/stats', async (c) => {
  const userId = c.get('userId');
  const today = todayIn(c.get('tz'));
  const DB = c.env.DB;
  const [byKind, days] = await DB.batch([
    DB.prepare(
      `SELECT kind, COUNT(*) AS total, SUM(done) AS done, SUM(favorite) AS favorite, COALESCE(SUM(duration_min), 0) AS minutes
       FROM communication_entries WHERE user_id = ? GROUP BY kind`,
    ).bind(userId),
    DB.prepare('SELECT DISTINCT entry_date AS date FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?').bind(
      userId,
      addDays(today, -365),
      today,
    ),
  ]);
  const k = new Map((byKind.results as Row[]).map((r) => [r.kind as string, r]));
  const get = (kind: string, field: string): number => Number(k.get(kind)?.[field] ?? 0);
  const dates = (days.results as { date: string }[]).map((r) => r.date);
  const since30 = addDays(today, -29);
  return c.json({
    sentences: get('sentence', 'total'),
    practicedSentences: get('sentence', 'done'),
    favoriteSentences: get('sentence', 'favorite'),
    thoughts: get('thought', 'total'),
    vocabulary: get('vocabulary', 'total'),
    vocabularyLearned: get('vocabulary', 'done'),
    speakingSessions: get('speaking', 'total'),
    speakingMinutes: get('speaking', 'minutes'),
    grammarTopics: get('grammar', 'total'),
    grammarCompleted: get('grammar', 'done'),
    streak: streakFrom(dates, today),
    activeDays30: dates.filter((d) => d >= since30).length,
  });
});

registerCrud(communicationRoutes, {
  table: communicationEntries,
  entityType: 'communication',
  noun: 'communication entry',
  createSchema: communicationEntrySchema,
  updateSchema: communicationEntryUpdateSchema,
  filters: { kind: communicationEntries.kind, category: communicationEntries.category },
  boolFilters: { favorite: communicationEntries.favorite, done: communicationEntries.done },
  searchColumns: [communicationEntries.title, communicationEntries.body, communicationEntries.example],
  dateColumn: communicationEntries.entryDate,
  sorts: { created: communicationEntries.createdAt, date: communicationEntries.entryDate, title: communicationEntries.title },
  defaultSort: 'created',
  hasUpdatedAt: true,
  titleOf: (r) => r.title,
  createdSummary: (r) => `Added ${KIND_NOUN[r.kind] ?? 'entry'} "${String(r.title).slice(0, 60)}"`,
  prepare(c, data, existing) {
    if (!existing && !(data as Row).entryDate) return { ...data, entryDate: todayIn(c.get('tz')) };
    return data;
  },
});
