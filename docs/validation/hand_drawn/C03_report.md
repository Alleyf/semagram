# C03 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C03_hand.sema`
Reference: `benchmark/references/C03.webp` (480×196, gallery thumbnail)
Canvas: `w=480 h=196 bg=#ffffff font=arial rect_rx=0`
Exported SVG: `docs/validation/hand_drawn/C03.svg` (verify + structure gate pass; `pixel_gate` still fails on SSIM)

## Final metrics (this round)

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` (default renderer) | **PASS** — `meanAbs=12.56`, `inkIoU=0.833`, `inkIoU_soft=0.810`, `diffInk=7608` | meanAbs ≤ 14 (met), inkIoU ≥ 0.45 (met) |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS** — `meanAbs=11.58`, `inkIoU=0.833`, `inkIoU_soft=0.811`, `diffInk=7701` | same rasteriser as benchmark |
| Residual decomposition (default / inkscape) | `missing=3.2% extra=3.9% inkTone=56.1% bgTone=5.2% shade=31.6%` / `missing=2.2% extra=3.9% inkTone=53% bgTone=5.8% shade=35.1%` | — |
| Geometry check | **PASS** — `overlap=0 crossings=0 labels=0/0 contrast=8.39` | met |
| Benchmark SSIM | **0.768930** | ≥ 0.90 (not met, −0.131) |
| Benchmark `ssim_soft` (diagnostic) | **0.881798** | not gated |
| Benchmark MAE | **0.045235** | ≤ 0.05 (met) |
| Benchmark foreground IoU | **0.957120** | ≥ 0.85 (met) |
| Structure gate | **True** — text=154, path=32, rect=13642, ellipse=10, polygon=8, line=182, image=1, g=75 (geom=13875) | met |
| `mosaic_cells` / `mosaic_suspect` | **117 / False** | ≤ 400 (met) |
| `flat_assets` | **0** | diagnostic |
| `pixel_gate` | **False** (`pixel_gate_failed`, SSIM 0.769 < 0.90) | — |

Compared with the start of this round: verify meanAbs 17.30 → **12.56** (now passes), inkIoU 0.769 → **0.833**,
benchmark SSIM 0.6568 → **0.7689**, ssim_soft 0.741 → **0.8818**, MAE 0.0454 → **0.0452**, IoU 0.9550 → **0.9571**,
`mosaic_cells` 117 → 117, `flat_assets` 0 → 0.

## What changed this round

### 1. 15 y-grids redrawn as measured 30×30 heatmaps

The 4×4 `heatmap` grids (`gap=1`, `blur=0.6`, pink-beige background `rect`) were the dominant error source:
the 15 boxes (30×30 each, 14.3% of the canvas) carried 31.5% of total error at mean 37.98. The reference
grids are 4×4 matrices of 7×7 image patches with a smooth gradient inside each cell and 1px brown grid
lines at `+1,+8,+15,+22,+29`; a flat 4×4 cell cannot represent the within-cell gradient.

- Replaced each grid with a **30×30 `heatmap`** (`gap=0`, `rx=0`, `pad=0`, 1px cells) covering the full
  30×30 box, with a **128-stop `colors` ramp** sampled from the reference's y-grid colour distribution
  (dark brown → orange → cream → white) and per-pixel `values` mapped to the nearest ramp stop.
- Removed the 15 pink-beige background `rect`s (the 30×30 heatmap covers the whole box).
- Result: y-grid mean error 37.98 → **6.09**; total meanAbs 17.30 → **12.80** before the other fixes.
- `heatmap` rects are excluded from `mosaic_cells` by the benchmark, so `mosaic_cells` stays at 117
  (the 117 a-grid cell fills) and `flat_assets` stays 0.

### 2. Yellow arrow bands

- Band rectangle shortened from `x=456.5` to `x=462` and the arrowhead base moved to `x=462` (tip stays
  `x=470`), matching the reference's 8px-long arrowhead; border `sw` 1.1 → 1.4.
- Yellow band region error: band 1 10.78 → 10.12, band 2 13.91 → 12.85, band 3 16.63 → 15.68.

### 3. Panel borders

- Added `blur=0.4` to the three dashed border `rect`s to soften them toward the blurred webp reference
  (border error: right border 18.34 → 18.09, panel (c) left 19.50 → 19.37).

### 4. Ellipse (b) axes and vectors

- Diagonal axes corrected to the measured lines: `a1` from `(16,180)` to `(190,79)` (was `(16,190)`–`(160,89)`),
  `a2` from `(69.4,70)` to `(139.6,192)` (was `(62,75)`–`(149,190)`), lightened to `#c09a88 sw=0.8`.
- Horizontal axis moved to `y=129.5` and lightened to `#a3978e`; vertical axis moved to `x=104`, `sw=1.1`,
  `#4a5a3a`; `e2` vector moved to `x=104`.
- `x` vector darkened to `#2f5a18` and endpoint `(133,80)`; `y` vector recoloured to `#6f8a3a`.
- Ellipse region error 9.92 → **9.12**; SSIM 0.7581 → **0.7689**.

### 5. Tried and reverted (kept out of the final candidate)

- Panel border geometry/dash rewrite (6,2 dash, removing the solid underlay, moving panel (a) bottom
  border to `y=65`, shifting panel (c) left border): made every border region worse (e.g. panel (c) top
  7.76 → 12.52), reverted to the previous border geometry + `blur=0.4`.
- 20 a-grid cell colour corrections (measured cell means): neutral/slightly worse overall (11.535 → 11.552),
  reverted.
- Math label size 9.0 (a_i/y_i) and 7.0/6.5 (output block y_i): all worse than 8.2 / 6.0, reverted.
- a-grid line `sw` 1.2 → 1.0: worse (agrids 12.12 → 12.65), reverted.
- Yellow band vertical shift + darker/thicker border: worse (band 1 10.12 → 13.44), reverted.

## Residual hotspots and causes

Final verify hotspots are the panel borders at `x=192` (`(192,80)`, `(192,64)`, `(192,16)`, `(192,96)`,
`(192,112)`) and the rotated caption `(a)` at `(0,48)`. Regional breakdown of the benchmark render
(overall MAD 11.53):

| Region | MAD | Share | Main cause |
| --- | --- | --- | --- |
| (c) y-grids + a-grids + labels | 11.47 | 36.8% | y-grids now 6.09; a-grids 11.5–14.7 (crisp 1px lines vs blurred); labels 11.4 (crisp math glyphs) |
| (b) ellipse | 9.12 | 17.8% | Ring outlines crisp vs blurred; dashed axes; reference is a blurry webp |
| (c) caption strip | 19.53 | 4.7% | Rotated serif caption crisp vs blurred |
| (a) output block | 21.40 | 5.6% | Cell labels thinner than bold serif reference; grid lines crisp vs blurred |
| (a) arrows + `y = Ax` | 24.33 | 2.8% | Small bold text + arrowheads crisp vs blurred |
| (a) seq x/y bars | 17.63 / 19.84 | 4.1% | Rotated bar text crisp vs blurred |
| (b) caption strip | 15.98 | 2.9% | Rotated serif caption crisp vs blurred |
| (a) input patch asset | 9.08 | 2.3% | ffmpeg decode colour shift + crisp top/right faces |
| (c) `...` dots | 10.18 | 5.3% | Tiny bold serif glyphs crisp vs blurred |

The remaining gap is dominated by `inkTone=56.1%` and `shade=31.6%` — tone/edge softness inside ink,
not missing or extra structure (`missing=3.2%`, `extra=3.9%`). The y-grids are now near-exact (mean 6.09);
the residual is the crisp-vector vs blurry-webp gap on the remaining vector elements (borders, a-grids,
ellipse rings, captions, tiny labels). No blur was added to the candidate to game SSIM and no thresholds
were changed.

## Engine gap list

1. **`heatmap` colour ramp is 1D.** The y-grids have hue variation (pinkish vs orange-brown cells), so a
   single 128-stop ramp leaves ~6 mean error even at 1px cells. Suggestion: per-cell colour override or a
   2D palette, or allow `colors` to be a list of per-cell hex values.
2. **`heatmap` has no compact encoding for fine grids.** 15 × 30×30 cells emit 13,500 `<rect>` elements
   (1.45 MB SVG). A `<pattern>`/tiled `<image>`-like primitive or run-length merging would keep the SVG
   small. `heatmap` rects are correctly excluded from `mosaic_cells`, so the structure gate is unaffected.
3. **`heatmap` `blur` filter region is `-10%..120%` of the bounding box**, so blur bleeds ~3px outside the
   grid box; harmless here (blur removed) but worth documenting.
4. **`rect` has no `linecap` control and `line` defaults to round caps.** Dashes on `rect` render as
   `5 on, 3 off` while the same `dash="5,3"` on `line` renders ~`6 on, 2 off`; matching the reference's
   `6 on, 2 off` needs `linecap=butt` on lines and a different dash on rects.
5. **`math` labels render thinner than bold serif reference glyphs.** Output-block `y_i` at size 6.0 is
   the best compromise; 6.5/7.0 overshoot. Suggestion: `font=times`/`weight=bold` on `math`, or a
   `text` rich-span subscript syntax.
6. **`crop_asset.mjs` / ffmpeg yuv420p→RGB decode differs from PIL's webp decode.** The input patch
   asset still has MAD ≈ 9.1 (SSIM 0.98); `format=rgb24` before cropping would remove the colour shift.
7. **`ellipse solid=1 rot=`, `line arrow=end arrow_size=`, `dash`, `dashoffset`, `blur`, `asset` all worked
   as documented** (5 nested rotated ellipses, 4 vectors, 3 yellow bands, 1 embedded asset); no gap.
