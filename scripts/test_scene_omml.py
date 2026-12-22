#!/usr/bin/env python3
"""Scene math -> native OMML PPTX regression. Verifies editable equations, not outline geometry."""
import json, pathlib, re, shutil, subprocess, sys, tempfile, zipfile
ROOT = pathlib.Path(__file__).resolve().parents[1]
NODE = shutil.which('node') or 'node'

def main():
    with tempfile.TemporaryDirectory(prefix='semagram-scene-omml-') as tmp:
        out = pathlib.Path(tmp) / 'math.pptx'
        proc = subprocess.run([NODE, str(ROOT / 'bin/scene.mjs'), str(ROOT / 'examples/math.prepared.scene.json'), '-o', str(out)], capture_output=True, text=True, timeout=120)
        if proc.returncode:
            raise SystemExit('scene export failed: ' + (proc.stderr or proc.stdout)[-2000:])
        with zipfile.ZipFile(out) as z:
            slide = z.read('ppt/slides/slide1.xml').decode('utf8')
            media = [n for n in z.namelist() if n.startswith('ppt/media/')]
        eqs = re.findall(r'<a14:m[\s>].*?</a14:m>', slide)
        assert len(eqs) == 3, f'expected 3 OMML equations, found {len(eqs)}'
        assert '<m:oMath>' in slide and '<m:oMathPara>' in slide
        assert '<m:scr m:val="script"/>' in slide, 'mathcal L must map to OMML script run'
        assert '<m:nary>' in slide and '<m:f>' in slide and '<m:sSub>' in slide
        assert 'Cambria Math' in slide and 'typeface="宋体"' in slide
        assert not re.search(r'<m:t[^>]*>[^<]*\\\\?(?:frac|mathcal|sum|hat)\b', slide), 'raw LaTeX leaked into equation text'
        assert not media, 'Scene math export must not embed raster media'
        # Outline paths of math nodes must not be exported as freeform geometry; only the canvas background rect remains.
        cust = re.findall(r'<a:custGeom>.*?</a:custGeom>', slide, re.S)
        heavy = [c for c in cust if c.count('<a:pt ') > 40]
        assert not heavy, f'math outline leaked as custom geometry ({len(heavy)} heavy paths)'
        print(json.dumps({'scene_math_omml': True, 'equations': len(eqs), 'custom_geometry': len(cust), 'media': len(media), 'bytes': out.stat().st_size}))

if __name__ == '__main__':
    main()
