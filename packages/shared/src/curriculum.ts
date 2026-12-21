import { z } from 'zod';
import { STUDY_CATEGORIES } from './enums';
const key = z.string().regex(/^[a-z0-9][a-z0-9-]{0,119}$/);
const title = z.string().trim().min(1).max(300);
const previous = title.optional();
const keys = z.array(key).max(500);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => {
  const t = new Date(s + 'T00:00:00Z');
  return Number.isFinite(t.getTime()) && t.toISOString().slice(0,10) === s;
});
const minute = z.number().int().min(0).max(1440);
const phase = z.object({key,title,previousTitle:previous,startDay:z.number().int().positive(),endDay:z.number().int().positive(),dayKeys:keys,rollupMinutes:z.number().int().nonnegative()});
const day = z.object({key,number:z.number().int().positive(),title:title.max(120),previousTitle:previous,phaseKey:key,category:z.enum(STUDY_CATEGORIES),sourcePath:z.string().max(300),plannedMinutes:minute,date:isoDate,assessment:z.boolean(),noteKeys:keys,subjectKeys:keys,resourceKeys:keys,taskKeys:keys,milestones:z.array(title).max(50)});
const task = z.object({key,dayKey:key,title:title.max(200),previousTitle:previous,description:z.string().max(2000),priority:z.string().max(30),durationMinutes:minute,relativeStartMinute:minute,relativeEndMinute:minute,provisionalDate:isoDate,dueTime:z.null().optional()});
const resource = z.object({key,title,category:z.string().max(80),type:z.string().max(30),description:z.string().max(2500),sourcePath:z.string().max(300).nullable(),url:z.string().url().refine(v=>/^https?:\/\//i.test(v)).nullable(),noteKeys:keys});
const subject = z.object({key,title,sourcePaths:z.array(z.string().max(300)).max(20),resourceKeys:keys,milestones:z.array(title).max(100),referenceEstimateHours:z.number().nonnegative().optional()});
const note = z.object({key,title,sourcePath:z.string().max(300),part:z.number().int().positive(),parts:z.number().int().positive(),content:z.string().max(20000),ownerKey:key});
const guide = z.object({key,title,noteKeys:keys,sourcePath:z.string().max(300)});
const bank = z.object({key,dayKey:key,title,durationMinutes:minute,questions:z.array(z.object({key,type:z.enum(['mcq','scenario']),prompt:z.string().max(4000),choices:z.array(z.string().max(1000)).min(2).max(6).optional(),points:z.number().int().positive()})).min(1).max(100)});
/** UTF-8 size without requiring the DOM/Node TextEncoder global (also usable in native JS runtimes). */
export function utf8ByteLength(value:string):number {
 let size=0;for(const ch of value){const code=ch.codePointAt(0)!;size+=code<=0x7f?1:code<=0x7ff?2:code<=0xffff?3:4;}return size;
}
export const curriculumSchema = z.object({
  metadata:z.object({schemaVersion:z.literal('managed-draft-1'),importKey:key,title,startDate:isoDate,endDate:isoDate,plannedMinutes:z.number().int().positive(),plannedHours:z.number().positive(),dailyMinutes:minute,weeklyMinutes:z.number().int().positive()}),
  phases:z.array(phase).min(1).max(30),
  days:z.array(day).min(1).max(100),
  tasks:z.array(task).min(1).max(700),
  subjects:z.array(subject).max(100),
  resources:z.array(resource).max(200),
  notes:z.array(note).max(300),
  guides:z.array(guide).max(50),
  practiceTests:z.array(bank).max(50),
}).superRefine((v,ctx)=>{
  const fail=(message:string)=>ctx.addIssue({code:'custom',message});
  const groups=[v.phases,v.days,v.tasks,v.subjects,v.resources,v.notes,v.guides,v.practiceTests];
  const all=groups.flatMap(group=>group.map(x=>x.key));
  if(new Set(all).size!==all.length)fail('Duplicate item keys');
  for(const items of [v.days,v.tasks]) {
    const aliases=new Map<string,string>();
    for(const entry of items) for(const name of [entry.title,entry.previousTitle]) {
      if(!name)continue;
      if(aliases.has(name)&&aliases.get(name)!==entry.key)fail('Ambiguous title: '+name);
      aliases.set(name,entry.key);
    }
  }
  const map=new Map(v.tasks.map(t=>[t.key,t]));
  const dayKeys=new Set(v.days.map(d=>d.key));
  const noteKeys=new Set(v.notes.map(n=>n.key));
  const resourceKeys=new Set(v.resources.map(r=>r.key));
  const subjectKeys=new Set(v.subjects.map(s=>s.key));
  const phaseKeys=new Set(v.phases.map(p=>p.key));
  const ref=(values:string[],set:Set<string>)=>values.every(x=>set.has(x))&&new Set(values).size===values.length;
  let total=0;const seen=new Set<string>();const nums=new Set<number>();
  for(const d of v.days){
    if(nums.has(d.number))fail('Duplicate day number');nums.add(d.number);
    if(!phaseKeys.has(d.phaseKey)||!ref(d.noteKeys,noteKeys)||!ref(d.resourceKeys,resourceKeys)||!ref(d.subjectKeys,subjectKeys))fail('Invalid day relationship: '+d.key);
    let offset=0;
    for(const k of d.taskKeys){const t=map.get(k);
      if(!t||t.dayKey!==d.key||seen.has(k)||t.relativeStartMinute!==offset||t.relativeEndMinute!==offset+t.durationMinutes||t.durationMinutes===0||t.provisionalDate!==d.date){fail('Invalid ordered task: '+k);break;}
      offset=t.relativeEndMinute;seen.add(k);
    }
    if(offset!==d.plannedMinutes||d.plannedMinutes!==v.metadata.dailyMinutes)fail('Day budget mismatch: '+d.key);
    total+=offset;
  }
  if(seen.size!==v.tasks.length||total!==v.metadata.plannedMinutes||total!==v.metadata.plannedHours*60||v.metadata.weeklyMinutes!==v.metadata.dailyMinutes*7)fail('Course time mismatch');
  const ordered=[...v.days].sort((a,b)=>a.number-b.number);
  for(let i=0;i<ordered.length;i++){const date=new Date(v.metadata.startDate+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+i);if(ordered[i].number!==i+1||ordered[i].date!==date.toISOString().slice(0,10))fail('Day dates/numbers must be consecutive');}
  if(ordered.at(-1)?.date!==v.metadata.endDate)fail('End date mismatch');
  const phaseDays=v.phases.flatMap(p=>p.dayKeys);if(!ref(phaseDays,dayKeys)||phaseDays.length!==v.days.length)fail('Phase coverage mismatch');
  for(const p of v.phases){const ds=v.days.filter(d=>p.dayKeys.includes(d.key));if(!ds.length||ds.some(d=>d.phaseKey!==p.key)||ds.reduce((n,d)=>n+d.plannedMinutes,0)!==p.rollupMinutes||Math.min(...ds.map(d=>d.number))!==p.startDay||Math.max(...ds.map(d=>d.number))!==p.endDay)fail('Phase rollup mismatch');}
  for(const x of [...v.days,...v.resources,...v.guides])if(!ref(x.noteKeys,noteKeys)||x.noteKeys.some(k=>v.notes.find(n=>n.key===k)?.ownerKey!==x.key))fail('Invalid note link: '+x.key);
  for(const n of v.notes)if(n.part>n.parts||utf8ByteLength(n.content)>15000||![...v.days,...v.resources,...v.guides].some(x=>x.key===n.ownerKey&&x.noteKeys.includes(n.key)))fail('Unlinked or oversized note: '+n.key);
  for(const s of v.subjects)if(!ref(s.resourceKeys,resourceKeys))fail('Invalid subject resources');
  for(const b of v.practiceTests)if(!dayKeys.has(b.dayKey)||b.questions.reduce((n,q)=>n+q.points,0)!==100||b.questions.some(q=>q.type==='mcq'&&!q.choices))fail('Invalid test: '+b.key);
});
export type Curriculum = z.infer<typeof curriculumSchema>;
export type CurriculumSummary = {key:string;title:string;days:number;tasks:number;minutes:number;subjects:number;resources:number;notes:number;tests:number};
export function curriculumSummary(c:Curriculum):CurriculumSummary {
 return {key:c.metadata.importKey,title:c.metadata.title,days:c.days.length,tasks:c.tasks.length,minutes:c.metadata.plannedMinutes,subjects:c.subjects.length,resources:c.resources.length,notes:c.notes.length,tests:c.practiceTests.length};
}
export type LearningDayStatus = {key:string;topicId:string|null;matchedTasks:number;completedTasks:number;conflict:boolean;nativeTaskIds:Record<string,string>};
export const reviewIntervals=[1,3,7,14,30] as const;
export function nextReviewStep(step:number,remembered:boolean) {return remembered?Math.min(reviewIntervals.length-1,step+1):0;}
