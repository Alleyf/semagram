#!/usr/bin/env node
// Compile independent, self-contained DSL fragments in workers; cross-fragment edges belong to the final join.
import fs from 'node:fs';
import path from 'node:path';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {loadEngine,estimateTextWidth} from './semagram.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const MIME={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
// A task list is only useful if the scheduler can reject an unusable plan before drawing.
export const MANIFEST_VERSION=2;
const finite=v=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v));
const numbers=s=>String(s).match(/-?\d+(?:\.\d+)?/g)?.map(Number)||[];
const TASK_ID=/^[a-z][a-z0-9_]*$/i;
const PORT_ID=/^[a-z][a-z0-9_]*$/i;
const GATE={maxMean:14,minIoU:0.45};
// Bounding box of one source atom from its declared attributes. Text is measured with the
// same width table the CLI uses, so a declared region is checked against real geometry.
export function itemBox(it){
  const a=it.attrs||{}, n=k=>Number(a[k]), box=(x,y,w,h)=>[x,y,x+w,y+h];
  if(finite(a.x)&&finite(a.y)){
    if(it.type==='line'&&finite(a.x1)&&finite(a.y1)&&finite(a.x2)&&finite(a.y2))return [Math.min(n('x1'),n('x2')),Math.min(n('y1'),n('y2')),Math.max(n('x1'),n('x2')),Math.max(n('y1'),n('y2'))];
    if(finite(a.w)&&finite(a.h))return box(n('x'),n('y'),n('w'),n('h'));
    if(it.type==='icon'&&finite(a.size))return box(n('x'),n('y'),n('size')*1.2,n('size')*1.2);
    if(it.type==='logo'){const s=finite(a.size)?n('size'):finite(a.w)?n('w'):finite(a.h)?n('h'):24;return box(n('x'),n('y'),s,s);}
    if(it.type==='illustration'){const s=finite(a.size)?n('size'):finite(a.w)?n('w'):finite(a.h)?n('h'):96;return box(n('x'),n('y'),finite(a.w)?n('w'):s,finite(a.h)?n('h'):s);}
    if(it.type==='brace'){
      if(finite(a.x1)&&finite(a.x2)){const d=Math.max(4,n('depth')||n('size')||12);return [Math.min(n('x1'),n('x2')),n('y')-d,Math.max(n('x1'),n('x2')),n('y')+d];}
      if(finite(a.y1)&&finite(a.y2)){const d=Math.max(4,n('depth')||n('size')||12);return [n('x')-d,Math.min(n('y1'),n('y2')),n('x')+d,Math.max(n('y1'),n('y2'))];}
      return /^(up|down)$/i.test(String(a.dir||''))?box(n('x'),Math.min(n('y'),n('y')+n('h')),n('w')||100,Math.abs(n('h')||24)):box(n('x')-24,n('y'),48,n('h')||100);
    }
    if(it.type==='vec'&&finite(a.n)&&finite(a.cw)&&finite(a.ch))return box(n('x'),n('y'),a.dir==='h'?n('n')*n('cw'):n('cw'),a.dir==='h'?n('ch'):n('n')*n('ch'));
    if(it.type==='text'||it.type==='math'){
      // The renderer places a baseline at y, so the box spans one em above it and a quarter em below
      // (the same ascent the engine's own text placement uses); further lines hang below the first.
      const size=n('size')||12, labelLines=String(a.text??a.expr??'').split('\n'), lines=labelLines.length;
      const ascent=size, descent=size*0.25;
      // Width comes from the widest line: measuring the whole label would count the newlines.
      const w=Math.max(...labelLines.map(line=>estimateTextWidth(line,`${size}px ${/serif/i.test(a.font||'')?'Times New Roman':'Arial'}`)))+size;
      const h=ascent+descent+(lines-1)*size*1.25;
      const left=a.align==='middle'?n('x')-w/2:a.align==='end'?n('x')-w:n('x');
      return box(left,n('y')-ascent,w,h);
    }
  }
  if(finite(a.cx)&&finite(a.cy)&&finite(a.r))return box(n('cx')-n('r'),n('cy')-n('r'),2*n('r'),2*n('r'));
  if(finite(a.cx)&&finite(a.cy)&&finite(a.rx)&&finite(a.ry))return box(n('cx')-n('rx'),n('cy')-n('ry'),2*n('rx'),2*n('ry'));
  const pts=a.pts?numbers(a.pts):a.d?numbers(a.d):null;
  if(pts&&pts.length>3){
    const xs=pts.filter((_,i)=>i%2===0), ys=pts.filter((_,i)=>i%2===1);
    return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  }
  return null;
}
// Declared region of a fragment, rounded to 0.1 px.
export function regionOf(doc){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const it of doc.items||[]){const b=itemBox(it);if(!b||!b.every(Number.isFinite))continue;x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);x1=Math.max(x1,b[2]);y1=Math.max(y1,b[3]);}
  return Number.isFinite(x0)?[x0,y0,x1-x0,y1-y0].map(v=>Math.round(v*10)/10):null;
}
export function canvasSize(canvas){
  const w=/\bw=([\d.]+)/.exec(canvas||''), h=/\bh=([\d.]+)/.exec(canvas||'');
  return w&&h?{w:Number(w[1]),h:Number(h[1])}:null;
}
const boxOf=r=>[r[0],r[1],r[0]+r[2],r[1]+r[3]];
const inside=(box,outer,tol=1)=>box[0]>=outer[0]-tol&&box[1]>=outer[1]-tol&&box[2]<=outer[2]+tol&&box[3]<=outer[3]+tol;
const overlaps=(a,b)=>boxOf(a)[0]<boxOf(b)[2]&&boxOf(b)[0]<boxOf(a)[2]&&boxOf(a)[1]<boxOf(b)[3]&&boxOf(b)[1]<boxOf(a)[3];
// Output paths are single-owner: two tasks writing one path would silently overwrite a fragment.
const normOut=p=>path.posix.normalize(String(p).replace(/\\/g,'/')).toLowerCase();
function checkManifest(plan,tasks,measured){
  const problems=[],warnings=[];
  if(plan.version!==MANIFEST_VERSION)problems.push(`version must be ${MANIFEST_VERSION}`);
  const canvas=canvasSize(plan.canvas);
  if(!canvas)problems.push('canvas must declare w and h');
  const ids=new Set(tasks.map(t=>t.id));
  const owners=new Map(),portIndex=new Map();
  if(plan.output)owners.set(normOut(plan.output),'plan.output');
  for(const t of tasks){
    const tag=t.id;
    if(!Array.isArray(t.outputs)||!t.outputs.length)problems.push(`${tag}: outputs must be a non-empty path list`);
    else for(const o of t.outputs){
      if(typeof o!=='string'||!o.trim()){problems.push(`${tag}: invalid output path`);continue;}
      const k=normOut(o);
      if(owners.has(k))problems.push(`${tag}: output ${o} already owned by ${owners.get(k)}`); else owners.set(k,tag);
    }
    if(!Array.isArray(t.inputs))problems.push(`${tag}: inputs must list input versions`);
    else for(const i of t.inputs){
      if(!i||typeof i.path!=='string'){problems.push(`${tag}: input needs a path`);continue;}
      if(i.sha256!==undefined&&!/^[0-9a-f]{64}$/i.test(String(i.sha256)))problems.push(`${tag}: input ${i.path} sha256 must be 64 hex chars`);
    }
    const r=t.region;
    if(!Array.isArray(r)||r.length!==4||!r.every(n=>Number.isFinite(n)&&n>=0))problems.push(`${tag}: region must be [x,y,w,h] in canvas units`);
    else {
      if(canvas&&!inside(boxOf(r),[0,0,canvas.w,canvas.h]))problems.push(`${tag}: region ${r.join(',')} exceeds canvas ${canvas.w}x${canvas.h}`);
      const m=measured.get(tag);
      if(m?.region&&!inside(boxOf(m.region),boxOf(r)))problems.push(`${tag}: geometry ${m.region.join(',')} escapes declared region ${r.join(',')}`);
    }
    if(!Array.isArray(t.ports))problems.push(`${tag}: ports must be an array (declare none as [])`);
    else for(const p of t.ports){
      if(!p||!PORT_ID.test(p.name||''))problems.push(`${tag}: invalid port name ${p?.name}`);
      else if(portIndex.has(`${tag}.${p.name}`))problems.push(`${tag}: duplicate port ${p.name}`);
      else portIndex.set(`${tag}.${p.name}`,p);
      if(!finite(p?.x)||!finite(p?.y))problems.push(`${tag}.${p?.name}: port needs x,y`);
      else if(Array.isArray(r)&&r.length===4&&!inside([Number(p.x),Number(p.y),Number(p.x),Number(p.y)],boxOf(r)))problems.push(`${tag}.${p.name}: port outside declared region`);
    }
    if(!Number.isInteger(t.layer)||t.layer<0||t.layer>99)problems.push(`${tag}: layer must be an integer 0..99`);
    const b=t.budget;
    if(!b||typeof b!=='object')problems.push(`${tag}: budget must declare rounds, timeoutMs and retries`);
    else {
      if(!Number.isInteger(b.rounds)||b.rounds<1||b.rounds>8)problems.push(`${tag}: budget.rounds must be 1..8`);
      if(!Number.isFinite(b.timeoutMs)||b.timeoutMs<1000||b.timeoutMs>600000)problems.push(`${tag}: budget.timeoutMs must be 1000..600000`);
      if(!Number.isInteger(b.retries)||b.retries<0||b.retries>3)problems.push(`${tag}: budget.retries must be 0..3`);
    }
    const a=t.accept;
    if(!a||typeof a!=='object')problems.push(`${tag}: accept must declare maxMean and minIoU`);
    else {
      // Loosening a gate to get a pass is not an acceptance criterion; stricter is allowed.
      if(!Number.isFinite(a.maxMean)||a.maxMean>GATE.maxMean)problems.push(`${tag}: accept.maxMean must be <= ${GATE.maxMean}`);
      if(!Number.isFinite(a.minIoU)||a.minIoU<GATE.minIoU)problems.push(`${tag}: accept.minIoU must be >= ${GATE.minIoU}`);
    }
    if(t.dependsOn.some(d=>!ids.has(d)))problems.push(`${tag}: missing dependency`);
  }
  for(const line of plan.edges||[]){
    const m=/^edge\s+(\S+)\s*->\s*(\S+)/.exec(String(line).trim());
    if(!m){problems.push(`edge declaration not understood: ${line}`);continue;}
    for(const end of [m[1],m[2]]){
      const [id,...port]=end.split('.');
      if(!ids.has(id))problems.push(`edge ${m[1]} -> ${m[2]}: unknown task ${id}`);
      else if(port.length&&!portIndex.has(`${id}.${port[0]}`))problems.push(`edge ${m[1]} -> ${m[2]}: ${id} has no port ${port[0]}`);
    }
  }
  const shared=[];
  for(let i=0;i<tasks.length;i++)for(let j=i+1;j<tasks.length;j++){
    const a=measured.get(tasks[i].id), b=measured.get(tasks[j].id);
    if(a?.region&&b?.region&&overlaps(a.region,b.region))shared.push(`${tasks[i].id}/${tasks[j].id}`);
  }
  // Bounding regions legitimately overlap on interleaved panels: report the count, not every pair.
  if(shared.length)warnings.push(`${shared.length} task region pairs overlap (${shared.slice(0,3).join(', ')}${shared.length>3?' …':''}); check ownership before editing shared areas`);
  return {problems,warnings};
}
// A fragment owns no ink outside the canvas; lint reports out-of-bounds paper separately.
const clipToCanvas=(r,c)=>[Math.max(0,r[0]),Math.max(0,r[1]),Math.min(c.w,r[0]+r[2])-Math.max(0,r[0]),Math.min(c.h,r[1]+r[3])-Math.max(0,r[1])];
// Measure every fragment once so declared regions and ports can be checked before dispatch.
function measure(plan,tasks,assetDirs){
  const engine=loadEngine(),canvas=canvasSize(plan.canvas),out=new Map();
  for(const t of tasks){
    const doc=engine.compile(plan.canvas+'\n'+inlineAssets(t.source,assetDirs)).doc;
    const region=regionOf(doc);
    out.set(t.id,{region:region&&canvas?clipToCanvas(region,canvas):region,items:doc.items.length,edges:doc.edges?.length||0,
      // A task port is a coordinate, not an atom: an edge has to name the atom that carries it.
      atoms:doc.items.filter(it=>it.id).map(it=>{const b=itemBox(it);return b?{id:it.id,box:b}:null;}).filter(Boolean)});
  }
  return out;
}
// Resolve asset roots against the plan file so a manifest stays portable between machines.
function assetRoots(dirs,planDir){
  const list=dirs===undefined||dirs===null?[]:(Array.isArray(dirs)?dirs:[dirs]);
  return list.filter(Boolean).map(d=>path.resolve(planDir||'.',d));
}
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
    if(!TASK_ID.test(t.id||'')||byId.has(t.id)||typeof t.source!=='string'||!Array.isArray(t.dependsOn??[]))throw Error('invalid or duplicate task '+t.id);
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
export async function compose(plan,{jobs=2,cache=new Map(),timeout=30000,retries=1,planDir='.'}={}){
  if(!Number.isInteger(jobs)||jobs<1||jobs>16||!/^canvas [^\r\n]+$/.test(plan.canvas)||!plan.tasks?.length)throw Error('invalid concurrency, canvas or empty plan');
  if(!Number.isInteger(retries)||retries<0||retries>3||!Number.isFinite(timeout)||timeout<1)throw Error('invalid retry or timeout budget');
  const assetDirs=assetRoots(plan.assetDirs,planDir),declared=order(plan.tasks);
  const measured=plan.version>=MANIFEST_VERSION?measure(plan,declared,assetDirs):null;
  const manifest=measured?checkManifest(plan,declared,measured):null;
  if(manifest?.problems.length)throw Object.assign(Error('plan: '+manifest.problems.join('; ')),{problems:manifest.problems,warnings:manifest.warnings});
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
    const code=plan.canvas+'\n'+inlineAssets(t.source,assetDirs);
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
  const edges=measured?resolveEdges(plan,measured):(plan.edges||[]);
  const source=[plan.canvas,...paintOrder(tasks).map(t=>inlineAssets(t.source,assetDirs)),...edges].join('\n');
  const full=engine.compile(source);
  const errors=[...full.errors,...full.lintWarnings.filter(s=>/重复 ID|悬空连线|Missing asset/.test(s))];
  if(errors.length)throw Error(errors.join('\n'));
  return {source,svg:full.svg,results,lint:full.lintWarnings,manifest:manifest?{warnings:manifest.warnings,regions:Object.fromEntries(measured)}:null};
}
// A plan declares edges between task ports, but the DSL compiler only knows atom ids, so an
// endpoint like "left_prompts.out" used to reach it verbatim and read as a dangling edge. Each
// endpoint resolves to the atom of that fragment nearest the port it names.
const nearPort = (atoms, x, y) => {
  let best = null, bestD = Infinity;
  for (const a of atoms) {
    const dx = Math.max(a.box[0] - x, 0, x - a.box[2]), dy = Math.max(a.box[1] - y, 0, y - a.box[3]);
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = a; }
  }
  return best;
};
export function resolveEdges(plan, measured) {
  const lines = [];
  for (const raw of plan.edges || []) {
    // Only the two endpoint tokens are replaced: everything after them (label, route, arrow style)
    // belongs to the edge and must survive into the compiler.
    const m = /^(\s*edge\s+)(\S+)(\s*->\s*)(\S+)([\s\S]*)$/.exec(String(raw));
    if (!m) throw Error(`edge declaration not understood: ${raw}`);
    const ends = [m[2], m[4]].map(end => {
      const [taskId, portName] = end.split(".");
      const entry = measured.get(taskId);
      if (!entry) return end;
      const task = plan.tasks.find(t => t.id === taskId);
      const port = portName && (task.ports || []).find(p => p.name === portName);
      if (!port) return end;
      const atom = nearPort(entry.atoms, Number(port.x), Number(port.y));
      if (!atom) throw Error(`edge ${m[2]} -> ${m[4]}: ${end} has no atom to anchor on`);
      return atom.id;
    });
    if (ends[0] === ends[1]) throw Error(`edge ${m[2]} -> ${m[4]} resolves both ends to ${ends[0]}`);
    lines.push(`${m[1]}${ends[0]}${m[3]}${ends[1]}${m[5]}`);
  }
  return lines;
}
// Dependency order schedules the work; declared layers decide what is painted on top. The sort is
// stable, so a plan that leaves every layer at its default keeps its previous output byte for byte.
export function paintOrder(tasks){
  return tasks.map((t,i)=>({t,i})).sort((a,b)=>((a.t.layer??0)-(b.t.layer??0))||(a.i-b.i)).map(x=>x.t);
}
// Validate a task manifest without drawing: regions, ports, outputs, budgets and gates.
export function inspectPlan(plan,planDir='.'){
  const tasks=order(plan.tasks),assetDirs=assetRoots(plan.assetDirs,planDir),measured=measure(plan,tasks,assetDirs);
  const manifest=plan.version>=MANIFEST_VERSION?checkManifest(plan,tasks,measured):{problems:[],warnings:[]};
  return {tasks,assetDirs,measured,manifest};
}
if(isMainThread && process.argv[1]===fileURLToPath(import.meta.url)){
  const argv=process.argv.slice(2),flags=new Set(argv.filter(a=>a.startsWith('--'))),json=flags.has('--json');
  const [file,out,jobs]=argv.filter(a=>!a.startsWith('--'));
  if(!file)throw Error('compose.mjs plan.json output.sema [jobs] | plan.json --check | plan.json --regions [--update]');
  const planDir=path.dirname(path.resolve(file)),plan=JSON.parse(fs.readFileSync(file,'utf8'));
  if(flags.has('--check')||flags.has('--regions')||!out){
    const {tasks,measured,manifest}=inspectPlan(plan,planDir);
    if(flags.has('--regions')){
      const regions=Object.fromEntries(tasks.map(t=>[t.id,measured.get(t.id)?.region||null]));
      // --update calibrates a freshly generated plan; later runs check geometry against it.
      if(flags.has('--update')){
        for(const t of tasks)if(regions[t.id])t.region=regions[t.id];
        fs.writeFileSync(file,JSON.stringify(plan,null,1));
      }
      console.log(json?JSON.stringify({regions,warnings:manifest.warnings}):JSON.stringify(regions,null,1));
    } else {
      const report={version:plan.version??1,tasks:tasks.length,problems:manifest.problems,warnings:manifest.warnings,regions:Object.fromEntries(tasks.map(t=>[t.id,measured.get(t.id)?.region||null]))};
      console.log(json?JSON.stringify(report):JSON.stringify(report,null,1));
      if(manifest.problems.length)process.exitCode=1;
    }
    if(!out)process.exit(process.exitCode||0);
  }
  const r=await compose(plan,{jobs:Number(jobs||2),planDir});
  fs.writeFileSync(path.resolve(out),r.source,{flag:'wx'});
  console.log(JSON.stringify({tasks:r.results,lint:r.lint,manifest:r.manifest?.warnings}));
}
