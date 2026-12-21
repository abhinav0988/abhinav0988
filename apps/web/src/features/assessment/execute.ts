import { newQuickJSWASMModuleFromVariant, shouldInterruptAfterDeadline } from 'quickjs-emscripten-core';
import releaseSync from '@jitl/quickjs-wasmfile-release-sync';
let enginePromise:ReturnType<typeof newQuickJSWASMModuleFromVariant>|undefined;
import type { CodingCase, Json } from '@progressstack/shared';
export type CaseResult={index:number;passed:boolean;actual?:Json;error?:string};
export function equalJson(a:unknown,b:unknown):boolean{
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>equalJson(x,b[i]));
 const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();
 return ak.length===bk.length&&ak.every((k,i)=>k===bk[i]&&equalJson((a as Record<string,unknown>)[k],(b as Record<string,unknown>)[k]));
}
/** No host functions/DOM/network bindings are supplied to the guest interpreter.
 * Each case gets a fresh VM runtime with explicit resource limits.
 * This is personal browser practice, not a trusted remote judge.
 */
export async function executeCases(code:string,cases:CodingCase[]):Promise<CaseResult[]>{
 if(code.length>20000||cases.length>25)throw new Error('Execution limit exceeded');
 const engine=await (enginePromise??=newQuickJSWASMModuleFromVariant(releaseSync));
 const results:CaseResult[]=[];
 for(const [index,test] of cases.entries()){
  const rt=engine.newRuntime();
  rt.setMemoryLimit(32*1024*1024);rt.setMaxStackSize(512*1024);
  rt.setInterruptHandler(shouldInterruptAfterDeadline(Date.now()+350));
  const vm=rt.newContext();
  try{
   // Capture serializer and input before guest code. Guest code is never executed on the host JS engine.
   const source=`(()=>{const __ps_json=JSON.stringify.bind(JSON);const __ps_finite=Number.isFinite.bind(Number);const __ps_args=JSON.parse(${JSON.stringify(JSON.stringify(test.args))});\n${code}\nif(typeof solve!=='function')throw new Error("Define solve");const __ps_output=__ps_json(solve(...__ps_args),(_k,v)=>{if(typeof v==='number'&&!__ps_finite(v)||typeof v==='undefined'||typeof v==='function'||typeof v==='symbol'||typeof v==='bigint')throw new Error('Non-JSON value');return v;});if(typeof __ps_output!=='string'||__ps_output.length>20000)throw new Error("Invalid or oversized output");return __ps_output;})()`;
   const evaluation=vm.evalCode(source,'submission.js');
   if(evaluation.error){evaluation.error.dispose();results.push({index,passed:false,error:'Runtime error, syntax error or execution limit exceeded'});continue;}
   try{
    if(vm.typeof(evaluation.value)!=='string'){results.push({index,passed:false,error:'Return a JSON-compatible result'});continue;}
    const str=vm.getString(evaluation.value);if(str.length>20000){results.push({index,passed:false,error:'Output exceeds limit'});continue;}
    const actual=JSON.parse(str) as Json;
    results.push({index,passed:equalJson(actual,test.expected),actual});
   }finally{evaluation.value.dispose();}
  }catch{results.push({index,passed:false,error:'Runner could not evaluate this case'});}
  finally{vm.dispose();rt.dispose();}
 }
 return results;
}
