# F02 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F02_hand.sema`
Reference: `benchmark/references/F02.webp` (480×266, gallery thumbnail)
Canvas: `w=480 h=266 bg=#ffffff font=arial`
Exported SVG: not exported (verify / benchmark pixel gate not met)

## Final metrics (round 8 rework)

| Check | Round 7 | Round 8 | Gate | Status |
| --- | --- | --- | --- | --- |
| `verify --fast --strict` (Chrome, hard gate) | `meanAbs=17.78`, `ssim=0.5277`, `inkIoU=0.543` | **`meanAbs=16.81`, `ssim=0.5619`, `inkIoU=0.574`, `inkIoU_soft=0.570`** | meanAbs ≤ 14, inkIoU ≥ 0.45 | **FAIL** (inkIoU passes, meanAbs fails by 2.81) |
| `verify --fast --strict --renderer inkscape` | `meanAbs=17.22`, `ssim=0.5406`, `inkIoU=0.562` | **`meanAbs=16.24`, `ssim=0.5753`, `inkIoU=0.591`, `inkIoU_soft=0.586`** | — | — |
| Benchmark SSIM | 0.5498 | **0.5848** | ≥ 0.90 | FAIL |
| Benchmark `ssim_soft` (diagnostic) | 0.7249 | **0.7623** | — | — |
| Benchmark foreground IoU | 0.7545 | **0.7556** | ≥ 0.85 | FAIL |
| Benchmark MAE | 0.0661 | **0.0623** | ≤ 0.05 | FAIL |
| Structure gate | True (`text=70`, `path=64`, `rect=362`, `ellipse=29`, `polygon=18`, `line=107`, `image=0`) | **True** (same counts) | text ≥ 3, geom ≥ 10, `mosaic_cells` ≤ 400 | **PASS** |
| `mosaic_cells` / `mosaic_suspect` | 50 / False | **50 / False** | ≤ 400 | **PASS** |
| `flat_assets` | 0 | **0** | diagnostic | — |
| `pixel_gate` | False | **False** (`pixel_gate_failed`) | — | — |

`verify` residual decomposition (Inkscape): `missingInk=12.1%`, `extraInk=9.9%`, `toneInInk=44.3%`,
`backgroundTone=12.1%`, `shade=21.6%`; `diffInk=17564`. Chrome: `missingInk=16.6%`,
`extraInk=8.9%`, `toneInInk=42.7%`, `backgroundTone=11.4%`, `shade=20.4%`; `diffInk=17840`.
Complexity: `primitives=650` (`rect=362`, `line=107`, `text=70`, `path=64`, `ellipse=29`,
`polygon=18`), `svg=119KB` (limits 1500 / 800 / 1536KB). Geometry: `overlap=2` (round 7: 3),
`crossings=0`, `labels=0/0`, `contrast=1.86`.

**Honest verdict: round 8 cut verify meanAbs by 0.98 (Inkscape 17.22 → 16.24; Chrome 17.78 →
16.81), raised verify SSIM by 0.035 (0.5406 → 0.5753), raised benchmark SSIM by 0.035
(0.5498 → 0.5848), cut MAE by 0.0038 (0.0661 → 0.0623), raised `ssim_soft` by 0.037
(0.7249 → 0.7623), and raised inkIoU 0.562 → 0.591, while keeping the structure gate green
(`mosaic_cells=50`, `flat_assets=0`). The `verify` hard gate (meanAbs ≤ 14) and the benchmark
`pixel_gate` (SSIM ≥ 0.90, IoU ≥ 0.85, MAE ≤ 0.05) still fail.** The remaining 2.24 meanAbs
above the gate is the dense 480×266 thumbnail itself: the reference is a JPEG thumbnail of a
~35k-ink-pixel framework figure with 3–10 px text, graph nodes and edges. A smooth approximation
of the reference already differs from it by ~9.9 meanAbs (3×3 median filter) to ~10.6 meanAbs
(σ=0.8 Gaussian), and the non-ink background alone contributes ~3.4 meanAbs of JPEG noise. The
candidate is now within ~6.3 meanAbs of the smooth floor; the rest is glyph/shape mismatch
(wrong font weight, wrong graph node layout, wrong prototype geometry) that per-element style
tuning cannot remove.

## What changed in round 8

Round 8 was a **position-recovery pass** on the round-7 candidate. The key discovery was that
round 7's per-element position search only covered **±1 px** (integer pass ±1 px, half-pixel pass
±0.5 px), while many elements were still **2–4 px** off after the round-7 size/stroke/colour
passes. A throwaway image-based shift estimator (shift the rendered candidate locally inside
each element bbox, search ±4 px, apply the best shift to the source line) recovered those shifts
without re-rendering per candidate. Every change below was kept only after whole-image
`verify`/benchmark showed a positive effect.

### 1. Wider per-element position recovery (±4 px) — largest lever

- Non-macro elements (`text`, `rect`, `circle`, `ellipse`, `line`, `poly`, `path`): applied the
  best local shift per element, iterated to convergence. Gains: verify 17.22 → 16.65 (Inkscape)
  across four passes; TL 23.9 → 21.5, MLP 21.6 → 20.5, LG 20.0 → 19.4, GNN 22.8 → 19.6,
  DBP 20.5 → 19.7, BL 15.8 → 15.6.
- Single-use macro bodies (`topoL`, `topoY`, `topo2`, `topoDL`, `topoDR`, `topoMix`): applied
  the same shift to the `${ox+...}` / `${oy+...}` expressions. Gain: 16.76 → 16.65
  (TL 23.0 → 21.7, LG 20.1 → 19.7).
- The `topo` macro is used twice (`g_pert`, `g_global`) and the two instances needed different
  shifts, so it was split into `topo` (perturbation graph) and `topoG` (global graph) and each
  copy was shifted independently. Gain: 16.46 → 16.36 (MLP 20.5 → 20.2, LG 19.4 → 18.6,
  DBP 18.7 → 18.6).

### 2. Per-instance prototype macro (`proto`) — largest DBP gain

The shared `proto` macro could not be shifted per instance. It was parameterised with
`ly/iy/sy/rx/ry/lx/ix` (label y, icon y, square y, oval radii, label x, icon x), and p1–p8 were
re-measured against the reference ink: ovals moved right/down 1–3 px, labels moved right 1–3 px
and down 1 px, icons moved right 3 px, and p7/p8 colours were swapped (p7 grey, p8 teal — the
reference's middle-layer bottom-right prototype is teal, not grey). Gain: 16.65 → 16.48
(DBP 19.7 → 18.7). This supersedes round 7's rejected "larger ovals" attempt: the ovals were
already the right size; the error was position, label/icon offset and the p7/p8 colour swap.

### 3. Badges and BR bottom icons

- All four numbered badges shifted +1,+1 px (the `badge` macro is shared, so the `use` lines were
  shifted): 16.48 → 16.46 (BL 15.6 → 15.4, BR 17.1 → 17.0).
- BR bottom formula icons (`rect`/`path`/`circle` at x349–391) shifted to the measured positions:
  BR bottom local 21.65 → 21.43 (whole gain negligible, kept).

### 4. Text re-fit beyond the ±10% size range

Round 7's text size search only covered factors `{0.9, 0.95, 1.0, 1.05, 1.1}`. A parallel grid
over size × `scale_x` × blur × position found larger sizes for the two largest text hotspots:

| Label | Round 7 | Round 8 | Local error |
| --- | --- | --- | --- |
| DBP title `Dynamic Balanced Prototype(DBP)` | `size=9.5 scale_x=1.05 x=299 y=139.5 blur=1.0` | `size=11.5 scale_x=0.9 x=297 y=140 blur=0.8` | 41.1 → 39.1 |
| `Graph Perturbation Strategy` | `size=9.975 scale_x=0.78 x=82 y=22.5 blur=0.6` | `size=9.476 scale_x=0.819 x=83 y=22.5 blur=0.4` | 17.4 → 15.7 |
| `Local Topology Encoding` | `size=8.4 scale_x=0.78 x=81 blur=0.6` | `size=7.98 scale_x=0.819 x=82 blur=0.8` | 23.5 → 19.9 |
| `Global Topology Encoding` | `size=8 scale_x=0.78 x=168 blur=0.6` | `size=7.6 scale_x=0.819 x=168.5 blur=0.6` | 21.6 → 19.3 |
| BL vertical `K × Prototypes` | `size=5.13 x=34.5 blur=0.8` | `size=4.361 x=35 y=174 blur=0.4 scale_x=1.15` | 31.3 → 28.4 |

Whole-image gain: 16.35 → 16.24.

### 5. What was tried and rejected in round 8 (all measured, all rolled back)

| Experiment | Result | Verdict |
| --- | --- | --- |
| Global blur scaling ×0.5–1.3 | 16.35 → 16.34 (×0.85) to 16.75 (×1.3) | rejected: no meaningful gain |
| Global darkening (simulated `255-k(255-B)`, k=1.02–1.2) | 16.35 → 16.38–18.03 | rejected: misaligned dark ink costs more than it gains |
| MLP redrawn as 4-3-3-2 at measured node centres | MLP 20.2 → 21.3 | rejected: the reference's extra dark ink is thicker rings/edges, not fewer nodes; the 4-4-4-2 layout matches the ink distribution better |
| MLP 4-3-3-2 with darker/thicker edges and rings | MLP 20.2 → 23.4 | rejected |
| DBP bottom graphs shifted left/up (whole-graph `ox/oy`) | DBP 18.7 → 19.3–19.5 | rejected: candidate graph nodes are in different relative positions; per-node re-measure needed |
| DBP panel border `dashoffset`/`dash`/`sw`/`blur` grid | border 25.83 → 25.59 | rejected: tiny, not applied |
| Font family swap on `Input Graphs` (MV Boli, Segoe Print, Ink Free, Arial, Trebuchet, Verdana, Calibri, Candara, Corbel) | best 34.88 vs Comic Sans MS 33.69 | rejected: Comic Sans MS remains best |
| Crisp/dark `topo2` graph (blur 0.2, dark strokes, sw 1.3) | TL 23.9 → 25.3 | rejected |
| DBP title blur/colour/sw grid | best 41.10 vs current 41.52 | rejected (already near-optimal) |
| MLP edges blur/colour/sw grid | best 28.16 = current | rejected (already optimal) |
| `Input Graphs` blur/colour/sw grid | best 33.69 = current | rejected (already optimal) |

The consistent pattern from round 7 still holds: **the candidate is a strong local optimum for
per-element style**. Round 8's gain came from fixing positions that the ±1 px search could not
reach, not from changing style. The remaining gap is glyph/shape mismatch and the JPEG
thumbnail's own noise floor.

## Residual hotspots (round 8, 16×16 grid)

| Block (x,y) | meanAbs | Main cause |
| --- | --- | --- |
| (96,48) / (96,32) / (112,48) / (112,32) | 47.5 / 45.7 / 40.7 / 40.0 | Green MLP: reference is 4-3-3-2 with dark thick rings/edges; candidate keeps 4-4-4-2 and is too light (ref <100 6.9% vs cand 0.1%) |
| (448,128) / (432,128) / (416,128) | 47.3 / 45.4 / 43.0 | DBP title right half: reference is crisp dark red with a white halo; candidate is blurred and ~6 px narrower |
| (416,112) / (416,96) | 45.3 / 39.1 | DBP legend (`Balance`/`Weaken`/`Boost`): reference icons/text are crisp and dark; candidate is blurred |
| (368,64) | 37.3 | DBP middle-layer prototypes: labels/icons still lighter than reference |
| (304,128) | 38.0 | DBP bottom-left graph: node layout differs from reference |
| (128,176) / (144,176) | 37.9 | BL `Select TopK₁` / `Prototypes` text and TopK box |
| (336,208) | 37.3 | BL cloud / `Mixing Graphs` |
| (240,96) | 38.4 | Purple panel right border + grey block arrow |
| (32,128) | 39.1 | TL `N ×` + `Input Graphs` + smiley |

Sub-region error (Inkscape, round 8): `br_bottom` 19.7 (7.2% of total), `dbp_title` 41.1 (4.8%),
`bl_text` 17.3 (4.8%), `br_boxes` 18.8 (4.5%), `tl_bot` 20.6 (4.4%), `dbp_mid_protos` 23.9
(4.1%), `bl_mix` 18.9 (3.7%), `dbp_bot_graphs` 19.6 (3.6%), `lg_left` 19.2 (3.6%), `lg_right`
18.0 (3.5%), `gnn` 19.4 (3.5%), `mlp_pert` 20.1 (3.5%), `mlp_graph` 28.2 (3.2%), `tl_top` 22.5
(3.1%), `dbp_top_protos` 19.4 (3.1%), `br_title` 20.2 (2.8%), `dbp_legend` 21.9 (2.6%),
`dbp_right` 11.0 (2.2%), `br_heat3` 14.4 (1.9%), `bl_heat1` 15.6 (1.7%), `bl_heat2` 14.6 (1.5%),
`dbp_badges` 18.4 (1.5%), `mlp_title` 17.3 (1.0%).

The SSIM map is lowest in the DBP panel, the green MLP panel and the BR text column, and highest
in the heatmaps. `ssim_soft` is 0.762 (round 7: 0.725), confirming that most of the remaining gap
is edge softness / glyph-shape mismatch rather than missing structure.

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
   Inkscape disagree (round 7: Chrome 17.78 vs Inkscape 17.22). A renderer-side `stdDeviation` that
   is not quantized (or documenting the quantization) would help.
8. **No `smiley` atom** — the two emoji faces are hand-built from `rect`/`path`; a `smiley` icon
   with `mood=happy|grin` would be reusable.
9. **Geometry overlap false positives** — the three numbered badges intentionally overlap panel
   corners (`overlap=3`); the geometry check flags them.
10. **`rect` defaults** — default `rx=8` and default stroke still require explicit `rx=0` /
    `stroke=none` on every rect (canvas `rect_rx=0` helps but the default stroke remains).
11. **No per-element style/position optimizer in the CLI** — round 7's per-element blur/shift/size/
    sw/colour passes were done with throwaway scripts (6–9 whole-image renders per attribute);
    `iterate --propose align` only proposes whole-element shifts from hotspots and does not search
    blur/size/sw/colour. Round 8 showed the built-in align search is also too narrow: round 7's
    ±1 px search left many elements 2–4 px off, and recovering them needed a throwaway ±4 px
    image-based shift estimator plus per-instance macro parameterisation (`proto` `lx/ix/ly/iy`,
    splitting the two-use `topo` macro). A built-in coordinate-descent pass over element
    attributes (and macro-instance parameters) would make this workflow reproducible.
12. **PIL vs ffmpeg WebP decode mismatch** — `verify` compares against the ffmpeg decode of the
    reference while `benchmark.py` uses PIL; the two differ by ~2.2 meanAbs (max 65) on this
    thumbnail. Documenting the decode path (or using the same decoder) would keep tuning and the
    gate aligned.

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
