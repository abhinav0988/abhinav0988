import {describe,expect,it,vi} from 'vitest';
import {env} from 'cloudflare:test';
import {app} from '../src/index';
import {signup,type Client} from './helpers';
import {coachPlan,coachTopics,type CoachTopic} from '@progressstack/shared';
const root='/interview-coach/sessions';
const evaluation={accuracy:8,depth:6,clarity:9,strengths:['Clear approach'],improvements:['Explain concurrency'],followUp:'How do you handle simultaneous requests?'};
const model=(run=vi.fn(async (_model:string,_input:Record<string,unknown>):Promise<unknown>=>({response:JSON.stringify(evaluation)})))=>({bindings:{...env,AI:{run},INTERVIEW_AI_MODEL:'test-feedback',INTERVIEW_ASR_MODEL:'test-asr'},run});
async function call(client:Client,bindings:ReturnType<typeof model>['bindings'],url:string,body:unknown){
 const r=await app.request('http://localhost/api'+url,{method:'POST',headers:{Cookie:client.cookie,'CF-Connecting-IP':client.ip,'Content-Type':'application/json'},body:JSON.stringify(body)},bindings);
 // Mocked response shapes include sessions, validation failures and transcripts.
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 return {status:r.status,json:await r.json() as any};
}
function wav(){const b=new Uint8Array(46),v=new DataView(b.buffer);function s(i:number,a:string){for(const x of a)b[i++]=x.charCodeAt(0);}s(0,'RIFF');v.setUint32(4,38,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,2,true);return btoa(String.fromCharCode(...b));}
describe('Interview Coach',()=>{
 it('selects custom role topics and keeps assessment profiles original',()=>{
  expect(coachPlan('custom','MongoDB Redis').map(q=>q.id)).toEqual(['project-story','mongodb-index','redis']);
  expect(coachPlan('assessment','').map(q=>q.id)).toEqual(['triplet-window','contract-coupon','pair-count']);
  expect(coachTopics([])).toEqual([]);
 });
 it('starts, resumes, isolates and completes all six guided turns with separate self ratings',async()=>{
  const {client}=await signup(),{client:other}=await signup();
  expect((await client.post(root,{profile:'backend',mode:'ai'})).status).toBe(400);
  const first=await client.post(root,{profile:'assessment',mode:'guided',minutes:15});expect(first.status).toBe(201);
  let s=first.json;const url=root+'/'+s.id;
  expect((await client.post(root,{profile:'backend',mode:'guided'})).json.id).toBe(s.id);
  expect((await other.get(url)).status).toBe(404);
  expect((await other.post(url+'/answer',{version:1,answer:'cross account'})).status).toBe(404);
  expect(s.deadlineAt-s.createdAt).toBe(15*60000);
  for(let i=0;i<6;i++){const version=s.version;const out=await client.post(url+'/answer',{version,answer:'Practice answer '+i,selfScore:i===0?0:8});expect(out.status).toBe(200);s=out.json;expect(s.turns[i].answer).toBe('Practice answer '+i);expect((await client.post(url+'/answer',{version,answer:'stale'})).status).toBe(409);if(i===0)expect(s.turns[1].question).toBe(s.plan[0].followUp);}
  expect(s.status).toBe('complete');expect(s.turns).toHaveLength(6);
  const history=await client.get(root);expect(history.json.topics.find((t:CoachTopic)=>t.category==='DSA')).toMatchObject({aiCount:0,selfCount:4,selfAverage:6});
  const data=await client.get('/me/export?format=json');expect(data.json.interview_coach_sessions[0].id).toBe(s.id);
  const next=await client.post(root,{profile:'backend',mode:'guided'});expect(next.status).toBe(201);expect(next.json.id).not.toBe(s.id);
 });
 it('requires consent, validates AI feedback, adapts next question and blocks duplicate inference',async()=>{
  const {client}=await signup(),m=model();const created=await call(client,m.bindings,root,{profile:'backend',mode:'ai'});expect(created.status).toBe(201);const s=created.json,url=root+'/'+s.id;
  expect(m.run).not.toHaveBeenCalled();
  expect((await call(client,m.bindings,url+'/answer',{version:1,answer:'my answer',evaluate:true})).status).toBe(400);
  const out=await call(client,m.bindings,url+'/answer',{version:1,answer:'my answer',evaluate:true,consent:true,selfScore:5});
  expect(out.status).toBe(200);expect(out.json.turns[0].evaluation).toEqual(evaluation);expect(out.json.turns[1].question).toBe(evaluation.followUp);expect(out.json.pendingAt).toBeNull();expect(out.json.version).toBe(3);
  expect((await call(client,m.bindings,url+'/answer',{version:1,answer:'duplicate',evaluate:true,consent:true})).status).toBe(409);expect(m.run).toHaveBeenCalledTimes(1);
  const usage=await env.DB.prepare('SELECT status,kind FROM interview_coach_usage WHERE session_id=?').bind(s.id).first();expect(usage).toEqual({status:'complete',kind:'feedback'});
  const finish=await client.post(url+'/finish',{version:3});expect(finish.json.status).toBe('complete');
  const h=await client.get(root);expect(h.json.topics[0]).toMatchObject({aiCount:1,aiAverage:7.7,selfCount:1,selfAverage:5});
 });
 it('preserves answer and curated follow-up when AI produces invalid data; handles deadline',async()=>{
  const {client,user}=await signup(),m=model(vi.fn(async()=>({response:'invalid json'})));const s=(await call(client,m.bindings,root,{profile:'backend',mode:'ai'})).json,url=root+'/'+s.id;
  const out=await call(client,m.bindings,url+'/answer',{version:1,answer:'kept answer',evaluate:true,consent:true});expect(out.status).toBe(200);expect(out.json.turns[0]).toMatchObject({answer:'kept answer',feedbackStatus:'failed'});expect(out.json.turns[0].evaluation).toBeUndefined();expect(out.json.turns[1].question).toBe(s.plan[0].followUp);
  await env.DB.prepare('UPDATE interview_coach_sessions SET deadline_at=? WHERE id=? AND user_id=?').bind(Date.now()-1,s.id,user.id).run();
  expect((await client.get(url)).json.status).toBe('expired');
  expect((await client.post(url+'/answer',{version:3,answer:'too late'})).status).toBe(409);
 });
 it('recovers an interrupted pending turn without re-running inference',async()=>{
  const {client,user}=await signup(),m=model();const s=(await call(client,m.bindings,root,{profile:'backend',mode:'ai'})).json,url=root+'/'+s.id;
  const now=Date.now(),turns=[{...s.turns[0],answer:'Saved pending answer',feedbackStatus:'pending'}];
  await env.DB.prepare('UPDATE interview_coach_sessions SET turns_json=?,version=2,pending_at=? WHERE id=? AND user_id=?').bind(JSON.stringify(turns),now-121000,s.id,user.id).run();
  await env.DB.prepare("INSERT INTO interview_coach_usage(id,user_id,session_id,operation_key,kind,status,created_at,updated_at) VALUES(?,?,?,'turn-0','feedback','pending',?,?)").bind(crypto.randomUUID(),user.id,s.id,now-121000,now-121000).run();
  const recovered=await client.get(url);expect(recovered.json.pendingAt).toBeNull();expect(recovered.json.turns[0]).toMatchObject({answer:'Saved pending answer',feedbackStatus:'failed'});expect(recovered.json.turns[1].question).toBe(s.plan[0].followUp);expect(m.run).not.toHaveBeenCalled();
  expect(await env.DB.prepare("SELECT status FROM interview_coach_usage WHERE session_id=?").bind(s.id).first()).toEqual({status:'failed'});
 });
 it('transcribes only consented WAV, rejects replay, stores no raw audio and enforces the combined quota',async()=>{
  const {client,user}=await signup(),m=model(vi.fn(async()=>({text:'A transcript'})));const s=(await client.post(root,{profile:'assessment',mode:'guided'})).json,url=root+'/'+s.id;
  const body={version:1,requestId:crypto.randomUUID(),audio:wav(),consent:true};
  expect((await call(client,m.bindings,url+'/transcribe',{...body,audio:'invalid'.repeat(12)})).status).toBe(400);
  expect((await call(client,m.bindings,url+'/transcribe',{...body,consent:false})).status).toBe(400);
  const out=await call(client,m.bindings,url+'/transcribe',body);expect(out.status).toBe(200);expect(out.json.text).toBe('A transcript');
  expect((await call(client,m.bindings,url+'/transcribe',body)).status).toBe(409);expect(m.run).toHaveBeenCalledTimes(1);
  const saved=await client.get(url);expect(saved.json.turns[0].answer).toBeUndefined();expect(JSON.stringify(saved.json)).not.toContain('A transcript');
  for(let i=0;i<9;i++)await env.DB.prepare("INSERT INTO interview_coach_usage(id,user_id,session_id,operation_key,kind,status,created_at,updated_at) VALUES(?,?,?,?,'transcription','failed',?,?)").bind(crypto.randomUUID(),user.id,s.id,'quota-'+i,Date.now(),Date.now()).run();
  expect((await call(client,m.bindings,url+'/transcribe',{...body,requestId:crypto.randomUUID()})).status).toBe(429);expect(m.run).toHaveBeenCalledTimes(1);
  const fixed=await client.post('/interview-practice/sessions',{key:'backend-core'}),fixedUrl='/interview-practice/sessions/'+fixed.json.id;
  await client.patch(fixedUrl,{version:0,questionId:'event-loop',text:'async I/O',selfScore:5});await client.post(fixedUrl+'/submit',{version:1});
  expect((await call(client,m.bindings,fixedUrl+'/feedback',{questionId:'event-loop',consent:true})).status).toBe(429);expect(m.run).toHaveBeenCalledTimes(1);
 });
});
