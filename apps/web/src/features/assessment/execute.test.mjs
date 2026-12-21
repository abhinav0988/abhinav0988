import { test } from 'node:test';
import assert from 'node:assert/strict';
import {executeCases} from './execute.ts';
import {CODING_BANK} from '../../../../../packages/shared/src/codingBank.ts';
test('reference solutions pass the public question bank',async()=>{
 for(const p of CODING_BANK){const results=await executeCases(p.solution,p.cases);assert.equal(results.filter(r=>r.passed).length,p.cases.length,p.id+': '+JSON.stringify(results));}
});
test('interrupts endless loop, guards memory, exposes no host APIs',async()=>{
 const testCase=[{args:[],expected:true}];
 assert.equal((await executeCases('function solve(){while(true){}}',testCase))[0].passed,false);
 assert.equal((await executeCases('function solve(){return typeof fetch==="undefined" && typeof document==="undefined" && typeof process==="undefined" && typeof WebSocket==="undefined"}',testCase))[0].passed,true);
 assert.equal((await executeCases('function solve(){return new Array(1000000000).fill(0)}',testCase))[0].passed,false);
 assert.equal((await executeCases('function solve(){return false}',testCase))[0].passed,false);
 assert.equal((await executeCases('function solve(){return NaN}',[{args:[],expected:null}]))[0].passed,false);
 assert.equal((await executeCases('function solve(){return true}',testCase))[0].passed,true);
});
