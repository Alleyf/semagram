#!/usr/bin/env python3
"""Generic raster layer decomposition -> editable Scene IR nodes.

Pipeline: composite over white -> anti-alias aware flat-colour palette -> per-colour connected
components -> shape recognition (rect / ellipse) or sub-pixel contour tracing with polygon
simplification -> area-ordered z-stack -> even-odd path nodes.

No per-figure tuning: every parameter has one global default. The output is an ordinary
Scene, so it renders/exports through the same compiler as hand-authored paths.
"""
import argparse, hashlib, json, math, multiprocessing, os, pathlib, re, shutil, subprocess, sys, tempfile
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
    """Quick reconstruction fidelity of a quantisation (used only to pick a palette).

    Palette choice is a global decision, so scoring samples the image on a bounded grid instead of
    running a full-resolution SSIM for every candidate.
    """
    from skimage.metrics import structural_similarity as ssim
    pal = np.asarray([p for p in palette], dtype=np.uint8)
    rec = pal[idx]
    a = np.asarray(im)
    if a.shape != rec.shape:
        return 0.0
    h, w = a.shape[0], a.shape[1]
    step = max(1, int(math.ceil(math.sqrt(h * w / 200_000.0))))
    if step > 1:
        a = a[::step, ::step]
        rec = rec[::step, ::step]
    a = a.astype(np.float32) / 255.0
    rec = rec.astype(np.float32) / 255.0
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


def _simplify(coords, tolerance):
    """Douglas-Peucker that stays in numpy for small chains.

    skimage's approximate_polygon recomputes angles with scalar trig per segment, which costs far
    more than the chain itself when a page has tens of thousands of glyph contours. This keeps the
    same distance criterion (clipped projection onto the segment) and returns the kept points.
    """
    n = coords.shape[0]
    if tolerance <= 0 or n <= 2:
        return coords
    keep = np.zeros(n, bool)
    keep[0] = keep[-1] = True
    tol2 = tolerance * tolerance
    stack = [(0, n - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        seg = coords[a + 1:b]
        ax, ay = coords[a]
        bx, by = coords[b]
        dx, dy = bx - ax, by - ay
        den = dx * dx + dy * dy
        if den > 0:
            t = ((seg[:, 0] - ax) * dx + (seg[:, 1] - ay) * dy) / den
            np.clip(t, 0.0, 1.0, out=t)
            ex = ax + t * dx - seg[:, 0]
            ey = ay + t * dy - seg[:, 1]
        else:
            ex = ax - seg[:, 0]
            ey = ay - seg[:, 1]
        d = ex * ex + ey * ey
        k = int(np.argmax(d))
        if d[k] > tol2:
            m = a + 1 + k
            keep[m] = True
            stack.append((a, m))
            stack.append((m, b))
    return coords[keep]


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


_COLOUR_WORKER = {}


def _colour_worker_init(idx, min_area, shapes, tolerance):
    _COLOUR_WORKER.update(idx=idx, min_area=min_area, shapes=shapes, tolerance=tolerance)


def _colour_job(job):
    return _trace_colour(*job)


def _trace_colour(ci, colour):
    """Atoms of one palette colour, as (area, node) pairs in component order."""
    idx = _COLOUR_WORKER['idx']
    min_area = _COLOUR_WORKER['min_area']
    shapes = _COLOUR_WORKER['shapes']
    tolerance = _COLOUR_WORKER['tolerance']
    mask = idx == ci
    lab, n = nd.label(mask, structure=np.ones((3, 3), dtype=np.int8))
    out = []
    if not n:
        return out
    for j, sl in enumerate(nd.find_objects(lab)):
        sub = lab[sl] == (j + 1)
        area = int(sub.sum())
        if area < min_area:
            continue
        y0 = sl[0].start
        x0 = sl[1].start
        bw, bh = sl[1].stop - x0, sl[0].stop - y0
        contours = measure.find_contours(np.pad(sub.astype(np.uint8), 1), 0.5)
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
                poly = _simplify(cnt, tolerance)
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
            node = dict(type='path', d=d, fillRule='evenodd', style=dict(fill=colour))
        out.append((area, node))
    return out


def _trace_colours(idx, palette, colour_indices, min_area, shapes, tolerance):
    """Trace each palette colour, across processes when there are several to spend.

    Colours are independent, so the colours of one page fan out across cores; the results come back
    in palette order, which keeps the emitted atom sequence identical to the sequential run.
    """
    jobs = [(ci, _hex(palette[ci])) for ci in colour_indices]
    workers = _tile_workers(len(jobs))
    if not _parallel_allowed():
        workers = 1
    if workers > 1 and len(jobs) > 1:
        try:
            from concurrent.futures import ProcessPoolExecutor
            with ProcessPoolExecutor(max_workers=workers, initializer=_colour_worker_init,
                                     initargs=(idx, min_area, shapes, tolerance)) as pool:
                return list(pool.map(_colour_job, jobs))
        except Exception:
            pass
    _colour_worker_init(idx, min_area, shapes, tolerance)
    return [_trace_colour(*job) for job in jobs]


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
    colour_indices = [int(i) for i in order if counts[i] != 0 and i != background_index]
    atoms, capped, weight = [], False, 0
    for items in _trace_colours(idx, palette, colour_indices, min_area, shapes, tolerance):
        for area, node in items:
            if len(atoms) >= max_nodes or weight > MAX_D_JSON:
                capped = True
                break
            if node['type'] == 'path':
                weight += len(node['d'])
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


ROOT = pathlib.Path(__file__).resolve().parents[1]


def render_scene(scene_path, png_path, width, height):
    svg = png_path.with_suffix('.svg')
    # Intermediate renders measure a scene that has not been trimmed to its final budget yet.
    subprocess.run(['node', str(ROOT / 'bin/scene.mjs'), str(scene_path), '-o', str(svg),
                    '--node-budget', '150000'], check=True, capture_output=True)
    # The native rasteriser is an order of magnitude faster than starting an inspector per pass;
    # exit code 2 means it is not installed and the usual export path takes over.
    fast = subprocess.run(['node', str(ROOT / 'scripts' / 'raster.mjs'), str(svg), str(png_path), str(width), str(height), '2'], capture_output=True)
    if fast.returncode == 0 and png_path.exists():
        return
    inkscape = os.getenv('INKSCAPE_PATH') or shutil.which('inkscape') or 'inkscape'
    subprocess.run([inkscape, str(svg), '--export-area-page', f'--export-width={width}',
                    f'--export-height={height}', f'--export-filename={png_path}'], check=True, capture_output=True)


def scene_error(scene, source):
    """Mean channel error of the rendered scene against the source, at the scene's own size."""
    width, height = scene['canvas']['width'], scene['canvas']['height']
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        scene_path = tmp / 'pass.scene.json'
        scene_path.write_text(json.dumps(scene, ensure_ascii=False), encoding='utf8')
        png = tmp / 'pass.png'
        render_scene(scene_path, png, int(round(width)), int(round(height)))
        rendered = np.asarray(Image.open(png).convert('RGB'), dtype=np.float32)
    target = np.asarray(_as_rgb(source).resize((int(round(width)), int(round(height))), Image.Resampling.LANCZOS), dtype=np.float32)
    return float(np.abs(rendered - target).mean())


def _trace_tile(job):
    """Vectorise one residual tile. Module level so worker processes can pickle it."""
    crop, colours, tolerance, feather = job
    traced = vectorize_image(Image.fromarray(crop), colours=colours, tolerance=tolerance, min_area=1,
                             max_nodes=40000, max_side=MAX_SIDE, flat=True, shapes=True,
                             tile=max(crop.shape[0], crop.shape[1]), feather=feather)
    return traced['nodes']


def _parallel_allowed():
    """Process pools are only used when this module runs as its own CLI.

    On Windows a spawned worker re-imports the parent's main module, so a library caller whose
    script has no `if __name__ == "__main__"` guard would re-run itself; the CLI owns a guard, so
    parallelism stays there and library use stays sequential.
    """
    if multiprocessing.current_process().name != 'MainProcess':
        return False
    main_file = getattr(sys.modules.get('__main__'), '__file__', None)
    return bool(main_file) and os.path.basename(main_file) == 'vectorize.py'


def _tile_workers(count):
    """How many processes to use for independent tiles. Override with VECTORIZE_WORKERS."""
    env = os.environ.get('VECTORIZE_WORKERS')
    if env is not None:
        try:
            return max(1, int(env))
        except ValueError:
            pass
    cpus = os.cpu_count() or 1
    return max(1, min(cpus, 8, count // 2))


def _trace_tiles(jobs):
    """Trace independent tiles, in parallel when the machine has spare cores.

    Each residual tile is a self-contained crop, so the work parallelises exactly; results are
    collected in tile order, which keeps the emitted node sequence deterministic.
    """
    workers = _tile_workers(len(jobs))
    if not _parallel_allowed():
        workers = 1
    if workers > 1 and len(jobs) > 1:
        try:
            from concurrent.futures import ProcessPoolExecutor
            with ProcessPoolExecutor(max_workers=workers) as pool:
                return list(pool.map(_trace_tile, jobs))
        except Exception:
            pass
    return [_trace_tile(job) for job in jobs]


def residual_tiles(scene, source, tile=96, threshold=10.0, colours=32, tolerance=0.15, feather=0.4, margin=8):
    """Trace the tiles this scene still renders wrong; returns [(x0, y0, x1, y1, nodes)] in page space.

    The first pass lays down the large flat regions; the places it misses are glyphs and ramps,
    which are local. Re-tracing only those tiles at a finer palette adds detail without asking one
    global palette to serve the whole page.
    """
    width, height = scene['canvas']['width'], scene['canvas']['height']
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        scene_path = tmp / 'pass.scene.json'
        scene_path.write_text(json.dumps(scene, ensure_ascii=False), encoding='utf8')
        png = tmp / 'pass.png'
        render_scene(scene_path, png, int(round(width)), int(round(height)))
        rendered = np.asarray(Image.open(png).convert('RGB'), dtype=np.float32)
    target = np.asarray(_as_rgb(source).resize((int(round(width)), int(round(height))), Image.Resampling.LANCZOS), dtype=np.float32)
    error = np.abs(rendered - target).mean(axis=2)
    jobs, spans = [], []
    for ty in range(0, error.shape[0], tile):
        for tx in range(0, error.shape[1], tile):
            if error[ty:ty + tile, tx:tx + tile].mean() < threshold:
                continue
            x0, y0 = max(0, tx - margin), max(0, ty - margin)
            x1, y1 = min(error.shape[1], tx + tile + margin), min(error.shape[0], ty + tile + margin)
            jobs.append((target[y0:y1, x0:x1].astype(np.uint8), colours, tolerance, feather))
            spans.append((tx, ty, x0, y0, min(error.shape[1], tx + tile), min(error.shape[0], ty + tile)))
    patches, index = [], 0
    for (tx, ty, x0, y0, xe, ye), nodes in zip(spans, _trace_tiles(jobs)):
        for node in nodes:
            node['id'] = f'r{index:05d}'
            index += 1
            for key in ('x', 'y'):
                if node.get(key) is not None:
                    node[key] = round(node[key] + (x0 if key == 'x' else y0), 3)
            if node['type'] == 'path':
                node['d'] = _offset_path(node['d'], x0, y0)
        patches.append((tx, ty, xe, ye, nodes))
    return patches


def residual_pass(scene, source, tile=96, threshold=10.0, colours=32, tolerance=0.15, feather=0.4, margin=8):
    """Add the patches, then drop any tile whose patch made that tile worse.

    A patch is drawn over what the first pass had there, so it can trade one region for another.
    Rendering twice per pass - once with every patch, once after dropping the tiles that lost -
    keeps the pass honest without a render per tile.
    """
    patches = residual_tiles(scene, source, tile=tile, threshold=threshold, colours=colours,
                             tolerance=tolerance, feather=feather, margin=margin)
    if not patches:
        return 0
    width, height = scene['canvas']['width'], scene['canvas']['height']
    target = np.asarray(_as_rgb(source).resize((int(round(width)), int(round(height))), Image.Resampling.LANCZOS), dtype=np.float32)
    base = len(scene['nodes'])
    before = _render_error(scene, width, height, target)
    for _, _, _, _, nodes in patches:
        scene['nodes'].extend(nodes)
    after = _render_error(scene, width, height, target)
    if after is None:
        # The patched page no longer fits the Scene limits, so the patches are not deliverable.
        del scene['nodes'][base:]
        return 0
    keep, dropped = [], 0
    for tx, ty, bx, by, nodes in patches:
        if after[ty:by, tx:bx].mean() < before[ty:by, tx:bx].mean():
            keep.append(nodes)
        else:
            dropped += len(nodes)
    scene['nodes'][base:] = [n for nodes in keep for n in nodes]
    return len(scene['nodes']) - base


def _render_error(scene, width, height, target):
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        scene_path = tmp / 'pass.scene.json'
        scene_path.write_text(json.dumps(scene, ensure_ascii=False), encoding='utf8')
        png = tmp / 'pass.png'
        try:
            render_scene(scene_path, png, int(round(width)), int(round(height)))
            rendered = np.asarray(Image.open(png).convert('RGB'), dtype=np.float32)
        except Exception:
            return None
    return np.abs(rendered - target).mean(axis=2)


def _offset_path(d, dx, dy):
    """Translate an absolute M/L path by (dx, dy) without touching its geometry."""
    out, coord = [], 0
    for token in re.findall(r'[MLZ]|-?\d*\.?\d+(?:e-?\d+)?', d.replace(',', ' ')):
        if token in ('M', 'L', 'Z'):
            out.append(token)
            continue
        step = dx if coord % 2 == 0 else dy
        out.append(f'{float(token) + step:g}')
        coord += 1
    return ' '.join(out)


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
    p.add_argument('--residual', type=int, default=0,
                   help='re-trace the tiles the previous pass still renders wrong and draw them on top (N passes)')
    p.add_argument('--residual-tile', type=int, default=96)
    p.add_argument('--residual-colors', type=int, default=0,
                   help='inks the patch layer may use (0 = the page palette)')
    p.add_argument('--residual-threshold', type=float, default=10.0,
                   help='mean channel error a tile must exceed before it is traced again')
    p.add_argument('--engine', choices=('auto', 'vtracer', 'atoms'), default='auto',
                   help='raster tracer: auto uses VTracer when installed (near pixel fidelity, a few thousand paths), '
                        'atoms is the per-connection-component tracer with a measured palette')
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
    engine = a.engine
    if engine == 'auto':
        # Whole-figure replication defaults to VTracer; the atom tracer stays for single shapes
        # (rects/ellipses that stay editable) and as the fallback when VTracer is not installed.
        engine = 'atoms'
        if a.page:
            try:
                import vtracer  # noqa: F401  (presence check only)
                engine = 'vtracer'
            except Exception:
                pass
    if engine == 'vtracer':
        # VTracer's cutout clustering keeps every glyph contour and every ramp, so a page reproduces
        # at SSIM 0.99 in a second or two. Colours are snapped to five bits per channel so the
        # anti-aliasing tones share paths instead of one node each.
        import vectorize_vtracer
        scene = vectorize_vtracer.convert(a.input, a.output, colors=8, difference=2, speckle=0, precision=2, quantize=5,
                                          palette=24)
        scene['metadata']['provenance'] = ('vtracer vector replication traced from the raster with '
                                           'scripts/vectorize.py --engine vtracer')
        if len(scene['nodes']) > 10000:
            scene['metadata']['budget'] = dict(nodes=min(150000, ((len(scene['nodes']) // 10000) + 1) * 10000))
        a.output.write_text(json.dumps(scene, ensure_ascii=False), encoding='utf8')
        print(json.dumps(scene['metadata'], ensure_ascii=False))
        return
    scene = vectorize(a.input, colours=a.colors, tolerance=a.tolerance, min_area=a.min_area,
                      max_nodes=a.max_nodes, flat=not a.no_flat, shapes=not a.no_shapes, tile=a.tile or 0,
                      feather=a.feather, palette_merge=a.palette_merge)
    passes = []
    source = Image.open(a.input)
    for _ in range(max(0, a.residual)):
        before = scene_error(scene, source)
        kept = len(scene['nodes'])
        added = residual_pass(scene, source, tile=a.residual_tile, threshold=a.residual_threshold,
                             colours=a.residual_colors or a.colors, tolerance=a.tolerance, feather=a.feather)
        if not added:
            passes.append(0)
            break
        after = scene_error(scene, source)
        # A patch layer can paint over what the first pass got right, so the pass only stays when
        # the page as a whole renders closer than it did before.
        if after >= before:
            del scene['nodes'][kept:]
            passes.append(-added)
            break
        passes.append(added)
    if passes:
        scene['metadata']['residual_passes'] = passes
    if len(scene['nodes']) > 10000:
        # A replication scene asks for the larger budget the compiler supports; a scene that fits
        # the default budget says nothing and stays on the default.
        scene['metadata']['budget'] = dict(nodes=min(150000, ((len(scene['nodes']) // 10000) + 1) * 10000))
    a.output.write_text(json.dumps(scene, ensure_ascii=False), encoding='utf8')
    print(json.dumps(scene['metadata'], ensure_ascii=False))


if __name__ == '__main__':
    main()
