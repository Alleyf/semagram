"""Legacy -> Scene regression. Compare independent Inkscape renders at identical dimensions."""
import argparse,concurrent.futures,json,pathlib,subprocess,tempfile,os
import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity
from scene_bridge import ROOT,translate

def check(source):
    row={'sample':source.name,'pass':False}
    try:
        with tempfile.TemporaryDirectory() as tmp:
            d=pathlib.Path(tmp);scene=translate(source.read_bytes());src=d/'scene.json';src.write_text(json.dumps(scene,ensure_ascii=False),encoding='utf8');target=d/'scene.svg'
            proc=subprocess.run(['node',ROOT/'bin/scene.mjs',src,'-o',target],capture_output=True,timeout=30,encoding='utf8')
            if proc.returncode:raise ValueError(proc.stderr[-300:])
            row.update(json.loads(proc.stderr)['counts']);pixels=[]
            for i,svg in enumerate((source,target)):
                png=d/f'{i}.png';ok=False;err=''
                for _try in range(3):  # Inkscape on Windows occasionally dies with an access violation
                    try:
                        rc=subprocess.run([os.getenv('INKSCAPE_PATH','inkscape'),svg,'--export-area-page','--export-dpi=96',f'--export-filename={png}'],capture_output=True,timeout=90)
                        if rc.returncode==0 and png.exists():ok=True;break
                        err=(rc.stderr or b'')[-200:].decode('utf8','replace')
                    except subprocess.TimeoutExpired:err='timeout'
                if not ok:raise ValueError('Inkscape render failed: '+err)
                with Image.open(png) as im:pixels.append(np.asarray(im.convert('RGB')))
            a,b=pixels
            if a.shape!=b.shape:raise ValueError('Viewport mismatch')
            mae=float(np.abs(a.astype(np.float32)-b).mean()/255);ssim=1. if not mae else float(structural_similarity(a,b,channel_axis=2,data_range=255))
            row.update(ssim=ssim,mae=mae);row['pass']=ssim>=.97 and mae<=.015
    except Exception as e:row['error']=str(e)[:500]
    return row

def main():
    p=argparse.ArgumentParser();p.add_argument('--detail',choices=('low','medium','high','ultra','all'),default='all');p.add_argument('--gallery',type=pathlib.Path,default=ROOT/'docs/validation/v81_release/legacy_gallery');a=p.parse_args()
    levels=['low','medium','high','ultra'] if a.detail=='all' else [a.detail]
    paths=[a.gallery/(s.stem+'.'+level+'.svg') for s in sorted((ROOT/'examples').glob('*.sema')) for level in levels]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:rows=list(pool.map(check,paths))
    result={'scope':'Legacy SVG to Scene to SVG, Inkscape 96 dpi, no alignment. Not independent paper reconstruction.','total':len(rows),'passed':sum(x['pass'] for x in rows),'cases':rows}
    out=a.gallery/('bridge-'+a.detail+'.json');out.write_text(json.dumps(result,indent=2),encoding='utf8');print(result['passed'],len(rows));print([r for r in rows if not r['pass']][:5]);return 0 if paths and result['passed']==len(rows) else 1
if __name__=='__main__':raise SystemExit(main())
