import { env } from 'cloudflare:test';
import { selfCareReminders } from '../src/lib/selfCareReminders';
import { describe, expect, it } from 'vitest';
import { signup } from './helpers';
import { medicineAdherence, type CareEntry } from '@progressstack/shared';
const today = new Date().toISOString().slice(0, 10);
const medicine = { module: 'medicine', kind: 'item', title: 'Medicine parity QA', date: today, time: '08:00', amount: 1, status: 'active', repeat: 'daily', details: { dosage: '1 recorded tablet', stock: 30, extraTimes: '20:00', reminderEnabled: 'Yes', refillEnabled: 'Yes', refillAt: 5, inventoryUnit: 'tablets', snoozeMinutes: 10, showMedicineName: 'No' } };
describe('Medicine parity contract', () => {
    it('reconciles multiple medicine reminders, privacy, snooze, pause and deletion without discarding taken history', async () => {
        const { client } = await signup();
        await client.patch('/me/preferences', { timezone: 'UTC' });
        const created = await client.post('/self-care/records', { operationId: 'medicine-parity-qa', input: medicine });
        expect(created.status).toBe(201);
        const id = created.json.id;
        const rules = (await client.get('/self-care/reminders?module=medicine')).json.items;
        expect(rules).toHaveLength(2);
        expect(rules.every((r: {
            title: string;
            enabled: boolean;
        }) => r.title === 'Medicine reminder' && r.enabled)).toBe(true);
        const scheduled = (await client.get(`/self-care/entries?module=medicine&kind=log&from=${today}&to=${today}`)).json.items;
        expect(scheduled).toHaveLength(2);
        const dose = scheduled.find((r: {
            time: string;
        }) => r.time === '08:00');
        expect((await client.patch(`/self-care/entries/${dose.id}`, { status: 'completed', version: dose.updatedAt })).status).toBe(200);
        expect((await client.get(`/self-care/entries/${id}`)).json.usage.remaining).toBe(29);
        await client.post(`/self-care/reminders/${encodeURIComponent(rules[0].id)}/snooze`, { minutes: 10 });
        await client.post(`/self-care/reminders/${encodeURIComponent(rules[0].id)}/snooze`, { minutes: 15 });
        expect((await client.get('/self-care/reminders?module=medicine')).json.total).toBe(3);
        const edited = await client.patch(`/self-care/entries/${id}`, { time: '09:00', details: { ...medicine.details, extraTimes: '21:00' }, version: created.json.updatedAt });
        expect(edited.status).toBe(200);
        expect((await client.get(`/self-care/entries/${dose.id}`)).json.status).toBe('completed');
        const current = (await client.get(`/self-care/entries/${id}`)).json;
        expect((await client.patch(`/self-care/entries/${id}`, { status: 'paused', version: current.updatedAt })).status).toBe(200);
        expect((await client.get('/self-care/reminders?module=medicine&enabled=true')).json.items).toHaveLength(0);
        expect((await client.patch(`/self-care/entries/${dose.id}`, { status: 'planned' })).status).toBe(200);
        expect((await client.get(`/self-care/entries/${id}`)).json.usage.remaining).toBe(30);
        await client.patch(`/self-care/entries/${dose.id}`, { status: 'completed' });
        await client.del(`/self-care/entries/${id}`);
        expect((await client.get('/self-care/reminders?module=medicine')).json.total).toBe(0);
        expect((await client.get(`/self-care/entries/${dose.id}`)).json).toMatchObject({ status: 'completed', parentId: null });
    });
    it('rejects rapid concurrent stale edits instead of silently overwriting', async () => {
        const { client } = await signup();
        const row = (await client.post('/self-care/entries', { ...medicine, repeat: 'none', details:{...medicine.details,reminderEnabled:'No'} })).json;
        const results = await Promise.all([client.patch(`/self-care/entries/${row.id}`, { notes: 'device A', version: row.updatedAt }), client.patch(`/self-care/entries/${row.id}`, { notes: 'device B', version: row.updatedAt })]);
        expect(results.map(r => r.status).sort()).toEqual([200, 409]);
    });
    it('counts due outcomes by dose rather than dosage amount', () => {
        const rows = [{ kind: 'log', status: 'completed', date: today, time: '08:00', amount: 2 }, { kind: 'log', status: 'planned', date: today, time: '20:00' }, { kind: 'log', status: 'skipped', date: today, time: '09:00' }, { kind: 'log', status: 'cancelled', date: today, time: '07:00' }] as CareEntry[];
        expect(medicineAdherence(rows, today, '12:00')).toEqual({ taken: 1, total: 2, percent: 50 });
        expect(medicineAdherence([], today).percent).toBeNull();
    });
    it('enforces medicine weekdays, end dates, quiet hours, privacy and stable refill alerts', async () => {
        const { client, user } = await signup();
        const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10), weekday = String(new Date(tomorrow).getUTCDay());
        await client.patch('/me/preferences', { timezone: 'UTC', quietHoursEnabled: false });
        const row = (await client.post('/self-care/entries', { ...medicine, date: tomorrow, details: { ...medicine.details, stock: 4, endDate: tomorrow, weekdays: weekday } })).json;
        const plan = (await client.get('/self-care/notification-plan')).json.items.filter((r: {
            reminderId: string;
        }) => r.reminderId.startsWith(`medicine:${row.id}:`));
        expect(plan).toHaveLength(2);
        expect(plan.every((r: {
            at: number;
            title: string;
        }) => new Date(r.at).toISOString().startsWith(tomorrow) && r.title === 'Medicine reminder')).toBe(true);
        await client.patch('/me/preferences', { quietHoursEnabled: true, quietHoursStart: '00:00', quietHoursEnd: '00:00' });
        expect((await client.get('/self-care/notification-plan')).json.items).toHaveLength(0);
        await selfCareReminders(env.DB, Date.now());
        await selfCareReminders(env.DB, Date.now());
        const alerts = await env.DB.prepare("SELECT * FROM notifications WHERE user_id=? AND dedupe_key LIKE 'medicine-refill:%'").bind(user.id).all();
        expect(alerts.results).toHaveLength(1);
    });
 it('cancels the snoozed alarm with its source reminder',async()=>{
  const {client}=await signup();const rule=(await client.post('/self-care/reminders',{module:'medicine',title:'QA cancel',date:today,time:'23:00',repeat:'daily',timezone:'UTC'})).json;
  const snooze=(await client.post(`/self-care/reminders/${rule.id}/snooze`,{minutes:10})).json;
  await client.patch(`/self-care/reminders/${rule.id}`,{enabled:false});expect((await client.get(`/self-care/reminders/${encodeURIComponent(snooze.id)}`)).json.enabled).toBe(false);
  expect((await client.get('/self-care/notification-plan')).json.items.some((row:{reminderId:string})=>row.reminderId===snooze.id)).toBe(false);
 });

 it('rejects reminders without a recurring schedule and zero-minute snoozes',async()=>{
  const {client}=await signup();expect((await client.post('/self-care/entries',{...medicine,repeat:'none'})).status).toBe(400);
  expect((await client.post('/self-care/entries',{...medicine,details:{...medicine.details,snoozeMinutes:0}})).status).toBe(400);
 });

});
