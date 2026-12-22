#!/usr/bin/env python3
"""Cross-format fidelity using a fixed 96-DPI Inkscape PNG and PDF render.
Requires Inkscape, PyMuPDF, Pillow, numpy, scikit-image. Fails on errors and pixel drift.
"""
import argparse, json, subprocess, tempfile, pathlib
import pymupdf as fitz
import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity
ROOT=pathlib.Path(__file__).resolve().parents[1]
def check(scene, out):
    out.mkdir(parents=True, exist_ok=True)
    svg,pdf,png=(out/f'figure.{ext}' for ext in ['svg','pdf','png'])
    reports=[]
    for path in [svg,pdf,png]:
        cmd=['node',str(ROOT/'bin/scene.mjs'),str(scene),'-o',str(path)]
        if path.suffix=='.png': cmd+=['--dpi','96']
        else: cmd+=['--vector-only']
        p=subprocess.run(cmd,check=True,capture_output=True,text=True,timeout=135);reports.append(json.loads(p.stderr))
    with fitz.open(pdf) as doc:
        assert len(doc)==1,'PDF must contain exactly one page'
        page=doc[0];native=page.get_pixmap(matrix=fitz.Matrix(96/72,96/72),alpha=False)
        native.save(out/'pdf_render.png'); images=len(page.get_images(full=True)); text=page.get_text();drawings=len(page.get_drawings())
    a=np.asarray(Image.open(png).convert('RGB'));b=np.asarray(Image.open(out/'pdf_render.png').convert('RGB'))
    # Fractional page sizes can yield one extra pixel due to renderer rounding. No resizing allowed.
    if a.shape!=b.shape: raise ValueError(f'Format dimension mismatch {a.shape} vs {b.shape}')
    ssim=float(structural_similarity(a,b,channel_axis=2,data_range=255));mae=float(np.abs(a.astype(float)-b).mean()/255)
    result={'scene':scene.name,'size':[a.shape[1],a.shape[0]],'ssim':ssim,'mae':mae,'pdf_image_objects':images,'pdf_drawing_objects':drawings,'pdf_extractable_text_chars':len(text.strip()),'compiled_counts':reports[0]['counts'],'pass':ssim>=.97 and mae<=.015 and images==0 and drawings>0 and len(text.strip())>0,'criteria':'same-scene PNG vs PDF at 96 DPI; SSIM >= .97, MAE <= .015, no raster image objects, vector paths and extractable text. Not reference replica fidelity.'}
    (out/'report.json').write_text(json.dumps(result,indent=2));return result
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',default=str(ROOT/'docs/validation/format_parity'));p.add_argument('scenes',nargs='*');a=p.parse_args();paths=[pathlib.Path(x).resolve() for x in a.scenes] or [ROOT/'examples/scene_research_method.scene.json',ROOT/'examples/zrllm_reference_reconstruction.scene.json'];reports=[check(s,pathlib.Path(a.out)/s.stem) for s in paths]; print(json.dumps(reports,indent=2));raise SystemExit(0 if all(r['pass'] for r in reports) else 1)
