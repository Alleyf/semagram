"""Translate internally generated legacy SVG or a cropped PDF display list to editable Scene nodes."""
import argparse,hashlib,json,math,os,pathlib,re,subprocess,tempfile
from xml.etree import ElementTree as XML
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.svgLib.path import parse_path
from import_svg import ET,ROOT,SVG,convert,tag,matrix,nums,number
S='{'+SVG+'}'
LINK='{http://www.w3.org/1999/xlink}href'

def arrow(el,marker):
    if tag(el) not in ('path','line') or el.get('transform') or marker.get('viewBox')!='0 0 10 10' or marker.get('markerWidth')!='6' or marker.get('refX')!='8.5':raise ValueError('Unsupported arrow geometry')
    d=el.get('d') if tag(el)=='path' else 'M%s %sL%s %s'%tuple(el.get(k,'0') for k in ('x1','y1','x2','y2'))
    pen=RecordingPen();parse_path(d,pen)
    pts=[pt for _,args in pen.value for pt in args];x,y=pts[-1]
    u,v=next(pt for pt in reversed(pts) if pt!=(x,y));k=.6*number(el.get('stroke-width','1'))/math.hypot(x-u,y-v);a,b=(x-u)*k,(y-v)*k
    return XML.Element(S+'path',{'d':marker[0].get('d'),'fill':marker[0].get('fill'),'transform':f'matrix({a} {b} {-b} {a} {x-8.5*a+5*b} {y-8.5*b-5*a})'})

def translate(data,paper=False):
    if len(data)>16000000:raise ValueError('Display list too large')
    root=ET.fromstring(data);refs={x.get('id'):x for x in root.iter() if x.get('id')};extras={};size=0
    def clean(parent,depth=0):
        nonlocal size
        if depth>30:raise ValueError('Group nesting limit')
        children=[]
        for el in parent:
            kind=tag(el);extra={};tip=None
            if kind=='defs':
                el[:]=[x for x in el if tag(x) in ('linearGradient','radialGradient')];children.append(el);continue
            if kind=='use':
                ref=el.get(LINK,'');obj=refs.get(ref[1:]);
                if not ref.startswith('#') or obj is None or tag(obj)!='image' or el.get('x','0')!='0' or el.get('y','0')!='0' or el.get('transform'):raise ValueError('Unsupported local reference')
                el=obj;kind='image'
            if kind=='image':
                uri=''.join(el.get(LINK,el.get('href','')).split());size+=len(uri)
                if size>15000000 or len(uri)>8000000 or not uri.startswith(('data:image/png;base64,','data:image/jpeg;base64,','data:image/webp;base64,')):raise ValueError('Invalid embedded asset')
                extra.update(type='image',href=uri);el=XML.Element(S+'rect',{k:v for k,v in el.attrib.items() if k in ('x','y','width','height','transform','opacity')})
            if el.get('mask'):
                if not paper or kind!='g':raise ValueError('Only PDF image masks supported')
                mask=refs[el.attrib.pop('mask')[5:-1]]
                if len(mask)!=1 or len(el)!=1 or len(mask[0])!=1 or len(el[0])!=1 or mask[0].attrib!={k:v for k,v in el[0].attrib.items() if k!='opacity'}:raise ValueError('Non-coincident mask')
                def bitmap(x):
                    if tag(x)=='use':x=refs[x.get(LINK)[1:]]
                    if tag(x)!='image':raise ValueError('Expected a bitmap mask')
                    return x
                import io,base64
                from PIL import Image,ImageChops
                def decode(x):
                    im=Image.open(io.BytesIO(base64.b64decode(x.get(LINK).split(',',1)[1])))
                    if im.width*im.height>4000000:raise ValueError('Mask area limit')
                    return im
                asset=bitmap(el[0][0]);alpha=decode(bitmap(mask[0][0])).convert('L');rgba=decode(asset).convert('RGBA')
                if rgba.size!=alpha.size:raise ValueError('Mask size mismatch')
                rgba.putalpha(ImageChops.multiply(rgba.getchannel('A'),alpha));buf=io.BytesIO();rgba.save(buf,format='PNG')
                el[0][0]=XML.Element(S+'image',{'width':asset.get('width'),'height':asset.get('height'),LINK:'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()})
            if paper and kind=='path' and el.get('transform'):
                a,b,c,d,x,y=matrix(el.get('transform'));factor=max(math.hypot(a,b),math.hypot(c,d))
                if 0<factor<.01:
                    pen=SVGPathPen(None);parse_path(el.get('d'),TransformPen(pen,(factor,0,0,factor,0,0)));el.set('d',pen.getCommands())
                    el.set('transform',f'matrix({a/factor} {b/factor} {c/factor} {d/factor} {x} {y})')
                    for key in ('stroke-width','stroke-dashoffset','stroke-dasharray'):
                        if el.get(key):el.set(key,' '.join(str(n*factor) for n in nums(el.get(key))))
            if kind=='g':clean(el,depth+1)
            if el.get('data-id'):extra['legacyId']=el.attrib.pop('data-id')
            if 'marker-end' in el.attrib:tip=arrow(el,refs[el.attrib.pop('marker-end')[5:-1]])
            if 'filter' in el.attrib:
                effect=el.attrib.pop('filter')[5:-1]
                if paper or effect not in ('f_blur11','f_blur12','f_blur14','f_soft'):raise ValueError('Unsupported filter')
                extra['effect']=effect
            if 'clip-path' in el.attrib:
                clip=refs[el.attrib.pop('clip-path')[5:-1]]
                if len(clip)!=1 or tag(clip[0])!='path' or kind!='g':raise ValueError('Unsupported clip hierarchy')
                pen=SVGPathPen(None);parse_path(clip[0].get('d'),TransformPen(pen,matrix(clip[0].get('transform',''))));extra['clip']={'type':'path','d':pen.getCommands()}
            if kind=='text':
                if el.get('text-decoration')=='underline':extra['underline']=True;del el.attrib['text-decoration']
                if not paper and len(el):
                    runs=[]
                    def rich(t,attrs,level=0):
                        if level>12:raise ValueError('Rich text nesting limit')
                        if t.text:runs.append(dict(attrs,text=t.text))
                        for child in t:
                            if tag(child)!='tspan' or set(child.attrib)-{'x','y','fill','font-style'}:raise ValueError('Unsupported rich text')
                            at=dict(attrs);start=len(runs)
                            if child.get('fill'):at['fill']=child.get('fill')
                            if child.get('font-style'):at['italic']=child.get('font-style')=='italic'
                            rich(child,at,level+1)
                            if child.get('x') is not None and len(runs)>start:runs[start].update(x=number(child.get('x'))-number(el.get('x','0')),y=number(child.get('y'))-number(el.get('y','0')))
                            if child.tail:runs.append(dict(attrs,text=child.tail))
                    rich(el,{});el[:]=[];el.text=''.join(r['text'] for r in runs);el.set('{http://www.w3.org/XML/1998/namespace}space','preserve');extra['runs']=runs
                if paper and len(el):
                    text='';positions=[]
                    for t in el:
                        xs=nums(t.get('x','0'));ys=nums(t.get('y','0'));part=t.text or ''
                        if len(ys)==1:ys*=len(part)
                        if len(xs)!=len(part) or len(ys)!=len(part):raise ValueError('Incomplete glyph mapping')
                        positions.extend([x,y] for x,y in zip(xs,ys));text+=part
                    el[:]=[];el.text=text;extra['glyphPositions']=positions
            if extra:extras[id(el)]=extra
            children.append(el)
            if tip is not None:children.append(tip)
        parent[:]=children
    clean(root)
    ordered=[extras.get(id(x),{}) for child in root if tag(child) not in ('defs','title','desc') for x in child.iter() if tag(x)!='tspan']
    scene=convert(XML.tostring(root));nodes=scene['nodes'][0]['children']
    def walk(items):
        for n in items:
            yield n
            if n['type']=='group':yield from walk(n['children'])
    for n,extra in zip(walk(nodes),ordered,strict=True):n.update(extra)
    scene['metadata']['import']='PDF display list' if paper else 'legacy DSL via SVG'
    return scene

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=pathlib.Path);p.add_argument('-o','--output',required=True,type=pathlib.Path);p.add_argument('--page',type=int,default=1);p.add_argument('--crop',nargs=4,type=float);p.add_argument('--trim',action='store_true',help='Trim PDF crop to paint bounds plus 2pt, without reference alignment');p.add_argument('--detail',choices=['low','medium','high','ultra'],default='medium');p.add_argument('--vector-only',action='store_true');a=p.parse_args()
    if a.output.resolve()==a.input.resolve() or a.input.stat().st_size>32000000:raise ValueError('Invalid file size or output')
    with tempfile.TemporaryDirectory(dir=a.output.parent) as td:
        d=pathlib.Path(td);svg=d/'source.svg';src=d/'scene.json'
        if a.input.suffix.lower()=='.sema':
            if a.input.stat().st_size>1000000:raise ValueError('Legacy source too large')
            if a.trim or a.crop:raise ValueError('PDF-only options supplied for legacy DSL')
            subprocess.run(['node',ROOT/'bin/semagram.mjs',a.input,'--detail',a.detail,'-o',svg],check=True,timeout=30)
            scene=translate(svg.read_bytes());scene['metadata'].update(legacySource=a.input.read_text(encoding='utf8'),detail=a.detail)
        elif a.input.suffix.lower()=='.pdf':
            import pymupdf as pdf
            with pdf.open(a.input) as doc:
                if not 1<=a.page<=len(doc):raise ValueError('Invalid page')
                page=doc[a.page-1]
                if page.rotation or not a.crop:raise ValueError('Select an unrotated page and specify --crop in points')
                box=pdf.Rect(a.crop)
                if box.is_empty or not page.rect.contains(box):raise ValueError('Invalid crop')
                if not hasattr(page,'clip_to_rect'):raise ValueError('PDF region bridge requires PyMuPDF with clip_to_rect')
                if a.trim:
                    ink=pdf.Rect()
                    for kind,r in page.get_bboxlog():
                        if kind!='ignore-text' and box.intersects(r):ink|=box & pdf.Rect(r)
                    if ink.is_empty:raise ValueError('Empty PDF crop')
                    box&=ink+pdf.Rect(-2,-2,2,2);a.crop=list(box)
                page.clip_to_rect(box)
                offset=page.cropbox_position;box+=pdf.Rect(offset.x,offset.y,offset.x,offset.y);page.set_cropbox(box)
                scene=translate(page.get_svg_image(text_as_path=False).encode(),True);scene['metadata'].update(page=a.page,crop=a.crop)
                scene['nodes'][0]['transform']=[4/3,0,0,4/3,0,0]
                for key in ('width','height'):scene['canvas'][key]*=4/3
        else:raise ValueError('Expected .sema or .pdf')
        scene['metadata']['sourceSha256']=hashlib.sha256(a.input.read_bytes()).hexdigest();src.write_text(json.dumps(scene,ensure_ascii=False),encoding='utf8')
        proc=subprocess.run(['node',ROOT/'bin/scene.mjs',src,'-o',d/'check.svg']+(['--vector-only'] if a.vector_only else []),capture_output=True,encoding='utf8',timeout=60)
        if proc.returncode:raise ValueError(proc.stderr[-500:])
        print(json.loads(proc.stderr)['counts']);os.replace(src,a.output)
if __name__=='__main__':main()
