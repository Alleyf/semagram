#!/usr/bin/env node
// Compile independent, self-contained DSL fragments in workers; cross-fragment edges belong to the final join.
import fs from 'node:fs';
import path from 'node:path';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {loadEngine} from './semagram.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const MIME={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
// Inline local raster/vector assets so worker fragments stay self-contained.
export function inlineAssets(dsl,dirs){
  const list=dirs===undefined||dirs===null?[]:(Array.isArray(dirs)?dirs:[dirs]);
  const roots=list.filter(Boolean).map(d=>path.resolve(d));
  return dsl.replace(/\bsrc="([^"]+)"/g,(m,ref)=>{
    if(!ref||ref.startsWith('data:')||/^https?:\/\//.test(ref))return m;
    const cand=roots.map(r=>path.resolve(r,ref)).find(p=>fs.existsSync(p));
    if(!cand)return m;
    const mime=MIME[path.extname(cand).toLowerCase()];
    if(!mime)return m;
    return `src="data:${mime};base64,${fs.readFileSync(cand).toString('base64')}"`;
  });
}
const fingerprint=()=>hash(['../semagram.html','./semagram.mjs','./font-metrics.mjs','./compose.mjs'].map(f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')).join('\n'));
if(!isMainThread && workerData?.compose){
  const engine=loadEngine();
  parentPort.on('message',code=>{
    try{
      const r=engine.compile(code);
      const failures=[...r.errors,...r.lintWarnings.filter(s=>/重复 ID|悬空连线|Missing asset/.test(s))];
      parentPort.postMessage({failures,digest:hash(r.svg)});
    }catch(e){parentPort.postMessage({failures:[e.message]});}
  });
}
function order(tasks){
  const byId=new Map();
  for(const t of tasks){
    if(!/^[a-z][a-z0-9_]*$/i.test(t.id||'')||byId.has(t.id)||typeof t.source!=='string'||!Array.isArray(t.dependsOn??[]))throw Error('invalid or duplicate task '+t.id);
    if(/^\s*canvas\b/m.test(t.source))throw Error('fragments must not declare a canvas');
    // asset/photo fragments are allowed: photos stay independent, replaceable layers.
    // Their local paths are inlined before compiling, so a fragment stays self-contained.
    byId.set(t.id,t);
  }
  const sorted=[],seen=new Set(),active=new Set();
  function visit(id){
    if(active.has(id))throw Error('cycle at '+id);
    if(seen.has(id))return;
    const t=byId.get(id);if(!t)throw Error('missing dependency '+id);
    active.add(id);for(const d of t.dependsOn||[])visit(d);
    active.delete(id);seen.add(id);sorted.push(t);
  }
  for(const t of tasks)visit(t.id);
  return sorted;
}
export async function compose(plan,{jobs=2,cache=new Map(),timeout=30000,retries=1}={}){
  if(!Number.isInteger(jobs)||jobs<1||jobs>16||!/^canvas [^\r\n]+$/.test(plan.canvas)||!plan.tasks?.length)throw Error('invalid concurrency, canvas or empty plan');
  if(!Number.isInteger(retries)||retries<0||retries>3||!Number.isFinite(timeout)||timeout<1)throw Error('invalid retry or timeout budget');
  const tasks=order(plan.tasks), pending=new Set(tasks), done=new Map(),running=new Map(),pool=[],free=[];
  const version=fingerprint(),engine=loadEngine();
  const makeWorker=()=>{const w=new Worker(new URL(import.meta.url),{workerData:{compose:true},execArgv:[]});pool.push(w);return w;};
  function check(w,code){return new Promise((resolve,reject)=>{
    const clean=()=>{clearTimeout(timer);w.off('error',error);w.off('message',message);};
    const error=e=>{clean();reject(e);},message=m=>{clean();resolve(m);};
    const timer=setTimeout(()=>error(Error('timeout')),timeout);
    w.once('message',message);w.once('error',error);w.postMessage(code);
  });}
  async function run(t){
    const code=plan.canvas+'\n'+inlineAssets(t.source,plan.assetDirs);
    const key=hash(JSON.stringify([version,code,...(t.dependsOn||[]).map(d=>done.get(d).key)]));
    if(cache.has(key))return {id:t.id,key,cached:true,...cache.get(key)};
    // A single worker does not pay for worker start-up and module loading. Compiling a
    // whole figure takes ~20 ms, so the thread hand-off costs more than the work.
    if(jobs===1){
      const compiled=engine.compile(code);
      const failures=[...compiled.errors];
      const result={failures,digest:hash(compiled.svg)};
      if(!failures.length)cache.set(key,result);
      return {id:t.id,key,cached:false,...result};
    }
    for(let i=0;i<=retries;i++){
      const w=free.pop()||makeWorker();
      try {
        const result=await check(w,code);free.push(w);
        if(!result.failures.length)cache.set(key,result);
        return {id:t.id,key,cached:false,...result};
      }catch(e){await w.terminate();if(i===retries)return {id:t.id,failures:[e.message]};}
    }
  }
  try {
    while(pending.size||running.size){
      for(const t of pending){
        if(running.size>=jobs)break;
        const deps=t.dependsOn||[];
        if(!deps.every(id=>done.has(id)))continue;
        pending.delete(t);
        if(deps.some(id=>done.get(id).failures.length))done.set(t.id,{id:t.id,failures:['blocked by dependency']});
        else running.set(t.id,run(t));
      }
      if(running.size){const r=await Promise.race(running.values());running.delete(r.id);done.set(r.id,r);}
    }
  } finally {await Promise.all(pool.map(w=>w.terminate()));}
  const results=tasks.map(t=>done.get(t.id));
  const failures=results.flatMap(t=>t.failures.map(s=>t.id+': '+s));
  if(failures.length)throw Object.assign(Error(failures.join('\n')),{results});
  if((plan.edges||[]).some(s=>!/^edge [^\r\n]+$/.test(s)))throw Error('expected edge declarations');
  const source=[plan.canvas,...tasks.map(t=>inlineAssets(t.source,plan.assetDirs)),...(plan.edges||[])].join('\n');
  const full=engine.compile(source);
  const errors=[...full.errors,...full.lintWarnings.filter(s=>/重复 ID|悬空连线|Missing asset/.test(s))];
  if(errors.length)throw Error(errors.join('\n'));
  return {source,svg:full.svg,results,lint:full.lintWarnings};
}
if(isMainThread && process.argv[1]===fileURLToPath(import.meta.url)){
  const [file,out,jobs]=process.argv.slice(2);
  if(!file||!out)throw Error('compose.mjs plan.json output.sema [jobs]');
  const r=await compose(JSON.parse(fs.readFileSync(file,'utf8')),{jobs:Number(jobs||2)});
  fs.writeFileSync(path.resolve(out),r.source,{flag:'wx'});
  console.log(JSON.stringify({tasks:r.results,lint:r.lint}));
}
