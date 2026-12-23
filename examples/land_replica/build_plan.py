#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Split land_replica.sema into independently compilable fragments for compose.mjs.

Every fragment is self-contained: no canvas line, no cross-fragment references.
The join keeps the original line order so the compiled output stays identical to
the single-file source.

The emitted plan is a version 2 task manifest: each task declares the inputs it
consumes (with digests), the artifact path it owns, the canvas region it is
responsible for, its ports, merge layer, resource budget and acceptance gate.
Regions are calibrated from the generated geometry by compose.mjs, and every
later compose run rejects a fragment whose geometry escapes its declared region.
"""
import hashlib, json, os, re, shutil, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(HERE, 'land_replica.sema')
OUT = os.path.join(HERE, 'plan.json')
CANVAS = 'canvas w=1611 h=644'

# Panel boundaries by 1-based line ranges in the generated source.
PANELS = [
    ('left_prompts', 4, 130),
    ('left_tasklearner', 131, 250),
    ('left_cross', 251, 340),
    ('middle_prompt', 341, 420),
    ('middle_transformer', 421, 520),
    ('middle_output', 521, 600),
    ('right_prompt', 601, 680),
    ('right_attention', 681, 800),
    ('right_images', 801, 900),
    ('right_tail', 901, 1000),
]


def digest(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 16), b''):
            h.update(chunk)
    return h.hexdigest()


def inputs_of(chunk):
    seen = []
    for ref in re.findall(r'\bsrc="([^"]+)"', chunk):
        if ref.startswith('data:') or ref in seen:
            continue
        path = os.path.join(HERE, ref)
        if os.path.exists(path):
            seen.append(ref)
    return [{'path': ref, 'sha256': digest(os.path.join(HERE, ref))} for ref in sorted(seen)]


def main():
    lines = open(SRC, encoding='utf8').read().split('\n')
    tasks = []
    for index, (name, a, b) in enumerate(PANELS):
        chunk = [l for l in lines[a - 1:min(b, len(lines))] if l.strip() and not l.strip().startswith('#')]
        if not chunk:
            continue
        source = '\n'.join(chunk)
        tasks.append({
            'id': name,
            'source': source,
            'dependsOn': [],
            'inputs': inputs_of(source),
            'outputs': ['output/compose/%s.svg' % name],
            'region': [0, 0, 1611, 644],
            'ports': [],
            'layer': index,
            'budget': {'rounds': 1, 'timeoutMs': 30000, 'retries': 1},
            'accept': {'maxMean': 14, 'minIoU': 0.45},
        })
    plan = {
        'version': 2,
        'canvas': CANVAS,
        'output': 'output/compose/land_replica.sema',
        'tasks': tasks,
        'assetDirs': ['.'],
        'edges': [],
    }
    with open(OUT, 'w', encoding='utf8', newline='\n') as f:
        json.dump(plan, f, ensure_ascii=False, indent=1)
    # Calibrate declared regions from the geometry instead of hand-typed numbers.
    node = shutil.which('node')
    if node:
        subprocess.run([node, os.path.join(ROOT, 'bin', 'compose.mjs'), OUT, '--regions', '--update'],
                       check=True, cwd=ROOT)
    print('wrote', OUT, len(tasks), 'fragments')


if __name__ == '__main__':
    main()
