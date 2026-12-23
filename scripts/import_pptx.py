"""Import explicit DrawingML geometry from a slide, without executing Office or resolving external resources."""
import argparse,base64,hashlib,io,json,math,pathlib,posixpath,re,subprocess,tempfile,zipfile
from defusedxml.ElementTree import fromstring
from vectorize import vectorize_image
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1]
REL='{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
U=9525

def tag(x):return x.tag.split('}')[-1]
def child(x,k):return x.find('{*}'+k) if x is not None else None
def number(x,k,default=0):return int(x.get(k,default))/U
def yes(x,k):return x.get(k) in ('1','true')
COVERAGE={'pct5':.05,'pct10':.10,'pct20':.20,'pct25':.25,'pct30':.30,'pct40':.40,'pct50':.50,'pct60':.60,'pct70':.70,'pct75':.75,'pct80':.80,'pct90':.90}
def pattern(x):
    # A pattern is a two-colour dither. At figure scale a reader sees its average tone, so the fill
    # becomes the blend of its foreground over its background, and the metadata records the choice.
    fore=child(child(x,'fgClr'),'srgbClr');back=child(child(x,'bgClr'),'srgbClr')
    if fore is None or back is None or len(fore) or len(back):raise ValueError('Unsupported pattern fill')
    cover=COVERAGE.get(x.get('prst',''),.5)
    fgc,backc=fore.get('val'),back.get('val')
    if not re.fullmatch('[0-9a-fA-F]{6}',fgc or '') or not re.fullmatch('[0-9a-fA-F]{6}',backc or ''):raise ValueError('Unsupported pattern fill')
    mix=[round(int(fgc[i:i+2],16)*cover+int(backc[i:i+2],16)*(1-cover)) for i in (0,2,4)]
    return '#'+''.join(f'{v:02x}' for v in mix)

def color(x,default='none'):
    if x is None:return default
    if child(x,'pattFill') is not None:return pattern(child(x,'pattFill'))
    if any(tag(t) in ('gradFill','pattFill','grpFill','blipFill','custDash','headEnd','tailEnd') for t in x):raise ValueError('Unsupported fill or stroke effect')
    f=child(x,'solidFill')
    if f is None:return 'none' if child(x,'noFill') is not None else default
    c=child(f,'srgbClr')
    if c is None or len(c) or not re.fullmatch('[0-9a-fA-F]{6}',c.get('val','')):raise ValueError('Expected explicit RGB without effects')
    return '#'+c.get('val')

def transform(xf,w,h):
    a=math.radians(int(xf.get('rot',0))/60000);c,s=math.cos(a),math.sin(a)
    fx=-1 if yes(xf,'flipH') else 1;fy=-1 if yes(xf,'flipV') else 1
    a,b,c,d=c*fx,s*fx,-s*fy,c*fy
    return [a,b,c,d,(w-a*w-c*h)/2,(h-b*w-d*h)/2]

def paths(geom,w,h):
    commands={'moveTo':('M',1),'lnTo':('L',1),'quadBezTo':('Q',2),'cubicBezTo':('C',3),'close':('Z',0)}
    for path in child(geom,'pathLst'):
        if path.get('fill','norm') not in ('none','norm'):raise ValueError('Unsupported per-path styling')
        sx=w/max(1,int(path.get('w')));sy=h/max(1,int(path.get('h')));parts=[]
        for cmd in path:
            if tag(cmd) not in commands:raise ValueError('Unsupported path command '+tag(cmd))
            code,n=commands[tag(cmd)]
            if len(cmd)!=n:raise ValueError('Wrong path arity')
            parts.append(code+' '.join(str(round(int(p.get(k))*scale,4)).removesuffix('.0') for p in cmd for k,scale in [('x',sx),('y',sy)]))
        chunks=[];current=''
        for part in re.findall('M[^M]*',''.join(parts)):
            if current and len(current)+len(part)>190000:
                chunks.append(current);current=''
            current+=part
        if not parts or not parts[0].startswith('M'):raise ValueError('Invalid custom path')
        yield chunks+[current] if chunks else current

def convert(file,page=1,vectorize_images=False):
    # Gallery decks run to a few tens of MB; the archive limits below are what actually bounds the
    # work (entry count, total uncompressed size, per-entry size), so the wrapper cap follows them.
    if file.stat().st_size>32000000:raise ValueError('PPTX exceeds 32 MB')
    with zipfile.ZipFile(file) as z:
        entries=z.infolist()
        if len(entries)>3000 or len(set(z.namelist()))!=len(entries) or sum(x.file_size for x in entries)>64000000 or any(x.file_size>20000000 for x in entries):raise ValueError('Unsafe archive size or duplicate member')
        def xml(name):return fromstring(z.read(name),forbid_dtd=True)
        def relations(name):
            folder,base=posixpath.split(name);out={}
            for x in xml(folder+'/_rels/'+base+'.rels'):
                if x.get('TargetMode','Internal')!='Internal':raise ValueError('External relationships unsupported')
                dest=posixpath.normpath(posixpath.join(folder,x.get('Target'))).lstrip('/')
                if not dest.startswith('ppt/') or x.get('Id') in out:raise ValueError('Invalid relationship')
                out[x.get('Id')]=dest
            return out
        name='ppt/presentation.xml';pres=xml(name);size=child(pres,'sldSz');slides=child(pres,'sldIdLst')
        if not 1<=page<=len(slides):raise ValueError('Page out of range')
        name=relations(name)[slides[page-1].get(REL+'id')];rels=relations(name);slide=child(xml(name),'cSld')
        if child(slide,'bg') is not None:raise ValueError('Slide background unsupported')
        canvas=dict(width=number(size,'cx'),height=number(size,'cy'),background='#ffffff');pixels=0;counts={};ids=set();downscaled=[]
        def picture(el,w,h,uid=None):
            nonlocal pixels
            fill=child(el,'blipFill');blip=child(fill,'blip');dest=rels[blip.get(REL+'embed')]
            if not dest.startswith('ppt/media/') or len(blip) or child(fill,'stretch') is None:raise ValueError('Unsupported picture effects')
            with Image.open(io.BytesIO(z.read(dest))) as im:
                pixels+=im.width*im.height
                if im.format not in ('PNG','JPEG'):raise ValueError('Unsupported raster format')
                crop=child(fill,'srcRect');a,b,c,d=[int(crop.get(k,0))/100000 if crop is not None else 0 for k in 'ltrb']
                if min(a,b,c,d)<0 or a+c>=1 or b+d>=1:raise ValueError('Invalid picture crop')
                im=im.crop((round(a*im.width),round(b*im.height),round((1-c)*im.width),round((1-d)*im.height)))
                # Decks embed camera-resolution art for a figure that occupies a few hundred points.
                # Two device pixels per drawn unit bounds the scene without changing what a reader
                # sees, and keeps one image-heavy slide from blowing the size limits.
                target=min(3000,max(512,2*max(1,round(max(w,h)/U))))
                if im.width>target or im.height>3620:
                    ratio=min(target/im.width,3620/im.height)
                    im=im.resize((max(1,round(im.width*ratio)),max(1,round(im.height*ratio))),Image.LANCZOS)
                    downscaled.append(dest)
                pixels+=im.width*im.height
                if pixels>64000000:raise ValueError('Unsupported or oversized raster')
                if vectorize_images:
                    res=vectorize_image(im,colours=16,tolerance=0.4,min_area=1)
                    if res['stats']['gate'] and res['nodes']:
                        kids=[]
                        for k,n in enumerate(res['nodes']):
                            n['id']=f'{uid}_p{k}';kids.append(n);counts[n['type']]=counts.get(n['type'],0)+1
                        return dict(type='group',transform=[w/im.width,0,0,h/im.height,0,0],children=kids)
                    # quality gate failed: keep the original raster picture node instead of losing fidelity
                buf=io.BytesIO()
                transparent=im.mode in ('RGBA','LA','P') and im.convert('RGBA').getchannel('A').getextrema()!=(255,255)
                if transparent:im.save(buf,'PNG',optimize=True);kind='png'
                else:im.convert('RGB').save(buf,'JPEG',quality=92,optimize=True,progressive=True);kind='jpeg'
                uri='data:image/'+kind+';base64,'+base64.b64encode(buf.getvalue()).decode()
                return dict(type='image',href=uri,width=im.width,height=im.height,transform=[w/im.width,0,0,h/im.height,0,0])
        def visit(el,depth=0):
            k=tag(el)
            if k not in ('sp','cxnSp','grpSp','pic') or depth>24:raise ValueError('Unsupported slide object '+k)
            nv=child(el[0],'cNvPr');uid='ppt_'+str(int(nv.get('id')))
            if uid in ids or len(ids)>=5000:raise ValueError('Duplicate or excessive slide objects')
            ids.add(uid);pr=child(el,'grpSpPr' if k=='grpSp' else 'spPr');xf=child(pr,'xfrm')
            if xf is None or len(child(pr,'effectLst') or []) or child(pr,'scene3d') is not None:raise ValueError('Inherited geometry or effects unsupported')
            off=child(xf,'off');ext=child(xf,'ext');w,h=number(ext,'cx'),number(ext,'cy');items=[]
            group=dict(type='group',id=uid,x=number(off,'x'),y=number(off,'y'),children=items,sourceName=nv.get('name'),sourceKind=k)
            if any(x in xf.attrib for x in ('rot','flipH','flipV')):group['transform']=transform(xf,w,h)
            if k=='grpSp':
                base=child(xf,'chOff');span=child(xf,'chExt');sx=w/number(span,'cx');sy=h/number(span,'cy')
                items.append(dict(type='group',transform=[sx,0,0,sy,-sx*number(base,'x'),-sy*number(base,'y')],children=[visit(t,depth+1) for t in el[2:]]))
            elif k=='pic':items.append(picture(el,w,h,uid))
            else:
                ln=child(pr,'ln');st={};grad=child(pr,'gradFill')
                if grad is not None:
                    linear=child(grad,'lin');stops=[]
                    if linear is None or int(linear.get('ang',0)) not in (0,5400000,10800000,16200000):raise ValueError('Only axis-aligned gradients supported')
                    for stop in child(grad,'gsLst'):
                        rgb=child(stop,'srgbClr')
                        if rgb is None or len(rgb) or not re.fullmatch('[0-9a-fA-F]{6}',rgb.get('val','')):raise ValueError('Unsupported gradient stop')
                        stops.append(dict(offset=int(stop.get('pos'))/100000,color='#'+rgb.get('val')))
                    x1,y1,x2,y2=[(0,0,1,0),(0,0,0,1),(1,0,0,0),(0,1,0,0)][int(linear.get('ang',0))//5400000]
                    gradients.append(dict(id=uid+'_paint',x1=x1,y1=y1,x2=x2,y2=y2,stops=stops));st['fill']='url(#'+uid+'_paint)'
                for attr,obj in [('fill',pr),('stroke',ln)]:
                    if attr in st:continue
                    rgb=child(child(obj,'solidFill'),'srgbClr');alpha=child(rgb,'alpha')
                    if alpha is not None:
                        st[attr+'Opacity']=int(alpha.get('val'))/100000;rgb.remove(alpha)
                    st[attr]=color(obj)
                if st['stroke']!='none':
                    sw=number(ln,'w',9525);st['strokeWidth']=sw;dash=child(ln,'prstDash')
                    if dash is not None and dash.get('val')!='solid':st['dash']=[sw*v for v in {'dash':[4,3],'lgDash':[8,3],'sysDash':[3,1],'dot':[1,3],'sysDot':[1,1],'dashDot':[4,3,1,3],'sysDashDot':[3,1,1,1],'lgDashDot':[8,3,1,3],'lgDashDotDot':[8,3,1,3,1,3],'sysDashDotDot':[3,1,1,1,1,1]}[dash.get('val')]]
                preset=child(pr,'prstGeom');custom=child(pr,'custGeom')
                if custom is not None:
                    for spec,d in zip(child(custom,'pathLst'),paths(custom,w,h)):
                        style=st.copy()
                        if spec.get('stroke') in ('false','0'):style['stroke']='none'
                        if spec.get('fill')=='none':style['fill']='none'
                        items.append(dict(type='path',d=d,style=style))
                elif preset is not None and preset.get('prst') in ('line','straightConnector1'):items.append(dict(type='line',x2=w,y2=h,style=st))
                elif preset is not None and preset.get('prst') in ('roundRect','ellipse','trapezoid','diamond','triangle','parallelogram'):
                    shape=preset.get('prst');guides=preset.findall('.//{*}gd');adj={'roundRect':16667,'triangle':50000}.get(shape,25000)
                    if guides:
                        if len(guides)!=1 or not re.fullmatch(r'val \d+',guides[0].get('fmla','')):raise ValueError('Unsupported geometry adjustment')
                        adj=int(guides[0].get('fmla').split()[1])
                    inset=min(w,h)*adj/100000
                    if shape=='roundRect':items.append(dict(type='rect',width=w,height=h,radius=min(inset,w/2,h/2),style=st))
                    elif shape=='ellipse':items.append(dict(type='ellipse',width=w,height=h,style=st))
                    else:
                        i=min(inset,w/2) if shape=='trapezoid' else min(inset,w)
                        points={'triangle':[(min(w,w*adj/100000),0),(w,h),(0,h)],'diamond':[(w/2,0),(w,h/2),(w/2,h),(0,h/2)],'parallelogram':[(i,0),(w,0),(w-i,h),(0,h)],'trapezoid':[(i,0),(w-i,0),(w,h),(0,h)]}[shape]
                        items.append(dict(type='path',d='M'+'L'.join(f'{x} {y}' for x,y in points)+'Z',style=st))
                elif preset is not None and preset.get('prst')=='rect':
                    if st['fill']!='none' or st['stroke']!='none':items.append(dict(type='rect',width=w,height=h,style=st))
                else:raise ValueError('Unsupported preset geometry')
                body=child(el,'txBody');runs=el.findall('.//{*}r')
                if runs:
                    if len(runs)!=1 or len(body.findall('{*}p'))!=1 or child(body,'bodyPr').get('anchor')!='ctr' or child(child(body,'p'),'pPr').get('algn')!='ctr':raise ValueError('Only single centered runs supported')
                    r=child(runs[0],'rPr');fs=int(r.get('sz'))/75;face=child(r,'latin')
                    style=dict(fontSize=fs,fontFamily=face.get('typeface') if face is not None else 'Arial',fontWeight='bold' if yes(r,'b') else 'normal',fontStyle='italic' if yes(r,'i') else 'normal',align='middle',fill=color(r,'#000000'))
                    # Centered single-line baseline: empirical per-font offset against rendered gallery originals (px at 96 dpi).
                    baseline_trim={'arial':0.5,'calibri':0.3}.get((style['fontFamily'] or '').casefold(),0.0)
                    items.append(dict(type='text',text=child(runs[0],'t').text or '',x=w/2,y=h/2+fs*.34+baseline_trim,style=style))
                if not items:raise ValueError('Empty or theme-dependent shape '+uid)
            for i,item in enumerate(items):
                item['id']=uid+'_'+str(i);t=item['type'];counts[t]=counts.get(t,0)+1
            return group
        gradients=[]
        nodes=[visit(el) for el in child(slide,'spTree')[2:]]
        if not any(counts.get(k) for k in ('line','rect','text','path')):raise ValueError('Picture-only page cannot recover editable geometry')
        return dict(**({'gradients':gradients} if gradients else {}),version=1,canvas=canvas,nodes=nodes,metadata=dict(source='DrawingML',page=page,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),counts=counts,limitations=['Slide objects only, no inherited master artwork','Approximate text baseline and dash lengths']+([str(len(set(downscaled)))+' raster(s) embedded at 2x display density'] if downscaled else [])))

def main():
    p=argparse.ArgumentParser();p.add_argument('input',type=pathlib.Path);p.add_argument('-o','--output',required=True,type=pathlib.Path);p.add_argument('--page',type=int,default=1);p.add_argument('--vectorize-images',action='store_true');a=p.parse_args()
    if a.input.resolve()==a.output.resolve():raise ValueError('Cannot overwrite input')
    scene=convert(a.input,a.page,vectorize_images=a.vectorize_images);data=json.dumps(scene,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
    if len(data)>24000000:raise ValueError('Scene too large')
    with tempfile.TemporaryDirectory(dir=a.output.parent) as tmp:
        src=pathlib.Path(tmp)/'scene.json';src.write_bytes(data)
        sub=subprocess.run(['node',ROOT/'bin/scene.mjs',src,'-o',src.with_suffix('.svg')],capture_output=True,timeout=50)
        if sub.returncode:raise ValueError(sub.stderr.decode('utf8','replace')[-500:])
        src.replace(a.output)
    print(json.dumps(scene['metadata']))
if __name__=='__main__':main()
