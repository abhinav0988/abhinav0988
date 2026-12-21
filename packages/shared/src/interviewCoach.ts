import { INTERVIEW_BANK, type InterviewQuestion } from './interviewBank';

const extra: InterviewQuestion[] = [
 {id:'triplet-window',category:'DSA',question:'Given an array and d, count index triplets whose maximum minus minimum is at most d. Explain a correct and efficient solution, including duplicates.',rubric:['Sort the values without dropping duplicates','Maintain a window using two pointers','Count combinations of two earlier indices for each right endpoint','Explain complexity and boundary tests'],followUp:'How does your algorithm behave for negative numbers, repeated values and d = 0?',reference:'After sorting, advance the left boundary until the window range is at most d. For each right endpoint count (r-l)(r-l-1)/2 choices; each distinct index triplet is counted once. Sorting costs O(n log n), scanning O(n).'},
 {id:'pair-count',category:'DSA',question:'Count all index pairs with a given target sum. Explain why storing only a single index is insufficient.',rubric:['Frequency map','Count complement before incrementing current value','Handle duplicates and zero','O(n) average time and O(n) space'],followUp:'How would you test the algorithm when all elements are identical?',reference:'For each number add the existing frequency of target minus number, then increment its frequency. This counts each earlier complement exactly once.'},
 {id:'project-story',category:'Project experience',question:'Describe a backend feature you personally designed and shipped. Explain the requirements, architecture, and why you chose those tradeoffs.',rubric:['Clear personal ownership','Specific architecture and constraints','Tradeoffs and alternatives','Evidence of impact without inventing metrics'],followUp:'What would you change if traffic increased tenfold?',reference:'Use a real example. Describe context, your decisions, reliability and security considerations, measured outcomes if available, and lessons.'},
 {id:'incident-story',category:'Project experience',question:'Describe a production incident you helped resolve. Explain how you diagnosed, mitigated and prevented recurrence.',rubric:['Specific incident and responsibility','Evidence-based investigation','Mitigation and verification','Prevention and communication'],followUp:'How did you verify that the fix did not introduce another failure?',reference:'Explain symptoms, scope, metrics and traces, mitigation, validation and postmortem. Avoid claiming unmeasured outcomes.'},
 {id:'contract-coupon',category:'API & Payments',question:'You receive an OpenAPI contract for an existing coupon API. How would you implement validation and test hidden edge cases?',rubric:['Honor exact request/response contract and status codes','Check inclusive/exclusive date boundaries and timezone','Validate minimum spend, product/user eligibility and usage limits','Prevent concurrent double redemption and test invalid input'],followUp:'How would you separate a coupon quote from a successful redemption?',reference:'Read the schema and examples first. Validate inputs and authoritative coupon state, use exact time and money semantics, test boundaries and reserve redemptions atomically only when required.'},
];
export const COACH_BANK=[...INTERVIEW_BANK,...extra];
export const COACH_PROFILES=[
 {id:'assessment',title:'Coding & API assessment',description:'Original IBM-style preparation: algorithms, API contracts and coupons.',questions:['triplet-window','contract-coupon','pair-count']},
 {id:'backend',title:'Backend engineer / SDE II',description:'Node.js, database performance and distributed systems.',questions:['event-loop','mongodb-index','rabbitmq']},
 {id:'consulting',title:'Enterprise consulting',description:'Integration, API security and production problem solving.',questions:['rest-contract','api-security','incident-story']},
 {id:'design',title:'System design',description:'Scalable architecture, consistency and reliability.',questions:['system-design','redis','microservices']},
 {id:'behavioral',title:'Behavioral & project interview',description:'Project ownership, incidents and communication.',questions:['project-story','incident-story','node-concurrency']},
 {id:'custom',title:'Resume / job description',description:'Practice against a role and selected skills.',questions:['project-story','event-loop','rest-contract']},
] as const;
export type CoachProfile=typeof COACH_PROFILES[number]['id'];
export type CoachEvaluation={accuracy:number;depth:number;clarity:number;strengths:string[];improvements:string[];followUp:string};
export type CoachTurn={question:string;base:InterviewQuestion;followUp:boolean;answer?:string;selfScore?:number|null;evaluation?:CoachEvaluation;feedbackStatus?:'pending'|'complete'|'failed'|'guided';model?:string};
export type CoachSession={id:string;profile:CoachProfile;role:string;context:string;mode:'guided'|'ai';plan:InterviewQuestion[];turns:CoachTurn[];status:'active'|'complete'|'expired';version:number;createdAt:number;deadlineAt:number;updatedAt:number;serverNow:number;pendingAt:number|null;aiAvailable:boolean;asrAvailable:boolean};
export type CoachTopic={category:string;answers:number;aiCount:number;aiAverage:number|null;selfCount:number;selfAverage:number|null};
export type CoachHistory={items:CoachSession[];topics:CoachTopic[];aiAvailable:boolean;asrAvailable:boolean};
export function coachPlan(profile:CoachProfile, context:string):InterviewQuestion[]{
 const p=COACH_PROFILES.find(x=>x.id===profile)!;
 const ids:string[]=[...p.questions];
 if(profile==='custom'){
  const preferences:[RegExp,string][]=[[/\b(coupon|payment|billing)\b/i,'coupon'],[/\b(mongodb|mongoose)\b/i,'mongodb-index'],[/\b(sql|postgresql|postgres)\b/i,'sql-transactions'],[/\b(redis|cache|caching)\b/i,'redis'],[/\b(rabbitmq|queue|messaging)\b/i,'rabbitmq'],[/\b(socket.io|websocket)\b/i,'socket'],[/\b(system design|architecture)\b/i,'system-design'],[/\b(node.js|nodejs|javascript|typescript)\b/i,'event-loop'],[/\b(dsa|algorithm|coding)\b/i,'triplet-window'],[/\b(api|openapi|swagger|rest)\b/i,'rest-contract']];
  ids.splice(1,2,...[...new Set([...preferences.filter(([r])=>r.test(context)).map(([,id])=>id),'event-loop','rest-contract'])].slice(0,2));
 }
 return ids.map(id=>COACH_BANK.find(q=>q.id===id)!);
}
export const coachAIScore=(e:CoachEvaluation)=>Math.round((e.accuracy+e.depth+e.clarity)/3*10)/10;
export function coachTopics(sessions:Pick<CoachSession,'turns'>[]):CoachTopic[]{
 const m=new Map<string,{answers:number;ai:number[];self:number[]}>();
 for(const s of sessions)for(const t of s.turns){if(!t.answer)continue;const k=t.base.category,a=m.get(k)??{answers:0,ai:[],self:[]};a.answers++;if(t.evaluation)a.ai.push(coachAIScore(t.evaluation));if(t.selfScore!=null)a.self.push(t.selfScore);m.set(k,a);}
 const avg=(a:number[])=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10:null;
 return [...m].map(([category,x])=>({category,answers:x.answers,aiCount:x.ai.length,aiAverage:avg(x.ai),selfCount:x.self.length,selfAverage:avg(x.self)})).sort((a,b)=>a.category.localeCompare(b.category));
}
