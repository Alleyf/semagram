"""Raster layer vectorisation regression: synthetic shapes must round-trip as editable paths."""
import json, pathlib, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
from skimage.metrics import structural_similarity as ss

ROOT = pathlib.Path(__file__).resolve().parents[1]


def main():
    with tempfile.TemporaryDirectory() as tmp:
        d = pathlib.Path(tmp)
        im = Image.new('RGB', (240, 140), 'white')
        dr = ImageDraw.Draw(im)
        dr.rectangle((20, 20, 120, 70), fill=(70, 120, 200))
        dr.ellipse((130, 30, 220, 110), fill=(210, 70, 60))
        dr.polygon([(40, 90), (110, 130), (20, 130)], fill=(60, 160, 90))
        src = d / 'src.png'
        im.save(src)
        scene = d / 'scene.json'
        subprocess.run([sys.executable, ROOT / 'scripts/vectorize.py', str(src), '-o', str(scene), '--colors', '6'], check=True, capture_output=True)
        data = json.loads(scene.read_text(encoding='utf8'))
        assert data['version'] == 1 and data['nodes'], 'no vector nodes'
        assert all(n['type'] in ('path', 'rect', 'ellipse') for n in data['nodes']), 'unexpected node types'
        assert any(n['type'] in ('rect', 'ellipse') for n in data['nodes']), 'expected shape recognition for rectangles/ellipses'
        assert len(data['nodes']) >= 3, 'shapes were not decomposed into separate atoms'
        svg = d / 'out.svg'
        subprocess.run(['node', str(ROOT / 'bin/scene.mjs'), str(scene), '-o', str(svg)], check=True, capture_output=True)
        png = d / 'out.png'
        subprocess.run(['inkscape', str(svg), '--export-area-page', '--export-width=240', '--export-height=140', f'--export-filename={png}'], check=True, capture_output=True)
        a = np.asarray(im, dtype=np.float32) / 255
        b = np.asarray(Image.open(png).convert('RGB'), dtype=np.float32) / 255
        assert a.shape == b.shape, (a.shape, b.shape)
        score = float(ss(a, b, channel_axis=2, data_range=1.0))
        assert score >= 0.93, ('vectorisation fidelity too low', score)
        print('PASS vectorize ssim', round(score, 4), 'nodes', len(data['nodes']))


if __name__ == '__main__':
    main()
