#!/usr/bin/env python3
"""Build a full-view comparison sheet: reference | hand-drawn replica | 50% overlay for every
hand-drawn candidate in docs/validation/hand_drawn/report.json.

Usage: python scripts/handdrawn_sheet.py [--out docs/validation/hand_drawn/contact_sheet.png]
"""
import argparse, json, pathlib, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = pathlib.Path(__file__).resolve().parents[1]
BASE = ROOT / 'benchmark'
REPORT = ROOT / 'docs/validation/hand_drawn/report.json'
PANEL_W = 540
PAD = 18
HEADER = 46
FONT_PATH = None
for cand in ('C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
    if pathlib.Path(cand).is_file():
        FONT_PATH = cand
        break


def font(size, bold=False):
    if FONT_PATH:
        try:
            return ImageFont.truetype(FONT_PATH, size)
        except Exception:
            pass
    return ImageFont.load_default()


def candidate_for(cid):
    for name in (cid + '_hand.sema', cid + '_hand.scene.json', cid + '.scene.json'):
        p = BASE / 'candidates' / name
        if p.is_file():
            return p
    raise FileNotFoundError(cid)


def reference_for(cid):
    for rel in ('originals/' + cid + '.jpg', 'originals/' + cid + '.png', 'references/' + cid + '.webp'):
        p = BASE / rel
        if p.is_file():
            return p
    raise FileNotFoundError(cid)


def render(candidate, out_png, width, height):
    svg = out_png.with_suffix('.svg')
    if candidate.suffix.lower() == '.sema':
        args = ['node', str(ROOT / 'bin/semagram.mjs'), str(candidate), '-o', str(svg)]
    else:
        args = ['node', str(ROOT / 'bin/scene.mjs'), str(candidate), '-o', str(svg)]
    r = subprocess.run(args, capture_output=True, text=True, timeout=120)
    if r.returncode:
        raise RuntimeError(r.stderr[-800:])
    last = ''
    for _ in range(4):
        try:
            r = subprocess.run(['inkscape', str(svg), '--export-area-page', f'--export-width={width}',
                                f'--export-height={height}', f'--export-filename={out_png}'],
                               capture_output=True, text=True, timeout=180)
            if r.returncode == 0 and out_png.exists():
                return out_png
            last = r.stderr[-400:]
        except subprocess.TimeoutExpired:
            last = 'inkscape timeout'
    raise RuntimeError('inkscape failed after retries: ' + last)


def white(im):
    im = im.convert('RGBA')
    bg = Image.new('RGBA', im.size, 'white')
    bg.alpha_composite(im)
    return bg.convert('RGB')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(ROOT / 'docs/validation/hand_drawn/contact_sheet.jpg'))
    ap.add_argument('--png', action='store_true', help='write a lossless PNG instead of JPEG')
    args = ap.parse_args()
    report = json.loads(REPORT.read_text(encoding='utf8'))
    rows = [c for c in report['cases'] if c.get('provenance') == 'hand-drawn']
    rows.sort(key=lambda c: (c['id'] == 'T01', c['id']))
    tmp = pathlib.Path(tempfile.mkdtemp(prefix='semagram-sheet-'))
    panels = []
    for c in rows:
        cid = c['id']
        cand = candidate_for(cid)
        ref = reference_for(cid)
        ref_im = white(Image.open(ref))
        w, h = ref_im.size
        cand_png = render(cand, tmp / (cid + '.png'), w, h)
        cand_im = white(Image.open(cand_png)).resize((w, h), Image.Resampling.LANCZOS)
        overlay = Image.blend(ref_im, cand_im, 0.5)
        panels.append((c, ref_im, cand_im, overlay))
    # scale panels to PANEL_W
    scaled = []
    for c, ref_im, cand_im, overlay in panels:
        w, h = ref_im.size
        ph = max(1, round(h * PANEL_W / w))
        scaled.append((c, ref_im.resize((PANEL_W, ph), Image.Resampling.LANCZOS),
                       cand_im.resize((PANEL_W, ph), Image.Resampling.LANCZOS),
                       overlay.resize((PANEL_W, ph), Image.Resampling.LANCZOS)))
    sheet_w = PAD + 3 * PANEL_W + 2 * PAD + PAD
    sheet_h = PAD + sum(HEADER + ph + PAD for _, _, _, _, ph in [(c, a, b, o, a.size[1]) for c, a, b, o in scaled])
    sheet = Image.new('RGB', (sheet_w, sheet_h), '#f1f5f9')
    draw = ImageDraw.Draw(sheet)
    f_head, f_sub, f_col = font(20, True), font(13), font(13, True)
    y = PAD
    cols = ['Reference (original)', 'Hand-drawn replica (.sema)', 'Overlay (50% blend)']
    for c, ref_im, cand_im, overlay in scaled:
        m = c.get('metrics') or {}
        gate = 'PASS' if c.get('pixel_gate') else 'below gate'
        title = f"{c['id']}  ·  {c.get('pattern') or c.get('category')}  ·  SSIM {m.get('ssim', 0):.3f}  IoU {m.get('foreground_iou', 0):.3f}  MAE {m.get('mae', 0):.3f}  ·  {gate}"
        draw.text((PAD, y + 2), title, fill='#0f172a', font=f_head)
        y += HEADER - 18
        for i, (im, label) in enumerate(zip((ref_im, cand_im, overlay), cols)):
            x = PAD + i * (PANEL_W + PAD)
            draw.text((x, y), label, fill='#475569', font=f_col)
            sheet.paste(im, (x, y + 18))
            draw.rectangle([x - 1, y + 17, x + PANEL_W, y + 18 + im.size[1]], outline='#cbd5e1')
        y += 18 + ref_im.size[1] + PAD
    out = pathlib.Path(args.out)
    if args.png and out.suffix.lower() != '.png':
        out = out.with_suffix('.png')
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.suffix.lower() in ('.jpg', '.jpeg'):
        sheet.save(out, quality=86, optimize=True)
    else:
        sheet.save(out)
    print(f'wrote {out} {sheet.size[0]}x{sheet.size[1]} ({len(scaled)} figures)')


if __name__ == '__main__':
    main()
