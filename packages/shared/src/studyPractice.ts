import { z } from 'zod';
export const studyQuestionSchema = z
  .object({
    prompt: z.string().trim().min(1).max(2000),
    concept: z.string().trim().min(1).max(200),
    options: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
    correct: z.number().int().min(0).max(5),
    explanation: z.string().max(2000).default(''),
  })
  .refine((q) => q.correct < q.options.length, { message: 'Correct answer must refer to an option', path: ['correct'] });
export const studyTestSchema = z.object({
  operationId: z.string().min(8).max(120).optional(),
  title: z.string().trim().min(1).max(200),
  topicId: z.string().max(64).nullable().optional(),
  questions: z.array(studyQuestionSchema).min(1).max(100),
});
export type StudyQuestion = z.infer<typeof studyQuestionSchema>;
export type StudyTest = { id: string; title: string; topicId: string | null; count: number; createdAt: number };
export type StudyAttempt = {
  id: string;
  testId: string;
  title: string;
  topicId: string | null;
  questions: (Omit<StudyQuestion, 'correct' | 'explanation'> & { correct?: number; explanation?: string })[];
  answers: (number | null)[];
  version: number;
  status: 'draft' | 'submitted';
  score: number | null;
  createdAt: number;
  submittedAt: number | null;
};
export const studyAnswerSchema = z.object({
  version: z.number().int().min(0),
  answers: z.array(z.number().int().min(0).max(5).nullable()).max(100),
});
export const studySubmitSchema = z.object({ version: z.number().int().min(0) });
export function gradeStudy(questions: StudyQuestion[], answers: (number | null)[]) {
  return Math.round((100 * questions.filter((q, i) => q.correct === answers[i]).length) / questions.length);
}

export const studyStartSchema = z.object({ operationId: z.string().min(8).max(120).optional() });
