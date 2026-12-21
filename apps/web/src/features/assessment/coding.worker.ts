import { executeCases } from './execute';
import { CODING_BANK } from '@progressstack/shared';
self.onmessage=async(event:MessageEvent<{problemId:string;code:string}>)=>{
 const p=CODING_BANK.find(x=>x.id===event.data.problemId);
 if(!p){self.postMessage({error:'Problem not found'});return;}
 try {self.postMessage({results:await executeCases(event.data.code,p.cases)});}
 catch {self.postMessage({error:'Isolated runner could not start. WebAssembly may be blocked by your browser or security policy.'});}
};
