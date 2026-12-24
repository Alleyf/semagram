// Semagram scene compiler: portable JSON scene, no DOM or external dependencies.
// A font family has to survive the trip from DrawingML to the browser. Two things go wrong on the
// way: Office writes the family as the font's internal name ("LiberationSerif", no space) and no
// browser resolves that; and a family the machine does not have falls back to whatever the default
// is, which can be 20% wider. Both show up as text that no longer fits the box the source gave it.
// So: restore the spaced name for known families, and give each one a chain of metric-compatible
// substitutes so a missing face degrades to a face of the same widths, not to anything at all.
const FAMILY_ALIASES = new Map(Object.entries({
  liberation: 'Liberation', liberationmono: 'Liberation Mono', timesnewroman: 'Times New Roman',
  cour: 'Courier New', arialnarrow: 'Arial Narrow', calibri: 'Calibri', segoeui: 'Segoe UI',
  sourcehansanssc: 'Source Han Sans SC', pingfangsc: 'PingFang SC', msyh: 'Microsoft YaHei',
  microsoftyahei: 'Microsoft YaHei', dejavusans: 'DejaVu Sans', palatinoltpro: 'Palatino Linotype',
  calisto: 'Calisto MT', calismtbol: 'Calisto MT', simhei: 'SimHei',
}));
// LaTeX and Office export older faces by their file names (CMBX10, Calisto, PalatinoLTPro); name the
// family they belong to so the substitute chain can do its job.
function classify(name) {
  if (/^cm(r|bx|ti|ss|sl|tt|mi|sy)?\d+$/i.test(name)) return 'Latin Modern Roman';
  return name;
}
const METRIC_SUBSTITUTES = new Map(Object.entries({
  aptos: ['Calibri', 'Carlito'],
  'aptos display': ['Calibri', 'Carlito'],
  calibri: ['Carlito'],
  cambria: ['Caladea'],
  carlito: ['Calibri'],
  caladea: ['Cambria'],
  'segoe ui': ['Selawik', 'Arial', 'Liberation Sans'],
  'arial narrow': ['Liberation Sans Narrow', 'Arial'],
  'courier new': ['Liberation Mono', 'Courier'],
  consolas: ['Inconsolata', 'Liberation Mono'],
  'times new roman': ['Liberation Serif'],
  'liberation serif': ['Times New Roman'],
  'liberation sans': ['Arial'],
  'source han sans sc': ['Noto Sans CJK SC', 'Microsoft YaHei'],
  'pingfang sc': ['Microsoft YaHei'],
  'microsoft yahei': ['Noto Sans CJK SC', 'SimHei'],
  'latin modern roman': ['Times New Roman', 'Liberation Serif'],
  'palatino linotype': ['Book Antiqua', 'Liberation Serif'],
  'calisto mt': ['Palatino Linotype', 'Liberation Serif'],
  'cambria math': ['Cambria', 'Caladea', 'Times New Roman'],
  'dejavu sans': ['Verdana', 'Liberation Sans'],
  'calibri light': ['Calibri', 'Carlito'],
  'aptos narrow': ['Calibri', 'Carlito'],
}));
function fontStack(raw) {
  const name = String(raw ?? '').trim();
  if (!name) return 'Arial, SimSun, 宋体, sans-serif';
  // PDF-derived decks carry synthetic face names ("Type3 (1090 0 R)", "font000000002c266634") that no
  // browser resolves. Left alone they fall through to the platform default, which is a different
  // width on Linux and Windows; pin them to one deterministic sans chain instead.
  if (/^Type\s*[03]\b/i.test(name) || /^font[0-9a-f]{8,}$/i.test(name)) return 'Arial, Liberation Sans, sans-serif';
  const key = name.replace(/\s+/g, '').toLowerCase();
  const aliased = FAMILY_ALIASES.get(key);
  // An explicit alias is already a family the substitute table knows ("Calisto" -> "Calisto MT"),
  // so it is final. Only the speculative camel-case split needs the keyword filter, which keeps
  // "SimSun" from becoming "Sim Sun".
  const spaced = aliased || (/^[^\s]+$/.test(name) ? name.replace(/([a-z])([A-Z])/g, '$1 $2') : name);
  const joined = aliased || /Serif|Sans|Mono|Roman|Narrow|Light/.test(spaced) ? spaced : name;
  const family = classify(joined);
  if (/,\s*[a-z-]+$/i.test(family)) return family;
  const substitutes = METRIC_SUBSTITUTES.get(family.toLowerCase()) || [];
  // The generic tail follows the whole chain: a serif family whose substitutes are serif must not
  // end in sans-serif just because its own name does not say so.
  const chain = [family, ...substitutes].join(" ");
  const generic = /mono|courier|consol/i.test(chain) ? 'monospace'
    : /serif|roman|cambria|palatino|calisto|caladea|georgia|times/i.test(chain) && !/sans/i.test(family) ? 'serif'
    : 'sans-serif';
  return [family, ...substitutes, generic].join(', ');
}
const esc = v => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udfff]/gu, '\ufffd').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const finite = (v,d=0) => v === undefined ? d : typeof v==='number' && Number.isFinite(v) ? v : (()=>{throw Error('Expected finite number: '+v)})();
const positive=(v,d)=>{if(v===undefined&&d===undefined)throw Error('Expected positive dimension');const n=finite(v,d);if(!Number.isFinite(n)||n<=0)throw Error('Expected positive dimension');return n;};
// Outlined type needs a stroke in the same paint; the ink then keeps the weight the typeface was
// drawn with when a metric substitute renders it lighter.
const textStroke=style=>{if(!style.stroke||style.stroke==='none')return '';return ` stroke="${esc(paint(style.stroke))}" stroke-width="${bounded(style.strokeWidth,1,0,50)}" stroke-linejoin="round"`;};
const bounded=(v,d,min,max)=>{const n=finite(v,d);if(n<min||n>max)throw Error(`Value ${n} outside [${min},${max}]`);return n;};
const paint=v=>{if(!/^(?:#[0-9a-f]{3,8}|[a-z]+|rgba?\([\d.,%\s]+\)|url\(#[\w-]+\))$/i.test(v))throw Error('Invalid paint: '+v);return v;};
const fmt=n=>Number(n.toFixed(4));
// Limits applyMatrix before expansion and again during compilation. No external resource URLs.
const LIMITS=Object.freeze({inputChars:16_000_000,values:250_000,depth:64,stringChars:8_000_000,pathChars:200_000,points:20_000,routeWork:20_000_000,outputChars:32_000_000});
const BASE_NODES=10_000;
// A replica traced from a raster carries an order of magnitude more shapes than an authored
// drawing. The budgets are not a performance claim: they keep an untrusted scene's compile cost
// bounded. A replication scene asks for a larger budget explicitly, and every input budget scales
// with the node budget so the shape of the guard stays the same.
export function sceneBudget(nodes){
 if(nodes===undefined||nodes===null)return null;
 const n=Number(nodes);if(!Number.isFinite(n)||n<BASE_NODES||n>150_000)throw Error('Node budget must be between '+BASE_NODES+' and 80000');
 const factor=n/BASE_NODES;
 return Object.freeze({nodes:Math.round(n),values:Math.round(LIMITS.values*factor),inputChars:Math.round(LIMITS.inputChars*factor),stringChars:Math.round(LIMITS.stringChars*factor),outputChars:Math.round(LIMITS.outputChars*factor)});
}
export function validateSceneInput(scene,budget=null){
 const valuesLimit=budget?.values??LIMITS.values, inputLimit=budget?.inputChars??LIMITS.inputChars, stringLimit=budget?.stringChars??LIMITS.stringChars;
 let values=0,chars=0;const seen=new WeakSet();
 // Recursive walk: no per-node pair allocation and no Object.entries arrays, which is what made
 // validation the largest cost of compiling a path-heavy scene.
 const walk=(v,d)=>{
  if(++values>valuesLimit||d>LIMITS.depth)throw Error('Scene input complexity limit exceeded');
  const t=typeof v;
  if(t==='string'){chars+=v.length;if(v.length>stringLimit||chars>inputLimit)throw Error('Scene input size limit exceeded');return;}
  if(v===null||t==='boolean'||t==='undefined')return;
  if(t==='number'){if(!Number.isFinite(v))throw Error('Non-finite input');return;}
  if(t!=='object')throw Error('Scene input must be JSON');
  if(seen.has(v))throw Error('Scene input must be an acyclic JSON tree');seen.add(v);
  if(Array.isArray(v)){for(let i=0;i<v.length;i++){chars+=i<10?1:i<100?2:i<1000?3:i<10000?4:String(i).length;walk(v[i],d+1);}return;}
  const proto=Object.getPrototypeOf(v);if(proto!==Object.prototype&&proto!==null)throw Error('Scene input must be plain JSON');
  for(const k in v){if(k==='__proto__'||k==='constructor'||k==='prototype')throw Error('Reserved input key: '+k);chars+=k.length;walk(v[k],d+1);}
 };
 walk(scene,0);
 if(chars>inputLimit)throw Error('Scene input size limit exceeded');
}
const identity=[1,0,0,1,0,0];
const multiply=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const applyMatrix=(m,x,y)=>pt(m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]);
function affine(v){if(v===undefined)return identity;if(!Array.isArray(v)||v.length!==6)throw Error('Transform must be a six-number affine matrix');const m=v.map(x=>bounded(x,0,-1e6,1e6));if(Math.abs(m[0]*m[3]-m[1]*m[2])<1e-10)throw Error('Singular transform');return m;}
function worldBox(m,x,y,w,h){const p=[applyMatrix(m,x,y),applyMatrix(m,x+w,y),applyMatrix(m,x,y+h),applyMatrix(m,x+w,y+h)];const xs=p.map(q=>q.x),ys=p.map(q=>q.y);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};}
const PATH_CMD=new Set('AaCcHhLlMmQqSsTtVvZz');
const PATH_ARITY={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0};
const isPathLetter=c=>(c>=65&&c<=90)||(c>=97&&c<=122);
function pathData(d){
 if(typeof d!=='string'||d.length>LIMITS.pathChars)throw Error('Invalid SVG path length');
 // One pass, no token array: numbers are validated as they are scanned against the arity of the
 // command in effect, which is what a replication scene spends most of its compile time on.
 const n=d.length;let i=0,cmd=null,need=0,arg=0,started=false,pending=false;
 while(i<n){
  const c=d.charCodeAt(i);
  if(c===32||c===9||c===10||c===13||c===12||c===44){
   if(c===44){const pv=d.charCodeAt(i-1),nx=d.charCodeAt(i+1);if(!started||i===0||i===n-1||pv===44||nx===44||isPathLetter(pv)||isPathLetter(nx))throw Error('Invalid SVG path');}
   i++;continue;
  }
  if(isPathLetter(c)){
   if(!PATH_CMD.has(d[i])||arg)throw Error('Invalid SVG path');
   const u=d[i].toUpperCase();if(!started){if(u!=='M')throw Error('Invalid SVG path');started=true;}
   cmd=u;need=PATH_ARITY[u];arg=0;pending=u!=='Z';if(u==='Z')cmd=null;
   i++;continue;
  }
  let j=i,neg=false;const sg=d.charCodeAt(j);
  if(sg===45){neg=true;j++;}else if(sg===43)j++;
  let whole=0,frac=0,scale=1,digits=false;
  while(j<n){const cc=d.charCodeAt(j);if(cc>=48&&cc<=57){whole=whole*10+(cc-48);digits=true;j++;}else break;}
  if(d.charCodeAt(j)===46){j++;while(j<n){const cc=d.charCodeAt(j);if(cc>=48&&cc<=57){frac=frac*10+(cc-48);scale*=10;digits=true;j++;}else break;}}
  if(!digits)throw Error('Invalid SVG path');
  let v=whole+frac/scale;
  if(d.charCodeAt(j)===101||d.charCodeAt(j)===69){let k=j+1,sign=1;const ec=d.charCodeAt(k);if(ec===45){sign=-1;k++;}else if(ec===43)k++;let exp=0,any=false;while(k<n){const cc=d.charCodeAt(k);if(cc>=48&&cc<=57){exp=exp*10+(cc-48);any=true;k++;}else break;}if(!any)throw Error('Invalid SVG path');v*=Math.pow(10,sign*exp);j=k;}
  if(neg)v=-v;
  if(!cmd)throw Error('Missing SVG path command');
  if(!Number.isFinite(v)||Math.abs(v)>1e8)throw Error('Invalid SVG path parameters');
  if(cmd==='A'){if(arg===3||arg===4){if(j-i!==1||(d.charCodeAt(i)!==48&&d.charCodeAt(i)!==49))throw Error('Invalid SVG arc');}else if((arg===0||arg===1)&&v<0)throw Error('Invalid SVG arc');}
  i=j;arg++;pending=false;
  if(arg===need){arg=0;if(cmd==='M')cmd='L';}
 }
 if(!started||arg||pending)throw Error('Invalid SVG path');
 return d;
}
// Ink bounds of an absolute M/L/Q/C/Z outline path, sampled along curves. Used to centre and fit
// formula glyphs inside operator badges without trusting font metrics.
function outlineBounds(d){
 const ts=d.match(/[MLQCZ]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g)||[];
 let i=0,cmd=null,x=0,y=0,sx=0,sy=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const add=(px,py)=>{if(px<minX)minX=px;if(px>maxX)maxX=px;if(py<minY)minY=py;if(py>maxY)maxY=py;};
 while(i<ts.length){
  if(/^[A-Za-z]$/.test(ts[i])){cmd=ts[i++];if(cmd==='Z'){x=sx;y=sy;continue;}}
  const n=Number(ts[i]);
  if(cmd==='M'){x=n;y=Number(ts[i+1]);sx=x;sy=y;add(x,y);i+=2;cmd='L';}
  else if(cmd==='L'){x=n;y=Number(ts[i+1]);add(x,y);i+=2;}
  else if(cmd==='Q'){const c1x=n,c1y=Number(ts[i+1]),ex=Number(ts[i+2]),ey=Number(ts[i+3]);for(let t=1;t<=8;t++){const u=t/8,v=1-u;add(v*v*x+2*v*u*c1x+u*u*ex,v*v*y+2*v*u*c1y+u*u*ey);}x=ex;y=ey;i+=4;}
  else if(cmd==='C'){const c1x=n,c1y=Number(ts[i+1]),c2x=Number(ts[i+2]),c2y=Number(ts[i+3]),ex=Number(ts[i+4]),ey=Number(ts[i+5]);for(let t=1;t<=8;t++){const u=t/8,v=1-u;add(v*v*v*x+3*v*v*u*c1x+3*v*u*u*c2x+u*u*u*ex,v*v*v*y+3*v*v*u*c1y+3*v*u*u*c2y+u*u*u*ey);}x=ex;y=ey;i+=6;}
  else throw Error('Unsupported outline path command');
 }
 if(!(maxX>=minX))throw Error('Empty outline path');
 return {x:minX,y:minY,w:maxX-minX,h:maxY-minY};
}
// Declarative sibling constraints. All anchors are local to the current container;
// relative placement is independent of document order. No eval or string substitution.
function resolvePositions(children){
 const byId=new Map(),done=new Map(),active=new Set();
 for(const n of children){if(n.id){if(byId.has(n.id))throw Error('Duplicate ID among siblings: '+n.id);byId.set(n.id,n);}}
 const get=(node)=>{
  if(done.has(node))return done.get(node);if(active.has(node))throw Error('Cyclic position constraint: '+(node.id||node.type));if(active.size>512)throw Error('Position dependency depth exceeded');active.add(node);
  const out={...node};
  for(const axis of ['x','y']){const spec=node.position?.[axis];if(spec===undefined)continue;if(!spec||typeof spec!=='object'||Array.isArray(spec))throw Error('Invalid position constraint');
   const target=byId.get(spec.of);if(!target)throw Error('Unknown position target: '+spec.of);const other=get(target);
   if(!Number.isFinite(other.width)||!Number.isFinite(other.height)||!Number.isFinite(node.width)||!Number.isFinite(node.height))throw Error('Position constraints require explicit node dimensions');
   const box=worldBox(affine(other.transform),0,0,other.width,other.height),self=worldBox(affine(node.transform),0,0,node.width,node.height);
   const dim=axis==='x'?'w':'h',anchors=axis==='x'?{left:0,center:.5,right:1}:{top:0,center:.5,bottom:1};const a=spec.anchor??'center',b=spec.self??(axis==='x'?'left':'top');
   if(!Object.hasOwn(anchors,a)||!Object.hasOwn(anchors,b))throw Error('Invalid position anchor: '+a+'/'+b);
   out[axis]=finite(other[axis])+box[axis]+box[dim]*anchors[a]+finite(spec.gap)-self[axis]-self[dim]*anchors[b];
  }
  done.set(node,out);active.delete(node);return out;
 };
 return children.map(get);
}
// Typed component parameters. A placeholder is exactly {"$param":"name"}; values
// are JSON data, never executable expressions or interpolated XML.
function instantiate(component,params={}){
 const defaults=component.parameters||{};if(!params||Array.isArray(params)||typeof params!=='object')throw Error('Component params must be an object');
 for(const key of Object.keys(params))if(!Object.hasOwn(defaults,key))throw Error('Unknown component parameter: '+key);
 const bindings={...defaults,...params};let count=0;
 const walk=(v,depth=0)=>{if(++count>250000||depth>64)throw Error('Component expansion limit exceeded');if(v&&typeof v==='object'){
  if(!Array.isArray(v)&&Object.hasOwn(v,'$param')){if(Object.keys(v).length!==1||!Object.hasOwn(bindings,v.$param))throw Error('Invalid component parameter reference: '+v.$param);const value=bindings[v.$param];if(Object.hasOwn(defaults,v.$param)&&defaults[v.$param]!==null&&typeof defaults[v.$param]!==typeof value)throw Error('Component parameter type mismatch: '+v.$param);return value;}
  if(Array.isArray(v))return v.map(x=>walk(x,depth+1));return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x,depth+1)]));}return v;};
 return walk(component.children||[]);
}
const types=new Set(['group','rect','ellipse','line','arrow','path','polygon','polyline','text','instance','image','math','op']);
const idOK=id=>typeof id==='string'&&id.length<=160&&/^[A-Za-z_][\w.-]*$/.test(id);
const pt=(x,y)=>({x,y});
const inside=(p,b)=>p.x>b.x&&p.x<b.x+b.w&&p.y>b.y&&p.y<b.y+b.h;
function segmentClear(a,b,obs){return !obs.some(o=>a.x===b.x ? a.x>o.x&&a.x<o.x+o.w&&Math.max(a.y,b.y)>o.y&&Math.min(a.y,b.y)<o.y+o.h : a.y===b.y ? a.y>o.y&&a.y<o.y+o.h&&Math.max(a.x,b.x)>o.x&&Math.min(a.x,b.x)<o.x+o.w : true);}
// Rectilinear visibility grid; shortest length with a bend penalty. Never silently cross an obstacle.
export function routeOrthogonal(start,end,obstacles,{bendPenalty=16,maxGrid=40000,bounds}={}){
 if(obstacles.some(o=>inside(start,o)||inside(end,o)))throw Error('No obstacle-free route: endpoint inside obstacle');
 const xs=[...new Set([start.x,end.x,...obstacles.flatMap(b=>[b.x,b.x+b.w])])].sort((a,b)=>a-b), ys=[...new Set([start.y,end.y,...obstacles.flatMap(b=>[b.y,b.y+b.h])])].sort((a,b)=>a-b);
 if(xs.length*ys.length>maxGrid)throw Error('Routing grid exceeds limit');
 const nx=xs.length, ny=ys.length, ix=x=>xs.indexOf(x), iy=y=>ys.indexOf(y), key=(x,y,d)=>((y*nx+x)*3+d), unpack=k=>{const d=k%3,i=(k-d)/3;return [i%nx,Math.floor(i/nx),d]};
 const startKey=key(ix(start.x),iy(start.y),0), goalX=ix(end.x),goalY=iy(end.y), dist=new Map([[startKey,0]]), prev=new Map(), heap=[];
 function push(k,c){let i=heap.length;heap.push([k,c]);while(i){let p=(i-1)>>1;if(heap[p][1]<=c)break;heap[i]=heap[p];i=p;}heap[i]=[k,c];}
 function pop(){const top=heap[0],tail=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;if(heap[j][1]>=tail[1])break;heap[i]=heap[j];i=j;}heap[i]=tail;}return top;}
 push(startKey,0);let goal;
 while(heap.length){const [k,c]=pop();if(c!==dist.get(k))continue;const [x,y,d]=unpack(k);if(x===goalX&&y===goalY){goal=k;break;}for(const [dx,dy,nd] of [[1,0,1],[-1,0,1],[0,1,2],[0,-1,2]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=nx||yy>=ny)continue;const a=pt(xs[x],ys[y]),b=pt(xs[xx],ys[yy]);if(bounds&&(b.x<bounds.x||b.x>bounds.x+bounds.w||b.y<bounds.y||b.y>bounds.y+bounds.h))continue;if(!segmentClear(a,b,obstacles))continue;const kk=key(xx,yy,nd),cc=c+Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+(d&&d!==nd?bendPenalty:0);if(cc<(dist.get(kk)??Infinity)){dist.set(kk,cc);prev.set(kk,k);push(kk,cc);}}}
 if(goal===undefined)throw Error('No obstacle-free route');let out=[];for(let k=goal;k!==undefined;k=prev.get(k)){const [x,y]=unpack(k);out.push(pt(xs[x],ys[y]));}out.reverse();return out.filter((p,i)=>i===0||i===out.length-1||!((out[i-1].x===p.x&&p.x===out[i+1].x)||(out[i-1].y===p.y&&p.y===out[i+1].y)));
}
export function compileScene(scene,{vectorOnly=false,audit=false,nodeBudget}={}){
 const budget=sceneBudget(nodeBudget??scene?.metadata?.budget?.nodes);
 validateSceneInput(scene,budget);if(!scene||scene.version!==1)throw Error('Scene version must be 1');const W=positive(scene.canvas?.width,1000),H=positive(scene.canvas?.height,600);if(W>20000||H>20000)throw Error('Canvas limit exceeded');
 const diagnostics=[], nodes=new Map(), defs=[], components=scene.components||{}, counts={nodes:0,images:0,edges:0}, fragments=[], ids=new Set(['scene_edges']);let routeWork=0, outputChars=0;const paintRefs=new Set();
 // A layering audit needs what the renderer actually drew — layout-resolved, component-expanded, in
 // canvas coordinates — not a second interpretation of the raw JSON tree.
 const drawnAtoms=audit?[]:null;const drawnEdges=audit?[]:null;
 // Label placement and bus routing read the boxes the renderer actually laid out. A coarse grid
 // keeps the search local so a scene with thousands of edges stays near-linear.
 const textWidth=(text,size)=>Array.from(String(text)).reduce((s,c)=>s+size*(/[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff01-\uff60]/u.test(c)?1:/[A-Z]/.test(c)?.68:/[a-z0-9]/.test(c)?.52:.6),0);
 const boxHit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
 const segHitBox=(a,b,box)=>Math.min(a.x,b.x)<box[2]&&Math.max(a.x,b.x)>box[0]&&Math.min(a.y,b.y)<box[3]&&Math.max(a.y,b.y)>box[1];
 const stub=(p,d,box,pad)=>pt(d[0]<0?box.x-pad:d[0]>0?box.x+box.w+pad:p.x,d[1]<0?box.y-pad:d[1]>0?box.y+box.h+pad:p.y);
 const inflate=(v,pad)=>({x:v.x-pad,y:v.y-pad,w:v.w+2*pad,h:v.h+2*pad});
 const CELL=64,cellGrid=new Map(),bigBoxes=[];
 const cellsOf=box=>{const x0=Math.floor(box[0]/CELL),x1=Math.floor(box[2]/CELL),y0=Math.floor(box[1]/CELL),y1=Math.floor(box[3]/CELL);return (x1-x0+1)*(y1-y0+1)<=64?{x0,x1,y0,y1}:null;};
 const indexBox=(box,kind,seg)=>{const c=cellsOf(box),entry={box,kind,seg};if(!c){bigBoxes.push(entry);return;}for(let x=c.x0;x<=c.x1;x++)for(let y=c.y0;y<=c.y1;y++){const k=x+','+y;let a=cellGrid.get(k);if(!a)cellGrid.set(k,a=[]);a.push(entry);}};
 const nearby=box=>{const out=[],seen=new Set(),c=cellsOf(box),add=a=>{for(const e of a)if(!seen.has(e)){seen.add(e);out.push(e);}};if(c)for(let x=c.x0;x<=c.x1;x++)for(let y=c.y0;y<=c.y1;y++){const a=cellGrid.get(x+','+y);if(a)add(a);}add(bigBoxes);return out;};
 function claim(id){if(!idOK(id)||ids.has(id)||id.startsWith('edge_arrow_')||id.startsWith('scene_internal_'))throw Error('Duplicate ID or invalid/reserved ID: '+id);ids.add(id);}
 const report=(severity,code,id,message)=>diagnostics.push({severity,code,id,message});
 function render(n,parentMatrix=identity,prefix='',stack=[],parentStyle={},parentAlpha=1){
  if(++counts.nodes>(budget?.nodes??BASE_NODES))throw Error('Scene node limit exceeded');if(stack.length>32)throw Error('Nesting limit exceeded');if(!types.has(n.type))throw Error('Unknown node type: '+n.type);
  const id=n.id?prefix+n.id:null;if(n.id&&!idOK(n.id))throw Error('Invalid node ID');if(id)claim(id);
  const x=bounded(n.x,0,-1e6,1e6),y=bounded(n.y,0,-1e6,1e6),w=positive(n.width,1),h=positive(n.height,1),style={...parentStyle,...n.style};
  if(w>1e6||h>1e6)throw Error('Node dimension limit exceeded');
  const transform=affine(n.transform),matrix=multiply(parentMatrix,multiply([1,0,0,1,x,y],transform));if(matrix.some(v=>!Number.isFinite(v)||Math.abs(v)>1e9))throw Error('World transform limit exceeded');
  const b={...worldBox(matrix,0,0,w,h),matrix,localW:w,localH:h,obstacle:n.obstacle===true,ports:n.ports||{}};if(id)nodes.set(id,b);
  if(n.width!==undefined&&n.height!==undefined&&['rect','ellipse','image','polygon','op'].includes(n.type))indexBox([b.x,b.y,b.x+b.w,b.y+b.h],'solid');
  if(n.width!==undefined&&n.height!==undefined&&(b.x<0||b.y<0||b.x+b.w>W||b.y+b.h>H))report('warning','BOUNDS',id,'Declared bounds exceed canvas');
  const cap=style.lineCap??'round',join=style.lineJoin??'round';if(!['round','butt','square'].includes(cap)||!['round','miter','bevel'].includes(join))throw Error('Invalid stroke cap/join');
  const s=` fill="${esc(paint(style.fill??'none'))}" stroke="${esc(paint(style.stroke??'none'))}" stroke-width="${bounded(style.strokeWidth,1,0,1000)}" opacity="${bounded(style.opacity,1,0,1)}" fill-opacity="${bounded(style.fillOpacity,1,0,1)}" stroke-opacity="${bounded(style.strokeOpacity,1,0,1)}" stroke-linejoin="${join}" stroke-linecap="${cap}" stroke-miterlimit="${bounded(style.miterLimit,4,1,1000)}" stroke-dashoffset="${finite(style.dashOffset)}"${style.dash?` stroke-dasharray="${esc(style.dash.map(v=>positive(v)).join(' '))}"`:''}`;
  let body='';const local=`translate(${fmt(x)} ${fmt(y)})${n.transform?' matrix('+transform.join(' ')+')':''}`;
  for(const value of [style.fill,style.stroke])if(typeof value==='string'&&value.startsWith('url(#'))paintRefs.add(value.slice(5,-1));
  let clip='';if(n.clip){const c=n.clip,clipId='scene_internal_clip_'+counts.nodes;let shape;if(c.type==='rect')shape=`<rect x="${finite(c.x)}" y="${finite(c.y)}" width="${positive(c.width,w)}" height="${positive(c.height,h)}" rx="${bounded(c.radius,0,0,20000)}"/>`;else if(c.type==='path')shape=`<path d="${esc(pathData(c.d))}"/>`;else throw Error('Unknown clip type');defs.push(`<clipPath id="${clipId}" clipPathUnits="userSpaceOnUse">${shape}</clipPath>`);clip=` clip-path="url(#${clipId})"`;}
  if(n.effect!==undefined){
   const blur={f_blur11:5.5,f_blur12:6.5,f_blur14:8.5};
   if(!Object.hasOwn(blur,n.effect)&&n.effect!=='f_soft')throw Error('Unknown effect');
   if(vectorOnly)throw Error('Filter may rasterize during export in vector-only mode');
   const fx='scene_internal_fx_'+counts.nodes;
   defs.push(n.effect==='f_soft'?`<filter id="${fx}" x="-12%" y="-12%" width="124%" height="130%"><feDropShadow dx="0" dy="2.5" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.10"/></filter>`:`<filter id="${fx}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${blur[n.effect]}"/></filter>`);
   clip+=` filter="url(#${fx})"`;
  }
  let groupOpacity='';
  if(n.type==='group'||n.type==='instance'){
   const name=n.component;let children=n.children||[];if(n.type==='instance'){if(!Object.hasOwn(components,name))throw Error('Unknown component: '+name);if(stack.includes(name))throw Error('Recursive component: '+name);children=instantiate(components[name],n.params||{});}
   const layout=n.layout;let cursor=0;
   if(!Array.isArray(children))throw Error('Children must be an array');
   const placed=[];
   if(layout){
    if(children.some(c=>c.position))throw Error('Explicit position constraints conflict with automatic layout');
    const gap=bounded(layout.gap,12,0,20000), pad=bounded(layout.padding,0,0,20000), dir=layout.direction;
    if(!['row','column','grid','stack'].includes(dir))throw Error('Unknown layout direction');
    const widths=children.map(c=>positive(c.width)), heights=children.map(c=>positive(c.height));
    const cols=dir==='grid'?bounded(layout.columns,2,1,100):1;if(!Number.isInteger(cols))throw Error('Grid columns must be integer');
    const cw=[], rh=[];if(dir==='grid')children.forEach((c,i)=>{cw[i%cols]=Math.max(cw[i%cols]||0,widths[i]);rh[Math.floor(i/cols)]=Math.max(rh[Math.floor(i/cols)]||0,heights[i]);});
    const maxW=Math.max(0,...widths),maxH=Math.max(0,...heights),align=layout.align||'start';if(!['start','center','end'].includes(align))throw Error('Unknown layout alignment');
    const offset=(a,b)=>align==='center'?(a-b)/2:align==='end'?a-b:0;
    children.forEach((c,i)=>{let cx=pad,cy=pad;if(dir==='row'){cx+=cursor;cy+=offset(maxH,heights[i]);cursor+=widths[i]+gap;}else if(dir==='column'){cy+=cursor;cx+=offset(maxW,widths[i]);cursor+=heights[i]+gap;}else if(dir==='stack'){cx+=i*finite(layout.dx,8);cy+=i*finite(layout.dy,8);}else{cx+=cw.slice(0,i%cols).reduce((a,b)=>a+b+gap,0)+offset(cw[i%cols],widths[i]);cy+=rh.slice(0,Math.floor(i/cols)).reduce((a,b)=>a+b+gap,0)+offset(rh[Math.floor(i/cols)],heights[i]);}placed.push({...c,x:cx,y:cy});});
   }else placed.push(...resolvePositions(children));
   const childStyle={...style};delete childStyle.opacity;groupOpacity=` opacity="${bounded(style.opacity,1,0,1)}"`;
   for(const c of placed)body+=render(c,matrix,id?id+'.':prefix,[...stack,name??'group'],childStyle,parentAlpha*bounded(style.opacity,1,0,1));
  }else if(n.type==='rect')body=`<rect width="${w}" height="${h}" rx="${bounded(n.radius,0,0,20000)}"${s}/>`;
  else if(n.type==='ellipse')body=`<ellipse cx="${w/2}" cy="${h/2}" rx="${w/2}" ry="${h/2}"${s}/>`;
  else if(n.type==='op'){const sw=bounded(style.strokeWidth,1,0,1000),sym=String(n.sym??n.symbol??'plus').trim();const rx=w/2,ry=h/2,cx=rx,cy=ry,inner=Math.max(0,Math.min(rx,ry)-sw/2);const col=paint(style.color??style.stroke??'#052434'),symSw=positive(style.symbolWidth,sw||1);const kind=/^(plus|\+|⊕)$/.test(sym)?'plus':/^(mul|times|cross|×|⊗)$/.test(sym)?'mul':/^(dot|cdot|·|⊙)$/.test(sym)?'dot':null;let mark='';if(kind==='plus'){const a=inner;mark=`<path d="M${fmt(cx-a)} ${fmt(cy)}H${fmt(cx+a)}M${fmt(cx)} ${fmt(cy-a)}V${fmt(cy+a)}" fill="none" stroke="${esc(col)}" stroke-width="${symSw}" stroke-linecap="butt"/>`;}else if(kind==='mul'){const a=inner/Math.SQRT2;mark=`<path d="M${fmt(cx-a)} ${fmt(cy-a)}L${fmt(cx+a)} ${fmt(cy+a)}M${fmt(cx+a)} ${fmt(cy-a)}L${fmt(cx-a)} ${fmt(cy+a)}" fill="none" stroke="${esc(col)}" stroke-width="${symSw}" stroke-linecap="butt"/>`;}else if(kind==='dot'){mark=`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(inner*0.42)}" fill="${esc(col)}"/>`;}else{const scale=bounded(style.symbolScale,0.55,0.05,1),target=2*inner*scale;if(sym.startsWith('\\')){const o=n.outline;if(!o||o.expression!==sym)throw Error('Missing or stale operator symbol outline: run scripts/prepare_math.py');const b=outlineBounds(pathData(o.d)),k=target/Math.max(b.w,b.h,1e-6);mark=`<path d="${esc(o.d)}" fill="${esc(col)}" transform="translate(${fmt(cx-k*(b.x+b.w/2))} ${fmt(cy-k*(b.y+b.h/2))}) scale(${fmt(k)})"/>`;}else{const tall=/[A-Z0-9()[\]{}+\-=×÷±ΣΔΩΦΠΛΘΞΨ√∫]/.test(sym),glyphH=tall?0.72:0.48;let fs=positive(style.fontSize,target/glyphH);if(sym.length>1){const tw=textWidth(sym,fs);if(tw>target)fs*=target/tw;}const inkH=fs*glyphH;mark=`<text x="${fmt(cx)}" y="${fmt(cy+inkH/2)}" text-anchor="middle" font-family="${esc(fontStack(style.fontFamily))}" font-size="${fmt(fs)}" font-weight="${esc(style.fontWeight||'normal')}" fill="${esc(col)}">${esc(sym)}</text>`;}}body=`<ellipse cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(rx)}" ry="${fmt(ry)}"${s}/>${mark}`;}
  else if(n.type==='line')body=`<line x1="0" y1="0" x2="${finite(n.x2)}" y2="${finite(n.y2)}"${s}/>`;
  else if(n.type==='arrow'){const x2=finite(n.x2),y2=finite(n.y2),len=Math.hypot(x2,y2),hw=positive(style.headWidth,15),hl=Math.min(len,positive(style.headLength,14));const ux=len?x2/len:1,uy=len?y2/len:0,bx=x2-ux*hl,by=y2-uy*hl,px=-uy*hw/2,py=ux*hw/2;const headFill=paint(style.fill??style.stroke??'#000000');body=`<line x1="0" y1="0" x2="${fmt(bx+ux*0.5)}" y2="${fmt(by+uy*0.5)}"${s}/><polygon points="${fmt(x2)},${fmt(y2)} ${fmt(bx+px)},${fmt(by+py)} ${fmt(bx-px)},${fmt(by-py)}" fill="${esc(headFill)}" stroke="none"/>`;}
  else if(n.type==='path'){let d;if(Array.isArray(n.d)){if(!n.d.length||n.d.length>8||n.d.some(p=>typeof p!=='string'||!p.startsWith('M')))throw Error('Invalid compound path');d=n.d.map(p=>pathData(p)).join(' ');}else d=pathData(n.d);body=`<path d="${esc(d)}"${s} fill-rule="${n.fillRule==='evenodd'?'evenodd':'nonzero'}"/>`;}
  else if(n.type==='polygon'||n.type==='polyline'){if(!Array.isArray(n.points)||n.points.length<(n.type==='polygon'?3:2)||n.points.length>LIMITS.points||n.points.some(p=>!Array.isArray(p)||p.length!==2))throw Error('Invalid points');body=`<${n.type} points="${n.points.map(p=>`${finite(p[0])},${finite(p[1])}`).join(' ')}"${s}/>`;}
  else if(n.type==='text'){const size=positive(style.fontSize,14),align=style.align||'start',leading=positive(style.lineHeight,size*1.25);if(!['start','middle','end'].includes(align))throw Error('Invalid text alignment');const value=String(n.text??''),lines=value.split('\n');let tspans;if(n.runs!==undefined){
   if(!Array.isArray(n.runs)||n.glyphPositions||n.runs.length>2000||n.runs.map(r=>r.text).join('')!==value)throw Error('Invalid or stale text runs');
   tspans=n.runs.map(r=>{if(typeof r.text!=='string')throw Error('Invalid run');const pos=r.x===undefined?'':` x="${finite(r.x)}" y="${finite(r.y)}"`;const ink=r.fill===undefined?'':` fill="${esc(paint(r.fill))}"`;return `<tspan${pos}${ink}${r.italic?' font-style="italic"':''}>${esc(r.text)}</tspan>`;}).join('');
  }else if(n.glyphPositions!==undefined){if(lines.length!==1||!Array.isArray(n.glyphPositions)||n.glyphPositions.length!==[...value].length||n.glyphPositions.length>LIMITS.points||n.glyphPositions.some(p=>!Array.isArray(p)||p.length!==2))throw Error('Invalid glyph positions');const xs=n.glyphPositions.map(p=>finite(p[0])).join(' '),ys=n.glyphPositions.map(p=>finite(p[1])).join(' ');tspans=`<tspan x="${xs}" y="${ys}">${esc(value)}</tspan>`;}else tspans=lines.map((l,i)=>`<tspan x="0" y="${i*leading}">${esc(l)}</tspan>`).join('');const tw=Math.max(1,...lines.map(l=>textWidth(l,size))),left=align==='middle'?-tw/2:align==='end'?-tw:0;{const tb=worldBox(matrix,left,-size,tw,size+(lines.length-1)*leading+size*0.25);indexBox([tb.x,tb.y,tb.x+tb.w,tb.y+tb.h],'text');}body=`<text font-family="${esc(fontStack(style.fontFamily))}" font-size="${size}" font-weight="${esc(style.fontWeight||'normal')}" text-anchor="${align}" fill="${esc(paint(style.fill??'#172033'))}" opacity="${bounded(style.opacity,1,0,1)}" font-style="${style.fontStyle==='italic'?'italic':'normal'}" letter-spacing="${bounded(style.letterSpacing,0,-100,100)}"${textStroke(style)} ${n.underline?'text-decoration="underline" ':''}xml:space="preserve">${tspans}</text>`;if(size*Math.hypot(matrix[2],matrix[3])*504/W<5)report('warning','FONT_SMALL',id,'Estimated double-column font below 5pt');}
  else if(n.type==='math'){const o=n.outline,size=positive(n.fontSize,16);if(!o||o.expression!==n.expression||o.fontSize!==size)throw Error('Missing or stale formula outline: run scripts/prepare_math.py');if(typeof n.expression!=='string'||n.expression.length>512)throw Error('Invalid formula expression');const align=style.align||'start';if(!['start','middle','end'].includes(align))throw Error('Invalid formula alignment');const advance=positive(o.advance),ascent=bounded(o.ascent,0,0,10000),descent=bounded(o.descent,0,0,10000);const dx=align==='middle'?-advance/2:align==='end'?-advance:0;body=`<g role="img" aria-label="${esc(n.expression)}" data-math="1" data-size="${size}" data-align="${align}" transform="translate(${dx} 0)"><title>${esc(n.expression)}</title><path d="${esc(pathData(o.d))}" fill="${esc(paint(style.fill??'#172033'))}" opacity="${bounded(style.opacity,1,0,1)}"/></g>`;if(size*Math.hypot(matrix[2],matrix[3])*504/W<5)report('warning','FONT_SMALL',id,'Estimated double-column font below 5pt');const mb=worldBox(matrix,dx,-ascent,advance,ascent+descent);indexBox([mb.x,mb.y,mb.x+mb.w,mb.y+mb.h],'text');if(mb.x<0||mb.y<0||mb.x+mb.w>W||mb.y+mb.h>H)report('warning','MATH_BOUNDS',id,'Formula exceeds canvas');}
  else if(n.type==='image'){counts.images++;if(vectorOnly)throw Error('Image forbidden in vector-only mode');if(!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(n.href||''))throw Error('Only embedded raster images are allowed');const data=n.href.split(',')[1];if(data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('Malformed image base64');const sig=atob(data.slice(0,16));const valid=n.href.startsWith('data:image/png')?sig.startsWith('\x89PNG\r\n\x1a\n'):n.href.startsWith('data:image/jpeg')?sig.startsWith('\xff\xd8\xff'):sig.startsWith('RIFF')&&sig.slice(8,12)==='WEBP';if(!valid)throw Error('Image content does not match MIME type');body=`<image width="${w}" height="${h}" href="${esc(n.href)}" preserveAspectRatio="xMidYMid meet" opacity="${bounded(style.opacity,1,0,1)}"/>`;}
  if(drawnAtoms&&n.type!=='group'&&n.type!=='instance'){
   drawnAtoms.push({id:id||null,type:n.type,matrix:[...matrix],w,h,text:n.text??null,src:n.href??null,group:prefix?prefix.replace(/\.$/,''):null,geometry:n.d!==undefined?{d:Array.isArray(n.d)?n.d.join(' '):n.d}:n.points!==undefined?{points:n.points}:n.type==='line'?{x2:n.x2,y2:n.y2}:null,outline:n.outline??null,
    style:{...style},alpha:parentAlpha*bounded(style.opacity,1,0,1)*bounded(style.fillOpacity,1,0,1)});
  }
  outputChars+=n.type==='group'||n.type==='instance'?512:body.length+512;if(outputChars>(budget?.outputChars??LIMITS.outputChars))throw Error('Scene output size limit exceeded');
  return `<g${id?` id="${esc(id)}"`:''} transform="${local}"${clip}${groupOpacity}>${body}</g>`;
 }
 const gradientIds=new Set();
 const solid=v=>{if(typeof v!=='string'||/^url/i.test(v))throw Error('Expected solid paint');return esc(paint(v));};
 if(scene.patterns!==undefined&&(!Array.isArray(scene.patterns)||scene.patterns.length>128))throw Error('Pattern limit');
 for(const p of scene.patterns||[]){
  claim(p.id);gradientIds.add(p.id);
  const step=bounded(p.spacing,8,1,512),ink=solid(p.color??'#334155'),weight=bounded(p.weight,1,.1,step/2),angle=bounded(p.angle,0,-360,360);
  const ground=p.background?`<rect width="${step}" height="${step}" fill="${solid(p.background)}"/>`:'';
  let mark;
  if(p.type==='dots')mark=`<circle cx="${step/2}" cy="${step/2}" r="${weight}" fill="${ink}"/>`;
  else if(['hatch','grid'].includes(p.type))mark=`<path d="M0 ${step/2}H${step}${p.type==='grid'?` M${step/2} 0V${step}`:''}" stroke="${ink}" stroke-width="${weight}" fill="none"/>`;
  else throw Error('Unknown pattern type');
  defs.push(`<pattern id="${esc(p.id)}" patternUnits="userSpaceOnUse" width="${step}" height="${step}" patternTransform="rotate(${angle})">${ground}${mark}</pattern>`);
 }
 for(const g of scene.gradients||[]){claim(g.id);gradientIds.add(g.id);if(!Array.isArray(g.stops)||g.stops.length<2||g.stops.length>256)throw Error('Invalid gradient stops');let previous=-1;const stops=g.stops.map(s=>{const offset=bounded(s.offset,0,0,1);if(offset<previous)throw Error('Gradient stops must be ordered');previous=offset;const color=paint(s.color);if(color.startsWith('url('))throw Error('Gradient stop must be a color');return `<stop offset="${offset}" stop-color="${esc(color)}" stop-opacity="${bounded(s.opacity,1,0,1)}"/>`;}).join('');
  if(g.type==='radial')defs.push(`<radialGradient id="${esc(g.id)}" cx="${finite(g.cx,.5)}" cy="${finite(g.cy,.5)}" r="${positive(g.r,.5)}" fx="${finite(g.fx,g.cx??.5)}" fy="${finite(g.fy,g.cy??.5)}">${stops}</radialGradient>`);
  else if(g.type===undefined||g.type==='linear')defs.push(`<linearGradient id="${esc(g.id)}" x1="${finite(g.x1,0)}" y1="${finite(g.y1,0)}" x2="${finite(g.x2,1)}" y2="${finite(g.y2,0)}">${stops}</linearGradient>`);else throw Error('Unknown gradient type');
 }
 if(!Array.isArray(scene.nodes)||!Array.isArray(scene.edges||[]))throw Error('Nodes and edges must be arrays');
 const roots=resolvePositions(scene.nodes);
 // Explicit, bounded top-level constraint set. Leave intentionally layered artwork alone.
 if(scene.avoidOverlap!==undefined){
  const cfg=scene.avoidOverlap,keys=cfg?.nodes;
  if(!Array.isArray(keys)||keys.length<2||keys.length>128||new Set(keys).size!==keys.length)throw Error('Invalid collision constraint');
  const gap=bounded(cfg.gap,6,0,512),placed=[];
  const members=keys.map(id=>{
   const n=roots.find(x=>x.id===id);
   if(!n||!id||n.position||n.transform||n.layout||n.glyphPositions||n.runs)throw Error('Unsupported collision participant: '+id);
   if(roots.some(x=>[x.position?.x?.of,x.position?.y?.of].includes(id)))throw Error('Collision participant has position dependents');
   let w=n.width,h=n.height,dx=0,dy=0;
   if(n.type==='text'){
    const st=n.style||{},size=positive(st.fontSize,14),lines=String(n.text??'').split('\n');
    w=Math.max(1,...lines.map(line=>Array.from(line).reduce((sum,c)=>sum+size*(/^[a-z0-9 ]$/.test(c)?.68:1.08)+Math.max(0,finite(st.letterSpacing)),0)));
    h=1.3*size+(lines.length-1)*positive(st.lineHeight,size*1.25);dy=-size;dx=st.align==='middle'?-w/2:st.align==='end'?-w:0;
   }else if(!['rect','group','ellipse','image'].includes(n.type)||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('Collision constraint requires explicit bounds');
   return {n,w,h,dx,dy,x:finite(n.x)+dx,y:finite(n.y)+dy};
  });
  for(const box of members){
   const {n,w,h,dx,dy,x,y}=box;
   const left=Math.max(0,Math.min(W-w,x));let top=Math.max(0,y);
   for(const other of placed.slice().sort((a,b)=>a.y-b.y)){
    if(left<other.x+other.w+gap&&left+w+gap>other.x&&top<other.y+other.h+gap&&top+h+gap>other.y)top=other.y+other.h+gap;
   }
   if(top+h>H||w>W)throw Error('Collision constraints exceed canvas: '+n.id);
   n.x=left-dx;n.y=top-dy;placed.push({x:left,y:top,w,h});
  }
 }
 for(const n of roots)fragments.push(render(n));
 const edges=[];
 function port(ref){const box=nodes.get(ref.node);if(!box)throw Error('Unknown endpoint '+ref.node);const defaults={left:[0,.5],right:[1,.5],top:[.5,0],bottom:[.5,1],center:[.5,.5]};const name=ref.port||'center', p=Object.hasOwn(box.ports,name)?box.ports[name]:Object.hasOwn(defaults,name)?defaults[name]:null;if(!Array.isArray(p)||p.length!==2)throw Error('Unknown or invalid port '+name);const px=bounded(p[0],0,0,1),py=bounded(p[1],0,0,1);const normal=px===0?[-1,0]:px===1?[1,0]:py===0?[0,-1]:py===1?[0,1]:[0,0];const m=box.matrix,det=m[0]*m[3]-m[1]*m[2];const nx=(m[3]*normal[0]-m[1]*normal[1])/det,ny=(-m[2]*normal[0]+m[0]*normal[1])/det;const direction=nx===0&&ny===0?[0,0]:Math.abs(nx)>=Math.abs(ny)?[Math.sign(nx),0]:[0,Math.sign(ny)];return {point:applyMatrix(m,px*box.localW,py*box.localH),direction,box};}
 // A bus is a shared trunk: every edge in the group leaves its port, runs to one common line
 // between the two sides, travels along it, and branches off to its own target. When the trunk or
 // a branch would cross an obstacle the group falls back to independent orthogonal routing.
 const busCache=new Map();
 function busTrunk(busId){
  if(busCache.has(busId))return busCache.get(busId);
  let trunk=null;
  try{
   const members=(scene.edges||[]).filter(x=>x.route==='bus'&&x.bus===busId&&!x.points);
   const pad=Math.max(8,...members.map(m=>bounded(m.clearance,8,0,1000)));
   const info=members.map(m=>{const f=port(m.from),t=port(m.to),a=f.point,b=t.point;return {m,f,t,a,b,as:stub(a,f.direction,f.box,pad),bs:stub(b,t.direction,t.box,pad)};});
   const horiz=info.length>0&&info.every(x=>x.f.direction[0]!==0&&x.t.direction[0]!==0),vert=info.length>0&&info.every(x=>x.f.direction[1]!==0&&x.t.direction[1]!==0);
   if(horiz||vert){
    const axis=horiz?'x':'y',maxA=Math.max(...info.map(x=>x.as[axis])),minB=Math.min(...info.map(x=>x.bs[axis]));
    if(maxA<minB){
     const at=(maxA+minB)/2,ends=new Set();for(const x of info){ends.add(x.m.from.node);ends.add(x.m.to.node);}
     const excluded=id=>[...ends].some(e=>e===id||e.startsWith(id+'.')||id.startsWith(e+'.'));
     const obs=[...nodes].filter(([id,v])=>v.obstacle&&!excluded(id)).map(([,v])=>inflate(v,pad));
     const ok=info.every(x=>{
      const p1=axis==='x'?pt(x.as.x,at):pt(at,x.as.y),p2=axis==='x'?pt(x.bs.x,at):pt(at,x.bs.y);
      return segmentClear(x.a,x.as,obs)&&segmentClear(x.bs,x.b,obs)&&segmentClear(x.as,p1,obs)&&segmentClear(p2,x.bs,obs)&&segmentClear(p1,p2,obs);
     });
     if(ok)trunk={axis,at};
    }
   }
  }catch(err){trunk=null;}
  busCache.set(busId,trunk);return trunk;
 }
 for(const e of scene.edges||[]){
  counts.edges++;if(e.id)claim(e.id);if(counts.edges>5000)throw Error('Edge limit exceeded');
  const from=port(e.from),to=port(e.to),a=from.point,b=to.point,color=paint(e.style?.stroke||'#475569'),sw=positive(e.style?.strokeWidth,1.5),pad=bounded(e.clearance,8,0,1000);
  const excluded=id=>id===e.from.node||id===e.to.node||e.from.node.startsWith(id+'.')||e.to.node.startsWith(id+'.');
  const obs=[...nodes].filter(([id,v])=>v.obstacle&&!excluded(id)).map(([,v])=>inflate(v,pad));
  let points,labelHint,shared=new Set();
  try{
   if(e.route!==undefined&&!['straight','orthogonal','bus'].includes(e.route))throw Error('Unknown edge routing mode');
   if(e.labelPosition!==undefined){if(typeof e.labelPosition!=='number'||!Number.isFinite(e.labelPosition)||e.labelPosition<0||e.labelPosition>1)throw Error('Invalid label position');labelHint=e.labelPosition;}
   if(e.points){if(!Array.isArray(e.points)||e.points.length>LIMITS.points||e.points.some(p=>!Array.isArray(p)||p.length!==2))throw Error('Invalid edge points');points=[a,...e.points.map(p=>pt(finite(p[0]),finite(p[1]))),b];}
   else if(e.route==='straight')points=[a,b];
   else{
    // Exit/enter an explicit boundary port normally instead of following the node border.
    const as=stub(a,from.direction,from.box,pad),bs=stub(b,to.direction,to.box,pad);
    if(e.route==='bus'&&(typeof e.bus!=='string'||!/^[A-Za-z_][\w.-]{0,63}$/.test(e.bus)))throw Error('Bus edges require a bus id');
    const trunk=e.route==='bus'?busTrunk(e.bus):null;
    if(trunk){
     const mid=trunk.axis==='x'?[pt(trunk.at,as.y),pt(trunk.at,bs.y)]:[pt(as.x,trunk.at),pt(bs.x,trunk.at)];
     const raw=[a,as,mid[0],mid[1],bs,b];points=raw.filter((p,i)=>i===0||p.x!==raw[i-1].x||p.y!==raw[i-1].y);
     for(let i=1;i<points.length;i++)if(trunk.axis==='x'?points[i-1].x===trunk.at&&points[i].x===trunk.at:points[i-1].y===trunk.at&&points[i].y===trunk.at)shared.add(i-1);
    }else{
     if(!segmentClear(a,as,obs)||!segmentClear(bs,b,obs))throw Error('Port stub crosses obstacle');
     const all=[...obs];if(from.direction.some(Boolean))all.push(inflate(from.box,pad));if(to.direction.some(Boolean)&&from.box!==to.box)all.push(inflate(to.box,pad));
     routeWork+=(2+2*all.length)**2*Math.max(1,all.length);if(routeWork>LIMITS.routeWork)throw Error('Cumulative routing complexity limit exceeded');
     points=[a,...routeOrthogonal(as,bs,all,{bounds:{x:0,y:0,w:W,h:H}}),b];
     points=points.filter((p,i)=>i===0||p.x!==points[i-1].x||p.y!==points[i-1].y);
    }
   }
  }catch(err){report('error','ROUTE',e.id,err.message);continue;}
  if(points.some(p=>p.x<0||p.x>W||p.y<0||p.y>H))report('warning','EDGE_BOUNDS',e.id,'Connector extends beyond canvas');
  if(e.style?.stroke?.startsWith('url(#'))paintRefs.add(e.style.stroke.slice(5,-1));
  const marker=`edge_arrow_${counts.edges}`;
  defs.push(`<marker id="${marker}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="${esc(color)}"/></marker>`);
  edges.push(`<polyline${e.id?` id="${esc(e.id)}"`:''} points="${points.map(p=>`${fmt(p.x)},${fmt(p.y)}`).join(' ')}" fill="none" stroke="${esc(color)}" stroke-width="${sw}" stroke-linejoin="round"${e.style?.dash?` stroke-dasharray="${e.style.dash.map(v=>positive(v)).join(' ')}"`:''}${e.arrow===false?'':` marker-end="url(#${marker})"`}${e.arrow==='both'?` marker-start="url(#${marker})"`:''}/>`);
  let labelAt=null;
  if(e.label){
   // The midpoint of the longest segment stays the default; a label only slides along its own
   // route when that spot would cover text, another label or a solid shape, and never onto a
   // shared bus trunk.
   const text=String(e.label),size=12,w=textWidth(text,size),segs=[];let total=0;
   for(let i=1;i<points.length;i++){const len=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);if(len>0){segs.push({a:points[i-1],b:points[i],len,shared:shared.has(i-1)});total+=len;}}
   const at=t=>{let d=t*total;for(let i=0;i<segs.length;i++){const s=segs[i];if(d<=s.len||i===segs.length-1){const f=s.len?Math.min(1,d/s.len):0;return {p:pt(s.a.x+(s.b.x-s.a.x)*f,s.a.y+(s.b.y-s.a.y)*f),shared:s.shared};}d-=s.len;}return {p:points[0],shared:false};};
   const cands=[];
   if(labelHint!==undefined)cands.push(at(labelHint));
   else if(segs.length){let best=segs[0];for(const s of segs)if(s.len>best.len)best=s;cands.push({p:pt((best.a.x+best.b.x)/2,(best.a.y+best.b.y)/2),shared:best.shared});for(const t of [0.5,0.4,0.6,0.3,0.7,0.2,0.8,0.1,0.9])cands.push(at(t));}
   else cands.push({p:points[0],shared:false});
   const boxOf=p=>[p.x-w/2,p.y-6-size,p.x+w/2,p.y-6+size*0.25];
   const score=c=>{const box=boxOf(c.p);let s=c.shared?1000:0;for(const e of nearby(box)){if(e.kind==='edge'){if(segHitBox(e.seg.a,e.seg.b,box))s+=5;}else if(boxHit(box,e.box))s+=e.kind==='solid'?20:100;}return s;};
   let pick=cands[0],bestScore=score(pick);
   for(const c of cands.slice(1)){const s=score(c);if(s<bestScore){bestScore=s;pick=c;}}
   labelAt=pick.p;indexBox(boxOf(pick.p),'label');
   edges.push(`<text x="${pick.p.x}" y="${pick.p.y-6}" text-anchor="middle" font-size="12" fill="${esc(color)}" stroke="#ffffff" stroke-width="3" paint-order="stroke">${esc(text)}</text>`);
  }
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];indexBox([Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y)],'edge',{a,b});}
  if(drawnEdges)drawnEdges.push({id:e.id||null,points:points.map(p=>[p.x,p.y]),label:e.label?{text:String(e.label),x:labelAt.x,y:labelAt.y-6,size:12}:null,style:{stroke:color,strokeWidth:sw},arrow:e.arrow===undefined?true:e.arrow});
  outputChars+=edges.at(-1).length+points.length*40+512;if(outputChars>LIMITS.outputChars)throw Error('Scene output size limit exceeded');
 }

 for(const ref of paintRefs)if(!gradientIds.has(ref))throw Error('Unknown paint reference: '+ref);
 if(typeof scene.canvas?.background==='string'&&scene.canvas.background.startsWith('url(#')&&!gradientIds.has(scene.canvas.background.slice(5,-1)))throw Error('Unknown canvas paint reference');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs.join('')}</defs><rect width="${W}" height="${H}" fill="${esc(paint(scene.canvas?.background||'#ffffff'))}"/>${fragments.join('')}<g id="scene_edges">${edges.join('')}</g></svg>`;if(svg.length>(budget?.outputChars??LIMITS.outputChars))throw Error('Scene output size limit exceeded');return audit?{svg,diagnostics,counts,atoms:drawnAtoms,edges:drawnEdges}:{svg,diagnostics,counts};
}
