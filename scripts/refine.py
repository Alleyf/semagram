#!/usr/bin/env python3
"""Transactional reference-driven candidate acceptance; no overwrite on rejection.
Patch proposals may come from a person or an external model. No automated model calls.
Fixed reference SHA256, identical framing, vector-only by default, monotonic pixel gate.
"""
import argparse, hashlib, json, pathlib, subprocess, tempfile, os, sys, io
import numpy as np
from PIL import Image,ImageOps,ImageChops
from skimage.metrics import structural_similarity
ROOT=pathlib.Path(__file__).resolve().parents[1]
Image.MAX_IMAGE_PIXELS=20_000_000

def sha(data):return hashlib.sha256(data).hexdigest()
def run(args):
    return subprocess.run([str(x) for x in args],capture_output=True,text=True,check=True,timeout=90)
def white(im):
    im=im.convert('RGBA');bg=Image.new('RGBA',im.size,'white');bg.alpha_composite(im);return bg.convert('RGB')
def render(scene,d,name,vector,width):
    data=json.loads(scene.read_text());w=data.get('canvas',{}).get('width',1000);h=data.get('canvas',{}).get('height',600);width=min(1920,max(480,width));
    if h/w*width*width>20_000_000:raise ValueError('Render exceeds 20MP')
    svg=d/(name+'.svg');png=d/(name+'.png');r=run(['node',ROOT/'bin/scene.mjs',scene,'-o',svg]+(['--vector-only'] if vector else []));run(['inkscape',svg,'--export-area-page',f'--export-width={width}',f'--export-filename={png}']);return white(Image.open(png)),json.loads(r.stderr)
def compare(reference,candidate):
    c=ImageOps.pad(candidate,reference.size,method=Image.Resampling.LANCZOS,color='white',centering=(.5,.5));x=np.asarray(reference,dtype=np.float32)/255;y=np.asarray(c,dtype=np.float32)/255;a=np.min(x,axis=2)<.92;b=np.min(y,axis=2)<.92;union=np.logical_or(a,b).sum();return {'ssim':float(structural_similarity(x,y,channel_axis=2,data_range=1.0)),'mae':float(np.abs(x-y).mean()),'foreground_iou':float(np.logical_and(a,b).sum()/union) if union else 1.0},c

def propose(base,target,reference,d):
    scene=json.loads(base.read_bytes());nodes=scene['nodes']
    matches=[n for n in nodes if n.get('id')==target]
    if len(matches)!=1 or matches[0]['type'] not in ('text','math','rect','ellipse','path') or any(k in matches[0] for k in ('transform','layout','position','ports','obstacle')):
        raise ValueError('Select one untransformed top-level text, math or simple shape')
    node=matches[0];canvas=scene['canvas'];w,h=canvas['width'],canvas['height']
    if reference.size!=(w,h) or not 480<=w<=1920 or w*h>4000000:raise ValueError('Automatic placement requires a matching 1:1 reference (480–1920 px wide, up to 4 MP)')
    if any(not isinstance(node.get(k),(float,int)) for k in ('x','y')):raise ValueError('Explicit x and y required')
    original,_=render(base,d,'diagnostic',True,w)
    nodes.remove(node);without=d/'without.json';without.write_text(json.dumps(scene));background,_=render(without,d,'background',True,w)
    if original.size!=reference.size or background.size!=reference.size:raise ValueError('Viewport mismatch')
    a,b,r=(np.asarray(im,dtype=np.int16) for im in (original,background,reference))
    ys,xs=np.where(np.any(a!=b,axis=2))
    if not len(xs) or len(xs)>40000:raise ValueError('Target invisible or too large for automatic placement')
    delta=a[ys,xs]-b[ys,xs];best=(0,0,0,0)
    for dy in range(-8,9):
        for dx in range(-8,9):
            y,x=ys+dy,xs+dx
            if y.min()<0 or x.min()<0 or y.max()>=h or x.max()>=w:continue
            predicted=np.clip(b[y,x]+delta,0,255)
            cost=int(np.abs(predicted-r[y,x]).sum()-np.abs(b[y,x]-r[y,x]).sum())
            best=min(best,(cost,dx*dx+dy*dy,dx,dy))
    ops=[{'target':'node','id':target,'op':'set','field':k,'before':node[k],'value':node[k]+step} for k,step in zip(('x','y'),best[2:]) if step]
    if not ops:raise ValueError('No better translation found within 8 pixels')
    return {'version':1,'baseSha256':sha(base.read_bytes()),'operations':ops}

def main():
    p=argparse.ArgumentParser();p.add_argument('base',type=pathlib.Path);p.add_argument('patch',type=pathlib.Path,nargs='?');p.add_argument('--auto-target');p.add_argument('--reference',required=True,type=pathlib.Path);p.add_argument('--reference-sha256',required=True);p.add_argument('-o','--output',required=True,type=pathlib.Path);p.add_argument('--report-dir',required=True,type=pathlib.Path);p.add_argument('--allow-mixed',action='store_true');a=p.parse_args()
    if bool(a.auto_target)==bool(a.patch):raise ValueError('Provide either a patch or --auto-target')
    if a.output.resolve() in {x.resolve() for x in (a.base,a.patch,a.reference) if x}:raise ValueError('Output cannot overwrite inputs')
    if a.reference.stat().st_size>15_000_000:raise ValueError('Reference size limit')
    data=a.reference.read_bytes();digest=sha(data)
    if digest!=a.reference_sha256:raise ValueError('Reference hash mismatch')
    with Image.open(io.BytesIO(data)) as im:
        if im.width*im.height>20_000_000 or min(im.size)<7:raise ValueError('Reference pixel limit')
        reference=white(im)
    a.report_dir.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=a.output.parent) as tmp:
        d=pathlib.Path(tmp);candidate=d/'candidate.json';report={'reference_sha256':digest,'base_sha256':sha(a.base.read_bytes()),'acceptance':False,'review_status':'human review pending','policy':'SSIM improves >=0.001; MAE does not increase; foreground IoU does not decrease; no new compiler diagnostics; preserve design topology; vector-only unless explicitly overridden'}
        try:
            if a.auto_target:
                auto=propose(a.base,a.auto_target,reference,d)
                if auto['baseSha256']!=report['base_sha256']:raise ValueError('Base changed during diagnosis')
                report['proposal']=auto;a.patch=d/'auto.json';a.patch.write_text(json.dumps(auto))
            result=run(['node',ROOT/'bin/patch.mjs',a.base,a.patch,'-o',candidate]+([] if a.allow_mixed else ['--vector-only']));report['patch']=json.loads(result.stdout)
            original,base_info=render(a.base,d,'base',not a.allow_mixed,reference.width);revised,new_info=render(candidate,d,'candidate',not a.allow_mixed,reference.width);b,base_fit=compare(reference,original);n,new_fit=compare(reference,revised);report.update(before=b,after=n,delta={k:n[k]-b[k] for k in b});
            reference.save(a.report_dir/'reference.png');base_fit.save(a.report_dir/'before.png');new_fit.save(a.report_dir/'after.png');ImageChops.difference(reference,new_fit).save(a.report_dir/'difference.png');Image.blend(reference,new_fit,.5).save(a.report_dir/'overlay.png')
            if n['ssim']-b['ssim']>=.001 and n['mae']<=b['mae']+1e-9 and n['foreground_iou']>=b['foreground_iou']-1e-9:
                os.replace(candidate,a.output);report['acceptance']=True;report['candidate_sha256']=sha(a.output.read_bytes())
            else:report['reason']='Pixel improvement gate failed; original retained'
        except subprocess.CalledProcessError as e:report['reason']='Patch/compile/render rejected: '+e.stderr[-2500:]
        except Exception as e:report['reason']=str(e)
        (a.report_dir/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print(json.dumps(report,indent=2));return 0 if report['acceptance'] else 2
if __name__=='__main__':
    try:raise SystemExit(main())
    except Exception as e:print(str(e),file=sys.stderr);raise SystemExit(2)
