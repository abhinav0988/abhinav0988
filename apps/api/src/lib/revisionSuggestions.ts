import { CODING_BANK,COACH_BANK,coachAIScore,type CoachTurn,type RevisionSuggestion } from '@progressstack/shared';
import type { Ctx } from './crud';
type Evidence={key:string;score:number;at:number;reason:string};
type CodingRow={answers:string;at:number};
type InterviewRow={answers:string;at:number};
const clamp=(x:number)=>Math.max(0,Math.min(100,x));
function candidate(key:string,reason:string,priority:number):RevisionSuggestion|null{
 if(key.startsWith('coding:')){
  const p=CODING_BANK.find(x=>x.id===key.slice(7));if(!p)return null;
  return {key,sourceKind:'coding',concept:p.category,prompt:p.title+' — '+p.prompt,answer:p.explanation+'\n\n'+p.solution,reason,priority,href:'/coding-lab'};
 }
 const q=COACH_BANK.find(x=>x.id===key.slice(10));if(!q)return null;
 return {key,sourceKind:'interview',concept:q.category,prompt:q.question,answer:q.reference+'\n\nChecklist:\n'+q.rubric.map(x=>'• '+x).join('\n'),reason,priority,href:'/interview-coach'};
}
export async function revisionSuggestions(c:Ctx):Promise<RevisionSuggestion[]>{
 const user=c.get('userId'),db=c.env.DB;
 const [coding,fixed,coach,saved]=await Promise.all([
  db.prepare("SELECT answers_json AS answers,COALESCE(submitted_at,updated_at) AS at FROM coding_attempts WHERE user_id=? AND status IN ('submitted','expired') ORDER BY updated_at DESC LIMIT 30").bind(user).all<CodingRow>(),
  db.prepare("SELECT answers_json AS answers,COALESCE(submitted_at,updated_at) AS at FROM interview_practice_sessions WHERE user_id=? AND status IN ('submitted','expired') ORDER BY updated_at DESC LIMIT 30").bind(user).all<InterviewRow>(),
  db.prepare("SELECT turns_json AS answers,updated_at AS at FROM interview_coach_sessions WHERE user_id=? AND status IN ('complete','expired') ORDER BY created_at DESC LIMIT 30").bind(user).all<InterviewRow>(),
  db.prepare("SELECT source_key AS key FROM learning_reviews WHERE user_id=? AND source_key IS NOT NULL AND source_kind IN ('coding','interview')").bind(user).all<{key:string}>()
 ]);
 const used=new Set(saved.results.map(x=>x.key)),latest=new Map<string,Evidence>();
 function push(e:Evidence){if(!latest.has(e.key)||latest.get(e.key)!.at<e.at)latest.set(e.key,e);}
 for(const row of coding.results){
  for(const [id,a] of Object.entries(JSON.parse(row.answers) as Record<string,{passed:number|null;total:number}>)){
   if(a.passed==null||!Number.isFinite(a.passed)||a.total<=0)continue;
   push({key:'coding:'+id,score:clamp(a.passed/a.total*100),at:row.at,reason:a.passed+'/'+a.total+' public test cases passed (browser-reported)'});
  }
 }
 for(const row of fixed.results)for(const [id,a] of Object.entries(JSON.parse(row.answers) as Record<string,{text:string;selfScore:number|null}>)){
  if(a.text?.trim()&&a.selfScore!=null)push({key:'interview:'+id,score:clamp(a.selfScore*10),at:row.at,reason:'Fixed interview self-rating: '+a.selfScore+'/10'});
 }
 for(const row of coach.results)for(const t of JSON.parse(row.answers) as CoachTurn[]){
  if(t.followUp||!t.answer?.trim())continue;
  const value=t.evaluation?coachAIScore(t.evaluation):t.selfScore;
  if(value==null)continue;
  push({key:'interview:'+t.base.id,score:clamp(value*10),at:row.at,reason:(t.evaluation?'AI coaching':'Self-rating')+': '+value+'/10 (base question)'});
 }
 const weak=[...latest.values()].filter(e=>!used.has(e.key)&&(e.key.startsWith('coding:')?e.score<100:e.score<70)).sort((a,b)=>a.score-b.score||b.at-a.at).map(e=>candidate(e.key,e.reason,100-e.score)).filter((x):x is RevisionSuggestion=>!!x);
 const seeds=['coding:two-sum','coding:coupon-validation','interview:coupon','interview:event-loop','interview:rabbitmq','interview:redis','interview:system-design'];
 const starters=seeds.filter(k=>!used.has(k)&&!latest.has(k)).map(k=>candidate(k,'Starter practice • no recorded rating yet',0)).filter((x):x is RevisionSuggestion=>!!x);
 return [...weak,...starters].slice(0,20);
}
