#!/usr/bin/env python3
"""Strict editable SVG subset importer; rejects unsupported semantics rather than flattening.
Supports vector shapes, nested transforms, simple text, object-bounding-box gradients.
No CSS stylesheets, use, external resources, images, markers, filters, masks or clipping yet.
"""
import argparse, json, math, pathlib, re, subprocess, tempfile, os, sys
from defusedxml import ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1]
NUM=r'[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?'
SVG='http://www.w3.org/2000/svg'
IDENT=[1,0,0,1,0,0]
def tag(e):
    if not e.tag.startswith('{'+SVG+'}'):raise ValueError('Non-SVG namespace')
    return e.tag.split('}',1)[1]
def number(s):
    if not re.fullmatch(NUM,str(s).strip()):raise ValueError('Unsupported numeric value '+str(s))
    n=float(s)
    if not math.isfinite(n) or abs(n)>1e6:raise ValueError('SVG numeric limit')
    return n
def nums(s):
    if re.sub(NUM,'',s).strip(' ,\t\n\r'):raise ValueError('Invalid number list')
    return [number(v) for v in re.findall(NUM,s)]
def mul(m,n):return [m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]]
def matrix(s):
    m=IDENT[:];pos=0
    for a in re.finditer(r'([A-Za-z]+)\s*\(([^()]*)\)',s):
        if s[pos:a.start()].strip(' ,\t\r\n'):raise ValueError('Invalid transform')
        name=a[1];v=nums(a[2]);pos=a.end();n=len(v)
        if name=='matrix' and n==6:t=v
        elif name=='translate' and n in (1,2):t=[1,0,0,1,v[0],v[1] if n==2 else 0]
        elif name=='scale' and n in (1,2):t=[v[0],0,0,v[-1],0,0]
        elif name=='rotate' and n in (1,3):
            r=math.radians(v[0]);c=math.cos(r);d=math.sin(r);t=[c,d,-d,c,0,0]
            if n==3:t=mul(mul([1,0,0,1,v[1],v[2]],t),[1,0,0,1,-v[1],-v[2]])
        elif name in ('skewX','skewY') and n==1:
            k=math.tan(math.radians(v[0]));t=[1,0,k,1,0,0] if name=='skewX' else [1,k,0,1,0,0]
        else:raise ValueError('Unsupported transform '+name)
        m=mul(m,t)
    if s[pos:].strip(' ,\t\r\n'):raise ValueError('Invalid transform suffix')
    return [round(v,10) for v in m]
STYLES={'fill':'fill','stroke':'stroke','stroke-width':'strokeWidth','opacity':'opacity','fill-opacity':'fillOpacity','stroke-opacity':'strokeOpacity','stroke-linejoin':'lineJoin','stroke-linecap':'lineCap','stroke-miterlimit':'miterLimit','stroke-dashoffset':'dashOffset','stroke-dasharray':'dash','font-family':'fontFamily','font-size':'fontSize','font-weight':'fontWeight','font-style':'fontStyle','text-anchor':'align','letter-spacing':'letterSpacing'}
NUMST={'strokeWidth','opacity','fillOpacity','strokeOpacity','miterLimit','dashOffset','fontSize','letterSpacing'}
BASE={'id','transform','style','fill-rule'}|set(STYLES)
def attrs(e,allowed):
    unknown=set(e.attrib)-allowed
    if unknown:raise ValueError(f'Unsupported {tag(e)} attribute: {sorted(unknown)}')
def style(e):
    d={k:v for k,v in e.attrib.items() if k in STYLES};inline=e.get('style','')
    for entry in inline.split(';'):
        if not entry.strip():continue
        if ':' not in entry:raise ValueError('Invalid inline style')
        k,v=map(str.strip,entry.split(':',1))
        if k not in STYLES:raise ValueError('Unsupported CSS property '+k)
        d[k]=v
    out={}
    for k,v in d.items():
        n=STYLES[k]
        if n=='dash':
            if v!='none':
                dash=nums(v)
                if any(x<0 for x in dash):raise ValueError('Negative dash length')
                if any(dash):out[n]=dash
        elif n in NUMST:out[n]=number(v)
        elif v=='inherit':raise ValueError('Explicit inherit unsupported')
        else:out[n]=v
    return out

def convert(data):
    if len(data)>16_000_000:raise ValueError('SVG size limit')
    r=ET.fromstring(data);assert tag(r)=='svg';attrs(r,BASE|{'viewBox','width','height','version','preserveAspectRatio'})
    if r.get('transform') or r.get('fill-rule'):raise ValueError('Root transform or fill-rule unsupported')
    if 'viewBox' in r.attrib:
        v=nums(r.get('viewBox'));assert len(v)==4;vx,vy,w,h=v
    else:vx=vy=0;w=number(r.get('width'));h=number(r.get('height'))
    if not 0<w<=20000 or not 0<h<=20000:raise ValueError('SVG canvas limit')
    if r.get('preserveAspectRatio','xMidYMid meet') not in ('xMidYMid meet','xMidYMid','none'):raise ValueError('Unsupported viewport alignment')
    if r.get('width') and r.get('height'):
        rw,rh=number(r.get('width').removesuffix('px')),number(r.get('height').removesuffix('px'))
        if abs(rw/rh-w/h)>1e-6:raise ValueError('Non-matching viewport aspect ratio unsupported')
    count=0;grads=[]
    def node(e,depth=0):
        nonlocal count
        count+=1
        if count>9000 or depth>30:raise ValueError('SVG complexity limit')
        t=tag(e);n={'type':t,'id':'import_'+str(count)};s=style(e)
        if s:n['style']=s
        if e.get('transform'):n['transform']=matrix(e.get('transform'))
        if e.get('fill-rule'):
            if t!='path':raise ValueError('fill-rule only supported on paths')
            n['fillRule']=e.get('fill-rule')
        get=lambda k,d=0:number(e.get(k,str(d)))
        if t=='g':
            attrs(e,BASE)
            if s.get('stroke','none')!='none':raise ValueError('Group-level stroke inheritance unsupported in strict import')
            n.update(type='group',children=[node(c,depth+1) for c in e]);return n
        if t=='rect':
            attrs(e,BASE|{'x','y','width','height','rx','ry'});rx=get('rx',get('ry'));ry=get('ry',rx)
            if abs(rx-ry)>1e-8:raise ValueError('Elliptical corner radii unsupported')
            n.update(x=get('x'),y=get('y'),width=get('width'),height=get('height'),radius=rx)
        elif t in ('circle','ellipse'):
            attrs(e,BASE|({'cx','cy','r'} if t=='circle' else {'cx','cy','rx','ry'}));rx=get('r') if t=='circle' else get('rx');ry=rx if t=='circle' else get('ry');n.update(type='ellipse',x=get('cx')-rx,y=get('cy')-ry,width=2*rx,height=2*ry)
        elif t=='line':
            attrs(e,BASE|{'x1','y1','x2','y2'});n.update(x=get('x1'),y=get('y1'),x2=get('x2')-get('x1'),y2=get('y2')-get('y1'))
        elif t=='path':attrs(e,BASE|{'d'});n['d']=e.get('d','')
        elif t in ('polygon','polyline'):
            attrs(e,BASE|{'points'});v=nums(e.get('points',''));assert len(v)%2==0;n['points']=[v[i:i+2] for i in range(0,len(v),2)]
        elif t=='text':
            if s.get('stroke','none')!='none':raise ValueError('Stroked text unsupported')
            attrs(e,BASE|{'x','y','{http://www.w3.org/XML/1998/namespace}space'});n.update(x=get('x'),y=get('y'))
            if len(e):
                if (e.text or '').strip():raise ValueError('Mixed text/tspan unsupported')
                lines=[];ys=[]
                for c in e:
                    if tag(c)!='tspan' or len(c) or (c.tail or '').strip():raise ValueError('Complex text span unsupported')
                    attrs(c,{'x','y'});xs=nums(c.get('x','0'));yy=nums(c.get('y','0'))
                    if len(xs)!=1 or len(yy)!=1:raise ValueError('Glyph-position lists unsupported')
                    if not lines:n['x']=xs[0];n['y']=yy[0];x0=xs[0]
                    elif xs[0]!=x0:raise ValueError('Nonuniform tspan x unsupported')
                    lines.append(c.text or '');ys.append(yy[0])
                if len(ys)>1:
                    dy=ys[1]-ys[0]
                    if dy<=0 or any(abs(ys[i]-ys[0]-i*dy)>1e-6 for i in range(len(ys))):raise ValueError('Nonuniform text leading unsupported')
                    n.setdefault('style',{})['lineHeight']=dy
                n['text']='\n'.join(lines)
            else:n['text']=e.text or ''
            if e.get('{http://www.w3.org/XML/1998/namespace}space')!='preserve':n['text']='\n'.join(' '.join(line.split()) for line in n['text'].split('\n'))
        else:raise ValueError('Unsupported SVG element: '+t)
        if t!='text' and len(e):raise ValueError('Unexpected child element: '+t)
        # SVG transform is applied before primitive x/y; Scene applies x/y before transform.
        if 'transform' in n and ('x' in n or 'y' in n):n['transform']=mul(n['transform'],[1,0,0,1,n.pop('x',0),n.pop('y',0)])
        return n
    def frac(x):return number(x[:-1])/100 if x.endswith('%') else number(x)
    nodes=[]
    for e in r:
        if tag(e)=='defs':
            attrs(e,set())
            for g in e:
                t=tag(g)
                if t not in ('linearGradient','radialGradient'):raise ValueError('Unsupported definition: '+t)
                keys={'x1','y1','x2','y2'} if t=='linearGradient' else {'cx','cy','r','fx','fy'}
                attrs(g,keys|{'id','gradientUnits'})
                if g.get('gradientUnits','objectBoundingBox')!='objectBoundingBox':raise ValueError('Unsupported gradient units')
                d={'id':g.get('id'),'type':'linear' if t=='linearGradient' else 'radial','stops':[]};d.update({k:frac(g.get(k)) for k in keys if k in g.attrib})
                for s in g:
                    if tag(s)!='stop':raise ValueError('Unsupported gradient child')
                    attrs(s,{'offset','stop-color','stop-opacity'});d['stops'].append({'offset':frac(s.get('offset','0')),'color':s.get('stop-color','#000000'),'opacity':number(s.get('stop-opacity','1'))})
                grads.append(d)
        elif tag(e) in ('title','desc'):continue
        else:nodes.append(node(e))
    if style(r).get('stroke','none')!='none':raise ValueError('Root-level stroke inheritance unsupported')
    rootstyle={'fill':'#000000','stroke':'none','fontFamily':'sans-serif','fontSize':16,'lineCap':'butt','lineJoin':'miter',**style(r)}
    return {'version':1,'canvas':{'width':w,'height':h,'background':'#ffffff'},'gradients':grads,'nodes':[{'type':'group','id':'import_root','x':-vx,'y':-vy,'style':rootstyle,'children':nodes}],'metadata':{'import':'strict SVG subset','backgroundPolicy':'white publication canvas'}}

def main():
    p=argparse.ArgumentParser();p.add_argument('input',type=pathlib.Path);p.add_argument('-o','--output',required=True,type=pathlib.Path);a=p.parse_args()
    if a.input.resolve()==a.output.resolve():raise ValueError('Input and output must differ')
    if a.input.stat().st_size>16_000_000:raise ValueError('Input size limit')
    scene=convert(a.input.read_bytes())
    with tempfile.TemporaryDirectory(dir=a.output.parent) as d:
        tmp=pathlib.Path(d)/'scene.json';tmp.write_text(json.dumps(scene,ensure_ascii=False,indent=2)+'\n');proc=subprocess.run(['node',str(ROOT/'bin/scene.mjs'),str(tmp),'-o',str(pathlib.Path(d)/'test.svg'),'--vector-only'],capture_output=True,text=True,timeout=90)
        if proc.returncode:raise ValueError('Scene validation failed: '+proc.stderr[-2000:])
        os.replace(tmp,a.output)
    print('Imported editable SVG subset')
if __name__=='__main__':
    try:main()
    except Exception as e:print(str(e),file=sys.stderr);sys.exit(2)
