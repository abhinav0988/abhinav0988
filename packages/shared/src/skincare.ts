import type { CareEntry, CareInput } from './selfCare';
import { parseCareArray, type SkincareStep } from './careWorkflows';
export const SKIN_DESIGN = { navy:'#101744',primary:'#635BFF',green:'#10B981',lavender:'#8B5CF6',background:'#F5F7FF',surface:'#FFFFFF',pink:'#FFF0F5',blue:'#2563EB',orange:'#F59E0B' } as const;
export const SKIN_CATEGORIES=['Cleanser','Toner','Serum','Moisturizer','Sunscreen','Eye cream','Other'];
export const SKIN_PURPOSES=['Cleansing','Brightening','Hydration','Acne Control','Anti-Aging','Dark Circles','Sunscreen','Other'];
export const SKIN_CONCERNS=[['glow','Brightness / Glow'],['pigmentation','Pigmentation'],['darkCircles','Dark Circles'],['breakouts','Acne / Breakouts'],['fineLines','Fine Lines']] as const;
export const skinSteps=(e:Pick<CareInput,'details'>)=>parseCareArray<SkincareStep>(e.details.routineSteps);
export const skinRole=(e:Pick<CareInput,'kind'|'details'>)=>String(e.details.skincareKind??(e.details.routineSteps!==undefined?'Routine':e.kind==='item'?'Product':'Usage'));
export const skinProducts=(items:CareEntry[])=>items.filter(e=>skinRole(e)==='Product');
export const skinRoutines=(logs:CareEntry[])=>logs.filter(e=>skinRole(e)==='Routine'&&e.status!=='cancelled'&&e.status!=='skipped');
export function skinUsage(logs:CareEntry[],productId:string){return logs.filter(e=>e.status==='completed'&&e.parentId===productId&&skinRole(e)==='Usage'||(e.status!=='cancelled'&&e.status!=='skipped'&&skinRole(e)==='Routine'&&skinSteps(e).some(s=>s.productId===productId&&s.completed))).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));}
export function skinStreak(dates:string[],through:string){const days=new Set(dates);let n=0,day=through;while(days.has(day)){n++;const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);day=d.toISOString().slice(0,10);}return n;}
export function skinRoutineStats(logs:CareEntry[],from:string,to:string){const routines=skinRoutines(logs).filter(e=>e.date>=from&&e.date<=to),steps=routines.flatMap(skinSteps),done=steps.filter(s=>s.completed).length;return {done,total:steps.length,percent:steps.length?Math.round(done/steps.length*100):0,streak:skinStreak(skinRoutines(logs).filter(e=>skinSteps(e).length&&skinSteps(e).every(s=>s.completed)).map(e=>e.date),to)};}
export function skinObservations(logs:CareEntry[],from:string,to:string){return logs.filter(e=>skinRole(e)==='Observation'&&e.status==='completed'&&e.date>=from&&e.date<=to).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));}
export function skinSeries(logs:CareEntry[],from:string,to:string,key='score'){return skinObservations(logs,from,to).filter(e=>typeof e.details[key]==='number').map(e=>({date:e.date,value:Number(e.details[key])}));}
export function skinSunscreen(logs:CareEntry[],products:CareEntry[],date:string){return products.some(p=>p.details.category==='Sunscreen'&&skinUsage(logs,p.id).some(e=>e.date===date));}
/** Original category silhouettes; fallbacks describe packaging, never a branded product. */
export const SKIN_PACKAGING:Record<string,string>={Cleanser:'M20 24H44V68H20ZM26 24V16H38V24M30 16V10H48V15H36',Toner:'M23 21H41V68H23ZM26 10H38V21H26Z',Serum:'M21 34Q21 28 27 27V17H37V27Q43 28 43 34V68H21ZM28 8Q32 3 36 8V17H28Z',Moisturizer:'M14 38H50V65Q50 69 46 69H18Q14 69 14 65ZM14 30H50V38H14Z',Sunscreen:'M19 10H45L41 63H23ZM23 63H41V70H23Z','Eye cream':'M24 14H40L37 64H27ZM27 64H37V70H27Z',Other:'M22 24H42V68H22ZM26 13H38V24H26Z'};
