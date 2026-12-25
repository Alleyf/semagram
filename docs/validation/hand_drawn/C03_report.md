# C03 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C03_hand.sema`
Reference: `benchmark/references/C03.webp` (480×196, gallery thumbnail)
Canvas: `w=480 h=196 bg=#ffffff font=arial rect_rx=0`
Exported SVG: `docs/validation/hand_drawn/C03.svg` (verify + structure gate pass; `pixel_gate` still fails on SSIM)

## Final metrics (this round)

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` | **PASS** — `meanAbs=11.75`, `inkIoU=0.832`, `inkIoU_soft=0.809`, `diffInk=7671` | meanAbs ≤ 14 (met), inkIoU ≥ 0.45 (met) |
| Residual decomposition | `missing=3.4% extra=4.3% inkTone=60.8% bgTone=5.6% shade=26.0%` | — |
| Geometry check | **PASS** — `overlap=0 crossings=0 labels=0/0 contrast=8.39` | met |
| Benchmark SSIM | **0.755725** | ≥ 0.90 (not met, −0.144) |
| Benchmark `ssim_soft` (diagnostic) | **0.873251** | not gated |
| Benchmark MAE | **0.045351** | ≤ 0.05 (met) |
| Benchmark foreground IoU | **0.954999** | ≥ 0.85 (met) |
| Structure gate | **True** — text=154, path=30, rect=142, ellipse=10, polygon=8, line=182, image=16 (geom=388) | met |
| `mosaic_cells` / `mosaic_suspect` | **117 / False** | ≤ 400 (met) |
| `pixel_gate` | **False** (`pixel_gate_failed`, SSIM 0.756 < 0.90) | — |

Compared with the previous round: verify meanAbs 17.37 → **11.75** (now passes), inkIoU 0.788 → 0.832,
benchmark SSIM 0.671 → **0.756**, ssim_soft 0.814 → **0.873**, MAE 0.064 → **0.045** (now passes),
IoU 0.928 → 0.955, `mosaic_cells` 885 → **117** (structure gate now passes).

## What changed this round

### 1. Photo/image regions replaced by embedded `asset` bitmaps

All 768 sampled solid-rect cells were removed and replaced with 16 `asset` lines cropped from the
reference with `skills/semagram-figure/scripts/crop_asset.mjs` (PNG, lossless):

- **Input 3D patch block** (`x=16..61, y=14..61`): 144 sampled rects (16 patches × 3×3) + the
  in-photo grid lines, front-face outline and `x_1..x_16` math labels were removed; replaced by
  `asset id=inpatch x=16 y=14 w=46 h=48 src="./assets/C03_inpatch.png"`. The 3D top/right faces
  (`poly`) and their connector lines remain vector.
- **15 y-grids** (3 rows × 5 columns, `x=240/286/334/380/426`, `y=36/98/160`, 30×30 each): the 15
  white background rects, 624 sampled photo cells and the 15 `use ygrid` overlays were removed;
  replaced by `asset id=yg_r{1..3}_c{1..5} ... src="./assets/C03_yg_r{1..3}_c{1..5}.png"`.
  The a-grids (synthetic magenta patterns, 117 7×7 cell fills + `agrid` lines) remain vector.

### 2. Vector refinements (semantic structure kept, no rasterisation)

- **Output 3D block**: front face widened to the measured `x=141..185` (was 141..183.5), grid lines
  moved to `x=152/163/174` and half-pixel `y=26.5/37.5/48.5` with `sw=1.0` `#b77353`; fill `#fac7af`,
  right face `#cd9e80`, top face `#ffd6be`; `y_1..y_16` labels enlarged 5.2 → 6.0 and darkened to
  `#3a1a0a` (they were nearly invisible before).
- **Sequence x/y bars**: blue fill `#8ac0d8` → `#8ccdeb`, top/right faces aligned to the reference
  (`y=10.5`, right edge `x=91.5`), orange bar shifted to the measured `x=115..131.5`, text anchors
  nudged to the reference glyph centres.
- **Ellipse (b)**: arrows thinned and recoloured to the reference's dark-green/olive tones
  (`x` `#3f6a28`, `y` `#7a6a2a`, `e_1` `#3e7134`, `e_2` `#4a7a3a`, `sw=1.2–1.3`, `arrow_size=2.8–3.0`);
  labels `a_1 a_2 e_1 e_2` 8 → 6.5 and `x y` 9 → 7.2.
- **Captions**: `(b)` size 7.8 → 6.5 (length 111 → 93 px, matching the reference), `(c)` size 7.0 → 6.45
  and anchor `x=201 → 202`, colour `#3a3a3a`; `(a)` unchanged.
- **Panel borders**: panel (a) dashed border height 61 → 64 (bottom border at `y=68–69`, matching the
  reference; the green fill still ends at `y=66`), dashed stroke `#8a8a8a sw=1.4` → `#b0b0b0 sw=1.0`,
  underlay `sw=1.0 → 0.6`.
- **a-grids**: line colour `#8f5f92 sw=1` → `#947394 sw=1.2` (closer to the blurred reference lines),
  cell background `#fdf7fd` → `#fffbfd`.

## Residual hotspots and causes

Final verify hotspots are the panel borders at `x=192` and the panel corners
(`(192,80)`, `(0,48)`, `(64,64)`, `(192,64)`, `(192,16)`, `(192,96)`), i.e. the dashed rounded borders.
Regional breakdown of the benchmark render (MAD 11.56):

| Region | MAD | Share | SSIM | Main cause |
| --- | --- | --- | --- | --- |
| (c) yellow bands | 11.8 | 38.9% | 0.84 | Band border blur + arrowhead edge; band fill/position already match. |
| (b) ellipse | 9.5 | 17.6% | 0.57 | Ring outlines crisp vs blurred; dashed axes and vectors; reference is a blurry webp. |
| (c) a-grids | 12.9 | 15.4% | 0.89 | 1px crisp purple lines vs blurred ~1.5px reference lines; cell fills match. |
| (c) labels `a_i/y_i` | 10.3 | 6.9% | 0.87 | Tiny 8px math glyphs crisp vs blurred. |
| (c) caption strip | 18.3 | 5.4% | 0.61 | Rotated serif caption crisp vs blurred. |
| (b) caption strip | 17.2 | 5.0% | 0.65 | Rotated serif caption crisp vs blurred. |
| (c) y-grid assets | 4.2 | 5.2% | 0.97 | ffmpeg yuv420p→RGB decode ~1.2/channel darker than PIL (see gap 1). |
| (a) output block | 19.3 | 4.3% | 0.70 | Cell labels/grid lines crisp vs blurred; geometry now matches. |
| (a) arrows + `y = Ax` | 23.3 | 3.3% | 0.68 | Small bold text + arrowheads crisp vs blurred. |
| (a) seq x/y bars | 18.8 / 21.2 | 3.3% | 0.75 / 0.68 | Rotated bar text crisp vs blurred. |
| (a) input patch asset | 3.4 | 0.7% | 0.98 | ffmpeg decode colour shift only. |

The remaining gap is dominated by `inkTone=60.8%` and `shade=26.0%` — tone/edge softness inside ink,
not missing or extra structure (`missing=3.4%`, `extra=4.3%`). The photo regions are now near-exact
(SSIM 0.97–0.98); the residual is the crisp-vector vs blurry-webp gap on the remaining vector
elements (borders, a-grids, ellipse rings, captions, tiny labels). Per the playbook, no blur was
added to the candidate to game SSIM and no thresholds were changed.

## Engine gap list

1. **`crop_asset.mjs` / ffmpeg yuv420p crop rounds odd offsets and sizes.**
   Evidence: `--box 17,15,43,45` produced a 44×46 PNG whose content matched the reference at
   `(16,14)`; `--box 241,37,29,29` produced 28×28 matching `(240,36)`. Odd `x`/`y` are rounded down
   to even and odd `w`/`h` shrink by 1, so the crop is shifted 1px and rescaled when placed.
   Workaround used: request even boxes (`16,14,46,48`; `240,36,30,30`) and place the asset at the
   even origin. Suggestion: decode to RGB before cropping in `crop_asset.mjs`
   (`-vf format=rgb24,crop=w:h:x:y:exact=1`) so odd offsets/sizes are exact.
2. **ffmpeg yuv420p→RGB decode differs from PIL's webp decode.**
   Evidence: even-aligned crops still have MAD ≈ 3.3–4.3 vs the PIL-decoded reference (mean
   −1.2/−1.4/−1.2 per channel), limiting the photo assets to SSIM 0.97–0.98 instead of ~1.0.
   Suggestion: same `format=rgb24` fix, or document that crop_asset's colour decode may differ
   slightly from the benchmark's PIL decode.
3. **`asset` rescales when the PNG size differs from `w`/`h`.**
   Evidence: a 28×28 PNG in a `w=29 h=29` asset is centred and scaled by
   `preserveAspectRatio="xMidYMid meet"`, causing a 0.5px shift and blur. Suggestion: emit
   `preserveAspectRatio="none"` (or a `fit=stretch` option) or warn when image dimensions ≠ `w`/`h`.
4. **Rotated `text` with `align=middle rot=-90` has an anchor offset.**
   Evidence: `x=12` rendered the glyph centre at `x≈10`; `x=202` rendered at `x≈200` (2px left).
   Suggestion: document the anchor semantics for rotated text or correct the offset.
5. **Small `math` labels render much lighter/thinner than bold serif reference glyphs.**
   Evidence: output-block `y_i` at size 5.2 had 1–3 dark pixels vs 8–10 in the reference; size 6.0
   + `#3a1a0a` fixed it. Suggestion: `font=times`/`weight=bold` on `math`, or a `text` rich-span
   subscript syntax (`{sub:1}`) for simple `a_1` labels.
6. **`mosaic_cells` counts legitimate synthetic pattern cells.**
   Evidence: the 117 7×7 magenta a-grid cell fills are counted as mosaic cells even though they are
   a synthetic matrix pattern, not a photo mosaic. With 117 it passes (≤400), but a figure with more
   pattern cells could trip the gate. Suggestion: exclude rects covered by a grid/heatmap group or
   count only rects not part of a patterned matrix.
7. **`ellipse solid=1 rot=`, `line arrow=end arrow_size=`, `dash`, `dashoffset`, `asset` all worked
   as documented** (5 nested rotated ellipses, 4 vectors, 3 yellow bands, 16 embedded assets); no gap.
