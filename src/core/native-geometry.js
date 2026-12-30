// Internal geometry adapter for fragments emitted by Semagram, not an SVG importer.
function nativePath(d) {
  const tokens = String(d).match(/[a-z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi) || [];
  let i=0, cmd='', x=0,y=0, sx=0,sy=0, ctrl=null;
  const result=[];
  function read() {
    const v=Number(tokens[i++]);
    if (!Number.isFinite(v)) throw Error('invalid path coordinate');
    return v;
  }
  function put(op,...pts) {
    result.push([op,pts]);
    if (pts.length) [x,y]=pts.at(-1);
  }
  // Endpoint-to-center arc conversion, with at most 90 degrees per cubic.
  function arc(rx,ry,deg,large,sweep,[u,v]) {
    rx=Math.abs(rx); ry=Math.abs(ry);
    if (x===u && y===v) return;
    if (!rx || !ry) return put('lnTo',[u,v]);
    const phi=deg*Math.PI/180, c=Math.cos(phi), s=Math.sin(phi);
    const dx=(x-u)/2,dy=(y-v)/2;
    const ax=(c*dx+s*dy)/rx,ay=(-s*dx+c*dy)/ry;
    const r=Math.max(1,Math.hypot(ax,ay));
    const a=ax/r,b=ay/r, k=(large===sweep?-1:1)*Math.sqrt(Math.max(0,1/(a*a+b*b)-1));
    const h=k*b,j=-k*a;
    const tx=t=>r*rx*(t+h),ty=t=>r*ry*(t+j);
    const mx=(x+u)/2,my=(y+v)/2;
    const map=(X,Y)=>[mx+c*tx(X)-s*ty(Y),my+s*tx(X)+c*ty(Y)];
    let start=Math.atan2(b-j,a-h), delta=Math.atan2(-b-j,-a-h)-start;
    if (sweep && delta<0) delta+=2*Math.PI;
    if (!sweep && delta>0) delta-=2*Math.PI;
    const count=Math.max(1,Math.ceil(Math.abs(delta)/(Math.PI/2))),step=delta/count,f=4/3*Math.tan(step/4);
    for (let n=0;n<count;n++) {
      const end=start+step, A=Math.cos(start),B=Math.sin(start),C=Math.cos(end),D=Math.sin(end);
      put('cubicBezTo',map(A-f*B,B+f*A),map(C+f*D,D-f*C),n===count-1?[u,v]:map(C,D));
      start=end;
    }
  }
  while (i<tokens.length) {
    if (/^[a-z]$/i.test(tokens[i])) cmd=tokens[i++];
    const op=cmd.toUpperCase(),rel=cmd!==op, X=rel?x:0,Y=rel?y:0;
    const point=()=>[X+read(),Y+read()];
    const mirror=kind=>ctrl?.kind===kind?[2*x-ctrl.p[0],2*y-ctrl.p[1]]:[x,y];
    let next=null;
    switch(op) {
      case 'M': put('moveTo',point());sx=x;sy=y;cmd=rel?'l':'L';break;
      case 'L': put('lnTo',point());break;
      case 'H': put('lnTo',[X+read(),y]);break;
      case 'V': put('lnTo',[x,Y+read()]);break;
      case 'C': case 'S': {
        const p=op==='S'?mirror('C'):point(),q=point();
        put('cubicBezTo',p,q,point());next={kind:'C',p:q};break;
      }
      case 'Q': case 'T': {
        const p=op==='T'?mirror('Q'):point();put('quadBezTo',p,point());next={kind:'Q',p};break;
      }
      case 'A': arc(read(),read(),read(),read(),read(),point());break;
      case 'Z': put('close');x=sx;y=sy;cmd='';break;
      default: throw Error('unsupported path command '+cmd);
    }
    ctrl=next;
  }
  return result;
}

function nativeFragments(markup) {
  const attrs=s=>Object.fromEntries([...s.matchAll(/([\w-]+)=(["'])(.*?)\2/g)].map(m=>[m[1],m[3]]));
  markup=markup.replace(/<text\b([^>]*)>([\s\S]*?)<\/text>/g,(raw,attr,body)=>{
    if (!body.includes('<tspan')) return raw;
    if (!body.startsWith('<tspan x=')) return `<text${attr}>${body.replace(/<\/?tspan[^>]*>/g,'')}</text>`;
    return [...body.matchAll(/<tspan (x="[^"]+" y="[^"]+")>([\s\S]*?)(?=<tspan x=|$)/g)].map(m=>`<text${attr} ${m[1]}>${m[2].replace(/<\/?tspan[^>]*>/g,'')}</text>`).join('');
  });
  if (/<(?!\/?(?:g|path|rect|polygon|polyline|line|circle|ellipse|text|image)\b)/.test(markup)) throw Error('unsupported fragment element');
  const stack=[{x:0,y:0,k:1}], parts=[];
  for (const m of markup.matchAll(/<(\/g|g|path|rect|polygon|polyline|line|circle|ellipse|text|image)\b([^>]*)>([^<]*)/g)) {
    const tag=m[1],a=attrs(m[2]),parent=stack.at(-1);
    if (tag==='/g') {stack.pop();continue;}
    const nums=(a.transform||'').match(/-?[\d.]+(?:e[-+]?\d+)?/gi)?.map(Number)||[];
    if (tag==='g') {
      if (a.transform && !a.transform.startsWith('translate')) throw Error('unsupported transform '+a.transform);
      const ky=parent.ky??parent.k;
      stack.push({x:parent.x+(nums[0]||0)*parent.k,y:parent.y+(nums[1]||0)*ky,k:parent.k*(nums[2]??1),ky:ky*(nums[3]??nums[2]??1)});
      continue;
    }
    const {x,y,k,ky=k}=parent;
    const point=(u,v)=>[x+k*u,y+ky*v];
    let d=a.d;
    if (tag==='line') d=`M${a.x1} ${a.y1} L${a.x2} ${a.y2}`;
    if (tag==='polygon'||tag==='polyline') d='M'+a.points+(tag==='polygon'?'Z':'');
    const part={tag,a,k,rotation:a.transform?.startsWith('rotate')?nums[0]:0};
    if (d) part.commands=nativePath(d).map(([op,pts])=>[op,pts.map(p=>point(...p))]);
    else if (tag==='circle'||tag==='ellipse') {
      const rx=+(a.r??a.rx),ry=+(a.r??a.ry);
      part.box=[...point(+a.cx-rx,+a.cy-ry),2*k*rx,2*ky*ry];
    } else if (tag==='rect') part.box=[...point(+a.x||0,+a.y||0),k*a.width,ky*a.height];
    else if (tag==='image') part.image={x:x+k*(+a.x||0),y:y+ky*(+a.y||0),w:k*(+a.width||0),h:ky*(+a.height||0),href:a.href||a['xlink:href']};
    else if (tag==='text') {
      part.text=m[3].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
      if (a.transform?.startsWith('translate')) {
        part.origin=point(nums[0],nums[1]);
        part.rotation=nums[2]||0;
      } else part.origin=point(+a.x||0,+a.y||0);
    } else throw Error('empty path');
    parts.push(part);
  }
  return parts;
}
