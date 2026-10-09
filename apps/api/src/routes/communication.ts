import { Hono } from 'hono';
import { communicationEntrySchema, communicationEntryUpdateSchema } from '@progressstack/shared';
import {
  communicationEntries,
  interviews,
  journalEntries,
  studyTopics,
  tasks,
  weakPoints,
} from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned, registerCrud, type Ctx, type Row } from '../lib/crud';
import { recordAssessment } from '../lib/learningLoop';
import { addDays, todayIn } from '../lib/dates';
import { assertOwnFileKey } from '../lib/http';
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
  const [byKind, days, dueReview, practiced] = await DB.batch([
    DB.prepare(
      `SELECT kind, COUNT(*) AS total, SUM(done) AS done, SUM(favorite) AS favorite, COALESCE(SUM(duration_min), 0) AS minutes
       FROM communication_entries WHERE user_id = ? GROUP BY kind`,
    ).bind(userId),
    DB.prepare('SELECT DISTINCT entry_date AS date FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?').bind(
      userId,
      addDays(today, -365),
      today,
    ),
    DB.prepare(
      `SELECT COUNT(*) AS n FROM communication_entries
       WHERE user_id = ? AND next_review_date IS NOT NULL AND next_review_date <= ? AND done = 0`,
    ).bind(userId, today),
    DB.prepare(`SELECT COUNT(*) AS n FROM communication_entries WHERE user_id = ? AND done = 1`).bind(userId),
  ]);
  const k = new Map((byKind.results as Row[]).map((r) => [r.kind as string, r]));
  const get = (kind: string, field: string): number => Number(k.get(kind)?.[field] ?? 0);
  const dates = (days.results as { date: string }[]).map((r) => r.date);
  const since30 = addDays(today, -29);
  const total = [...k.values()].reduce((s, r) => s + Number(r.total ?? 0), 0);
  return c.json({
    total,
    practiced: Number((practiced.results[0] as Row | undefined)?.n ?? 0),
    favorites: [...k.values()].reduce((s, r) => s + Number(r.favorite ?? 0), 0),
    dueReview: Number((dueReview.results[0] as Row | undefined)?.n ?? 0),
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
  filters: {
    kind: communicationEntries.kind,
    category: communicationEntries.category,
    status: communicationEntries.status,
    priority: communicationEntries.priority,
    difficulty: communicationEntries.difficulty,
  },
  boolFilters: { favorite: communicationEntries.favorite, done: communicationEntries.done },
  searchColumns: [
    communicationEntries.title,
    communicationEntries.body,
    communicationEntries.example,
    communicationEntries.topic,
    communicationEntries.notes,
    communicationEntries.originalSentence,
    communicationEntries.word,
    communicationEntries.grammarTopic,
    communicationEntries.speakingTopic,
  ],
  dateColumn: communicationEntries.entryDate,
  sorts: {
    created: communicationEntries.createdAt,
    date: communicationEntries.entryDate,
    title: communicationEntries.title,
    review: communicationEntries.nextReviewDate,
  },
  defaultSort: 'created',
  hasUpdatedAt: true,
  taggable: true,
  titleOf: (r) => r.title,
  createdSummary: (r) => `Added ${KIND_NOUN[r.kind] ?? 'entry'} "${String(r.title).slice(0, 60)}"`,
  searchBody: (r) =>
    [
      r.body,
      r.notes,
      r.originalSentence,
      r.improvedSentence,
      r.originalThought,
      r.word,
      r.meaning,
      r.grammarTopic,
      r.speakingTopic,
    ]
      .filter(Boolean)
      .join(' '),
  async prepare(c, data, existing) {
    const out = { ...(data as Row) };
    if (!existing && !out.entryDate) out.entryDate = todayIn(c.get('tz'));
    if (out.weakPointId) await getOwned(c, weakPoints, out.weakPointId, 'weak point');
    if (out.journalEntryId) await getOwned(c, journalEntries, out.journalEntryId, 'journal entry');
    if (out.studyTopicId) await getOwned(c, studyTopics, out.studyTopicId, 'study topic');
    if (out.taskId) await getOwned(c, tasks, out.taskId, 'task');
    if (out.interviewId) await getOwned(c, interviews, out.interviewId, 'interview');
    assertOwnFileKey(c.get('userId'), out.audioKey, 'audioKey');
    return out;
  },
  async afterUpdate(c, row, _existing, input) {
    await recordCommunicationScore(c, row, input);
  },
});

/** A submitted fluency or grammar score becomes an assessment. Notes-only edits do not. */
async function recordCommunicationScore(c: Ctx, row: Row, input: Record<string, unknown>) {
  const scored = 'fluencyScore' in input || 'grammarScore' in input;
  if (!scored) return;
  const fluency = typeof input.fluencyScore === 'number' ? input.fluencyScore : null;
  const grammar = typeof input.grammarScore === 'number' ? input.grammarScore : null;
  const scores = [fluency, grammar].filter((n): n is number => n !== null);
  if (!scores.length) return;
  const score = Math.min(...scores);
  const concept = String(row.grammarTopic || row.speakingTopic || row.topic || 'Professional English').slice(0, 200);
  await recordAssessment(c, {
    kind: 'communication',
    question: String(row.speakingPrompt || row.title || concept),
    concept,
    category: 'communication',
    score,
    myAnswer: typeof row.whatToImprove === 'string' ? row.whatToImprove : null,
    weakPointId: typeof row.weakPointId === 'string' ? row.weakPointId : null,
    studyTopicId: typeof row.studyTopicId === 'string' ? row.studyTopicId : null,
    targetId: null,
    dedupeKey: `communication:${row.id}:${score}`,
  });
}
