// A structured scientific design plan -> editable Scene IR. No AI or network dependency.
import {compileScene,validateSceneInput} from './scene.mjs';
import {readableOn} from './contrast.mjs';
const fail=m=>{throw Error(m)};
const idOK=x=>typeof x==='string'&&/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(x);
const nameOK=x=>typeof x==='string'&&x.length>0&&x.length<=64&&x===x.trim();
const palette={input:'#E7F0FA',method:'#E5F2EB',output:'#F9EAD9',loss:'#F2E8F7',data:'#E9EDF3'};
const border={input:'#7599BF',method:'#6B9C83',output:'#C4905A',loss:'#A18AC0',data:'#8594A7'};
export function compileDesign(plan){
 validateSceneInput(plan);
 if(plan?.version!==1||!Array.isArray(plan.modules)||!Array.isArray(plan.flows))fail('Design requires version 1, modules, flows');
 if(!plan.modules.length||plan.modules.length>80||plan.flows.length>160)fail('Design complexity limit');
 const mods=new Map(), edges=new Set(), indeg=new Map(), next=new Map(), rank=new Map();
 for(const m of plan.modules){if(!idOK(m.id)||mods.has(m.id)||typeof m.label!=='string'||!m.label.trim()||m.label.length>160||!Object.hasOwn(palette,m.role))fail('Invalid or duplicate module '+m.id);if(m.detail!==undefined&&(typeof m.detail!=='string'||m.detail.length>240))fail('Invalid detail');if(m.panel!==undefined&&!nameOK(m.panel))fail('Invalid panel name for '+m.id);if(m.cluster!==undefined&&(!nameOK(m.cluster)||m.panel===undefined))fail('Cluster requires a panel: '+m.id);mods.set(m.id,m);indeg.set(m.id,0);next.set(m.id,[]);rank.set(m.id,0);}
 for(const e of plan.flows){if(!mods.has(e.from)||!mods.has(e.to)||e.from===e.to||!['data','training','feedback'].includes(e.kind??'data'))fail('Invalid flow');if(e.weight!==undefined&&!(e.weight==='main'||e.weight==='branch'||(typeof e.weight==='number'&&Number.isFinite(e.weight)&&e.weight>=0.5&&e.weight<=4)))fail('Invalid flow weight');const k=e.from+'>'+e.to;if(edges.has(k))fail('Duplicate flow '+k);edges.add(k);if((e.kind??'data')==='data'){indeg.set(e.to,indeg.get(e.to)+1);next.get(e.from).push(e.to);}}
 if(![...mods.values()].some(m=>m.role==='input')||![...mods.values()].some(m=>m.role==='output'))fail('Design requires an input and output');
 const q=[...mods.keys()].filter(k=>indeg.get(k)===0);let processed=0;for(let i=0;i<q.length;i++){const k=q[i];processed++;for(const t of next.get(k)){rank.set(t,Math.max(rank.get(t),rank.get(k)+1));indeg.set(t,indeg.get(t)-1);if(indeg.get(t)===0)q.push(t);}}
 if(processed!==mods.size)fail('Data flow cycle; identify training or feedback edges explicitly');
 const reachable=new Set([...mods.values()].filter(m=>m.role==='input').map(m=>m.id));for(const k of q)if(reachable.has(k))for(const t of next.get(k))reachable.add(t);for(const m of mods.values())if(m.role==='output'&&!reachable.has(m.id))fail('Output is unreachable from input: '+m.id);
 const layers=[];for(const k of q)(layers[rank.get(k)]??=[]).push(mods.get(k));
 // The longest data-flow chain from an input to an output is the main line; every other flow is a
 // branch. Explicit weights override the derived stroke.
 const dist=new Map(),prev=new Map();
 for(const k of q){let d=0,p=null;for(const e of plan.flows){if((e.kind??'data')!=='data'||e.to!==k)continue;const cand=(dist.get(e.from)??0)+1;if(cand>d){d=cand;p=e.from;}}dist.set(k,d);prev.set(k,p);}
 let tail=null;for(const m of mods.values())if(m.role==='output'&&(tail===null||dist.get(m.id)>dist.get(tail)))tail=m.id;
 const mainNodes=new Set(),mainEdges=new Set();
 for(let k=tail;k!==null&&k!==undefined;k=prev.get(k)){mainNodes.add(k);const p=prev.get(k);if(p!==null&&p!==undefined)mainEdges.add(p+'>'+k);}
 // Explicit bounded wrapping. Geometry remains editable; no template-specific drawing functions.
 // Conservative em widths, with grapheme boundaries for combining marks and emoji.
 const segmenter=new Intl.Segmenter('und',{granularity:'grapheme'});
 const widthOf=g=>/^[ilI.,:;'!| ]$/.test(g)?.34:/^[MW@%]$/.test(g)?1:/^[A-Z]$/.test(g)?.78:/^[a-z0-9]$/.test(g)?.62:1.05;
 const measure=(text,size)=>Math.max(0,...String(text).split('\n').map(para=>Array.from(segmenter.segment(para),s=>s.segment).reduce((sum,g)=>sum+widthOf(g),0)*size));
 function wrap(text,px,size){
  const lines=[];
  for(const para of text.split('\n')){
   let line='',used=0;
   const flush=()=>{if(line)lines.push(line);line='';used=0;};
   for(const word of para.trim().split(/\s+/u)){
    const parts=Array.from(segmenter.segment(word),s=>s.segment);
    const advance=parts.reduce((sum,g)=>sum+widthOf(g),0);
    if(line&&(used+.34+advance)*size>px)flush();
    if(line){line+=' ';used+=.34;}
    for(const g of parts){if((used+widthOf(g))*size>px)flush();line+=g;used+=widthOf(g);}
   }
   flush();
  }
  return lines;
 }
 const snap4=v=>Math.round(v/4)*4,snapUp4=v=>Math.ceil(v/4)*4;
 const gx=28,gy=16,margin=20,minW=140,maxW=200;
 const title=plan.title??'Scientific method';
 if(typeof title!=='string'||title.length>512)fail('Invalid design title');
 // Column width follows the longest label in the layer, within the canvas budget.
 const budget=10000-2*margin-(layers.length-1)*gx;
 const cap=Math.max(minW,Math.min(maxW,Math.floor(budget/layers.length/4)*4));
 const colW=layers.map(l=>Math.max(minW,...l.map(m=>Math.min(cap,snapUp4(Math.max(measure(m.label,13),measure(m.detail??'',11))+24)))));
 const contentW=colW.reduce((a,b)=>a+b,0)+(layers.length-1)*gx;
 const titleLines=wrap(title,contentW,16);
 const hasPanels=plan.modules.some(m=>m.panel!==undefined),hasClusters=plan.modules.some(m=>m.cluster!==undefined);
 const top=48+20*Math.max(0,titleLines.length-1)+(hasPanels?(hasClusters?48:32):hasClusters?24:0);
 const cells=new Map();let maxH=0;
 for(const [i,l] of layers.entries())for(const m of l){const w=colW[i]-20,label=wrap(m.label,w,13),detail=wrap(m.detail??'',w,11),h=Math.max(56,snapUp4(16+label.length*16+detail.length*12+(detail.length?4:0)));cells.set(m.id,{label,detail,h});}
 for(const l of layers)maxH=Math.max(maxH,l.reduce((a,m)=>a+cells.get(m.id).h,0)+gy*(l.length-1));
 const W=2*margin+contentW,H=snapUp4(top+maxH+36);if(W>10000||H>10000)fail('Design exceeds canvas; split into panels');
 const boxes=new Map(),moduleNodes=[];
 for(const [i,l] of layers.entries()){const x=margin+colW.slice(0,i).reduce((a,b)=>a+b+gx,0);let y=snap4(top+(maxH-(l.reduce((a,m)=>a+cells.get(m.id).h,0)+gy*(l.length-1)))/2);for(const m of l){const {label,detail,h}=cells.get(m.id),fill=palette[m.role],ink=(pref)=>{const r=readableOn(fill,pref);return r.adjusted?r.color:pref;},titleInk=ink('#172033'),detailInk=ink('#42566D');boxes.set(m.id,{x,y,w:colW[i],h});moduleNodes.push({type:'group',id:'m_'+m.id,x,y,width:colW[i],height:h,obstacle:true,children:[{type:'rect',id:'body',width:colW[i],height:h,radius:3,style:{fill,stroke:border[m.role],strokeWidth:mainNodes.has(m.id)?1.5:1}},{type:'text',id:'label',x:colW[i]/2,y:16,text:label.join('\n'),style:{fontSize:13,lineHeight:16,align:'middle',fontWeight:'bold',fill:titleInk}},...(detail.length?[{type:'text',id:'detail',x:colW[i]/2,y:20+label.length*16,text:detail.join('\n'),style:{fontSize:11,lineHeight:12,align:'middle',fill:detailInk}}]:[])]});y+=h+gy;}}
 // Panels and clusters are background containers around their members. Membership has to be
 // contiguous in the layout: a container may not cover a module it does not own.
 const panels=new Map(),clusters=new Map();
 for(const m of mods.values()){if(m.panel===undefined)continue;if(!panels.has(m.panel))panels.set(m.panel,{modules:[]});panels.get(m.panel).modules.push(m.id);if(m.cluster!==undefined){if(!clusters.has(m.cluster))clusters.set(m.cluster,{panel:m.panel,modules:[]});else if(clusters.get(m.cluster).panel!==m.panel)fail('Cluster belongs to multiple panels: '+m.cluster);clusters.get(m.cluster).modules.push(m.id);}}
 const bbox=ids=>{const bs=ids.map(id=>boxes.get(id));return {x:Math.min(...bs.map(b=>b.x)),y:Math.min(...bs.map(b=>b.y)),r:Math.max(...bs.map(b=>b.x+b.w)),b:Math.max(...bs.map(b=>b.y+b.h))};};
 const containers=[];
 for(const [name,p] of panels){const b=bbox(p.modules),band=[...clusters.values()].some(c=>c.panel===name)?48:32;containers.push({kind:'panel',name,id:'panel_'+(containers.length+1),x:b.x-12,y:b.y-band,w:b.r-b.x+24,h:b.b-b.y+band+12,members:new Set(p.modules),titleY:16,radius:4,fill:'#F8FAFC'});}
 for(const [name,c] of clusters){const b=bbox(c.modules);containers.push({kind:'cluster',name,id:'cluster_'+(containers.length+1),x:b.x-8,y:b.y-24,w:b.r-b.x+16,h:b.b-b.y+32,members:new Set(c.modules),titleY:14,radius:3,fill:'#EEF2F7'});}
 const covers=(a,b)=>a.x<=b.x&&a.y<=b.y&&a.x+a.w>=b.x+b.w&&a.y+a.h>=b.y+b.h;
 const hits=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 for(const c of containers){if(measure(c.name,11)+20>c.w)fail('Container name too long for its members: '+c.name);for(const [id,b] of boxes)if(!c.members.has(id)&&hits(c,{x:b.x,y:b.y,w:b.w,h:b.h}))fail((c.kind==='panel'?'Panel':'Cluster')+' members must be contiguous: '+c.name);}
 for(let i=0;i<containers.length;i++)for(let j=i+1;j<containers.length;j++){const a=containers[i],b=containers[j];if(hits(a,b)&&!covers(a,b)&&!covers(b,a))fail('Overlapping containers: '+a.name+' / '+b.name);}
 for(const c of containers)if(c.kind==='cluster'){const p=containers.find(x=>x.kind==='panel'&&x.name===clusters.get(c.name).panel);if(!covers(p,c))fail('Cluster must sit inside its panel: '+c.name);}
 const containerNodes=containers.map(c=>({type:'group',id:c.id,x:c.x,y:c.y,width:c.w,height:c.h,children:[{type:'rect',id:'body',width:c.w,height:c.h,radius:c.radius,style:{fill:c.fill,stroke:'#94A3B8',strokeWidth:1}},{type:'text',id:'title',x:10,y:c.titleY,text:c.name,style:{fontSize:11,fontWeight:'bold',fill:'#334155'}}]}));
 const nodes=[{type:'text',id:'design_title',x:margin,y:20,text:titleLines.join('\n'),style:{fontSize:16,fontWeight:'bold',fill:'#172033'}},...containerNodes,...moduleNodes];
 // Three or more forward flows between the same pair of layers share a bus trunk.
 const flowGroups=new Map();
 for(const [i,e] of plan.flows.entries()){const key=rank.get(e.from)+'>'+rank.get(e.to);if(!flowGroups.has(key))flowGroups.set(key,[]);flowGroups.get(key).push(i);}
 const busOf=new Map();
 for(const [key,idxs] of flowGroups)if(idxs.length>=3&&idxs.every(i=>rank.get(plan.flows[i].from)<rank.get(plan.flows[i].to)))for(const i of idxs)busOf.set(i,'bus_'+key.replace('>','_'));
 const flows=plan.flows.map((e,i)=>{const fwd=rank.get(e.from)<rank.get(e.to),key=e.from+'>'+e.to,width=e.weight==='main'?2:e.weight==='branch'?1.25:typeof e.weight==='number'?e.weight:mainEdges.has(key)?2:1.25,bus=busOf.get(i);return {id:'flow_'+i,from:{node:'m_'+e.from,port:fwd?'right':'bottom'},to:{node:'m_'+e.to,port:fwd?'left':'bottom'},...(bus?{route:'bus',bus}:{route:'orthogonal'}),clearance:8,style:{stroke:e.kind==='feedback'?'#A18AC0':e.kind==='training'?'#C4905A':'#506A82',strokeWidth:width,...(e.kind&&e.kind!=='data'?{dash:[5,4]}:{})}};});
 const scene={version:1,canvas:{width:W,height:H,background:'#ffffff'},nodes,edges:flows,metadata:{designPlan:plan,generatedBy:'Semagram structured design compiler v1'}};
 const result=compileScene(scene,{vectorOnly:true});if(result.diagnostics.some(d=>d.severity==='error'))fail('Generated design failed: '+JSON.stringify(result.diagnostics));return scene;
}
