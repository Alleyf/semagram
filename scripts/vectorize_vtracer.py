#!/usr/bin/env python3
"""Page-scale raster replication through VTracer, kept as a Scene.

VTracer's cutout clustering reproduces a figure almost pixel for pixel, but it emits tens of
thousands of disjoint paths — far past what a Scene can carry, and far more nodes than anyone can
edit. Its regions do not overlap, so same-colour paths can be concatenated into one multi-subpath
node; the drawing stays as accurate while the node count falls by two or three orders of magnitude.
"""
import argparse, hashlib, json, pathlib, re, sys, tempfile
from xml.etree import ElementTree as ET

LIMIT_PATH = 180000
SVG = 'http://www.w3.org/2000/svg'


def quantize_hex(fill, bits):
    """Snap one #rrggbb to a coarse palette so neighbouring anti-aliasing tones share a bucket."""
    if not bits or bits >= 8:
        return fill
    levels = (1 << bits) - 1
    step = lambda v: round(round(v / 255 * levels) / levels * 255)
    return '#%02x%02x%02x' % tuple(step(int(fill[i:i + 2], 16)) for i in (1, 3, 5))


def group_paths(svg_path, limit=LIMIT_PATH, quantize=0):
    root = ET.parse(svg_path).getroot()
    buckets = {}
    for el in root.iter(f'{{{SVG}}}path'):
        fill = (el.get('fill') or '').strip()
        d = (el.get('d') or '').strip()
        if not fill.startswith('#') or not d:
            continue
        rule = el.get('fill-rule') or 'nonzero'
        buckets.setdefault((quantize_hex(fill, quantize), rule), []).append(d)
    nodes = []
    for (fill, rule), paths in buckets.items():
        chunk, size = [], 0
        for d in paths:
            if chunk and size + len(d) > limit:
                nodes.append(dict(type='path', d=' '.join(chunk), fillRule=rule, style=dict(fill=fill)))
                chunk, size = [], 0
            chunk.append(d); size += len(d) + 1
        if chunk:
            nodes.append(dict(type='path', d=' '.join(chunk), fillRule=rule, style=dict(fill=fill)))
    return nodes


def convert(source, output, **opts):
    import vtracer
    source, output = pathlib.Path(source), pathlib.Path(output)
    cfg = vtracer.Config(hierarchical='cutout', mode='spline', filter_speckle=opts.get('speckle', 0),
                         color_precision=opts.get('colors', 8), layer_difference=opts.get('difference', 2),
                         path_precision=opts.get('precision', 2))
    with tempfile.TemporaryDirectory() as tmp:
        svg = pathlib.Path(tmp) / 'trace.svg'
        trace_src = source
        if opts.get('palette'):
            # Collapse the image onto the inks it actually uses first. A cover image carries every
            # anti-aliasing tone as its own cluster, which is what inflates a trace to thousands of
            # paths; on a flat palette the same figure traces to a few dozen editable shapes.
            from PIL import Image
            import numpy as np
            import vectorize as _atoms
            flat = Image.open(source).convert('RGB')
            idx, pal = _atoms._exact_palette(flat, opts['palette'], merge=24)
            trace_src = pathlib.Path(tmp) / 'flat.png'
            Image.fromarray(np.asarray(pal, dtype=np.uint8)[idx]).save(trace_src)
        vtracer.convert_file(str(trace_src), str(svg), cfg)
        size = ET.parse(svg).getroot()
        nodes = group_paths(svg, quantize=opts.get('quantize', 0))
    width = float(size.get('width') or 0) or 1.0
    height = float(size.get('height') or 0) or 1.0
    for i, node in enumerate(nodes):
        node['id'] = f'v{i:04d}'
    scene = dict(version=1, canvas=dict(width=width, height=height, background='#ffffff'), nodes=nodes,
                 metadata=dict(source='raster-vectorization', engine='vtracer',
                               image_sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                               colors=opts.get('colors', 8), difference=opts.get('difference', 2),
                               speckle=opts.get('speckle', 0), precision=opts.get('precision', 2),
                               quantize=opts.get('quantize', 0), palette=opts.get('palette', 0),
                               counts=dict(paths=len(nodes)),
                               stats=dict(merged_from='path groups', chunks=len(nodes))))
    output.write_text(json.dumps(scene, ensure_ascii=False), encoding='utf8')
    return scene


def main():
    p = argparse.ArgumentParser()
    p.add_argument('input', type=pathlib.Path)
    p.add_argument('-o', '--output', required=True, type=pathlib.Path)
    p.add_argument('--colors', type=int, default=8, help='colour precision 1-8 (higher keeps more tones)')
    p.add_argument('--difference', type=int, default=2, help='layer difference; lower separates closer tones')
    p.add_argument('--speckle', type=int, default=0, help='drop regions smaller than N pixels')
    p.add_argument('--precision', type=int, default=2, help='decimal digits kept on path coordinates')
    p.add_argument('--palette', type=int, default=0,
                   help='collapse the image to its N most used inks before tracing; a flat palette traces to a few dozen shapes')
    p.add_argument('--quantize', type=int, default=0,
                   help='snap traced colours to N bits per channel (0 keeps the trace palette); '
                        'merges near-identical anti-aliasing tones into shared paths and cuts node count by an order of magnitude')
    a = p.parse_args()
    if a.input.resolve() == a.output.resolve():
        raise SystemExit('Cannot overwrite input')
    scene = convert(a.input, a.output, colors=a.colors, difference=a.difference, speckle=a.speckle, precision=a.precision,
                    quantize=a.quantize, palette=a.palette)
    print(json.dumps(scene['metadata'], ensure_ascii=False))


if __name__ == '__main__':
    main()
