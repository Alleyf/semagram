#!/usr/bin/env python3
"""Measure a reference figure and emit a semantic rewrite skeleton.

A raster has no structure to import: tracing it produces anonymous paths that nobody can edit and
that no deck can carry. What a rewrite needs is the opposite — the *boxes, rules, and text lines*
the figure is made of, in the figure's own coordinates, so a person (or an agent) can name each one
and type its label. This script measures exactly those and writes a `.sema` skeleton plus a JSON
report; the text itself is left as a placeholder because reading it is the author's job.

    python scripts/rewrite_skeleton.py ref.png -o figure.sema [--json report.json]

The measurements reuse what the replication rounds established: a figure is painted in a handful of
flat inks (so the palette comes from the exact colour histogram, not a median cut), panels are large
light components, rules are long thin components, and a text line's ink height maps to a font size
through the cap-height ratio of the metric-compatible substitute.
"""
import argparse, json, math, pathlib, sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

CAP_RATIO = 0.72          # Arial cap height / em; ink height of a line without descenders
LINE_RATIO = 0.95         # ink height of a line with ascenders and descenders / em
MIN_PANEL_SHARE = 0.004   # a panel covers at least this share of the page
MIN_TEXT_INK = 3          # fewer dark pixels than this is noise, not a line


def _rgb(im):
    return np.asarray(im.convert('RGB'), dtype=np.int16)


def _hex(rgb):
    return '#%02x%02x%02x' % tuple(int(v) for v in rgb)


def palette(a, limit=16):
    """Exact colours the drawing uses, most frequent first (anti-aliasing tones fall below the floor)."""
    flat = a.reshape(-1, 3)
    key = (flat[:, 0].astype(np.int32) << 16) | (flat[:, 1].astype(np.int32) << 8) | flat[:, 2]
    uniq, counts = np.unique(key, return_counts=True)
    floor = max(16, flat.shape[0] // 4000)
    out = []
    for k in np.argsort(-counts):
        if counts[k] < floor or len(out) >= limit:
            break
        out.append((int((uniq[k] >> 16) & 255), int((uniq[k] >> 8) & 255), int(uniq[k] & 255), int(counts[k])))
    return out


def _luma(rgb):
    return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]


def panels(a, pal, page_area):
    """Large tinted regions: the cards, panels, and banners a figure is divided into.

    The page background is the most frequent colour and is skipped; so is every tone within a few
    levels of it, because a white card on a white page is a *bordered* region, not a fill, and the
    border is what the author draws.
    """
    found = []
    bg = pal[0][:3] if pal else (255, 255, 255)
    for r, g, b, count in pal:
        if count < page_area * MIN_PANEL_SHARE or _luma((r, g, b)) < 200:
            continue
        if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) <= 12:
            continue
        mask = (a[:, :, 0] == r) & (a[:, :, 1] == g) & (a[:, :, 2] == b)
        lab, n = nd.label(mask)
        if not n:
            continue
        for sl in nd.find_objects(lab):
            h = sl[0].stop - sl[0].start
            w = sl[1].stop - sl[1].start
            if w * h < page_area * MIN_PANEL_SHARE:
                continue
            # A panel is a filled area, not a thin band of background between two strokes.
            if min(w, h) < 12:
                continue
            found.append(dict(kind='panel', x=int(sl[1].start), y=int(sl[0].start), w=int(w), h=int(h),
                              fill=_hex((r, g, b)), area=int(w * h)))
    found.sort(key=lambda p: -p['area'])
    return found


def rules(a, pal, frames_=()):
    """Long thin dark components: separators, underlines, and dashed dividers."""
    found = []
    for r, g, b, count in pal:
        if _luma((r, g, b)) > 190:
            continue
        mask = (a[:, :, 0] == r) & (a[:, :, 1] == g) & (a[:, :, 2] == b)
        lab, n = nd.label(mask, structure=np.ones((3, 3), dtype=np.int8))
        if not n:
            continue
        for sl in nd.find_objects(lab):
            h = sl[0].stop - sl[0].start
            w = sl[1].stop - sl[1].start
            if max(w, h) < 40 or min(w, h) > 6:
                continue
            if max(w, h) / max(1, min(w, h)) < 8:
                continue
            x0, y0 = sl[1].start, sl[0].start
            # A box border is not a divider: skip anything lying on a frame edge.
            on_frame = any(
                (abs(y0 - f['y']) <= 3 or abs(y0 + h - (f['y'] + f['h'])) <= 3) and x0 >= f['x'] - 3 and x0 + w <= f['x'] + f['w'] + 3
                or (abs(x0 - f['x']) <= 3 or abs(x0 + w - (f['x'] + f['w'])) <= 3) and y0 >= f['y'] - 3 and y0 + h <= f['y'] + f['h'] + 3
                for f in frames_)
            if on_frame:
                continue
            found.append(dict(kind='rule', x=int(x0), y=int(y0), w=int(w), h=int(h),
                              stroke=_hex((r, g, b))))
    return found


def text_lines(a, ink_threshold=150, min_height=5):
    """Ink components clustered into lines, with the font size their height implies.

    A whole-page row projection merges every column into one band, so the components are clustered
    first: two glyph boxes belong to the same line when they overlap vertically and sit within a
    glyph gap of each other. Clustering is transitive (union-find), so a line does not split when a
    wide glyph bridges two neighbours.
    """
    dark = (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]) < ink_threshold
    lab, n = nd.label(dark, structure=np.ones((3, 3), dtype=np.int8))
    if not n:
        return []
    boxes = []
    for sl in nd.find_objects(lab):
        h = sl[0].stop - sl[0].start
        w = sl[1].stop - sl[1].start
        # Dashed borders, arrow shafts, and stray dots are not glyphs: a glyph is a compact blob.
        if h < 4 or w < 3 or h > 40 or max(w, h) / max(1, min(w, h)) > 8:
            continue
        boxes.append((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
    boxes.sort(key=lambda b: (b[1], b[0]))
    parent = list(range(len(boxes)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def union(i, j):
        ri, rj = find(i), find(j)
        if ri != rj:
            parent[rj] = ri

    for i, b in enumerate(boxes):
        for j in range(i + 1, len(boxes)):
            c = boxes[j]
            if c[1] > b[3] + 2:
                break
            overlap = min(b[3], c[3]) - max(b[1], c[1])
            if overlap < 0.5 * min(b[3] - b[1], c[3] - c[1]):
                continue
            gap = max(c[0] - b[2], b[0] - c[2])
            if gap > max(6, 0.8 * min(b[3] - b[1], c[3] - c[1])):
                continue
            union(i, j)
    groups = {}
    for i, b in enumerate(boxes):
        groups.setdefault(find(i), []).append(b)
    out = []
    for members in groups.values():
        x0 = min(b[0] for b in members); y0 = min(b[1] for b in members)
        x1 = max(b[2] for b in members); y1 = max(b[3] for b in members)
        h = y1 - y0
        if h < min_height or h > 40 or x1 - x0 < 8:
            continue
        # A line of type fills a fair share of its box; a sparse box is part of an icon.
        ink = int(dark[y0:y1, x0:x1].sum())
        if ink < 0.12 * (x1 - x0) * h:
            continue
        out.append(dict(kind='text', x=int(x0), y=int(y0), w=int(x1 - x0), h=int(h),
                        size=round(h / LINE_RATIO, 1)))
    out.sort(key=lambda t: (t['y'], t['x']))
    return out


def frames(a, ink_threshold=170, min_share=0.002):
    """Boxes drawn as outlines: the regions the strokes enclose.

    A card on a white page has no fill of its own, so it is found from the outside in: flood the
    page background, and whatever white is left is inside a border. The border colour is sampled
    from the stroke pixels on the region's own edge.
    """
    dark = (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]) < ink_threshold
    h, w = dark.shape
    free = ~dark
    lab, n = nd.label(free)
    if not n:
        return []
    edge = set(lab[0, :].tolist()) | set(lab[-1, :].tolist()) | set(lab[:, 0].tolist()) | set(lab[:, -1].tolist())
    page = w * h
    out = []
    for k, sl in enumerate(nd.find_objects(lab), start=1):
        if k in edge:
            continue
        bh = sl[0].stop - sl[0].start
        bw = sl[1].stop - sl[1].start
        if bw * bh < page * min_share or min(bw, bh) < 10:
            continue
        # Sample the stroke just outside the region to name its colour.
        y0, y1 = max(0, sl[0].start - 2), min(h, sl[0].stop + 2)
        x0, x1 = max(0, sl[1].start - 2), min(w, sl[1].stop + 2)
        ring = dark[y0:y1, x0:x1]
        if not ring.any():
            continue
        px = a[y0:y1, x0:x1][ring]
        stroke = _hex(np.median(px, axis=0))
        out.append(dict(kind='frame', x=int(sl[1].start), y=int(sl[0].start), w=int(bw), h=int(bh), stroke=stroke))
    out.sort(key=lambda f: -f['w'] * f['h'])
    return out


def arrows(a, ink_threshold=170, min_len=18, max_thick=12):
    """Straight connectors: long components whose shaft is thin along most of its length.

    A connector often touches the label beside it, so the bounding box can be thicker than the
    shaft; the test is the share of thin cross-sections, not the box.
    """
    dark = (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]) < ink_threshold
    lab, n = nd.label(dark, structure=np.ones((3, 3), dtype=np.int8))
    out = []
    if not n:
        return out
    for k, sl in enumerate(nd.find_objects(lab), start=1):
        bh = sl[0].stop - sl[0].start
        bw = sl[1].stop - sl[1].start
        length, thick = max(bw, bh), min(bw, bh)
        if length < min_len or thick > max_thick or length / max(1, thick) < 3:
            continue
        sub = lab[sl] == k
        if sub.sum() < length * 0.5:
            continue
        horizontal = bw >= bh
        cross = sub.sum(axis=0) if horizontal else sub.sum(axis=1)
        thin = float((cross <= 5).mean())
        if thin < 0.6:
            continue
        px = a[sl][sub]
        stroke = _hex(np.median(px, axis=0))
        if horizontal:
            y = sl[0].start + bh / 2
            head = 'start' if sub[:, :2].sum() > sub[:, -2:].sum() * 1.6 else 'end'
            out.append(dict(kind='arrow', x1=int(sl[1].start), y1=round(y, 1), x2=int(sl[1].stop), y2=round(y, 1), stroke=stroke, head=head))
        else:
            x = sl[1].start + bw / 2
            head = 'start' if sub[:2, :].sum() > sub[-2:, :].sum() * 1.6 else 'end'
            out.append(dict(kind='arrow', x1=round(x, 1), y1=int(sl[0].start), x2=round(x, 1), y2=int(sl[0].stop), stroke=stroke, head=head))
    return out


def skeleton(a, pal):
    H, W = a.shape[0], a.shape[1]
    page_area = W * H
    frames_ = frames(a)
    items = panels(a, pal, page_area) + frames_ + rules(a, pal, frames_) + arrows(a) + text_lines(a)
    return items


def to_sema(items, W, H, source):
    out = [f'# Semantic rewrite skeleton measured from {source}',
           f'# {W}x{H}. Every box, rule, and text line below is one editable node: replace the',
           '# placeholder labels with the real text and delete what the figure does not need.',
           f'canvas w={W} h={H} bg=#ffffff font=arial', '']
    panels = [i for i in items if i['kind'] == 'panel']
    frames_ = [i for i in items if i['kind'] == 'frame']
    rules = [i for i in items if i['kind'] == 'rule']
    arrows_ = [i for i in items if i['kind'] == 'arrow']
    texts = [i for i in items if i['kind'] == 'text']
    if panels:
        out.append('# --- panels and cards (largest first, so they stack bottom-up) ---')
        for i, p in enumerate(panels):
            out.append(f"rect id=p{i} x={p['x']} y={p['y']} w={p['w']} h={p['h']} fill={p['fill']}")
        out.append('')
    if frames_:
        out.append('# --- outlined boxes (cards, panels, notes) ---')
        for i, f in enumerate(frames_):
            out.append(f"rect id=f{i} x={f['x']} y={f['y']} w={f['w']} h={f['h']} fill=none stroke={f['stroke']} sw=1.4")
        out.append('')
    if arrows_:
        out.append('# --- connectors ---')
        for i, r in enumerate(arrows_):
            out.append(f"path id=c{i} d=\"M {r['x1']} {r['y1']} L {r['x2']} {r['y2']}\" stroke={r['stroke']} sw=1.4 arrow={r['head']}")
        out.append('')
    if rules:
        out.append('# --- rules and dividers ---')
        for i, r in enumerate(rules):
            if r['w'] >= r['h']:
                y = r['y'] + r['h'] / 2
                out.append(f"path id=r{i} d=\"M {r['x']} {y:g} L {r['x'] + r['w']} {y:g}\" stroke={r['stroke']} sw={max(1, r['h'])}\"")
            else:
                x = r['x'] + r['w'] / 2
                out.append(f"path id=r{i} d=\"M {x:g} {r['y']} L {x:g} {r['y'] + r['h']}\" stroke={r['stroke']} sw={max(1, r['w'])}\"")
        out.append('')
    if texts:
        out.append('# --- text lines: x/y is the ink box, size is measured from its height ---')
        for i, t in enumerate(texts):
            out.append(f"text id=t{i} x={t['x']} y={t['y'] + t['h']} size={t['size']} font=sans align=start text=\"TEXT_{i}\"")
        out.append('')
    return '\n'.join(out)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('input', type=pathlib.Path)
    p.add_argument('-o', '--output', required=True, type=pathlib.Path)
    p.add_argument('--json', type=pathlib.Path, default=None, help='write the measured items as JSON')
    p.add_argument('--max-side', type=int, default=4000)
    a = p.parse_args()
    im = Image.open(a.input).convert('RGB')
    if max(im.size) > a.max_side:
        s = a.max_side / max(im.size)
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.Resampling.LANCZOS)
    arr = _rgb(im)
    pal = palette(arr)
    items = skeleton(arr, pal)
    a.output.write_text(to_sema(items, im.width, im.height, a.input.name), encoding='utf8')
    report = dict(source=a.input.name, size=[im.width, im.height], palette=[_hex(c[:3]) for c in pal],
                  panels=sum(1 for i in items if i['kind'] == 'panel'),
                  frames=sum(1 for i in items if i['kind'] == 'frame'),
                  arrows=sum(1 for i in items if i['kind'] == 'arrow'),
                  rules=sum(1 for i in items if i['kind'] == 'rule'),
                  text_lines=sum(1 for i in items if i['kind'] == 'text'), items=items)
    if a.json:
        a.json.write_text(json.dumps(report, indent=1), encoding='utf8')
    print(json.dumps({k: v for k, v in report.items() if k != 'items'}, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
