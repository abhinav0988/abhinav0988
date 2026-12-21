import { SKILL_CATALOG,splitSections } from './salary';
import { COACH_BANK,coachAIScore,type CoachTurn } from './interviewCoach';
export const CAREER_DAYS=[3,5,7] as const;
export type CareerDays=typeof CAREER_DAYS[number];
export type CareerEvidence='employer'|'project'|'listed'|'missing';
export type CareerSkill={key:string;label:string;group:string;evidence:CareerEvidence};
export type CareerQuestion={id:string;skill:string;prompt:string;checklist:string[];reference:string};
export type CareerTask={id:string;day:number;title:string;minutes:number;activities:string[];href:string};
export type CareerReport={matchPercent:number|null;evidencePercent:number|null;matched:number;total:number;skills:CareerSkill[];checks:{label:string;ok:boolean;detail:string}[];questions:CareerQuestion[];tasks:CareerTask[];days:CareerDays};
export type CareerPlan={id:string;applicationId:string|null;resumeId:string|null;jobPostId:string|null;company:string;role:string;description:string;report:CareerReport;completed:string[];version:number;archivedAt:number|null;createdAt:number;updatedAt:number};
export type CareerPlanSummary=Pick<CareerPlan,'id'|'company'|'role'|'applicationId'|'version'|'archivedAt'|'createdAt'|'updatedAt'>&{matchPercent:number|null;done:number;total:number};
export type CareerApplication={id:string;company:string;role:string;status:string;appliedDate:string|null;nextStep:string|null;nextStepDate:string|null;updatedAt:number};
export type CareerResume={id:string;fileName:string|null;createdAt:number};
export type CareerJobPost={id:string;company:string|null;role:string;applicationId:string|null;retrievedDate:string};
export type CareerMetric={count:number;average:number|null};
export type CareerOverview={today:string;applications:CareerApplication[];resumes:CareerResume[];jobPosts:CareerJobPost[];plans:CareerPlanSummary[];pipeline:{status:string;count:number}[];interviewOutcomes:{status:string;count:number}[];followUps:CareerApplication[];overdue:number;dueToday:number;upcoming:number;practice:{coding:CareerMetric;fixedSelf:CareerMetric;coachAI:CareerMetric;coachSelf:CareerMetric;topics:{category:string;ai:CareerMetric;self:CareerMetric}[]}};
const extras=[
 ['sql','SQL','Database',/\bsql\b|structured query language/i],['python','Python','Language',/\bpython\b/i],['java','Java','Language',/\bjava\b/i],
 ['react','React','Frontend',/\breact(?:\.?js)?\b/i],['nextjs','Next.js','Frontend',/\bnext\.?js\b/i],['htmlcss','HTML / CSS','Frontend',/\bhtml5?\b|\bcss3?\b/i],
 ['swagger','Swagger / OpenAPI','API',/\bswagger\b|\bopenapi\b/i],['payments','Payments / billing','Domain',/\bpayments?\b|\bbilling\b|\bwebhooks?\b|\bcoupons?\b/i],
 ['dsa','DSA / algorithms','Programming',/\bdsa\b|\bdata structures\b|\balgorithms?\b/i],['oauth','OAuth / OIDC','Security',/\boauth\s?2?\b|\boidc\b|\bopenid connect\b/i],
 ['linux','Linux','DevOps',/\blinux\b|\bunix\b/i],['git','Git','DevOps',/\bgit\b|\bgithub\b|\bgitlab\b/i],
 ['observability','Observability','Reliability',/\bobservability\b|\bmonitoring\b|\bdistributed tracing\b/i],
 ['apigee','Apigee','API',/\bapigee\b/i],['cloudflare','Cloudflare','Cloud',/\bcloudflare\b/i],
] as const;
const defs=[...SKILL_CATALOG.map(s=>({...s,re:s.key==='nodejs'?/\bnode[.\s]?js\b/i:s.key==='express'?/\bexpress\.?js\b|\bexpress\s+framework\b/i:s.key==='rest'?/\brestful\b|\brest\s+apis?\b|\brest\s+endpoints?\b/i:s.re})),...extras.map(([key,label,group,re])=>({key,label,group,re,core:false}))];
const rank:Record<CareerEvidence,number>={missing:0,listed:1,project:2,employer:3};
const weights:Record<CareerEvidence,number>={missing:0,listed:0.4,project:0.7,employer:1};
const mapping:Record<string,string>={
 nodejs:'event-loop',typescript:'typescript',javascript:'closures',express:'rest-contract',nestjs:'rest-contract',mongodb:'mongodb-index',postgresql:'sql-transactions',mysql:'sql-window',sql:'sql-window',redis:'redis',rabbitmq:'rabbitmq',socketio:'socket',rest:'rest-contract',jwt:'authentication',rbac:'api-security',oauth:'authentication',swagger:'contract-coupon',payments:'coupon',system_design:'system-design',microservices:'microservices',dsa:'triplet-window',observability:'observability',
};
function evidenceFor(re:RegExp,lines:ReturnType<typeof splitSections>):CareerEvidence{
 const hits=lines.filter(x=>re.test(x.line));
 return hits.some(x=>x.section==='experience')?'employer':hits.some(x=>x.section==='projects')?'project':hits.length?'listed':'missing';
}
/** A deterministic, catalogue-limited preparation heuristic, never a real employer ATS or hiring probability. */
export function careerMatch(resume:string,jd:string,role:string,company:string,days:CareerDays):CareerReport{
 const lines=splitSections(resume);
 const skills=defs.filter(s=>s.re.test(jd)).map(s=>({key:s.key,label:s.label,group:s.group,evidence:evidenceFor(s.re,lines)})).sort((a,b)=>rank[a.evidence]-rank[b.evidence]||a.label.localeCompare(b.label));
 const total=skills.length,matched=skills.filter(s=>s.evidence!=='missing').length,matchPercent=total?Math.round(matched/total*100):null,evidencePercent=total?Math.round(skills.reduce((n,s)=>n+weights[s.evidence],0)/total*100):null;
 const checks=[
  {label:'Work experience section',ok:lines.some(l=>l.section==='experience'),detail:'Use standard headings so work history can be distinguished from projects.'},
  {label:'Skills section',ok:lines.some(l=>l.section==='skills'),detail:'List relevant skills you can actually explain and demonstrate.'},
  {label:'Education section',ok:lines.some(l=>l.section==='education'),detail:'Use an identifiable education heading when applicable.'},
  {label:'Quantified work impact',ok:lines.some(l=>l.section==='experience'&&/\b\d+(?:\.\d+)?\s*(?:%|ms\b|seconds?\b|users?\b|requests?\b|million\b|thousand\b|k\b)/i.test(l.line)),detail:'Include genuine measured outcomes where available; never invent metrics.'}
 ];
 const questions:CareerQuestion[]=[];const used=new Set<string>();
 for(const s of skills){
  if(questions.length>=7)break;
  const q=COACH_BANK.find(q=>q.id===mapping[s.key]);
  if(q&&!used.has(q.id)){questions.push({id:q.id,skill:s.label,prompt:q.question,checklist:q.rubric,reference:q.reference});used.add(q.id);}
  else {questions.push({id:'skill-'+s.key,skill:s.label,prompt:'For this '+role+' role, explain how you would use '+s.label+' to solve a real engineering problem. Describe tradeoffs and verification.',checklist:['Clarify requirements','Describe an actual example, or label a hypothetical example honestly','Explain failures, testing and tradeoffs'],reference:'Explain the decision using truthful experience or a clearly identified hypothetical design. Compare alternatives and show how to validate the result.'});}
 }
 if(!questions.length){for(const id of ['event-loop','rest-contract','system-design']){const q=COACH_BANK.find(x=>x.id===id)!;questions.push({id:q.id,skill:q.category,prompt:q.question,checklist:q.rubric,reference:q.reference});}}
 questions.push({id:'career-story',skill:'Project & behavioral',prompt:'Introduce yourself for the '+role+' role at '+company+'. Explain a real project, your personal contribution, a technical decision and what you learned.',checklist:['Connect your real experience to the job description','Explain your own contribution and tradeoffs','Use verified impact only','Ask one role-specific question for the interviewer'],reference:'Use a concise introduction plus a real example (situation, task, action, result). Do not imply expertise you have not demonstrated.'});
 const tasks:CareerTask[]=[];
 const topicList=skills.length?skills.slice(0,(days-1)*2):[{key:'general',label:'Job requirements and role fundamentals',group:'General',evidence:'missing' as const}];
 for(let d=1;d<days;d++){
  const chunk=topicList.slice((d-1)*2,d*2);
  if(chunk.length)tasks.push({id:'day-'+d,day:d,title:chunk.map(s=>s.label).join(' + '),minutes:60,activities:chunk.flatMap(s=>[s.evidence==='missing'?'Learn '+s.label+' fundamentals and build a small example.':s.evidence==='listed'?'Prepare a truthful example demonstrating '+s.label+'.':'Review tradeoffs and failure modes for '+s.label+'.','Explain '+s.label+' in a two-minute answer and write edge cases.']),href:chunk.some(s=>s.key==='dsa')?'/coding-lab':'/practice-arena'});
  else tasks.push({id:'day-'+d,day:d,title:d%2===0?'Project explanation & STAR stories':'System design & API reliability',minutes:60,activities:d%2===0?['Prepare a real project story, decisions and measurable outcomes.','Practice explaining your contribution and lessons.']:['Draw a system architecture, data flow and failure handling.','Practice a timed design question and review weak topics.'],href:'/interview-coach'});
 }
 tasks.push({id:'day-'+days,day:days,title:'Final mock interview & targeted revision',minutes:90,activities:['Answer the personalized practice questions without notes.','Run a timed mock and revise the weakest topics.','Review the provided job description and prepare questions for the employer.'],href:'/interview-coach'});
 return {matchPercent,evidencePercent,total,matched,skills,checks,questions,tasks,days};
}
export function careerMetric(values:number[]):CareerMetric{return {count:values.length,average:values.length?Math.round(values.reduce((n,x)=>n+x,0)/values.length*10)/10:null};}
export function careerCoachMetrics(rows:CoachTurn[][]){
 const ai:number[]=[],self:number[]=[],topics=new Map<string,{ai:number[];self:number[]}>();
 for(const turns of rows)for(const t of turns){if(!t.answer)continue;const a=topics.get(t.base.category)??{ai:[],self:[]};if(t.evaluation){const v=coachAIScore(t.evaluation);ai.push(v);a.ai.push(v);}if(t.selfScore!=null){self.push(t.selfScore);a.self.push(t.selfScore);}if(a.ai.length||a.self.length)topics.set(t.base.category,a);}
 return {coachAI:careerMetric(ai),coachSelf:careerMetric(self),topics:[...topics].map(([category,a])=>({category,ai:careerMetric(a.ai),self:careerMetric(a.self)})).sort((a,b)=>a.category.localeCompare(b.category))};
}
