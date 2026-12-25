# F02 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F02_hand.sema`
Reference: `benchmark/references/F02.webp` (480×266, gallery thumbnail)
Canvas: `w=480 h=266 bg=#ffffff font=arial`
Exported SVG: not exported (verify / benchmark pixel gate not met)

## Final metrics (round 5 rework)

| Check | Result | Gate | Status |
| --- | --- | --- | --- |
| `verify.mjs --fast --strict` | `meanAbs=20.94`, `inkIoU=0.479`, `inkIoU_soft=0.465`, `diffInk=25424` | meanAbs ≤ 14, inkIoU ≥ 0.45 | **FAIL** (inkIoU passes, meanAbs fails) |
| Benchmark SSIM | **0.4230** (was 0.3852) | ≥ 0.90 | FAIL |
| Benchmark `ssim_soft` (diagnostic) | **0.6127** (was 0.5748) | — | — |
| Benchmark foreground IoU | **0.7430** (was 0.6991) | ≥ 0.85 | FAIL |
| Benchmark MAE | **0.0821** (was 0.0959) | ≤ 0.05 | FAIL |
| Structure gate | **True** (`text=70`, `path=58`, `rect=362`, `ellipse=29`, `polygon=18`, `line=107`, `image=0`) | text ≥ 3, geom ≥ 10, `mosaic_cells` ≤ 400 | **PASS** |
| `mosaic_cells` / `mosaic_suspect` | **50** / **False** (was 28 / False) | ≤ 400 | **PASS** |
| `flat_assets` | **0** | diagnostic | — |
| `pixel_gate` | **False** (`pixel_gate_failed`) | — | — |

`verify` residual decomposition: `missingInk=14.5%`, `extraInk=15.8%`, `toneInInk=44.9%`,
`backgroundTone=10.3%`, `shade=14.5%` (absolute: 3.03 / 3.31 / 9.41 / 2.16 / 3.03).
Ink counts: `inkRef=35527`, `inkCand=36687`; the ink-extent registration is skipped
(`ink already aligned within 1px`), so the score is on the unshifted render.

**Honest verdict: the structure gate passes and every metric improved substantially over round 4
(verify meanAbs 24.53 → 20.94, inkIoU 0.441 → 0.479, benchmark SSIM 0.385 → 0.423, IoU 0.699 →
0.743, MAE 0.096 → 0.082), but the `verify` hard gate (meanAbs ≤ 14) and the benchmark
`pixel_gate` (SSIM ≥ 0.90, IoU ≥ 0.85, MAE ≤ 0.05) still fail.** The remaining gap is the dense
480×266 thumbnail itself: the reference is a JPEG thumbnail of a ~34k-ink-pixel framework figure
with 3–10 px text, graph nodes and edges. A smooth approximation of the reference already differs
from it by ~9.6 meanAbs (3×3 median filter) to ~12.2 meanAbs (2× down/up-sample), so the ≤14 gate
leaves only ~2–4 levels of headroom for a vector replica; the candidate is at 20.94.

## What changed this round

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
| (400,176) | 143 | BR box 2 text (`Average frequency of Prototypes`): reference glyphs are bolder/crisper; candidate blurred |
| (240,176) | 135 | BL cloud bottom / `Similarity` + grey arrow: cloud fill and outline differ; arrow shape differs |
| (400,16) | 134 | DBP top-layer right border + Prototype3: reference border is darker/thicker |
| (240,80) | 134 | Purple panel right border + grey block arrow: 1 px edge mismatch |
| (352,176) | 131 | BR vertical `K × Prototypes` + chevron: reference label is crisp black, candidate blurred |
| (112,112) | 130 | Purple left graph: reference edges/nodes are denser/darker |

The SSIM map is lowest in the DBP panel, the green MLP panel and the BR text column, and highest
in the heatmaps (now primitives with matched ramps). `ssim_soft` is 0.613, confirming that a large
share of the remaining gap is edge softness / glyph-shape mismatch rather than missing structure.
The error is spread uniformly over the 32×32 blocks; no single missing structure dominates.

## Engine / DSL gap list

1. **`ellipse blur=` uses a fixed 5.5 px Gaussian** — `case "ellipse"` maps any `blur` to
   `f_blur11..14` (stdDeviation 5.5–8.5), so `blur=0.3` on a prototype oval silently blurs its
   fill by 5.5 px. This was the root cause of the washed-out round-4 prototype fills. Suggested:
   use `blurFilter(a.blur)` for `solid=1` ellipse fills like `rect`/`circle` do.
2. **`heatmap` cells count as `mosaic_cells`** — the `heatmap` primitive emits one `<rect>` per
   cell; `scripts/benchmark.py` excludes `data-prim="heatmap"` from `mosaic_cells`, so F02's 3
   heatmaps (80+99+99 = 278 cells) are excluded, but the 50 remaining small `rect`s (prototype
   squares, legend icons, formula icons, plus sign) still count. The threshold (400) is fine for
   F02; the diagnostic is just noisy for icon-heavy figures.
3. **No cloud/bubble container atom** — the `K × Prototypes Similarity` cloud is still a
   hand-built stack of `path`s. A `cloud` atom (outline + fill, optional `layers=`) would be
   reusable.
4. **No recycle icon atom** — the green recycle mark is approximated with `icon kind=sync`.
5. **No matching Weaken/Boost legend icons** — `Balance` uses `icon kind=scale`; `Weaken` and
   `Boost` are hand-built from `rect`/`path`/`poly`.
6. **Comic-style text is wider than the reference** — `Comic Sans MS` needs `scale_x` on most
   labels; there is no automatic fit-to-box for measured label widths.
7. **No text stroke / weight synthesis** — `text` supports `weight` up to 900 but Comic Sans MS
   has only regular/bold, so darkening thin text requires colour changes or blur.
8. **Geometry overlap false positives** — the three numbered badges intentionally overlap panel
   corners (`overlap=3`); the geometry check flags them.
9. **`rect` defaults** — default `rx=8` and default stroke still require explicit `rx=0` /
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
