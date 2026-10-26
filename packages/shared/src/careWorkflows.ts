import { z } from 'zod';
import type { CareInput } from './selfCare';
import { careTime } from './selfCare';
const quantity = z.number().finite().min(0).max(100000);
export const mealItemSchema = z.object({
  name: z.string().trim().min(1).max(120), quantity: quantity.positive(), unit: z.enum(['g','ml','serving']),
  basisQuantity: quantity.positive(), calories: quantity, protein: quantity, carbs: quantity,
  fat: quantity, fiber: quantity, sugar: quantity, sodium: quantity,
}).strict();
export type MealItem = z.infer<typeof mealItemSchema>;
export const mealItemsSchema = z.array(mealItemSchema).min(1).max(50);
export const workoutSetSchema = z.object({ exercise: z.string().trim().min(1).max(120), reps: z.number().int().min(0).max(1000), weight: quantity.max(2000), unit: z.enum(['kg','lb']), completed: z.boolean(), restSeconds: z.number().int().min(0).max(3600) }).strict();
export type WorkoutSet = z.infer<typeof workoutSetSchema>;
export const workoutSetsSchema = z.array(workoutSetSchema).max(100);
export const skincareStepSchema = z.object({
  productId: z.string().min(1).max(300), quantity: z.string().trim().min(1).max(100), completed: z.boolean(),
}).strict();
export const skincareStepsSchema = z.array(skincareStepSchema).max(30).refine(rows => new Set(rows.map(row => row.productId)).size === rows.length, 'Use each product once in a routine');
export type SkincareStep = z.infer<typeof skincareStepSchema>;
export const workoutActionSchema = z.object({ action: z.enum(['start','pause','resume','complete','cancel']), version: z.number().int().nonnegative() }).strict();
export const workoutSetActionSchema = z.object({ index: z.number().int().min(0).max(99), completed: z.boolean(), version: z.number().int().nonnegative(), weight: quantity.max(2000).optional(), reps: z.number().int().min(0).max(1000).optional(), unit: z.enum(['kg','lb']).optional() }).strict();
export function mealTotals(items: MealItem[]) {
  const result = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 };
  for (const item of items) for (const key of Object.keys(result) as (keyof typeof result)[]) result[key] += item[key] * item.quantity / item.basisQuantity;
  return Object.fromEntries(Object.entries(result).map(([key, value]) => [key, Math.round(value * 1000) / 1000])) as typeof result;
}
export function parseCareArray<T>(value: string | number | undefined): T[] {
  try { const result: unknown = JSON.parse(String(value ?? '[]')); return Array.isArray(result) ? result as T[] : []; } catch { return []; }
}
/** Same-day times cross midnight when wake time precedes bedtime. Equal times are ambiguous. */
export function sleepMinutes(bedtime: string, wakeTime: string, latency = 0) {
  if (!careTime.safeParse(bedtime).success || !careTime.safeParse(wakeTime).success || !Number.isFinite(latency) || latency < 0) throw new Error('Enter valid bedtime, wake time and nonnegative sleep latency');
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const duration = (minutes(wakeTime) - minutes(bedtime) + 1440) % 1440;
  if (!duration || latency >= duration) throw new Error('Wake time must differ from bedtime and latency must be shorter than time in bed');
  return duration - latency;
}
export function normalizeCareWorkflow(input: CareInput): CareInput {
  const details = { ...input.details }; let amount = input.amount;
  if (input.module === 'food' && details.mealItems !== undefined) {
    const items = mealItemsSchema.parse(JSON.parse(String(details.mealItems)));
    const { calories, ...nutrition } = mealTotals(items); amount = calories;
    Object.assign(details, nutrition, { mealItems: JSON.stringify(items) });
    if (amount > 100000 || Object.values(nutrition).some(value => value > 100000)) throw new Error('Meal nutrition totals exceed the allowed range');
  }
  if (input.module === 'fitness' && details.workoutSets !== undefined) details.workoutSets = JSON.stringify(workoutSetsSchema.parse(JSON.parse(String(details.workoutSets))));
  if (input.module === 'skincare' && details.routineSteps !== undefined) {
    const steps = skincareStepsSchema.parse(JSON.parse(String(details.routineSteps)));
    details.routineSteps = JSON.stringify(steps);
    if (input.kind === 'log') amount = steps.filter(step => step.completed).length;
  }
  if (input.module === 'skincare' && ['Observation','Photo'].includes(String(details.skincareKind))) amount = 0;
  if(input.module==='reading'&&details.readingKind==='Annotation')amount=0;
  if (input.module === 'sleep' && details.sleepKind === 'Plan') amount = 0;
  if (input.module === 'sleep' && input.kind === 'log' && details.bedtime && details.wakeTime && !details.bedDate) amount = sleepMinutes(String(details.bedtime), String(details.wakeTime), Number(details.latency ?? 0));
  if (input.kind === 'item' && details.weekdays) {
    if (!/^[0-6](,[0-6])*$/.test(String(details.weekdays))) throw new Error('Weekdays must be comma-separated numbers, Sunday 0 through Saturday 6');
    details.weekdays = [...new Set(String(details.weekdays).split(','))].sort().join(',');
  }
  return { ...input, amount, details };
}
export type CareAuditEvent = { id: number; entryId: string; action: string; before: CareInput | null; after: CareInput | null; createdAt: number };
