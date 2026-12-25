# F02 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F02_hand.sema`
Reference: `benchmark/references/F02.webp` (480×266, gallery thumbnail)
Canvas: `w=480 h=266 bg=#ffffff font=arial`
Exported SVG: not exported (verify / benchmark pixel gate not met)

## Final metrics (round 10)

| Check | Round 9 | Round 10 | Gate | Status |
| --- | --- | --- | --- | --- |
| `verify --fast --strict` (Chrome, hard gate) | `meanAbs=16.51`, `ssim=0.5746`, `inkIoU=0.577` | **`meanAbs=16.49`, `ssim=0.5863`, `inkIoU=0.583`, `inkIoU_soft=0.581`** | meanAbs ≤ 14, inkIoU ≥ 0.45 | **FAIL** (inkIoU passes, meanAbs fails by 2.49) |
| `verify --fast --strict --renderer inkscape` | `meanAbs=15.91`, `ssim=0.5872`, `inkIoU=0.592` | **`meanAbs=15.64`, `ssim=0.604`, `inkIoU=0.603`, `inkIoU_soft=0.599`** | — | — |
| Benchmark SSIM | 0.5966 | **0.6139** | ≥ 0.90 | FAIL |
| Benchmark `ssim_soft` (diagnostic) | 0.7668 | **0.7859** | — | — |
| Benchmark foreground IoU | 0.7599 | **0.7628** | ≥ 0.85 | FAIL |
| Benchmark MAE | 0.0608 | **0.0597** | ≤ 0.05 | FAIL |
| Structure gate | True (`text=71`, `path=64`, `rect=362`, `ellipse=29`, `polygon=20`, `line=107`, `image=0`) | **True** (`text=71`, `path=60`, `rect=397`, `ellipse=29`, `polygon=25`, `line=105`, `image=0`) | text ≥ 3, geom ≥ 10, `mosaic_cells` ≤ 400 | **PASS** |
| `mosaic_cells` / `mosaic_suspect` | 50 / False | **83 / False** | ≤ 400 | **PASS** |
| `flat_assets` | 0 | **0** | diagnostic | — |
| `pixel_gate` | False | **False** (`pixel_gate_failed`) | — | — |

`verify` residual decomposition (Inkscape): `missingInk=13.8%`, `extraInk=8.5%`, `toneInInk=43.1%`,
`backgroundTone=11.8%`, `shade=22.8%`; `diffInk=16392`. Chrome: `missingInk=19.1%`,
`extraInk=8.4%`, `toneInInk=40.4%`, `backgroundTone=11%`, `shade=21.1%`; `diffInk=17040`.
Complexity: `primitives=687` (`rect=397`, `line=105`, `text=71`, `path=60`, `ellipse=29`,
`polygon=25`), `svg=123KB` (limits 1500 / 800 / 1536KB).

**Honest verdict: round 10 cut verify meanAbs by 0.27 (Inkscape 15.91 → 15.64; Chrome 16.51 →
16.49), raised verify SSIM by 0.017 (0.5872 → 0.604), raised benchmark SSIM by 0.017
(0.5966 → 0.6139), cut MAE by 0.0011 (0.0608 → 0.0597), raised `ssim_soft` by 0.019
(0.7668 → 0.7859), and raised inkIoU 0.592 → 0.603, while keeping the structure gate green
(`mosaic_cells=83`, `flat_assets=0`). The `verify` hard gate (meanAbs ≤ 14) and the benchmark
`pixel_gate` (SSIM ≥ 0.90, IoU ≥ 0.85, MAE ≤ 0.05) still fail.** The remaining 1.64 meanAbs
above the gate is the dense 480×266 JPEG thumbnail itself: a smooth approximation of the
reference already differs from it by ~10.6 meanAbs (σ=0.8 Gaussian), and the non-ink background
alone contributes ~3.4 meanAbs of JPEG noise. The candidate is now within ~5.0 meanAbs of the
smooth floor; the rest is glyph/shape mismatch (wrong font weight, wrong graph node/edge
positions, wrong prototype icon/outline detail) that per-element style tuning cannot remove.

## What changed in round 10

Round 10 was a **structural/content pass** on the round-9 candidate, focused on elements that
were missing, invalid, or geometrically wrong rather than on style tuning. Every change was kept
only after whole-image `verify`/benchmark showed a positive effect.

### 1. Smiley faces rebuilt (content fix)

The round-9 `smiley` / `smiley2` macros contained literal invalid path data
(`d="M c x w 0.30 c y h 0.02 Q ..."` — the `${}` expressions were never substituted), so both
emoji faces rendered as plain yellow rounded squares with no eyes or mouth. Rebuilt with
`${}`-substituted paths:

- `smiley` (TL bottom-left): U-shaped mouth at the top (`y=138–140`), two vertical eye dashes
  below (`y=143–144`), matching the reference's face; `rx=5.5`, instance `cx=72.5 cy=140.5 w=18 h=18`.
- `smiley2` (BR top-right): two closed-eye arcs at `y=149`, open dark-brown mouth with red
  tongue at `y=153–157`; `rx=6`, instance `cx=463.5 cy=152.5 w=20 h=22`.

Gain: block (64,128) 30.7 → 17.7, (448,144) 22.9 → 18.7, (464,144) 17.0 → 12.2; whole-image
SSIM +0.004, benchmark SSIM +0.008.

### 2. Recycle icon replaced

`icon kind=recycle` renders a two-arrow sync ring, and the round-9 instance was ~5 px left of
the reference's green ring and too light. Replaced with a custom green ring
(`circle cx=243.5 cy=14.5 r=5.6 stroke=#58b068 sw=3.4`) plus three light notches. Block
(240,0) 22.7 → 16.4, (224,0) 10.7 → 6.1.

### 3. Horizontal dashed divider line added

The reference has a dashed horizontal line across the middle gap at `y≈142` (`x=64..470`,
dash 4 on / 2 off, ~#b0b0b0) that the round-9 candidate completely lacked. Added
`line blur=0.4 x1=63 y1=142.3 x2=471 y2=142.3 stroke=#a8a8a8 sw=1.6 dash="4,2"` before the
smileys. Helped the middle band (e.g., (192,128) 19.0 → 17.7, (352,128) 25.2 → 24.3).

### 4. TL imbalance bars fixed

The reference histogram has four bars at x=17/21/25/29.5 with heights 4/6/8/12.5; round 9 had
two overlapping bars at x≈17 and was missing the x=21 bar. Rebuilt the four bars and shifted
the orange triangle left 0.5 px (`29.5,32 32.5,26.5 35.5,32`).

### 5. MLP graph topology corrected (4-4-4-2 → 4-3-3-2)

The reference MLP has **4-3-3-2** nodes (columns 2 and 3 have three nodes, not four), measured
from the reference: col1 `(107,33/43/53/64)`, col2 `(122,36)/(121,48)/(121,60)`,
col3 `(137,36/48/60)`, col4 `(149,42/54)`. The round-9 4-4-4-2 graph had two extra nodes and
six extra long-diagonal edges. Rebuilt with 21 edges (the full bipartite minus the six
long diagonals that are absent in the reference), edges `#5a5a5a sw=1.05 blur=0.48`, nodes
`r=3.1 #4a4a4a sw=1.4`. MLP blocks are now ~35–49 meanAbs (vs 47–53 with a naive full-bipartite
4-3-3-2 attempt).

### 6. Big gray block arrows re-measured and redrawn

The round-9 arrows were 5–10 px off (arrow4 was 10 px too high, arrow5 4 px too low, arrow1
8 px too wide) and had `blur=0.83–1.04`, `sw=0.7` outlines that rendered almost invisible
(outline pixel 204 vs reference 88). Replaced all five with reference-measured polygons:

- arrow1: `69,73 80,73 82,78 74,93 74,85 68,85 72,78`
- arrow2: `242,68 249,68 249,60 254,68 259,76 249,91 242,84 247,76`
- arrow3: `284,67 291,67 291,60 297,67 301,75 291,91 283,84 289,75`
- arrow4: `240,192 249,192 249,183 256,192 261,199 257,209 241,209 247,201`
- arrow5: `346,206 354,210 363,206 363,212 371,212 354,220 337,212 346,212`

All with `fill=#dbdbdb stroke=#555555 sw=1.1 blur=0.32`. Arrow4 block (224,192) 40.2 → 13.8,
arrow5 (336,224) 19.7 → 4.0, arrow1 (80,80) 30.7 → 16.5. Also crisped the five small white
arrowheads (`blur=0.32`, `sw=1.0–1.1`).

### 7. BR bottom formula icons and text

Replaced the simple blue-triangle/yellow-circle Boost icon and red-blob Weaken icon with
reference-measured icons: Boost = blue up-arrow + tan star + gray wing + dark base; Weaken =
brown thumb + dark-red spot + tan band + dark base + gray fingers. Re-fit the formula text
(`size 8.0–8.5`, `color=#8a2030`, `blur=0.24`). The formula text mean colour now matches the
reference (`[152,89,98]` vs `[151,94,102]`; count 362 vs 307). The formula row is still
~20–33 meanAbs because the glyph shapes and icon details differ.

### 8. DBP legend rebuilt

Replaced `icon kind=scale` (thin light-green outline) with a custom filled dark-green balance
scale (post, beam, two pans, base, finial), replaced the Weaken/Boost legend icons with the
same custom icons scaled up, and re-fit the legend text (`color=#4a64b8`, `blur=0.32`,
Balance 9.2 / Weaken 8.6 / Boost 9.2, x−1, y+1). Legend blocks (432,96) 19.8 → 15.2,
(448,96) 17.2 → 9.8, (448,112) 25.5 → 10.8. The Weaken icon block (416,112) is still 54.8
(the custom icon is still too blocky/misaligned).

### 9. DBP title darkened

`Dynamic Balanced Prototype(DBP)`: `color=#6a1016 → #5a0a10`, `blur=0.56 → 0.32`.
15.75 → 15.74, SSIM 0.6059 → 0.6071.

### 10. Global stroke-width ×0.9 and blur ×1.1

Applied on top of the structural fixes: meanAbs 15.74 → 15.64, SSIM 0.6071 → 0.604,
inkIoU 0.601 → 0.603. Kept because meanAbs is the binding gate.

### 11. What was tried and rejected in round 10 (all measured, all rolled back)

| Experiment | Result | Verdict |
| --- | --- | --- |
| MLP style darkening/thickening (edges `#555 sw=1.05 blur=0.4`, nodes `r=3.3 #444 sw=1.3`) | 15.86 → 16.16 | rejected: too much ink |
| MLP 4-3-3-2 full bipartite (27 edges) | worse than 21-edge pruned version | rejected |
| Heatmap3 `gap=0.3` / `gap=0.5` | 15.75 → 15.83 / 15.93 | rejected: gap shifts cell colours/geometry |
| Prototype fill + outline colour re-fit (8 ovals; fills matched within 1–8 RGB) | 15.75 → 15.77 | rejected: neutral/slightly worse |
| Prototype darker dashed outlines + darker labels + separated squares | 15.75 → 16.05 | rejected: too much ink |
| GNN column rebuild (3-band top bar, 4-band bottom bar, darker Embedding/GNN/H′/2N×, larger plus) | 15.75 → 15.87 | rejected: text darkening hurt more than the bars helped |
| Band text darkening (Local/Global Topology Encoding, Input Graphs, 2N ×) | +0.02 to +0.07 | rejected: reference text is darker but glyph mismatch makes extra ink worse |
| Global colour darkening (all hex ×0.92 / ×0.85) | 24.6 / 40.8 | rejected: also darkens white background/panel fills |
| Global blur ×0.5 / ×0.65 / ×0.8 / ×1.15 / ×1.3 | 16.14 / 16.00 / 15.85 / 15.72 / 15.75 | ×1.1 kept; others rejected |
| Global sw ×0.8 / ×1.1 | 15.76 / 15.87 | rejected (×0.9 kept) |

The consistent pattern from rounds 7–9 still holds: **the candidate is a strong local optimum
for per-element style and position**. Round 10's gain came from fixing missing/invalid/wrong
content (smiley faces, recycle ring, divider line, TL bars, MLP topology, arrow geometry,
formula/legend icons) plus the DBP title and global sw/blur — not from darkening or thickening
existing elements.

## Residual hotspots (round 10, 16×16 grid)

| Block (x,y) | meanAbs | Main cause |
| --- | --- | --- |
| (96–144, 32–64) | 35–49 | Green MLP: topology now 4-3-3-2 / 21 edges, but edge/node positions and ring weights still differ from the reference |
| (16–64, 16–64) | 21–34 | TL title glyph shapes + TL graph edges/nodes lighter/thinner than reference |
| (416, 96)/(416, 112) | 38.9 / 54.8 | DBP legend: custom Weaken icon still blocky/misaligned; Balance/Boost closer |
| (320, 96)/(336, 96) | 33.4 / 29.7 | DBP bottom graphs: node/edge layout differs |
| (176–192, 176) | 37.8 / 38.0 | Cloud `K × Prototypes` / `Similarity`: cloud outline/arrows still light |
| (208–240, 208) | 27.6 / 39.1 | Mixing graph + arrow4 bottom + pill |
| (272–464, 240) | 20–33 | BR bottom formula: text colour matches, glyph/icon shapes differ |
| (304–448, 16–64) | 17–34 | DBP prototypes: fills match, dashed outlines/labels/icons lighter/blurrier |
| (272–464, 128) | 15–30 | Band texts (`Local/Global Topology Encoding`, DBP title, `2N ×`) glyph mismatch |
| (256–288, 16–128) | 15–30 | GNN column: smooth gradient bars vs reference's stacked bands; text lighter |
| (448, 128)/(64, 128) | 27.9 / 17.7 | Smileys: mouth/eye shapes still slightly off |
| (32, 160)/(16, 176) | 28.8 / 25.7 | BL rotated `K × Prototypes` / `2N × Graphs` labels |

The SSIM map is lowest in the DBP panel, the green MLP panel and the BR text column, and highest
in the heatmaps. `ssim_soft` is 0.786 (round 9: 0.767), confirming that most of the remaining
gap is edge softness / glyph-shape mismatch rather than missing structure.

## What changed in round 9 (history)

Round 9 was a targeted hotspot pass: panel/box fill colours corrected by rendered flat-colour
offsets, DBP title re-fit (x=298 y=139.5 blur=0.7 #6a1016), BR bottom formula rebuilt with the
missing second `, 7 +` group and second Boost icon, global blur ×0.8 + category blur tuning,
heatmap cell values re-fitted, `Balanced activation` size 5.7 → 6.7. verify 16.24 → 15.91
(Inkscape), benchmark SSIM 0.5848 → 0.5966. See the round-9 report history for the full list
and rejected experiments.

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
   heatmaps (278 cells) are excluded, but the remaining small `rect`s still count (round 10: 83).
   The threshold (400) is fine for F02.
3. **No cloud/bubble container atom** — the `K × Prototypes Similarity` cloud is still a hand-built
   stack of `path`s.
4. **`icon kind=recycle` is a two-arrow sync ring, not a three-arrow recycle logo** — round 10
   replaced it with a custom green ring; a three-arrow `recycle3` icon would be reusable.
5. **`icon kind=scale` is a thin outline, not a filled balance scale** — round 10 hand-built the
   dark-green filled scale from rects/polys/circles.
6. **No matching Weaken/Boost legend icons** — round 10 hand-built both from rects/polys; a
   `thumb-down` / `boost` icon pair would be reusable.
7. **No stacked-band bar atom** — the GNN embedding bars in the reference are 3/4 alternating
   light/dark bands, not a smooth gradient; `rect fill=a->b` only supports a linear gradient.
8. **Comic-style text is wider than the reference** — `Comic Sans MS` needs `scale_x` on most
   labels; there is no automatic fit-to-box for measured label widths.
9. **Chrome/Skia blur σ quantization** — `blur=0.4..0.75` all render at σ≈0.5 (min luminance 23,
   ~3700 px <100), while `blur=0.8` jumps to σ≈1.0 (min 50, ~1500 px <100). The 0.75→0.8 step is a
   discontinuity, not a smooth ramp, which makes blur tuning non-monotonic and makes Chrome and
   Inkscape disagree (round 10: Chrome 16.49 vs Inkscape 15.64). A renderer-side `stdDeviation`
   that is not quantized (or documenting the quantization) would help.
10. **No `smiley` atom** — the two emoji faces are hand-built from `rect`/`path`; a `smiley` icon
    with `mood=happy|grin` would be reusable.
11. **Geometry overlap false positives** — the three numbered badges intentionally overlap panel
    corners (`overlap=2`); the geometry check flags them.
12. **`rect` defaults** — default `rx=8` and default stroke still require explicit `rx=0` /
    `stroke=none` on every rect (canvas `rect_rx=0` helps but the default stroke remains).
13. **No per-element style/position optimizer in the CLI** — rounds 7–10's per-element
    blur/shift/size/sw/colour passes were done with throwaway scripts (6–9 whole-image renders per
    attribute); `iterate --propose align` only proposes whole-element shifts from hotspots and does
    not search blur/size/sw/colour. A built-in coordinate-descent pass over element attributes
    (and macro-instance parameters) would make this workflow reproducible.
14. **PIL vs ffmpeg WebP decode mismatch** — `verify` compares against the ffmpeg decode of the
    reference while `benchmark.py` uses PIL; the two differ by ~2.2 meanAbs (max 65) on this
    thumbnail. Documenting the decode path (or using the same decoder) would keep tuning and the
    gate aligned.
15. **No per-cell heatmap value fitting** — round 9 had to project reference cell means onto the
    `colors` ramp externally to refit `values`; a `heatmap fit=` or `iterate` pass that samples a
    reference grid would make heatmap matching reproducible.
16. **`heatmap gap=` couples cell geometry and grid lines** — adding a gap to draw the reference's
    subtle grid lines shrinks the cells and shifts their sampled colours, which hurt on F02
    (15.75 → 15.83/15.93). A separate `grid=` colour/width option would let the grid be drawn
    without changing cell geometry.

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
