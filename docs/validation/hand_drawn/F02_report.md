# F02 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F02_hand.sema`
Reference: `benchmark/references/F02.webp` (480×266, gallery thumbnail)
Canvas: `w=480 h=266 bg=#ffffff font=arial`
Exported SVG: `docs/validation/hand_drawn/F02.svg` (129 KB)

## Final metrics (round 12)

| Check | Round 11 | Round 12 | Gate | Status |
| --- | --- | --- | --- | --- |
| `verify --fast --strict --renderer inkscape` | `meanAbs=15.22`, `ssim=0.6167`, `inkIoU=0.613`, `inkIoU_soft=0.61` | **`meanAbs=13.96`, `ssim=0.6553`, `inkIoU=0.644`, `inkIoU_soft=0.64`, `diffInk=14625`** | meanAbs ≤ 14, inkIoU ≥ 0.45 | **PASS** |
| `verify --fast --strict` (Chrome, default renderer) | `meanAbs=16.11`, `ssim=0.5997`, `inkIoU=0.594` | **`meanAbs=14.97`, `ssim=0.6362`, `inkIoU=0.619`, `inkIoU_soft=0.618`, `diffInk=15454`** | meanAbs ≤ 14, inkIoU ≥ 0.45 | FAIL (renderer gap 1.01) |
| Benchmark SSIM | 0.6267 | **0.6659** | ≥ 0.90 | FAIL |
| Benchmark `ssim_soft` (diagnostic) | 0.7982 | **0.8274** | — | — |
| Benchmark foreground IoU | 0.7692 | **0.7767** | ≥ 0.85 | FAIL |
| Benchmark MAE | 0.0580 | **0.0531** | ≤ 0.05 | FAIL (by 0.0031) |
| Structure gate | True (`text=71`, `path=63`, `rect=401`, `ellipse=29`, `polygon=24`, `line=105`, `image=0`) | **True** (same counts) | text ≥ 3, geom ≥ 10, `mosaic_cells` ≤ 400 | **PASS** |
| `mosaic_cells` / `mosaic_suspect` | 88 / False | **88 / False** | ≤ 400 | **PASS** |
| `flat_assets` | 0 | **0** | diagnostic | — |
| `pixel_gate` | False | **False** (`pixel_gate_failed`) | — | — |

`verify` residual decomposition (Inkscape): `missingInk=10.4%`, `extraInk=7.5%`, `inkTone=42.8%`,
`backgroundTone=12.7%`, `shade=26.6%`; `diffInk=14625`. Chrome: `missingInk=15.9%`, `extraInk=7%`,
`inkTone=41.7%`, `backgroundTone=11.4%`, `shade=24%`; `diffInk=15454`.
Complexity: `primitives=693` (`rect=401`, `line=105`, `text=71`, `path=63`, `ellipse=29`,
`polygon=24`), `svg=126KB` (limits 1500 / 800 / 1536KB).
Geometry: `overlap=2 crossings=0 labels=0/0 contrast=1.87` (the two overlaps are the known
numbered-badge-on-panel-corner false positives; advisory alignment/hierarchy/palette/colorblind).

**Honest verdict: round 12 pushes F02 over the `verify --fast --strict --renderer inkscape` gate
(15.22 → 13.96, −1.26 meanAbs; SSIM 0.6167 → 0.6553; inkIoU 0.613 → 0.644) and raises the
benchmark metrics (SSIM 0.6267 → 0.6659, MAE 0.0580 → 0.0531, IoU 0.7692 → 0.7767, `ssim_soft`
0.7982 → 0.8274) while keeping the structure gate green (`mosaic_cells=88`, `flat_assets=0`,
`image=0`). The default Chrome `verify` is still 0.97 above the gate (14.97) because of the known
Chrome/Skia blur-σ quantization gap (Inkscape 13.96 vs Chrome 14.97 = 1.01), and the benchmark
`pixel_gate` still fails (SSIM 0.666 vs 0.90, IoU 0.777 vs 0.85, MAE 0.0531 vs 0.05).**

## What changed in round 12

Round 12 was a **per-element coordinate-descent pass** over blur, text size/`scale_x`, and
position, plus a handful of measured positional fixes. No structural redraw was kept: every
structural candidate (MLP topology, DBP ovals/icons, LGE box borders, TopK boxes, macro
positions, fonts) was measured worse than the round-11 candidate. All gains below are measured
with the Inkscape fast evaluator (identical to `verify --renderer inkscape` to 0.01); each sweep
was applied only where the whole-image `meanAbs` improved.

| Step | Change | Inkscape meanAbs | Gain |
| --- | --- | --- | --- |
| 0 | Round-11 baseline | 15.22 | — |
| 1 | Text `blur` sweep (38 text lines) | 15.05 | −0.17 |
| 2 | Non-text top-level `blur` sweep (64 elements) | 14.92 | −0.14 |
| 3 | Positional fixes: `2N × TopK₁ / K = 6` y 189→193; GP arrowhead dx −4; DBP p4 squares sy 53.5→55; LGE `+` y 103→112; BR formula x shifts; DBP p1 squares sdx −6 | 14.85 | −0.07 |
| 4 | Text `size` × `scale_x` sweep (48 lines) | 14.63 | −0.22 |
| 5 | Macro-def `blur` sweep (80 lines; proto icon bars 0.352→0.9/1.2/1.2 alone −0.06) | 14.45 | −0.18 |
| 6 | Text position sweep (24 lines) | 14.34 | −0.12 |
| 7 | Text `blur` pass 2 (18 lines) | 14.29 | −0.05 |
| 8 | Non-text position sweep (64 elements; mostly BR formula icons) | 14.11 | −0.18 |
| 9 | Text position pass 2 (6 lines) | 14.09 | −0.02 |
| 10 | Non-text position pass 2 (29 elements) | 14.05 | −0.04 |
| 11 | Text `size`/`scale_x` pass 2 (34 lines) | 13.96 | −0.09 |
| 12 | Macro-def `blur` pass 2 (2 lines) | 13.96 | −0.00 |

Notable individual wins: the proto icon bars (macro L236–238) were too sharp/solid; blurring
them 0.352 → 0.9/1.2/1.2 gained −0.06 across the 8 DBP ovals. The BR formula icon rects/polys
(L471–508) were 1–2 px off; shifting them gained −0.19 in total. The `2N × TopK₁ / K = 6` line
(L463) was ~4 px too high; moving it to y=193 gained −0.02. The GP arrowhead (L310) was ~4 px
too far right; shifting it left gained −0.015.

### What was tried and rejected in round 12 (all measured, all rolled back)

| Experiment | Result | Verdict |
| --- | --- | --- |
| MLP: full 27-edge bipartite, edge colour/sw/blur, node r 3.3–4.2, node stroke/sw (192 + 84 variants) | local 27.64–29.2 vs 27.72; whole ≥ 15.219 | rejected: current 21-edge 4-3-3-2 is the local optimum |
| DBP layer outlines: blur 0.3–1.0, sw 0.6–1.2, colour, dash (128 variants) | best +0.004 | rejected: faint blurred outline is optimal |
| DBP proto ovals: enlarge/reposition p1–p8, darker dashed outline, lower opacity (34 variants) | +0.11 to +0.33 | rejected: current macro/geometry is the local optimum |
| TopK1 box/text: size 5.832–7.5, scale_x 0.85–1.05, blur 0.15–0.45, stroke, box border (72 variants) | +0.003 to +0.015 | rejected |
| DBP layer 1: 3 icons in p6, move p7/p8 (42 variants) | +0.003 to +0.014 | rejected |
| LGE inner box borders/width: w 68–75, blur 0.3–0.7, stroke, sw (72 variants) | best −0.002 (w=68, blur 0.7) | rejected: negligible |
| Macro instance positions: ox/oy ±1.5 for 8 graph instances (384 variants) | all +0.002 to +0.042 | rejected |
| DBP title font: 12 fonts × size × scale_x (192 variants) | Comic Sans MS best; Arial +0.32 | rejected: Comic Sans MS is the right font |
| Global stroke/fill colour scaling ×0.8–1.1 (22 variants) | best −0.005 | rejected: per-element tuning supersedes |
| Global blur ×0.85–1.1 | ×1.05 −0.005 | rejected: per-element blur supersedes |
| BR formula global size ×1.05–1.25 | all worse | rejected; individual x shifts kept |
| LGE `+`, pill, GNN `H`, `Input Graphs`, `{V,E,A,X}`, `Salient Attention`, DBP title y shifts | mostly neutral/worse | only pill blur and LGE `+` y kept |

The consistent pattern from rounds 7–11 still holds: **the candidate is a strong local optimum
for per-element style and position**. Round 12's −1.26 came from sweeping the existing
per-element `blur`/`size`/`scale_x`/position attributes across the whole image (text, non-text,
and macro-def lines), not from darkening, sharpening or redrawing elements.

## Residual hotspots (round 12, 16×16 grid)

| Block (x,y) | meanAbs | Main cause |
| --- | --- | --- |
| (96–128, 32–48) | 33–41 | Green MLP: 21-edge pruned topology is the best found; full bipartite overshoots |
| (336–368, 64) | 27–34 | DBP layer 1 ovals/icons: reference yellow oval has 3 icons; adding them overshoots |
| (112, 112) | 34.9 | LGE left graph (topoL): edge/node layout differs |
| (320–336, 96) | 28–32 | DBP bottom graphs (topoDL/topoDR): node/edge layout differs |
| (128–144, 176) | 23–31 | `Select TopK₁ Prototypes`: reference text is bigger/darker; enlarging overshoots |
| (320–352, 208) | 24–27 | BR answer box 2 + rotated `K × Prototypes` |
| (272–320, 240) | 20–28 | BR bottom formula: glyph widths/spacing still differ |
| (32–64, 128) | 27–28 | TL titles / `Input Graphs`: glyph shapes differ |
| (400–416, 16) | 17–22 | DBP layer 2 ovals/icons |
| (416, 48) | 21.0 | DBP curved arrows |
| (272–288, 16) | 22–24 | GNN title / recycle icon |
| (400–416, 128) | 26–27 | DBP title glyphs |
| (368, 112) | 24.7 | DBP bottom right graph |
| (160, 32) | 20.6 | GP perturbation graph |

The SSIM map is lowest in the DBP panel, the green MLP panel and the BR text column, and highest
in the heatmaps. `ssim_soft` is 0.827 (round 11: 0.798), confirming that most of the remaining
gap is edge softness / glyph-shape mismatch rather than missing structure. The residual
decomposition is now `missingInk=1.46`, `extraInk=1.05`, `toneInInk=5.98`, `backgroundTone=1.77`,
`shade=3.72` (sum 13.98); the σ=0.8 Gaussian floor is ~9.9–10.6, so the candidate is within
~3.4–4.1 meanAbs of that floor.

## What changed in round 11 (history)

Local precision pass: DBP legend icons redrawn, MLP style re-fit, five big gray block arrows
redrawn from exact outlines, BL arrowhead1 redrawn, heatmap ramps/values refit, purple-panel
glows moved down, DBP title re-fit, topoL/topoG macros, recycle icon redrawn, global
line/path/poly blur ×1.15. verify 15.64 → 15.22 (Inkscape), benchmark SSIM 0.6139 → 0.6267.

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
   heatmaps (278 cells) are excluded, but the remaining small `rect`s still count (round 12: 88).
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
   glyph mismatch (sharpening any label in round 11 made meanAbs worse). Round 12's font test on
   the DBP title confirmed Comic Sans MS beats Arial/Liberation/DejaVu/Verdana/Tahoma/Trebuchet/
   Segoe/Calibri/Noto by 0.32+ meanAbs.
9. **Chrome/Skia blur σ quantization** — `blur=0.4..0.75` all render at σ≈0.5, while `blur=0.8`
   jumps to σ≈1.0; Chrome and Inkscape disagree by ~1.0 meanAbs on F02 (round 12: Chrome 14.97 vs
   Inkscape 13.96). A renderer-side `stdDeviation` that is not quantized would help; the verify
   gate is currently only met with `--renderer inkscape`.
10. **No `smiley` atom** — the two emoji faces are hand-built from `rect`/`path`; a `smiley` icon
    with `mood=happy|grin` would be reusable.
11. **Geometry overlap false positives** — the three numbered badges intentionally overlap panel
    corners (`overlap=2`); the geometry check flags them.
12. **`rect` defaults** — default `rx=8` and default stroke still require explicit `rx=0` /
    `stroke=none` on every rect (canvas `rect_rx=0` helps but the default stroke remains).
13. **No per-element style/position optimizer in the CLI** — rounds 7–12's per-element
    blur/size/scale_x/position passes were done with throwaway Python scripts (~10k whole-image
    renders in round 12 alone); `iterate --propose align` only proposes whole-element shifts from
    hotspots and does not search blur/size/sw/colour. A built-in coordinate-descent pass over
    element attributes (and macro-instance parameters) would make this workflow reproducible.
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
18. **Windows multiprocessing pitfall in the tuning scripts** — the fast evaluator's `Pool` spawns
    workers that re-import the main module; scripts must guard with `if __name__ == '__main__':`
    or they fork-bomb. A reusable `iterate --sweep` would avoid this.

## Deviations from the brief

- The three heatmaps are `heatmap` primitives (not embedded bitmaps); no region is a bitmap
  (`image=0`, `flat_assets=0`).
- `blur` is applied per element (0–1.3) to match the JPEG-soft reference; per-element values were
  chosen by local meanAbs, not a single global value. Round 12's per-element blur changes were
  kept only where whole-image `meanAbs` improved (the brief's explicit exception for measured
  per-element blur gains).
- Font is `Comic Sans MS` (element-level `font=`) with `scale_x` compression; canvas remains
  `font=arial` as required.
- The SVG was exported because the `verify --fast --strict --renderer inkscape` gate is met; the
  default Chrome `verify` and the benchmark `pixel_gate` are still failing.

## Reproduce

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/F02_hand.sema \
  --ref benchmark/references/F02.webp --outdir .tmp_verify --fast --strict --renderer inkscape
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/F02_hand.sema \
  --ref benchmark/references/F02.webp --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
node bin/semagram.mjs benchmark/candidates/F02_hand.sema -o docs/validation/hand_drawn/F02.svg
```
