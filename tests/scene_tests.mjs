import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileScene,routeOrthogonal} from '../src/core/scene.mjs';
import {loadEngine} from '../bin/semagram.mjs';
const A=loadEngine();
const example=JSON.parse(fs.readFileSync(new URL('../examples/scene_research_method.scene.json',import.meta.url)));
const r=compileScene(example,{vectorOnly:true});assert.equal(r.diagnostics.length,0);assert.equal(r.counts.edges,5);assert.equal(r.counts.images,0);assert.ok(r.svg.includes('model.history'));assert.equal(r.svg,compileScene(example,{vectorOnly:true}).svg);
const points=routeOrthogonal({x:0,y:50},{x:100,y:50},[{x:40,y:20,w:20,h:60}]);assert.ok(points.length>=4);assert.ok(points.some(p=>p.y<=20||p.y>=80));
assert.throws(()=>routeOrthogonal({x:50,y:50},{x:100,y:50},[{x:40,y:20,w:20,h:60}]),/No obstacle/);
const S=nodes=>({version:1,canvas:{width:100,height:100},nodes});
assert.throws(()=>compileScene(S([{type:'bad'}])),/Unknown node/);
// Outlined type: a text node may carry a stroke, and the paint is validated like any other.
const outlined=compileScene(S([{type:'text',id:'t',x:5,y:20,text:'Hi',style:{fontSize:14,fill:'#000',stroke:'#123456',strokeWidth:0.6}}]));
assert.ok(outlined.svg.includes('stroke="#123456"'),'text stroke reaches the SVG');
assert.throws(()=>compileScene(S([{type:'text',id:'t',x:5,y:20,text:'Hi',style:{fontSize:14,stroke:'url(javascript:1)'}}])),/Invalid paint/);

assert.throws(()=>compileScene(S([{type:'rect',id:'a'},{type:'rect',id:'a'}])),/Duplicate ID/);
assert.throws(()=>compileScene(S([{type:'rect',width:-1}])),/positive/);
assert.throws(()=>compileScene(S([{type:'rect',style:{fill:'x" onclick="evil'}}])),/Invalid paint/);
assert.throws(()=>compileScene(S([{type:'image',href:'data:image/png;base64,AAAA'}]),{vectorOnly:true}),/forbidden/);
assert.throws(()=>compileScene({...S([{type:'instance',component:'foo'}]),components:{foo:{children:[{type:'instance',component:'foo'}]}}}),/Recursive/);
assert.ok(compileScene(S([{type:'text',text:'<x>&'}])).svg.includes('&lt;x&gt;&amp;'));
// A family name Office writes without spaces must still name a real font, and every stack ends in
// a generic class so a missing face cannot silently fall back to a different width.
{
  const spaced = compileScene({version:1,canvas:{width:200,height:80},nodes:[{type:'text',id:'t',x:10,y:30,text:'Title',style:{fontFamily:'LiberationSerif',fontSize:18}}]}).svg;
  assert.ok(spaced.includes('font-family="Liberation Serif, Times New Roman, serif"'), spaced.match(/font-family="[^"]*"/)?.[0]);
  // A family the machine may not have degrades to a face of the same widths, not to anything.
  const aptos = compileScene({version:1,canvas:{width:200,height:80},nodes:[{type:'text',id:'t',x:10,y:30,text:'Title',style:{fontFamily:'Aptos',fontSize:18}}]}).svg;
  assert.ok(aptos.includes('font-family="Aptos, Calibri, Carlito, sans-serif"'), aptos.match(/font-family="[^"]*"/)?.[0]);
  const named = compileScene({version:1,canvas:{width:200,height:80},nodes:[{type:'text',id:'t',x:10,y:30,text:'Title',style:{fontFamily:'Calibri Light',fontSize:18}}]}).svg;
  assert.ok(named.includes('font-family="Calibri Light, Calibri, Carlito, sans-serif"'), named.match(/font-family="[^"]*"/)?.[0]);
  const cjk = compileScene({version:1,canvas:{width:200,height:80},nodes:[{type:'text',id:'t',x:10,y:30,text:'标题',style:{fontFamily:'SimSun',fontSize:18}}]}).svg;
  assert.ok(cjk.includes('font-family="SimSun, sans-serif"'), cjk.match(/font-family="[^"]*"/)?.[0]);
  // PDF-derived decks name faces no browser resolves ("Type3 (1090 0 R)", "font000000002c266634").
  // They must land on one deterministic chain, not on whatever the platform calls sans-serif.
  for (const synthetic of ['Type3 (1090 0 R)', 'font000000002c266634']) {
    const out = compileScene({version:1,canvas:{width:200,height:80},nodes:[{type:'text',id:'t',x:10,y:30,text:'Title',style:{fontFamily:synthetic,fontSize:18}}]}).svg;
    assert.ok(out.includes('font-family="Arial, Liberation Sans, sans-serif"'), out.match(/font-family="[^"]*"/)?.[0]);
  }
}
const unknown=A.compile('canvas w=100 h=100\nnot_a_shape x=1');assert.ok(unknown.errors.some(e=>e.includes('unknown primitive')));
const anchor=A.compile('canvas w=300 h=100\nrect id=d x=c.r+1 y=0 w=10 h=10\nrect id=c x=b.r+1 y=0 w=10 h=10\nrect id=b x=a.r+1 y=0 w=10 h=10\nrect id=a x=10 y=0 w=10 h=10');assert.equal(Number(anchor.doc.byId.get('d').attrs.x),43);
assert.ok(A.compile('rect id=a x=b.r y=0 w=10 h=10\nrect id=b x=a.r y=0 w=10 h=10').errors.some(e=>e.includes('cyclic')));
assert.ok(A.compile('rect id=a x=missing.r y=0 w=10 h=10').errors.some(e=>e.includes('unknown anchor')));
assert.ok(A.compile('rect id=a x=0 y=0 w=10 h=10\nedge a -> missing').lintWarnings.some(e=>e.includes('悬空连线')));
assert.ok(A.compile('rsi_atom name=missing x=1 y=1').lintWarnings.some(e=>e.includes('Missing asset/atom')));
assert.equal(A.compile('rsi_atom name=attn_heatmap x=1 y=1 w=32 h=32').missingAtoms.length,0);
assert.ok(A.compile('rsi_atom name=attn_heatmap x=1 y=1 w=32 h=32').svg.includes('scale(0.5 0.5)'));
assert.ok(A.compile('canvas w=-1 h=10').errors.length);
assert.ok(A.compile('rect x=0 y=0 w=10 h=10 fill=bg',{theme:'dark'}).svg.includes('#0f172a'));
// `icon kind=` is the documented attribute; `name=` stays supported as an alias.
const iconByKind=A.compile('canvas w=100 h=100\nicon kind=database x=10 y=10 size=24 color=#0284c7').svg;
const iconByName=A.compile('canvas w=100 h=100\nicon name=database x=10 y=10 size=24 color=#0284c7').svg;
assert.ok(iconByKind.includes('ellipse')&&!iconByKind.includes('M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4'),'icon kind=database must render the database glyph');
assert.equal(iconByKind,iconByName,'icon kind= and icon name= must produce identical output');
console.log('PASS: scene composition, deterministic rendering, routing, invalid input, vector-only, legacy constraints, registry and theme');
const multiline=A.compile('canvas w=300 h=100\nrect id=a x=5 y=5 w=150 h=50 label="First\nSecond"');assert.equal(multiline.errors.length,0);assert.ok(multiline.svg.includes('First')&&multiline.svg.includes('Second'));
const replica=JSON.parse(fs.readFileSync(new URL('../examples/zrllm_reference_reconstruction.scene.json',import.meta.url)));const rr=compileScene(replica,{vectorOnly:true});assert.equal(rr.counts.nodes,198);assert.equal(rr.counts.images,0);assert.ok(!rr.diagnostics.some(d=>d.severity==='error'));
