import type { CareEntry } from './selfCare';
import { parseCareArray, type WorkoutSet } from './careWorkflows';
export const GYM_DESIGN = { primary:'#635BFF', coral:'#FF4D65', blue:'#2563EB', success:'#10B981', orange:'#F59E0B', navy:'#101744', background:'#F5F7FF', surface:'#FFFFFF' } as const;
export const GYM_MUSCLES = ['Chest','Back','Shoulders','Arms','Legs','Core','Cardio','Flexibility'] as const;
export type GymExercise = { id:string; title:string; muscle:string; equipment:string; category:string; mediaId:string; instructions?:string; entry?:CareEntry };
// Existing CARE_STARTERS content, enriched without inserting any user records.
export const GYM_CATALOG: GymExercise[] = [
  ['bench-press','Bench Press','Chest','Barbell','Strength'],
  ['incline-dumbbell-press','Incline Dumbbell Press','Chest','Dumbbell','Strength'],
  ['shoulder-press','Shoulder Press','Shoulders','Dumbbell','Strength'],
  ['lat-pulldown','Lat Pulldown','Back','Cable','Strength'],
  ['seated-row','Seated Row','Back','Cable','Strength'],
  ['bicep-curl','Bicep Curl','Arms','Dumbbell','Strength'],
  ['triceps-pushdown','Tricep Pushdown','Arms','Cable','Strength'],
  ['squat','Squat','Legs','Barbell','Strength'],
  ['leg-press','Leg Press','Legs','Machine','Strength'],
  ['plank','Plank','Core','Bodyweight','Core'],
].map(([id,title,muscle,equipment,category])=>({id,title,muscle,equipment,category,mediaId:id}));
export function gymExercise(title:string) { return GYM_CATALOG.find(e=>e.title.toLowerCase()===title.toLowerCase() || (e.id==='triceps-pushdown'&&title.toLowerCase()==='triceps pushdown')); }
export function gymLibrary(items:CareEntry[]):GymExercise[] {
  return [...GYM_CATALOG,...items.filter(e=>!e.details.fitnessKind||e.details.fitnessKind==='Exercise').map(entry=>({id:entry.id,title:entry.title,muscle:String(entry.details.muscle??'Full body'),equipment:String(entry.details.equipment??'Not recorded'),category:String(entry.details.workoutType??'Custom'),mediaId:gymExercise(entry.title)?.mediaId??'',instructions:String(entry.details.instructions??''),entry}))];
}
export const gymSets = (entry:CareEntry) => parseCareArray<WorkoutSet>(entry.details.workoutSets);
export const gymState = (entry:CareEntry) => String(entry.details.workoutState ?? (entry.status==='completed'?'completed':entry.status==='cancelled'?'cancelled':'planned'));
export function gymElapsed(entry:CareEntry, now=Date.now()) { return Math.max(0,Number(entry.details.elapsedMs??0)+(gymState(entry)==='in_progress'?Math.max(0,now-Number(entry.details.startedAt??now)):0)); }
export function gymMeasurement(rows:CareEntry[],field:string,to:string) { return rows.filter(e=>e.date<=to && (e.status==='completed'||e.details.fitnessKind==='Measurement') && typeof e.details[field]==='number').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)||b.createdAt-a.createdAt)[0]; }
export function gymStats(logs:CareEntry[],measurements:CareEntry[],from:string,to:string) {
  const done=logs.filter(e=>e.status==='completed'&&e.date>=from&&e.date<=to),days=new Set(logs.filter(e=>e.status==='completed'&&e.date<=to).map(e=>e.date));
  let streak=0;const d=new Date(`${to}T12:00:00Z`);if(!days.has(to))d.setUTCDate(d.getUTCDate()-1);
  while(days.has(d.toISOString().slice(0,10))){streak++;d.setUTCDate(d.getUTCDate()-1);}
  return {workouts:done.length,minutes:done.reduce((n,e)=>n+e.amount,0),calories:done.some(e=>typeof e.details.calories==='number')?done.reduce((n,e)=>n+Number(e.details.calories??0),0):null,streak,weight:gymMeasurement([...logs,...measurements],'bodyWeight',to)?.details.bodyWeight??null,bodyFat:gymMeasurement([...logs,...measurements],'bodyFat',to)?.details.bodyFat??null};
}
export function gymGoal(goal:CareEntry,logs:CareEntry[],measurements:CareEntry[],to:string) {
  const metric=String(goal.details.goalMetric??'workouts'),days=goal.details.goalPeriod==='Week'?7:30,from=new Date(Date.parse(`${to}T12:00:00Z`)-(days-1)*86400000).toISOString().slice(0,10),stats=gymStats(logs,measurements,from,to),target=Number(goal.details.goalTarget??0),start=Number(goal.details.goalStart??0);
  const current=metric==='workouts'?stats.workouts:metric==='minutes'?stats.minutes:gymMeasurement([...logs,...measurements],metric,to)?.details[metric];
  const percent=typeof current!=='number'||target<=0?0:['workouts','minutes'].includes(metric)?current/target*100:start===target?(current===target?100:0):(current-start)/(target-start)*100;
  return {current:typeof current==='number'?current:null,target,percent:Math.max(0,Math.min(100,Math.round(percent))),metric,unit:metric==='bodyWeight'?'kg':metric==='bodyFat'?'%':['chest','waist','arms','thighs'].includes(metric)?'cm':metric==='minutes'?'min':'workouts'};
}
/** Original anatomical vector artwork. ViewBox 0 0 64 96; shared by web and Android. */
export const GYM_BODY_OUTLINE = 'M26 8C26 1 38 1 38 8L37 15 35 18V21L44 24Q49 25 50 32L53 45 56 58Q57 62 54 63L51 61 47 48 43 38 42 49 44 59 42 76 40 89 42 93H34L32 72 30 93H22L24 89 22 76 20 59 22 49 21 38 17 48 13 61 10 63Q7 62 8 58L11 45 14 32Q15 25 20 24L29 21V18L27 15Z';
const GYM_PECTORALS = 'M23 27Q27 25 31 28V36Q26 39 22 35L21 30ZM41 27Q37 25 33 28V36Q38 39 42 35L43 30Z';
const GYM_DELTOIDS = 'M20 25Q15 26 15 34L20 37 23 29ZM44 25Q49 26 49 34L44 37 41 29Z';
const GYM_ABDOMINALS = 'M27 39H31V44H26ZM33 39H37L38 44H33ZM26 46H31V51H26ZM33 46H38V51H33ZM27 53H31V58L29 61ZM33 53H37L35 61 33 58Z';
const GYM_BICEPS = 'M15 36L20 39 17 47 13 46ZM44 39L49 36 51 46 47 47Z';
const GYM_FOREARMS = 'M13 48L17 49 12 59 10 60ZM47 49L51 48 54 60 52 59Z';
const GYM_QUADRICEPS = 'M23 60Q27 57 30 61L29 74 26 79 24 73ZM34 61Q37 57 41 60L40 73 38 79 35 74Z';
const GYM_CALVES = 'M24 79L28 81 27 89H25ZM36 81L40 79 39 89H37Z';
const GYM_LATS = 'M22 31L30 36V50L26 54 23 43ZM42 31L34 36V50L38 54 41 43Z';
const GYM_TRAPEZIUS = 'M30 21H34L35 25 41 27 34 34H30L23 27 29 25Z';
export const GYM_MUSCLE_PATHS: Record<string,string> = {
 Chest:GYM_PECTORALS,
 Back:GYM_TRAPEZIUS+GYM_LATS+'M28 52L31 49V58L26 57ZM36 52L33 49V58L38 57Z',
 Shoulders:GYM_DELTOIDS,
 Arms:GYM_BICEPS+GYM_FOREARMS,
 Legs:GYM_QUADRICEPS+GYM_CALVES,
 Core:GYM_ABDOMINALS+'M23 38L25 40 24 51 27 57 24 56 22 48ZM41 38L39 40 40 51 37 57 40 56 42 48Z',
 Cardio:GYM_PECTORALS+GYM_QUADRICEPS,
 Flexibility:GYM_DELTOIDS+GYM_FOREARMS+GYM_CALVES,
};
export const GYM_ANATOMY_LINES:Record<string,string> = {
 front:GYM_PECTORALS+GYM_DELTOIDS+GYM_ABDOMINALS+GYM_BICEPS+GYM_FOREARMS+GYM_QUADRICEPS+GYM_CALVES,
 back:GYM_TRAPEZIUS+GYM_LATS+'M32 24V58M23 59Q27 55 31 60L29 68 24 70ZM41 59Q37 55 33 60L35 68 40 70ZM24 72L29 70 27 88H25ZM35 70L40 72 39 88H37Z'+GYM_DELTOIDS+GYM_BICEPS+GYM_FOREARMS,
};
/** Daily points for short ranges, calendar-month totals for longer date filters. */
export function gymActivitySeries(logs:CareEntry[],from:string,to:string,metric:'workouts'|'minutes'|'calories'='workouts') {
 if(metric==='calories'&&!logs.some(e=>e.status==='completed'&&e.date>=from&&e.date<=to&&typeof e.details.calories==='number'))return [];
 const monthly=(Date.parse(to)-Date.parse(from))/86400000>31,groups=new Map<string,number>();
 const cursor=new Date(`${from}T12:00:00Z`),end=new Date(`${to}T12:00:00Z`);
 while(cursor<=end){groups.set(cursor.toISOString().slice(0,monthly?7:10),0);cursor.setUTCDate(cursor.getUTCDate()+1);}
 for(const row of logs)if(row.status==='completed'&&row.date>=from&&row.date<=to){const key=row.date.slice(0,monthly?7:10);groups.set(key,(groups.get(key)??0)+(metric==='minutes'?row.amount:metric==='calories'?Number(row.details.calories??0):1));}
 return [...groups].map(([date,value])=>({date,value}));
}
export const GYM_METRIC_LABELS:Record<string,string>={workouts:'Workouts',minutes:'Workout time',calories:'Recorded calories',bodyWeight:'Weight',bodyFat:'Body fat',chest:'Chest',waist:'Waist',arms:'Arms',thighs:'Thighs'};
