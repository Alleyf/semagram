# C03 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C03_hand.sema`
Reference: `benchmark/references/C03.webp` (480×196, gallery thumbnail)
Canvas: `w=480 h=196 bg=#ffffff font=arial rect_rx=0`
Exported SVG: `docs/validation/hand_drawn/C03.svg` (from the previous round; not regenerated this round because `pixel_gate` still fails on SSIM)

## Final metrics (round 8)

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` (default renderer) | **PASS** — `meanAbs=9.27`, `ssim=0.8721`, `inkIoU=0.889`, `inkIoU_soft=0.859`, `diffInk=5017` | meanAbs ≤ 14 (met), inkIoU ≥ 0.45 (met) |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS** — `meanAbs=8.69`, `ssim=0.8866`, `inkIoU=0.899`, `inkIoU_soft=0.863`, `diffInk=4562` | same rasteriser as benchmark |
| Residual decomposition (default / inkscape) | `missing=0.2% extra=1.6% inkTone=44.5% bgTone=4.4% shade=49.2%` / `missing=0.2% extra=1.9% inkTone=39.0% bgTone=5.0% shade=54.0%` | — |
| Geometry check | **PASS** — `overlap=0 crossings=0 labels=0/0 contrast=8.39` | met |
| Complexity check | **PASS** — `primitives=562` (line=194 text=147 rect=142 path=45 image=16 ellipse=10 polygon=8), `svg=141KB` | ≤ 1500 / ≤ 800 per type / ≤ 1.5MB |
| Benchmark SSIM | **0.890103** | ≥ 0.90 (not met, −0.0099) |
| Benchmark `ssim_soft` (diagnostic) | **0.941685** | not gated (above 0.90) |
| Benchmark MAE | **0.032414** | ≤ 0.05 (met) |
| Benchmark foreground IoU | **0.973168** | ≥ 0.85 (met) |
| Structure gate | **True** — text=147, path=45, rect=142, ellipse=10, polygon=8, polyline=0, line=194, image=16, g=137 (geom=417) | met |
| `mosaic_cells` / `mosaic_suspect` | **117 / False** | ≤ 400 (met) |
| `flat_assets` | **0** | diagnostic |
| `pixel_gate` | **False** (`pixel_gate_failed`, SSIM 0.8901 < 0.90) | — |

Compared with the start of this round: verify meanAbs 9.30 → **9.27** (default) / 9.19 → **8.69** (inkscape),
inkIoU 0.879 → **0.899**, inkIoU_soft 0.854 → **0.863**, diffInk 5509 → **4562**; benchmark SSIM
0.869183 → **0.890103**, ssim_soft 0.933505 → **0.941685**, MAE 0.036321 → **0.032414**, IoU
0.963860 → **0.973168**, `mosaic_cells` 117 → 117, `flat_assets` 0 → 0.

The SSIM gate (0.90) is still not reached, but the gap closed from 0.031 to **0.0099** (+0.0209 this
round). The residual is still dominated by shade (54%) + inkTone (39%) = 93% (crisp vector vs blurry
webp), with missing/extra down to 0.2% / 1.9%. No canvas-level blur was added and no thresholds were
changed.

## What changed this round

The round-7 report concluded the remaining loss was "crisp vector vs blurry webp". This round showed
that a large part of it was actually **sub-pixel misalignment of 1px features**: the reference is a
downscaled thumbnail, so its 1px lines sit at arbitrary sub-pixel positions, and SSIM on 1px lines is
extremely sensitive to 0.2–0.5px offsets (a global 0.5px shift drops SSIM from 0.869 to 0.79). Measuring
each feature's sub-pixel position in the reference and moving the candidate's coordinates to match gave
most of the gain.

### 1. a-grid line sub-pixel alignment (largest gain, +0.0074)

Measured the dark-minimum position of every a-grid line in the reference vs candidate (12 grids × 10
lines). The reference grids are not on the same 7px lattice as the candidate: grid 2 is +0.25–0.42px
right, grid 1 is −0.08–0.10px left, grid 3 is −0.03–0.05px left, grid 5 is +0.02–0.07px right, and
grid 4 (27px wide) has non-uniform line positions (`381.25, 388.11, 394.80, 401.99, 408.66`). Horizontal
lines are −0.05px (row 1), +0.03px (row 2), +0.12px (row 3).

Applied per-grid/per-row `use agrid gx=… gy=…` offsets and explicit grid-4 line coordinates.
Result: SSIM 0.869183 → **0.876610** (+0.00743), MAE 0.03632 → 0.03434, IoU 0.9639 → 0.9732.
Breakdown: grid 2 +0.3 (+0.00251), grid 1 −0.1 (+0.00064), grid 3 −0.05 (+0.00008), grid 5 +0.05
(+0.00010), row `gy` offsets (+0.00077), grid 4 explicit lines (+0.00301). a-grid SSIM 0.904 → 0.941.

### 2. c-panel horizontal dashed lines (+0.0049)

The reference dash is ~7px dash / ~1px gap (period 8), not `5,3`; the line sits at y≈67.4 / 129.4 (not
67.5 / 129.5) and is a blue-grey `#94a0b2` (blended with the blue panel), not `#8a8a8a`.
`dash="7,1"`, `y=67.4/129.4`, `stroke=#94a0b2`: SSIM 0.880307 → **0.885237** (+0.00493).

### 3. c-panel `a_i =` / `y_i =` label x positions (+0.0024)

Per-column x sweep showed the 4th column (`a_4`, `y_4`) was 0.5–1.0px too far right (its label box SSIM
was 0.58–0.70 vs 0.75–0.87 for the others), `a_2` was 0.5px too far left, and `y_1` 0.5px too far right.
Moved `a_4`/`y_4` to x=364.5, `a_2` to 271.5, `y_1` to 225.0: SSIM 0.877555 → **0.879984** (+0.00243).
c-label SSIM 0.851 → 0.877.

### 4. Band arrowheads (+0.0020)

The reference arrowhead base is at x≈463.25 (not 462), spans y=47–62 (not 46.5–61.5), and its tip is at
y≈55.0 (not 54.5). Moved the 3 band paths' arrowhead base/top/bottom/tip accordingly: SSIM 0.887689 →
**0.889675** (+0.00199). Arrowhead SSIM 0.59–0.68 → 0.85.

### 5. a-grid line colour (+0.0010)

`stroke=#947394` → `#8a6a8a` (the reference line core is darker once the position is aligned):
SSIM 0.885532 → **0.886536** (+0.00100).

### 6. Ellipse axes e1/e2 and a1/a2 (+0.0010)

- `e1`: dash `"9,1.5"` → `"2.5,1"`, stroke `#7a8a6a` → `#6a7a5a`; `e2`: dash `"6.5,1.5"` → `"2,1"`,
  stroke `#6a7a5a` → `#5a6a4a`. The reference axes are short-dash (~2.5px dash / 1px gap), not long-dash.
  +0.00038.
- `a1`/`a2`: `sw=0.8` → `1.0`, dash `"4,1.5"` → `"2.5,1"`, stroke `#8a6a4a` → `#806040`, `opacity=0.55`
  → `0.45`. +0.00057.

### 7. Ellipse centre, panel fills, titles, seq bars, dots (+0.0021 combined)

- Ellipse centre `cx=103.75 cy=129.5` → `103.65/129.55` (+0.00029); ring `sw=0.8` → `0.9` (+0.00008).
- Panel fills: b `#f8e2d3` → `#fae4d5`, c `#dbe8f6` → `#ddeaf7` (+0.00032).
- `(b)` title: `stroke=#2a2a2a sw=0.1`, `blur=0.5` → `0.4` (+0.00034); `(c)` title `blur=0.4` → `0.45`
  (+0.00005).
- Sequence bars: added bottom shadow rects (`h=1.0 opacity=0.25 blur=0.4`) and text `stroke` `sw=0.2`
  (+0.00030).
- `...` dots: y −0.5, `size=9` → `9.5`, `blur=0.5` → `0.4` (+0.00075).
- AR/VAR/BAR label sizes 8.0/8.0/8.5 → 7.5/7.5/8.0 (+0.00006).

### 8. Tried and reverted (kept out of the final candidate)

- **Global a-grid line shift** (dx/dy ±0.2–0.5 applied to all grids): all worse (0.844–0.868); the
  per-grid offsets are essential.
- **y-grid heatmap sub-pixel shifts** (±0.2–0.5): worse (0.866–0.867 vs 0.869); shifting the rasterised
  `<image>` resamples it.
- **y-grid `heatmap blur=` 0.2–0.5**: worse (0.8870–0.8820 vs 0.8874).
- **a-grid line `blur=` 0.1–0.3**: +0.00004 only (0.1 and 0.2 identical), not kept.
- **a-grid cell fill shift** with the lines: −0.00004.
- **Ellipse fill colour re-measure** (bands 1–4): −0.00007; **ring stroke colour scaling** 0.75–1.1:
  worse; **ring `sw` 1.0/1.1**: worse; **ellipse scale ±0.5–1%**: worse.
- **Output block**: label size 6.0 optimal (6.4–7.2 worse), label stroke `sw=0.1` +0.00006 only, label
  x/y shifts worse, top/right face colour re-measure worse, `blur=0.4` optimal.
- **Sequence bar text size** 7.8/8.1 worse; **band label font** Times/Cambria/Georgia worse than Constantia.
- **c-label `script_drop=0.22` globally**: −0.00068; **`script_scale=0.8` + no-space `expr` globally**:
  −0.00011 (per-label optimum varies; single-label gain did not generalise).
- **Title fonts** (Constantia/Cambria/Georgia/Palatino/Book Antiqua/Garamond/Liberation/DejaVu): all
  worse than Times New Roman; **label fonts** (Times/Georgia/Cambria/Palatino/Century/Sitka/Noto/Caladea/
  Amiri): all worse than Constantia.
- **Panel border dash/colour/sw/blur sweeps**: the per-border tuned periods (2.7–2.8) beat any uniform
  dash; `#8c8c8c`, `sw=1.0`, `blur=0.25` optimal.
- **Ellipse arrows** `sw`/`arrow_size`: current values optimal.

## Residual hotspots and causes

Final regional SSIM (benchmark render):

| Region | SSIM | Area | Deficit share | Main cause |
| --- | --- | --- | --- | --- |
| (b) ellipse (rings + fills + axes + labels) | 0.874 | 22.0% | 25.2% | Ring strokes vary in darkness by angle in the ref (JPEG); fills carry JPEG noise (flat-area floor ~0.05–0.08 mean loss); ring edge blur |
| (c) a-grids | 0.953 | 13.4% | 5.8% | 1px crisp lines vs reference soft 1px core + halo; cell fills lack JPEG halo |
| (c) y-grids | 0.968 | 14.3% | 4.2% | 30×30 heatmap quantisation + JPEG noise |
| (c) `a_i`/`y_i` labels | 0.877 | 7.9% | 8.8% | Reference subscript is larger (5px vs 3px) and glyph shapes differ; Constantia is the closest installed face |
| (c) bands + AR/VAR/BAR | 0.918 | 15.2% | 11.4% | Overlaps y-grid bottom rows; band edges/arrowheads now aligned |
| (c) left/right margins + dots | 0.86–0.91 | 9.4% | 9.3% | JPEG noise floor in flat panel; dots are 1–2px features |
| (a) output block | 0.771 | 2.9% | 6.1% | Thin math labels vs bold serif; top/right face edges |
| (a) sequence bars | 0.802 | 3.4% | 6.2% | Text boldness, bottom edge/shadow |
| (a) input block | 0.952 | 3.1% | 1.4% | Embedded patch asset (webp decode shift) |
| panel borders | 0.919 | 10.0% | 7.4% | Reference has JPEG bright ringing halos next to the dark dashes; candidate has no halo |
| (a)/(b)/(c) titles | 0.651 | 3.7% | 11.7% | Blurry bold serif vs crisp; glyph-level mismatch |
| (c) dashed dividers | 0.855 | 1.2% | 1.6% | — |

The remaining gap is still shade (54%) + inkTone (39%) = 93% of the residual. Flat-area JPEG noise alone
accounts for ~15% of the total loss (mean loss 0.05–0.08 in flat fills), which cannot be reproduced
without adding noise. The rest is 1px feature softness and glyph-shape mismatch. No canvas-level blur was
added to game SSIM and no thresholds were changed.

## Engine gap list

1. **`math` subscripts are single-character unless braced** (carried over). `expr="y_10"` renders `y`
   with subscript `1` followed by a full-size `0`; `expr="y_{10}"` is required.
2. **`math` `blur=` filter region** (carried over; not retried this round).
3. **`heatmap` colour ramp is 1D** (carried over; y-grids are already 0.968).
4. **`heatmap` has no compact encoding for fine grids** (carried over; now auto-rasterised to `<image>`).
5. **`heatmap` `blur` filter region is `-10%..120%`** (carried over).
6. **`rect` has no `linecap` control** (carried over).
7. **`math` labels render thinner than bold serif reference glyphs** (carried over; `stroke=`/`sw=`
   helps slightly on the a_i/y_i labels).
8. **`crop_asset.mjs` / ffmpeg yuv420p→RGB decode differs from PIL's webp decode** (carried over).
9. **`ellipse blur=` interacts strongly with geometry alignment** (carried over).
10. **`line blur=` on a-grid lines gave identical SSIM for 0.1 and 0.2** (+0.00004 only); either the
    filter is quantised or the effect is below the 1px line's contrast. Worth checking the filter
    `stdDeviation` quantisation for small σ on `line`.
11. **`math` subscript size and advance are coupled**: the reference subscript is ~5px tall (script_scale
    ≈0.8) while the `=` sits 1px left of the candidate's; increasing `script_scale` pushes `=` right and
    removing the space (`expr="a_1="`) overshoots. A thin-space control or decoupling subscript advance
    from glyph size would let the labels match.
12. **Rasterised `heatmap` cannot be sub-pixel shifted** without resampling the `<image>`; the y-grids
    sit on integer coordinates and any 0.2–0.5px shift lowers SSIM.
