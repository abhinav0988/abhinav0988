import {describe,it,expect} from 'vitest';
import {buildCareReport,reportRange,reportCsv,reportNumber,newHabit,type CareEntry,type CareReport} from '@progressstack/shared';
import {signup,Client} from './helpers';
const from='2026-10-12',to='2026-10-18';
const input={module:'water',kind:'log',title:'Reports synthetic',date:from,time:'09:00',amount:500,status:'completed',details:{}};
const section=(r:CareReport,key:string)=>r.sections.find(s=>s.key===key)!;
const value=(r:CareReport,key:string,metric:string)=>section(r,key).metrics.find(m=>m.key===metric)?.value;
describe('Canonical Reports API with actual D1',()=>{
 it('requires authentication and rejects invalid or unbounded inclusive ranges',async()=>{
  expect((await new Client().get(`/self-care/reports?from=${from}&to=${to}`)).status).toBe(401);
  const {client}=await signup();for(const [a,b] of [['2026-02-30',to],[to,from],['2024-01-01',to]])expect((await client.get(`/self-care/reports?from=${a}&to=${b}`)).status).toBe(400);
 });
 it('returns explicit unavailable measurements, no clinical score and empty zero totals',async()=>{
  const {client}=await signup(),r=(await client.get(`/self-care/reports?from=${from}&to=${to}`)).json as CareReport;
  expect(r.days).toBe(7);expect(value(r,'overview','health')).toBeNull();expect(value(r,'sleep','average')).toBeNull();expect(value(r,'health','systolic')).toBeNull();expect(r.exportRows).toEqual([]);expect(r.durations).toEqual([]);expect(value(r,'nutrition','water')).toBe(0);
 });
 it('uses canonical study sessions, avoids mirrored study totals and recalculates edited/deleted sources',async()=>{
  const {client}=await signup(),other=await signup();
  const water=await client.post('/self-care/entries',input);expect(water.status).toBe(201);
  await other.client.post('/self-care/entries',{...input,amount:9999});
  expect((await client.post('/daily-logs',{logDate:from,startTime:'09:00',endTime:'10:30',category:'study',description:'Canonical topic'})).status).toBe(201);
  const get=async()=>(await client.get(`/self-care/reports?from=${from}&to=${to}`)).json as CareReport;
  let r=await get();expect(value(r,'study','study')).toBe(90);expect(r.durations.find(d=>d.label==='Study')?.value).toBe(90);expect(r.exportRows.filter(e=>e.category==='study')).toHaveLength(1);expect(value(r,'nutrition','water')).toBeCloseTo(.5/7);
  expect((await client.patch('/self-care/entries/'+encodeURIComponent(water.json.id),{amount:1000,version:water.json.updatedAt})).status).toBe(200);r=await get();expect(value(r,'nutrition','water')).toBeCloseTo(1/7);
  await client.del('/self-care/entries/'+encodeURIComponent(water.json.id));expect(value(await get(),'nutrition','water')).toBe(0);
  expect(value((await other.client.get(`/self-care/reports?from=${from}&to=${to}`)).json,'study','study')).toBe(0);
 });
 it('respects custom weekdays and unlogged scheduled misses without counting off days',async()=>{
  const {client}=await signup();const h=await client.post('/self-care/entries',{...newHabit(from),title:'MWF habit',details:{category:'Learning',weekdays:'1,3,5'}});expect(h.status).toBe(201);
  await client.post('/self-care/habits/'+encodeURIComponent(h.json.id)+'/occurrences',{date:from,status:'completed'});
  await client.post('/self-care/habits/'+encodeURIComponent(h.json.id)+'/occurrences',{date:'2026-10-16',status:'completed'});
  const r=(await client.get(`/self-care/reports?from=${from}&to=${to}`)).json as CareReport;
  expect(value(r,'habits','completed')).toBe(2);expect(value(r,'habits','missed')).toBe(1);expect(value(r,'habits','completion')).toBeCloseTo(200/3);expect(value(r,'habits','streak')).toBe(1);
 });
 it('uses selected-range measurement min/max/average, leaves gaps, and excludes planned measurements',async()=>{
  const {client}=await signup();for(const [date,weight] of [['2026-10-11',99],[from,70],[to,68]])await client.post('/self-care/entries',{...input,module:'health',date,details:{weight,heartRate:72}});
  await client.post('/self-care/entries',{...input,module:'health',status:'planned',details:{weight:200}});
  const r=(await client.get(`/self-care/reports?from=${from}&to=${to}`)).json as CareReport;
  expect(value(r,'health','weight')).toBe(68);expect(section(r,'health').metrics.find(m=>m.key==='weight')?.caption).toContain('Avg 69.0');expect(section(r,'health').series.find(s=>s.key==='weight')?.points[1].value).toBeNull();
 });
 it('exports only selected records with timezone/units and projects appointment instants to the account date',async()=>{
  const {client}=await signup();await client.patch('/me/preferences',{timezone:'Asia/Riyadh'});
  const visit=await client.post('/self-care/entries',{...input,module:'appointments',date:'2026-10-11',time:'23:30',status:'completed',amount:1,details:{timezone:'UTC',doctor:'Synthetic',type:'Other'}});expect(visit.status).toBe(201);
  const r=(await client.get(`/self-care/reports?from=${from}&to=${from}`)).json as CareReport;
  expect(value(r,'appointments','total')).toBe(1);expect(r.exportRows.find(e=>e.category==='appointments')?.date).toBe(from);
  const csv=reportCsv(r,'appointments');expect(csv).toContain('"source_id","date","timezone"');expect(csv).toContain('"Asia/Riyadh"');expect(csv).toContain('"visits"');expect(reportCsv(r,'nutrition')).not.toContain('"appointments","recorded amount"');
 });
});
describe('Shared reports arithmetic and filters',()=>{
 it('uses inclusive calendar-month presets and leap-year boundaries',()=>{expect(reportRange('Last 7 days','2026-10-22')).toEqual({from:'2026-10-16',to:'2026-10-22'});expect(reportRange('Last 3 months','2026-01-31').from).toBe('2025-11-01');expect(reportRange('This year','2024-02-29').from).toBe('2024-01-01');expect(reportNumber(59.9,'min')).toBe('1h 0m');});
 it('deduplicates IDs, excludes annotation/excluded sleep and guards CSV formula cells',()=>{
  const row={...input,module:'reading',id:'one',userId:'qa',createdAt:1,updatedAt:1,parentId:null,repeat:'none',notes:'',fileKey:null,fileName:null,amount:30,details:{readingKind:'Session',pages:10}} as CareEntry;
  const r=buildCareReport({from,to,today:to,timezone:'UTC',now:1,entries:[row,row,{...row,id:'note',details:{readingKind:'Annotation'},amount:500}],logs:[{id:'daily',date:from,category:'study',minutes:60,topic:'QA'},{id:'daily',date:from,category:'study',minutes:60,topic:'QA'}],topics:[],goals:[]});
  expect(value(r,'study','reading')).toBe(30);expect(value(r,'study','study')).toBe(60);expect(r.durations.reduce((n,d)=>n+d.value,0)).toBe(90);
  r.exportRows[0].metric='=HYPERLINK("bad")';expect(reportCsv(r)).toContain("'=HYPERLINK");
 });
});

it('builds larger daily datasets without losing totals or multiplying schedule projections',()=>{
 const rows=Array.from({length:10000},(_,i)=>({...input,id:'load-'+i,userId:'qa',module:'water',date:i%2?from:to,kind:'log',status:'completed',amount:250,repeat:'none',parentId:null,notes:'',fileKey:null,fileName:null,createdAt:1,updatedAt:1,details:{}} as CareEntry));
 const start=Date.now();const report=buildCareReport({from,to,today:to,timezone:'UTC',now:1,entries:rows,logs:[],goals:[],topics:[]});
 expect(report.exportRows).toHaveLength(10000);expect(value(report,'nutrition','water')).toBeCloseTo(2500000/7/1000);expect(report.durations).toEqual([]);expect(Date.now()-start).toBeLessThan(3000);
});

it('uses account-local time for due medicine and planned visits and records water-goal achievement',()=>{
 const row={...input,id:'base',userId:'qa',createdAt:1,updatedAt:1,repeat:'none',parentId:null,notes:'',fileKey:null,fileName:null} as CareEntry;
 const data=buildCareReport({from,to:from,today:from,timezone:'Asia/Riyadh',now:Date.parse(from+'T09:00:00Z'),goals:[],topics:[],logs:[],entries:[{...row,id:'water',amount:2500},{...row,id:'dose1',module:'medicine',status:'planned',time:'10:00',amount:1},{...row,id:'dose2',module:'medicine',time:'11:00',amount:1},{...row,id:'past',module:'appointments',time:'10:00',status:'planned'},{...row,id:'future',module:'appointments',time:'13:00',status:'planned'}]});
 expect(value(data,'overview','medicine')).toBe(50);expect(value(data,'appointments','overdue')).toBe(1);expect(value(data,'appointments','upcoming')).toBe(1);expect(value(data,'nutrition','waterAchievement')).toBe(100);expect(value(data,'nutrition','waterDays')).toBe(1);
});
