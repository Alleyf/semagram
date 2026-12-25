# C03 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C03_hand.sema`
Reference: `benchmark/references/C03.webp` (480×196, gallery thumbnail)
Canvas: `w=480 h=196 bg=#ffffff font=arial rect_rx=0`
Exported SVG: `docs/validation/hand_drawn/C03.svg` (from the previous round; not regenerated this round because `pixel_gate` still fails on SSIM)

## Final metrics (round 7)

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` (default renderer) | **PASS** — `meanAbs=9.84`, `ssim=0.8544`, `inkIoU=0.873`, `inkIoU_soft=0.850`, `diffInk=5702` | meanAbs ≤ 14 (met), inkIoU ≥ 0.45 (met) |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS** — `meanAbs=9.19`, `ssim=0.8676`, `inkIoU=0.879`, `inkIoU_soft=0.855`, `diffInk=5502` | same rasteriser as benchmark |
| Residual decomposition (default / inkscape) | `missing=3.2% extra=1.5% inkTone=47.0% bgTone=5.5% shade=42.8%` / `missing=2.0% extra=2.2% inkTone=42.7% bgTone=6.5% shade=46.7%` | — |
| Geometry check | **PASS** — `overlap=0 crossings=0 labels=0/0 contrast=8.39` | met |
| Benchmark SSIM | **0.870277** | ≥ 0.90 (not met, −0.030) |
| Benchmark `ssim_soft` (diagnostic) | **0.934227** | not gated (above 0.90) |
| Benchmark MAE | **0.035961** | ≤ 0.05 (met) |
| Benchmark foreground IoU | **0.963907** | ≥ 0.85 (met) |
| Structure gate | **True** — text=147, path=44, rect=13640, ellipse=10, polygon=8, polyline=0, line=194, image=1, g=135 (geom=13896) | met |
| `mosaic_cells` / `mosaic_suspect` | **117 / False** | ≤ 400 (met) |
| `flat_assets` | **0** | diagnostic |
| `pixel_gate` | **False** (`pixel_gate_failed`, SSIM 0.8703 < 0.90) | — |

Compared with the start of this round: verify meanAbs 10.91 → **9.84** (default) / 10.22 → **9.19** (inkscape),
inkIoU 0.852 → **0.873**, inkIoU_soft 0.828 → **0.850**, diffInk 6715 → **5702**; benchmark SSIM
0.811662 → **0.870277**, ssim_soft 0.908549 → **0.934227**, MAE 0.040126 → **0.035961**, IoU
0.961951 → **0.963907**, `mosaic_cells` 117 → 117, `flat_assets` 0 → 0.

The SSIM gate (0.90) is still not reached, but the gap halved (0.088 → 0.030). `ssim_soft` is now
**0.9342**, and the residual is still dominated by inkTone + shade = 89% of the residual (crisp vector
vs blurry webp), with missing/extra down to 2.0% / 2.2%. No canvas-level blur was added and no
thresholds were changed.

## What changed this round

### 1. Ellipse (b): centre, radii, rotation and blur re-fitted (largest gain)

The previous round had `cx=103 cy=129`, radii ×1.0, `rot=-30.2`, `blur=0.8`. Measuring the ring dark
minima as a function of angle showed the candidate rings were ~1px too large on the left/bottom side
(centre shifted), and that the reference ring edges are sharper than `blur=0.8` once the geometry is
aligned. Re-fitted to `cx=103.75 cy=129.5`, radii ×0.989 (`82.78/41.64`, `69.72/34.62`, `55.38/27.69`,
`42.03/20.77`, `27.69/13.85`), `rot=-29.9`, `blur=0.45`.

Result: SSIM 0.81166 → **0.84462** (+0.0330), ellipse region SSIM 0.705 → **0.865**.
Breakdown of the gain: centre shift +0.0144, radius scale +0.0045, blur 0.8→0.45 +0.0040,
rotation −30.2→−29.9 +0.0011.

### 2. a_i / y_i labels: font, subscript metrics, baseline and faux-bold

- All 30 labels now use `font="Constantia"` (previously only a_1/a_2/y_1/y_2 did; the rest fell back
  to Times).
- `script_scale=0.5` (default 0.64; the reference subscripts are ~4px tall, not 5–6px) and
  `script_drop=0.16` (default 0.24).
- All 30 labels shifted down by 0.75px (`y=15.2/45.2/77.2/107.2/139.2/169.2`).
- `stroke=#2a3640 sw=0.15` faux-bold.

Result: SSIM 0.84462 → **0.86155** (+0.0169), soft 0.9207 → 0.9307, MAE 0.0384 → 0.0371.
Breakdown: baseline shift +0.0086, script_scale 0.5 +0.0011, script_drop 0.16 +0.0010,
faux-bold +0.0008, Constantia +0.0002.

### 3. Ellipse (b) labels and dashed axes

- `a_1` moved from `(162,92)` to `(185,87)` — the reference label sits at the right end of the a_1
  axis (x=185–189, y=84–88), not near the centre. +0.0012.
- `e_2` y 74 → 73 (+0.0002); `y` x 147 → 145 (+0.0001).
- Dashed axes re-measured: `e1` `dash="3,2.5"` → `"9,1.5"`, `e2` `"3,2.5"` → `"6.5,1.5"`,
  `a1`/`a2` `"3,2.5"` → `"4,1.5"`. Combined +0.0019.

### 4. Panel borders: dash period, phase and blur

The reference dash period is ~8.0–8.1px with ~5.3px dashes (not 6px dashes / 8px period). Changed
all 12 border lines from `dash="6,2" blur=0.4` to per-border `dash="5.3,2.7–2.8"` (period 8.0–8.1)
and `blur=0.25`; retuned `dashoffset` per border (`ab_left b` 0 → −3, `c_bot` 0 → −1, `c_left` 1 → 0,
others ±0–1). Corner arcs `blur=0.4` → `0.25`.

Result: SSIM 0.86155 → **0.87028** (+0.0087), MAE 0.0371 → 0.0360, IoU 0.96195 → 0.96391.
Breakdown: dash 6,2 → 5.3,2.77 +0.0018, per-border periods +0.0005, offsets +0.0017,
blur 0.4 → 0.25 +0.0006, plus the a-grid fill and output-block changes below.

### 5. a-grid cell fills

All 24 distinct pink cell fills re-measured from the reference cell centres (3×3 interior mean) and
updated (e.g. `#f2cbf0` → `#f7d0f3`, `#e29bdf` → `#e89fde`, `#d36cc8` → `#d871cc`,
`#cc76e3` → `#d375d8`). Result: SSIM 0.86378 → 0.86412 (+0.0003), MAE 0.03696 → 0.03686.

### 6. Output block (a), dots, band labels, titles

- Output block top face `#ffd5b9` → `#f5c2a4`; bottom shadow `h=2.0 opacity=0.5 blur=0.5` →
  `h=1.2 opacity=0.35 blur=0.4` (the shadow was too dark and extended to y=61; the reference shadow
  is one row at y=60). +0.0006.
- `...` dots x 457 → 458.5 (+0.0007).
- AR/VAR/BAR label sizes 8.5/8.5/9 → 8.0/8.0/8.5 (+0.0002).
- `(c)` title: `stroke=#3a3a3a sw=0.2`, `blur=0.5` → `0.4` (+0.0007); `(a)`/`(b)` title size
  6.5 → 6.45 (+0.0002).

### 7. Tried and reverted (kept out of the final candidate)

- **Canvas `blur=0.15–0.4`**: SSIM 0.8102–0.8108 vs 0.81166 baseline (all worse; global blur lowers
  the crisp a-grid/y-grid contrast more than it helps the soft edges).
- **Ellipse at the old centre**: blur 0.4–0.7 / 0.9–1.2, sw 1.0–1.4, darker strokes, rx/ry aspect
  ratio ±0.5–1%: all worse. (At the corrected centre, blur 0.45 is optimal; 0.5–1.0 are worse.)
- **a-grid lines**: `blur=0.4–0.6`, wider `sw` 1.6–2.0, lighter colours, and a lighter 2.4px halo
  underlay line: all worse (SSIM 0.777–0.806 vs 0.8117). The reference line core is crisp; spreading
  it lowers local contrast more than the halo gains.
- **Output block math `stroke` sw=0.15–0.35**, output-label x/y shifts: neutral or worse.
- **a_i/y_i `script_scale` 0.7–0.9, `script_drop` 0.0–0.1, dx ±0.5**: worse.
- **`(c)` title**: size 6.3–6.4, `letter_spacing` −0.05/−0.1, darker colour `#1a1a1a`/`#111111`,
  `font=Constantia`: all worse. **`(b)` title**: y=135/137, `letter_spacing=0.3`: worse.
- **Band labels `font=times`**, AR band bottom 57.2, seq-bar top-face geometry, dots y shift,
  a1/a2 axis opacity 0.65–0.85 / darker colours: all slightly worse.

## Residual hotspots and causes

Final regional SSIM (benchmark render):

| Region | SSIM | Area | Deficit share | Main cause |
| --- | --- | --- | --- | --- |
| (c) a-grids row 1 / row 2 / row 3 | 0.898 / 0.895 / 0.879 | 51.4% | 55% | 1px crisp grid lines vs reference 1px core + soft halo; pink cell edges lack the reference's JPEG halo |
| (b) ellipse | 0.865 | 24.6% | 27% | Ring edges (blur 0.45 vs reference ~1px transition); (b) title at x=13 |
| (c) title | 0.622 | 2.6% | 7.4% | Reference title is bolder/darker and its glyph spacing differs; candidate text is ~4px longer |
| (a) output block | 0.782 | 3.9% | 6.5% | Thin math labels vs bold serif; top-face grid lines thinner |
| (a) sequence bars | 0.812 | 4.2% | 5.9% | Top-face/outline geometry and fill gradient |
| (c) bands | 0.912 | 5.1% | 3.3% | Band edges and AR/VAR/BAR glyph width |
| (a) input block | 0.916 | 4.2% | 2.6% | Embedded patch asset (MAD ~6.4, webp decode shift) |
| rest (borders, dots, labels) | 0.82 | 11.2% | 14.8% | 1px dash-phase residuals on panel borders; `...` dots; y_4 labels |

The remaining gap is still inkTone (42.7%) + shade (46.7%) = 89% of the residual: the reference is a
blurry webp thumbnail and the candidate is a crisp vector drawing. The a-grids (51% of the image) and
the ellipse (25%) are now well aligned; pushing SSIM further would need either per-line soft halos
that the engine cannot express without lowering local contrast, or matching the reference's JPEG
chroma noise. No canvas-level blur was added to game SSIM and no thresholds were changed.

## Engine gap list

1. **`math` subscripts are single-character unless braced** (carried over). `expr="y_10"` renders `y`
   with subscript `1` followed by a full-size `0`; `expr="y_{10}"` is required.
2. **`math` `blur=` filter region** (carried over; not retried this round).
3. **`heatmap` colour ramp is 1D** (carried over; y-grids are already 0.96).
4. **`heatmap` has no compact encoding for fine grids** (carried over; 13,500 rects, 1.45 MB SVG).
5. **`heatmap` `blur` filter region is `-10%..120%`** (carried over).
6. **`rect` has no `linecap` control** (carried over).
7. **`math` labels render thinner than bold serif reference glyphs** (carried over; `stroke=`/`sw=`
   now helps slightly on the a_i/y_i labels, +0.0008).
8. **`crop_asset.mjs` / ffmpeg yuv420p→RGB decode differs from PIL's webp decode** (carried over).
9. **`ellipse blur=` interacts strongly with geometry alignment.** At the old centre `blur=0.8` was
   optimal; after correcting the centre/radii the optimal σ dropped to 0.45. Worth noting for other
   replicas: re-fit blur after moving geometry.
10. **`line blur=` works correctly** (userSpaceOnUse filter box padded by 4σ+14); the a-grid line
    blur regressions are a fidelity result, not a filter bug.
11. **`text stroke=`/`sw=` works on rotated titles**; **`math stroke=`/`sw=`** works on labels;
    **`math script_scale=`/`script_drop=`** work as documented (including values below the default
    drop). No new engine gaps found this round.
