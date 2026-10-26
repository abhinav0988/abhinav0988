import type {CareEntry,CareInput,CareReminder} from './selfCare';
import {scheduledCareStreak} from './careInsights';
export const HABIT_CATEGORIES=[
 {name:'Health',color:'#F43F5E',background:'#FFF0F3',path:'M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 5 2 10 8 15 6-5 12-10 8-15Z'},
 {name:'Fitness',color:'#10B981',background:'#E7FBF4',path:'M3 8v8M7 5v14M7 12h10M17 5v14M21 8v8'},
 {name:'Productivity',color:'#2563EB',background:'#EDF4FF',path:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l8-8M17 3h4v4'},
 {name:'Personal',color:'#635BFF',background:'#F1EDFF',path:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-3a8 8 0 0 1 16 0v3'},
 {name:'Learning',color:'#F59E0B',background:'#FFF5E7',path:'M12 5v16M12 5C8 2 4 3 2 4v15c4-2 7-1 10 2 3-3 6-4 10-2V4c-2-1-6-2-10 1Z'},
 {name:'Custom',color:'#626C98',background:'#F3F5FE',path:'M12 8v8M8 12h8M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'},
] as const;
export const habitCategory=(row:Pick<CareEntry,'details'>)=>HABIT_CATEGORIES.find(c=>c.name===row.details.category)??HABIT_CATEGORIES[5];
export const habitDefinitions=(rows:CareEntry[])=>rows.filter(r=>r.module==='habits'&&r.kind==='item'&&!r.details.habitsKind);
export const habitDate=(date:string,days:number)=>new Date(Date.parse(date+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);
export function habitScheduled(row:CareEntry,date:string){
 let state={from:row.date,active:row.status==='active',repeat:row.repeat,weekdays:String(row.details.weekdays||'')};
 if(row.details.scheduleHistory){try{const history=JSON.parse(String(row.details.scheduleHistory)) as typeof state[];state=[...history].filter(s=>s.from<=date).sort((a,b)=>a.from.localeCompare(b.from)).at(-1)??{...state,active:false};}catch{/* Legacy invalid history falls back to the stored definition. */}}
 return state.active&&state.repeat!=='none'&&date>=row.date&&(!row.details.endDate||date<=String(row.details.endDate))&&(state.weekdays?state.weekdays.split(',').includes(String(new Date(date+'T12:00:00Z').getUTCDay())):state.repeat!=='weekly'||new Date(date+'T12:00:00Z').getUTCDay()===new Date(row.date+'T12:00:00Z').getUTCDay());
}
export function habitDay(items:CareEntry[],logs:CareEntry[],date:string){return items.filter(h=>habitScheduled(h,date)||logs.some(l=>l.parentId===h.id&&l.date===date&&l.status!=='cancelled')).map(h=>{const log=logs.find(l=>l.parentId===h.id&&l.date===date&&l.status!=='cancelled');return {habit:h,log,status:log?.status??'planned'};}).sort((a,b)=>a.habit.time.localeCompare(b.habit.time)||a.habit.id.localeCompare(b.habit.id));}
/** Streaks use persisted scheduled occurrences, never calendar days or delivery results. */
export function habitStats(habit:CareEntry,logs:CareEntry[],today:string){
 const recorded=new Map(logs.filter(l=>l.parentId===habit.id&&l.status!=='cancelled').map(l=>[l.date,l]));
 const rows=[];for(let date=habit.date;date<=today;date=habitDate(date,1)){const log=recorded.get(date);if(log||habitScheduled(habit,date))rows.push({date,completed:Number(log?.status==='completed'),scheduled:1,skipped:Number(log?.status==='skipped')});}
 return {...scheduledCareStreak(rows,today),completed:rows.reduce((n,r)=>n+r.completed,0),missed:rows.filter(r=>r.date<today).reduce((n,r)=>n+r.scheduled-r.completed,0)};
}

export function habitPeriod(items:CareEntry[],logs:CareEntry[],today:string,days:number){const daily=Array.from({length:days},(_,i)=>{const date=habitDate(today,i-days+1),rows=habitDay(items,logs,date);return {date,total:rows.length,completed:rows.filter(r=>r.status==='completed').length,missed:date<today?rows.filter(r=>r.status!=='completed').length:0};});const total=daily.reduce((n,d)=>n+d.total,0),completed=daily.reduce((n,d)=>n+d.completed,0);return {daily,total,completed,percent:total?Math.round(completed/total*100):0,missed:daily.reduce((n,d)=>n+d.missed,0)};}
export function reminderView(row:CareReminder,filter:string,now=Date.now()){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:row.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));const today=`${parts.year}-${parts.month}-${parts.day}`,time=`${parts.hour}:${parts.minute}`;if(filter==='All')return true;if(filter==='Today')return row.date<=today&&(row.repeat!=='once'||row.date===today)&&(!row.weekdays||row.weekdays.split(',').includes(String(new Date(today+'T12:00:00Z').getUTCDay())))&&(row.repeat!=='weekly'||!!row.weekdays||new Date(row.date+'T12:00:00Z').getUTCDay()===new Date(today+'T12:00:00Z').getUTCDay());if(filter==='Overdue')return row.enabled&&row.repeat==='once'&&(row.date<today||row.date===today&&row.time<time);return row.enabled&&(row.repeat!=='once'||row.date>today||row.date===today&&row.time>=time);}
export function newHabit(date:string):CareInput{return {module:'habits',kind:'item',title:'',date,time:'09:00',amount:1,status:'active',repeat:'daily',parentId:null,notes:'',fileKey:null,fileName:null,details:{category:'Health',habitIcon:'Health',habitColor:'#F43F5E',reminderEnabled:'No',goal:'',weekdays:''}};}
export const HABIT_SETTINGS_DEFAULTS={defaultView:'Today',weekStart:'Monday',snoozeMinutes:10,customCategories:'',dailySummary:false,summaryTime:'21:00'};
export type HabitSettings=typeof HABIT_SETTINGS_DEFAULTS;
