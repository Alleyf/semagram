#!/usr/bin/env python3
"""Generic raster layer decomposition -> editable Scene IR nodes.

Pipeline: composite over white -> anti-alias aware flat-colour palette -> per-colour connected
components -> shape recognition (rect / ellipse) or sub-pixel contour tracing with polygon
simplification -> area-ordered z-stack -> even-odd path nodes.

No per-figure tuning: every parameter has one global default. The output is an ordinary
Scene, so it renders/exports through the same compiler as hand-authored paths.
"""
import argparse, hashlib, json, math, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage import measure

MAX_SIDE = 1400
MAX_D_JSON = 3_500_000


def _hex(rgb):
    return '#%02x%02x%02x' % tuple(int(v) for v in rgb[:3])


def _as_rgb(im):
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGBA', im.size, 'white')
        bg.alpha_composite(im)
        return bg.convert('RGB')
    return im.convert('RGB')


def _nearest(rgb, palette):
    """Assign every RGB pixel to the nearest palette entry (vectorised, chunked)."""
    flat = rgb.reshape(-1, 3).astype(np.int32)
    pal = np.asarray(palette, dtype=np.int32)
    out = np.empty(flat.shape[0], dtype=np.int32)
    for s in range(0, flat.shape[0], 200_000):
        chunk = flat[s:s + 200_000]
        d = ((chunk[:, None, :] - pal[None, :, :]) ** 2).sum(axis=2)
        out[s:s + 200_000] = d.argmin(axis=1)
    return out.reshape(rgb.shape[:2])


def _quantise(im, colours):
    q = im.quantize(colors=colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = q.getpalette() or []
    idx = np.asarray(q, dtype=np.int32)
    palette = [tuple(pal[i * 3:i * 3 + 3]) for i in range(colours)]
    return idx, palette


def _flat_palette(im, colours):
    """Anti-alias aware palette: keep only colours that own flat (non-edge) pixels.

    Anti-aliased text/edges generate a ramp of intermediate colours. Picking the palette from
    pixels whose right & lower neighbours share the same coarse colour keeps the solid inks and
    maps every edge pixel to its nearest solid ink, so edge ramps do not become noise layers.
    """
    w, h = im.size
    cand = int(min(256, max(24, colours * 6)))
    q = im.quantize(colors=cand, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    raw = q.getpalette() or []
    pal = [tuple(raw[i * 3:i * 3 + 3]) for i in range(cand)]
    qidx = np.asarray(q, dtype=np.int32)
    flat = np.zeros_like(qidx, dtype=bool)
    if h > 1 and w > 1:
        flat[:-1, :-1] = (qidx[:-1, :-1] == qidx[1:, :-1]) & (qidx[:-1, :-1] == qidx[:-1, 1:])
    counts = np.bincount(qidx[flat].ravel(), minlength=cand)
    minimum = max(4, int(0.0003 * w * h))
    chosen = [int(i) for i in np.argsort(-counts) if counts[i] >= minimum][:colours]
    if len(chosen) < 2:
        return _quantise(im, colours)
    sub = [pal[i] for i in chosen]
    return _nearest(np.asarray(im), sub), sub


def _recon_ssim(im, idx, palette):
    """Quick reconstruction fidelity of a quantisation (used only to pick a palette)."""
    from skimage.metrics import structural_similarity as ssim
    pal = np.asarray([p for p in palette], dtype=np.uint8)
    rec = pal[idx].astype(np.float32) / 255.0
    a = np.asarray(im, dtype=np.float32) / 255.0
    if a.shape != rec.shape:
        return 0.0
    return float(ssim(a, rec, channel_axis=2, data_range=1.0))


def _coverage_estimate(idx, palette, min_area, max_nodes):
    """How much of the foreground can be covered by at most max_nodes atoms."""
    counts = np.bincount(idx.ravel(), minlength=len(palette))
    order = np.argsort(-counts)
    bg = int(order[0]) if len(palette) and min(palette[int(order[0])]) >= 244 else None
    total = int(counts.sum() - (counts[bg] if bg is not None else 0))
    st = np.ones((3, 3), dtype=np.int8)
    areas = []
    for i in order:
        if i == bg or counts[i] == 0:
            continue
        lab, n = nd.label(idx == i, structure=st)
        if not n:
            continue
        sizes = np.bincount(lab.ravel())[1:]
        areas.extend(int(s) for s in sizes if s >= min_area)
    areas.sort(reverse=True)
    return sum(areas[:max_nodes]) / total if total else 1.0


def _exact_palette(im, colours, merge=24):
    """Palette from the colours the drawing actually uses.

    A figure is painted in a handful of inks, so its colour histogram is nearly discrete while a
    median cut through anti-aliased edges reports pastel mixtures that no ink has. Keeping the
    most frequent exact colours and dropping perceptual near-duplicates reconstructs line art far
    closer than a cut does, and costs one pass over the pixel histogram.
    """
    a = np.asarray(im).reshape(-1, 3).astype(np.int32)
    key = (a[:, 0] << 16) | (a[:, 1] << 8) | a[:, 2]
    uniq, counts = np.unique(key, return_counts=True)
    floor = max(8, a.shape[0] // 20000)
    palette = []
    for k in np.argsort(-counts):
        if counts[k] < floor:
            break
        rgb = (int((uniq[k] >> 16) & 255), int((uniq[k] >> 8) & 255), int(uniq[k] & 255))
        if all(sum(abs(x - y) for x, y in zip(rgb, p)) > merge for p in palette):
            palette.append(rgb)
        if len(palette) >= colours:
            break
    if not palette:
        palette = [(255, 255, 255)]
    return _nearest(np.asarray(im), palette), palette


def _choose_quantisation(im, colours, flat, min_area=6, max_nodes=600, merge=24):
    """Pick the palette with the higher expected fidelity (recon SSIM x coverable ratio)."""
    base = _quantise(im, colours)
    if not flat:
        return base
    try:
        candidates = [base, _flat_palette(im, colours), _exact_palette(im, colours, merge)]
    except Exception:
        return base
    scored = []
    for cand in candidates:
        try:
            scored.append((_recon_ssim(im, cand[0], cand[1]) * _coverage_estimate(cand[0], cand[1], min_area, max_nodes), cand))
        except Exception:
            continue
    return max(scored, key=lambda t: t[0])[1] if scored else base


def vectorize_image(im, colours=12, tolerance=0.9, min_area=6, max_nodes=600, max_side=MAX_SIDE,
                    flat=True, shapes=True, tile=0, feather=0.0, palette_merge=24):
    """Decompose a PIL image into atomised nodes (pixel space of the image).

    `tile` merges traced atoms of one colour into a single path node per tile instead of one node
    per atom. A page carries thousands of glyph contours, and a node per contour exhausts the Scene
    value budget long before the drawing is complete; the contours themselves are what carry the
    glyph shapes, so they are kept and only their bookkeeping is merged.
    """
    im = _as_rgb(im)
    W, H = im.size
    if max(W, H) > max_side:
        s = max_side / max(W, H)
        im = im.resize((max(1, round(W * s)), max(1, round(H * s))), Image.Resampling.LANCZOS)
    idx, palette = _choose_quantisation(im, colours, flat, min_area, max_nodes, palette_merge)
    counts = np.bincount(idx.ravel(), minlength=len(palette))
    order = np.argsort(-counts)
    background_index = int(order[0]) if len(palette) and min(palette[int(order[0])]) >= 244 else None
    total_fg = int(counts.sum() - (counts[background_index] if background_index is not None else 0))
    atoms, capped, weight = [], False, 0
    for i in order:
        if counts[i] == 0 or i == background_index:
            continue
        mask = idx == i
        lab, n = nd.label(mask, structure=np.ones((3, 3), dtype=np.int8))
        if n == 0:
            continue
        for j, sl in enumerate(nd.find_objects(lab)):
            sub = lab[sl] == (j + 1)
            area = int(sub.sum())
            if area < min_area:
                continue
            if len(atoms) >= max_nodes or weight > MAX_D_JSON:
                capped = True
                break
            y0 = sl[0].start
            x0 = sl[1].start
            bw, bh = sl[1].stop - x0, sl[0].stop - y0
            contours = measure.find_contours(np.pad(sub.astype(np.uint8), 1), 0.5)
            colour = _hex(palette[i])
            node = None
            if shapes and len(contours) == 1 and bw >= 3 and bh >= 3:
                solidity = area / float(bw * bh)
                ellipse_area = math.pi * bw * bh / 4.0
                if solidity >= 0.93:
                    node = dict(type='rect', x=x0, y=y0, width=bw, height=bh, style=dict(fill=colour))
                elif abs(area - ellipse_area) <= 0.12 * ellipse_area:
                    node = dict(type='ellipse', x=x0, y=y0, width=bw, height=bh, style=dict(fill=colour))
            if node is None:
                parts = []
                for cnt in contours:
                    if cnt.shape[0] < 6:
                        continue
                    poly = measure.approximate_polygon(cnt, tolerance=tolerance)
                    if len(poly) < 3:
                        continue
                    seg = []
                    for k, (r, c) in enumerate(poly):
                        x = round(float(c) - 1 + x0 + 0.5, 2)
                        y = round(float(r) - 1 + y0 + 0.5, 2)
                        seg.append(('M' if k == 0 else ' L') + f'{x:g} {y:g}')
                    seg.append(' Z')
                    parts.append(''.join(seg))
                if not parts:
                    continue
                d = ' '.join(parts)
                if len(d) > 190000:
                    continue
                weight += len(d)
                node = dict(type='path', d=d, fillRule='evenodd', style=dict(fill=colour))
            atoms.append((area, node))
        if capped:
            break
    # z-order: large atoms first (bottom), small atoms last (top)
    atoms.sort(key=lambda t: (-t[0], t[1]['type']))
    if tile and any(nd.get('type') == 'path' for _, nd in atoms):
        atoms = _merge_atoms(atoms, tile)
        atoms.sort(key=lambda t: (-t[0], t[1]['type']))
    nodes = []
    for k, (area, node) in enumerate(atoms):
        node['id'] = f'a{k:04d}'
        if feather > 0 and not node.get('stroke'):
            # A traced contour sits on the mid-tone of the original's anti-aliased edge, so every
            # shape is half a pixel small. Stroking it in its own colour restores the ramp width
            # without inventing detail, which matters when the replica is compared pixel to pixel.
            node['style']['stroke'] = node['style'].get('fill', 'none')
            node['style']['strokeWidth'] = feather
        nodes.append(node)
    small = sum(1 for a, _ in atoms if a < 5)
    stats = dict(atoms=len(nodes),
                 coverage=round(sum(a for a, _ in atoms) / total_fg, 4) if total_fg else 1.0,
                 small_atom_ratio=round(small / len(atoms), 3) if atoms else 0.0,
                 max_atom_share=round(max((a for a, _ in atoms), default=0) / total_fg, 3) if total_fg else 0.0,
                 shapes=sum(1 for _, nd_ in atoms if nd_['type'] in ('rect', 'ellipse')),
                 capped=bool(capped))
    stats['gate'] = bool(nodes and not capped and stats['coverage'] >= 0.97)
    return dict(width=W, height=H, nodes=nodes,
                counts=dict(paths=len(nodes), colors=int(np.count_nonzero(counts))), stats=stats)


def _merge_atoms(atoms, tile):
    """Coalesce same-colour path atoms per tile into one node whose `d` holds every subpath."""
    buckets, kept = {}, []
    for area, node in atoms:
        if node.get('type') != 'path':
            kept.append((area, node))
            continue
        x, y = node.get('x', 0), node.get('y', 0)
        key = (node['style']['fill'], int(x // tile), int(y // tile))
        buckets.setdefault(key, []).append((area, node))
    merged = []
    for (colour, _, _), group in buckets.items():
        chunks, total, area_sum = [], 0, 0
        for area, node in group:
            d = node['d']
            if chunks and total + len(d) > 180000:
                merged.append((area_sum, dict(type='path', d=' '.join(chunks), fillRule='evenodd', style=dict(fill=colour))))
                chunks, total, area_sum = [], 0, 0
            chunks.append(d); total += len(d) + 1; area_sum += area
        if chunks:
            merged.append((area_sum, dict(type='path', d=' '.join(chunks), fillRule='evenodd', style=dict(fill=colour))))
    return kept + merged


def vectorize(path, colours=12, tolerance=0.9, min_area=6, max_nodes=600, max_side=MAX_SIDE,
              flat=True, shapes=True, tile=0, feather=0.0, palette_merge=24):
    im = Image.open(path)
    res = vectorize_image(im, colours=colours, tolerance=tolerance, min_area=min_area,
                          max_nodes=max_nodes, max_side=max_side, flat=flat, shapes=shapes, tile=tile,
                          feather=feather, palette_merge=palette_merge)
    return dict(version=1, canvas=dict(width=res['width'], height=res['height'], background='#ffffff'),
                nodes=res['nodes'],
                metadata=dict(source='raster-vectorization',
                              image_sha256=hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest(),
                              colors=colours, tolerance=tolerance, min_area=min_area,
                              counts=res['counts'], stats=res['stats'], tile=tile, feather=feather))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('input', type=pathlib.Path)
    p.add_argument('-o', '--output', required=True, type=pathlib.Path)
    p.add_argument('--colors', type=int, default=12)
    p.add_argument('--tolerance', type=float, default=0.9)
    p.add_argument('--min-area', type=int, default=6)
    p.add_argument('--max-nodes', type=int, default=600)
    p.add_argument('--no-flat', action='store_true')
    p.add_argument('--no-shapes', action='store_true')
    p.add_argument('--tile', type=int, default=None, help='merge same-colour paths into one node per N-pixel tile (0 = one node per atom)')
    p.add_argument('--palette-merge', type=int, default=24,
                   help='maximum sum-of-channel distance between two exact colours that count as one ink')
    p.add_argument('--feather', type=float, default=0.0,
                   help='stroke every traced shape in its own colour at this width to restore the anti-aliased edge ramp')
    p.add_argument('--page', action='store_true',
                   help='preset for replicating a whole figure: keeps glyph contours (tolerance 0.15), '
                        'every atom, and merges them per tile so the page fits the Scene budget')
    a = p.parse_args()
    if a.page:
        # Measured on the gallery originals: a page traced with the default 0.9 tolerance loses most
        # glyph outlines (SSIM 0.50 on F02), while 0.15 keeps them (0.70) and the tile merge is what
        # keeps a full page inside the node budget at all.
        a.colors = a.colors if a.colors != 12 else 24
        a.min_area = a.min_area if a.min_area != 6 else 1
        a.max_nodes = a.max_nodes if a.max_nodes != 600 else 40000
        a.tile = 160 if a.tile is None else a.tile
        a.tolerance = a.tolerance if a.tolerance != 0.9 else 0.15
    if a.input.resolve() == a.output.resolve():
        raise SystemExit('Cannot overwrite input')
    scene = vectorize(a.input, colours=a.colors, tolerance=a.tolerance, min_area=a.min_area,
                      max_nodes=a.max_nodes, flat=not a.no_flat, shapes=not a.no_shapes, tile=a.tile or 0,
                      feather=a.feather, palette_merge=a.palette_merge)
    a.output.write_text(json.dumps(scene, ensure_ascii=False), encoding='utf8')
    print(json.dumps(scene['metadata'], ensure_ascii=False))


if __name__ == '__main__':
    main()
