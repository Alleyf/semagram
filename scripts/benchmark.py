#!/usr/bin/env python3
"""Frozen public gallery benchmark: download/lock separately; evaluate missing cases honestly.
Requires Node 18+, Inkscape (for browser-like SVG rasterization), Pillow, numpy, scikit-image.
"""
import argparse, hashlib, json, math, pathlib, subprocess, tempfile, urllib.request, urllib.parse, io, sys, re
import numpy as np
from PIL import Image, ImageOps, ImageChops, ImageFilter
from skimage.metrics import structural_similarity
from xml.etree import ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1]; BASE=ROOT/'benchmark'; MANIFEST=BASE/'manifest.json'; LIMIT=15_000_000; IMAGE_PIXELS=20_000_000
Image.MAX_IMAGE_PIXELS=IMAGE_PIXELS
NS={'s':'http://www.w3.org/2000/svg'}
def load():
    m=json.loads(MANIFEST.read_text());ids=[x['id'] for x in m['cases']];assert len(ids)==len(set(ids));return m

def local(p):
    q=(BASE/p).resolve();q.relative_to(BASE.resolve());return q

def sha(b):return hashlib.sha256(b).hexdigest()

def check_image(b):
    if len(b)>LIMIT:raise ValueError('reference byte limit')
    with Image.open(io.BytesIO(b)) as im:
        if im.width*im.height>IMAGE_PIXELS:raise ValueError('reference pixel limit')
        if im.format not in {'WEBP','PNG','JPEG'}:raise ValueError('unsupported reference image')
        im.verify()
    with Image.open(io.BytesIO(b)) as im:return im.size,im.format

def read_locks():
    path=BASE/'reference-lock.json';return json.loads(path.read_text()) if path.exists() else {}

def save_locks(locks):
    p=BASE/'reference-lock.json';tmp=p.with_suffix('.tmp');tmp.write_text(json.dumps(locks,indent=2,sort_keys=True)+'\n');tmp.replace(p)

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        u=urllib.parse.urlparse(newurl)
        if u.scheme!='https' or u.hostname!='r2.scifig.org':raise ValueError('unapproved redirect')
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def fetch(c,locks):
    p=local(c['reference_file']);p.parent.mkdir(exist_ok=True,parents=True)
    u=urllib.parse.urlparse(c['reference_url']);
    if u.scheme!='https' or u.hostname!='r2.scifig.org' or not u.path.startswith('/gallery/thumb/'):raise ValueError('unexpected reference source')
    if p.exists():
        data=p.read_bytes();sz,fmt=check_image(data)
        if c['id'] not in locks:raise ValueError('unlocked existing reference; use --lock-local deliberately')
        if locks[c['id']]['sha256']!=sha(data):raise ValueError('reference hash mismatch')
        return 'already locked'
    opener=urllib.request.build_opener(SafeRedirect());req=urllib.request.Request(c['reference_url'],headers={'User-Agent':'Semagram research benchmark/1.0'})
    with opener.open(req,timeout=12) as res:data=res.read(LIMIT+1)
    sz,fmt=check_image(data); digest=sha(data)
    if c['id'] in locks and locks[c['id']]['sha256']!=digest:raise ValueError('remote reference changed; new revision required')
    tmp=p.with_suffix('.tmp');tmp.write_bytes(data);tmp.replace(p)
    locks[c['id']]={'sha256':digest,'size':list(sz),'format':fmt,'url':c['reference_url'],'provenance':'downloaded from gallery thumbnail URL'};save_locks(locks);return 'downloaded and locked'

def lock_local(c,locks):
    p=local(c['reference_file']);data=p.read_bytes();size,fmt=check_image(data);digest=sha(data)
    if c['id'] in locks and locks[c['id']]['sha256']!=digest:raise ValueError('existing hash mismatch; create new benchmark revision')
    locks[c['id']]={'sha256':digest,'size':list(size),'format':fmt,'url':c['reference_url'],'provenance':'operator-supplied local reference; source correspondence not automatically verified'};save_locks(locks)

def number_or_zero(v):
    try:return float(str(v).rstrip('px%'))
    except (TypeError,ValueError):return 0.0

def compose(m,n):
    a,b,c,d,e,f=m;A,B,C,D,E,F=n
    return (a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f)

def parse_transform(text):
    m=(1.0,0.0,0.0,1.0,0.0,0.0)
    for name,raw in re.findall(r'(\w+)\s*\(([^)]*)\)',text or ''):
        v=[float(x) for x in re.findall(r'-?\d*\.?\d+(?:e-?\d+)?',raw)]
        if name=='matrix' and len(v)==6:n=tuple(v)
        elif name=='translate' and v:n=(1.0,0.0,0.0,1.0,v[0],v[1] if len(v)>1 else 0.0)
        elif name=='scale' and v:n=(v[0],0.0,0.0,v[1] if len(v)>1 else v[0],0.0,0.0)
        elif name=='rotate' and v:
            r=math.radians(v[0]);cos,sin=math.cos(r),math.sin(r);n=(cos,sin,-sin,cos,0.0,0.0)
            if len(v)==3:n=compose((1.0,0.0,0.0,1.0,v[1],v[2]),compose(n,(1.0,0.0,0.0,1.0,-v[1],-v[2])))
        else:continue
        m=compose(m,n)
    return m

def max_image_coverage(root,width,height):
    """Largest single raster's share of the page, after ancestor transforms. A candidate that is one
    page-sized picture has no editable structure no matter how many wrapper groups sit above it."""
    if not width*height:return 0.0
    best=0.0
    def visit(el,m):
        nonlocal best
        m=compose(m,parse_transform(el.get('transform')))
        if el.tag=='{%s}image'%NS['s']:
            w=number_or_zero(el.get('width')) or (number_or_zero(el.get('height')) and 0.0)
            h=number_or_zero(el.get('height'))
            if w and h:
                xs=[m[0]*px+m[2]*py+m[4] for px,py in ((0,0),(w,0),(0,h),(w,h))]
                ys=[m[1]*px+m[3]*py+m[5] for px,py in ((0,0),(w,0),(0,h),(w,h))]
                best=max(best,(max(xs)-min(xs))*(max(ys)-min(ys))/(width*height))
        for child in el:visit(child,m)
    visit(root,(1.0,0.0,0.0,1.0,0.0,0.0))
    return best

def traced_from_reference(candidate,reference_sha):
    """A candidate traced from the reference is a copy, not a replication.

    The tracer records the raster it was traced from; when that raster is the locked reference
    itself, the pixel score measures a compression of the answer key. No amount of structure makes
    that a drawing, so the gate refuses it outright.
    """
    try:meta=json.loads(pathlib.Path(candidate).read_text(encoding='utf8')).get('metadata',{})
    except Exception:return False
    if meta.get('source')!='raster-vectorization':return False
    return bool(reference_sha) and meta.get('image_sha256')==reference_sha

def structure_gate(counts,coverage,mode):
    """Editable structure, not a raster shortcut. Decks exported from illustration tools carry text as
    custom geometry, so a zero text-run count says nothing there; a dense path set is the evidence."""
    geom=sum(int(counts.get(k,0)) for k in ('path','rect','ellipse','polygon','polyline','line','image'))
    min_geom=3 if mode=='mixed' else 10
    outlined=int(counts.get('path',0))>=20
    page_raster=coverage>=0.9 and not outlined
    return bool(geom>=min_geom and not page_raster and (int(counts.get('text',0))>=3 or outlined) and (mode!='vector' or int(counts.get('image',0))==0))

def white(im):
    im=im.convert('RGBA');bg=Image.new('RGBA',im.size,'white');bg.alpha_composite(im);return bg.convert('RGB')

def effective_mode(c):
    # The declared mode describes the reference thumbnail; the gate must measure what the
    # candidate actually is. A DrawingML conversion that carries raster panels is mixed media
    # even when the reference was declared vector (same rule as benchmark_originals.py).
    p=local(c['candidate_file'])
    if not p.is_file():return c['mode']
    try:meta=json.loads(p.read_text()).get('metadata',{})
    except Exception:return c['mode']
    if meta.get('source')=='DrawingML' and int(meta.get('counts',{}).get('image',0))>0:return 'mixed'
    return c['mode']

def compile_candidate(c,out):
    scene=local(c['candidate_file']);svg=out/'candidate.svg';png=out/'candidate_native.png';
    # Hand-drawn .sema sources compile through the DSL engine; Scene JSON through the scene compiler.
    if scene.suffix.lower()=='.sema':
        args=['node',str(ROOT/'bin/semagram.mjs'),str(scene),'-o',str(svg)]
    else:
        try:budget=json.loads(scene.read_text(encoding='utf8')).get('metadata',{}).get('budget',{}).get('nodes')
        except Exception:budget=None
        args=['node',str(ROOT/'bin/scene.mjs'),str(scene),'-o',str(svg)]+(['--vector-only'] if effective_mode(c)=='vector' else [])+(['--node-budget',str(budget)] if budget else [])
    proc=subprocess.run(args,capture_output=True,text=True,timeout=60)
    if proc.returncode:raise ValueError(proc.stderr[-4000:])
    try:report=json.loads(proc.stderr)
    except Exception:report={'format':'semagram' if scene.suffix.lower()=='.sema' else 'scene'}
    tree=ET.parse(svg);root=tree.getroot();
    report['svg_counts']={tag:len(root.findall('.//s:'+tag,NS)) for tag in ['text','path','rect','ellipse','polygon','polyline','line','image','g']}
    # Tiny solid rects are mosaic cells (a colour-grid shortcut for photos), counted for the structure gate.
    report['mosaic_cells']=sum(1 for r in root.findall('.//s:rect',NS) if r.get('data-prim')!='heatmap' and float(r.get('width','0') or 0)<=8 and float(r.get('height','0') or 0)<=8)
    # Diagnostic: an embedded bitmap with very few distinct colours is usually a chart/heatmap/matrix that
    # should be drawn with primitives (heatmap/rect/bars), not cropped. Photos and logos stay rich in colour.
    flat=0
    for im in root.findall('.//s:image',NS):
        href=im.get('href') or im.get('{http://www.w3.org/1999/xlink}href') or ''
        m=re.match(r'data:image/[a-z+]+;base64,(.+)$',href)
        if not m: continue
        try:
            import base64
            pic=Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGB').resize((64,64))
            cols={(r>>4,g>>4,b>>4) for r,g,b in pic.getdata()}
            if len(cols)<48: flat+=1
        except Exception: pass
    report['flat_assets']=flat
    # Raster size cap applies to reference and candidate; use an explicit bounded render width.
    dim=[float(x) for x in root.attrib['viewBox'].split()];width=c.get('render_width') or min(1920,max(480,int(dim[2])));height=c.get('render_height') or round(dim[3]/dim[2]*width)
    report['max_image_coverage']=max_image_coverage(root,dim[2],dim[3])
    if height<1 or width*height>IMAGE_PIXELS:raise ValueError('candidate render exceeds size limit')
    size_arg=[f'--export-width={width}']+([f'--export-height={height}'] if c.get('render_height') else [])
    # Inkscape on Windows occasionally crashes with an access violation; retry a failed rasterisation.
    last=''
    for _attempt in range(3):
        try:
            if png.exists():png.unlink()
            p=subprocess.run(['inkscape',str(svg),'--export-area-page']+size_arg+[f'--export-filename={png}'],capture_output=True,text=True,timeout=90)
            if p.returncode==0 and png.exists():
                try:
                    with Image.open(png) as probe:probe.load()
                    return png,report
                except Exception as e:last=f'truncated raster: {e}'
            else:last=p.stderr[-1000:]
        except subprocess.TimeoutExpired:last='inkscape timeout'
    raise ValueError('render failed after 3 attempts: '+last)

def evaluate(c,m,locks,root):
    row={'id':c['id'],'category':c['category'],'split':c['split'],'mode':c['mode'],'status':'not_run','pixel_gate':None,'human_review':'pending'};ref=local(c['reference_file']);candidate=local(c['candidate_file']);out=root/c['id'];out.mkdir(parents=True,exist_ok=True)
    row['reference_present']=ref.is_file();row['candidate_present']=candidate.is_file();row['reference_locked']=False
    if candidate.exists():
        try:png,report=compile_candidate(c,out);row['compile']=report;row['compile_ok']=True
        except Exception as e:row.update(status='compile_or_render_failed',compile_ok=False,error=str(e))
    if not ref.exists():row['status']='missing_reference';return row
    try:
        data=ref.read_bytes();check_image(data);lock=locks.get(c['id']);
        if not lock:row['status']='unlocked_reference';return row
        if sha(data)!=lock['sha256']:row['status']='reference_hash_mismatch';return row
        row['reference_locked']=True
        if row.get('compile_ok') is False:return row
        if not candidate.exists():row['status']='missing_candidate';return row
        refim=white(Image.open(io.BytesIO(data)));native=white(Image.open(png));fit=ImageOps.pad(native,refim.size,method=Image.Resampling.LANCZOS,color='white',centering=(.5,.5))
        x=np.asarray(refim,dtype=np.float32)/255;y=np.asarray(fit,dtype=np.float32)/255
        a=np.min(x,axis=2)<.92;b=np.min(y,axis=2)<.92;union=np.logical_or(a,b).sum()
        metrics={'ssim':float(structural_similarity(x,y,channel_axis=2,data_range=1.0)),'mae':float(np.abs(x-y).mean()),'foreground_iou':float(np.logical_and(a,b).sum()/union) if union else 1.0}
        # Diagnostic only (never part of the gate): SSIM after blurring both images to sigma=1px, which
        # separates a structure mismatch from the crisp-vector-vs-JPEG softness gap.
        xs=np.asarray(refim.filter(ImageFilter.GaussianBlur(1.0)),dtype=np.float32)/255;ys=np.asarray(fit.filter(ImageFilter.GaussianBlur(1.0)),dtype=np.float32)/255
        metrics['ssim_soft']=float(structural_similarity(xs,ys,channel_axis=2,data_range=1.0));row['metrics']=metrics;row['reference_size']=list(refim.size);row['candidate_size']=list(native.size)
        refim.save(out/'reference.png');fit.save(out/'candidate_fit.png');Image.blend(refim,fit,.5).save(out/'overlay.png');ImageChops.difference(refim,fit).save(out/'difference.png')
        mode=effective_mode(c)
        t=m['thresholds'][mode];sc=row['compile']['svg_counts'];coverage=float(row['compile'].get('max_image_coverage',0.0))
        # Photos stay embedded bitmaps (<image>); a figure built from hundreds of tiny solid rects is a
        # mosaic shortcut, not a semantic replica, so it fails the structure gate instead of passing.
        cells=row['compile'].get('mosaic_cells',0)
        row['mosaic_cells']=cells;row['mosaic_suspect']=cells>400;row['flat_assets']=row['compile'].get('flat_assets',0)
        structure=structure_gate(sc,coverage,mode) and not row['mosaic_suspect'];row['structure_gate']=structure
        row['structure_detail']=dict(text=int(sc.get('text',0)),path=int(sc.get('path',0)),max_image_coverage=round(coverage,3))
        traced=traced_from_reference(c['candidate_file'],lock['sha256'])
        if traced:row['traced_from_reference']=True
        row['pixel_gate']=metrics['ssim']>=t['ssim_min'] and metrics['mae']<=t['mae_max'] and metrics['foreground_iou']>=t['iou_min'] and structure and not traced
        row['status']='pixel_gate_pass_review_pending' if row['pixel_gate'] else 'pixel_gate_failed'
        return row
    except Exception as e:row.update(status='evaluation_failed',error=str(e));return row

def main():
    p=argparse.ArgumentParser();p.add_argument('--fetch',action='store_true',help='download reference thumbnails for local research');p.add_argument('--lock-local',action='store_true',help='explicitly trust manually supplied reference bytes');p.add_argument('--ids',nargs='*');p.add_argument('--split',choices=['dev','validation','reserved']);p.add_argument('--out',default=str(ROOT/'docs/validation/public_benchmark'));p.add_argument('--require-all',action='store_true',help='fail unless all selected cases have reference+candidate and pass pixel gate (human review still pending)');a=p.parse_args();m=load();cases=[c for c in m['cases'] if (not a.ids or c['id'] in a.ids) and (not a.split or c['split']==a.split)];
    if not cases:raise SystemExit('no matching cases')
    locks=read_locks();out=pathlib.Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True);fetch_errors={}
    if a.fetch or a.lock_local:
        for c in cases:
            try:print(c['id'],fetch(c,locks) if a.fetch else lock_local(c,locks),flush=True)
            except Exception as e:fetch_errors[c['id']]=str(e);print(c['id'],'reference unavailable:',e,file=sys.stderr,flush=True)
    results=[evaluate(c,m,locks,out) for c in cases];summary={'manifest_version':m['version'],'manifest_sha256':sha(MANIFEST.read_bytes()),'selected':len(cases),'references_present':sum(r['reference_present'] for r in results),'references_locked':sum(r['reference_locked'] for r in results),'candidates_present':sum(r['candidate_present'] for r in results),'compiled':sum(r.get('compile_ok',False) for r in results),'pixel_evaluated':sum(r['pixel_gate'] is not None for r in results),'pixel_pass':sum(r['pixel_gate'] is True for r in results),'human_reviews_completed':0,'release_pass':False,'fetch_errors':fetch_errors,'limitations':'Thumbnail-only pixel score, not full-resolution or semantic equivalence. No auto-alignment. Mixed-media gate requires independent human anti-raster-shortcut review. Reserved split was visually inspected during selection. Missing reference/candidate never counts as pass.','cases':results}
    (out/'report.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False)+'\n');print(json.dumps({k:v for k,v in summary.items() if k!='cases'},indent=2,ensure_ascii=False));return int(a.require_all and (len(results)==0 or any(r['pixel_gate'] is not True for r in results)))
if __name__=='__main__':raise SystemExit(main())
