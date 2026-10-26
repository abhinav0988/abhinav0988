import type { CareEntry } from './selfCare';
export const HEALTH_VITALS = [
  {key:'systolic',label:'Blood Pressure',unit:'mmHg',color:'#F43F5E'},
  {key:'heartRate',label:'Heart Rate',unit:'bpm',color:'#F43F5E'},
  {key:'weight',label:'Weight',unit:'kg',color:'#2563EB'},
  {key:'temperature',label:'Body Temperature',unit:'°C',color:'#10B981'},
] as const;
export type HealthMetric = typeof HEALTH_VITALS[number]['key'];
export function healthTimeline(rows:CareEntry[]) {
  return [...new Map(rows.filter(r=>['health','medicine','appointments'].includes(r.module)).map(r=>[`${r.module}:${r.id}`,r])).values()].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)||b.id.localeCompare(a.id));
}
export function healthSeries(rows:CareEntry[],key:HealthMetric,from:string,to:string) {
  return rows.filter(r=>r.module==='health'&&r.kind==='log'&&r.status==='completed'&&r.date>=from&&r.date<=to&&typeof r.details[key]==='number').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)||a.id.localeCompare(b.id)).map(r=>({id:r.id,date:r.date,time:r.time,value:Number(r.details[key]),diastolic:typeof r.details.diastolic==='number'?r.details.diastolic:null}));
}
export function healthLatest(rows:CareEntry[],key:HealthMetric) {return healthSeries(rows,key,'0000','9999').at(-1);}
export function healthVitalText(rows:CareEntry[],key:HealthMetric) {const p=healthLatest(rows,key);return p?key==='systolic'?`${p.value}/${p.diastolic??'—'}`:String(p.value):'—';}
export function healthCategory(r:CareEntry) {return r.module==='medicine'?'Medicines':r.module==='appointments'?'Appointments':r.kind==='log'?'Vitals':['Condition','Allergy','General note','Profile'].includes(String(r.details.recordType))?String(r.details.recordType):'Reports';}
