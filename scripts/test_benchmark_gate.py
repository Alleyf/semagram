#!/usr/bin/env python3
"""Structure gate rules: outlined-text decks pass, raster shortcuts never do."""
import pathlib,sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from benchmark import structure_gate

cases=[
 # (counts, image coverage, mode, expected, why)
 ({'text':0,'path':1386,'rect':25,'line':4,'image':29},0.12,'mixed',True,'Illustrator-exported deck: text is custom geometry, no text runs exist'),
 ({'text':63,'path':17,'rect':1,'image':45},0.31,'mixed',True,'ordinary text-bearing mixed figure'),
 ({'text':1,'rect':1,'image':1},0.98,'mixed',False,'one full-page raster with a token text run is a raster shortcut'),
 ({'text':0,'path':1386,'rect':25,'line':4,'image':29},0.85,'mixed',True,'a large photo on an outlined deck is still editable structure'),
 ({'text':5,'path':0,'rect':0,'image':1},0.93,'mixed',False,'one page-sized raster with a few stray text nodes is a shortcut'),
 ({'text':0,'path':5,'rect':2},0.10,'mixed',False,'a handful of paths is not enough structure'),
 ({'text':12,'path':40,'image':0},0.05,'vector',True,'vector criteria met'),
 ({'text':12,'path':40,'image':3},0.05,'vector',False,'vector criteria refuse embedded rasters'),
]
failed=0
for counts,coverage,mode,expected,why in cases:
    got=structure_gate(counts,coverage,mode)
    if got!=expected:
        failed+=1;print('FAIL',why,'expected',expected,'got',got)
    else:print('PASS',why)
print('structure gate rules:',len(cases)-failed,'/',len(cases))
raise SystemExit(1 if failed else 0)
