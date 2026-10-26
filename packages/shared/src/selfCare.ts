import { appointmentOffsets, appointmentInstant } from './appointments';
import { z } from 'zod';

export const CARE_MODULES = ['medicine', 'water', 'food', 'fitness', 'skincare', 'sleep', 'reading', 'study', 'health', 'appointments', 'habits'] as const;
export type CareModule = typeof CARE_MODULES[number];
export type CareField = { key: string; label: string; type?: 'number' | 'time' | 'select'; options?: string[]; max?: number };
export type CareDefinition = { label: string; title: string; subtitle: string; icon: string; color: string; unit: string; goal: number; item: string; amount: string; fields: CareField[]; itemFields: CareField[] };
const num = (key: string, label: string, max = 100000): CareField => ({ key, label, type: 'number', max });
const select = (key: string, label: string, options: string[]): CareField => ({ key, label, type: 'select', options });
const SKIN_CONCERN_FIELDS = [['glow','Brightness / Glow'],['pigmentation','Pigmentation'],['darkCircles','Dark Circles'],['breakouts','Acne / Breakouts'],['fineLines','Fine Lines']].map(([key,label]) => num(key, label + ' (your rating 0–5)', 5));
export const CARE: Record<CareModule, CareDefinition> = {
  medicine: { label: 'Medicine', title: 'Medicine Tracker', subtitle: 'Never miss a dose. Keep your medication and dose history together.', icon: 'pill', color: '#0d9488', unit: 'doses', goal: 2, item: 'Medicine', amount: 'Doses', fields: [select('outcome', 'Dose outcome', ['Taken', 'Skipped', 'Missed']), { key: 'dosage', label: 'Dosage' }, { key: 'correctionReason', label: 'Correction reason (when correcting a dose)' }, { key: 'snoozedUntil', label: 'Snoozed until' }], itemFields: [{ key: 'dosage', label: 'Dosage' }, { key: 'extraTimes', label: 'Additional dose times (HH:MM, comma separated)' }, select('category', 'Category', ['Prescription', 'Vitamin / Supplement', 'Over the counter']), select('instructions', 'Instructions', ['After food', 'Before food', 'With food', 'As prescribed']), num('stock', 'Total stock supplied'), num('refillAt', 'Refill alert threshold'), { key: 'stockChangeReason', label: 'Stock adjustment reason' }, select('inventoryUnit', 'Inventory unit', ['tablets', 'capsules', 'doses', 'ml']), select('reminderEnabled', 'Dose reminders', ['Yes', 'No']), select('refillEnabled', 'Refill reminders', ['Yes', 'No']), num('snoozeMinutes', 'Snooze duration (minutes)', 1440), select('showMedicineName', 'Show medicine name in notifications', ['Yes', 'No'])] },
  water: { label: 'Water', title: 'Water Tracking', subtitle: 'Stay hydrated. Build a consistent daily routine.', icon: 'droplet', color: '#3085ff', unit: 'ml', goal: 2500, item: 'Water routine', amount: 'Amount (ml)', fields: [select('label', 'Label', ['Morning', 'Work', 'Lunch', 'Evening', 'Workout', 'Before sleep'])], itemFields: [] },
  food: { label: 'Food', title: 'Food Tracker', subtitle: 'Track your meals, nutrition and eating habits.', icon: 'utensils', color: '#ff8b29', unit: 'kcal', goal: 0, item: 'Recipe / Food', amount: 'Calories (kcal)', fields: [select('mealType', 'Meal type', ['Breakfast', 'Lunch', 'Dinner', 'Snack']), num('protein', 'Protein (g)'), num('carbs', 'Carbs (g)'), num('fat', 'Fat (g)'), num('fiber', 'Fiber (g)'), num('sugar', 'Sugar (g)'), num('sodium', 'Sodium (mg)'), { key: 'ingredients', label: 'Food items and portions' }], itemFields: [num('protein', 'Protein (g)'), num('carbs', 'Carbs (g)'), num('fat', 'Fat (g)'), num('fiber', 'Fiber (g)'), { key: 'ingredients', label: 'Ingredients and portions' }] },
  fitness: { label: 'Gym & Fitness', title: 'Gym & Fitness', subtitle: 'Stay active, get stronger and build consistency.', icon: 'dumbbell', color: '#ed497d', unit: 'min', goal: 30, item: 'Exercise', amount: 'Duration (minutes)', fields: [select('workoutType', 'Workout type', ['Strength', 'Cardio', 'Core', 'Flexibility', 'Custom']), num('sets', 'Sets', 100), num('reps', 'Reps', 1000), num('weight', 'Weight lifted (kg)', 1000), num('calories', 'Calories burned'), num('bodyWeight', 'Body weight (kg)', 1000), num('bodyFat', 'Body fat (%)', 100), num('chest', 'Chest (cm)', 500), num('waist', 'Waist (cm)', 500), num('arms', 'Arms (cm)', 500), num('thighs', 'Thighs (cm)', 500)], itemFields: [select('muscle', 'Muscle group', ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio', 'Flexibility', 'Full body']), { key: 'equipment', label: 'Equipment' }, { key: 'instructions', label: 'Instructions' }, num('sets', 'Target sets', 100), num('reps', 'Target reps', 1000), select('fitnessKind', 'Record type', ['Exercise', 'Measurement', 'Goal']), select('workoutType', 'Workout type', ['Strength', 'Cardio', 'Core', 'Flexibility', 'Custom']), select('goalMetric', 'Goal metric', ['workouts', 'minutes', 'bodyWeight', 'bodyFat', 'chest', 'waist', 'arms', 'thighs']), select('goalPeriod', 'Goal period', ['Week', 'Month']), num('goalTarget', 'Target'), num('goalStart', 'Starting value'), num('bodyWeight', 'Body weight (kg)', 1000), num('bodyFat', 'Body fat (%)', 100), num('chest', 'Chest (cm)', 500), num('waist', 'Waist (cm)', 500), num('arms', 'Arms (cm)', 500), num('thighs', 'Thighs (cm)', 500)] },
  skincare: { label: 'Skincare', title: 'Skincare Tracker', subtitle: 'Track your routine, products and progress.', icon: 'sparkles', color: '#10B981', unit: 'steps', goal: 4, item: 'Product', amount: 'Steps completed', fields: [select('skincareKind', 'Record type', ['Usage','Routine','Observation','Photo']), select('viewpoint', 'Photo angle', ['Front','Left','Right','Other']), ...SKIN_CONCERN_FIELDS, select('routine', 'Routine', ['Morning', 'Night']), select('mood', 'Skin mood', ['Good', 'Dry', 'Oily', 'Sensitive', 'Breakout']), num('score', 'Self-rated skin score', 100)], itemFields: [select('skincareKind', 'Record type', ['Product','Routine']), select('frequency', 'Usage frequency', ['Once Daily','Twice Daily','As Needed','Weekly']), select('routine', 'Routine', ['Morning','Night']), { key: 'brand', label: 'Brand' }, select('category', 'Category', ['Cleanser', 'Toner', 'Serum', 'Moisturizer', 'Sunscreen', 'Eye cream', 'Other']), select('skinType', 'Skin type', ['Normal', 'Dry', 'Oily', 'Combination', 'Sensitive']), { key: 'purpose', label: 'Purpose' }, { key: 'expiryDate', label: 'Expiry date (YYYY-MM-DD)' }, num('price', 'Price')] },
  sleep: { label: 'Sleep', title: 'Sleep Tracker', subtitle: 'Understand your nights and build a restful routine.', icon: 'moon', color: '#6366f1', unit: 'min', goal: 480, item: 'Sleep routine', amount: 'Time asleep (minutes)', fields: [select('sleepKind','Sleep record type',['Sleep','Plan']),{ key: 'bedtime', label: 'Bedtime', type: 'time' }, { key: 'wakeTime', label: 'Wake time', type: 'time' }, select('quality', 'Sleep quality', ['Poor', 'Fair', 'Good', 'Great']), num('latency', 'Minutes to fall asleep', 1440), num('deep', 'Deep sleep (minutes)', 1440), num('rem', 'REM sleep (minutes)', 1440), num('light', 'Reported light sleep (minutes)', 1440), { key:'stageSource',label:'Stage measurement source' }, select('includeAnalytics','Include in analytics',['Yes','No']), select('bedReminder','Bedtime reminder association',['Yes','No']), { key:'caffeine',label:'Recorded caffeine use' }, num('screenMinutes','Evening screen time (minutes)',1440), num('exerciseMinutes','Exercise (minutes)',1440), select('stress','Recorded stress',['Low','Moderate','High']), num('roomTemperature','Room temperature (°C)',60), { key:'environment',label:'Recorded sleep environment' }, { key: 'bedDate', label: 'Bed date (YYYY-MM-DD)' }, { key: 'wakeDate', label: 'Wake date (YYYY-MM-DD)' }, { key: 'timezone', label: 'Sleep timezone (IANA, e.g. Asia/Riyadh)' }], itemFields: [select('sleepKind','Sleep record type',['Plan'])] },
  reading: { label: 'Reading', title: 'Reading Tracker', subtitle: 'Read more. Learn more. Grow every day.', icon: 'book-open', color: '#8B5CF6', unit: 'min', goal: 30, item: 'Book', amount: 'Reading time (minutes)', fields: [num('pages', 'Pages read'), { key: 'highlight', label: 'Highlight / takeaway' }], itemFields: [{ key: 'author', label: 'Author' }, { key: 'category', label: 'Category' }, { key: 'isbn', label: 'ISBN' }, num('totalPages', 'Total pages'), num('currentPage', 'Current page')] },
  study: { label: 'Study', title: 'Study Tracker', subtitle: 'Track your study time, topics and learning progress.', icon: 'graduation-cap', color: '#0bb884', unit: 'min', goal: 120, item: 'Topic', amount: 'Study time (minutes)', fields: [select('sessionType', 'Session type', ['Study', 'Practice', 'Revision', 'Test']), { key: 'subtopic', label: 'Subtopic' }, num('questions', 'Questions attempted'), num('correct', 'Correct answers')], itemFields: [{ key: 'category', label: 'Subject' }, { key: 'subtopics', label: 'Subtopics' }, num('progress', 'Progress (%)', 100), { key: 'resource', label: 'Resource reference' }] },
  health: { label: 'Health Records', title: 'Health Records', subtitle: 'Keep health notes, measurements and records in one place.', icon: 'heart-pulse', color: '#F43F5E', unit: 'records', goal: 1, item: 'Health record', amount: 'Records', fields: [num('systolic', 'Systolic (mmHg)', 400), num('diastolic', 'Diastolic (mmHg)', 300), num('heartRate', 'Heart rate (bpm)', 300), num('weight', 'Weight (kg)', 1000), num('temperature', 'Temperature (°C)', 50)], itemFields: [select('recordType', 'Type', ['Lab report', 'Prescription', 'Condition', 'Allergy', 'Vaccination', 'General note', 'Profile', 'Preventive care']), num('age', 'Age (years)', 150), num('height', 'Height (cm)', 300), select('bloodGroup', 'Blood group', ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']), { key: 'doctor', label: 'Doctor' }, { key: 'facility', label: 'Hospital / lab' }, { key: 'vaccine', label: 'Vaccine name' }, num('doseNumber', 'Vaccine dose number', 100), { key: 'administeredDate', label: 'Administered date (YYYY-MM-DD)' }, { key: 'nextDoseDate', label: 'Next dose date (YYYY-MM-DD)' }, { key: 'reaction', label: 'Reaction / allergy details' }] },
  appointments: { label: 'Appointments', title: 'Appointments', subtitle: 'Plan and manage your health and personal appointments.', icon: 'calendar-days', color: '#6651ff', unit: 'visits', goal: 1, item: 'Provider', amount: 'Visits', fields: [select('type', 'Appointment type', ['Doctor consultation', 'Lab test', 'Physiotherapy', 'Dental', 'Eye checkup', 'Other']), { key: 'doctor', label: 'Doctor / provider' }, { key: 'facility', label: 'Hospital / location' }, select('visitType', 'Visit type', ['In person', 'Online', 'Phone']), num('duration', 'Duration (minutes)', 1440), { key: 'specialty', label: 'Specialty' }, { key: 'customType', label: 'Custom appointment type' }, { key: 'timezone', label: 'Appointment timezone' }, select('reminderEnabled', 'Appointment reminders', ['Yes','No']), { key: 'reminderOffsets', label: 'Remind before (minutes, comma separated)' }, { key: 'reason', label: 'Reason' }, { key: 'followUpOf', label: 'Previous appointment reference' }, { key: 'cancellationReason', label: 'Cancellation reason' }], itemFields: [{ key: 'specialty', label: 'Specialty' }, { key: 'facility', label: 'Hospital / location' }, { key: 'contact', label: 'Contact' }] },
  habits: { label: 'Habits & Reminders', title: 'Habits & Reminders', subtitle: 'Build better habits. Make time for what matters.', icon: 'leaf', color: '#12ba8d', unit: 'habits', goal: 5, item: 'Habit', amount: 'Completions', fields: [{key:'category',label:'Category'}], itemFields: [{key:'category',label:'Category'}, { key: 'frequency', label: 'Goal / frequency' }] },
};
export const careDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v, 'Use a valid date');
export const careTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const detail = z.record(z.union([z.string().max(30000), z.number().finite().min(0).max(Number.MAX_SAFE_INTEGER)]));
export const careEntrySchema = z.object({
  repeat: z.enum(['none', 'daily', 'weekly']).default('none'),
  module: z.enum(CARE_MODULES), kind: z.enum(['log', 'item']).default('log'), title: z.string().trim().min(1).max(160),
  date: careDate, time: careTime.default('09:00'), amount: z.number().finite().min(0).max(100000).default(1),
  status: z.enum(['planned', 'completed', 'skipped', 'cancelled', 'active', 'paused']).default('completed'),
  parentId: z.string().max(100).nullable().default(null), notes: z.string().max(10000).default(''),
  details: detail.default({}), fileKey: z.string().max(500).nullable().default(null), fileName: z.string().max(200).nullable().default(null),
}).strict();
export type CareInput = z.infer<typeof careEntrySchema>;
export type CareEntry = CareInput & { id: string; userId: string; createdAt: number; updatedAt: number; usage?: { logs: number; amount: number; pages: number; remaining: number | null; lastDate: string | null } };
export const careGoalSchema = z.object({ target: z.number().finite().positive().max(100000) }).strict();
export const careReminderSchema = z.object({ weekdays: z.string().max(13).regex(/^$|^[0-6](,[0-6])*$/, 'Use comma-separated weekdays, Sunday 0 through Saturday 6').default('').transform(v => [...new Set(v.split(',').filter(Boolean))].sort().join(',')), module: z.enum(CARE_MODULES), title: z.string().trim().min(1).max(160), date: careDate, time: careTime, repeat: z.enum(['once', 'daily', 'weekly']).default('daily'), enabled: z.boolean().default(true), timezone: z.string().max(100).refine(v => { try { new Intl.DateTimeFormat('en', { timeZone: v }); return true; } catch { return false; } }, 'Invalid timezone') }).strict();
export type CareReminder = z.infer<typeof careReminderSchema> & { id: string; userId: string; createdAt: number; updatedAt: number };
export type CareDaily = { module: CareModule; date: string; total: number; completed: number; planned: number };
export type CareSummary = { from: string; to: string; days: number; daily: CareDaily[]; goals: { module: CareModule; target: number }[]; nutrition: { protein: number; carbs: number; fat: number; fiber: number }; inventory: { module: CareModule; count: number }[] };
export const careFields = (module: CareModule, kind: 'log' | 'item'): CareField[] => [
  ...(kind === 'item' ? CARE[module].itemFields : CARE[module].fields),
  ...(kind === 'item' ? [{ key: 'weekdays', label: 'Selected weekdays (0 Sunday … 6 Saturday, comma separated)' }, { key: 'endDate', label: 'End date (YYYY-MM-DD, optional)' }] : []),
  ...(module === 'habits' ? [{key:'habitIcon',label:'Habit icon'},{key:'habitColor',label:'Habit color'},{key:'goal',label:'Habit goal'},select('reminderEnabled','Habit reminders',['Yes','No']),num('minutes','Recorded minutes'),{key:'scheduleHistory',label:'Schedule history'}] : []),
  ...(module === 'reading' ? [select('readingKind','Reading record type',['Book','Session','Annotation','Goals']),{key:'targetDate',label:'Target finish date'},{key:'finishedDate',label:'Finished date'},{key:'bookTitle',label:'Book title snapshot'},{key:'bookAuthor',label:'Book author snapshot'},{key:'bookCategory',label:'Book category snapshot'},{key:'timezone',label:'Timezone'},select('sessionMode','Session mode',['Manual','Timer']),{key:'startDate',label:'Session start date'},{key:'endDate',label:'Session end date'}, {key:'startTime',label:'Start time',type:'time' as const},{key:'endTime',label:'End time',type:'time' as const},num('pageStart','Starting page'),num('pageEnd','Ending page'),num('monthlyBooks','Monthly book goal'),num('yearlyBooks','Yearly book goal')] : []),
  ...(module === 'reading' && kind === 'log' ? [select('noteType', 'Note type', ['Note', 'Highlight', 'Bookmark']), num('page', 'Page')] : []),
];
export function validateCareDetails(input: CareInput): string | null {
  if(input.module==='habits'&&input.kind==='item'&&!input.details.habitsKind){
    if(input.details.habitColor&&!/^#[0-9a-f]{6}$/i.test(String(input.details.habitColor)))return 'Choose a valid habit color';
    if(input.details.reminderEnabled==='Yes'&&input.repeat==='none')return 'Choose a daily or weekly schedule for habit reminders';
  }
  if (input.module === 'skincare') {
    const role = String(input.details.skincareKind ?? (input.details.routineSteps !== undefined ? 'Routine' : input.kind === 'item' ? 'Product' : 'Usage'));
    if (role === 'Photo' && !input.fileKey) return 'Choose a progress photograph';
    if (role === 'Usage' && input.details.skincareKind === 'Usage' && !input.parentId) return 'Choose a saved product';
    if (role === 'Observation' && !input.notes.trim() && !['mood','score','glow','pigmentation','darkCircles','breakouts','fineLines'].some(k => input.details[k] !== undefined)) return 'Enter a skin observation or rating';
    if (role !== 'Routine' && input.details.routineSteps !== undefined) return 'Routine steps belong to a routine';
    if (role !== 'Product' && input.kind === 'item' && role !== 'Routine') return 'Invalid skincare library role';
  }
  if (input.module === 'fitness' && ['Goal', 'Measurement'].includes(String(input.details.fitnessKind))) {
    if (input.kind !== 'item' || input.repeat !== 'none') return 'Fitness goals and measurements must be non-repeating library records';
    if (input.details.fitnessKind === 'Goal' && (!input.details.goalMetric || Number(input.details.goalTarget ?? 0) <= 0)) return 'Choose a goal metric and positive target';
    if (input.details.fitnessKind === 'Goal' && input.details.goalMetric === 'workouts' && !Number.isInteger(input.details.goalTarget)) return 'Workout frequency targets must be whole numbers';
    if (input.details.fitnessKind === 'Goal' && !['workouts','minutes'].includes(String(input.details.goalMetric)) && Number(input.details.goalStart ?? 0) <= 0) return 'Enter a positive recorded starting value for this measurement goal';
    if (input.details.fitnessKind === 'Measurement' && !['bodyWeight','bodyFat','chest','waist','arms','thighs'].some(key => typeof input.details[key] === 'number')) return 'Enter at least one body measurement';
  }
  if (input.module === 'medicine' && input.kind === 'item' && input.details.reminderEnabled === 'Yes' && input.repeat === 'none') return 'Choose a daily or weekly frequency to enable scheduled dose reminders';
  if (input.module === 'medicine' && input.kind === 'item' && input.details.snoozeMinutes !== undefined && Number(input.details.snoozeMinutes) < 1) return 'Snooze duration must be at least one minute';
  if (input.kind === 'item' && input.details.endDate && (!careDate.safeParse(input.details.endDate).success || String(input.details.endDate) < input.date)) return 'End date must be a valid date on or after the start date';
  if (input.kind === 'log' && input.repeat !== 'none') return 'Only library items can repeat';
  if (input.module === 'appointments' && input.kind === 'log') {
    if(input.details.duration!==undefined&&(!Number.isInteger(input.details.duration)||Number(input.details.duration)<1))return 'Duration must be a whole number from 1 to 1440 minutes';
    try{appointmentOffsets(input.details.reminderOffsets);if(input.details.timezone&&!Number.isFinite(appointmentInstant(input)))return 'Choose an existing local appointment time';}catch(error){return error instanceof Error?error.message:'Invalid appointment settings';}
  }
  if (input.module === 'health' && input.kind === 'log') {
    const d = input.details;
    if ((d.systolic !== undefined) !== (d.diastolic !== undefined)) return 'Enter both systolic and diastolic blood pressure';
    for (const k of ['systolic','diastolic','heartRate','weight','temperature']) if (d[k] !== undefined && (typeof d[k] !== 'number' || !Number.isFinite(d[k]) || Number(d[k]) <= 0)) return 'Measurements must be positive numbers';
  }
  const fields = careFields(input.module, input.kind);
  for (const [key, value] of Object.entries(input.details)) {
    const field = fields.find(f => f.key === key);
    if (!field) {
      if (input.module === 'skincare' && key === 'routineSteps' && typeof value === 'string') continue;
      if (input.module === 'food' && key === 'mealItems' && typeof value === 'string') continue;
      if (input.module === 'fitness' && ['workoutSets', 'workoutState', 'startedAt', 'elapsedMs', 'restUntil'].includes(key)) continue;
      if (input.module === 'reading' && ['sessionState', 'startedAt', 'elapsedMs'].includes(key)) continue;
      return `Unknown field: ${key}`;
    }
    if (field.type === 'number' && (typeof value !== 'number' || value < 0 || value > (field.max ?? 100000))) return `${field.label} is outside the allowed range`;
    if (field.type !== 'number' && typeof value !== 'string') return `${field.label} must be text`;
    if (field.type === 'select' && !field.options?.includes(String(value))) return `Invalid ${field.label}`;
    if (field.type === 'time' && !careTime.safeParse(value).success) return `Invalid ${field.label}`;
  }
  for (const key of ['expiryDate', 'administeredDate', 'nextDoseDate']) if (input.details[key] && !careDate.safeParse(input.details[key]).success) return 'Use a valid date for ' + key;
  if (input.details.nextDoseDate && input.details.administeredDate && String(input.details.nextDoseDate) < String(input.details.administeredDate)) return 'Next dose date must be on or after the administered date';
  if (input.kind === 'item' && !['active', 'paused', 'completed'].includes(input.status)) return 'Invalid library status';
  if (input.kind === 'log' && ['active', 'paused'].includes(input.status)) return 'Invalid log status';
  if (input.module === 'medicine' && input.kind === 'item' && input.details.extraTimes) {
    const times = String(input.details.extraTimes).split(',').map(t => t.trim());
    if (times.length > 7 || times.some(t => !careTime.safeParse(t).success)) return 'Use up to seven extra dose times in HH:MM format, separated by commas';
  }
  if (input.module === 'sleep' && input.kind === 'log' && input.amount > 1440) return 'Sleep cannot exceed 24 hours';
  if (input.module === 'sleep') {
    for (const key of ['bedDate','wakeDate']) if (input.details[key] && !careDate.safeParse(input.details[key]).success) return 'Use valid sleep dates';
    if (input.details.timezone) { try { new Intl.DateTimeFormat('en', { timeZone: String(input.details.timezone) }); } catch { return 'Use a valid sleep timezone'; } }
  }
  if (input.module === 'study' && Number(input.details.correct ?? 0) > Number(input.details.questions ?? 0)) return 'Correct answers cannot exceed questions attempted';
  if(input.module==='reading'){
    for(const k of ['pages','totalPages','currentPage','page','pageStart','pageEnd','monthlyBooks','yearlyBooks'])if(input.details[k]!==undefined&&!Number.isInteger(input.details[k]))return 'Reading pages and book goals must be whole numbers';
    const role=input.details.readingKind;if(role&&(['Book','Goals'].includes(String(role))!==(input.kind==='item')))return 'Invalid reading record type';
    if(role==='Annotation'&&(!input.parentId||!input.notes.trim()))return 'Choose a book and enter note text';
    for(const k of ['targetDate','finishedDate','startDate','endDate'])if(input.details[k]&&!careDate.safeParse(input.details[k]).success)return 'Use valid reading dates';
    if(input.details.targetDate&&String(input.details.targetDate)<input.date)return 'Target finish date must be on or after start date';
    if(input.details.pageEnd!==undefined&&Number(input.details.pageEnd)<Number(input.details.pageStart??0))return 'Ending page must be on or after starting page';
    if(input.details.timezone){try{new Intl.DateTimeFormat('en',{timeZone:String(input.details.timezone)});}catch{return 'Use a valid reading timezone';}}
  }
  if (input.module === 'reading' && input.kind === 'item' && Number(input.details.currentPage ?? 0) > Number(input.details.totalPages ?? 0)) return 'Current page cannot exceed total pages';
  return null;
}
export function careRange(date: string, days: number) { const start = new Date(`${date}T12:00:00Z`); start.setUTCDate(start.getUTCDate() - days + 1); return { from: start.toISOString().slice(0, 10), to: date }; }
export function careProgress(summary: CareSummary, module: CareModule) {
  const rows = summary.daily.filter(d => d.module === module);
  const total = rows.reduce((sum, d) => sum + d.total, 0);
  const target = summary.goals.find(g => g.module === module)?.target ?? CARE[module].goal;
  return { total, target, percent: target > 0 ? Math.min(100, Math.round(total / (target * summary.days) * 100)) : 0, completed: rows.reduce((s, d) => s + d.completed, 0), planned: rows.reduce((s, d) => s + d.planned, 0) };
}

/** Consecutive days with completed activity, distinct from meeting a numeric goal. */
export function careStreak(summary: CareSummary, module: CareModule) {
  const dates = summary.daily.filter(d => d.module === module && d.completed > 0).map(d => d.date).sort();
  let longest = 0, run = 0, previous = '';
  for (const date of dates) { run = previous && Date.parse(date) - Date.parse(previous) === 86400000 ? run + 1 : 1; longest = Math.max(longest, run); previous = date; }
  const current = previous && Date.parse(summary.to) - Date.parse(previous) <= 86400000 ? run : 0;
  return { current, longest, activeDays: dates.length };
}
export const CARE_STARTERS: Partial<Record<CareModule, { title: string; amount: number; notes: string; details: Record<string, string | number> }[]>> = {
  fitness: ['Bench Press', 'Incline Dumbbell Press', 'Shoulder Press', 'Lat Pulldown', 'Seated Row', 'Bicep Curl', 'Tricep Pushdown', 'Squat', 'Leg Press', 'Plank'].map(title => ({ title, amount: 0, notes: 'Set your duration, sets, repetitions and weight before saving.', details: {} })),
};
export function careCsv(summary: CareSummary) {
  return ['Date,Tracker,Completed,Planned,Total,Unit', ...summary.daily.map(d => [d.date, CARE[d.module].label, d.completed, d.planned, d.total, CARE[d.module].unit].join(','))].join('\r\n');
}

export type CareWaterInsights = {
  from: string; to: string; totalMl: number; averageMl: number; goalMl: number;
  daysAtGoal: number; days: number; bestDayMl: number;
  distribution: { period: string; totalMl: number }[];
};

export type CareScheduleItem = { id: string; source: 'self-care'; sourceId: string; module: CareModule; title: string; date: string; time: string; status: string; state: string; link: string };
