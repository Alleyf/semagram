# F02 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F02_hand.sema`
Reference: `benchmark/references/F02.webp` (480×266, gallery thumbnail)
Canvas: `w=480 h=266 bg=#ffffff font=arial`
Exported SVG: not exported (verify / benchmark pixel gate not met)

## Final metrics (round 6 rework)

| Check | Result | Gate | Status |
| --- | --- | --- | --- |
| `verify.mjs --fast --strict` | `meanAbs=20.70`, `inkIoU=0.487`, `inkIoU_soft=0.472`, `diffInk=24937` | meanAbs ≤ 14, inkIoU ≥ 0.45 | **FAIL** (inkIoU passes, meanAbs fails) |
| Benchmark SSIM | **0.4342** (round 5: 0.4230) | ≥ 0.90 | FAIL |
| Benchmark `ssim_soft` (diagnostic) | **0.6255** (round 5: 0.6127) | — | — |
| Benchmark foreground IoU | **0.7428** (round 5: 0.7428) | ≥ 0.85 | FAIL |
| Benchmark MAE | **0.0809** (round 5: 0.0821) | ≤ 0.05 | FAIL |
| Structure gate | **True** (`text=70`, `path=64`, `rect=362`, `ellipse=29`, `polygon=18`, `line=107`, `image=0`) | text ≥ 3, geom ≥ 10, `mosaic_cells` ≤ 400 | **PASS** |
| `mosaic_cells` / `mosaic_suspect` | **50** / **False** | ≤ 400 | **PASS** |
| `flat_assets` | **0** | diagnostic | — |
| `pixel_gate` | **False** (`pixel_gate_failed`) | — | — |

`verify` residual decomposition: `missingInk=14.0%`, `extraInk=15.5%`, `toneInInk=45.2%`,
`backgroundTone=10.5%`, `shade=14.7%` (absolute: 2.90 / 3.21 / 9.36 / 2.17 / 3.04).
Ink counts: `inkRef=35527`, `inkCand=36687`; the ink-extent registration is skipped
(`ink already aligned within 1px`), so the score is on the unshifted render.

**Honest verdict: the structure gate passes and every metric improved again over round 5
(verify meanAbs 20.94 → 20.70, inkIoU 0.479 → 0.487, benchmark SSIM 0.423 → 0.434, MAE 0.082 →
0.081, ssim_soft 0.613 → 0.625), but the `verify` hard gate (meanAbs ≤ 14) and the benchmark
`pixel_gate` (SSIM ≥ 0.90, IoU ≥ 0.85, MAE ≤ 0.05) still fail.** The remaining gap is the dense
480×266 thumbnail itself: the reference is a JPEG thumbnail of a ~35k-ink-pixel framework figure
with 3–10 px text, graph nodes and edges. A smooth approximation of the reference already differs
from it by ~9.6 meanAbs (3×3 median filter) to ~12.2 meanAbs (2× down/up-sample), so the ≤14 gate
leaves only ~2–4 levels of headroom for a vector replica; the candidate is at 20.70.

## What changed in round 6

Round 6 was a local refinement pass (no rewrite). Every change below was kept only after
`verify --fast --strict` and `benchmark_handdrawn.py` showed a positive or neutral whole-image
effect.

### 1. BR answer boxes re-measured and text re-fitted

The two yellow answer boxes in the bottom-right panel were 3 px too short and 2 px too narrow.
Measured from the reference border rows/columns (`y=164/183` and `y=194/213`, `x=373..455`):

| Element | Round 5 | Round 6 |
| --- | --- | --- |
| Box 1 | `374,165,80,16` | `373,164,82,19` (`stroke=#444444 sw=1.1`) |
| Box 2 | `374,195,80,16` | `373,194,82,19` (`stroke=#444444 sw=1.1`) |
| `The activation times of` | `x=414, scale_x=0.82` | `x=413, y=172, scale_x=0.85` |
| `each prototype` | `x=414` | `x=413` |
| `2N × TopK₁ / K = 6` | `x=414, size=7.2, #a890d8` | `x=413, size=6.8, #8a78b8` |
| `Average frequency of` | `x=414, scale_x=0.82` | `x=413.5, scale_x=0.86` |
| `Prototypes` | `x=414, scale_x=0.88` | `x=413.5, scale_x=0.72` |
| `(5, 6, 6, 8, 8, 3, 7, 7)` | `#b06070` | `#9a4858` |

This was the single largest gain of the round (verify 20.94 → 20.78, inkIoU 0.479 → 0.487).

### 2. Cloud, smileys and recycle icon

- **Cloud**: the three stacked cloud outlines were too heavy (2034 dark-cyan outline pixels vs
  1000 in the reference). Stroke lightened to `#7ab8cc` and thinned to `sw=0.6/0.6/0.7`; the fill
  was already matched (interior median `[168,226,234]` vs reference `[171,230,237]`).
- **Smileys**: redrawn to match the reference. The left smiley now has closed happy eyes (two
  arcs) and a small smile instead of dot eyes + open mouth; the right smiley is a new `smiley2`
  macro with closed eyes, an open dark mouth and a red tongue. Both were resized/shifted to the
  measured yellow boxes (`64..81 × 132..149` and `454..473 × 142..162`).
- **Recycle icon**: `icon kind=sync` replaced with the new round-6 `icon kind=recycle`
  (`x=233 y=7 size=17 color=#5cb86a`). The reference mark is a three-arrow recycle ring; the
  engine's `recycle` atom is a two-arrow circular sync, so this is semantically closer but still
  not the same glyph (see gap list).

### 3. Text metric tweaks

- `{V, E, A, X}` widened `scale_x 0.96 → 1.02` and moved `x 23 → 22` (reference span 60 px vs
  candidate 56 px).
- GNN `Embedding` moved `x 279 → 278` (candidate was 1 px right of the reference ink).
- `N ×` size `10.5 → 11.2`, `scale_x 1.0 → 1.05`, moved to `37.5,134.5` (reference span 25 px vs
  candidate 20 px).
- `H'` moved up `y 129 → 127`, size `7.0 → 7.5`, darkened `#b05058 → #8a3038` (candidate was
  3 px low and too light).
- `H` size `8.5 → 9.8`, `y 67 → 68`, darkened to `#a83840`.

### 4. What was tried and rejected (all measured, all rolled back)

| Experiment | verify meanAbs | Verdict |
| --- | --- | --- |
| Baseline (round 5) | 20.94 | — |
| Remove all element blur | 22.67 | worse: `missingInk` 14.5% → 27.7% |
| Blur 0.4 / 0.5 / 0.6 / 0.7 / 0.75 | 22.3–22.4 | worse (Chrome renders these at σ≈0.5) |
| Blur 0.85 / 0.9 / 1.0 | 20.98–20.99 | slightly worse than 0.8 |
| Canvas-level blur 0.4–0.8 | 21.45–21.83 | worse than per-element blur |
| Text no blur | 21.71 | worse: `refInk_candBg` 2.92 → 4.45 |
| Text no blur + `stroke` 0.35 / 0.5 | 22.15 / 22.53 | worse: `extraInk` 15.8% → 17.5–18.7% |
| Text blur 0.3/0.5 + `stroke` 0.3 | 21.85 | worse |
| Text blur 0.8 + `stroke` 0.3 | 21.42 | worse |
| Darken all strokes ×0.75 | 21.75 | worse: `extraInk` 15.8% → 20% |
| Darken text colours ×0.75 | 21.11 | worse |
| Darken only `line` / `circle` / `path` strokes ×0.7 | 21.01 / 20.98 / 21.07 | worse |
| Thicken all strokes ×1.4 | 21.74 | worse: `extraInk` 21.5% |
| MLP edges/nodes darker + no blur | 21.21 | worse |
| Graph shifts (`g_y1`, `g_global`, `g_dbpL`, `g_dbpR`) | 20.98 | worse (other nodes moved off) |
| Prototype darker rings + 3 icons in middle oval + crisp labels | 21.05 | worse |
| Panel borders darker ×0.8 + thicker | 20.83 | worse |
| Panel left-border shifts | 20.77 | worse |
| `iterate --propose align --align-types text` (5 rounds) | 20.93 | accepted 1/5, −0.01 |

The consistent pattern: **the round-5 `blur=0.8` candidate is a strong local optimum for the
pixel metric.** Any darkening/thickening/sharpening increases `extraInk` more than it reduces
`toneInInk`, because the candidate's ink is locally misaligned by 1–2 px relative to the
reference. Per-16×16-block optimal integer shifts only lower the error from 20.63 to 18.77, so
alignment alone cannot reach 14; the remaining gap is shape/glyph mismatch.

## What changed in round 5

### 1. Heatmaps: back to `heatmap` primitives, re-measured grid and colour ramp

The three heatmaps are `heatmap` primitives again (no embedded bitmaps; `flat_assets=0`). The old
`F02_heatmap*.png` assets were removed. Each heatmap was re-measured from the reference:

| Heatmap | Box (x,y,w,h) | Grid | Change |
| --- | --- | --- | --- |
| `heatmap1` | `46,160,59,30` | 10×8 | was `46,158,58,32`; moved down 2 px, height 32→30 |
| `heatmap2` | `50,206,59,30` | 11×9 | width 58→59 |
| `heatmap3` | `275,161,66,35` | 11×9 | was `274,160,66,36`; moved +1,+1, height 36→35 |

The colour ramp and values were rebuilt from the reference cell centres: for each heatmap the
reference cell colours were projected on their first principal component (dark indigo → cyan →
light yellow), 16 ramp stops were sampled along that axis, and each cell's value is its projection.
Cell-centre error dropped from ~11–15 to ~5–6. `blur` is 0.4 (was 1.0/0.6/1.5), which keeps the
cell grid visible while matching the JPEG softness.

### 2. Panel geometry, fills and borders

The top panels were 3 px too tall at the top and the bottom panels 3–5 px too tall at the top.
Re-measured from the reference border lines:

| Panel | Round 4 | Round 5 |
| --- | --- | --- |
| TL | `13,10,62,122` | `14,13,61,120` |
| green | `78,10,169,65` | `78,13,169,61` |
| purple | `79,79,168,52` | `79,82,168,49` |
| GNN | `254,13,32,120` | `255,13,31,122` |
| DBP | `294,13,176,119` | `294,13,176,120` |
| BL | `13,146,232,111` | `13,149,235,108.5` (+ solid line at y=253) |
| BR | `255,146,215,111` | `255,151,215,106.5` |

Panel fills were re-sampled (`#fcf9ec`, `#def7e1`, `#f2ecff`, `#fdf1ec`, `#d4f5fa`, `#feecec`,
`#f0e8fc`) and the dashed border colours were muted to the reference's effective colours
(`#e5ddab`, `#a8d8b8`, `#c1b9cc`, `#c0b3ae`, `#b9c3cd`, `#e2b3b7`, `#b4aac8`).

### 3. DBP panel

- Layer fills: top `#e8ecfa`, middle `#e8ecfa`, bottom `#ddf4fa` (was all `#ecebfa`).
- Prototype ovals: the round-4 `ellipse blur=0.3` was silently using the engine's `f_blur11`
  filter (stdDeviation 5.5) on the fill, washing the ovals out. The blur was removed, the ovals
  resized to `rx=10 ry=6`, given a dashed outline and stronger pastel fills (`#f8d8d8`,
  `#f8f0b8`, `#a8dce0`, `#d0d0dc`), a 3-bar icon, and the labels/squares moved up to the measured
  baselines.
- Bottom-layer graphs redrawn as `topoDL` (9 nodes at the measured positions, `s=1.0`) and
  `topoDR` (9 nodes, white nodes corrected to the measured positions); yellow/blue blobs retuned.
- Blue curved arrows lightened (`#8a94e8`, opacity 0.65); legend icons/text recoloured
  (`#5a74c0`, scale icon `#3a8a5a`); "Balance"/"Perceive" widened to the measured 35 px;
  "Dynamic Balanced Prototype(DBP)" widened to the measured 161 px.

### 4. Graphs, MLP and topology layouts

- `topo` blue cluster: bottom blue node moved from `oy+17` to `oy+15.5`; node radius 3.3→3.0,
  stroke 1.4→1.1, fills/strokes softened (`#fbd8be`/`#e09a5a`, `#9abce8`/`#5a80c8`).
- `topoL` added for the purple left graph: blue cluster moved to the measured positions
  (`+39,+2`, `+47,+11`, `+32,+16`), bottom white node moved from `+19,+24` to `+16,+19`.
- `topoY` blue cluster moved to the measured positions (`+34,-3`, `+41,+7`, `+28,+13`),
  origin `24.2,48`.
- `topo2` origin `33,88.5`, middle blue node `+14,+16`.
- `topoMix` redrawn at the measured node positions; red X added; Mixing Graphs cards resized to
  `40×38` at `194,198` / `190,202` / `186,206` with dashed borders and `#f8fbf2` fill.
- MLP nodes 4.0→3.1 px, strokes/edges lightened (`#5a5a5a`/`#6a6a6a`); "Avg. Degree" rotation
  corrected from `rot=90` to `rot=-90` (it was upside down).

### 5. Text metrics, colours and the cloud

- Text bounding boxes were re-measured for ~35 labels and `scale_x`/`size`/position corrected
  (e.g. `{V, E, A, X}` 0.76→0.96, `N ×` 8.5→10.5, `Local/Global Topology Encoding` 0.64/0.68→0.78,
  `Balance`/`Perceive` 0.95→1.3/1.2, legend `Boost` 1.0→1.5, `2N ×` 6.0→5.0, `H'` moved to
  `280.5,129`, `2N × Graphs` and `K × Prototypes` labels widened).
- Coloured text was muted to the reference's effective core colours (red `#c85060`/`#b06070`/
  `#8a2026`, green `#3aa068`/`#50b080`, purple `#8060a0`/`#a890d8`, blue `#7a88c8`/`#5a74c0`).
- Cloud redrawn as three stacked cloud outlines with `#a8e2ea` fill and `#6ab0cc` stroke; text
  returned to the measured baselines (`K × Prototypes` y=179, `Similarity` y=195) and the grey
  circular arrow darkened.
- Smileys redrawn as rounded-square faces with dot eyes and an open crescent mouth; the right
  smiley resized to the measured 20×22 at `463.5,152.5`; the top-left smiley moved to `72.5,140.5`.
- TL bar chart recoloured to the measured cyan gradient (`#8ad8e8→#3a98b8`) and resized; the
  orange triangle moved to `29,31 32,25 35,31`.
- Formula moved up 2 px / left 3 px and resized to the measured 185 px span; Boost/Weaken icons
  redrawn smaller and browner/blue-yellow.
- Badge 1 (BL) enlarged to `r=11.5` at `17.5,155.5`; badge 2 (BR) and the DBP badges recoloured
  to the measured blue `#3a7ae0` / pink `#f0506a`.
- The recycle icon was moved to `234,8 size=15` so its ink reaches y=9 like the reference.

### 6. Blur

All element `blur` values were raised from 0.3 to 0.8. This matches the reference's JPEG
softness and improved **all** measured metrics (verify meanAbs 22.35→20.94, inkIoU 0.447→0.479;
benchmark SSIM 0.4155→0.4230, MAE 0.0873→0.0821, IoU 0.7195→0.7430, ssim_soft 0.6039→0.6127).
Unlike the playbook's warning for other figures, blur did not lower SSIM here because the
round-4 candidate was too crisp relative to the thumbnail. A mixed variant (text blur 0.4,
shapes 0.8) gave verify 21.39 and SSIM 0.4260; uniform 0.8 was kept for the better verify
meanAbs/IoU.

## Residual hotspots (verify 16×16 grid, ink mismatch)

| Block (x,y) | diffPx | Main cause |
| --- | --- | --- |
| (32,128) | 154 | TL `Input Graphs` + `N ×` + smiley: reference text is crisp dark red, candidate is blurred by 0.8; smiley mouth/eye shape differs |
| (384,64) | 148 | DBP middle-layer prototypes: reference ovals are smaller with dashed rings and labels/squares; candidate ovals still overlap and the labels are 1–2 px off |
| (400,16) | 134 | DBP top-layer right border + Prototype3: reference border is darker/thicker |
| (240,80) | 134 | Purple panel right border + grey block arrow: 1 px edge mismatch |
| (240,176) | 133 | BL cloud bottom / `Similarity` + grey arrow: cloud fill and outline differ; arrow shape differs |
| (352,176) | 131 | BR vertical `K × Prototypes` + chevron: reference label is crisp black, candidate blurred |
| (112,112) | 129 | Purple left graph: reference edges/nodes are denser/darker |
| (144,224) | 129 | BL `TopK₁(SHᵀ/√dₖ)` box: reference text is crisper/darker |

The SSIM map is lowest in the DBP panel, the green MLP panel and the BR text column, and highest
in the heatmaps (now primitives with matched ramps). `ssim_soft` is 0.613, confirming that a large
share of the remaining gap is edge softness / glyph-shape mismatch rather than missing structure.
The error is spread uniformly over the 32×32 blocks; no single missing structure dominates.

## Engine / DSL gap list

1. ~~**`ellipse blur=` uses a fixed 5.5 px Gaussian**~~ — **fixed in round 6**: `ellipse blur=` is
   now a pixel σ applied to the whole ellipse including its stroke. The prototype ovals no longer
   need the blur removed to keep their fill.
2. **`heatmap` cells count as `mosaic_cells`** — the `heatmap` primitive emits one `<rect>` per
   cell; `scripts/benchmark.py` excludes `data-prim="heatmap"` from `mosaic_cells`, so F02's 3
   heatmaps (80+99+99 = 278 cells) are excluded, but the 50 remaining small `rect`s (prototype
   squares, legend icons, formula icons, plus sign) still count. The threshold (400) is fine for
   F02; the diagnostic is just noisy for icon-heavy figures.
3. **No cloud/bubble container atom** — the `K × Prototypes Similarity` cloud is still a
   hand-built stack of `path`s. A `cloud` atom (outline + fill, optional `layers=`) would be
   reusable.
4. **`icon kind=recycle` is a two-arrow sync ring, not a three-arrow recycle logo** — closer than
   `sync`, but the reference mark is a three-arrow triangle ring. A true recycle glyph (or a
   `smiley` atom) would remove the remaining hand-built shapes.
5. **No matching Weaken/Boost legend icons** — `Balance` uses `icon kind=scale`; `Weaken` and
   `Boost` are hand-built from `rect`/`path`/`poly`.
6. **Comic-style text is wider than the reference** — `Comic Sans MS` needs `scale_x` on most
   labels; there is no automatic fit-to-box for measured label widths.
7. ~~**No text stroke / weight synthesis**~~ — **added in round 6** (`text stroke=`/`sw=`), but on
   this figure it did not help: the candidate glyphs are locally misaligned, so a thicker stroke
   adds `extraInk` faster than it removes `toneInInk`.
8. **Chrome/Skia blur σ quantization** — `blur=0.4..0.75` all render at σ≈0.5 (min luminance 23,
   ~3700 px <100), while `blur=0.8` jumps to σ≈1.0 (min 50, ~1500 px <100). The 0.75→0.8 step is a
   discontinuity, not a smooth ramp, which makes blur tuning non-monotonic. A renderer-side
   `stdDeviation` that is not quantized (or documenting the quantization) would help.
9. **No `smiley` atom** — the two emoji faces are hand-built from `rect`/`path`; the reference
   faces have closed happy eyes and (right) an open mouth with tongue. A `smiley` icon with
   `mood=happy|grin` would be reusable.
10. **Geometry overlap false positives** — the three numbered badges intentionally overlap panel
    corners (`overlap=3`); the geometry check flags them.
11. **`rect` defaults** — default `rx=8` and default stroke still require explicit `rx=0` /
    `stroke=none` on every rect (canvas `rect_rx=0` helps but the default stroke remains).

## Deviations from the brief

- The three heatmaps are `heatmap` primitives (not embedded bitmaps); the old
  `assets/F02_heatmap*.png` crops were deleted. No other region is a bitmap (`image=0`,
  `flat_assets=0`).
- `blur=0.8` is applied to text and shapes to match the JPEG-soft reference; it improved both
  verify and benchmark metrics (see §6).
- Font is `Comic Sans MS` (element-level `font=`) with `scale_x` compression; canvas remains
  `font=arial` as required.
- The SVG was not exported because the verify and benchmark pixel gates were not met.

## Reproduce

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/F02_hand.sema \
  --ref benchmark/references/F02.webp --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
```
