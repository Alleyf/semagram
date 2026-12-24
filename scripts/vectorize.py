#!/usr/bin/env python3
"""Generic raster layer decomposition -> editable Scene IR nodes.

Pipeline: composite over white -> anti-alias aware flat-colour palette -> per-colour connected
components -> shape recognition (rect / ellipse) or sub-pixel contour tracing with polygon
simplification -> area-ordered z-stack -> nonzero-winding path nodes. Dense figures (more
components than the node budget) collapse into one multi-subpath layer per colour.

No per-figure tuning: every parameter has one global default. The output is an ordinary
Scene, so it renders/exports through the same compiler as hand-authored paths.
"""
import argparse, hashlib, json, pathlib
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
    bg = {int(i) for i in range(len(palette)) if len(palette[int(i)]) >= 3 and min(palette[int(i)]) >= 244}
    total = int(counts.sum() - sum(int(counts[i]) for i in bg))
    st = np.ones((3, 3), dtype=np.int8)
    areas = []
    for i in order:
        if int(i) in bg or counts[i] == 0:
            continue
        lab, n = nd.label(idx == i, structure=st)
        if not n:
            continue
        sizes = np.bincount(lab.ravel())[1:]
        areas.extend(int(s) for s in sizes if s >= min_area)
    areas.sort(reverse=True)
    return sum(areas[:max_nodes]) / total if total else 1.0


def _choose_quantisation(im, colours, flat, min_area=6, max_nodes=600):
    """Pick the palette with the higher expected fidelity (recon SSIM x coverable ratio)."""
    base = _quantise(im, colours)
    if not flat:
        return base
    try:
        fp = _flat_palette(im, colours)
    except Exception:
        return base
    try:
        sb = _recon_ssim(im, base[0], base[1]) * _coverage_estimate(base[0], base[1], min_area, max_nodes)
        sf = _recon_ssim(im, fp[0], fp[1]) * _coverage_estimate(fp[0], fp[1], min_area, max_nodes)
        return fp if sf > sb else base
    except Exception:
        return base


def _component_count(idx, i, min_area, st):
    lab, n = nd.label(idx == i, structure=st)
    if not n:
        return 0
    sizes = np.bincount(lab.ravel())[1:]
    return int((sizes >= min_area).sum())


def _ellipse_fit(sub):
    """True when the component mask is itself an ellipse (IoU against the inscribed ellipse)."""
    h, w = sub.shape
    if w < 3 or h < 3:
        return False
    yy, xx = np.mgrid[0:h, 0:w]
    ell = ((xx + 0.5 - w / 2.0) / (w / 2.0)) ** 2 + ((yy + 0.5 - h / 2.0) / (h / 2.0)) ** 2 <= 1.0
    union = int((sub | ell).sum())
    return union > 0 and int((sub & ell).sum()) / union >= 0.9


def _contour_parts(contours, x0, y0, tolerance):
    parts = []
    for cnt in contours:
        if cnt.shape[0] < 4:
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
    return parts


def _vectorize_layers(idx, palette, counts, order, background, total_fg, min_area, tolerance, shapes):
    """Dense figures: one colour layer per palette entry, each a multi-subpath path node.

    Large solid components still become editable rect / ellipse nodes; everything else of that
    colour is packed into chunked path nodes (<= 190k chars each, nonzero winding so the native
    PPTX exporter accepts them). Coverage stays complete without a per-component node cap; when
    the total path budget is exceeded the polygon tolerance is relaxed until it fits.
    """
    st = np.ones((3, 3), dtype=np.int8)
    colours = []
    for i in order:
        if counts[i] == 0 or int(i) in background:
            continue
        mask = idx == i
        lab, n = nd.label(mask, structure=st)
        if n == 0:
            continue
        colour = _hex(palette[i])
        shapes_out, traced = [], []
        for j, sl in enumerate(nd.find_objects(lab)):
            sub = lab[sl] == (j + 1)
            area = int(sub.sum())
            if area < min_area:
                continue
            y0, x0 = sl[0].start, sl[1].start
            bw, bh = sl[1].stop - x0, sl[0].stop - y0
            contours = measure.find_contours(np.pad(sub.astype(np.uint8), 1), 0.5)
            if shapes and len(contours) == 1 and bw >= 3 and bh >= 3:
                if area / float(bw * bh) >= 0.93:
                    shapes_out.append((area, dict(type='rect', x=x0, y=y0, width=bw, height=bh, style=dict(fill=colour))))
                    continue
                if _ellipse_fit(sub):
                    shapes_out.append((area, dict(type='ellipse', x=x0, y=y0, width=bw, height=bh, style=dict(fill=colour))))
                    continue
            traced.append((contours, x0, y0, area))
        colours.append((int(counts[i]), colour, shapes_out, traced))

    tol = tolerance
    while True:
        layers, weight, subpaths = [], 0, 0
        for z, colour, shapes_out, traced in colours:
            parts = []
            for contours, x0, y0, area in traced:
                for k, p in enumerate(_contour_parts(contours, x0, y0, tol)):
                    parts.append((p, area if k == 0 else 0))
            chunks, cur, cur_len, cur_area = [], [], 0, 0
            for p, area in parts:
                if cur and cur_len + len(p) + 1 > 190000:
                    chunks.append((' '.join(cur), cur_area))
                    cur, cur_len, cur_area = [], 0, 0
                cur.append(p)
                cur_len += len(p) + 1
                cur_area += area
            if cur:
                chunks.append((' '.join(cur), cur_area))
            for d, area in chunks:
                weight += len(d)
                subpaths += d.count('M')
                layers.append((z, area, dict(type='path', d=d, fillRule='nonzero', style=dict(fill=colour))))
            for area, node in shapes_out:
                layers.append((z, area, node))
        if weight <= MAX_D_JSON or tol >= 8.0:
            break
        tol = round(tol * 1.5, 3)
    capped = weight > MAX_D_JSON
    layers.sort(key=lambda t: (-t[0], t[2]['type']))
    nodes = []
    for k, (_, _, node) in enumerate(layers):
        node['id'] = f'a{k:04d}'
        nodes.append(node)
    stats = dict(atoms=len(nodes),
                 coverage=round(sum(a for _, a, _ in layers) / total_fg, 4) if total_fg else 1.0,
                 small_atom_ratio=0.0,
                 max_atom_share=round(max((a for _, a, _ in layers), default=0) / total_fg, 3) if total_fg else 0.0,
                 shapes=sum(1 for _, _, nd_ in layers if nd_['type'] in ('rect', 'ellipse')),
                 layers=len({nd_['style']['fill'] for _, _, nd_ in layers if nd_['type'] == 'path'}),
                 subpaths=subpaths,
                 tolerance=tol,
                 capped=bool(capped))
    stats['gate'] = bool(nodes and not capped and stats['coverage'] >= 0.97)
    return dict(width=None, height=None, nodes=nodes,
                counts=dict(paths=len(nodes), colors=int(np.count_nonzero(counts))), stats=stats)


def vectorize_image(im, colours=12, tolerance=0.9, min_area=6, max_nodes=600, max_side=MAX_SIDE,
                    flat=True, shapes=True, layered=None):
    """Decompose a PIL image into atomised nodes (pixel space of the image).

    Sparse figures become one node per connected component (rect / ellipse / path). Dense
    figures (more components than the node budget) switch to colour layers: every colour is one
    or more multi-subpath path nodes, so coverage stays complete without blowing the node cap.
    """
    im = _as_rgb(im)
    W, H = im.size
    if max(W, H) > max_side:
        s = max_side / max(W, H)
        im = im.resize((max(1, round(W * s)), max(1, round(H * s))), Image.Resampling.LANCZOS)
    idx, palette = _choose_quantisation(im, colours, flat, min_area, max_nodes)
    counts = np.bincount(idx.ravel(), minlength=len(palette))
    order = np.argsort(-counts)
    background = {int(i) for i in range(len(palette)) if len(palette[int(i)]) >= 3 and min(palette[int(i)]) >= 244}
    total_fg = int(counts.sum() - sum(int(counts[i]) for i in background))
    st = np.ones((3, 3), dtype=np.int8)
    if layered is None:
        total_components = sum(_component_count(idx, int(i), min_area, st) for i in order if counts[i] and int(i) not in background)
        layered = total_components > max_nodes
    if layered:
        res = _vectorize_layers(idx, palette, counts, order, background, total_fg, min_area, tolerance, shapes)
        res['width'], res['height'] = W, H
        return res
    atoms, capped, weight = [], False, 0
    for i in order:
        if counts[i] == 0 or int(i) in background:
            continue
        mask = idx == i
        lab, n = nd.label(mask, structure=st)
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
                if area / float(bw * bh) >= 0.93:
                    node = dict(type='rect', x=x0, y=y0, width=bw, height=bh, style=dict(fill=colour))
                elif _ellipse_fit(sub):
                    node = dict(type='ellipse', x=x0, y=y0, width=bw, height=bh, style=dict(fill=colour))
            if node is None:
                parts = _contour_parts(contours, x0, y0, tolerance)
                if not parts:
                    continue
                d = ' '.join(parts)
                if len(d) > 190000:
                    continue
                weight += len(d)
                node = dict(type='path', d=d, fillRule='nonzero', style=dict(fill=colour))
            atoms.append((area, node))
        if capped:
            break
    # z-order: large atoms first (bottom), small atoms last (top)
    atoms.sort(key=lambda t: (-t[0], t[1]['type']))
    nodes = []
    for k, (area, node) in enumerate(atoms):
        node['id'] = f'a{k:04d}'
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


def vectorize(path, colours=12, tolerance=0.9, min_area=6, max_nodes=600, max_side=MAX_SIDE,
              flat=True, shapes=True):
    im = Image.open(path)
    res = vectorize_image(im, colours=colours, tolerance=tolerance, min_area=min_area,
                          max_nodes=max_nodes, max_side=max_side, flat=flat, shapes=shapes)
    return dict(version=1, canvas=dict(width=res['width'], height=res['height'], background='#ffffff'),
                nodes=res['nodes'],
                metadata=dict(source='raster-vectorization',
                              image_sha256=hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest(),
                              colors=colours, tolerance=tolerance, min_area=min_area,
                              counts=res['counts'], stats=res['stats']))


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
    a = p.parse_args()
    if a.input.resolve() == a.output.resolve():
        raise SystemExit('Cannot overwrite input')
    scene = vectorize(a.input, colours=a.colors, tolerance=a.tolerance, min_area=a.min_area,
                      max_nodes=a.max_nodes, flat=not a.no_flat, shapes=not a.no_shapes)
    a.output.write_text(json.dumps(scene, ensure_ascii=False), encoding='utf8')
    print(json.dumps(scene['metadata'], ensure_ascii=False))


if __name__ == '__main__':
    main()
