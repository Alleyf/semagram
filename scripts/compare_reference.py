#!/usr/bin/env python3
"""Compare candidate SVG with a raster reference; no alignment inference.
Requires Pillow, numpy, cairosvg, scikit-image. Use identical framing or explicitly crop reference.
"""
import argparse, io, json
from pathlib import Path
import cairosvg
import numpy as np
from PIL import Image, ImageChops, ImageOps, ImageDraw
from skimage.metrics import structural_similarity

def white(im):
    im=im.convert('RGBA');bg=Image.new('RGBA',im.size,'white');bg.alpha_composite(im);return bg.convert('RGB')

def main():
    p=argparse.ArgumentParser();p.add_argument('reference');p.add_argument('candidate');p.add_argument('--out',required=True);p.add_argument('--crop',nargs=4,type=int,metavar=('LEFT','TOP','RIGHT','BOTTOM'));a=p.parse_args();out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
    ref=white(Image.open(a.reference));ref=ref.crop(tuple(a.crop)) if a.crop else ref
    if a.candidate.lower().endswith('.svg'):
        candidate=white(Image.open(io.BytesIO(cairosvg.svg2png(url=a.candidate))))
    else:candidate=white(Image.open(a.candidate))
    original_size=candidate.size
    # Preserve aspect ratio and pad rather than distort, no registration / automatic shift.
    candidate=ImageOps.pad(candidate,ref.size,method=Image.Resampling.LANCZOS,color='white',centering=(.5,.5))
    x=np.asarray(ref).astype(float)/255;y=np.asarray(candidate).astype(float)/255
    mae=float(np.abs(x-y).mean());ssim=float(structural_similarity(x,y,channel_axis=2,data_range=1.0));fgx=np.min(x,axis=2)<.92;fgy=np.min(y,axis=2)<.92;union=np.logical_or(fgx,fgy).sum();iou=float(np.logical_and(fgx,fgy).sum()/union) if union else 1.0
    report={'reference':Path(a.reference).name,'candidate':Path(a.candidate).name,'reference_crop':a.crop,'reference_size':ref.size,'candidate_native_size':original_size,'fit':'contain, white padding, centered; no registration','mae':mae,'ssim':ssim,'foreground_iou_threshold_0.92':iou,'limitations':'Pixel comparison only, dependent on font/rendering and framing. Not a semantic or editability metric.'}
    (out/'comparison.json').write_text(json.dumps(report,indent=2));ref.save(out/'reference.png');candidate.save(out/'candidate.png');Image.blend(ref,candidate,.5).save(out/'overlay.png');delta=ImageChops.difference(ref,candidate);delta.save(out/'difference.png');print(json.dumps(report,indent=2))
if __name__=='__main__':main()
