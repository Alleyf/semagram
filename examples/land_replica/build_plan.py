#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Split land_replica.sema into independently compilable fragments for compose.mjs.

Every fragment is self-contained: no canvas line, no cross-fragment references.
The join keeps the original line order so the compiled output stays identical to
the single-file source.
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'land_replica.sema')
OUT = os.path.join(HERE, 'plan.json')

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

def main():
    lines = open(SRC, encoding='utf8').read().split('\n')
    canvas = next(l for l in lines if l.startswith('canvas '))
    tasks = []
    for name, a, b in PANELS:
        chunk = [l for l in lines[a-1:min(b, len(lines))] if l.strip() and not l.strip().startswith('#')]
        if not chunk:
            continue
        tasks.append({'id': name, 'source': '\n'.join(chunk)})
    plan = {'canvas': canvas, 'tasks': tasks, 'assetDirs': [HERE], 'edges': []}
    with open(OUT, 'w', encoding='utf8', newline='\n') as f:
        json.dump(plan, f, ensure_ascii=False, indent=1)
    print('wrote', OUT, len(tasks), 'fragments')

if __name__ == '__main__':
    main()
