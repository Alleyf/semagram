#!/usr/bin/env python3
"""Native editable PPTX backend for the supported Scene SVG subset.
Every visible shape becomes DrawingML geometry, and simple text remains text.
No raster fallback. Reject unsupported gradients, clips, masks, group opacity,
complex text and nonuniform stroked transforms. Typography is approximate.
"""
import argparse, json, math, os, pathlib, subprocess, sys, tempfile, re
from defusedxml import ElementTree as ET
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import RecordingPen
from PIL import ImageColor, ImageFont
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.enum.text import MSO_AUTO_SIZE, MSO_ANCHOR, PP_ALIGN
from pptx.dml.color import RGBColor
from pptx.oxml.xmlchemy import OxmlElement
from pptx.oxml import parse_xml
from import_svg import matrix, mul, nums, tag, IDENT
ROOT=pathlib.Path(__file__).resolve().parents[1]; PX=9525; LIMIT=12000

def emu(v):return round(v*PX)
def point(m,x,y):return (m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5])
def color(v):
    if v=='none':return None
    if v.startswith('url('):raise ValueError('Native PPTX does not support gradient/pattern paint yet')
    c=ImageColor.getcolor(v,'RGBA');return c[:3],c[3]/255

def alpha(el,a):
    if a<.999999:
        x=OxmlElement('a:alpha');x.set('val',str(round(a*100000)));el.append(x)
def set_fill(fill,v,opacity):
    c=color(v)
    if c is None:fill.background();return
    fill.solid();fill.fore_color.rgb=RGBColor(*c[0]);alpha(fill.fore_color._xFill.srgbClr,c[1]*opacity)
def ratio(m):
    sx=math.hypot(m[0],m[1]);sy=math.hypot(m[2],m[3]);dot=m[0]*m[2]+m[1]*m[3]
    if abs(sx-sy)>1e-7*max(sx,sy) or abs(dot)>1e-7*sx*sy:raise ValueError('Nonuniform transform of stroked object unsupported')
    return sx

def rounded_rect(w,h,r):
    r=min(r,w/2,h/2);k=.5522847498307936
    if r<=0:return f'M0 0 H{w} V{h} H0 Z'
    return f'M{r} 0 H{w-r} C{w-r+k*r} 0 {w} {r-k*r} {w} {r} V{h-r} C{w} {h-r+k*r} {w-r+k*r} {h} {w-r} {h} H{r} C{r-k*r} {h} 0 {h-r+k*r} 0 {h-r} V{r} C0 {r-k*r} {r-k*r} 0 {r} 0 Z'

def ellipse(cx,cy,rx,ry):
    k=.5522847498307936;return f'M{cx+rx} {cy} C{cx+rx} {cy+k*ry} {cx+k*rx} {cy+ry} {cx} {cy+ry} C{cx-k*rx} {cy+ry} {cx-rx} {cy+k*ry} {cx-rx} {cy} C{cx-rx} {cy-k*ry} {cx-k*rx} {cy-ry} {cx} {cy-ry} C{cx+k*rx} {cy-ry} {cx+rx} {cy-k*ry} {cx+rx} {cy} Z'

def gradient_fill(shape,gradient,m,opacity):
    if gradient is None or tag(gradient)!='linearGradient' or set(gradient.attrib)-{'id','x1','y1','x2','y2'}:
        raise ValueError('Unsupported gradient definition')
    axes=tuple(float(gradient.get(k,v)) for k,v in zip(('x1','y1','x2','y2'),(0,0,1,0)))
    angle={(0,0,1,0):0,(1,0,0,0):180,(0,0,0,1):90,(0,1,0,0):270}.get(axes)
    if angle is None or m[1] or m[2] or min(m[0],m[3])<=0 or not 2<=len(gradient)<=64:
        raise ValueError('Only full-span axis-aligned linear gradients supported')
    shape.fill.gradient()
    fill=shape._element.spPr.find('{http://schemas.openxmlformats.org/drawingml/2006/main}gradFill')
    fill.clear();stops=OxmlElement('a:gsLst');fill.append(stops);last=0
    for stop in gradient:
        pos=float(stop.get('offset','0'))
        if tag(stop)!='stop' or not last<=pos<=1:raise ValueError('Invalid gradient stop')
        last=pos;rgb,a=color(stop.get('stop-color','black'))
        gs=OxmlElement('a:gs');gs.set('pos',str(round(pos*100000)));stops.append(gs)
        col=OxmlElement('a:srgbClr');col.set('val',bytes(rgb).hex().upper());gs.append(col)
        alpha(col,opacity*a*float(stop.get('stop-opacity','1')))
    lin=OxmlElement('a:lin');lin.set('ang',str(angle*60000));lin.set('scaled','0');fill.append(lin)

def geometry(slide,d,m,style,name,defs=None):
    pen=RecordingPen();parse_path(d,pen);ops=[];points=[]
    for op,args in pen.value:
        if op not in ('moveTo','lineTo','curveTo','qCurveTo','closePath','endPath'):raise ValueError('Unsupported path op '+op)
        pts=[point(m,*p) for p in args];ops.append((op,pts));points+=pts
    if not points:raise ValueError('Empty path')
    xs,ys=zip(*points);x0,y0=min(xs),min(ys);w=max(max(xs)-x0,0.001);h=max(max(ys)-y0,0.001)
    if max(abs(v) for v in [x0,y0,w,h])>1e6:raise ValueError('DrawingML geometry limit')
    sp=slide.shapes._spTree.add_freeform_sp(emu(x0),emu(y0),max(1,emu(w)),max(1,emu(h)))
    shape=slide.shapes._shape_factory(sp);shape.name=name
    theme_style=sp.find('{http://schemas.openxmlformats.org/presentationml/2006/main}style')
    if theme_style is not None:sp.remove(theme_style)
    sp.spPr.append(OxmlElement('a:effectLst'))
    path=OxmlElement('a:path');path.set('w',str(max(1,emu(w))));path.set('h',str(max(1,emu(h))))
    for op,pts in ops:
        if op=='endPath':continue
        el=OxmlElement({'moveTo':'a:moveTo','lineTo':'a:lnTo','curveTo':'a:cubicBezTo','qCurveTo':'a:quadBezTo','closePath':'a:close'}[op]);
        if op=='qCurveTo' and len(pts)!=2:raise ValueError('Unexpected quadratic segments')
        for x,y in pts:
            p=OxmlElement('a:pt');p.set('x',str(emu(x-x0)));p.set('y',str(emu(y-y0)));el.append(p)
        path.append(el)
    sp.spPr.custGeom.pathLst.append(path)
    opacity=float(style.get('opacity','1'));paint=style.get('fill','none');amount=opacity*float(style.get('fill-opacity','1'))
    ref=re.fullmatch(r'url\(#([\w.-]+)\)',paint)
    if ref:gradient_fill(shape,(defs or {}).get(ref[1]),m,amount)
    else:set_fill(shape.fill,paint,amount)
    stroke=style.get('stroke','none');width=float(style.get('stroke-width','1'))
    if stroke=='none' or width==0:shape.line.fill.background()
    else:
        shape.line.width=Emu(max(1,emu(width*ratio(m))));set_fill(shape.line.fill,stroke,opacity*float(style.get('stroke-opacity','1')))
        ln=sp.spPr.ln;ln.set('cap',{'round':'rnd','butt':'flat','square':'sq'}[style.get('stroke-linecap','butt')]);join=style.get('stroke-linejoin','miter');j=OxmlElement({'round':'a:round','bevel':'a:bevel','miter':'a:miter'}[join]);
        if join=='miter':j.set('lim',str(round(float(style.get('stroke-miterlimit','4'))*100000)))
        if float(style.get('stroke-dashoffset','0'))!=0:raise ValueError('Dash offset not supported in PPTX')
        dash=style.get('stroke-dasharray');
        if dash:
            values=nums(dash);values=values if len(values)%2==0 else values*2;custom=OxmlElement('a:custDash')
            for a,b in zip(values[::2],values[1::2]):
                seg=OxmlElement('a:ds');seg.set('d',str(round(a/width*100000)));seg.set('sp',str(round(b/width*100000)));custom.append(seg)
            ln.append(custom)
        ln.append(j)
    return shape

FONT_CACHE={}
def font_file(family,bold,italic):
    key=(family,bold,italic)
    if key not in FONT_CACHE:
        import shutil
        if not shutil.which('fc-match'):
            from matplotlib.font_manager import FontProperties,findfont
            prop=FontProperties(family=[family,'Arial','sans-serif'],weight='bold' if bold else 'normal',style='italic' if italic else 'normal')
            file=findfont(prop,fallback_to_default=False)
            FONT_CACHE[key]=(ImageFont.truetype(file,16).getname()[0],file)
            return FONT_CACHE[key]
        pattern=family+(':style=Bold Italic' if bold and italic else ':style=Bold' if bold else ':style=Italic' if italic else '')
        p=subprocess.run(['fc-match','-f','%{family}\n%{file}',pattern],capture_output=True,text=True,check=True,timeout=5);lines=p.stdout.splitlines()
        if len(lines)<2:raise ValueError('Cannot resolve font '+family)
        FONT_CACHE[key]=(lines[0].split(',')[0],lines[1])
    return FONT_CACHE[key]
def text_shape(slide,e,m,name):
    a=e.attrib;size=float(a.get('font-size','16'))
    if size<=0 or size>500:raise ValueError('Text size unsupported')
    if abs(m[1])>1e-8 or abs(m[2])>1e-8 or abs(m[0]-m[3])>1e-8 or m[0]<=0:raise ValueError('Native editable text supports positive uniform scale and translation only')
    if a.get('stroke','none')!='none' or float(a.get('letter-spacing','0'))!=0:raise ValueError('Stroked or letter-spaced text unsupported')
    if a.get('font-style','normal') not in ('normal','italic'):raise ValueError('Unsupported font style')
    weight=a.get('font-weight','normal');bold=weight=='bold' or weight.isdigit() and int(weight)>=600
    if weight not in ('normal','bold','400','700'):raise ValueError('Unsupported font weight '+weight)
    italic=a.get('font-style')=='italic';family=a.get('font-family','Arial').split(',')[0].strip(' \'"');actual,file=font_file(family,bold,italic)
    if len(e):
        if (e.text or '').strip():raise ValueError('Mixed text unsupported')
        lines=[]
        for child in e:
            if tag(child)!='tspan' or len(child) or set(child.attrib)-{'x','y'} or (child.tail or '').strip():raise ValueError('Complex text span unsupported')
            xs=nums(child.get('x','0'));ys=nums(child.get('y','0'))
            if len(xs)!=1 or len(ys)!=1:raise ValueError('Glyph positioning unsupported in editable text')
            lines.append((xs[0],ys[0],child.text or ''))
    else:lines=[(float(a.get('x','0')),float(a.get('y','0')),e.text or '')]
    c=color(a.get('fill','#000000'))
    if c is None:raise ValueError('Invisible text unsupported')
    if c[1]*float(a.get('opacity','1'))!=1:raise ValueError('Transparent text unsupported')
    scale=m[0];fsize=size*scale;font=ImageFont.truetype(file,max(1,round(fsize*8)));ascent,descent=(x/8 for x in font.getmetrics())
    for i,(x,y,s) in enumerate(lines):
        if not s:continue
        x,y=point(m,x,y);advance=font.getlength(s)/8;anchor=a.get('text-anchor','start')
        if anchor not in ('start','middle','end'):raise ValueError('Unsupported text anchor')
        left=x-({'start':0,'middle':advance/2,'end':advance}[anchor]);top=y-ascent-fsize*(.25 if actual.casefold()=='calibri' and bold else .07)  # LibreOffice Calibri Bold baseline, measured against SVG
        box=slide.shapes.add_textbox(emu(left),emu(top),max(1,emu(advance+max(2,fsize*.3))),max(1,emu(ascent+descent+fsize*.3)));box.name=name+f' / line {i+1}'
        tf=box.text_frame;tf.clear();tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=Emu(0);tf.word_wrap=False;tf.auto_size=MSO_AUTO_SIZE.NONE;tf.vertical_anchor=MSO_ANCHOR.TOP
        p=tf.paragraphs[0];p.alignment=PP_ALIGN.LEFT;p.space_before=p.space_after=Pt(0);r=p.add_run();r.text=s;r.font.name=actual;r.font.size=Pt(fsize*.75);r.font.bold=bold;r.font.italic=italic;r.font.underline=a.get('text-decoration')=='underline';r.font.color.rgb=RGBColor(*c[0]);rPr=r.font._element;ea=OxmlElement('a:ea');ea.set('typeface','宋体');rPr.append(ea)
    return len([1 for _,_,s in lines if s])

GREEK_SYMBOLS=(('alpha','α'),('beta','β'),('gamma','γ'),('delta','δ'),('epsilon','ε'),('theta','θ'),('lambda','λ'),('mu','μ'),('pi','π'),('rho','ρ'),('sigma','σ'),('tau','τ'),('phi','φ'),('psi','ψ'),('omega','ω'),('Delta','Δ'),('Sigma','Σ'),('Omega','Ω'),('Phi','Φ'),('subseteq','⊆'),('approx','≈'),('neq','≠'),('times','×'),('infty','∞'),('nabla','∇'),('partial','∂'),('forall','∀'),('exists','∃'),('oplus','⊕'),('odot','⊙'),('cdot','·'),('pm','±'),('cup','∪'),('cap','∩'))
MATH_FUNCS=re.compile(r'^(?:sin|cos|tan|cot|sec|csc|sinh|cosh|tanh|arcsin|arccos|arctan|softmax|sigmoid|exp|log|ln|max|min|argmin|argmax|mean|det|dim|sup|inf|lim|Re|Im)$')

def normalize_math(expr):
    s=str(expr or '').replace('\\|','‖').replace('\\left','').replace('\\right','')
    s=s.replace('\\qquad','  ').replace('\\quad',' ').replace('\\langle','⟨').replace('\\rangle','⟩').replace('\\cdots','⋯').replace('\\ldots','…').replace('\\dots','…')
    for cmd,sym in GREEK_SYMBOLS:s=s.replace('\\'+cmd,sym)
    s=re.sub(r'\\le(?![A-Za-z])','≤',s);s=re.sub(r'\\ge(?![A-Za-z])','≥',s);s=re.sub(r'\\in(?![A-Za-z])','∈',s);s=re.sub(r'\\to(?![A-Za-z])','→',s)
    return s

def omml_esc(s):return str(s if s is not None else '').replace('&','&amp;').replace('<','&lt;').replace('>','&gt;').replace('"','&quot;')

def omml_run(text,opt):
    if not text:return ''
    italic=opt['italic'] if opt.get('italic') is not None else bool(re.fullmatch(r'[A-Za-zα-ω]',text))
    bold=bool(opt.get('bold'))
    sty='bi' if bold and italic else 'b' if bold else 'i' if italic else 'p'
    script=f'<m:scr m:val="{opt["script"]}"/>' if opt.get('script') else ''
    a=opt.get('alpha');clr=opt['color']
    fill=f'<a:srgbClr val="{clr}">'+ (f'<a:alpha val="{round(a*100000)}"/>' if a is not None and a<.999999 else '') +'</a:srgbClr>'
    return f'<m:r><m:rPr>{script}<m:sty m:val="{sty}"/></m:rPr><a:rPr lang="en-US" sz="{round(opt["sz"]*75)}" b="{1 if bold else 0}" i="{1 if italic else 0}"><a:solidFill>{fill}</a:solidFill><a:latin typeface="Cambria Math"/><a:ea typeface="宋体"/><a:cs typeface="Cambria Math"/></a:rPr><m:t xml:space="preserve">{omml_esc(text)}</m:t></m:r>'

def latex_to_omml(expr,o=None):
    o=o or {};opt={'sz':o.get('sz') or 13,'color':o.get('color') or '111827','bold':bool(o.get('bold')),'alpha':o.get('alpha')}
    def parse(s):
        i=[0]
        def read_arg():
            while i[0]<len(s) and s[i[0]]==' ':i[0]+=1
            if i[0]<len(s) and s[i[0]]=='{':
                depth=0;st=i[0]+1
                for j in range(i[0],len(s)):
                    if s[j]=='{':depth+=1
                    elif s[j]=='}':
                        depth-=1
                        if depth==0:
                            val=s[st:j];i[0]=j+1;return val
                val=s[st:];i[0]=len(s);return val
            c=s[i[0]] if i[0]<len(s) else '';i[0]+=1;return c
        def wrap(base,sub,sup):
            if sub is not None and sup is not None:return f'<m:sSubSup><m:e>{base}</m:e><m:sub>{sub}</m:sub><m:sup>{sup}</m:sup></m:sSubSup>'
            if sub is not None:return f'<m:sSub><m:e>{base}</m:e><m:sub>{sub}</m:sub></m:sSub>'
            if sup is not None:return f'<m:sSup><m:e>{base}</m:e><m:sup>{sup}</m:sup></m:sSup>'
            return base
        def read_scripts():
            sub=None;sup=None
            while i[0]<len(s) and s[i[0]] in '_^':
                k=s[i[0]];i[0]+=1;arg=read_arg()
                if k=='_':sub=parse(arg)
                else:sup=parse(arg)
                while i[0]<len(s) and s[i[0]]==' ':i[0]+=1
            return sub,sup
        out=''
        while i[0]<len(s):
            ch=s[i[0]]
            if ch in ' }&':
                i[0]+=1;continue
            if ch=='{':
                inner=read_arg();atom=f'<m:d><m:dPr><m:begChr m:val="{{"/><m:endChr m:val="}}"/></m:dPr><m:e>{parse(inner)}</m:e></m:d>'
            elif ch=='\\':
                m=re.match(r'\\([A-Za-z]+)',s[i[0]:]);cmd=m.group(1) if m else ''
                if cmd=='frac':
                    i[0]+=5;num=read_arg();den=read_arg();atom=f'<m:f><m:num>{parse(num)}</m:num><m:den>{parse(den)}</m:den></m:f>'
                elif cmd=='sqrt':
                    i[0]+=5;inner=read_arg();atom=f'<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>{parse(inner)}</m:e></m:rad>'
                elif cmd in ('hat','bar','tilde','vec'):
                    i[0]+=len(cmd)+1;inner=read_arg();acc={'hat':'\u0302','bar':'\u0304','tilde':'\u0303','vec':'\u20d7'}[cmd]
                    atom=f'<m:acc><m:accPr><m:chr m:val="{acc}"/></m:accPr><m:e>{parse(inner)}</m:e></m:acc>'
                elif cmd in ('text','mathrm','operatorname','mathbf'):
                    i[0]+=len(cmd)+1;inner=read_arg();atom=omml_run(inner,{**opt,'italic':False,'bold':opt['bold'] or cmd=='mathbf'})
                elif cmd in ('mathcal','mathscr','mathbb'):
                    i[0]+=len(cmd)+1;inner=read_arg()
                    atom=omml_run(inner,{**opt,'italic':False,'script':'double-struck' if cmd=='mathbb' else 'script'}) if re.fullmatch(r'[A-Za-z]+',inner) else parse(inner)
                elif cmd in ('sum','prod'):
                    i[0]+=len(cmd)+1;sub,sup=read_scripts();body=parse(s[i[0]:]);i[0]=len(s)
                    atom=f'<m:nary><m:naryPr><m:chr m:val="{"∑" if cmd=="sum" else "∏"}"/><m:limLoc m:val="{"undOvr" if (sub or sup) else "subSup"}"/><m:subHide m:val="{0 if sub else 1}"/><m:supHide m:val="{0 if sup else 1}"/></m:naryPr><m:sub>{sub or ""}</m:sub><m:sup>{sup or ""}</m:sup><m:e>{body}</m:e></m:nary>'
                    out+=atom;continue
                elif m:
                    i[0]+=len(m.group(0));atom=omml_run(cmd,{**opt,'italic':False})
                else:
                    nxt=s[i[0]+1] if i[0]+1<len(s) else '';i[0]+=2
                    if re.match(r'[,;:!> ]',nxt):out+=omml_run(' ',{**opt,'italic':False});continue
                    atom=omml_run(nxt,opt)
            elif ch in '^_':
                sub,sup=read_scripts();out+=wrap('',sub,sup);continue
            else:
                j=i[0]
                while j<len(s) and not re.search(r'[\s\\{}^_&]',s[j]):j+=1
                if j==i[0]:j+=1
                chunk=s[i[0]:j];i[0]=j
                upright=bool(MATH_FUNCS.match(chunk)) or not re.fullmatch(r'[A-Za-zα-ω]+',chunk)
                atom=omml_run(chunk,{**opt,'italic':not upright})
            sub,sup=read_scripts();out+=wrap(atom,sub,sup)
        return out
    return parse(normalize_math(expr or ''))

def math_shape(slide,e,m,name):
    a=e.attrib;expr=a.get('aria-label','')
    if not expr:raise ValueError('Math group missing aria-label expression')
    path_el=next((c for c in e if tag(c)=='path'),None)
    if path_el is None:raise ValueError('Math group missing outline path')
    size=float(a.get('data-size','16'));fs=size*math.hypot(m[0],m[1])
    if fs<=0 or fs>500:raise ValueError('Math font size unsupported')
    col=color(path_el.get('fill','#000000'))
    if col is None:raise ValueError('Invisible math unsupported')
    opacity=float(path_el.get('opacity','1'))*float(a.get('opacity','1'))
    pen=RecordingPen();parse_path(path_el.get('d'),pen);pts=[]
    for op,args in pen.value:
        if op in ('moveTo','lineTo','curveTo','qCurveTo'):pts+=[point(m,*p) for p in args]
    if not pts:raise ValueError('Empty math outline')
    xs,ys=zip(*pts);x0,x1=min(xs),max(xs);y0,y1=min(ys),max(ys)
    pad_x=fs*.5;pad_y=fs*.35
    box=slide.shapes.add_textbox(emu(x0-pad_x),emu(y0-pad_y),max(1,emu(x1-x0+2*pad_x)),max(1,emu(y1-y0+2*pad_y)));box.name=name
    tf=box.text_frame;tf.clear();tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=Emu(0);tf.word_wrap=False;tf.auto_size=MSO_AUTO_SIZE.NONE;tf.vertical_anchor=MSO_ANCHOR.MIDDLE
    p=tf.paragraphs[0];p.alignment=PP_ALIGN.CENTER;p.space_before=p.space_after=Pt(0)
    inner=latex_to_omml(expr,{'sz':fs,'color':bytes(col[0]).hex().upper(),'bold':False,'alpha':col[1]*opacity})
    ns='xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:a14="http://schemas.microsoft.com/office/drawing/2010/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"'
    p._p.append(parse_xml(f'<a14:m {ns}><m:oMathPara><m:oMathParaPr><m:jc m:val="center"/></m:oMathParaPr><m:oMath>{inner}</m:oMath></m:oMathPara></a14:m>'))
    return 1

def export(svg,output):
    if len(svg)>32_000_000:raise ValueError('SVG size limit')
    root=ET.fromstring(svg);view=nums(root.get('viewBox',''))
    if len(view)!=4 or view[:2]!=[0,0] or not 1<=view[2]<=9600 or not 1<=view[3]<=9600:raise ValueError('Native PPTX slide size limit (100 inches maximum)')
    W,H=view[2:];prs=Presentation();prs.slide_width=Emu(emu(W));prs.slide_height=Emu(emu(H));slide=prs.slides.add_slide(prs.slide_layouts[6]);defs={};counter={'geometry':0,'text':0,'arrows':0,'equations':0}
    for e in root:
        if tag(e)=='defs':defs.update({c.get('id'):c for c in e})
    def walk(e,m=IDENT,name='shape',depth=0):
        if depth>50 or sum(counter.values())>LIMIT:raise ValueError('Native PPTX complexity limit')
        t=tag(e);a=e.attrib;name=a.get('id',name);m=mul(m,matrix(a.get('transform','')))
        if a.get('clip-path') or a.get('mask') or a.get('filter'):raise ValueError('Clip, mask or filter unsupported in editable PPTX')
        if t=='g':
            if float(a.get('opacity','1'))!=1:raise ValueError('Group opacity unsupported')
            if a.get('data-math')=='1':counter['equations']+=math_shape(slide,e,m,name);return
            for i,c in enumerate(e):walk(c,m,name+'/'+str(i),depth+1)
            return
        if t in ('defs','title','desc'):return
        if t=='text':counter['text']+=text_shape(slide,e,m,name);return
        if t=='rect':d=rounded_rect(float(a['width']),float(a['height']),float(a.get('rx','0')));m=mul(m,[1,0,0,1,float(a.get('x','0')),float(a.get('y','0'))])
        elif t=='ellipse':d=ellipse(*[float(a[k]) for k in ('cx','cy','rx','ry')])
        elif t=='line':d=f"M{a['x1']} {a['y1']} L{a['x2']} {a['y2']}"
        elif t=='path':
            if a.get('fill-rule','nonzero')!='nonzero':raise ValueError('Even-odd path fill unsupported')
            d=a['d']
        elif t in ('polygon','polyline'):
            pts=nums(a['points']);ps=list(zip(pts[::2],pts[1::2]));d='M'+' L'.join(f'{x} {y}' for x,y in ps)+(' Z' if t=='polygon' else '')
        else:raise ValueError('Unsupported native PPTX element '+t)
        geometry(slide,d,m,a,name,defs);counter['geometry']+=1
        for side in ('start','end'):
            attr=a.get('marker-'+side)
            if not attr:continue
            if t!='polyline' or m!=IDENT:raise ValueError('Complex marker unsupported')
            match=re.fullmatch(r'url\(#(edge_arrow_\d+)\)',attr);marker=defs.get(match[1]) if match else None
            if marker is None or tag(marker)!='marker' or marker.get('viewBox')!='0 0 10 10' or marker.get('refX')!='9' or marker.get('refY')!='5' or marker.get('markerWidth')!='6' or marker.get('markerHeight')!='6' or len(marker)!=1 or marker[0].get('d')!='M0 0 L10 5 L0 10 Z':raise ValueError('Unsupported marker geometry')
            arr=ps if side=='end' else list(reversed(ps));x,y=arr[-1];prev=next((p for p in reversed(arr[:-1]) if p!=(x,y)),None)
            if prev is None:raise ValueError('Zero-length arrow')
            dx,dy=x-prev[0],y-prev[1];l=math.hypot(dx,dy);dx/=l;dy/=l;s=.6*float(a.get('stroke-width','1'));tm=[dx*s,dy*s,-dy*s,dx*s,x-s*(9*dx-5*dy),y-s*(9*dy+5*dx)]
            geometry(slide,marker[0].get('d'),tm,{'fill':marker[0].get('fill'),'stroke':'none'},name+' / arrow '+side);counter['arrows']+=1
    for i,e in enumerate(root):walk(e,IDENT,'svg_'+str(i))
    if not sum(counter.values()):raise ValueError('No native shapes')
    for part in prs.part.package.iter_parts():
        if str(part.partname)=='/ppt/theme/theme1.xml':
            theme=part.blob.decode('utf8')
            theme=theme.replace('<a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/>','<a:majorFont><a:latin typeface="Arial"/><a:ea typeface="宋体"/>').replace('<a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/>','<a:minorFont><a:latin typeface="Arial"/><a:ea typeface="宋体"/>')
            part._blob=theme.encode('utf8')
    prs.save(output);return counter

def main():
    p=argparse.ArgumentParser();p.add_argument('svg',type=pathlib.Path);p.add_argument('-o','--output',required=True,type=pathlib.Path);a=p.parse_args()
    if a.svg.resolve()==a.output.resolve():raise ValueError('Input and output must differ')
    if a.svg.stat().st_size>32_000_000:raise ValueError('SVG limit')
    with tempfile.TemporaryDirectory(dir=a.output.parent) as d:
        tmp=pathlib.Path(d)/'output.pptx';r=export(a.svg.read_bytes(),tmp);os.replace(tmp,a.output)
    print(json.dumps({'native_shapes':r,'equations':r.get('equations',0),'raster_fallback':False,'typography':'approximate; cross-render review required'}))
if __name__=='__main__':
    try:main()
    except Exception as e:print(str(e),file=sys.stderr);sys.exit(2)
