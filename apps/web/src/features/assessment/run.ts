import type { CaseResult } from './execute';
export function runCode(problemId:string,code:string,signal?:AbortSignal):Promise<CaseResult[]>{
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./coding.worker.ts',import.meta.url),{type:'module'});
  let settled=false;
  const end=(error?:Error,results?:CaseResult[])=>{if(settled)return;settled=true;clearTimeout(timer);worker.terminate();signal?.removeEventListener('abort',abort);if(error)reject(error);else resolve(results??[]);};
  const abort=()=>end(new Error('Run cancelled'));
  const timer=setTimeout(()=>end(new Error('Runner timed out; try again or simplify your solution.')),15000);
  worker.onmessage=(e:MessageEvent<{error?:string;results?:CaseResult[]}>)=>e.data.error?end(new Error(e.data.error)):end(undefined,e.data.results);
  worker.onerror=()=>end(new Error('Isolated runner failed to initialize'));
  if(signal?.aborted){abort();return;}
  signal?.addEventListener('abort',abort,{once:true});
  worker.postMessage({problemId,code});
 });
}
