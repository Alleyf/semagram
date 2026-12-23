#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Generate a semagram (.sema) 1:1 replica of the reference figure
   "Text Prompt / Layer-Wise Concept Tokens / Task Learner / Regional Cross-Attention".
   Reference: clipboard-2026-12-22T15-26-37-539Z-165a8089.jpg  (1611 x 644)

   Geometry was measured from the reference with pixel probes; every diagram
   element is drawn with native semagram atoms (rect / poly / path / text / math /
   dot / circle / zone / block_arrow).  Only photographic panels are embedded as
   raster assets. img1..3 use estimated border pixels beneath editable boxes.
   Text sizes are auto-fitted to the measured ink widths (Arial metrics).
"""
import os, math
from PIL import ImageFont, Image

def unmark(name, bounds):
    # The original occluded pixels are unknown. Extend neighbouring pixels only
    # inside the baked annotation, keeping the source JPEG untouched.
    im = Image.open(os.path.join(HERE, 'assets', name+'.jpg')).convert('RGB')
    x,y,w,h = bounds
    interior = im.crop((x+6,y+6,x+w-6,y+h-6))
    for i in range(max(0,x-1), min(im.width,x+w+1)):
        for j in range(max(0,y-1), min(im.height,y+h+1)):
            if x+6<=i<x+w-6 and y+6<=j<y+h-6: continue
            im.putpixel((i,j),interior.getpixel((min(max(i-x-6,0),interior.width-1),min(max(j-y-6,0),interior.height-1))))
    target='assets/'+name+'_estimated.png'
    im.save(os.path.join(HERE,target))
    return target

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'land_replica.sema')
# Optional re-extraction of photo interiors from the original full-resolution JPEG.
INPUTS = [(23,67,141,117),(23,276,143,116),(24,485,140,117)]
if os.environ.get('LAND_REFERENCE'):
    ref = Image.open(os.environ['LAND_REFERENCE']).convert('RGB')
    if ref.size != (1611,644): raise ValueError('expected 1611 x 644')
    for name,(x,y,w,h) in zip(['input_0','input_1','input_2','noise_field','result'],INPUTS+[(673,46,101,100),(1466,492,129,129)]):
        ref.crop((x,y,x+w,y+h)).save(os.path.join(HERE,'assets',name+'.png'))
L = []
group = ''
def e(s): L.append(s + (f' pptx_group="{group}"' if group else ''))

_F = {}
def _font(bold):
    k = bool(bold)
    if k not in _F:
        _F[k] = ImageFont.truetype("C:/Windows/Fonts/" + ("arialbd.ttf" if k else "arial.ttf"), 100)
    return _F[k]

def width_of(txt, bold=True):
    """advance width of txt at font-size 100"""
    return _font(bold).getlength(txt)

def fit_size(txt, target_w, bold=True):
    if target_w is None: return None
    return round(target_w / width_of(txt, bold) * 100, 1)

# ---------------- atoms ----------------
def R(x, y, w, h, fill=None, stroke=None, sw=None, rx=0, dash=None, **kw):
    a = [f"rect x={x} y={y} w={w} h={h}"]
    if fill: a.append(f"fill={fill}")
    if stroke: a.append(f"stroke={stroke}")
    if sw is not None: a.append(f"sw={sw}")
    if rx is not None: a.append(f"rx={rx}")
    if dash: a.append(f"dash={dash}")
    for k, v in kw.items(): a.append(f'{k}="{v}"')
    e(" ".join(a))

def Z(x, y, w, h, rx=8, fill="none", stroke="#1f2937", sw=1.6, dash="7,5"):
    e(f"zone x={x} y={y} w={w} h={h} rx={rx} fill={fill} stroke={stroke} sw={sw} dash={dash}")

def T(x, y, s, t, fill="#111827", bold=False, align=None):
    a = [f"text x={x} y={y} size={s}", "font=sans"]
    if bold: a.append("weight=bold")
    if align: a.append(f"align={align}")
    a.append(f"color={fill}")
    a.append(f'text="{t}"')
    e(" ".join(a))

def TW(x, y, target_w, t, fill="#111827", bold=True, align=None):
    """text auto-sized so its rendered width matches the measured reference width"""
    s = fit_size(t, target_w, bold)
    T(x, y, s, t, fill=fill, bold=bold, align=align)

def M(x, y, s, expr, fill="#111827", bold=True, align=None):
    a = [f"math x={x} y={y} size={s}"]
    if bold: a.append("weight=bold")
    if align: a.append(f"align={align}")
    a.append(f"color={fill}")
    a.append(f'expr="{expr}"')
    e(" ".join(a))

def P(pts, fill="none", stroke="#1f2937", sw=1.4):
    e(f'poly pts="{pts}" fill={fill} stroke={stroke} sw={sw}')

def PATH(d, stroke="#1f2937", sw=2, dash=None, arrow=None):
    a = [f'path d="{d}"', f"stroke={stroke}", f"sw={sw}"]
    if dash: a.append(f"dash={dash}")
    if arrow: a.append(f"arrow={arrow}")
    e(" ".join(a))

def DOT(cx, cy, r, fill="#111827"):
    e(f"dot cx={cx} cy={cy} r={r} fill={fill}")

def CIRCLE(cx, cy, r, fill="#ffffff", stroke="#1f2937", sw=1.2):
    e(f"circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} sw={sw}")

def BA(x, y, w, h, c0="#f5a623", c1="#f08a24", stroke="#7a4a12", sw=1.4):
    e(f"block_arrow x={x} y={y} w={w} h={h} dir=right c0={c0} c1={c1} stroke={stroke} sw={sw}")

def ASSET(name, x, y, w, h, src, fit="cover"):
    e(f'asset name="{name}" x={x} y={y} w={w} h={h} src="{src}" fit={fit}')

# ---------------- patterns ----------------
def hatch(x, y, w, h, color, sw=1.2, step=3.0, cross=False, bg="#ffffff", border="#1f2a4d", group=None):
    """Diagonal (and optional cross) hatch clipped to the box."""
    R(x, y, w, h, fill=bg, stroke=border, sw=1.4, **({"pptx_group": group} if group else {}))
    dirs = [(-1)] + ([1] if cross else [])
    for dy in dirs:
        k = -h
        while k <= w:
            t0 = max(0.0, -k / float(h))
            t1 = min(1.0, (w - k) / float(h))
            if t1 > t0 + 0.02:
                sx = x + k + t0 * h
                sy = y + h - t0 * h if dy < 0 else y + t0 * h
                ex = x + k + t1 * h
                ey = y + h - t1 * h if dy < 0 else y + t1 * h
                PATH(f"M {sx:.1f} {sy:.1f} L {ex:.1f} {ey:.1f}", stroke=color, sw=sw)
            k += step

def checker(x, y, w, h, color, sw=1.0, n=4, border="#1f2a4d", group=None):
    g = f' pptx_group="{group}"' if group else ""
    e(f'rect x={x} y={y} w={w} h={h} rx=0 fill="#ffffff" stroke={border} sw=1.4{g}')
    cw, ch = w / n, h / n
    for i in range(n):
        for j in range(n):
            if (i + j) % 2 == 0:
                e(f'rect x={x + i * cw} y={y + j * ch} w={cw} h={ch} rx=0 fill={color} stroke={color} sw={sw}{g}')

def bowtie(x, y, w, h, fill, stroke="#0f224d", sw=1.3):
    h1 = (h - 3.5) / 2
    bw = w * 0.58
    cx = x + w / 2
    P(f"{x:.1f},{y:.1f} {x+w:.1f},{y:.1f} {cx+bw/2:.1f},{y+h1:.1f} {cx-bw/2:.1f},{y+h1:.1f}", fill=fill, stroke=stroke, sw=sw)
    h1 = h - h1
    P(f"{cx-bw/2:.1f},{y+h1:.1f} {cx+bw/2:.1f},{y+h1:.1f} {x+w:.1f},{y+h:.1f} {x:.1f},{y+h:.1f}", fill=fill, stroke=stroke, sw=sw)

def snowflake(cx, cy, r, color="#5eead4", sw=1.8):
    for k in range(6):
        a = math.radians(90 + 60 * k)
        x2, y2 = cx + r * math.cos(a), cy - r * math.sin(a)
        PATH(f"M {cx:.1f} {cy:.1f} L {x2:.1f} {y2:.1f}", stroke=color, sw=sw)
        bx, by = cx + r * 0.55 * math.cos(a), cy - r * 0.55 * math.sin(a)
        for da in (40, -40):
            aa = math.radians(90 + 60 * k + da)
            PATH(f"M {bx:.1f} {by:.1f} L {bx + r*0.28*math.cos(aa):.1f} {by - r*0.28*math.sin(aa):.1f}", stroke=color, sw=sw * 0.8)

# ================================================================
e("# Semagram replica of the reference figure (1611 x 644)")
e("# generated by gen_replica.py - native atoms; photos are 1:1 raster crops")
e("canvas w=1611 h=644 bg=#ffffff font=arial")

INK = "#111827"
NAVY = "#0f224d"
PEACH = "#fbe8da"
BARBLUE = "#dbe9f7"
GREEN = '#d4ecbd'

PATH('M 608.8 23 L 608.8 644', stroke='#111111', sw=2.45, dash='6.5,2.78')
PATH('M 1035.2 23 L 1035.2 644', stroke='#111111', sw=2.45, dash='6.5,2.78')

# ================================================================
# LEFT PANEL: three task rows
# ================================================================
ROWS = [
    dict(off=0,   contH=196, promptY=52, snowY=83,  photo=(18, 58, 152, 125), taskY=200, contY=18,  tokY=46,
         hex=(76, 94, 154, 173), sqY=64,  tlTitleY=48,  zY=205, xmathY=90,  arrowY=115,
         kw="V* Dog", kwc="#c8102e", task="Task g+1:", taskkw="V* dog", taskkwx=107, taskkww=50,
         photo_border="#c8102e", arrow_c=("#f8bd6e", "#f08a24"),
         toks=["#f5cdaa", "#b90400", "#ee7d2f", "#f9ad89", "#fd0007"],
         tl_sqs=["#ffc3c6", "#aa504f", "#9d0500"], tl_line="#c0392b", tl_trap="#f08a24",
         xmath="x^{k}_{g+1}", sub="g+1", lora="#ee7d2f", lora2="#f08a24"),
    dict(off=207, contH=202, promptY=265, snowY=291, photo=(18, 273, 152, 119), taskY=408, contY=222, tokY=253,
         hex=(284, 302, 362, 381), sqY=272, tlTitleY=256, zY=412, xmathY=277, arrowY=318,
         kw="V* Style", kwc="#0071c1", task="Task g:", taskkw="V* Style", taskkwx=133, taskkww=56,
         photo_border="#0071c1", arrow_c=("#3d9ddd", "#0071c1"),
         toks=["#0071c1", "#9dc4e5", "#03aef6", "#90a9e2", "#63cbf0"],
         tl_sqs=["#58a7df", "#6da3d1", "#65a1d3"], tl_line="#2b6cb0", tl_trap="#1f77b4",
         xmath="x^{k}_{g}", sub="g", lora="#1f77b4", lora2="#0f224d"),
    dict(off=417, contH=204, promptY=471, snowY=500, photo=(18, 479, 152, 118), taskY=610, contY=428, tokY=464,
         hex=(493, 511, 571, 590), sqY=481, tlTitleY=465, zY=618, xmathY=477, arrowY=530,
         kw="V* Cat", kwc="#0f9d58", task="Task g-1:", taskkw="V* Cat", taskkwx=140, taskkww=52,
         photo_border="#0f9d58", arrow_c=("#3fbb85", "#0f9d58"),
         toks=["#2e4731", "#465d57", "#065b46", "#a2b0b1", "#294131"],
         tl_sqs=["#17443f", "#184a3e", "#203e46"], tl_line="#2f8f57", tl_trap="#2f8f57",
         xmath="x^{k}_{g-1}", sub="g-1", lora="#2f8f57", lora2="#0f224d"),
]

BAR_SPECS = [(232.8,83,11.8,82.5), (266,90,11.8,68.5), (299.8,95.8,11.8,57), (336,90,11.8,68.5), (367.5,83,11.8,82.5)]

for ri, r in enumerate(ROWS):
    o = (0, 208, 418)[ri]
    r.update(contY=22+o, contH=199, tokY=45+o, taskY=205+o, promptY=58+o,
             sqY=63+o, tlTitleY=48+o, zY=209+o, hex=(75+o,95+o,154+o,175+o))
    dx = (0,0.85,0)[ri]
    r['lora'] = r['tl_trap'] = ('#ed7d31','#0072c5','#00b050')[ri]
    if ri==2: r['toks']=['#92d14f','#c7e3b2','#01b257','#e1f1d6','#558038']
    # ---- prompt line ----
    baseline = (58,265,475)[ri]
    T((20,20,21)[ri], baseline, 15.6, 'Text Prompt')
    M(106, baseline-3, 16, f"p^{{k}}_{{{r['sub']}}}")
    T((138,126,141)[ri], baseline, 14, ':')
    T((145,132,148)[ri], (58,266,476)[ri], 15.6, r['kw'], r['kwc'], True)
    e(f'path d="M 197 {53+o} L 229 {53+o}" stroke={NAVY} sw=1.6 arrow=end layer=front')
    # ---- photo ----
    px,py,pw,ph = INPUTS[ri]
    ASSET(f'photo_{ri}',px,py,pw,ph,f'assets/input_{ri}.png')
    R(px-1.5,py-1.5,pw+3,ph+3,fill='none',stroke=r['photo_border'],sw=3.5,id=f'input_frame_{ri}')
    # ---- task label ----
    ty = (204,414,624)[ri]
    T((33,37,40)[ri], ty, 15.5, r['task'])
    T((102,91,106)[ri], ty, 15.6, r['taskkw'], r['kwc'], True)
    # ---- x^k label + arrow ----
    M(173, 101+o, 15, r['xmath'])
    BA(171, 115+o, 32, 24, r['lora'], r['lora'], stroke='#111111', sw=1.6)
    # ---- LoRA container ----
    Z(206.5, r['contY'], 350, 199, fill='#f2f2f2', dash='6,5')
    BA(405, 113+o, 39, 25, r['lora'], r['lora'], stroke='#111111', sw=1.6)
    T((214,216,214)[ri], (38,246,455)[ri], 15.6, 'Layer-Wise Concept Tokens')
    dy = (0,208.5,417.6)[ri]
    for i, (bx,by,bw,bh) in enumerate(BAR_SPECS):
        tx = bx+dx+bw/2
        R(tx-9.2,44.8+dy,18.4,18,fill=r['toks'][i],stroke=NAVY,sw=1.6,pptx_group='ConceptTokens')
        PATH(f'M {tx:.1f} {62.8+dy:.1f} L {tx:.1f} {by+dy:.1f}', stroke=NAVY, sw=2.4, arrow='end')
    y1 = 175+dy
    P(' '.join(f'{x+dx},{y+dy}' for x,y in [(212.5,73.5),(306,94.5),(399.5,73.5),(399.5,175),(306,154),(212.5,175)]), fill=PEACH, stroke=NAVY, sw=1.65)
    for bx, by, bw, bh in BAR_SPECS:
        R(bx+dx, by+dy, bw, bh, fill=BARBLUE, stroke=NAVY, sw=1.65, pptx_group='TokenBars')
    T(306.5+dx, (172,381,591)[ri], 15.6, 'LoRA', align='middle')
    for tx in (238.7,306,373.4):
        bowtie(tx+dx-12, y1+4, 24, 37, r['lora'], stroke=NAVY, sw=1.5)
    for tx in (270, 342):
        for k in range(3):
            DOT(tx + k * 8, y1 + 19, 1.8, fill=INK)
    M(398, y1 + 20, 13, "Δθ_{%s}" % r["sub"], align="start")
    # token-set label to the right of the container
    M(388, r['contY'] + 34, 14, "{(y^{k,l}_{%s})}^{L}_{l=1}" % r['sub'], align='start')
    M(403, r['contY'] + 142, 15, 'ε_{θ_{0}}(·)')
    snowflake(416, r["snowY"], 12)
    # ---- Task Learner container ----
    PATH(f'M 421 {72+o} L 449 {72+o}', sw=1.2, dash='3,3', arrow='end')
    T(456, r['tlTitleY'], 15.5, 'Task Learner')
    Z(449.5, r['sqY'] - 7, 102.5, 135, rx=6, fill='none', stroke=NAVY, sw=1.35, dash='4,2.3')
    sqy = r["sqY"]
    hatch(457.5+dx, sqy, 18, 18, r['tl_line'], sw=1.1, step=3.5, group='TaskLearner_Hatch')
    hatch(491+dx, sqy, 18, 18, r['tl_line'], sw=1.1, step=3.5, cross=True, group='TaskLearner_HatchX')
    checker(524.5+dx, sqy, 18, 18, r['tl_line'], n=5, group='TaskLearner_Checker')
    M(500, r["sqY"] + 43, 14, "{ŷ^{l}_{%s}}^{L}_{l=1}" % r["sub"], align="middle")
    for tx in (454.5,521.5):
        bowtie(tx+dx,121+dy,24,37,r['tl_trap'],stroke=NAVY,sw=1.45)
    for k in range(3):
        DOT(490 + k * 9, r["sqY"] + 71, 1.9, fill=INK)
    M(500, r["sqY"] + 116, 14, "{ΔW^{l}_{%s}}^{L}_{l=1}" % r["sub"], align="middle")
    M(500, r["zY"], 14, "Z_{%s}" % r["sub"], align="middle")

# up arrows between rows
for ay in (211, 418):
    P(f"82,{ay+34} 82,{ay+14} 74,{ay+14} 92,{ay} 110,{ay+14} 102,{ay+14} 102,{ay+34}",
      fill="#ffffff", stroke="#111827", sw=2)

# curved cross-task arrows + L_CCL
def curved(x0, y0, x1, y1):
    PATH(f'M {x0} {y0} Q {x1} {y0} {x1} {y1}', stroke='#111827', sw=2, arrow='end')

curved(557, 125, 583, 218)
curved(558, 337, 583, 238)
M(585, 232, 13, "L_{CCL}", align="middle")
curved(558, 337, 582, 433)
curved(557, 548, 582, 448)
M(585, 441, 13, "L_{CCL}", align="middle")

# ================================================================
# MIDDLE PANEL
# ================================================================
T(672, 35, 15.5, 'Text Prompt for Inference:', bold=True)
T(868, 35, 15.7, 'V* Dog', '#c8102e', True)
T(923, 35, 15.6, 'Rides A Bike', bold=True)

ASSET('noise_map',673,46,101,100,'assets/noise_field.png')
R(671.5,44.5,104,103,fill='none',stroke='#222222',sw=2)
T(689, 163, 15.5, 'Noise Map')
PATH('M 724 168 L 724 200', stroke=NAVY, sw=2.0, arrow='end')
e('text x=655 y=184 rot=-90 font=sans weight=bold size=15.6 color=#c8102e text="V* Dog"')
e('text x=655 y=129 rot=-90 font=sans weight=bold size=15.6 color=#111111 text="Rides A Bike"')

MID_TOK = [(643,221,'#f20904'), (643,255,'#fab693'), (643,288,'#ee7d39'),
           (643,322,'#bc010c'), (643,355,'#f3ceb1')]
FUNNEL_BARS = [(682,224,82,11.5), (689,255.5,68,12), (696,291.5,56,12),
               (689,325.5,68,11.5), (681,359,83,11.5)]
for (tx, ty, c) in MID_TOK:
    R(tx, ty, 20, 17, fill=c, stroke=NAVY, sw=1.2, pptx_group='NoiseTokens')
snowflake(683, 188, 12)
P('672.5,203.7 774,203.7 752.5,297 774,390.9 672.5,390.9 694,297', fill=GREEN, stroke=NAVY, sw=1.7)
for (bx, by, bw, bh) in FUNNEL_BARS:
    R(bx, by, bw, bh, fill=BARBLUE, stroke=NAVY, sw=1.4, pptx_group='FunnelBars')
for (tx, ty, c), (bx, by, bw, bh) in zip(MID_TOK, FUNNEL_BARS):
    PATH(f"M {tx+20} {ty+8:.1f} L {bx} {by+bh/2:.1f}", stroke=NAVY, sw=2.0, arrow="end")
M(768, 247, 15, "ε_{θ_{*}'}(·)")
PATH('M 774 203 L 814 43', stroke='#111827', sw=1.4, dash='6,4')
PATH('M 774 391 L 814 426', stroke='#111827', sw=1.4, dash='6,4')

R(814, 43, 208, 383, fill='#f2f2f2', stroke='#4b5563', sw=1.3, rx=6, dash='6,4')
TW(819, 59, 196, 'All Learned Concept Tokens', bold=False)
T(917, 78, 16, 'of The l-th Layer', align='middle')
EXP_TOK = [(821,84,'#67358c'),(883,84,'#21b48b'),(932,84,'#1f77b4'),(979,84,'#d62332')]
for tx,ty,c in EXP_TOK:
    if tx==883: hatch(tx,ty,18,18,c,sw=1.3,step=3,cross=True,group='ExpTokens_Hatch')
    else: checker(tx,ty,18,18,c,n=5,group='ExpTokens_Checker')
for k in range(3):
    DOT(858 + k * 9, 100, 1.9, fill=INK)
for (tx, ty, c), lab in zip(EXP_TOK, ["ŷ^{l}_{1}", "ŷ^{l}_{g-1}", "ŷ^{l}_{g}", "ŷ^{l}_{g+1}"]):
    M(tx + 12, 128, 14, lab, align="middle")
PATH("M 916 118 L 916 133", stroke="#111827", sw=2.0, arrow="end")
T(840, 151, 16, 'Text')
T(827, 170, 16, 'Encoder')
P('884,135 951,135 939,170 896,170', fill=BARBLUE, stroke='#111111', sw=1.8)
T(916, 158, 15, "Γ(·)", align="middle")
PATH("M 916 172 L 916 191", stroke="#111827", sw=2.0, arrow="end")
T(926, 187, 15.6, 'Embeddings')
EMB = [(863, '#6e2fa1'), (890, '#05b4f3'), (916, '#00b04b'), (943, '#0072cc'), (970, '#b80006'), (997, '#94ce55')]
for cx,c in EMB:
    CIRCLE(cx, 202, 9.3, fill=c, stroke='#111111', sw=1.6)
M(830, 208, 16, 'ê^{l}')
for cy,c in [(233,'#f47b22'),(258,'#ffc301'),(282,'#eab28d')]:
    CIRCLE(836, cy, 9.3, fill=c, stroke='#111111', sw=1.6)
M(858, 247, 15, 'ĉ^{l}')
PATH('M 846 259 L 885 259', stroke='#111111', sw=2, arrow='end')
PATH('M 916 212 L 916 228', stroke='#111111', sw=2, arrow='end')
SEM = [['#92d14c','#02aef8','#ffc000','#f6c5b7'],
       ['#e2f1d2','#b7c5ea','#883815','#fffdf6'],
       ['#c4e1b1','#0074b8','#fe0100','#7a2ba2'],
       ['#01af4e','#dae0f8','#f8ad83','#c39003']]
for i,rowc in enumerate(SEM):
    for j,c in enumerate(rowc):
        R(885+j*15.25,228+i*15.25,15.25,15.25,fill=c,stroke='none')
R(885,228,61,61,fill='none',stroke='#111111',sw=1.5)
T(950, 246, 16, 'Semantic')
T(950, 265, 16, 'Relations')
M(893, 307, 15, "M")
T(924, 307, 15.8, 'Weight')
PATH("M 916 290 L 916 313", stroke="#111827", sw=2.0, arrow="end")
for cx in (834.5,895,944,990):
    bowtie(cx-12,316,24,37,'#0071c1',stroke=NAVY,sw=1.5)
for k in range(3):
    DOT(854+k*9,334,1.9,fill=INK)
for cx, lab in [(838, "ΔW^{l}_{1}"), (896, "ΔW^{l}_{g-1}"), (943, "ΔW^{l}_{g}"), (988, "ΔW^{l}_{g+1}")]:
    M(cx, 369, 14, lab, align="middle")
PATH("M 922 371 L 922 390", stroke="#111827", sw=2.0, arrow="end")
R(826, 394, 45, 21, fill="#e9dff5", stroke="#6b21a8", sw=1.3, rx=6, dash="6,4")
M(848, 410, 14, "W_{0}^{l}", align="middle")
TW(878, 411, 14, "+")
R(897, 394, 48, 21, fill="#e9dff5", stroke="#6b21a8", sw=1.3, rx=6, dash="6,4")
M(921, 410, 14, "ΔŴ^{l}", align="middle")
PATH("M 946 404 L 966 404", stroke="#111827", sw=2.0, arrow="end")
R(970, 394, 33, 21, fill="#e9dff5", stroke="#6b21a8", sw=1.3, rx=6, dash="6,4")
M(986, 410, 14, "θ_{*}^{'}", align="middle")
TW(826, 442, 183, 'The l-th Transformer Layer', bold=False)
PATH('M 723 392 L 723 452', stroke=NAVY, sw=2, arrow='end')
T(732, 427, 16, 'Output')
e('text x=632 y=396 rot=-90 font=sans size=15.5 color=#111111 text="Layer-Wise Concept Tokens"')
PATH('M 651 190 L 651 218', stroke=NAVY, sw=2, arrow='end')
dogs = Image.open(os.path.join(HERE,'assets','out_dogs.jpg'))
for name,x,l,r in [('bike_left',634,1,182),('bike_right',821,188,370)]:
    src='assets/'+name+'.png'
    dogs.crop((l,1,r,182)).save(os.path.join(HERE,src))
    ASSET(name,x,455,r-l,181,src)
R(633, 454, 372, 183.5, fill='none', stroke='#c8102e', sw=3)
PATH('M 818 454 L 818 637', stroke='#c8102e', sw=6)

# ================================================================
# RIGHT PANEL
# ================================================================
T(1049, 35, 15.5, 'Initial Text Prompt: A Throne in The Middle of Palace', bold=True)
T(1050, 57, 15.4, "Region Text Prompt (Users' Conditions):", bold=True)
R(1048, 63, 233, 61, fill='#f2f2f2', stroke='none', rx=4)
T(1050, 78, 15.4, 'V1 Dog', '#f08a24', True)
T(1109, 79, 15.5, 'Sitting on The Throne', bold=True)
T(1050, 97, 15.4, 'V2 Teddybear', '#c8102e', True)
T(1154, 98, 15.5, 'Near The Throne', bold=True)
T(1050, 116, 15.5, 'V3 Cat', '#0f9d58', True)
T(1102, 116, 15.5, 'Near The Throne', bold=True)
PATH('M 1279 92 L 1318 92 L 1318 149', stroke='#111827', sw=2.2, arrow='end')
TW(1058, 153, 113, 'Bounding Boxes', bold=False)
R(1050, 158, 132, 136, fill=PEACH, stroke='#1f2937', sw=2)
R(1090, 200, 54, 94, fill='none', stroke='#f08a24', sw=2)
R(1054, 247, 32, 47, fill='none', stroke='#c8102e', sw=2.4)
R(1147, 248, 33, 46, fill='none', stroke='#0f9d58', sw=2.4)
BA(1188, 235, 28, 15, "#f8bd6e", "#f08a24", stroke="#7a4a12", sw=1.3)
snowflake(1212, 193, 12)

P('1225,193.5 1318,215 1411.7,193.5 1411.7,295.5 1318,274.5 1225,295.5', fill=GREEN, stroke=NAVY, sw=1.8)
RBARS = [(1245,203,11.8,83), (1278.3,210.5,11.8,68.5), (1312,217,11.8,56),
         (1348.2,210.5,11.8,68.5), (1379.8,203,11.8,83)]
for (bx, by, bw, bh) in RBARS:
    R(bx, by, bw, bh, fill=BARBLUE, stroke=NAVY, sw=1.4, pptx_group='FunnelBars')
RT = [(1241, "#fbc300"), (1276, "#c10007"), (1310, "#01ae55"), (1344, "#fd0003"), (1376, "#92d24a")]
for (tx, c) in RT:
    R(tx, 164, 19, 18, fill=c, stroke=NAVY, sw=1.2)
for (tx, c), (bx, by, bw, bh) in zip(RT, RBARS):
    PATH(f"M {tx+9.5} 182 L {tx+9.5} {by}", stroke=NAVY, sw=2.0, arrow="end")
T(1223, 159, 15.4, 'Layer-Wise Concept Tokens')
M(1261, 302, 14, "ε_{θ_{*}'}(·)")

R(1049, 334, 375, 304, fill=PEACH, stroke='#4b5563', sw=1.3, rx=6, dash='6,4')
TW(1125, 352, 185, 'The l-th Transformer Layer', bold=False)
TW(1109, 631, 253, 'Layer-Wise Regional Cross-Attention', bold=False)
PATH('M 1168 391 L 1168 571', stroke='#111111', sw=2)
group = 'Attention_Query'
QX, QY, QCW, QCH = 1058.5, 441.5, 10.5, 10.1
for i in range(8):
    for j in range(8):
        R(QX + j * QCW, QY + i * QCH, QCW, QCH, fill="#dcdcf0", stroke="#2b2b5e", sw=0.8)
M(1090, 435, 16, "Q^{l}", align="middle")
T(1090, 540, 15.6, 'Query', align='middle')
R(1079, 461, 43, 58, fill="none", stroke="#f08a24", sw=2.2)
R(1057, 489, 22, 30, fill="none", stroke="#c8102e", sw=2.2)
R(1122, 489, 21, 30, fill="none", stroke="#0f9d58", sw=2.2)

ATT = [('red', 364.5, '#c8102e', 350.5), ('orange', 455, '#f08a24', 440.5), ('green', 544.5, '#0f9d58', 530.5)]
for name, y0, col, gy in ATT:
    group = 'Attention_'+name+'_KeyValue'
    for x,sym in [(1187,'K'),(1249,'V'),(1303,'f')]:
        M(x, y0+18, 15, sym+'^{l}_{u}', align='middle')
    for k in range(5):
        for x in (1207.5,1267):
            R(x, y0+k*10.3, 10.5, 10.3, fill=col, stroke=NAVY, sw=1.1)
    T(1198, y0+68, 16, 'Key', fill=col)
    T(1253, y0+68, 16, 'Value', fill=col)
    for x0,x1 in [(1143 if name=='orange' else 1168,1207),(1218,1267),(1278,1325)]:
        PATH(f'M {x0} {y0+27} L {x1} {y0+27}', stroke='#111111', sw=2, arrow='end')
    gx = 1326.25 if name=='red' else 1327.4
    group = 'Attention_'+name+'_Feature'
    for i in range(8):
        for j in range(8):
            active = {'red': i>=5 and j<2, 'orange': i>=2 and 2<=j<=5, 'green': i>=5 and j>=6}[name]
            R(gx+j*10.42,gy+i*10.1,10.42,10.1,fill=col if active else '#e5dff1',
              stroke='#252856',sw=1.35,id=f'{name}_r{i}_c{j}')
group = ''

for name,x,y,w,h,bounds,color in [
    ('img1',1464,24,129,130,(7,77,36,51),'#bf0303'),
    ('img2',1465,176,128,130,(36,32,57,98),'#ee7e32'),
    ('img3',1465,336,128,126,(91,77,36,49),'#06a65b')]:
    ASSET(name,x,y,w,h,unmark(name,bounds))
    bx,by,bw,bh=bounds
    R(x+bx+2,y+by+2,bw-4,bh-4,fill='none',stroke=color,sw=4,id=name+'_annotation')
ASSET('img4',1466,492,129,129,'assets/result.png')
for cy in (167,322):
    for dx,dy in [(9,0),(0,9)]:
        PATH(f'M {1530-dx} {cy-dy} L {1530+dx} {cy+dy}', stroke='#111111', sw=6)
PATH("M 1528 464 L 1528 487", stroke="#111827", sw=2.4, arrow="end")
T(1470, 637, 15.5, 'Noise Estimation')
PATH('M 1436.8 90 L 1436.8 408', stroke='#111111', sw=2.5)
PATH('M 1411 248 L 1437 248', stroke='#111111', sw=2.5)
for y in (90,248,407):
    PATH(f'M 1436 {y} L 1465 {y}', stroke='#111111', sw=2.4, arrow='end')
M(1451, 78, 13, "E^{τ}_{2}", align="middle")
M(1451, 232, 13, "E^{τ}_{1}", align="middle")
M(1451, 385, 13, "E^{τ}_{3}", align="middle")
M(1451, 545, 13, "E^{τ}_{*}", align="middle")
PATH("M 1316 274 L 1049 330", stroke="#111827", sw=1.4, dash="6,4")
PATH("M 1316 274 L 1424 330", stroke="#111827", sw=1.4, dash="6,4")

with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(L) + "\n")
print("wrote", OUT, len(L), "lines")
