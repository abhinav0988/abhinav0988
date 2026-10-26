import {describe,it,expect} from 'vitest';
import {env} from 'cloudflare:test';
import {habitStats,habitPeriod,newHabit,habitDate,type CareEntry} from '@progressstack/shared';
import {signup} from './helpers';
import {localParts} from '../src/lib/dates';
import {selfCareReminders} from '../src/lib/selfCareReminders';
const today=()=>localParts(Date.now(),'UTC').date;
const definition=()=>({...newHabit(today()),title:'Synthetic Learning',details:{category:'Learning',weekdays:'',reminderEnabled:'Yes',goal:'Read 20 pages'}});
describe('Habit canonical lifecycle and reminder rules in actual D1',()=>{
 it('creates once, completes once, undoes without extra logs and preserves history on pause/delete',async()=>{
  const {client,user}=await signup();const payload={operationId:'habit-stable-save',input:definition()};const a=await client.post('/self-care/records',payload),b=await client.post('/self-care/records',payload);expect(a.status).toBe(201);expect(b.json.id).toBe(a.json.id);const id=a.json.id;
  expect((await client.get('/self-care/reminders?module=habits')).json.items).toHaveLength(1);
  const done=await client.post('/self-care/habits/'+encodeURIComponent(id)+'/occurrences',{date:today(),status:'completed'});expect(done.status).toBe(200);const again=await client.post('/self-care/habits/'+encodeURIComponent(id)+'/occurrences',{date:today(),status:'completed'});expect(again.json.id).toBe(done.json.id);
  const undo=await client.post('/self-care/habits/'+encodeURIComponent(id)+'/occurrences',{date:today(),status:'planned',version:again.json.updatedAt});expect(undo.status).toBe(200);expect(undo.json.status).toBe('planned');
  expect((await client.post('/self-care/habits/'+encodeURIComponent(id)+'/occurrences',{date:today(),status:'completed',version:done.json.updatedAt})).status).toBe(409);
  await client.post('/self-care/habits/'+encodeURIComponent(id)+'/occurrences',{date:today(),status:'completed'});
  expect((await client.patch('/self-care/entries/'+encodeURIComponent(id),{status:'paused'})).status).toBe(200);expect((await client.get('/self-care/reminders?module=habits')).json.items).toHaveLength(0);
  expect((await client.get('/self-care/entries/'+encodeURIComponent(done.json.id))).json.status).toBe('completed');
  await client.patch('/self-care/entries/'+encodeURIComponent(id),{status:'active'});expect((await client.get('/self-care/reminders?module=habits')).json.items).toHaveLength(1);
  await client.del('/self-care/entries/'+encodeURIComponent(id));expect((await client.get('/self-care/reminders?module=habits')).json.items).toHaveLength(0);expect((await client.get('/self-care/entries/'+encodeURIComponent(done.json.id))).json.status).toBe('completed');
  expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM care_entries WHERE user_id=? AND id=? AND date=?").bind(user.id,done.json.id,today()).first<{n:number}>())?.n).toBe(1);
 });
 it('enables/disables/reactivates without stale snoozes, conflicts or duplicate operation rules',async()=>{
  const {client}=await signup(),other=await signup(),input={module:'habits',title:'Synthetic Reminder',date:habitDate(today(),1),time:'10:00',timezone:'UTC',repeat:'daily',enabled:true,weekdays:'1,3,5'};
  const a=await client.post('/self-care/habits/reminders',{operationId:'habit-reminder-save',input});expect(a.status).toBe(201);const b=await client.post('/self-care/habits/reminders',{operationId:'habit-reminder-save',input});expect(b.json.id).toBe(a.json.id);const id=encodeURIComponent(a.json.id);
  expect((await other.client.patch('/self-care/reminders/'+id,{enabled:false})).status).toBe(404);
  await client.post('/self-care/reminders/'+id+'/snooze',{minutes:10});expect((await client.get('/self-care/reminders?module=habits')).json.items).toHaveLength(2);
  const off=await client.patch('/self-care/reminders/'+id,{version:a.json.updatedAt,enabled:false});expect(off.status).toBe(200);expect((await client.get('/self-care/notification-plan')).json.items).toHaveLength(0);expect((await client.get('/self-care/reminders?module=habits')).json.items).toHaveLength(1);
  expect((await client.patch('/self-care/reminders/'+id,{version:a.json.updatedAt,enabled:true})).status).toBe(409);
  const on=await client.patch('/self-care/reminders/'+id,{version:off.json.updatedAt,enabled:true});expect(on.status).toBe(200);const plan=(await client.get('/self-care/notification-plan')).json.items;expect(plan.length).toBeGreaterThan(0);expect(new Set(plan.map((p:{id:string})=>p.id)).size).toBe(plan.length);
  await client.post('/self-care/reminders/'+id+'/snooze',{minutes:5});await client.patch('/self-care/reminders/'+id,{time:'12:00',weekdays:'2,4'});expect((await client.get('/self-care/reminders?module=habits')).json.items).toHaveLength(1);
  await client.del('/self-care/reminders/'+id);expect((await client.get('/self-care/notification-plan')).json.items).toHaveLength(0);
 });
 it('synchronizes a habit-owned reminder toggle with the source definition',async()=>{const {client}=await signup();const h=await client.post('/self-care/entries',definition());const r=(await client.get('/self-care/reminders?module=habits')).json.items[0];await client.patch('/self-care/reminders/'+encodeURIComponent(r.id),{enabled:false});expect((await client.get('/self-care/entries/'+encodeURIComponent(h.json.id))).json.details.reminderEnabled).toBe('No');await client.patch('/self-care/reminders/'+encodeURIComponent(r.id),{enabled:true});expect((await client.get('/self-care/entries/'+encodeURIComponent(h.json.id))).json.details.reminderEnabled).toBe('Yes');});
 it('persists account-owned preferences without counting them as active habits',async()=>{const {client}=await signup(),other=await signup();const settings={defaultView:'Month',weekStart:'Sunday',snoozeMinutes:5,customCategories:'Creative'};expect((await client.put('/self-care/habits/preferences',settings)).status).toBe(200);expect((await client.get('/self-care/habits/preferences')).json).toMatchObject(settings);expect((await other.client.get('/self-care/habits/preferences')).json.defaultView).toBe('Today');expect((await client.get('/self-care/entries?module=habits&kind=item&status=active')).json.items).toHaveLength(0);});
});
describe('Schedule-aware habit math',()=>{
 const h={...newHabit('2026-10-12'),id:'qa-habit',userId:'qa-user',createdAt:1,updatedAt:1,details:{category:'Learning',weekdays:'1,3,5'}} as CareEntry;
 const log=(date:string,status='completed')=>({...h,id:'log:'+date,kind:'log',parentId:h.id,date,status}) as CareEntry;
 it('does not break Monday Wednesday Friday streaks on off days',()=>{const logs=[log('2026-10-12'),log('2026-10-14'),log('2026-10-16')];expect(habitStats(h,logs,'2026-10-17')).toMatchObject({current:3,longest:3,missed:0});expect(habitPeriod([h],logs,'2026-10-18',7)).toMatchObject({total:3,completed:3,percent:100,missed:0});});
 it('counts scheduled misses and corrections, not paused days or other modules',()=>{const logs=[log('2026-10-12'),log('2026-10-16')];expect(habitStats(h,logs,'2026-10-17')).toMatchObject({current:1,longest:1,missed:1});expect(habitStats({...h,status:'paused'},logs,'2026-10-22').missed).toBe(0);expect(habitPeriod([h],logs,'2026-10-17',7).percent).toBe(67);});
});
it('does not count paused days after a habit is reactivated',()=>{const h={...newHabit('2026-10-12'),id:'history-habit',userId:'qa',createdAt:1,updatedAt:2,details:{scheduleHistory:JSON.stringify([{from:'2026-10-12',active:true,repeat:'daily',weekdays:''},{from:'2026-10-14',active:false,repeat:'daily',weekdays:''},{from:'2026-10-16',active:true,repeat:'daily',weekdays:''}])}} as CareEntry;expect(habitPeriod([h],[],'2026-10-16',5).total).toBe(3);});
it('skips a reminder occurrence without changing habit completion history',async()=>{const {client}=await signup();const rule=await client.post('/self-care/habits/reminders',{operationId:'skip-reminder-rule',input:{module:'habits',title:'Synthetic skip',date:habitDate(today(),1),time:'12:00',repeat:'daily',timezone:'UTC'}});const id=encodeURIComponent(rule.json.id),before=(await client.get('/self-care/notification-plan')).json.items.filter((i:{reminderId:string})=>i.reminderId===rule.json.id);expect(before.length).toBeGreaterThan(0);expect((await client.post('/self-care/habits/reminders/'+id+'/skip',{})).status).toBe(200);const after=(await client.get('/self-care/notification-plan')).json.items.filter((i:{reminderId:string})=>i.reminderId===rule.json.id);expect(after.length).toBe(before.length-1);expect((await client.get('/self-care/entries?module=habits&kind=log&status=completed')).json.items).toHaveLength(0);await client.put('/self-care/habits/reminders/'+id+'/metadata',{notes:'Retained note',snoozeMinutes:5});expect((await client.get('/self-care/habits/reminders/'+id+'/metadata')).json).toMatchObject({notes:'Retained note',snoozeMinutes:5});expect((await client.get('/self-care/notification-plan')).json.items.filter((i:{reminderId:string})=>i.reminderId===rule.json.id)).toHaveLength(after.length);await client.del('/self-care/reminders/'+id);expect((await client.get('/self-care/entries?module=habits&kind=item')).json.items).toHaveLength(0);});
it('persists a real daily-summary rule linked to current habit insights',async()=>{const {client}=await signup();expect((await client.put('/self-care/habits/preferences',{dailySummary:true,summaryTime:'23:00'})).status).toBe(200);const rules=(await client.get('/self-care/reminders?module=habits')).json.items.filter((r:{id:string})=>r.id.startsWith('habit-summary:'));expect(rules).toHaveLength(1);expect(rules[0].enabled).toBe(true);expect((await client.get('/self-care/notification-plan')).json.items.filter((r:{reminderId:string})=>r.reminderId===rules[0].id).every((r:{link:string})=>r.link==='/self-care/habits?view=insights')).toBe(true);await client.put('/self-care/habits/preferences',{dailySummary:false});expect((await client.get('/self-care/notification-plan')).json.items.filter((r:{reminderId:string})=>r.reminderId===rules[0].id)).toHaveLength(0);});

it('honors a skipped occurrence in both native plans and the server inbox without skipping the next scheduled day',async()=>{
 const {client,user}=await signup();
 const rule=await client.post('/self-care/habits/reminders',{operationId:'server-skip-regression',input:{module:'habits',title:'Skipped on both channels',date:habitDate(today(),1),time:'12:00',repeat:'daily',timezone:'UTC'}});
 const id=encodeURIComponent(rule.json.id);
 const skip=await client.post('/self-care/habits/reminders/'+id+'/skip',{});
 expect(skip.status).toBe(200);
 const date=skip.json.skippedDate;
 await selfCareReminders(env.DB,Date.parse(date+'T12:01:00Z'));
 const count=async()=> (await env.DB.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND title=?').bind(user.id,'Skipped on both channels').first<{n:number}>())?.n;
 expect(await count()).toBe(0);
 expect((await client.get('/self-care/notification-plan')).json.items.some((row:{reminderId:string;occurrenceDate:string})=>row.reminderId===rule.json.id&&row.occurrenceDate===date)).toBe(false);
 await selfCareReminders(env.DB,Date.parse(habitDate(date,1)+'T12:01:00Z'));
 expect(await count()).toBe(1);
 await selfCareReminders(env.DB,Date.parse(habitDate(date,1)+'T12:02:00Z'));
 expect(await count()).toBe(1);
});

it('preserves past scheduled misses when recurrence is edited through the habit-owned reminder',async()=>{
 const {client}=await signup();
 const start=habitDate(today(),-7);
 const habit=await client.post('/self-care/entries',{...definition(),date:start});
 const rule=(await client.get('/self-care/reminders?module=habits')).json.items[0];
 const weekdays=String((new Date(today()+'T12:00:00Z').getUTCDay()+1)%7);
 expect((await client.patch('/self-care/reminders/'+encodeURIComponent(rule.id),{version:rule.updatedAt,repeat:'weekly',weekdays,date:habitDate(today(),1)})).status).toBe(200);
 const saved=(await client.get('/self-care/entries/'+encodeURIComponent(habit.json.id))).json;
 expect(saved.date).toBe(start);
 expect(habitPeriod([saved],[],today(),8)).toMatchObject({total:7,missed:7});
 expect(habitStats(saved,[],today()).missed).toBe(7);
});

it('rejects one-time recurrence on habit-owned rules before corrupting the canonical habit schedule',async()=>{
 const {client}=await signup();const h=await client.post('/self-care/entries',definition());
 const rule=(await client.get('/self-care/reminders?module=habits')).json.items[0];
 expect((await client.patch('/self-care/reminders/'+encodeURIComponent(rule.id),{version:rule.updatedAt,repeat:'once'})).status).toBe(400);
 expect((await client.get('/self-care/reminders/'+encodeURIComponent(rule.id))).json.repeat).toBe('daily');
 expect((await client.get('/self-care/entries/'+encodeURIComponent(h.json.id))).json.repeat).toBe('daily');
});
