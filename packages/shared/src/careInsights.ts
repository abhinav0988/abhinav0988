import type { CareModule, CareSummary } from './selfCare';
export type CareModuleStats = { module: CareModule; completed: number; planned: number; skipped: number; cancelled: number; overdue: number; total: number; activeItems: number; finishedItems: number; pages: number; calories: number; average: number | null };
export type CareMeasurement = { module: CareModule; field: string; value: number; date: string; time: string; average: number | null; minimum: number | null; maximum: number | null };
export type CareHabitStreak = { parentId: string; current: number; longest: number; completedDays: number; scheduledDays: number };
export type CareInsights = { from: string; to: string; stats: CareModuleStats[]; measurements: CareMeasurement[]; habitStreaks: CareHabitStreak[]; categories: { module: CareModule; category: string; count: number; total: number }[] };
export type CareMetric = { label: string; value: string; caption?: string; module?: CareModule };
const nice = (value: number) => Number(value.toFixed(1)).toLocaleString();
export function scheduledCareStreak(rows: { date: string; completed: number; scheduled: number; skipped?: number }[], today: string) {
  let run=0, longest=0, completedDays=0; const elapsed=rows.filter(row => row.date<=today).sort((a,b)=>a.date.localeCompare(b.date));
  for (const row of elapsed) {
    if (row.completed===row.scheduled && row.scheduled>0) { run++;completedDays++;longest=Math.max(run,longest); }
    else if (row.date!==today || (row.skipped??0)>0) run=0;
  }
  return { current:run,longest,completedDays,scheduledDays:elapsed.length };
}
/** Only recorded values and explicitly labelled arithmetic; never generate health scores. */
export function careDashboardMetrics(module: CareModule, summary: CareSummary, insights: CareInsights): CareMetric[] {
  const s=insights.stats.find(row=>row.module===module);
  const total=s?.total??0, completed=s?.completed??0, planned=s?.planned??0;
  const goal=summary.goals.find(row=>row.module===module)?.target;
  const latest=(field:string)=>insights.measurements.find(row=>row.module===module&&row.field===field);
  const measured=(field:string,unit:string)=>{const row=latest(field);return row?`${nice(row.value)} ${unit}`:'Not logged';};
  const count=(label:string,value:number,caption?:string):CareMetric=>({label,value:nice(value),caption});
  switch(module) {
    case 'medicine': { const due=completed+(s?.skipped??0)+(s?.overdue??0);return [count('Active medicines',s?.activeItems??0),count('Doses taken',completed),{label:'Recorded adherence',value:due?`${Math.round(completed/due*100)}%`:'No doses due',caption:'Taken / taken, skipped and overdue doses'},count('Pending doses',planned),count('Skipped / missed',s?.skipped??0),count('Overdue doses',s?.overdue??0)]; }
    case 'water':return [{label:'Recorded intake',value:`${nice(total/1000)} L`},{label:'Daily target',value:goal?`${nice(goal/1000)} L`:'2.5 L',caption:goal?`${nice(goal)} ml · Your saved target`:'Default target · change in Goals'},{label:'Daily average',value:`${nice(total/summary.days/1000)} L`},count('Intake logs',completed),count('Planned drinks',planned),{label:'Remaining to period target',value:`${nice(Math.max(0,(goal??2500)*summary.days-total)/1000)} L`}];
    case 'food':return [{label:'Recorded calories',value:`${nice(total)} kcal`},{label:'Protein',value:`${nice(summary.nutrition.protein)} g`},{label:'Carbohydrates',value:`${nice(summary.nutrition.carbs)} g`},{label:'Fat',value:`${nice(summary.nutrition.fat)} g`},count('Meals logged',completed),{label:'Fiber',value:`${nice(summary.nutrition.fiber)} g`}];
    case 'fitness':return [count('Workouts logged',completed),{label:'Recorded training',value:`${nice(total)} min`},{label:'Calories reported',value:s?.calories?`${nice(s.calories)} kcal`:'Not logged'},count('Planned workouts',planned),{label:'Latest body weight',value:measured('bodyWeight','kg')},{label:'Latest body fat',value:measured('bodyFat','%')}];
    case 'skincare':return [count('Steps logged',total),count('Completed skincare logs',completed),count('Active products',s?.activeItems??0),count('Planned steps',planned),{label:'Latest self rating',value:measured('score','/ 100'),caption:'User-reported, not a clinical score'},count('Missed / skipped',s?.skipped??0)];
    case 'sleep':return [{label:'Average reported sleep',value:completed?`${nice(total/completed/60)} h`:'Not logged'},count('Nights logged',completed),{label:'Daily target',value:goal?`${nice(goal/60)} h`:'Not set'},{label:'Recorded deep sleep',value:measured('deep','min'),caption:'Only if entered by you'},{label:'Reported latency',value:measured('latency','min')},count('Planned nights',planned)];
    case 'reading':return [count('Books finished',s?.finishedItems??0),{label:'Reading time',value:`${nice(total)} min`},count('Pages logged',s?.pages??0),count('Reading sessions',completed),count('Active books',s?.activeItems??0),{label:'Daily target',value:goal?`${nice(goal)} min`:'Not set'}];
    case 'health':return [count('Health records',s?.activeItems??0),count('Measurements logged',completed),{label:'Latest systolic',value:measured('systolic','mmHg')},{label:'Latest diastolic',value:measured('diastolic','mmHg')},{label:'Latest heart rate',value:measured('heartRate','bpm')},{label:'Latest weight',value:measured('weight','kg')}];
    case 'appointments':return [count('Upcoming / planned',planned),count('Completed visits',completed),count('Cancelled visits',s?.cancelled??0),count('Overdue appointments',s?.overdue??0),count('Providers saved',s?.activeItems??0),count('Total visits',completed+planned+(s?.cancelled??0)+(s?.skipped??0))];
    case 'habits': {const due=completed+(s?.overdue??0)+(s?.skipped??0);return[count('Active habits',s?.activeItems??0),count('Completed occurrences',completed),count('Pending occurrences',planned),{label:'Due completion',value:due?`${Math.round(completed/due*100)}%`:'No occurrences due'},count('Current scheduled streak',Math.max(0,...insights.habitStreaks.map(row=>row.current)),'Longest current habit streak'),count('Longest scheduled streak',Math.max(0,...insights.habitStreaks.map(row=>row.longest)),'Within selected period')];}
    case 'study':return [{label:'Canonical study time',value:`${nice(summary.daily.filter(row=>row.module==='study').reduce((sum,row)=>sum+row.total,0))} min`}];
  }
}
