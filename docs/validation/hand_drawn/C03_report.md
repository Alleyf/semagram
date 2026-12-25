# C03 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C03_hand.sema`
Reference: `benchmark/references/C03.webp` (480×196, gallery thumbnail)
Canvas: `w=480 h=196 bg=#ffffff font=arial rect_rx=0`
Exported SVG: `docs/validation/hand_drawn/C03.svg` (verify + structure gate pass; `pixel_gate` still fails on SSIM)

## Final metrics (this round)

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` (default renderer) | **PASS** — `meanAbs=10.91`, `inkIoU=0.852`, `inkIoU_soft=0.828`, `diffInk=6715` | meanAbs ≤ 14 (met), inkIoU ≥ 0.45 (met) |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS** — `meanAbs=10.22`, `inkIoU=0.85`, `inkIoU_soft=0.83`, `diffInk=6966` | same rasteriser as benchmark |
| Residual decomposition (default / inkscape) | `missing=3.3% extra=3.2% inkTone=49.3% bgTone=5.2% shade=38.9%` / `missing=2.1% extra=3.7% inkTone=45.9% bgTone=6.2% shade=42.1%` | — |
| Geometry check | **PASS** — `overlap=0 crossings=0 labels=0/0 contrast=8.39` | met |
| Benchmark SSIM | **0.811662** | ≥ 0.90 (not met, −0.088) |
| Benchmark `ssim_soft` (diagnostic) | **0.908549** | not gated (above 0.90) |
| Benchmark MAE | **0.040126** | ≤ 0.05 (met) |
| Benchmark foreground IoU | **0.961951** | ≥ 0.85 (met) |
| Structure gate | **True** — text=147, path=44, rect=13640, ellipse=10, polygon=8, polyline=0, line=194, image=1, g=83 (geom=13896) | met |
| `mosaic_cells` / `mosaic_suspect` | **117 / False** | ≤ 400 (met) |
| `flat_assets` | **0** | diagnostic |
| `pixel_gate` | **False** (`pixel_gate_failed`, SSIM 0.8117 < 0.90) | — |

Compared with the start of this round: verify meanAbs 12.56 → **10.91**, inkIoU 0.833 → **0.852**,
inkIoU_soft 0.810 → **0.828**, diffInk 7608 → **6715**; benchmark SSIM 0.768930 → **0.811662**,
ssim_soft 0.881798 → **0.908549**, MAE 0.045235 → **0.040126**, IoU 0.957120 → **0.961951**,
`mosaic_cells` 117 → 117, `flat_assets` 0 → 0.

The SSIM gate is still not reached. `ssim_soft` (both images blurred to σ=1 px) is now **0.9085**, above
the 0.90 gate, which confirms the remaining gap is the crisp-vector vs blurry-webp softness (inkTone +
shade = 88% of the residual), not missing/extra structure (missing 3.3%, extra 3.2%). No canvas-level
blur was added and no thresholds were changed.

## What changed this round

### 1. Panel borders rewritten as measured fill rects + dashed lines + corner arcs

The three panel `rect`s carried both fill and a dashed stroke whose dash phase could not be matched per
edge. Replaced with:

- Fill-only `rect`s (`stroke=none`): `(5,5,187.3,60.9)` `#d9efd2`, `(5,69,187.3,122.9)` `#f8e2d3`,
  `(195.15,5,279.65,186.8)` `#dbe8f6`.
- 10 separate dashed `line`s (`dash="6,2"`, `linecap=butt`, `blur=0.4`, `stroke=#8c8c8c sw=1.0`) at the
  measured border centres: `a_top y=5.05`, `a_bot y=65.9`, `b_top y=68.8`, `b_bot y=191.9`,
  `ab_left x=5.05`, `ab_right x=192.3`, `c_top y=5.05`, `c_bot y=191.8`, `c_left x=195.15`,
  `c_right x=474.8`, each with its own measured `dashoffset` (7/3/7/6/1/6/6/0/1/1).
- 12 corner arc `path`s (`A 4 4`) so the rounded corners stay crisp while the straight runs dash cleanly.

Result: SSIM 0.76893 → **0.77745**.

### 2. Arrows, pill and `y = Ax` (panel a)

- Arrow lines moved to `y=34.8`, `sw=1.0`, `#2a2a2a`, `arrow_size=3.2`, endpoints `65→73.5` and `131→139.5`.
- Pill redrawn as `path` `M 94.3 33.5 L 110.5 33.5 L 110.5 32.5 L 113.8 34.5 L 110.5 36.5 L 94.3 36.5 Z`
  with `fill=#bec6be stroke=#5a6a55 sw=0.9` (was `#f4f4f4`/`#1a1a1a`).
- `y = Ax` moved to `x=93.5 y=29`, `size=7.0`, `stroke=#1a1a1a sw=0.2` (faux-bold), `blur=0.4`.

### 3. Titles and captions

- `(a)`, `(b)`, `(c)` rotated titles: added `blur=0.5` (sizes 6.5/6.5/6.45 kept).
- `sequence x` / `sequence y` rotated bar labels: added `blur=0.5`.
- `...` dots: added `blur=0.5`.
- `AR` / `VAR` / `BAR` band labels: `font=Constantia`, `blur=0.4`, sizes 8.5/8.5/9.

### 4. Math labels

- 30 `a_i` / `y_i` labels: `font="Constantia"` (measured against the reference's serif-bold glyphs).
- Output-block `y_1..y_16`: `script_scale=0.8 script_drop=0.14` (reference subscripts are larger and sit
  lower than the defaults), and `y_{10}..y_{16}` braced so the two-digit subscripts render as subscripts
  (see engine gap 1). Output-block region MAD 18.67 → **17.96**, a-panel 13.06 → **12.90**.

### 5. Ellipse (b) labels, vectors and axes

- Labels moved to measured positions: `a_2 (63,73)`, `e_2 (97,74)`, `a_1 (162,92)`, `e_1 (185,135)`,
  `x (132,81)`.
- `x` vector `(103.5,129)→(132,82)` `#2f5a18 sw=1.3 arrow_size=2.6`; `e1` vector
  `(103.5,129.2)→(132,129.2)` `#356a2e sw=1.0 arrow_size=2.8`; `e2` axis `x=104 y=72..190`
  `#6a7a5a sw=1.0 dash="3,2.5"`; `e1` axis `y=129.5 x=14..190` `#7a8a6a sw=0.9 dash="3,2.5"`;
  `a1`/`a2` axes `#8a6a4a sw=0.8 dash="3,2.5" opacity=0.55`; dashed rectangle vertical moved to
  `x=131.5`, horizontal `y=90`, `#7a8a6a sw=0.7 dash="2,2"`.
- Sub-region MADs: `a_2` 19.49 → **8.68**, `e_1` 16.66 → **9.09**, `x` 34.26 → **19.04**,
  `e1` vector 20.95 → **18.50**, `e2` axis 19.74 → **17.08**, dashed rect 17.63 → **16.14**.
- Ring ellipses: added `blur=0.8` to all 5 nested ellipses (the reference ring edges are soft; this was
  the largest single gain of the round). Ellipse region MAD 8.75 → **8.14**, b-panel 8.97 → **8.38**,
  SSIM 0.79665 → **0.80945**.

### 6. Yellow bands

- Band paths redrawn with the arrowhead base at `x=462`, tip at `x=470`, top `y0+0.3`, bottom `y0+7.2`,
  `fill=#fcf61c stroke=#3a3a14 sw=1.1` for `y0=51,113,175`.

### 7. Output and input 3D blocks

- Output block: top face `(141,15 145,10 190,10 185,15)` `#ffd5b9`, right face
  `(185,15 190,10 190,55 185,59)` `#d7a080`, front `#fac7aa stroke=#b77d59`, grid lines `#b77d59`,
  right-face grid lines extended to `x2=190`, bottom shadow `rect (142,59.5,43.5,2)` `#5a5a5a`
  `opacity=0.5 blur=0.5`; faces `blur=0.4`.
- Input block: top face `(17,15 21,10.7 65.7,10.7 60,15)` `#9fd6ee`, right face
  `(60,15 65.7,10.7 65.7,55 60,60)` `#6aa5c4`, grid lines to `10.7`/`65.7`, faces `blur=0.4`.
- Input block region MAD 6.37; output block 17.96.

### 8. BAR a5 cell fills

- `(434,145)` and `(434,152)` fills corrected to `#e39ae0` / `#e69fe3`.

### 9. Tried and reverted (kept out of the final candidate)

- a-grid line `blur=0.4/0.5`, wider `sw` (1.4/1.6/1.8/2.0/2.4), darker colours (`#9a5a94`, `#8a5a8a`,
  `#a05596`), +0.5 px offset: all worse on MAE/panel MAD (some raised SSIM slightly by darkening the
  1 px line, but the measured mean cross-section already matches the reference: ref `(160,123,158)` vs
  cand `(160,130,161)`).
- a-grid cell fill corrections (all 117 cells to the measured interior mean, thresholds 0/4/8, 0.8 scale):
  neutral/slightly worse (SSIM 0.81166 → 0.81153–0.81164, MAE worse).
- a-grid fill `blur=0.4/0.5`, a-grid background `blur=0.4`, block grid line `blur=0.4/0.5`: neutral or
  slightly negative.
- Title `stroke` `sw=0.1–0.25`: SSIM +0.0008 but soft/MAE/panel MAD worse; skipped.
- `(c)` title x shift (202 → 202.5/203/197): much worse (SSIM 0.79503/0.79282/0.77975); the reference
  title ink is at x=197..203 and the candidate at 196..201, so x=202 is already the best alignment.
- Arrow y/sw (34.6/34.55, sw 1.1/1.2) and pill geometry (body to x=108, tip 112.5): all slightly worse.
- `math` `blur=0.3/0.4` on the a_i/y_i labels: much worse (SSIM 0.79928, soft 0.89129) — see engine gap 8.
- Band `blur=0.4/0.5`, ellipse line `blur=0.4/0.5`, a_i/y_i `script_scale/drop`, output label x shift:
  worse.

## Residual hotspots and causes

Final regional breakdown of the benchmark render (overall mean MAD **10.23**):

| Region | MAD | Share | Main cause |
| --- | --- | --- | --- |
| (c) panel (y-grids + a-grids + labels + bands + dots) | 11.24 | 61.2% | y-grids near-exact (6.10); a-grids 12.46 (1 px crisp lines vs 2 px soft reference); labels 13.01 (crisp math glyphs); bands 9.46–11.93; dots 11.47 |
| (b) ellipse | 8.38 | 20.0% | Ring now blurred (8.14); dashed axes/vectors and labels still crisp vs blurred |
| (a) panel | 12.90 | 15.3% | Output block 17.96 (thin math labels vs bold serif); seq bars 15.11; arrows/pill/`y = Ax` 17.63; titles 16.9–19.6; input block 6.37 |

The remaining gap is dominated by `inkTone=49.3%` and `shade=38.9%` — tone/edge softness inside ink,
not missing or extra structure (`missing=3.3%`, `extra=3.2%`). The y-grids are near-exact (6.10); the
residual is the crisp-vector vs blurry-webp gap on the remaining vector elements (a-grid lines, titles,
tiny labels, block edges). No canvas-level blur was added to game SSIM and no thresholds were changed.

## Engine gap list

1. **`math` subscripts are single-character unless braced.** `expr="y_10"` renders `y` with subscript
   `1` followed by a full-size `0` at the baseline; `expr="y_{10}"` renders the proper two-digit
   subscript. Suggest parsing the whole digit run after `_` (or at least `[0-9]+`) as the subscript.
2. **`math` `blur=` is broken or mis-scaled.** `blur=0.3` and `blur=0.4` produced identical output and a
   large SSIM drop (0.810 → 0.799, soft 0.908 → 0.891), suggesting the filter region/σ is applied to the
   whole math group rather than the glyphs. `ellipse blur=` and `text blur=` work as expected.
3. **`heatmap` colour ramp is 1D.** The y-grids have hue variation (pinkish vs orange-brown cells), so a
   single 128-stop ramp leaves ~6 mean error even at 1 px cells. Suggestion: per-cell colour override or a
   2D palette, or allow `colors` to be a list of per-cell hex values.
4. **`heatmap` has no compact encoding for fine grids.** 15 × 30×30 cells emit 13,500 `<rect>` elements
   (1.45 MB SVG). A `<pattern>`/tiled `<image>`-like primitive or run-length merging would keep the SVG
   small. `heatmap` rects are correctly excluded from `mosaic_cells`, so the structure gate is unaffected.
5. **`heatmap` `blur` filter region is `-10%..120%` of the bounding box**, so blur bleeds ~3 px outside
   the grid box; harmless here (blur removed) but worth documenting.
6. **`rect` has no `linecap` control and `line` defaults to round caps.** Dashes on `rect` render as
   `5 on, 3 off` while the same `dash="5,3"` on `line` renders ~`6 on, 2 off`; matching the reference's
   `6 on, 2 off` needs `linecap=butt` on lines and a different dash on rects.
7. **`math` labels render thinner than bold serif reference glyphs.** `script_scale=0.8 script_drop=0.14`
   helps the output-block subscripts; a `font=times`/`weight=bold` option on `math`, or a `text`
   rich-span subscript syntax, would close the rest.
8. **`crop_asset.mjs` / ffmpeg yuv420p→RGB decode differs from PIL's webp decode.** The input patch
   asset still has MAD ≈ 6.4; `format=rgb24` before cropping would remove the colour shift.
9. **`ellipse solid=1 rot= blur=`, `line arrow=end arrow_size=`, `dash`, `dashoffset`, `linecap`,
   `blur`, `path` arcs, `text stroke/sw`, `math script_scale/script_drop`, `asset` all worked as
   documented**; no gap.
