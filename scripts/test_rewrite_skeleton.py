"""Semantic rewrite skeleton: a reference raster must yield editable primitives, not traced paths."""
import json, pathlib, subprocess, sys, tempfile

import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[1]


def main():
    with tempfile.TemporaryDirectory() as tmp:
        d = pathlib.Path(tmp)
        im = Image.new('RGB', (400, 240), 'white')
        dr = ImageDraw.Draw(im)
        dr.rectangle((10, 10, 390, 40), fill=(237, 241, 250))
        dr.rectangle((20, 60, 180, 150), fill=(245, 245, 245))
        dr.rectangle((220, 60, 380, 150), fill=(255, 248, 229))
        dr.rectangle((240, 165, 380, 225), outline=(60, 70, 90), width=2)
        dr.line((10, 170, 390, 170), fill=(120, 120, 120), width=2)
        dr.line((60, 200, 200, 200), fill=(30, 40, 60), width=2)
        for i in range(2):
            dr.text((30, 182 + i * 14), 'label line %d' % i, fill=(30, 40, 60))
        src = d / 'ref.png'
        im.save(src)
        out = d / 'ref.sema'
        rep = d / 'ref.json'
        r = subprocess.run([sys.executable, ROOT / 'scripts/rewrite_skeleton.py', str(src), '-o', str(out), '--json', str(rep)],
                           capture_output=True, text=True)
        assert r.returncode == 0, r.stderr
        sema = out.read_text(encoding='utf8')
        report = json.loads(rep.read_text(encoding='utf8'))
        # The skeleton is semantic: named rects, rules, and text nodes, never a traced path blob.
        assert 'canvas w=400 h=240' in sema
        assert sema.count('rect id=p') >= 3, 'panels were not measured'
        assert 'text id=t' in sema, 'text lines were not measured'
        assert 'id=r' in sema, 'rules were not measured'
        assert 'id=f' in sema, 'outlined boxes were not measured'
        assert 'id=c' in sema and 'arrow=' in sema, 'connectors were not measured'
        assert 'path id=' in sema and 'M ' in sema
        assert report['panels'] >= 3 and report['text_lines'] >= 1
        assert report['frames'] >= 1 and report['arrows'] >= 1
        # Every emitted node carries an id, so a rewrite can address it by name.
        for line in sema.splitlines():
            if line.startswith(('rect ', 'text ', 'path ')):
                assert ' id=' in line, line
        # The skeleton must compile as a scene: a measurement that cannot be drawn is useless.
        svg = d / 'ref.svg'
        c = subprocess.run(['node', str(ROOT / 'bin/semagram.mjs'), str(out), '-o', str(svg)], capture_output=True, text=True)
        assert c.returncode == 0, c.stderr[-600:]
        assert svg.exists() and svg.stat().st_size > 200
        print('PASS rewrite skeleton', report['panels'], 'panels,', report['frames'], 'frames,',
              report['arrows'], 'connectors,', report['rules'], 'rules,', report['text_lines'], 'text lines')


if __name__ == '__main__':
    main()
