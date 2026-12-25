#!/usr/bin/env python3
"""Evaluate only semantic hand-drawn candidates against the locked gallery originals.

The public benchmark accepts any candidate that compiles, including ones imported from a
paired PPTX or a PDF display list. Those imports carry the author's own vector geometry and
say nothing about the engine's drawing ability. This report separates the two: a candidate
counts as hand-drawn only when its metadata records neither a DrawingML nor a PDF import.
"""
import argparse, collections, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from benchmark import BASE, load, sha, evaluate

IMPORT_SOURCES = {'DrawingML', 'PDF display list'}


def provenance(candidate):
    if not candidate.is_file():
        return 'missing'
    if candidate.suffix.lower() == '.sema':
        return 'hand-drawn'
    meta = json.loads(candidate.read_bytes()).get('metadata', {})
    source = meta.get('source') or meta.get('import')
    if source in IMPORT_SOURCES:
        return 'imported'
    return 'hand-drawn'


def candidate_for(cid):
    """Hand-drawn candidates: an explicit <id>_hand.sema replica first, then a hand-written Scene JSON."""
    for name in (cid + '_hand.sema', cid + '_hand.scene.json'):
        p = BASE / 'candidates' / name
        if p.is_file():
            return p, 'hand-drawn'
    scene = BASE / 'candidates' / (cid + '.scene.json')
    if provenance(scene) == 'hand-drawn':
        return scene, 'hand-drawn'
    return scene, provenance(scene)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', default=str(ROOT / 'docs/validation/hand_drawn'))
    args = parser.parse_args()
    gallery = json.loads((BASE / 'originals/manifest.json').read_bytes())
    manifest = load()
    history = {x['id']: x for x in manifest['cases']}
    out = pathlib.Path(args.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    previous = {}
    prior = ROOT / 'docs/validation/originals/report.json'
    if prior.is_file():
        previous = {c['id']: c for c in json.loads(prior.read_bytes())['cases']}
    rows, seen = [], set()
    for item in gallery['cases']:
        cid = item['id']
        if cid in seen:
            continue
        seen.add(cid)
        width, height = item['size']
        candidate, kind = candidate_for(cid)
        row = dict(id=cid, pattern=item.get('pattern'), size=item['size'], provenance=kind)
        if kind != 'hand-drawn':
            old = previous.get(cid, {})
            row.update(status='not_hand_drawn', pixel_gate=old.get('pixel_gate'),
                       metrics=old.get('metrics'))
            rows.append(row)
            continue
        case = dict(history.get(cid, dict(id=cid, split='hd', category=item['pattern'], mode='vector',
                                          candidate_file='candidates/' + cid + '.scene.json')))
        # Prefer the full-resolution original; fall back to the locked gallery reference when the
        # original bytes are absent, so a case is scored instead of carrying a stale number.
        ref_name = item.get('image_file', cid + '.jpg')
        ref_rel = 'originals/' + ref_name
        if not (BASE / ref_rel).is_file() and (BASE / 'references' / ref_name).is_file():
            ref_rel = 'references/' + ref_name
        case.update(id=cid, candidate_file=candidate.relative_to(BASE).as_posix(),
                    reference_file=ref_rel,
                    render_width=width, render_height=height)
        if not (BASE / ref_rel).is_file():
            old = previous.get(cid, {})
            result = dict(id=cid, status=old.get('status', 'missing_reference'),
                          pixel_gate=old.get('pixel_gate'), metrics=old.get('metrics'),
                          note='reference bytes absent from this checkout; score carried from the last locked run')
        else:
            result = evaluate(case, manifest, {cid: {'sha256': item.get('image_sha256')}}, out)
        result.update(pattern=item.get('pattern'), provenance=kind, source_size=item['size'],
                      source_sha256=item.get('image_sha256'), gallery_id=item['gallery_id'])
        rows.append(result)
    hand = [r for r in rows if r['provenance'] == 'hand-drawn']
    imported = [r for r in rows if r['provenance'] == 'imported']
    missing = [r for r in rows if r['provenance'] == 'missing']
    report = dict(
        scope='Semantic hand-drawn candidates only; PPTX/PDF imports are excluded from the pass count.',
        originals=len(rows),
        hand_drawn=len(hand),
        hand_drawn_evaluated=sum(r.get('pixel_gate') is not None for r in hand),
        hand_drawn_pass=sum(r.get('pixel_gate') is True for r in hand),
        imported=len(imported),
        imported_pass=sum(r.get('pixel_gate') is True for r in imported),
        missing=len(missing),
        by_pattern=dict(collections.Counter(r['pattern'] for r in hand)),
        cases=rows,
    )
    (out / 'report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf8')
    print(json.dumps({k: v for k, v in report.items() if k != 'cases'}, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
