"""PDF source roundtrip, independent of gallery benchmark. No registration or resizing."""
import argparse,hashlib,json,pathlib,subprocess,tempfile
import pymupdf as pdf
import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity
from scene_bridge import ROOT

def check(path,cid):
    scene=ROOT/'benchmark/candidates'/(cid+'.scene.json');s=json.loads(scene.read_bytes());meta=s['metadata'];source=path/(cid+'.pdf')
    if hashlib.sha256(source.read_bytes()).hexdigest()!=meta['sourceSha256']:raise ValueError('PDF source mismatch')
    with tempfile.TemporaryDirectory() as tmp,pdf.open(source) as d:
        a=d[meta['page']-1];box=pdf.Rect(meta['crop']);offset=a.cropbox_position;a.set_cropbox(box+pdf.Rect(offset.x,offset.y,offset.x,offset.y));p=a.get_pixmap(dpi=216,alpha=False)
        x=np.frombuffer(p.samples,dtype=np.uint8).reshape(p.height,p.width,3)
        png=pathlib.Path(tmp)/'candidate.png';proc=subprocess.run(['node',ROOT/'bin/scene.mjs',scene,'-o',png,'--dpi','216'],capture_output=True,check=True,encoding='utf8',timeout=150)
        with Image.open(png) as im:y=np.asarray(im.convert('RGB'))
        if max(abs(i-j) for i,j in zip(x.shape,y.shape))>1:raise ValueError('Page dimensions mismatch')
        h,w=(min(i,j) for i,j in zip(x.shape[:2],y.shape[:2]));x=x[:h,:w];y=y[:h,:w];ssim=float(structural_similarity(x,y,data_range=255,channel_axis=2));mae=float(np.abs(x.astype(np.float32)-y).mean()/255)
        return dict(id=cid,page=meta['page'],crop=meta['crop'],pdf_sha256=meta['sourceSha256'],counts=json.loads(proc.stderr)['counts'],size=[w,h],ssim=ssim,mae=mae,passed=ssim>=.97 and mae<=.015)

def main():
    p=argparse.ArgumentParser();p.add_argument('pdf_dir',type=pathlib.Path);a=p.parse_args();rows=[]
    for cid in ['A01','A03','C01','T03']:
        try:r=check(a.pdf_dir,cid)
        except Exception as e:r=dict(id=cid,passed=False,error=str(e))
        rows.append(r);print(r,flush=True)
    out=ROOT/'docs/validation/pdf_regions';out.mkdir(exist_ok=True,parents=True);(out/'report.json').write_text(json.dumps(dict(scope='Same source PDF crop vs Scene, 216 dpi. Common viewport with at most one rounding pixel removed on right/bottom. Not independent replication.',cases=rows),indent=2),encoding='utf8');return 0 if all(x['passed'] for x in rows) else 2
if __name__=='__main__':raise SystemExit(main())
