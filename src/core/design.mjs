// A structured scientific design plan -> editable Scene IR. No AI or network dependency.
import {compileScene,validateSceneInput} from './scene.mjs';
import {readableOn} from './contrast.mjs';
const fail=m=>{throw Error(m)};
const idOK=x=>typeof x==='string'&&/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(x);
const palette={input:'#E7F0FA',method:'#E5F2EB',output:'#F9EAD9',loss:'#F2E8F7',data:'#E9EDF3'};
const border={input:'#7599BF',method:'#6B9C83',output:'#C4905A',loss:'#A18AC0',data:'#8594A7'};
export function compileDesign(plan){
 validateSceneInput(plan);
 if(plan?.version!==1||!Array.isArray(plan.modules)||!Array.isArray(plan.flows))fail('Design requires version 1, modules, flows');
 if(!plan.modules.length||plan.modules.length>80||plan.flows.length>160)fail('Design complexity limit');
 const mods=new Map(), edges=new Set(), indeg=new Map(), next=new Map(), rank=new Map();
 for(const m of plan.modules){if(!idOK(m.id)||mods.has(m.id)||typeof m.label!=='string'||!m.label.trim()||m.label.length>160||!Object.hasOwn(palette,m.role))fail('Invalid or duplicate module '+m.id);if(m.detail!==undefined&&(typeof m.detail!=='string'||m.detail.length>240))fail('Invalid detail');mods.set(m.id,m);indeg.set(m.id,0);next.set(m.id,[]);rank.set(m.id,0);}
 for(const e of plan.flows){if(!mods.has(e.from)||!mods.has(e.to)||e.from===e.to||!['data','training','feedback'].includes(e.kind??'data'))fail('Invalid flow');const k=e.from+'>'+e.to;if(edges.has(k))fail('Duplicate flow '+k);edges.add(k);if((e.kind??'data')==='data'){indeg.set(e.to,indeg.get(e.to)+1);next.get(e.from).push(e.to);}}
 if(![...mods.values()].some(m=>m.role==='input')||![...mods.values()].some(m=>m.role==='output'))fail('Design requires an input and output');
 const q=[...mods.keys()].filter(k=>indeg.get(k)===0);let processed=0;for(let i=0;i<q.length;i++){const k=q[i];processed++;for(const t of next.get(k)){rank.set(t,Math.max(rank.get(t),rank.get(k)+1));indeg.set(t,indeg.get(t)-1);if(indeg.get(t)===0)q.push(t);}}
 if(processed!==mods.size)fail('Data flow cycle; identify training or feedback edges explicitly');
 const reachable=new Set([...mods.values()].filter(m=>m.role==='input').map(m=>m.id));for(const k of q)if(reachable.has(k))for(const t of next.get(k))reachable.add(t);for(const m of mods.values())if(m.role==='output'&&!reachable.has(m.id))fail('Output is unreachable from input: '+m.id);
 const layers=[];for(const k of q)(layers[rank.get(k)]??=[]).push(mods.get(k));
 // Explicit bounded wrapping. Geometry remains editable; no template-specific drawing functions.
 // Conservative em widths, with grapheme boundaries for combining marks and emoji.
 const segmenter=new Intl.Segmenter('und',{granularity:'grapheme'});
 const widthOf=g=>/^[ilI.,:;'!| ]$/.test(g)?.34:/^[MW@%]$/.test(g)?1:/^[A-Z]$/.test(g)?.78:/^[a-z0-9]$/.test(g)?.62:1.05;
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
 const bw=176,gx=28,gy=16,margin=20;
 const title=plan.title??'Scientific method';
 if(typeof title!=='string'||title.length>512)fail('Invalid design title');
 const titleLines=wrap(title,layers.length*bw+(layers.length-1)*gx,16);
 const top=48+20*Math.max(0,titleLines.length-1);
 const cells=new Map();let maxH=0;
 for(const m of mods.values()){const label=wrap(m.label,bw-20,13),detail=wrap(m.detail??'',bw-20,11),h=Math.max(56,snapUp4(16+label.length*16+detail.length*12+(detail.length?4:0)));cells.set(m.id,{label,detail,h});}
 for(const l of layers)maxH=Math.max(maxH,l.reduce((a,m)=>a+cells.get(m.id).h,0)+gy*(l.length-1));
 const W=2*margin+layers.length*bw+(layers.length-1)*gx,H=snapUp4(top+maxH+36);if(W>10000||H>10000)fail('Design exceeds canvas; split into panels');
 const nodes=[{type:'text',id:'design_title',x:margin,y:20,text:titleLines.join('\n'),style:{fontSize:16,fontWeight:'bold',fill:'#172033'}}];
 for(const [i,l] of layers.entries()){let y=snap4(top+(maxH-(l.reduce((a,m)=>a+cells.get(m.id).h,0)+gy*(l.length-1)))/2);for(const m of l){const {label,detail,h}=cells.get(m.id);const fill=palette[m.role],ink=(pref)=>{const r=readableOn(fill,pref);return r.adjusted?r.color:pref;},titleInk=ink('#172033'),detailInk=ink('#42566D');nodes.push({type:'group',id:'m_'+m.id,x:margin+i*(bw+gx),y,width:bw,height:h,obstacle:true,children:[{type:'rect',id:'body',width:bw,height:h,radius:3,style:{fill,stroke:border[m.role],strokeWidth:1}},{type:'text',id:'label',x:bw/2,y:16,text:label.join('\n'),style:{fontSize:13,lineHeight:16,align:'middle',fontWeight:'bold',fill:titleInk}},...(detail.length?[{type:'text',id:'detail',x:bw/2,y:20+label.length*16,text:detail.join('\n'),style:{fontSize:11,lineHeight:12,align:'middle',fill:detailInk}}]:[])]});y+=h+gy;}}
 const flows=plan.flows.map((e,i)=>({id:'flow_'+i,from:{node:'m_'+e.from,port:rank.get(e.from)<rank.get(e.to)?'right':'bottom'},to:{node:'m_'+e.to,port:rank.get(e.from)<rank.get(e.to)?'left':'bottom'},route:'orthogonal',clearance:8,style:{stroke:e.kind==='feedback'?'#A18AC0':e.kind==='training'?'#C4905A':'#506A82',strokeWidth:1.5,...(e.kind&&e.kind!=='data'?{dash:[5,4]}:{})}}));
 const scene={version:1,canvas:{width:W,height:H,background:'#ffffff'},nodes,edges:flows,metadata:{designPlan:plan,generatedBy:'Semagram structured design compiler v1'}};
 const result=compileScene(scene,{vectorOnly:true});if(result.diagnostics.some(d=>d.severity==='error'))fail('Generated design failed: '+JSON.stringify(result.diagnostics));return scene;
}
