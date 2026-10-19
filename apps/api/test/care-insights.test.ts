import { describe, expect, it } from 'vitest';
import { scheduledCareStreak } from '@progressstack/shared';
import { signup, Client } from './helpers';
const base={kind:'log',title:'Insights QA',date:'2026-10-16',time:'09:00',amount:1,status:'completed',details:{}};
describe('Recorded care insights',()=>{
  it('requires authentication and validates bounded real date ranges',async()=>{
    expect((await new Client().get('/self-care/insights?from=2026-10-16&to=2026-10-16')).status).toBe(401);
    const {client}=await signup();
    for(const query of ['from=2026-02-30&to=2026-10-16','from=2026-10-17&to=2026-10-16','from=2024-01-01&to=2026-10-16'])expect((await client.get(`/self-care/insights?${query}`)).status).toBe(400);
  });
  it('returns empty data without manufacturing measurements or scores',async()=>{
    const {client}=await signup();const result=await client.get('/self-care/insights?from=2026-10-16&to=2026-10-16');
    expect(result.status).toBe(200);expect(result.json).toMatchObject({stats:[],measurements:[],habitStreaks:[],categories:[]});
  });
  it('aggregates completed logs, library state and explicit measurements with account isolation',async()=>{
    const {client}=await signup();const {client:other}=await signup();
    for(const [date,weight] of [['2026-10-15',70],['2026-10-16',69]] as const)expect((await client.post('/self-care/entries',{...base,module:'health',date,details:{weight}})).status).toBe(201);
    expect((await client.post('/self-care/entries',{...base,module:'health',status:'planned',details:{weight:99}})).status).toBe(201);
    await client.post('/self-care/entries',{...base,module:'reading',kind:'item',status:'completed'});
    await client.post('/self-care/entries',{...base,module:'reading',amount:30,details:{pages:15}});
    await other.post('/self-care/entries',{...base,module:'health',details:{weight:200}});
    const result=await client.get('/self-care/insights?from=2026-10-15&to=2026-10-16');
    expect(result.status).toBe(200);
    expect(result.json.measurements).toEqual([expect.objectContaining({module:'health',field:'weight',value:69,average:69.5,minimum:69,maximum:70})]);
    expect(result.json.stats).toEqual(expect.arrayContaining([expect.objectContaining({module:'reading',total:30,pages:15,finishedItems:1}),expect.objectContaining({module:'health',completed:2,planned:1})]));
    const empty=await other.get('/self-care/insights?from=2026-10-15&to=2026-10-15');expect(empty.json.measurements).toEqual([]);
  });
  it('counts scheduled habit days, preserves rest days and resets a missed scheduled day',()=>{
    const rows=[{date:'2026-10-12',completed:1,scheduled:1},{date:'2026-10-14',completed:1,scheduled:1},{date:'2026-10-16',completed:0,scheduled:1}];
    expect(scheduledCareStreak(rows,'2026-10-16')).toMatchObject({current:2,longest:2,completedDays:2,scheduledDays:3});
    expect(scheduledCareStreak(rows,'2026-10-17').current).toBe(0);
    expect(scheduledCareStreak([...rows.slice(0,2),{...rows[2],skipped:1}],'2026-10-16').current).toBe(0);
  });
});
