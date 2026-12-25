# F02 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F02_hand.sema`
Reference: `benchmark/references/F02.webp` (480×266, gallery thumbnail)
Canvas: `w=480 h=266 bg=#ffffff font=arial`
Exported SVG: not exported (verify / benchmark pixel gate not met)

## Final metrics (round 11)

| Check | Round 10 | Round 11 | Gate | Status |
| --- | --- | --- | --- | --- |
| `verify --fast --strict` (Chrome, hard gate) | `meanAbs=16.49`, `ssim=0.5863`, `inkIoU=0.583` | **`meanAbs=16.11`, `ssim=0.5997`, `inkIoU=0.594`, `inkIoU_soft=0.591`** | meanAbs ≤ 14, inkIoU ≥ 0.45 | **FAIL** (inkIoU passes, meanAbs fails by 2.11) |
| `verify --fast --strict --renderer inkscape` | `meanAbs=15.64`, `ssim=0.604`, `inkIoU=0.603` | **`meanAbs=15.22`, `ssim=0.6167`, `inkIoU=0.613`, `inkIoU_soft=0.61`** | — | — |
| Benchmark SSIM | 0.6139 | **0.6267** | ≥ 0.90 | FAIL |
| Benchmark `ssim_soft` (diagnostic) | 0.7859 | **0.7982** | — | — |
| Benchmark foreground IoU | 0.7628 | **0.7692** | ≥ 0.85 | FAIL |
| Benchmark MAE | 0.0597 | **0.0580** | ≤ 0.05 | FAIL |
| Structure gate | True (`text=71`, `path=60`, `rect=397`, `ellipse=29`, `polygon=25`, `line=105`, `image=0`) | **True** (`text=71`, `path=63`, `rect=401`, `ellipse=29`, `polygon=24`, `line=105`, `image=0`) | text ≥ 3, geom ≥ 10, `mosaic_cells` ≤ 400 | **PASS** |
| `mosaic_cells` / `mosaic_suspect` | 83 / False | **88 / False** | ≤ 400 | **PASS** |
| `flat_assets` | 0 | **0** | diagnostic | — |
| `pixel_gate` | False | **False** (`pixel_gate_failed`) | — | — |

`verify` residual decomposition (Inkscape): `missingInk=12.6%`, `extraInk=8.8%`, `toneInInk=43.0%`,
`backgroundTone=11.9%`, `shade=23.7%`; `diffInk=16014`. Chrome: `missingInk=17.7%`,
`extraInk=8.6%`, `toneInInk=40.9%`, `backgroundTone=11%`, `shade=21.9%`; `diffInk=16587`.
Complexity: `primitives=693` (`rect=401`, `line=105`, `text=71`, `path=63`, `ellipse=29`,
`polygon=24`), `svg=125KB` (limits 1500 / 800 / 1536KB).

**Honest verdict: round 11 cut verify meanAbs by 0.42 (Inkscape 15.64 → 15.22; Chrome 16.49 →
16.11), raised verify SSIM by 0.013 (0.604 → 0.6167), raised benchmark SSIM by 0.013
(0.6139 → 0.6267), cut MAE by 0.0017 (0.0597 → 0.0580), raised inkIoU 0.603 → 0.613 and
benchmark IoU 0.7628 → 0.7692, raised `ssim_soft` 0.7859 → 0.7982, while keeping the structure
gate green (`mosaic_cells=88`, `flat_assets=0`, `image=0`). The `verify` hard gate (meanAbs ≤ 14)
and the benchmark `pixel_gate` (SSIM ≥ 0.90, IoU ≥ 0.85, MAE ≤ 0.05) still fail.** The remaining
1.22 meanAbs above the gate (Inkscape) is the dense 480×266 JPEG thumbnail itself: a smooth
approximation of the reference already differs from it by ~10.6 meanAbs (σ=0.8 Gaussian), and the
candidate is now within ~4.6 meanAbs of that floor. The rest is glyph/shape mismatch (the
reference font is more condensed than Comic Sans MS; the MLP has denser edges than the pruned
21-edge graph; prototype/legend/mixing-graph icons differ in shape) that per-element style tuning
cannot remove — every attempt to sharpen or darken text/graphs in round 11 made meanAbs worse
because the glyph/edge positions are off by ~1 px and blur is currently compensating for that.

## What changed in round 11

Round 11 was a **local precision pass** on the round-10 candidate: redrawing elements from exact
reference outlines (dark-pixel run extraction), refitting the heatmap ramps/values, and moving the
purple-panel glow ellipses. Every change was kept only after whole-image `verify`/benchmark showed
a positive effect. Gains below are measured with the Inkscape fast evaluator (identical to
`verify --renderer inkscape` to 0.01).

### 1. DBP legend icons redrawn (15.637 → 15.543, −0.094)

The round-10 Balance/Weaken/Boost legend icons were thin/blocky approximations. Rebuilt from the
reference pixel map (x=414..432, y=93..131):

- Balance: dark-teal filled scale — post `x=422 y=94 w=1.9 h=10`, beam `x=418 y=96.8 w=10 h=1.5`,
  two filled pans `418..421.6` / `424..427.6` at `y=98..102.6`, base `x=420 y=103.8 w=7 h=1.7`,
  base shadow `#8aa4a4`; colors `#2a4a4c` / `#3a5a5c`.
- Weaken: brown thumb `x=420.5 y=107 w=3 h=6.5` + dark top, red highlight, tan fingers extending
  right `x=423.5..429`, gray band `y=115`, red band `y=116.2`, dark base `y=117.5`, pink bottom
  highlight `y=119`.
- Boost: blue bar `x=418 y=124 w=2 h=4`, tan 5-point star at `(422.5,125)`, blue up-arrow
  `426..430.5, y=122..129`, gray base `x=418 y=128 w=11.5 h=1.6` + teal shadow.
- Legend text: Balance kept at `x=430 scale_x=1.05`; Weaken `x=431`; Boost `x=430`.

Gain: block (416,96) 39.1 → 28.8, (416,112) 55.6 → 30.8.

### 2. MLP style re-fit (15.543 → 15.533, −0.010)

Edges `#555555 sw=1.2 blur=0.5`, nodes `r=3.3 stroke=#444444 sw=1.35 blur=0.35` (21-edge pruned
4-3-3-2 topology kept — the full 27-edge bipartite and adding any single missing edge were both
worse, see rejected table).

### 3. Five big gray block arrows redrawn from exact outlines (15.533 → 15.412, −0.121)

The round-10 polygons were still 1–4 px off (arrow1 top edge 3 px low and no top tab, arrow2/3
right edge too pointed and tail too short, arrow4 top tab a triangle instead of a vertical bar
with a diagonal right edge, arrow5 right wing 5 px short). Extracted the dark outline runs
(`L<150`) for each arrow and rebuilt the polygons:

- arrow1: `68,71 74,70 74,66 76,66 77,68 77,70 78,70 82,78 79,84 78,85 77,86 76,89 75,91 74,93 74,87 73,85 68,85 69,83 71,81 72,78 71,75 69,72`
- arrow2: `242,68 248,68 249,67 249,60 250,60 251,63 254,68 259,75 259,77 257,80 255,83 253,85 252,87 251,89 250,91 249,93 249,85 242,85 242,84 243,82 245,79 247,76 246,74 244,71 242,69`
- arrow3: `284,67 291,67 291,59 292,59 293,62 296,67 301,75 301,77 299,80 297,83 295,85 294,87 293,89 292,91 291,92 291,85 284,84 285,81 287,78 289,75 288,73 286,71 285,69`
- arrow4: `240,192 249,192 249,183 250,183 251,185 256,192 263,201 261,204 258,207 255,211 254,213 253,215 249,215 249,210 240,210 243,207 247,201 245,198 242,194`
- arrow5: `346,206 354,210 363,206 363,212 379,213 370,213 354,220 337,212 346,212`

All `fill=#dbdbdb stroke=#555555 sw=1.1 blur=0.352`. Gain: (64,64) 37.0 → 23.7, (240,80)
38.6 → 28.5, (288,64) 22.3 → 20.4, (240,208) 38.9 → 28.2.

### 4. BL arrowhead1 redrawn (15.412 → 15.401, −0.011)

Reference arrowhead1 spans x=106..115, y=169..182 with a notched back; rebuilt as
`109.5,169 112.5,171.5 115.5,175.5 112.5,179.5 109.5,182 109,180 106,178.5 108.5,175.5 106,172.5 109,171`
(`sw=1.05`). Block (96,160) −4.0, (96,176) −2.7.

### 5. Heatmap ramps and values refit (15.401 → 15.355, −0.046)

Kept the existing 10×8 / 11×9 / 11×9 grids (finer 15×10 / 16×10 / 15×8 / 16×9 grids were all
worse — the reference's apparent 4 px structure is downscaling/JPEG ringing, not cell edges), and
refit each heatmap's 16-stop `colors` ramp and cell `values` by alternating projection of the
reference cell mean colours onto the ramp with a least-squares ramp solve (8 iterations). Ramp
projection error dropped from 7.0–8.4 to 4.6–4.8 per channel. Gain: heatmap3 blocks (304,160)
18.8 → 10.3, (320,160) 23.3 → 11.4, (304,176) 20.8 → 11.9, (320,176) 26.2 → 10.7, (304,192)
36.1 → 8.2, (320,192) 24.5 → 7.1; heatmap1/2 blocks −0.5 to −1.5 each.

### 6. Purple-panel glow ellipses moved down (15.355 → 15.327, −0.028)

The signed non-ink diff showed the candidate was too yellow at the top of both inner boxes and
too blue in the middle/bottom: the reference's yellow glows sit ~12 px lower. Moved left yellow
`cy 98.5 → 110`, right yellow `cy 96 → 112`, left blue `cy 98 → 112`. Blocks (96,112) −1.9,
(192,112) −2.3, (128,112) −3.1.

### 7. DBP title re-fit (15.327 → 15.288, −0.039)

`Dynamic Balanced Prototype(DBP)`: `blur 0.352 → 0.45`, `color #5a0a10 → #6a1016`,
`stroke sw 0.09 → 0.05` (the candidate was too red/light around the title). Blocks (304,128)
−2.2, (320,128) −2.4, (416,128) −1.7.

### 8. topoL / topoG graph macros (15.288 → 15.267, −0.021)

`topoL`: stroke widths ×1.25, node radius 3.0 → 3.3, darken `#2a2a2a → #111111`,
`#333333 → #222222`; `topoG`: stroke widths ×1.25. Blocks (128,96) −2.7, (128,112) −1.8,
(112,80) −1.9.

### 9. Recycle icon redrawn (15.267 → 15.240, −0.027)

Reference ring is centred at (243.5, 15.5) with a yellow-green left half and darker green right
half. Replaced the uniform ring with `circle cx=243.5 cy=15.5 r=5.8 stroke=#4a9a6a sw=3.2` + left
arc `#9ac850` + three white notches. Blocks (240,0) 16.7 → 13.3, (240,16) 35.3 → 29.5.

### 10. Global line/path/poly blur ×1.15 (15.240 → 15.220, −0.020)

Applied to `line`, `path`, `poly` elements only (text/rect/circle/ellipse/heatmap blur left
unchanged — those groups were neutral or worse at ×1.15/×1.25).

### 11. What was tried and rejected in round 11 (all measured, all rolled back)

| Experiment | Result | Verdict |
| --- | --- | --- |
| Panel fill corrections from candidate-flat mask (TM green, GNN col, BL pink, BR purple, inner box R, BR pill) | 15.633–15.764 (vs 15.637) | rejected: candidate-flat mask is biased by reference content; ref-flat analysis shows fills already match within 0.1–1.0 |
| Cloud redraw (3 stacked paths to ref extent x=184..247, y=154..191) | 15.478 | rejected: old cloud scores better |
| Cloud `K × Prototypes` text darkening (blur 0.528 → 0.3, #0a0a0a) | 15.411 | rejected: neutral |
| BL `Select TopK₁` / `Prototypes` / `Graphs` darkening | 15.420 / 15.419 / 15.414 | rejected: extra ink hurts more than darkness helps |
| TopK box text bigger (size 7.0–9.3, scale_x 0.62–0.8) | 15.319–15.449 | rejected: overshoots |
| Arrowhead2 redraw | 15.414 | rejected: neutral |
| TL graph macros topoY/topo2 sw ×1.25–1.45, r 3.4–3.5, darken | 15.405–15.489 | rejected |
| `{V, E, A, X}` text blur 0.88 → 0.3 | 15.414 | rejected |
| TL title `Distribution` darkening / blur 0.25 | 15.402–15.406 | rejected |
| Global blur ×1.15 / ×1.25 | 15.345 / 15.384 | rejected as global blur; per-element/group blur kept instead |
| Global sw ×0.85 / ×0.95 / ×1.05 | 15.481 / 15.454 / 15.414 | rejected |
| Group blur: text ×1.15/×1.25, rect/circle/ellipse/heatmap ×1.15/×1.25 | 15.242–15.331 | rejected (only line/path/poly ×1.15 kept) |
| MLP full bipartite 27 edges (4 styles) | 15.567–15.700 | rejected |
| MLP adding any single missing edge / all 6 | 15.291–15.323 | rejected |
| Heatmap finer grids 15×10 / 16×10 / 15×8 / 16×9 / 15×9 with refit ramps | 15.379–15.437 | rejected (current grids + refit ramps = 15.355) |
| topoMix sw ×1.25–1.4, r 3.3–3.4, darken, orange fill | 15.272–15.327 | rejected |
| topoDL / topoDR sw ×1.25 | 15.297–15.314 | rejected |
| `Input Graphs` sharpened/repositioned (Comic/Arial, size 7.8–9.8, y 139–141) | 15.306–15.381 | rejected: blur compensates for glyph mismatch |
| BL rotated `K × Prototypes` / `2N × Graphs` darkening/enlarging | 15.290–15.308 | rejected |
| TL `N ×` size 9.0; BR `2N ×` size 8.5 | 15.325 / 15.326 | rejected |
| DBP title size 11.2 | 15.744 | rejected (11.5 is right) |

The consistent pattern from rounds 7–10 still holds: **the candidate is a strong local optimum
for per-element style and position**. Round 11's gains came from redrawing elements from exact
reference outlines (legend icons, arrows, arrowhead, recycle ring), refitting the heatmap ramps
and values, moving the purple-panel glows, and re-fitting the DBP title — not from darkening,
sharpening or enlarging existing text/graphs.

## Residual hotspots (round 11, 16×16 grid)

| Block (x,y) | meanAbs | Main cause |
| --- | --- | --- |
| (96–144, 32–64) | 38–50 | Green MLP: 21-edge pruned topology is the best found; reference has denser edges but adding any edge overshoots |
| (352–384, 64) | 30–37 | DBP layer2 prototypes: oval fills match, dashed outlines/icons/labels differ |
| (128–144, 176) | 38 | `Select TopK₁ Prototypes`: reference text is bigger/darker, but bigger/sharpened text overshoots |
| (352–368, 192–208) | 36–37 | BR answer box 2 + rotated `K × Prototypes` label |
| (128–192, 224) | 28–35 | Mixing graphs: reference graph darker, darkening overshoots |
| (32–48, 16) | 33 | TL title `Imbalance Distribution` glyph shapes |
| (32–48, 32–48) | 22–27 | TL graph1: reference edges/nodes darker, darkening overshoots |
| (32–48, 112–128) | 25–29 | TL graph2 + `Input Graphs` (reference text is taller/crisper; blur compensates) |
| (272–304, 128) | 27–28 | `2N ×` / badge 2 / DBP title start |
| (352–416, 240) | 27–33 | BR bottom formula: missing commas/pluses and `3` in the reference row; glyph widths differ |
| (240, 16) | 29.5 | Recycle icon: reference is a 3-arrow two-tone ring, candidate a two-tone ring + 3 notches |
| (320–336, 96) | 30–34 | DBP bottom graphs (topoDL/topoDR): node/edge layout differs |
| (32, 160–176) | 26–29 | BL rotated `K × Prototypes` / `2N × Graphs` labels |
| (16–48, 128) | 25–29 | `Input Graphs` (see above) |
| (16, 144) / (240, 0) | 13.8 / 13.3 | Smiley / recycle top |

The SSIM map is lowest in the DBP panel, the green MLP panel and the BR text column, and highest
in the heatmaps. `ssim_soft` is 0.798 (round 10: 0.786), confirming that most of the remaining
gap is edge softness / glyph-shape mismatch rather than missing structure.

## What changed in round 10 (history)

Structural/content pass: smiley faces rebuilt with valid `${}` paths, recycle icon replaced,
y=142.3 dashed divider added, TL imbalance bars fixed (4 bars + triangle), MLP topology corrected
4-4-4-2 → 4-3-3-2 (21 edges), five big gray arrows re-measured, BR formula Boost/Weaken icons
rebuilt, DBP legend rebuilt, DBP title darkened, global sw ×0.9 / blur ×1.1.
verify 15.91 → 15.64 (Inkscape), benchmark SSIM 0.5966 → 0.6139.

## What changed in round 9 (history)

Hotspot pass: panel/box fill colours corrected by rendered flat-colour offsets, DBP title re-fit,
BR bottom formula rebuilt with the missing second `, 7 +` group and second Boost icon, global
blur ×0.8 + category blur tuning, heatmap cell values re-fitted, `Balanced activation` size
5.7 → 6.7. verify 16.24 → 15.91 (Inkscape), benchmark SSIM 0.5848 → 0.5966.

## What changed in round 8 (history)

Position-recovery pass: ±4 px per-element shift recovery, per-instance `proto` macro
parameterisation (p1–p8), splitting the two-use `topo` macro into `topo`/`topoG`, badge and BR
bottom icon shifts, text re-fits beyond ±10% size. verify 17.22 → 16.24 (Inkscape), benchmark
SSIM 0.5498 → 0.5848.

## What changed in round 6 (history)

BR answer boxes re-measured (`373,164,82,19` / `373,194,82,19`), text re-fitted; cloud stroke
lightened; smileys redrawn; recycle icon switched to `icon kind=recycle`; text metric tweaks.
verify 20.94 → 20.70, SSIM 0.423 → 0.434.

## What changed in round 5 (history)

Heatmaps returned to `heatmap` primitives (no embedded bitmaps; `flat_assets=0`), re-measured
grids/ramps; panel geometry, fills and borders re-measured; DBP layer fills and prototype ovals
fixed; graphs re-measured; ~35 text labels re-fitted; cloud/smileys/arrows redrawn; element
`blur` raised 0.3 → 0.8. verify 22.35 → 20.94, SSIM 0.416 → 0.423.

## Engine / DSL gap list

1. ~~**`ellipse blur=` uses a fixed 5.5 px Gaussian**~~ — fixed in round 6 (pixel σ on the whole
   ellipse).
2. **`heatmap` cells count as `mosaic_cells`** — the `heatmap` primitive emits one `<rect>` per
   cell; `scripts/benchmark.py` excludes `data-prim="heatmap"` from `mosaic_cells`, so F02's 3
   heatmaps (278 cells) are excluded, but the remaining small `rect`s still count (round 11: 88).
   The threshold (400) is fine for F02. Note: `heatmap` switches to a single raster `<image>` when
   `cols*rows > 256 && gap === 0 && rx === 0`; F02's grids stay in rect mode.
3. **No cloud/bubble container atom** — the `K × Prototypes Similarity` cloud is still a hand-built
   stack of `path`s.
4. **`icon kind=recycle` is a two-arrow sync ring, not a three-arrow recycle logo** — round 10/11
   replaced it with a custom two-tone ring; a three-arrow `recycle3` icon would be reusable.
5. **`icon kind=scale` is a thin outline, not a filled balance scale** — round 10/11 hand-built the
   dark-teal filled scale from rects/polys.
6. **No matching Weaken/Boost legend icons** — round 10/11 hand-built both from rects/polys; a
   `thumb-down` / `boost` icon pair would be reusable.
7. **No stacked-band bar atom** — the GNN embedding bars in the reference are 3/4 alternating
   light/dark bands, not a smooth gradient; `rect fill=a->b` only supports a linear gradient.
8. **Comic-style text is wider than the reference** — `Comic Sans MS` needs `scale_x` on most
   labels; there is no automatic fit-to-box for measured label widths. The reference font is more
   condensed than Comic Sans MS, and the candidate's blur currently compensates for the resulting
   glyph mismatch (sharpening any label in round 11 made meanAbs worse).
9. **Chrome/Skia blur σ quantization** — `blur=0.4..0.75` all render at σ≈0.5, while `blur=0.8`
   jumps to σ≈1.0; Chrome and Inkscape disagree by ~0.9 meanAbs on F02 (round 11: Chrome 16.11 vs
   Inkscape 15.22). A renderer-side `stdDeviation` that is not quantized would help.
10. **No `smiley` atom** — the two emoji faces are hand-built from `rect`/`path`; a `smiley` icon
    with `mood=happy|grin` would be reusable.
11. **Geometry overlap false positives** — the three numbered badges intentionally overlap panel
    corners (`overlap=2`); the geometry check flags them.
12. **`rect` defaults** — default `rx=8` and default stroke still require explicit `rx=0` /
    `stroke=none` on every rect (canvas `rect_rx=0` helps but the default stroke remains).
13. **No per-element style/position optimizer in the CLI** — rounds 7–11's per-element
    blur/shift/size/sw/colour passes were done with throwaway scripts (6–9 whole-image renders per
    attribute); `iterate --propose align` only proposes whole-element shifts from hotspots and does
    not search blur/size/sw/colour. A built-in coordinate-descent pass over element attributes
    (and macro-instance parameters) would make this workflow reproducible.
14. **PIL vs ffmpeg WebP decode mismatch** — `verify` compares against the ffmpeg decode of the
    reference while `benchmark.py` uses PIL; the two differ by ~2.2 meanAbs (max 65) on this
    thumbnail. Documenting the decode path (or using the same decoder) would keep tuning and the
    gate aligned.
15. **No per-cell heatmap value/ramp fitting** — round 9 projected reference cell means onto the
    `colors` ramp externally; round 11 added an alternating projection/least-squares ramp+value
    fit script. A `heatmap fit=` or `iterate` pass that samples a reference grid would make
    heatmap matching reproducible.
16. **`heatmap gap=` couples cell geometry and grid lines** — adding a gap to draw the reference's
    subtle grid lines shrinks the cells and shifts their sampled colours, which hurt on F02. A
    separate `grid=` colour/width option would let the grid be drawn without changing cell
    geometry.
17. **No outline extraction helper** — round 11 rebuilt the five block arrows, the legend icons and
    the recycle ring by extracting dark-pixel runs from the reference; a `probe --outline` helper
    that emits polygon points from a reference region would speed up this kind of redraw.

## Deviations from the brief

- The three heatmaps are `heatmap` primitives (not embedded bitmaps); no region is a bitmap
  (`image=0`, `flat_assets=0`).
- `blur` is applied per element (0–1.0) to match the JPEG-soft reference; per-element values were
  chosen by local meanAbs, not a single global value.
- Font is `Comic Sans MS` (element-level `font=`) with `scale_x` compression; canvas remains
  `font=arial` as required.
- The SVG was not exported because the verify and benchmark pixel gates were not met.

## Reproduce

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/F02_hand.sema \
  --ref benchmark/references/F02.webp --outdir .tmp_verify --fast --strict
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/F02_hand.sema \
  --ref benchmark/references/F02.webp --outdir .tmp_verify --fast --strict --renderer inkscape
python scripts/benchmark_handdrawn.py
```
