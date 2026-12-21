import { reviewIntervals } from './curriculum';
export const REVISION_SOURCES=['mcq','coding','interview','manual'] as const;
export type RevisionSource=typeof REVISION_SOURCES[number];
export const REVISION_RATINGS=['again','hard','good','easy'] as const;
export type RevisionRating=typeof REVISION_RATINGS[number];
export const REVISION_MINUTES:Record<RevisionSource,number>={mcq:3,coding:8,interview:5,manual:3};
export const REVISION_BUDGETS=[15,30,45,60,90] as const;
export type RevisionBudget=typeof REVISION_BUDGETS[number];
export type RevisionCard={id:string;concept:string;prompt:string;answer:string;dueDate:string;step:number;version:number;sourceKind:RevisionSource;sourceKey:string|null;archivedAt:number|null;updatedAt:number};
export type RevisionSuggestion={key:string;sourceKind:'coding'|'interview';concept:string;prompt:string;answer:string;reason:string;href:string;priority:number};
export type RevisionDay={date:string;again:number;hard:number;good:number;easy:number;total:number;estimatedMinutes:number};
export type RevisionOverview={today:string;budget:RevisionBudget;plan:RevisionCard[];plannedMinutes:number;reviewedMinutesToday:number;remainingMinutes:number;totalActive:number;due:number;overdue:number;archived:number;reviewedToday:number;activity:RevisionDay[];sources:{source:RevisionSource;active:number;due:number}[];suggestions:RevisionSuggestion[];upcoming:{company:string;role:string;round:string;scheduledAt:number;prepTopics:string|null}|null;scheduleTask:{id:string;dueDate:string|null;dueTime:string|null;durationMin:number|null;status:string}|null};
export function revisionStep(step:number,rating:RevisionRating){
 const safe=Math.max(0,Math.min(reviewIntervals.length-1,Math.trunc(step)));
 const next=rating==='again'?0:rating==='hard'?safe:Math.min(reviewIntervals.length-1,safe+(rating==='easy'?2:1));
 return {step:next,days:reviewIntervals[next]};
}
export function revisionPlan(cards:RevisionCard[],budget:number,today:string){
 let plannedMinutes=0;const plan:RevisionCard[]=[];
 const due=cards.filter(c=>c.archivedAt===null&&c.dueDate<=today).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.step-b.step||a.id.localeCompare(b.id));
 for(const c of due){const minutes=REVISION_MINUTES[c.sourceKind];if(plannedMinutes+minutes>budget)continue;plannedMinutes+=minutes;plan.push(c);}
 return {plan,plannedMinutes};
}
