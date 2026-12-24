"""Raster layer vectorisation regression: synthetic shapes must round-trip as editable paths."""
import importlib.util, json, pathlib, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
from skimage.metrics import structural_similarity as ss

ROOT = pathlib.Path(__file__).resolve().parents[1]


def rasterise(svg, png, width=None, height=None):
    """Render an SVG with the native rasteriser when present, else Inkscape."""
    args = ['node', str(ROOT / 'scripts/raster.mjs'), str(svg), str(png)]
    if width: args += [str(width), str(height)]
    else:
        from xml.etree import ElementTree as ET
        root = ET.parse(svg).getroot()
        w = float(root.get('width')); h = float(root.get('height'))
        args += [str(round(w)), str(round(h))]
    if subprocess.run(args, capture_output=True).returncode == 0 and pathlib.Path(png).exists():
        return
    extra = [f'--export-width={width}', f'--export-height={height}'] if width else []
    subprocess.run(['inkscape', str(svg), '--export-area-page', *extra, f'--export-filename={png}'], check=True, capture_output=True)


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
        stats = data['metadata']['stats']
        assert stats['gate'] is True and stats['shapes'] >= 2, stats
        assert stats['coverage'] >= 0.99 and stats['small_atom_ratio'] == 0, stats
        scene2 = d / 'scene2.json'
        subprocess.run([sys.executable, ROOT / 'scripts/vectorize.py', str(src), '-o', str(scene2), '--colors', '6'], check=True, capture_output=True)
        assert scene.read_bytes() == scene2.read_bytes(), 'non-deterministic vectorisation'
        svg = d / 'out.svg'
        subprocess.run(['node', str(ROOT / 'bin/scene.mjs'), str(scene), '-o', str(svg)], check=True, capture_output=True)
        png = d / 'out.png'
        rasterise(svg, png, 240, 140)
        a = np.asarray(im, dtype=np.float32) / 255
        b = np.asarray(Image.open(png).convert('RGB'), dtype=np.float32) / 255
        assert a.shape == b.shape, (a.shape, b.shape)
        score = float(ss(a, b, channel_axis=2, data_range=1.0))
        assert score >= 0.93, ('vectorisation fidelity too low', score)
        print('PASS vectorize ssim', round(score, 4), 'nodes', len(data['nodes']))

        # Page replication: a page carries thousands of glyph contours. Merging them per tile keeps
        # the outlines while cutting the node count, and the feathered stroke restores the width the
        # original's anti-aliased edge had before it became a hard contour.
        page = Image.new('RGB', (300, 180), 'white')
        pd = ImageDraw.Draw(page)
        for row in range(8):
            for col in range(16):
                x, y = 10 + col * 18, 12 + row * 20
                pd.line([(x, y + 9), (x + 5, y), (x + 11, y + 9)], fill=(30, 40, 60), width=2)
        page_src = d / 'page.png'
        page.save(page_src)
        loose = d / 'page-loose.scene.json'
        subprocess.run([sys.executable, ROOT / 'scripts/vectorize.py', str(page_src), '-o', str(loose), '--page', '--tile', '0', '--engine', 'atoms'], check=True, capture_output=True)
        merged = d / 'page.scene.json'
        subprocess.run([sys.executable, ROOT / 'scripts/vectorize.py', str(page_src), '-o', str(merged), '--page', '--feather', '0.4', '--engine', 'atoms'], check=True, capture_output=True)
        ldata = json.loads(loose.read_text(encoding='utf8'))
        mdata = json.loads(merged.read_text(encoding='utf8'))
        assert mdata['metadata']['tile'] > 0, 'page preset must merge atoms per tile'
        assert len(mdata['nodes']) * 3 < len(ldata['nodes']), f"tile merge kept {len(mdata['nodes'])} of {len(ldata['nodes'])} nodes"
        assert all(n['style'].get('stroke') for n in mdata['nodes'] if n['type'] == 'path'), 'feather did not stroke traced paths'
        merged_svg = d / 'page.svg'
        subprocess.run(['node', str(ROOT / 'bin/scene.mjs'), str(merged), '-o', str(merged_svg)], check=True, capture_output=True)
        print('PASS page replication nodes', len(mdata['nodes']), 'from', len(ldata['nodes']))

        # Residual pass: whatever the first pass still renders wrong is traced again at a finer
        # palette and drawn on top, so the page gains detail without one palette serving everything.
        plain = d / 'page-plain.scene.json'
        res = d / 'page-res.scene.json'
        subprocess.run([sys.executable, ROOT / 'scripts/vectorize.py', str(page_src), '-o', str(plain), '--page', '--feather', '0.4', '--engine', 'atoms'], check=True, capture_output=True)
        subprocess.run([sys.executable, ROOT / 'scripts/vectorize.py', str(page_src), '-o', str(res), '--page', '--feather', '0.4', '--residual', '1', '--residual-threshold', '4', '--engine', 'atoms'], check=True, capture_output=True)
        pdata = json.loads(plain.read_text(encoding='utf8'))
        rdata = json.loads(res.read_text(encoding='utf8'))
        assert rdata['metadata'].get('residual_passes'), 'residual pass did not run'
        assert len(rdata['nodes']) >= len(pdata['nodes']), 'residual pass lost nodes'
        for name, data in (('plain', pdata), ('res', rdata)):
            svgp = d / f'page-{name}.svg'
            subprocess.run(['node', str(ROOT / 'bin/scene.mjs'), str(d / f'page-{"plain" if name == "plain" else "res"}.scene.json'), '-o', str(svgp)], check=True, capture_output=True)
            pngp = d / f'page-{name}.png'
            rasterise(svgp, pngp)
        pa = np.asarray(Image.open(d / 'page-plain.png').convert('RGB'), dtype=np.float32) / 255
        ra = np.asarray(Image.open(d / 'page-res.png').convert('RGB'), dtype=np.float32) / 255
        sa = float(ss(np.asarray(page, dtype=np.float32) / 255, pa, channel_axis=2, data_range=1.0))
        sb = float(ss(np.asarray(page, dtype=np.float32) / 255, ra, channel_axis=2, data_range=1.0))
        assert sb >= sa - 1e-6, ('residual pass made the page worse', sa, sb)
        print('PASS residual pass ssim', round(sa, 4), '->', round(sb, 4))

        # The VTracer engine stays an explicit choice: it merges same-colour regions into multi-
        # subpath nodes, which reproduces pixels closely but is not per-shape editable.
        if importlib.util.find_spec('vtracer'):
            auto = d / 'page-auto.scene.json'
            subprocess.run([sys.executable, ROOT / 'scripts/vectorize.py', str(page_src), '-o', str(auto), '--page', '--engine', 'vtracer'], check=True, capture_output=True)
            adata = json.loads(auto.read_text(encoding='utf8'))
            assert adata['metadata'].get('engine') == 'vtracer', adata['metadata'].get('engine')
            auto_svg, auto_png = d / 'page-auto.svg', d / 'page-auto.png'
            subprocess.run(['node', str(ROOT / 'bin/scene.mjs'), str(auto), '-o', str(auto_svg)], check=True, capture_output=True)
            rasterise(auto_svg, auto_png)
            ia = np.asarray(Image.open(auto_png).convert('RGB'), dtype=np.float32) / 255
            s_auto = float(ss(np.asarray(page, dtype=np.float32) / 255, ia, channel_axis=2, data_range=1.0))
            assert s_auto > 0.8, ('default trace did not reproduce the page', s_auto)
            print('PASS page vtracer engine ssim', round(s_auto, 4), 'nodes', len(adata['nodes']))
        else:
            print('skip vtracer default test (vtracer not installed)')

        # Palette quantisation: anti-aliasing tones differing only in the last bits share a node,
        # which is what keeps a traced page at a few thousand paths instead of a hundred thousand.
        sys.path.insert(0, str(ROOT / 'scripts'))
        from vectorize_vtracer import group_paths
        tiny = d / 'tiny.svg'
        tiny.write_text('<svg xmlns="http://www.w3.org/2000/svg">'
                        '<path fill="#112233" d="M0 0h4v4z"/><path fill="#112235" d="M4 0h4v4z"/>'
                        '<path fill="#445566" d="M8 0h4v4z"/></svg>', encoding='utf8')
        assert len(group_paths(tiny)) == 3
        assert len(group_paths(tiny, quantize=5)) == 2
        print('PASS palette quantisation collapses near-identical tones to 2 of 3 nodes')


if __name__ == '__main__':
    main()
