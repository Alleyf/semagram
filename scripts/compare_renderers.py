#!/usr/bin/env python3
"""Score the source deck rendered by LibreOffice against the same reference our replica is judged on.

When a candidate sits below the gate, the first question is who is wrong: the replica or the deck it
was converted from. Rendering the deck with an independent office engine answers it - a deck that
already scores 0.80 against the published figure cannot be reproduced at 0.90 by any renderer.
"""
import argparse, json, pathlib, subprocess, sys, tempfile

import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity as ssim

ROOT = pathlib.Path(__file__).resolve().parents[1]


def soffice():
    for cand in ('soffice', 'libreoffice', r'C:\Program Files\LibreOffice\program\soffice.exe'):
        if pathlib.Path(cand).exists() or _which(cand):
            return cand
    raise SystemExit('LibreOffice not found')


def _which(name):
    from shutil import which
    return which(name)


def score(case_id, timeout=600):
    deck = ROOT / 'benchmark/originals' / f'{case_id}.pptx'
    reference = ROOT / 'docs/validation/originals' / case_id / 'reference.png'
    if not deck.is_file() or not reference.is_file():
        raise SystemExit(f'{case_id}: run npm run benchmark:originals first (needs the deck and its reference)')
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        subprocess.run([soffice(), '--headless', '--convert-to', 'pdf', '--outdir', str(tmp), str(deck)],
                       capture_output=True, timeout=timeout)
        pdf = tmp / f'{case_id}.pdf'
        if not pdf.is_file():
            raise SystemExit(f'{case_id}: LibreOffice could not export the deck')
        ref = Image.open(reference).convert('RGB')
        png = tmp / 'page.png'
        subprocess.run(['inkscape', str(pdf), '--export-area-page', f'--export-width={ref.width}',
                        f'--export-height={ref.height}', f'--export-filename={png}'], capture_output=True, timeout=timeout)
        a = np.asarray(ref, dtype=np.float32) / 255
        b = np.asarray(Image.open(png).convert('RGB').resize(ref.size), dtype=np.float32) / 255
    ink_a, ink_b = np.min(a, axis=2) < .92, np.min(b, axis=2) < .92
    union = np.logical_or(ink_a, ink_b).sum()
    return dict(id=case_id,
                ssim=round(float(ssim(a, b, channel_axis=2, data_range=1.0)), 4),
                mae=round(float(np.abs(a - b).mean()), 5),
                foreground_iou=round(float(np.logical_and(ink_a, ink_b).sum() / union) if union else 1.0, 4))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('cases', nargs='+')
    a = p.parse_args()
    rows = [score(cid) for cid in a.cases]
    for row in rows:
        print(json.dumps(row))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
