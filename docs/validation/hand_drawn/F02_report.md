# F02 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F02_hand.sema`
Reference: `benchmark/references/F02.webp` (480×266, gallery thumbnail)
Canvas: `w=480 h=266 bg=#ffffff font=arial`
Exported SVG: not exported (verify / benchmark pixel gate not met)

## Final metrics (round 9)

| Check | Round 8 | Round 9 | Gate | Status |
| --- | --- | --- | --- | --- |
| `verify --fast --strict` (Chrome, hard gate) | `meanAbs=16.81`, `ssim=0.5619`, `inkIoU=0.574` | **`meanAbs=16.51`, `ssim=0.5746`, `inkIoU=0.577`, `inkIoU_soft=0.575`** | meanAbs ≤ 14, inkIoU ≥ 0.45 | **FAIL** (inkIoU passes, meanAbs fails by 2.51) |
| `verify --fast --strict --renderer inkscape` | `meanAbs=16.24`, `ssim=0.5753`, `inkIoU=0.591` | **`meanAbs=15.91`, `ssim=0.5872`, `inkIoU=0.592`, `inkIoU_soft=0.590`** | — | — |
| Benchmark SSIM | 0.5848 | **0.5966** | ≥ 0.90 | FAIL |
| Benchmark `ssim_soft` (diagnostic) | 0.7623 | **0.7668** | — | — |
| Benchmark foreground IoU | 0.7556 | **0.7599** | ≥ 0.85 | FAIL |
| Benchmark MAE | 0.0623 | **0.0608** | ≤ 0.05 | FAIL |
| Structure gate | True (`text=70`, `path=64`, `rect=362`, `ellipse=29`, `polygon=18`, `line=107`, `image=0`) | **True** (`text=71`, `path=64`, `rect=362`, `ellipse=29`, `polygon=20`, `line=107`, `image=0`) | text ≥ 3, geom ≥ 10, `mosaic_cells` ≤ 400 | **PASS** |
| `mosaic_cells` / `mosaic_suspect` | 50 / False | **50 / False** | ≤ 400 | **PASS** |
| `flat_assets` | 0 | **0** | diagnostic | — |
| `pixel_gate` | False | **False** (`pixel_gate_failed`) | — | — |

`verify` residual decomposition (Inkscape): `missingInk=14.6%`, `extraInk=8.9%`, `toneInInk=42.2%`,
`backgroundTone=12.2%`, `shade=22.1%`; abs contributions `missing=2.33`, `extra=1.42`,
`inkTone=6.71`, `bgTone=1.94`, `shade=3.51`; `diffInk=17055`. Chrome: `missingInk=18.7%`,
`extraInk=8.4%`, `toneInInk=40.2%`, `backgroundTone=11.6%`, `shade=21.0%`; `diffInk=17400`.
Complexity: `primitives=653` (`rect=362`, `line=107`, `text=71`, `path=64`, `ellipse=29`,
`polygon=20`), `svg=122KB` (limits 1500 / 800 / 1536KB). Geometry: `overlap=2`,
`crossings=0`, `labels=0/0`, `contrast=1.87`.

**Honest verdict: round 9 cut verify meanAbs by 0.33 (Inkscape 16.24 → 15.91; Chrome 16.81 →
16.51), raised verify SSIM by 0.012 (0.5753 → 0.5872), raised benchmark SSIM by 0.012
(0.5848 → 0.5966), cut MAE by 0.0015 (0.0623 → 0.0608), raised `ssim_soft` by 0.0045
(0.7623 → 0.7668), and raised inkIoU 0.591 → 0.592, while keeping the structure gate green
(`mosaic_cells=50`, `flat_assets=0`). The `verify` hard gate (meanAbs ≤ 14) and the benchmark
`pixel_gate` (SSIM ≥ 0.90, IoU ≥ 0.85, MAE ≤ 0.05) still fail.** The remaining 1.91 meanAbs
above the gate is the dense 480×266 JPEG thumbnail itself: the reference is a JPEG thumbnail of
a ~35k-ink-pixel framework figure with 3–10 px text, graph nodes and edges. A smooth
approximation of the reference already differs from it by ~10.6 meanAbs (σ=0.8 Gaussian), and
the non-ink background alone contributes ~3.4 meanAbs of JPEG noise. The candidate is now within
~5.3 meanAbs of the smooth floor; the rest is glyph/shape mismatch (wrong font weight, wrong
graph node layout, wrong prototype geometry) that per-element style tuning cannot remove.

## What changed in round 9

Round 9 was a **targeted hotspot pass** on the round-8 candidate. Every change was kept only
after whole-image `verify`/benchmark showed a positive effect.

### 1. Panel / box fill colours re-measured from flat reference patches

Flat-patch means (3×3 variance < 4, both images bright) were compared against the rendered
candidate flat colour, and each fill was corrected by the measured offset (not set to the raw
reference mean, because glows/overlays tint the rendered flat colour):

- TL panel `#fcf9ec → #fdf9e9`, TL inner boxes `#fffdf0 → #fef9ea / #fefbea`
- MLP panel `#def7e1 → #e0f7e2`; LG panel `#f2ecff → #f5ecff`, LG inner boxes
  `#f8f4ff → #fef4fc / #f8f2fb`; GNN panel `#fdf1ec → #fcf2ed`
- DBP panel `#d4f5fa → #d7f6fa`, layers `#e8ecfa → #e7f0fc` (top), `#e8ecfa → #eceef6` (mid),
  `#ddf4fa → #ebeefa` (bottom — the reference bottom layer is pale lavender-blue, not cyan)
- BL panel `#feecec → #fdeeed`, mixing boxes `#f8fbf2 → #fbfbf6`
- BR panel `#f0e8fc → #efe9fc`, answer boxes `#fbf3ca → #fbf1ca / #fcefc9`, pill
  `#e4e6f8 → #e0e9f6`

Gain: 16.24 → 16.21 (Inkscape). A first attempt that set fills to the raw reference flat mean
overshot (16.24 → 16.38) because the LG/DBP glows and layer overlays tint the rendered flat
colour; the offset-corrected values were positive.

### 2. DBP title re-fit — largest single gain

`Dynamic Balanced Prototype(DBP)` was the largest text hotspot (local mean 28.8). A grid over
x/y/blur/colour/sw found `x=298 y=139.5 blur=0.7 color=#6a1016` (from `x=297 y=140 blur=0.8
color=#4b1114`): local 28.8 → 24.7, whole 16.21 → 16.07 (−0.14). Lower blur alone hurt (the
candidate's glyphs are narrower than the reference, so blur hides the mismatch); the gain came
from the +1 px x shift, −0.5 px y shift and darker red.

### 3. BR bottom formula rebuilt (content fix)

The reference formula has **six** icons and **eight** numbers:
`(5 + [Boost] 6, 6, 8 + [Weaken] , 8 + [Weaken] , 3 + [Boost] , 7 + [Weaken] , 7 + [Weaken])`.
The round-8 candidate was missing the second `, 7 +` group and the second Boost icon, and its
first two Weaken icons were 14–19 px too far right. The block was rewritten with the measured
reference positions (icons at x287–298, 337–346, 365–375, 395–405, 422–431, 448–460; text groups
at x268, 302, 348, 379, 405, 429, 458), a second Boost icon added, and the text darkened to
`#8a2030` with blur 0.32. The region error stayed ~0.76 meanAbs (the remaining error is glyph
and icon-shape mismatch), but the missing content is now present.

### 4. Global blur ×0.8 and category blur tuning

Global blur scaling (all `blur ≤ 1.5`) found ×0.8 best: 16.08 → 16.00 (−0.08). Per-category
tests on top of that: graph strokes (`#2a2a2a/#e09a5a/#5a80c8/#333333/#9ab8d8`) ×0.75
(−0.029), `poly` ×1.3 (−0.020), `path` ×1.3 (−0.015); text, rect, circle, heatmap and line blur
were already at their optimum. All three positive category tweaks were applied: 15.98 → 15.91.

### 5. Heatmap cell values re-fitted

Each heatmap cell's reference mean colour (central pixels) was projected onto the 16-colour
ramp to refit `values` (cell colour error 9.4 → 6.6, 11.1 → 7.8, 8.2 → 5.8), and the dark ramp
end was darkened to the measured darkest cells (`#303173 → #2a2c66`, `#2d3677 → #16204e`,
`#2a316b → #1b255c`; heatmap2 bright end `#eaefb9 → #f2f0c9`). Gain: 16.004 → 15.98.

### 6. `Balanced activation` size 5.7 → 6.7

Small gain (local 23.25 → 22.66, whole −0.005), applied.

### 7. What was tried and rejected in round 9 (all measured, all rolled back)

| Experiment | Result | Verdict |
| --- | --- | --- |
| DBP title blur/colour/sw grid (blur 0–0.6, 4 colours, sw 0.1/0.4, halo) | best 28.48 vs base 28.82 (blur 0.6, #8a1a20) | rejected: lower blur hurts; only the x/y shift + darker colour helped |
| DBP title size/scale_x/x grid (11.5–12.25, 0.88–0.94, x 294–295) | all worse (29.0–31.5) | rejected: candidate is narrower than reference but widening/shifting left hurts |
| BR formula text size/sx/colour/blur/sw grid | all worse than base (21.46) | rejected: layout is at a local optimum; remaining error is glyph/icon shape |
| Prototype per-instance parameter adjustments (p1–p8 cx/cy/rx/ry/ly/iy/sy/lx/ix) | every single-instance change worse (+0.01 to +0.05 whole) | rejected: round-8 `proto` parameters are already optimal |
| MLP ring/edge sw ×1.3–1.6, darker ring/edge colours, r=3.6 | all worse (29.4 → 29.5–38.2) | rejected: reference's extra dark ink is at different node/edge positions |
| MLP individual node moves (14 nodes) | every move worse (+0.002 to +0.033 whole) | rejected |
| Graph stroke sw ×1.15–1.5 and darkening | all worse (+0.016 to +0.34) | rejected |
| Global text stroke +0.2/+0.35 and colour ×0.85/×0.7 | all worse (+0.11 to +0.74) | rejected |
| DBP legend text colour/blur/sw grid | all worse (+0.004 to +0.048) | rejected |
| TopK box fill/stroke/sw grid | best = base (20.86) | rejected |
| Heatmap gap 0.4–1.0 | much worse (+0.39 to +1.24) | rejected |
| Cloud stroke sw/colour/blur, `K × Prototypes` / `Similarity` text grids | all worse or neutral | rejected |
| Global saturation ×1.05–1.3, brightness ±2–6 | all worse | rejected |
| Global sub-pixel shift ±1 px | best shift (0,0) | rejected: already aligned |

The consistent pattern from rounds 7–8 still holds: **the candidate is a strong local optimum
for per-element style and position**. Round 9's gain came from fill-colour offsets, the DBP
title shift, the missing BR formula content, global/category blur and heatmap value refits —
not from changing element styles. The remaining gap is glyph/shape mismatch and the JPEG
thumbnail's own noise floor.

## Residual hotspots (round 9, 16×16 grid, excess over σ=0.8 smooth floor)

Total excess over the σ=0.8 Gaussian floor (10.63) is 5.28 meanAbs, spread across the figure:

| Block (x,y) | excess | Main cause |
| --- | --- | --- |
| (96,32)/(112,32)/(128,32)/(96,48)/(112,48)/(128,48) | 15.8/13.8/11.0/19.5/13.7/12.8 | Green MLP: reference rings/edges are darker and at different node positions; candidate 4-4-4-2 is the best layout found |
| (304–448, 16–80) | 5–21 per block | DBP prototypes: oval fills/outlines and labels are lighter/blurrier than reference; per-instance parameters already optimal |
| (272–448, 240) | 9–19 per block | BR bottom formula: glyph and icon-shape mismatch (layout now matches) |
| (416,112)/(416,96)/(448,112) | 26.8/16.6/14.1 | DBP legend: text/icons lighter and blurrier than reference |
| (128,176)/(144,176)/(192,176)/(240,176) | 14.0/17.3/15.0/17.3 | BL `Select TopK₁` / `Prototypes`, TopK box, cloud `K × Prototypes` / `Similarity` |
| (240,192)/(224,208)/(240,208) | 19.2/10.3/18.1 | BL cloud right edge / mixing graph / BR left arrow |
| (16–48, 128) | 11.4/12.3/14.5 | `Input Graphs` + smiley |
| (64,64)/(64,80)/(80,80) | 14.8/14.2/13.3 | TL graph right / LG local graph top |
| (320,96)/(336,96)/(368,96)/(368,112) | 21.7/13.1/11.1/12.4 | DBP bottom graphs: node layout differs from reference |
| (320–352, 208) | 11.9/14.7/12.8 | BR answer box 2 text |
| (224,0)/(240,0)/(240,16) | 7.5/17.5/15.1 | Recycle icon + `Learnable` |
| (32,160)/(32,176) | 13.6/11.1 | BL rotated `K × Prototypes` |

Sub-region error (Inkscape, round 9): `bl_mix` 1.27 (excess 0.89), `br_boxes` 1.12 (0.63),
`tl_bot` 0.99 (0.70), `dbp_title` 0.83 (0.58), `bl_bot` 0.91 (0.60), `dbp_mid_protos` 0.88
(0.68), `lg_left` 0.88 (0.65), `lg_right` 0.85 (0.62), `gnn` 0.82 (0.55), `br_formula` 0.76
(0.57), `dbp_legend` 0.62 (0.44), `mlp_pert` 0.67 (0.46), `dbp_top_protos` 0.66 (0.50),
`mlp_graph` 0.62 (0.43), `dbp_bot_graphs` 0.59 (0.44), `br_heat3` 0.58 (0.41), `tl_top` 0.53
(0.33), `bl_text` 0.50 (0.32), `bl_top` 0.50 (0.36), `bl_heat1` 0.36 (0.27), `br_title` 0.32
(0.23), `dbp_right` 0.32 (0.24), `bl_heat2` 0.31 (0.23).

The SSIM map is lowest in the DBP panel, the green MLP panel and the BR text column, and highest
in the heatmaps. `ssim_soft` is 0.767 (round 8: 0.762), confirming that most of the remaining
gap is edge softness / glyph-shape mismatch rather than missing structure.

## What changed in round 8 (history)

Round 8 was a position-recovery pass: ±4 px per-element shift recovery, per-instance `proto`
macro parameterisation (p1–p8), splitting the two-use `topo` macro into `topo`/`topoG`, badge
and BR bottom icon shifts, and text re-fits beyond ±10% size (DBP title 9.5 → 11.5, etc.).
verify 17.22 → 16.24 (Inkscape), benchmark SSIM 0.5498 → 0.5848.

## What changed in round 6 (history)

- BR answer boxes re-measured (`373,164,82,19` / `373,194,82,19`), text re-fitted; cloud stroke
  lightened; smileys redrawn (`smiley` closed happy eyes, `smiley2` open mouth + tongue); recycle
  icon switched to `icon kind=recycle`; text metric tweaks (`{V,E,A,X}`, `N ×`, `H'`, `H`).
- verify 20.94 → 20.70, SSIM 0.423 → 0.434.

## What changed in round 5 (history)

- Heatmaps returned to `heatmap` primitives (no embedded bitmaps; `flat_assets=0`), re-measured
  grids/ramps; panel geometry, fills and borders re-measured; DBP layer fills and prototype ovals
  fixed (removed the 5.5 px `ellipse blur`); graphs (`topo`, `topoL`, `topoY`, `topo2`, `topoMix`,
  `topoDL`, `topoDR`) re-measured; ~35 text labels re-fitted; cloud/smileys/arrows redrawn;
  element `blur` raised 0.3 → 0.8 (matched JPEG softness: verify 22.35 → 20.94, SSIM 0.416 → 0.423).

## Engine / DSL gap list

1. ~~**`ellipse blur=` uses a fixed 5.5 px Gaussian**~~ — fixed in round 6 (pixel σ on the whole
   ellipse).
2. **`heatmap` cells count as `mosaic_cells`** — the `heatmap` primitive emits one `<rect>` per
   cell; `scripts/benchmark.py` excludes `data-prim="heatmap"` from `mosaic_cells`, so F02's 3
   heatmaps (278 cells) are excluded, but the 50 remaining small `rect`s still count. The
   threshold (400) is fine for F02.
3. **No cloud/bubble container atom** — the `K × Prototypes Similarity` cloud is still a hand-built
   stack of `path`s.
4. **`icon kind=recycle` is a two-arrow sync ring, not a three-arrow recycle logo** — closer than
   `sync`, but the reference mark is a three-arrow triangle ring.
5. **No matching Weaken/Boost legend icons** — `Balance` uses `icon kind=scale`; `Weaken` and
   `Boost` are hand-built from `rect`/`path`/`poly`.
6. **Comic-style text is wider than the reference** — `Comic Sans MS` needs `scale_x` on most
   labels; there is no automatic fit-to-box for measured label widths.
7. **Chrome/Skia blur σ quantization** — `blur=0.4..0.75` all render at σ≈0.5 (min luminance 23,
   ~3700 px <100), while `blur=0.8` jumps to σ≈1.0 (min 50, ~1500 px <100). The 0.75→0.8 step is a
   discontinuity, not a smooth ramp, which makes blur tuning non-monotonic and makes Chrome and
   Inkscape disagree (round 9: Chrome 16.51 vs Inkscape 15.91). A renderer-side `stdDeviation`
   that is not quantized (or documenting the quantization) would help.
8. **No `smiley` atom** — the two emoji faces are hand-built from `rect`/`path`; a `smiley` icon
   with `mood=happy|grin` would be reusable.
9. **Geometry overlap false positives** — the three numbered badges intentionally overlap panel
   corners (`overlap=2`); the geometry check flags them.
10. **`rect` defaults** — default `rx=8` and default stroke still require explicit `rx=0` /
    `stroke=none` on every rect (canvas `rect_rx=0` helps but the default stroke remains).
11. **No per-element style/position optimizer in the CLI** — rounds 7–9's per-element
    blur/shift/size/sw/colour passes were done with throwaway scripts (6–9 whole-image renders per
    attribute); `iterate --propose align` only proposes whole-element shifts from hotspots and does
    not search blur/size/sw/colour. Round 8 showed the built-in align search is also too narrow:
    round 7's ±1 px search left many elements 2–4 px off, and recovering them needed a throwaway
    ±4 px image-based shift estimator plus per-instance macro parameterisation (`proto`
    `lx/ix/ly/iy`, splitting the two-use `topo` macro). A built-in coordinate-descent pass over
    element attributes (and macro-instance parameters) would make this workflow reproducible.
12. **PIL vs ffmpeg WebP decode mismatch** — `verify` compares against the ffmpeg decode of the
    reference while `benchmark.py` uses PIL; the two differ by ~2.2 meanAbs (max 65) on this
    thumbnail. Documenting the decode path (or using the same decoder) would keep tuning and the
    gate aligned.
13. **No per-cell heatmap value fitting** — round 9 had to project reference cell means onto the
    `colors` ramp externally to refit `values`; a `heatmap fit=` or `iterate` pass that samples a
    reference grid would make heatmap matching reproducible.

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
