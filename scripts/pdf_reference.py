#!/usr/bin/env python3
"""Replace a gallery thumbnail reference with the paper's own figure, kept as a vector render.

A 480px thumbnail cannot show what a figure actually contains, and for several cases it is not
even a render of the paper: the gallery's own redraw differs in type and spacing. Where the paper
provides the figure, the page its vector form, cropped to the figure and rasterised at a size that
can be judged, is the better reference - and its provenance is written into the manifest so the
lock can be re-verified.

    python scripts/pdf_reference.py T03 paper.pdf --page 2 --box 118.1,71.5,356,263 --width 1600
"""
import argparse, hashlib, json, pathlib, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
ORIGINALS = ROOT / 'benchmark/originals'
MANIFEST = ORIGINALS / 'manifest.json'
LOCK = ROOT / 'benchmark/reference-lock.json'
PUBLIC = ROOT / 'benchmark/manifest.json'


def crop_page(pdf, page, box, out, width=1600, dpi=300):
    """Rasterise the page once at 300dpi and cut the figure out of it.

    Cropping the pdftocairo SVG by rewriting its viewBox does not work: the page content sits
    behind a transform, so the box lands on the wrong region. A 300dpi page render is already
    sharper than the reference needs, and cutting pixels is unambiguous.
    """
    from PIL import Image
    x, y, w, h = box
    with tempfile.TemporaryDirectory() as tmp:
        stem = pathlib.Path(tmp) / 'page'
        subprocess.run(['pdftoppm', '-r', str(dpi), '-f', str(page), '-l', str(page), '-png', str(pdf), str(stem)],
                       check=True, capture_output=True)
        pages = sorted(pathlib.Path(tmp).glob('page-*.png'))
        if not pages:
            raise SystemExit('pdftoppm produced no page')
        im = Image.open(pages[0])
        k = dpi / 72
        crop = im.crop((int(x * k), int(y * k), int((x + w) * k), int((y + h) * k)))
        if crop.width > width:
            crop = crop.resize((width, round(crop.height * width / crop.width)), Image.LANCZOS)
        crop.save(out)
    return crop.size


def main():
    p = argparse.ArgumentParser()
    p.add_argument('case')
    p.add_argument('pdf', type=pathlib.Path)
    p.add_argument('--page', type=int, required=True)
    p.add_argument('--box', required=True, help='figure crop in PDF points: x,y,w,h')
    p.add_argument('--width', type=int, default=1600, help='width of the reference raster')
    p.add_argument('--dpi', type=int, default=300, help='page rasterisation dpi; raise it for figures that are small on the page')
    p.add_argument('--out', type=pathlib.Path, default=None)
    a = p.parse_args()
    box = [float(v) for v in a.box.split(',')]
    if len(box) != 4:
        raise SystemExit('--box needs four numbers')
    out = a.out or ORIGINALS / f'{a.case}.png'
    size = crop_page(a.pdf, a.page, box, out, width=a.width, dpi=a.dpi)
    data = out.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    manifest = json.loads(MANIFEST.read_bytes())
    row = next((c for c in manifest['cases'] if c['id'] == a.case), None)
    if row is None:
        raise SystemExit(f'{a.case} is not in the originals manifest')
    row['image_file'] = out.name
    row['size'] = [size[0], size[1]]
    row['image_sha256'] = digest
    row['reference_provenance'] = dict(source='paper_pdf_vector', pdf=a.pdf.name, page=a.page, crop=box,
                                       renderer=f'pdftoppm {a.dpi}dpi + Pillow crop', width=size[0],
                                       pdf_sha256=hashlib.sha256(a.pdf.read_bytes()).hexdigest())
    row['image_url'] = row.get('image_url')
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
    locks = json.loads(LOCK.read_bytes()) if LOCK.is_file() else {}
    locks[a.case] = dict(sha256=digest, size=row['size'], format='PNG',
                         url=row.get('image_url'),
                         provenance=f"paper figure, PDF page {a.page}, crop {box}")
    LOCK.write_text(json.dumps(locks, indent=2, sort_keys=True) + '\n', encoding='utf8')
    public = json.loads(PUBLIC.read_bytes())
    for case in public['cases']:
        if case['id'] == a.case:
            case['reference_resolution'] = f"paper figure rendered from the PDF at {a.width}px"
            case['figure_number'] = case.get('figure_number')
    PUBLIC.write_text(json.dumps(public, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
    print(json.dumps(dict(case=a.case, reference=out.name, size=row['size'], sha256=digest)))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
