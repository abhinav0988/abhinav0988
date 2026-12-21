import { d1Files } from '../src/lib/fileStore';
import { describe, expect, it } from 'vitest';
import { env } from 'cloudflare:test';
import { healthSeries, healthTimeline } from '@progressstack/shared';
import { signup } from './helpers';
const base={module:'health',kind:'log',title:'Synthetic blood pressure',date:'2026-10-21',time:'09:00',amount:1,status:'completed',details:{systolic:120,diastolic:80,weight:68.5}};
describe('Health records parity with real D1 and R2',()=>{
 it('persists once, validates vitals, rejects stale edits and cross-account access, recalculates after edits',async()=>{
  const {client}=await signup(),other=await signup();
  const payload={operationId:'health-rapid-save',input:base};
  const a=await client.post('/self-care/records',payload),b=await client.post('/self-care/records',payload);
  expect(a.status).toBe(201);expect(b.json.id).toBe(a.json.id);
  expect((await other.client.get('/self-care/entries/'+a.json.id)).status).toBe(404);
  expect((await other.client.patch('/self-care/entries/'+a.json.id,{title:'intrusion'})).status).toBe(404);
  for(const details of [{systolic:120},{weight:0},{heartRate:301},{temperature:51}])expect((await client.post('/self-care/entries',{...base,details})).status).toBe(400);
  const edited=await client.patch('/self-care/entries/'+a.json.id,{version:a.json.updatedAt,details:{...base.details,weight:67.8}});expect(edited.status).toBe(200);
  expect((await client.patch('/self-care/entries/'+a.json.id,{version:a.json.updatedAt,title:'stale'})).status).toBe(409);
  const rows=(await client.get('/self-care/entries?module=health&kind=log')).json.items;
  expect(healthSeries(rows,'weight','2026-10-01','2026-10-31').map(p=>p.value)).toEqual([67.8]);
  expect((await env.DB.prepare('SELECT details FROM care_entries WHERE id=?').bind(a.json.id).first<{details:string}>())?.details).toContain('67.8');
  expect((await client.del('/self-care/entries/'+a.json.id)).status).toBe(200);expect((await client.get('/self-care/entries/'+a.json.id)).status).toBe(404);
 });
 it('keeps canonical source identities and user-entered profile, conditions, allergies and notes',async()=>{
  const {client}=await signup();
  for(const recordType of ['Condition','Allergy','General note','Profile','Preventive care']){
   const res=await client.post('/self-care/entries',{...base,kind:'item',status:'active',title:recordType,details:recordType==='Profile'?{recordType,age:28,height:170,bloodGroup:'O+'}:{recordType}});expect(res.status).toBe(201);
  }
  const medicine=await client.post('/self-care/entries',{...base,module:'medicine',kind:'item',status:'active',details:{dosage:'1 capsule'}}),visit=await client.post('/self-care/entries',{...base,module:'appointments',status:'planned',details:{doctor:'Synthetic provider'}});
  expect(medicine.status).toBe(201);expect(visit.status).toBe(201);
  const all=(await client.get('/self-care/entries?limit=500')).json.items;
  const timeline=healthTimeline([...all,...all]);expect(timeline).toHaveLength(7);expect(timeline.find(e=>e.id===medicine.json.id)?.module).toBe('medicine');
 });
 it('allows only owned existing R2 attachments',async()=>{
  const {client,user}=await signup(),other=await signup(),key=user.id+'/docs/health.pdf';
  await d1Files(env.DB).put(key,'%PDF-1.4 synthetic report',{httpMetadata:{contentType:'application/pdf'},customMetadata:{fileName:'health.pdf'}});
  const record=await client.post('/self-care/entries',{...base,kind:'item',status:'active',details:{recordType:'Lab report'},fileKey:key,fileName:'health.pdf'});expect(record.status).toBe(201);
  expect((await client.get('/files/'+key)).status).toBe(200);expect((await other.client.get('/files/'+key)).status).toBe(404);
  expect((await other.client.post('/self-care/entries',{...base,fileKey:key})).status).toBe(400);
  expect((await client.post('/self-care/entries',{...base,fileKey:user.id+'/docs/missing.pdf'})).status).toBe(400);
  const shared=await client.post('/self-care/entries',{...base,kind:'item',status:'active',details:{recordType:'Lab report'},fileKey:key,fileName:'shared.pdf'});expect(shared.status).toBe(201);
  const replacement=user.id+'/docs/replacement.pdf';await d1Files(env.DB).put(replacement,'synthetic replacement',{httpMetadata:{contentType:'application/pdf'}});
  expect((await client.patch('/self-care/entries/'+record.json.id,{fileKey:replacement,fileName:'replacement.pdf'})).status).toBe(200);expect(await d1Files(env.DB).head(key)).not.toBeNull();
  await client.del('/self-care/entries/'+shared.json.id);expect(await d1Files(env.DB).head(key)).toBeNull();
  expect((await client.del('/self-care/entries/'+record.json.id)).status).toBe(200);expect(await d1Files(env.DB).head(replacement)).toBeNull();
 });
});
