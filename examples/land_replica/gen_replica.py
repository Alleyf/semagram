#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Generate a semagram (.sema) 1:1 replica of the reference figure
   "Text Prompt / Layer-Wise Concept Tokens / Task Learner / Regional Cross-Attention".
   Reference: clipboard-2026-12-22T15-26-37-539Z-165a8089.jpg  (1611 x 644)

   Geometry was measured from the reference with pixel probes; every diagram
   element is drawn with native semagram atoms (rect / poly / path / text / math /
   dot / circle / zone / block_arrow).  Only photographic panels are embedded as
   raster assets (asset atom), cropped 1:1 from the reference.
   Text sizes are auto-fitted to the measured ink widths (Arial metrics).
"""
import os, math
from PIL import ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "land_replica.sema")
L = []
def e(s): L.append(s)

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
def hatch(x, y, w, h, color, sw=1.2, step=3.0, cross=False, bg="#ffffff", border="#1f2a4d"):
    """Diagonal (and optional cross) hatch clipped to the box."""
    R(x, y, w, h, fill=bg, stroke=border, sw=1.4)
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

def checker(x, y, w, h, color, sw=1.0, n=4, border="#1f2a4d"):
    R(x, y, w, h, fill="#ffffff", stroke=border, sw=1.4)
    cw, ch = w / n, h / n
    for i in range(n):
        for j in range(n):
            if (i + j) % 2 == 0:
                R(x + i * cw, y + j * ch, cw, ch, fill=color, stroke=color, sw=sw)

def bowtie(x, y, w, h, fill, stroke="#0f224d", sw=1.3):
    h1 = h / 2
    tw, bw = w, w * 0.5
    cx = x + w / 2
    P(f"{x:.1f},{y:.1f} {x+w:.1f},{y:.1f} {cx+bw/2:.1f},{y+h1:.1f} {cx-bw/2:.1f},{y+h1:.1f}", fill=fill, stroke=stroke, sw=sw)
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
GREEN = "#d3eeb7"

PATH("M 608 14 L 608 630", stroke="#1f2937", sw=2.2, dash="9,6")
PATH("M 1034 14 L 1034 630", stroke="#1f2937", sw=2.2, dash="9,6")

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

TOK_X = [232, 264, 298, 332, 364]
TOK_W, TOK_H = 16, 15
BAR_SPECS = [(232, 83, 13, 84), (267, 90, 11, 69), (302, 98, 12, 55), (336, 90, 12, 67), (370, 82, 12, 84)]

for ri, r in enumerate(ROWS):
    o = r["off"]
    # ---- prompt line ----
    TW(19, r["promptY"], 83, "Text Prompt", bold=False)
    M(106, r["promptY"], 15, f"p^{{k}}_{{{r['sub']}}}")
    T(140, r["promptY"], 14, ":", bold=False)
    TW(148, r["promptY"], 57, r["kw"], fill=r["kwc"])
    # ---- photo ----
    px, py, pw, ph = r["photo"]
    ASSET(f"photo_{ri}", px, py, pw, ph, f"assets/photo_{ri}.jpg")
    # ---- task label ----
    TW(33, r["taskY"], 68, r["task"])
    TW(r["taskkwx"], r["taskY"], r["taskkww"], r["taskkw"], fill=r["kwc"])
    # ---- x^k label + arrow ----
    M(176, r["xmathY"], 15, r["xmath"])
    BA(174, r["arrowY"], 30, 18, r["arrow_c"][0], r["arrow_c"][1], stroke="#7a4a12", sw=1.3)
    # ---- LoRA container ----
    Z(206, r["contY"], 193, r["contH"])
    TW(208, r["contY"] + 15, 196, "Layer-Wise Concept Tokens", bold=False)
    for i, cx0 in enumerate(TOK_X):
        R(cx0, r["tokY"], TOK_W, TOK_H, fill=r["toks"][i], stroke="#0f224d", sw=1.2)
    for i, (bx, by, bw, bh) in enumerate(BAR_SPECS):
        tx = TOK_X[i] + TOK_W / 2
        PATH(f"M {tx:.1f} {r['tokY']+TOK_H:.1f} L {tx:.1f} {by+o:.1f}", stroke=NAVY, sw=2.0, arrow="end")
    y0, yw1, yw2, y1 = r["hex"]
    P(f"213,{y0} 307,{yw1} 400,{y0} 400,{y1} 307,{yw2} 213,{y1}", fill=PEACH, stroke=NAVY, sw=1.5)
    for (bx, by, bw, bh) in BAR_SPECS:
        R(bx, by + o, bw, bh, fill=BARBLUE, stroke=NAVY, sw=1.4)
    TW(307, y1 - 4, 44, "LoRA", align="middle")
    for tx in (235, 307, 379):
        bowtie(tx - 16, y1 + 6, 32, 35, r["lora"], stroke=NAVY, sw=1.3)
    for tx in (270, 342):
        for k in range(3):
            DOT(tx + k * 8, y1 + 19, 1.8, fill=INK)
    M(398, y1 + 20, 13, "Δθ_{%s}" % r["sub"], align="start")
    # token-set label to the right of the container
    M(386, r["contY"] + 32, 13, "{y^{k,l}_{%s}}^{L}_{l=1}" % r["sub"], align="start")
    M(403, r["contY"] + 80, 14, "ε_{θ_{0}}(·)")
    snowflake(416, r["snowY"], 12)
    # ---- Task Learner container ----
    Z(448, r["contY"], 108, r["contH"])
    TW(455, r["tlTitleY"], 93, "Task Learner", bold=False)
    Z(452, r["sqY"] - 11, 99, 134, rx=6, fill="none", stroke="#1f2937", sw=1.3, dash="6,4")
    sqy = r["sqY"]
    hatch(458, sqy, 16, 15, r["tl_line"], sw=1.1, step=2.6)
    hatch(492, sqy, 15, 15, r["tl_line"], sw=1.1, step=2.6, cross=True)
    checker(526, sqy, 15, 15, r["tl_line"], n=4)
    M(500, r["sqY"] + 43, 14, "{ŷ^{l}_{%s}}^{L}_{l=1}" % r["sub"], align="middle")
    for tx in (454, 521):
        bowtie(tx, r["sqY"] + 56, 25, 37, r["tl_trap"], stroke=NAVY, sw=1.3)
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
    mx = x1 + 18
    PATH(f"M {x0} {y0} C {mx} {y0}, {mx} {y1}, {x1} {y1}", stroke="#111827", sw=2.4, arrow="end")

curved(553, 124, 582, 208)
curved(553, 330, 582, 242)
M(585, 232, 13, "L_{CCL}", align="middle")
curved(553, 433, 582, 412)
curved(553, 639, 582, 451)
M(585, 441, 13, "L_{CCL}", align="middle")

# ================================================================
# MIDDLE PANEL
# ================================================================
TW(672, 33, 197, "Text Prompt for Inference:")
TW(869, 33, 48, "V* Dog", fill="#c8102e")
TW(921, 33, 100, "Rides A Bike")

ASSET("noise_map", 671, 42, 96, 111, "assets/noise_map.jpg")
T(691, 172, 15, "Noise Map")
PATH("M 724 178 L 724 198", stroke=NAVY, sw=2.0, arrow="end")
R(643, 52, 13, 152, fill="#ffffff", stroke="#ffffff", sw=0.2, rot=-90,
  label="V* Dog Rides A Bike", label_size=15, label_color="#c8102e")

MID_TOK = [(648, 220, "#f20904"), (648, 254, "#fab693"), (648, 286, "#ee7d39"),
           (648, 321, "#bc010c"), (648, 355, "#f3ceb1")]
FUNNEL_BARS = [(682, 225, 82, 10), (689, 255, 68, 10), (696, 291, 56, 11),
               (689, 326, 68, 11), (681, 359, 83, 11)]
for (tx, ty, c) in MID_TOK:
    R(tx, ty, 20, 17, fill=c, stroke=NAVY, sw=1.2)
snowflake(683, 188, 12)
P("673,203 774,203 750,296 774,389 672,389 696,296", fill=GREEN, stroke=NAVY, sw=1.6)
for (bx, by, bw, bh) in FUNNEL_BARS:
    R(bx, by, bw, bh, fill=BARBLUE, stroke=NAVY, sw=1.4)
for (tx, ty, c), (bx, by, bw, bh) in zip(MID_TOK, FUNNEL_BARS):
    PATH(f"M {tx+20} {ty+8:.1f} L {bx} {by+bh/2:.1f}", stroke=NAVY, sw=2.0, arrow="end")
M(752, 238, 14, "ε_{θ_{*}'}(·)")
PATH("M 774 206 L 805 48", stroke="#111827", sw=1.4, dash="6,4")
PATH("M 774 388 L 805 434", stroke="#111827", sw=1.4, dash="6,4")

R(805, 42, 215, 394, fill="#f2f2f2", stroke="#4b5563", sw=1.3, rx=6, dash="7,5")
T(913, 54, 13.5, "All Learned Concept Tokens", align="middle")
T(913, 72, 13.5, "of The I-th Layer", align="middle")
EXP_TOK = [(824, 86, "#997bc3"), (886, 86, "#95e0c1"), (928, 86, "#3b82b0"), (976, 86, "#e47f77")]
checker(824, 86, 24, 24, "#997bc3", n=3)
hatch(886, 86, 24, 24, "#95e0c1", sw=1.5, step=5)
checker(928, 86, 24, 24, "#3b82b0", n=3)
checker(976, 86, 24, 24, "#e47f77", n=3)
for k in range(3):
    DOT(858 + k * 9, 100, 1.9, fill=INK)
for (tx, ty, c), lab in zip(EXP_TOK, ["ŷ^{I}_{1}", "ŷ^{I}_{g-1}", "ŷ^{I}_{g}", "ŷ^{I}_{g+1}"]):
    M(tx + 12, 128, 14, lab, align="middle")
PATH("M 916 118 L 916 133", stroke="#111827", sw=2.0, arrow="end")
T(845, 143, 14, "Text")
T(845, 164, 14, "Encoder")
P("888,135 945,135 934,170 897,170", fill=BARBLUE, stroke=NAVY, sw=1.6)
T(916, 158, 15, "Γ(·)", align="middle")
PATH("M 916 172 L 916 191", stroke="#111827", sw=2.0, arrow="end")
T(928, 188, 14, "Embeddings")
EMB = [(858, "#6e2fa1"), (884, "#05b4f3"), (912, "#00b04b"), (938, "#0072cc"), (964, "#b80006"), (992, "#94ce55")]
for (cx, c) in EMB:
    CIRCLE(cx, 203, 11, fill=c, stroke="#1f2937", sw=1.2)
M(836, 210, 15, "ê^{I}")
for (cy, c) in [(228, "#f47b22"), (252, "#ffc301"), (276, "#eab28d")]:
    CIRCLE(833, cy, 10, fill=c, stroke="#1f2937", sw=1.2)
M(862, 245, 15, "ĉ^{I}")
PATH("M 846 252 L 880 252", stroke="#111827", sw=2.0, arrow="end")
SEM = [["#96cd56", "#06acdc", "#aabb5d", "#f6bc2a"],
       ["#def3d2", "#a8cbf3", "#916b46", "#6e491c"],
       ["#e2f0d6", "#b1cdf2", "#906145", "#763900"],
       ["#c6dfb8", "#066db8", "#a8263e", "#e90913"],
       ["#00af54", "#c6eef0", "#eabda0", "#f0b370"]]
for i, rowc in enumerate(SEM):
    for j, c in enumerate(rowc):
        R(886 + j * 14, 230 + i * 11.2, 14, 11.2, fill=c, stroke="#ffffff", sw=0.6)
T(946, 245, 14, "Semantic")
T(946, 267, 14, "Relations")
M(893, 307, 15, "M")
T(930, 305, 14, "Weight")
PATH("M 916 290 L 916 313", stroke="#111827", sw=2.0, arrow="end")
for cx in (835, 895, 940, 995):
    bowtie(cx - 14, 315, 28, 37, "#1f77b4", stroke=NAVY, sw=1.3)
for k in range(3):
    DOT(860 + k * 9, 332, 1.9, fill=INK)
for cx, lab in [(838, "ΔW^{I}_{1}"), (896, "ΔW^{I}_{g-1}"), (943, "ΔW^{I}_{g}"), (988, "ΔW^{I}_{g+1}")]:
    M(cx, 369, 14, lab, align="middle")
PATH("M 922 371 L 922 390", stroke="#111827", sw=2.0, arrow="end")
R(826, 394, 45, 21, fill="#e9dff5", stroke="#6b21a8", sw=1.3, rx=6, dash="6,4")
M(848, 410, 14, "W_{0}^{I}", align="middle")
TW(878, 411, 14, "+")
R(897, 394, 48, 21, fill="#e9dff5", stroke="#6b21a8", sw=1.3, rx=6, dash="6,4")
M(921, 410, 14, "ΔŴ^{I}", align="middle")
PATH("M 946 404 L 966 404", stroke="#111827", sw=2.0, arrow="end")
R(970, 394, 33, 21, fill="#e9dff5", stroke="#6b21a8", sw=1.3, rx=6, dash="6,4")
M(986, 410, 14, "θ_{*}^{'}", align="middle")
T(830, 440, 12.5, "The I-th Transformer Layer")

PATH("M 722 392 L 722 412", stroke=NAVY, sw=2.2, arrow="end")
T(700, 394, 15, "Output")
ASSET("out_dogs", 633, 454, 370, 182, "assets/out_dogs.jpg")
R(631, 452, 374, 186, fill="none", stroke="#c8102e", sw=3)
PATH("M 817 454 L 817 636", stroke="#c8102e", sw=2)

# ================================================================
# RIGHT PANEL
# ================================================================
TW(1050, 40, 385, "Initial Text Prompt: A Throne in The Middle of Palace")
TW(1050, 62, 279, "Region Text Prompt (Users' Conditions):")
R(1046, 68, 224, 62, fill="#f2f2f2", stroke="none", sw=0.1, rx=4)
TW(1051, 85, 55, "V1 Dog", fill="#f08a24")
TW(1110, 85, 179, "Sitting on The Throne")
TW(1051, 107, 95, "V2 Teddybear", fill="#c8102e")
TW(1150, 107, 100, "Near The Throne")
TW(1051, 129, 50, "V3 Cat", fill="#0f9d58")
TW(1105, 129, 100, "Near The Throne")
PATH("M 1288 99 L 1312 99 L 1312 146", stroke="#111827", sw=2.2, arrow="end")

TW(1050, 155, 132, "Bounding Boxes", bold=False)
R(1044, 153, 142, 139, fill=PEACH, stroke="#1f2937", sw=2)
R(1086, 194, 52, 89, fill="none", stroke="#f08a24", sw=2)
R(1047, 244, 28, 38, fill="none", stroke="#c8102e", sw=2.4)
R(1139, 244, 30, 38, fill="none", stroke="#0f9d58", sw=2.4)
BA(1188, 235, 28, 15, "#f8bd6e", "#f08a24", stroke="#7a4a12", sw=1.3)
snowflake(1212, 193, 12)

P("1225,188 1316,211 1411,187 1411,288 1316,274 1225,289", fill=GREEN, stroke=NAVY, sw=1.6)
RBARS = [(1244, 200, 15, 84), (1277, 207, 13, 70), (1312, 215, 13, 57),
         (1347, 207, 13, 70), (1381, 200, 14, 84)]
for (bx, by, bw, bh) in RBARS:
    R(bx, by, bw, bh, fill=BARBLUE, stroke=NAVY, sw=1.4)
RT = [(1241, "#fbc300"), (1276, "#c10007"), (1310, "#01ae55"), (1344, "#fd0003"), (1376, "#92d24a")]
for (tx, c) in RT:
    R(tx, 164, 19, 18, fill=c, stroke=NAVY, sw=1.2)
for (tx, c), (bx, by, bw, bh) in zip(RT, RBARS):
    PATH(f"M {tx+9.5} 182 L {tx+9.5} {by}", stroke=NAVY, sw=2.0, arrow="end")
TW(1225, 159, 190, "Layer-Wise Concept Tokens")
M(1261, 302, 14, "ε_{θ_{*}'}(·)")

R(1049, 322, 375, 306, fill=PEACH, stroke="#4b5563", sw=1.3, rx=6, dash="7,5")
TW(1101, 346, 298, "The I-th Transformer Layer")

QX, QY, QCW, QCH = 1057, 439, 10.7, 10
for i in range(8):
    for j in range(8):
        R(QX + j * QCW, QY + i * QCH, QCW, QCH, fill="#dcdcf0", stroke="#2b2b5e", sw=0.8)
M(1090, 435, 16, "Q^{I}", align="middle")
T(1089, 537, 15, "Query", align="middle")
R(1079, 461, 43, 58, fill="none", stroke="#f08a24", sw=2.2)
R(1057, 489, 22, 30, fill="none", stroke="#c8102e", sw=2.2)
R(1122, 489, 21, 30, fill="none", stroke="#0f9d58", sw=2.2)

ATT = [("red", 362, "#c8102e", 351), ("orange", 448, "#f08a24", 440), ("green", 534, "#0f9d58", 530)]
for name, y0, col, gy in ATT:
    M(1178, y0 + 12, 14, "K^{I}_{u}", align="middle")
    M(1232, y0 + 12, 14, "V^{I}_{u}", align="middle")
    M(1296, y0 + 12, 14, "f^{I}_{u}", align="middle")
    for k in range(5):
        R(1200, y0 + k * 10, 17, 10, fill=col, stroke=NAVY, sw=1.0)
        R(1266, y0 + k * 10, 11, 10, fill=col, stroke=NAVY, sw=1.0)
    T(1197, y0 + 63, 14, "Key", fill=col)
    T(1258, y0 + 63, 14, "Value", fill=col)
    PATH(f"M 1144 {y0+25} L 1197 {y0+25}", stroke="#111827", sw=2.0, arrow="end")
    PATH(f"M 1219 {y0+25} L 1264 {y0+25}", stroke="#111827", sw=2.0, arrow="end")
    PATH(f"M 1279 {y0+25} L 1322 {y0+25}", stroke="#111827", sw=2.0, arrow="end")
    gx = 1326
    for i in range(8):
        for j in range(8):
            R(gx + j * 9.9, gy + i * 9.9, 9.9, 9.9, fill="#dcdcf0", stroke="#2b2b5e", sw=0.8)
    if name == "red":
        for i in (5, 6, 7):
            for j in (0, 1):
                R(gx + j * 9.9, gy + i * 9.9, 9.9, 9.9, fill="#e02020", stroke="#8b0000", sw=0.8)
    if name == "orange":
        for i in (2, 3, 4, 5, 6, 7):
            for j in (2, 3, 4, 5):
                R(gx + j * 9.9, gy + i * 9.9, 9.9, 9.9, fill="#f08a24", stroke="#8b4a10", sw=0.8)
    if name == "green":
        for i in (5, 6, 7):
            for j in (6, 7):
                R(gx + j * 9.9, gy + i * 9.9, 9.9, 9.9, fill="#0f9d58", stroke="#04512c", sw=0.8)

ASSET("img1", 1464, 24, 129, 130, "assets/img1.jpg")
ASSET("img2", 1465, 176, 128, 130, "assets/img2.jpg")
ASSET("img3", 1465, 336, 128, 126, "assets/img3.jpg")
ASSET("img4", 1466, 493, 126, 120, "assets/img4.jpg")
T(1516, 172, 26, "+")
T(1516, 317, 26, "+")
PATH("M 1528 464 L 1528 487", stroke="#111827", sw=2.4, arrow="end")
TW(1466, 637, 128, "Noise Estimation")
PATH("M 1436 88 L 1436 400", stroke="#111827", sw=2.2)
PATH("M 1411 250 L 1436 250", stroke="#111827", sw=2.2)
PATH("M 1436 88 L 1462 88", stroke="#111827", sw=2.2, arrow="end")
PATH("M 1436 242 L 1462 242", stroke="#111827", sw=2.2, arrow="end")
PATH("M 1436 395 L 1462 395", stroke="#111827", sw=2.2, arrow="end")
M(1451, 78, 13, "E^{τ}_{2}", align="middle")
M(1451, 232, 13, "E^{τ}_{1}", align="middle")
M(1451, 385, 13, "E^{τ}_{3}", align="middle")
M(1451, 545, 13, "E^{τ}_{*}", align="middle")
PATH("M 1316 274 L 1049 330", stroke="#111827", sw=1.4, dash="6,4")
PATH("M 1316 274 L 1424 330", stroke="#111827", sw=1.4, dash="6,4")

with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(L) + "\n")
print("wrote", OUT, len(L), "lines")
