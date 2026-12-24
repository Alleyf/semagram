#!/usr/bin/env python3
"""Compile a bounded MathText (TeX subset) expression into editable vector outlines.
No TeX subprocess, shell expansion, external resources or arbitrary TeX macros.
"""
import argparse, json, pathlib, re, sys, tempfile, os
from matplotlib.mathtext import MathTextParser
from matplotlib.font_manager import FontProperties
from matplotlib.textpath import TextPath
from matplotlib.path import Path
import matplotlib
from matplotlib import _mathtext
matplotlib.use('Agg')

# Reference figures set fractions with a visible gap between the numerator or
# denominator and the bar. Matplotlib's STIX constants clamp that clearance to
# the rule thickness, which reads as cramped at figure sizes, so raise the
# text-style shifts until the clearance is about a fifth of the font size.
_mathtext.STIXFontConstants.num2=1.5
_mathtext.STIXFontConstants.denom2=1.4

def outline(expr,size):
    if not isinstance(expr,str) or not 0<len(expr)<=512 or '$' in expr or '\n' in expr or expr.count('{')>80: raise ValueError('Expected bounded single MathText expression without dollar delimiters')
    if not 4<=size<=200: raise ValueError('Math font size must be 4–200')
    prop=FontProperties(family='DejaVu Sans',size=size,math_fontfamily='stix')
    parsed=MathTextParser('path').parse('$'+expr+'$',dpi=72,prop=prop)
    p=TextPath((0,0),'$'+expr+'$',size=size,prop=prop,usetex=False)
    parts=[]
    for vertices,code in p.iter_segments(curves=True,simplify=False):
        if code==Path.CLOSEPOLY: parts.append('Z');continue
        if code not in (Path.MOVETO,Path.LINETO,Path.CURVE3,Path.CURVE4): raise ValueError('Unsupported glyph path operation')
        parts.append({1:'M',2:'L',3:'Q',4:'C'}[code]+' '+ ' '.join(f'{v if i%2==0 else -v:.5f}' for i,v in enumerate(vertices)))
    d=' '.join(parts)
    if not d or len(d)>180000: raise ValueError('Formula outline exceeds path budget or is empty')
    return {'expression':expr,'fontSize':size,'d':d,'advance':float(parsed.width),'ascent':float(parsed.height-parsed.depth),'descent':float(parsed.depth),'renderer':'matplotlib-mathtext-stix/'+matplotlib.__version__}

def prepare(scene):
    count=0
    def walk(v):
        nonlocal count
        if isinstance(v,list):
            for x in v:walk(x)
        elif isinstance(v,dict):
            if v.get('type')=='math':
                count+=1
                if count>100:raise ValueError('Formula count limit exceeded')
                size=v.get('fontSize',16);v['outline']=outline(v['expression'],size)
            elif v.get('type')=='op' and isinstance(v.get('sym'),str) and v['sym'].strip().startswith('\\'):
                count+=1
                if count>100:raise ValueError('Formula count limit exceeded')
                sym=v['sym'].strip();v['outline']=outline(sym,v.get('fontSize',100))
            for k,x in list(v.items()):
                if k!='outline':walk(x)
    walk(scene);return count

def main():
    p=argparse.ArgumentParser();p.add_argument('input',type=pathlib.Path);p.add_argument('-o','--output',required=True,type=pathlib.Path);a=p.parse_args()
    if a.input.stat().st_size>16_000_000:raise ValueError('Input size limit')
    s=json.loads(a.input.read_text());n=prepare(s);data=json.dumps(s,ensure_ascii=False,indent=2)+'\n'
    if len(data)>16_000_000:raise ValueError('Prepared scene size limit')
    fd,tmp=tempfile.mkstemp(dir=a.output.parent);os.close(fd)
    try:pathlib.Path(tmp).write_text(data);os.replace(tmp,a.output)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
    print(f'Prepared {n} formula(s)')
if __name__=='__main__':main()
