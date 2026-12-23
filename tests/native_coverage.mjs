import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {loadEngine,estimateTextWidth} from '../bin/semagram.mjs';
import {inlineAssets} from '../skills/semagram-figure/scripts/compile.mjs';
import {readZip,auditPptx} from '../skills/semagram-figure/scripts/pptx-audit.mjs';
const engine=loadEngine(), root=fs.mkdtempSync(path.join(os.tmpdir(),'semagram-native-'));
import {compose} from '../bin/compose.mjs';
import {assessHoldout} from '../skills/semagram-figure/scripts/rsi.mjs';
const run={ref:'source-one',hypothesis:'spacing',results:[{ok:true},{ok:true,decision:'review-improvement'}]};
assert.equal(assessHoldout(run,[run]),'incomparable');
assert.equal(assessHoldout(run,[{...run,ref:'source-two'}]),'human-rule-review');
assert.equal(assessHoldout(run,[{...run,ref:'source-two',results:[{ok:true},{ok:true,decision:'reject-local'}]}]),'reject-holdout');
import {visualEncodings} from '../skills/semagram-figure/scripts/refpick.mjs';
const counts={}, issues=[];
assert.equal(assessHoldout({...run,results:[{ok:false},run.results[1]]},[{...run,ref:'two'}]),'insufficient-evidence');
const duplicate={...run,results:run.results.map((r,i)=>({...r,hash:'same'+i}))};
assert.equal(assessHoldout(duplicate,[{...duplicate,ref:'other'}]),'incomparable');
import {systemWidth,metricStatus} from '../bin/font-metrics.mjs';
if(process.platform==='win32'&&fs.existsSync(path.join(process.env.SystemRoot,'Fonts','simsun.ttc'))){
  assert.equal(systemWidth('科研','16px Arial',()=>-1),32);
  assert.equal(metricStatus()['simsun.ttc'],'hmtx');
}
const plan={canvas:'canvas w=420 h=300',tasks:[{id:'a',source:'rect id=A x=10 y=20 w=50 h=40'},{id:'b',source:'rect id=B x=190 y=20 w=60 h=40'},{id:'c',dependsOn:['a'],source:'circle cx=200 cy=200 r=20'}],edges:['edge A -> B curve=12']};
const cache=new Map();
const serial=await compose(plan,{jobs:1,cache});
for(const jobs of [2,4]) assert.equal((await compose(plan,{jobs})).svg,serial.svg);
plan.tasks[0].source+=' fill=#ff0000';
assert.deepEqual((await compose(plan,{cache})).results.map(t=>t.cached),[false,true,false]);
await assert.rejects(compose({...plan,tasks:[{id:'a',source:'',dependsOn:['a']}]}),/cycle/);
await assert.rejects(compose({...plan,tasks:[{id:'a',source:'',dependsOn:['z']}]}),/missing dependency/);
await assert.rejects(compose({...plan,tasks:plan.tasks.concat(plan.tasks[0])}),/duplicate/);
await assert.rejects(compose({...plan,tasks:[{id:'a',source:'invalidprim'},...plan.tasks.slice(1)]}),e=>e.results[1].digest && e.results[2].failures[0]==='blocked by dependency');
assert.equal(visualEncodings('temporal aggregation')[0].layouts.length,2);
const collision='canvas w=300 h=180\ntext x=20 y=50 text=LongLabel size=20\ntext x=20 y=50 text=LongLabel size=20 avoid=1';
assert.notEqual(Number(engine.compile(collision).doc.items[1].attrs.y),50);
assert.equal(engine.compile(collision).errors.length,0);
assert.ok(engine.compile(collision.replace('h=180','h=25')).errors.length);
const files=fs.readdirSync('examples',{recursive:true}).filter(f=>f.endsWith('.sema')).sort();
async function inspect(code){
  const r=engine.exportNativePptx(code,{}),file=path.join(root,'test.pptx');
  fs.writeFileSync(file,Buffer.from(await r.bytes.arrayBuffer()));
  const audit=auditPptx({file,trace:r.trace});
  const xml=readZip(file).get('ppt/slides/slide1.xml').toString();
  assert.doesNotMatch(xml,/\b(?:NaN|Infinity|undefined)\b/);
  return {r,audit,xml};
}
try {
  for(const f of files){
    const file=path.join('examples',f), code=inlineAssets(fs.readFileSync(file,'utf8'),path.dirname(file),process.cwd());
    const {r,audit,xml}=await inspect(code);
    const doc=engine.compile(code).doc;
    assert.equal(r.trace.length,doc.items.length+doc.edges.length,f);
    if(!audit.valid) issues.push([f,audit.problems.slice(0,4),r.issues.slice(0,2)]);
    for(const row of r.trace){
      const c=counts[row.type]??={inputs:0,svgFragments:0,emitted:0,approximate:0,missing:0};
      c.inputs++;if(row.svgFragment)c.svgFragments++;
      if(row.shapeIds.length)c.emitted++;else c.missing++;
      if(row.approximations.length)c.approximate++;
    }
    if(f==='transfir_v5.sema'){
      assert.match(xml,/<a:alpha val="68000"/);assert.match(xml,/<a:path path="circle"/);
      assert.match(xml,/<a:t>K<\/a:t>/);assert.match(xml,/rot="-5400000"/);
      assert.ok(r.trace.find(t=>t.id==='slab_idx').shapeIds.length>8);
    }
    if(f==='mer_tkgr_arch.sema'){
      assert.match(xml,/icon_L/);assert.match(xml,/<a:gradFill>/);assert.match(xml,/<p:grpSp>/);
    }
  }
  const probe='canvas w=420 h=300\n';
  const geometry=await inspect(probe+'zone w=200 h=80 x=10 y=10 rx=8 sw=2 dash=6,4\nrect x=5 y=120 w=40 h=10 rx=12\nmath x=300 y=200 size=16 align=end expr="x"');
  assert.match(geometry.xml,/<a:gd name="adj" fmla="val 10000"/);
  assert.match(geometry.xml,/<a:gd name="adj" fmla="val 50000"/);
  assert.match(geometry.xml,/<a:ln w="19050">/);
  assert.match(geometry.xml,/<a:custDash><a:ds d="300000" sp="200000"\/><\/a:custDash>/);
  const mathBox=geometry.xml.match(/name="math"[\s\S]*?<a:off x="(\d+)"[^>]*\/><a:ext cx="(\d+)"/);
  assert.equal(+mathBox[1]+ +mathBox[2],300*9525);
  const {xml}=await inspect(probe+'brace x=12 y=10 h=50 dir=left\nbox3d x=50 y=50 w=30 h=20\npath d="M 0 0 q10 20 30 0 a5 4 0 0 1 10 0" arrow=both');
  assert.equal(xml.match(/<a:quadBezTo>/g).length,5);
  assert.match(xml,/<a:cubicBezTo>/);assert.match(xml,/<a:tailEnd/);assert.match(xml,/<a:headEnd/);
  for(const [i,dir] of ['right','down','left','up'].entries()){
    const {xml}=await inspect(probe+`block_arrow dir=${dir} x=10 y=10 w=35 h=15 fill=#123456`);
    assert.ok(xml.includes(`ang="${i*5400000}"`));assert.match(xml,/123456/);
  }
  const nested=await inspect(probe+'rect x=10 y=10 w=20 h=20 pptx_group=Net/Input\nrect x=40 y=10 w=20 h=20 pptx_group=Net/Input\nrect x=80 y=10 w=20 h=20 pptx_group=Net/Output');
  assert.ok(nested.audit.valid);assert.equal(nested.xml.match(/<p:grpSp>/g).length,3);
  assert.equal(nested.r.trace[1].groups.map(g=>g.name).join('/'),'Net/Input');
  assert.equal(nested.r.trace[1].groups[0].id,nested.r.trace[2].groups[0].id);
  const hidden=await inspect(probe+'rect id=visible x=0 y=0 w=20 h=20\nrect id=secret hidden=1 x=80 y=40 w=40 h=30\nedge visible -> secret');
  assert.equal(hidden.r.trace.length,1);assert.doesNotMatch(hidden.xml,/secret/);
  const routed=probe+'rect id=A x=10 y=70 w=40 h=30\nrect id=B x=300 y=70 w=40 h=30\nrect id=C obstacle=1 x=100 y=30 w=80 h=80\nedge A -> B route=avoid from_port=right to_port=left';
  assert.match(engine.compile(routed).svg,/M 50 85 L 94 85 L 94 116 L 294 116 L 294 85 L 300 85/);
  assert.ok((await inspect(routed)).audit.valid);
  const direct=routed.replace(/rect id=C[^\n]+\n/,'');
  const pair=direct+'\nedge A -> B route=avoid from_port=right to_port=left';
  assert.equal(engine.compile(pair).svg.match(/M 50 85 L 300 85/g).length,2);
  const separated=pair+' avoid_edges=1';
  const result=engine.compile(separated);
  assert.deepEqual([...result.errors],[]);
  assert.match(result.svg,/M 50 85 L 56 85 L 56 79 L 294 79 L 294 85 L 300 85/);
  assert.equal(engine.compile(separated).svg,result.svg);
  assert.ok((await inspect(separated)).audit.valid);
  const crossing=probe+'rect id=C x=170 y=65 w=10 h=10\nrect id=D x=170 y=95 w=10 h=10\nedge C -> D route=avoid from_port=bottom to_port=top\n'+direct.slice(probe.length);
  assert.match(engine.compile(crossing).svg,/M 50 85 L 300 85/);
  const bypass=engine.compile(crossing+' avoid_edges=1');
  assert.deepEqual([...bypass.errors],[]);
  assert.doesNotMatch(bypass.svg,/M 50 85 L 300 85/);
  assert.ok(engine.compile(routed.replace('y=30 w=80 h=80','y=0 w=80 h=300')).errors.some(e=>e.includes('no feasible route')));
  assert.ok(engine.compile(routed.replace('from_port=right','from_port=invalid')).errors.length);
  const moved=engine.compile(routed+'\ntext x=108 y=80 text=note avoid=1').doc.items.at(-1);
  assert.notEqual(Number(moved.attrs.y),80);
  const chart=await inspect(probe+'radar cx=110 cy=120 r=70 labels="A,B,C,D,E"\nbox3d x=200 y=40 w=100 h=80\npoly pts="10,20 50,20 50,60" shadow=1');
  assert.match(chart.xml,/<a:t>A<\/a:t>/);
  assert.equal(chart.xml.match(/<a:outerShdw /g)?.length,2);
  assert.ok(engine.exportNativePptx(probe+'asset src="absent.png"').issues.length);
  assert.ok(engine.exportNativePptx(probe+'rsi_atom name=unregistered').issues.length);
  assert.ok(estimateTextWidth('汉字','12px Arial')>estimateTextWidth('ii','12px Arial'));
  assert.ok(!engine.lint('canvas profile=screen w=1000 h=100\ntext x=30 y=30 size=6 text=abc').some(v=>v.includes('字号偏小')));
  if(process.argv.includes('--matrix'))console.log(JSON.stringify({examples:files.length,counts,issues},null,2));
  assert.deepEqual(issues,[]);
  console.log(`PPTX coverage OK: ${files.length} examples, ${Object.keys(counts).length} types, ${Object.values(counts).reduce((s,c)=>s+c.inputs,0)} source items`);
} finally {fs.rmSync(root,{recursive:true,force:true});}
