// Constrained transaction API for human or external AI refinements.
// Operations: set / remove / replaceMath on a known node or edge field, and add of a new node or
// edge (with optional parent group and insert index) when refinement means drawing something the
// candidate never drew at all.
import {compileScene,validateSceneInput} from './scene.mjs';
const NODE_FIELDS=new Set(['x','y','width','height','radius','x2','y2','d','points','transform','position','layout','style','text','glyphPositions','expression','fontSize','outline','ports','obstacle','clip','fillRule']);
const EDGE_FIELDS=new Set(['route','points','clearance','style','arrow','label','bus','labelPosition']);
const OPS=new Set(['set','remove','replaceMath','add']);
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const canonical=v=>Array.isArray(v)?v.map(canonical):plain(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
function indexScene(scene){const nodes=new Map(),edges=new Map();function walk(list,prefix=''){for(const n of list||[]){const id=n.id?prefix+n.id:null;if(id)nodes.set(id,n);if(n.type==='group')walk(n.children,id?id+'.':prefix);}}walk(scene.nodes);for(const e of scene.edges||[])if(e.id)edges.set(e.id,e);return {nodes,edges};}
// Node paths and edge ids share one namespace inside the compiler, so a new object is refused when
// its id would collide with either of them.
function claimedIds(scene){const out=new Set();const walk=(list,prefix='')=>{for(const n of list||[]){const own=typeof n?.id==='string'&&n.id;if(own)out.add(prefix+n.id);if(n?.type==='group')walk(n.children,own?prefix+n.id+'.':prefix);}};walk(scene.nodes);for(const e of scene.edges||[])if(typeof e?.id==='string'&&e.id)out.add(e.id);return out;}
const subtreeIds=(node,prefix='')=>{const out=[];const own=typeof node?.id==='string'&&node.id;if(own)out.push(prefix+node.id);if(node?.type==='group')for(const c of node.children||[])out.push(...subtreeIds(c,own?prefix+node.id+'.':prefix));return out;};
export function verifyDesignContract(scene){const p=scene.metadata?.designPlan;if(!p)return null;const {nodes,edges}=indexScene(scene);const norm=s=>String(s??'').replace(/\s+/gu,'');
 for(const m of p.modules){const label=nodes.get('m_'+m.id+'.label'),detail=nodes.get('m_'+m.id+'.detail');if(!label||norm(label.text)!==norm(m.label))throw Error('Design label changed: '+m.id);if(m.detail&&(!detail||norm(detail.text)!==norm(m.detail)))throw Error('Design detail changed: '+m.id);}
 if(edges.size!==p.flows.length)throw Error('Design topology changed');for(const [i,f] of p.flows.entries()){const e=edges.get('flow_'+i);if(!e||e.from.node!=='m_'+f.from||e.to.node!=='m_'+f.to)throw Error('Design flow changed: '+i);}return {modules:p.modules.length,flows:p.flows.length};}
export function applyScenePatch(scene,patch,{vectorOnly=false,allowNewWarnings=false}={}){
 validateSceneInput(scene);validateSceneInput(patch);
 if(patch?.version!==1||!Array.isArray(patch.operations)||!patch.operations.length||patch.operations.length>200)throw Error('Patch requires 1–200 operations');
 const baseline=compileScene(scene,{vectorOnly});if(baseline.diagnostics.some(d=>d.severity==='error'))throw Error('Invalid baseline; repair source explicitly first');verifyDesignContract(scene);
 const next=JSON.parse(JSON.stringify(scene));let indexes=indexScene(next);const seen=new Set(),paths=claimedIds(next),added={node:0,edge:0};
 for(const op of patch.operations){if(!plain(op)||!['node','edge'].includes(op.target)||!OPS.has(op.op))throw Error('Invalid patch operation');
  if(op.op==='add'){
   if(Object.hasOwn(op,'field')||Object.hasOwn(op,'before'))throw Error('Add takes no field or before value');
   const v=op.value;if(!plain(v)||typeof v.id!=='string'||!v.id)throw Error('Added '+op.target+' needs a string id');
   if(op.index!==undefined&&!Number.isInteger(op.index))throw Error('Insert index must be an integer');
   let container,prefix='';
   if(op.target==='edge'){if(op.parent!==undefined)throw Error('Edges are not nested');container=Array.isArray(next.edges)?next.edges:(next.edges=[]);}
   else if(op.parent===undefined){container=next.nodes;if(!Array.isArray(container))throw Error('Nodes must be an array');}
   else{const g=indexes.nodes.get(op.parent);if(!g||g.type!=='group')throw Error('Unknown parent group: '+op.parent);if(g.children===undefined)g.children=[];if(!Array.isArray(g.children))throw Error('Group children must be an array');container=g.children;prefix=op.parent+'.';}
   const at=op.index===undefined?container.length:op.index;if(at<0||at>container.length)throw Error('Invalid insert index');
   for(const id of subtreeIds(v,prefix)){const k=op.target+':'+id;if(seen.has(k))throw Error('Duplicate operation: '+k);if(paths.has(id))throw Error('Duplicate ID in patch: '+id);seen.add(k);paths.add(id);}
   container.splice(at,0,JSON.parse(JSON.stringify(v)));added[op.target]++;indexes=indexScene(next);continue;
  }
  if(typeof op.id!=='string'||(op.op!=='replaceMath'&&typeof op.field!=='string'))throw Error('Invalid patch operation');
  if(op.op==='replaceMath'){const target=indexes.nodes.get(op.id),v=op.value;if(op.target!=='node'||!target||target.type!=='text'||!equal(target,op.before)||!plain(v)||v.type!=='math'||v.id!==target.id||Object.keys(v).some(k=>!['type','id','x','y','fontSize','expression','outline','style','transform'].includes(k)))throw Error('Invalid text-to-math replacement: '+op.id);if(seen.has('math:'+op.id))throw Error('Duplicate math replacement');seen.add('math:'+op.id);for(const k of Object.keys(target))delete target[k];Object.assign(target,JSON.parse(JSON.stringify(v)));continue;}const fields=op.target==='node'?NODE_FIELDS:EDGE_FIELDS;const parts=op.field.split('.');if(parts.length>2||!fields.has(parts[0])||(parts.length===2&&(parts[0]!=='style'||!['fill','stroke','strokeWidth','opacity','fillOpacity','strokeOpacity','fontSize','fontFamily','fontWeight','fontStyle','lineHeight','align','dash','dashOffset','letterSpacing','lineCap','lineJoin','miterLimit'].includes(parts[1]))))throw Error('Field is not patchable: '+op.field);
  const target=(op.target==='node'?indexes.nodes:indexes.edges).get(op.id);if(!target)throw Error('Unknown target: '+op.id);const k=op.target+':'+op.id+':'+op.field;if(seen.has(k))throw Error('Duplicate operation: '+k);seen.add(k);
  let holder=target;if(parts.length===2){if(holder.style!==undefined&&!plain(holder.style))throw Error('Invalid existing style');holder=holder.style??{};}
  const key=parts.at(-1),has=Object.hasOwn(holder,key);if(op.absent===true){if(has||Object.hasOwn(op,'before'))throw Error('Absent precondition failed: '+k);}else if(!Object.hasOwn(op,'before')||!has||!equal(holder[key],op.before))throw Error('Value precondition failed: '+k);
  if(op.op==='set'){if(!Object.hasOwn(op,'value'))throw Error('Missing patch value');holder[key]=JSON.parse(JSON.stringify(op.value));if(parts.length===2)target.style=holder;}else{if(!has)throw Error('Cannot remove missing property');delete holder[key];}
 }
 const result=compileScene(next,{vectorOnly});if(result.diagnostics.some(d=>d.severity==='error'))throw Error('Patched scene has errors: '+JSON.stringify(result.diagnostics));
 const before=new Map();for(const d of baseline.diagnostics){const k=[d.severity,d.code,d.id,d.message].join('|');before.set(k,(before.get(k)||0)+1);}const regressions=[];for(const d of result.diagnostics){const k=[d.severity,d.code,d.id,d.message].join('|');const n=before.get(k)||0;if(n)before.set(k,n-1);else regressions.push(d);}if(regressions.length&&!allowNewWarnings)throw Error('Patch introduces diagnostics: '+JSON.stringify(regressions));
 const contract=verifyDesignContract(next);return {scene:next,diagnostics:result.diagnostics,baselineDiagnostics:baseline.diagnostics,contract,counts:result.counts,operations:patch.operations.length,added};
}
