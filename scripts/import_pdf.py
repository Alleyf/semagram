#!/usr/bin/env python3
"""Recover editable paths and positioned text from a vector PDF region.
Strict mode rejects unsupported paint operations instead of silently flattening them.
The resulting scene is a geometry import, not semantic component recognition.
"""
import argparse,json,math,pathlib,re,subprocess,tempfile,sys
import pymupdf as fitz
ROOT=pathlib.Path(__file__).resolve().parents[1]
def f(n):return round(float(n),5)
def point(p):return f'{f(p.x)} {f(p.y)}'
def color(c):
    if c is None:return 'none'
    if isinstance(c,(int,float)):c=[c]*3
    if len(c)==1:c=list(c)*3
    if len(c)!=3:raise ValueError('unsupported color space')
    return '#'+''.join(f'{max(0,min(255,round(v*255))):02x}' for v in c)
def same(p,q):return p is not None and abs(p.x-q.x)<.0001 and abs(p.y-q.y)<.0001

def make_path(items,close=False):
    parts=[];last=None;start=None
    for item in items:
        op=item[0]
        if op in ('l','c'):
            a=item[1]
            if not same(last,a):parts.append('M '+point(a));start=a
            if op=='l':parts.append('L '+point(item[2]));last=item[2]
            else:parts.append('C '+' '.join(point(p) for p in item[2:5]));last=item[4]
        elif op=='re':
            r=item[1];pts=[r.tl,r.tr,r.br,r.bl];pts=pts if item[2]>=0 else [pts[0],pts[3],pts[2],pts[1]]
            parts.append('M '+point(pts[0])+' L '+' '.join(point(p) for p in pts[1:])+' Z');last=None;start=None
        elif op=='qu':
            q=item[1];pts=[q.ul,q.ur,q.lr,q.ll];parts.append('M '+point(pts[0])+' L '+' '.join(point(p) for p in pts[1:])+' Z');last=None;start=None
        else:raise ValueError('unsupported PDF path op: '+str(op))
    if close and last is not None:parts.append('Z')
    return ' '.join(parts)

def extract(pdf,page_num,crop,draft=False):
    warnings=[];errors=[];ops=[];count={'paths':0,'texts':0};
    with fitz.open(pdf) as doc:
        if doc.needs_pass:raise ValueError('encrypted PDFs are unsupported')
        if not 1<=page_num<=len(doc):raise ValueError('page out of range (1-based)')
        page=doc[page_num-1]
        if page.rotation!=0:raise ValueError('rotate PDF page to zero before importing')
        box=fitz.Rect(crop) if crop else page.rect
        if box.is_empty or box.is_infinite or not page.rect.contains(box):raise ValueError('crop must be inside page')
        def intersects(r):
            r=fitz.Rect(r);r=fitz.Rect(r.x0-.1,r.y0-.1,r.x1+.1,r.y1+.1);return r.intersects(box)
        for kind,rect in page.get_bboxlog():
            if intersects(rect) and kind in ('fill-image','fill-shade','stroke-text','ignore-text'):errors.append('Unsupported paint operation in selected region: '+kind)
        for draw in page.get_drawings(extended=True):
            kind=draw['type'];rect=draw.get('rect') or draw.get('scissor')
            if rect is not None and not intersects(rect):continue
            if kind=='clip':errors.append('PDF clipping hierarchy requires semantic reconstruction');continue
            if kind=='group':
                if draw.get('opacity',1)!=1 or draw.get('blendmode','Normal')!='Normal' or draw.get('knockout',False):errors.append('Unsupported PDF transparency group')
                continue
            try:
                d=make_path(draw['items'],bool(draw.get('closePath')))
                if not d:continue
                caps=draw.get('lineCap');cap=(caps or (0,))[0];join=draw.get('lineJoin') or 0
                if caps and len(set(caps))>1:warnings.append('Different line caps reduced to first cap')
                style={'fill':color(draw.get('fill')),'stroke':color(draw.get('color')),'strokeWidth':f(draw.get('width') or 0),'fillOpacity':f(draw.get('fill_opacity') if draw.get('fill_opacity') is not None else 1),'strokeOpacity':f(draw.get('stroke_opacity') if draw.get('stroke_opacity') is not None else 1),'lineCap':{0:'butt',1:'round',2:'square'}.get(cap,'butt'),'lineJoin':{0:'miter',1:'round',2:'bevel'}.get(int(join),'miter')}
                if kind in ('s','fs') and not draw.get('width'):warnings.append('PDF hairline approximated by 0.25pt');style['strokeWidth']=.25
                dash=draw.get('dashes') or '[] 0';match=re.fullmatch(r'\[([^]]*)\]\s*([-+\d.eE]+)',dash)
                if match and match[1].strip():
                    values=[float(x) for x in match[1].split()];
                    if any(x<=0 for x in values):warnings.append('Zero dash segment approximated by 0.0001');values=[max(.0001,x) for x in values]
                    style['dash']=values;style['dashOffset']=float(match[2])
                elif not match:warnings.append('Unrecognized dash pattern')
                count['paths']+=1;ops.append((draw['seqno'],{'type':'path','id':f'pdf_path_{count["paths"]}','d':d,'fillRule':'evenodd' if draw.get('even_odd') else 'nonzero','style':style}))
            except Exception as e:errors.append(str(e))
        fonts=set()
        for span in page.get_texttrace():
            if not intersects(span['bbox']):continue
            if span['type']!=0 or span['wmode']!=0 or span.get('bidi_lvl',0)!=0:errors.append('Unsupported text rendering mode, vertical or bidi text');continue
            try:
                chars=span['chars'];text=''.join(chr(c[0]) if 32<=c[0]<=0x10ffff and not 0xd800<=c[0]<=0xdfff else '\ufffd' for c in chars)
                if not text:continue
                if '\ufffd' in text:errors.append('Text contains unavailable Unicode mapping')
                x,y=chars[0][2];a,b=span['dir'];norm=math.hypot(a,b);a/=norm;b/=norm
                positions=[[f((c[2][0]-x)*a+(c[2][1]-y)*b),f(-(c[2][0]-x)*b+(c[2][1]-y)*a)] for c in chars]
                font=span['font'];fonts.add(font);family=re.sub(r'-(BoldItalic|BoldOblique|Bold|Italic|Oblique|Regular|Roman|Medium)$','',font,flags=re.I);family=family.replace('PSMT','').replace('MT','') if family in ('ArialMT','TimesNewRomanPSMT') else family
                flags=span.get('flags',0);size=f(span['size']);count['texts']+=1
                node={'type':'text','id':f'pdf_text_{count["texts"]}','x':f(x),'y':f(y),'text':text,'glyphPositions':positions,'style':{'fontFamily':family+', sans-serif','fontSize':size,'fontWeight':'bold' if flags&16 or 'bold' in font.lower() else 'normal','fontStyle':'italic' if flags&2 or 'italic' in font.lower() or 'oblique' in font.lower() else 'normal','fill':color(span['color']),'opacity':f(span['opacity'])}}
                if abs(a-1)>1e-7 or abs(b)>1e-7:node['transform']=[f(a),f(b),f(-b),f(a),0,0]
                ops.append((span['seqno'],node))
            except Exception as e:errors.append('Text recovery error: '+str(e))
        if len(ops)>9000:errors.append('Import exceeds scene node budget')
        # PDF coordinates are points; convert to CSS px for size-consistent export.
        scene={'version':1,'canvas':{'width':f(box.width*4/3),'height':f(box.height*4/3),'background':'#ffffff'},'metadata':{'source':pdf.name,'page':page_num,'crop_points':list(box),'import':'PDF vector paths + positioned text; no font embedding or semantic topology recovery','draft':draft},'nodes':[{'type':'group','id':'imported_pdf','transform':[4/3,0,0,4/3,-box.x0*4/3,-box.y0*4/3],'children':[n for _,n in sorted(ops,key=lambda x:x[0])]}]}
        report={'source':pdf.name,'page':page_num,'crop_points':list(box),'counts':count,'fonts':sorted(fonts),'warnings':sorted(set(warnings)),'unsupported':sorted(set(errors)),'draft':draft,'strict_accepted':not errors,'limitations':'Font names and glyph positions recovered; actual font files not embedded. Geometry and paint extraction only. Clip, shading, image and complex text operations are rejected in strict mode; draft may omit them.'}
        if not ops:report['unsupported'].append('No recoverable drawing operations');report['strict_accepted']=False
        return scene,report

def main():
    p=argparse.ArgumentParser();p.add_argument('pdf',type=pathlib.Path);p.add_argument('-o','--output',type=pathlib.Path,required=True);p.add_argument('--page',type=int,required=True);p.add_argument('--crop',type=float,nargs=4,metavar=('X0','Y0','X1','Y1'));p.add_argument('--draft',action='store_true',help='explicitly permit incomplete extraction');a=p.parse_args()
    if a.pdf.stat().st_size>100_000_000:raise SystemExit('PDF exceeds 100 MB limit')
    s,r=extract(a.pdf,a.page,a.crop,a.draft);print(json.dumps(r,indent=2,ensure_ascii=False))
    if not r['strict_accepted'] and not a.draft:return 2
    with tempfile.TemporaryDirectory() as d:
        candidate=pathlib.Path(d)/'import.scene.json';candidate.write_text(json.dumps(s,ensure_ascii=False,indent=2));proc=subprocess.run(['node',str(ROOT/'bin/scene.mjs'),str(candidate),'-o',str(pathlib.Path(d)/'check.svg'),'--vector-only'],capture_output=True,text=True,timeout=90)
        if proc.returncode:print(proc.stderr,file=sys.stderr);return 3
        a.output.parent.mkdir(parents=True,exist_ok=True);tmp=a.output.with_suffix(a.output.suffix+'.tmp');tmp.write_bytes(candidate.read_bytes());tmp.replace(a.output)
    a.output.with_suffix(a.output.suffix+'.report.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));return 0
if __name__=='__main__':raise SystemExit(main())
