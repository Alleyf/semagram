#!/usr/bin/env python3
"""Acceptance regression: own candidate PDF round-trip and strict gradient rejection."""
import json, pathlib, subprocess, tempfile, sys
import pymupdf as fitz,numpy as np
from PIL import Image
from skimage.metrics import structural_similarity
ROOT=pathlib.Path(__file__).resolve().parents[1]
def run(cmd,check=True):return subprocess.run([str(x) for x in cmd],capture_output=True,text=True,check=check,timeout=150)
def export(scene,out):run(['node',ROOT/'bin/scene.mjs',scene,'-o',out,'--vector-only'])
with tempfile.TemporaryDirectory() as d:
 p=pathlib.Path(d);src=ROOT/'benchmark/candidates/S01.scene.json';pdf=p/'source.pdf';out=p/'import.scene.json';export(src,pdf)
 r=run([sys.executable,ROOT/'scripts/import_pdf.py',pdf,'--page','1','-o',out]);report=json.loads(r.stdout);# S01 is the largest candidate that is still pure vector after the benchmark moved to importer
 # output; the floor checks that the round trip came back with real geometry, not a stub.
 assert report['strict_accepted'] and report['counts']['paths']>=50 and report['counts']['texts']>=20
 svg=p/'candidate.svg';export(out,svg);png=p/'candidate.png';run(['inkscape',svg,'--export-area-page',f'--export-filename={png}']);
 with fitz.open(pdf) as doc:doc[0].get_pixmap(matrix=fitz.Matrix(96/72,96/72)).save(p/'source.png')
 a=np.asarray(Image.open(p/'source.png').convert('RGB'));b=np.asarray(Image.open(png).convert('RGB'));ssim=float(structural_similarity(a,b,channel_axis=2,data_range=255));mae=float(np.abs(a.astype(float)-b).mean()/255);assert ssim>=.97 and mae<=.02,(ssim,mae)
 grad=p/'gradient.pdf';export(ROOT/'examples/scene_research_method.scene.json',grad);bad=p/'bad.scene.json';r=run([sys.executable,ROOT/'scripts/import_pdf.py',grad,'--page','1','-o',bad],False);assert r.returncode==2 and not bad.exists();reject=json.loads(r.stdout);assert any('fill-shade' in x for x in reject['unsupported'])
 # Existing file must be unchanged on invalid scene or unsupported output.
 broken=p/'broken.scene.json';broken.write_text('{');keep=p/'keep.svg';keep.write_text('existing');r=run(['node',ROOT/'bin/scene.mjs',broken,'-o',keep],False);assert r.returncode!=0 and keep.read_text()=='existing'
 result={'roundtrip_source':'self-generated public-gallery-inspired S01 candidate PDF, not original paper','ssim':ssim,'mae':mae,'path_count':report['counts']['paths'],'text_count':report['counts']['texts'],'strict_gradient_rejection':reject['unsupported'],'atomic_failure_preservation':True,'pass':True}
 print(json.dumps(result,indent=2));(ROOT/'docs/validation/pdf_import').mkdir(parents=True,exist_ok=True);(ROOT/'docs/validation/pdf_import/roundtrip_test.json').write_text(json.dumps(result,indent=2))
