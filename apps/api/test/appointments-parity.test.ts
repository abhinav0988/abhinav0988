import {describe,expect,it} from 'vitest';
import {env} from 'cloudflare:test';
import {newAppointment,appointmentInstant,appointmentOffsets,appointmentRows,type CareEntry} from '@progressstack/shared';
import {signup} from './helpers';
import {addDays,localParts} from '../src/lib/dates';
const future=()=>addDays(localParts(Date.now(),'UTC').date,2);
const input=()=>({...newAppointment(future(),'12:30','UTC'),title:'Synthetic consultation',details:{...newAppointment(future(),'12:30','UTC').details,doctor:'Synthetic provider',specialty:'Synthetic specialty',facility:'Synthetic clinic',reason:'QA only',reminderEnabled:'Yes'}});
describe('Appointments canonical lifecycle with actual D1 and reminder plans',()=>{
 it('persists once, preserves canonical schedule identity, reschedules reminders and cancels snoozes',async()=>{
  const {client,user}=await signup(),other=await signup(),payload={operationId:'appointment-rapid-save',input:input()};
  const a=await client.post('/self-care/records',payload),b=await client.post('/self-care/records',payload);expect(a.status).toBe(201);expect(b.json.id).toBe(a.json.id);
  const id=a.json.id;
  expect((await other.client.get('/self-care/entries/'+encodeURIComponent(id))).status).toBe(404);
  expect((await other.client.patch('/self-care/entries/'+encodeURIComponent(id),{title:'Intrusion'})).status).toBe(404);
  let rules=(await client.get('/self-care/reminders?module=appointments')).json.items;expect(rules).toHaveLength(3);
  const plan=(await client.get('/self-care/notification-plan')).json.items;expect(plan.filter((r:{reminderId:string})=>r.reminderId.startsWith('appointment:'+id+':'))).toHaveLength(3);expect(plan.every((r:{link:string})=>r.link.includes(encodeURIComponent(id)))).toBe(true);
  expect((await client.post('/self-care/reminders/'+encodeURIComponent(rules[0].id)+'/snooze',{minutes:10})).status).toBe(200);
  const edit=await client.patch('/self-care/entries/'+encodeURIComponent(id),{version:a.json.updatedAt,date:addDays(future(),1),time:'13:45'});expect(edit.status).toBe(200);
  rules=(await client.get('/self-care/reminders?module=appointments')).json.items;expect(rules).toHaveLength(3);expect(rules.some((r:{id:string})=>r.id.startsWith('snooze:'))).toBe(false);
  const updated=(await client.get('/self-care/notification-plan')).json.items;expect(updated.map((r:{at:number})=>r.at).sort()).not.toEqual(plan.map((r:{at:number})=>r.at).sort());
  expect((await client.patch('/self-care/entries/'+encodeURIComponent(id),{version:a.json.updatedAt,title:'Stale'})).status).toBe(409);
  const schedule=(await client.get('/schedule/items?from='+future()+'&to='+addDays(future(),2))).json.care;
  expect(schedule.filter((r:{sourceId:string})=>r.sourceId===id)).toHaveLength(1);expect(schedule.find((r:{sourceId:string})=>r.sourceId===id).date).toBe(edit.json.date);
  expect((await client.patch('/self-care/entries/'+encodeURIComponent(id),{version:edit.json.updatedAt,status:'cancelled'})).status).toBe(200);
  expect((await client.get('/self-care/reminders?module=appointments')).json.items).toHaveLength(0);expect((await client.get('/self-care/notification-plan')).json.items).toHaveLength(0);
  expect((await client.post('/self-care/reminders/'+encodeURIComponent('appointment:'+id+':10')+'/snooze',{minutes:10})).status).toBe(404);
  expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM care_entries WHERE user_id=? AND module=\'appointments\'').bind(user.id).first<{n:number}>())?.n).toBe(1);
 });
 it('cleans reminders on completion/deletion; preserves custom categories and metadata',async()=>{
  const {client}=await signup();
  for(const status of ['completed','delete']){const a=await client.post('/self-care/entries',{...input(),details:{...input().details,type:'Other',customType:'Synthetic personal visit'}});expect(a.status).toBe(201);
   if(status==='delete')expect((await client.del('/self-care/entries/'+encodeURIComponent(a.json.id))).status).toBe(200);else expect((await client.patch('/self-care/entries/'+encodeURIComponent(a.json.id),{status})).status).toBe(200);
   expect((await client.get('/self-care/reminders?module=appointments')).json.items).toHaveLength(0);
  }
 });
 it('validates DST gaps, reminder offsets, units and timezone without fake availability',async()=>{
  const {client}=await signup();
  for(const details of [{duration:0},{duration:2.5},{timezone:'not/a-zone'},{reminderOffsets:'0,10'},{reminderOffsets:'10,no'},{timezone:'America/New_York'}]){
   const data={...input(),...(details.timezone==='America/New_York'?{date:'2026-03-08',time:'02:30'}:{}),details:{...input().details,...details}};
   expect((await client.post('/self-care/entries',data)).status).toBe(400);
  }
  expect(appointmentOffsets('1440,10,10')).toEqual([1440,10]);expect(appointmentInstant({date:'2026-11-01',time:'01:30',details:{timezone:'America/New_York'}})).toBe(Date.parse('2026-11-01T05:30:00Z'));
 });
 it('honours quiet hours and prevents reminders deferred beyond the visit',async()=>{
  const {client,user}=await signup();const tomorrow=addDays(localParts(Date.now(),'UTC').date,1);
  await env.DB.prepare("UPDATE user_preferences SET timezone='UTC',quiet_hours_enabled=1,quiet_hours_start='00:00',quiet_hours_end='23:59' WHERE user_id=?").bind(user.id).run();
  const a=await client.post('/self-care/entries',{...input(),date:tomorrow,time:'12:30',details:{...input().details,reminderOffsets:'10'}});expect(a.status).toBe(201);
  expect((await client.get('/self-care/notification-plan')).json.items).toHaveLength(0);
 });
});

describe('Appointment chronology across timezones',()=>{
 it('orders by actual visit instant, including legacy rows using the account timezone',()=>{
  const row=(id:string,time:string,timezone?:string)=>({...newAppointment('2026-10-25',time,timezone??'UTC'),id,details:timezone?{timezone}:{}} as CareEntry);
  const rows=[row('london','09:00','UTC'),row('riyadh','10:00','Asia/Riyadh'),row('legacy','08:30')];
  expect(appointmentRows(rows,'Asia/Riyadh').map(r=>r.id)).toEqual(['legacy','riyadh','london']);
 });
});
