import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileDesign} from '../src/core/design.mjs';
import {compileScene} from '../src/core/scene.mjs';
import {applyScenePatch,verifyDesignContract} from '../src/core/patch.mjs';
const plan=JSON.parse(fs.readFileSync(new URL('../examples/relation_induction.plan.json',import.meta.url),'utf8'));
const scene=compileDesign(plan);assert.equal(compileScene(scene).counts.edges,5);assert.deepEqual(verifyDesignContract(scene),{modules:6,flows:5});
assert.deepEqual(compileDesign(plan),scene);
const wide=structuredClone(plan);
wide.title='多面板时序知识图谱推理'.repeat(10);
wide.modules[0].label='关系归纳与候选质量评估'.repeat(4);
wide.modules[0].detail='W'.repeat(50);
const wrapped=compileDesign(wide);
assert.deepEqual(verifyDesignContract(wrapped),{modules:6,flows:5});
assert.ok(wrapped.nodes[0].text.includes('\n'));
const em=(s,size)=>Array.from(s).reduce((sum,c)=>sum+size*(/^[ilI.,:;'!| ]$/.test(c)?.34:/^[MW@%]$/.test(c)?1:/^[A-Z]$/.test(c)?.78:/^[a-z0-9]$/.test(c)?.62:1.05),0);
const box=wrapped.nodes[1].width-20;
assert.ok(wrapped.nodes[1].children[1].text.split('\n').length>1);
assert.ok(wrapped.nodes[1].children[1].text.split('\n').every(s=>em(s,13)<=box+0.01));
assert.ok(wrapped.nodes[1].children[2].text.split('\n').every(s=>em(s,11)<=box+0.01));
assert.ok(wrapped.nodes[1].y>=46+20*(wrapped.nodes[0].text.split('\n').length-1));
const invalid=structuredClone(plan);invalid.flows.push({from:'ranking',to:'query'});assert.throws(()=>compileDesign(invalid),/cycle/i);
const disconnected=structuredClone(plan);disconnected.flows.pop();assert.throws(()=>compileDesign(disconnected),/unreachable/);
const p={version:1,operations:[{target:'node',id:'m_query.body',op:'set',field:'style.fill',before:'#E7F0FA',value:'#DCEAF7'}]};
const patched=applyScenePatch(scene,p,{vectorOnly:true});assert.equal(patched.scene.nodes[1].children[0].style.fill,'#DCEAF7');assert.equal(scene.nodes[1].children[0].style.fill,'#E7F0FA');
assert.throws(()=>applyScenePatch(patched.scene,p),/precondition/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',id:'m_query.label',op:'set',field:'text',before:scene.nodes[1].children[1].text,value:'Incorrect science'}]}),/label changed/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',id:'m_query',op:'set',field:'x',before:scene.nodes[1].x,value:-1000}]}),/errors|diagnostics/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',id:'m_query',op:'set',field:'__proto__',absent:true,value:{}}]}),/not patchable/);
// Refinement also covers content the candidate never drew: add inserts a node (top level or into a
// named group, at an explicit z-order) and an edge, then the same transaction can keep editing it.
const note={type:'text',id:'note',x:2,y:2,width:60,height:14,text:'新增说明',style:{fontSize:9}};
const grown=applyScenePatch(scene,{version:1,operations:[
  {target:'node',op:'add',value:note,parent:'m_query',index:0},
  {target:'node',id:'m_query.note',op:'set',field:'style.fill',value:'#B91C1C',absent:true}
]},{vectorOnly:true});
assert.deepEqual(grown.added,{node:1,edge:0});
assert.equal(grown.scene.nodes[1].children[0].id,'note');
assert.equal(grown.scene.nodes[1].children[0].style.fill,'#B91C1C');
assert.equal(scene.nodes[1].children[0].id,'body');
const topAdded=applyScenePatch(scene,{version:1,operations:[{target:'node',op:'add',value:{...note,id:'legend_extra'},index:0}]},{vectorOnly:true});
assert.equal(topAdded.scene.nodes[0].id,'legend_extra');
const tiny={version:1,canvas:{width:400,height:200},nodes:[{type:'rect',id:'a',x:20,y:20,width:60,height:30},{type:'rect',id:'b',x:200,y:100,width:60,height:30}]};
const edged=applyScenePatch(tiny,{version:1,operations:[{target:'edge',op:'add',value:{id:'link',from:{node:'a'},to:{node:'b'}},index:0}]},{vectorOnly:true});
assert.deepEqual(edged.added,{node:0,edge:1});assert.match(compileScene(edged.scene,{vectorOnly:true}).svg,/id="link"/);
assert.throws(()=>applyScenePatch(edged.scene,{version:1,operations:[{target:'edge',op:'add',value:{id:'link',from:{node:'a'},to:{node:'b'}}}]}),/Duplicate ID in patch/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'edge',op:'add',value:{id:'flow_extra',from:{node:'design_title'},to:{node:'m_query'}}}]}),/topology changed/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',op:'add',value:{...note,id:'body'},parent:'m_query'}]}),/Duplicate ID in patch/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',op:'add',value:note,parent:'ghost'}]}),/Unknown parent group/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',op:'add',value:{...note,id:'no_id_probe'},index:99}]}),/Invalid insert index/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',op:'add',field:'x',value:{...note,id:'field_probe'}}]}),/no field or before/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',op:'add',value:{type:'text',x:1,y:1}}]}),/needs a string id/);
assert.throws(()=>applyScenePatch(scene,{version:1,operations:[{target:'node',op:'add',value:{...note,id:'dup_batch',style:{...note.style}},parent:'m_query'},{target:'node',op:'add',value:{...note,id:'dup_batch',style:{...note.style}},parent:'m_query'}]}),/Duplicate operation/);
const prepared=JSON.parse(fs.readFileSync(new URL('../examples/math.prepared.scene.json',import.meta.url),'utf8'));const math=compileScene(prepared,{vectorOnly:true});assert.equal(math.counts.images,0);assert.match(math.svg,/aria-label=/);assert.match(math.svg,/<path d=/);assert.match(math.svg,/role="img"[^>]*data-math="1"/);assert.match(math.svg,/data-size="24"/);assert.equal((math.svg.match(/data-math="1"/g)||[]).length,3);
const stale=structuredClone(prepared);stale.nodes[1].expression='x+y';assert.throws(()=>compileScene(stale),/stale formula/);
console.log('PASS: design DAG, semantic contract, transaction preconditions, rollback, math outline staleness and pure vector rendering');
