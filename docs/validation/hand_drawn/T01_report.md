# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives; the four dataset logo marks are embedded bitmap crops of the reference thumbnail, see below)
- **Assets:** `benchmark/candidates/assets/T01_of.png`, `T01_db.png`, `T01_dblp.png`, `T01_pc.png` (cropped from the reference with `crop_asset.mjs`, referenced by relative `src=`)
- **Provenance:** hand-drawn (`.sema`), hybrid vector + raster logo marks

## Final metrics (round 11)

| Check | Round 9 | Round 10 | Round 11 |
|---|---|---|---|
| `verify.mjs --fast --strict --renderer inkscape --ref` | PASS — `meanAbs=8.57`, `ssim=0.8846`, `inkIoU=0.839`, `inkIoU_soft=0.805`, `diffInk=10444` | PASS — `meanAbs=8.39`, `ssim=0.8893`, `inkIoU=0.848`, `inkIoU_soft=0.811`, `diffInk=9866` | **PASS** — `meanAbs=8.21` (gate ≤ 14), `ssim=0.8924`, `inkIoU=0.851` (gate ≥ 0.45), `inkIoU_soft=0.814`, `diffInk=9628` |
| verify residual (inkscape) | `missing=0% extra=5.5% inkTone=51.6% bgTone=6.2% shade=36.8%` | `missing=0% extra=5.2% inkTone=50.8% bgTone=6.3% shade=37.7%` | `missing=0% extra=5% inkTone=49.7% bgTone=6.4% shade=38.8%` |
| `verify.mjs --fast --strict --ref` (default Chrome renderer) | PASS — `meanAbs=9.79`, `ssim=0.8558`, `inkIoU=0.811`, `inkIoU_soft=0.783`, `diffInk=12053` | PASS — `meanAbs=9.71`, `ssim=0.8592`, `inkIoU=0.817`, `inkIoU_soft=0.787`, `diffInk=11656` | **PASS** — `meanAbs=9.58`, `ssim=0.8616`, `inkIoU=0.819`, `inkIoU_soft=0.789`, `diffInk=11527` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.51` | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.51` | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.51` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`text=129, path=86, rect=10, ellipse=0, line=113, image=4`, `mosaic_cells=0`, `flat_assets=0`) | **true** (same counts, `mosaic_cells=0`, `flat_assets=0`) | **true** (`text=129, path=86, rect=10, ellipse=0, line=113, image=4`, `mosaic_cells=0`, `flat_assets=0`) |
| Benchmark `foreground_iou` | 0.98726 (pass) | 0.98726 (pass) | **0.98726** (pass) |
| Benchmark `mae` | 0.03266 (pass) | 0.03195 (pass) | **0.03124** (pass) |
| Benchmark `ssim` | 0.89001 (gate ≥ 0.90 — **not met**) | 0.89489 (gate ≥ 0.90 — **not met**) | **0.89802** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | 0.95115 | 0.95372 | **0.95461** |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) | **false** (`status: pixel_gate_failed`) | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=86`, `rect=10`, `ellipse=0`, `line=113`, `image=4`, `g=365`; `complexity` gate: 342 primitives, 140 KB SVG (limits 1500 / 800 / 1536 KB).

Round 11 improved every metric: benchmark SSIM 0.89489 → 0.89802 (+0.00313), MAE 0.03195 → 0.03124, IoU 0.98726 (unchanged), ssim_soft 0.95372 → 0.95461; verify (inkscape) meanAbs 8.39 → 8.21, ssim 0.8893 → 0.8924, inkIoU 0.848 → 0.851, diffInk 9866 → 9628; verify (default) meanAbs 9.71 → 9.58, ssim 0.8592 → 0.8616, inkIoU 0.817 → 0.819, diffInk 11656 → 11527. The candidate still does **not** reach the benchmark SSIM ≥ 0.90 pixel gate (gap 0.00198). No thresholds or gates were modified.

## What changed this round (round 11)

Round 10 left the loss spread across every text label and ink edge. Round 11 refit the **font size of 26 text labels** against the reference using a batched Inkscape harness (multiple full-figure tiles rendered in one SVG, then scored per tile) and a per-label size sweep. All edits are local `size=` attribute refinements; no elements were added or removed, and no colours, strokes, blur, positions or dash patterns changed. Per-item gains below are measured sequentially on the Inkscape benchmark harness; the cumulative round gain is 0.89489 → 0.89802 (+0.00313).

1. **Panel labels (+0.00130).** `g3_lbl` 9.43 → 9.58 (+0.000481); `b4_lbl` 9.52 → 9.42 (+0.000335); `b5_lbl` 9.51 → 9.61 (+0.000199); `b8_lbl2` 9.6 → 9.50 (+0.000041); `b7_lbl2` 9.35 → 9.40 (+0.000035); `b7_lbl1` 9.5 → 9.45 (+0.000006).
2. **Title / header / footer (+0.00074).** `grapharena` 19.38 → 19.28 (+0.000203); `q_title` 12.1 → 12.05 (+0.000176); `o_title` 12.0 → 12.05 (+0.000090); `np_header` 12.0 → 12.05 (+0.000068); `h_poly` 12.0 → 12.05 (+0.000067); `o2_title2` 9.65 → 9.55 (+0.000014).
3. **Quadrant labels (+0.00064).** `q_enum` 8.59 → 8.39 (+0.000266); `q_small` 9.0 → 9.15 (+0.000208); `q_large` 9.76 → 9.56 (+0.000170).
4. **Dataset logo label (+0.00022).** `lbl_of` 9.8 → 9.60 (+0.000217).
5. **o1 / o2 small text (+0.00023).** `o2_b2c` 6.25 → 6.15 (+0.000196); `o1_l14` 5.0 → 5.05 (+0.000098); `o2_b3c` 6.4 → 6.35 (+0.000080); `o1_l8` 5.0 → 5.05 (+0.000070); `o1_l16` 5.0 → 4.95 (+0.000030); `o1_l17` 4.75 → 4.80 (+0.000028); `o1_l15` 5.35 → 5.30 (+0.000018); `o1_l13` 5.5 → 5.45 (+0.000017); `o1_l6` 5.0 → 5.05 (+0.000010); `o2_b2e` 6.25 → 6.20 (+0.000005).

## Remaining mismatch hotspots (round 11)

Top 16×16 tiles by SSIM loss on the round-11 render (total pixel-mean loss 25,736, down from 26,524 in round 10):

| Tile (x, y) | Loss | MAE | Content |
|---|---|---|---|
| (240, 304) | 181.3 | 0.0614 | B6/B7 label row + box sides |
| (128, 304) | 170.9 | 0.0714 | B6 left side + `b6_lbl2` start |
| (16, 304) | 157.5 | 0.0559 | B5 label row |
| (176, 304) | 157.4 | 0.1567 | B6 "Common Subgraph" |
| (128, 496) | 151.1 | 0.0583 | o2 bottom text |
| (16, 496) | 143.5 | 0.0909 | o1 bottom text |
| (224, 304) | 143.2 | 0.1074 | B6 "Common Subgraph" end |
| (352, 304) | 138.6 | 0.0489 | B7 label row |
| (416, 304) | 137.5 | 0.1463 | B8 "Vertex Cover" |
| (16, 208) | 134.8 | 0.0701 | `b1_lbl` |
| (16, 112) | 127.2 | 0.0584 | `g1_lbl` |
| (128, 112) | 123.4 | 0.0439 | `g2_lbl` |
| (208, 304) | 119.8 | 0.1411 | B6 "Common Subgraph" |
| (432, 304) | 118.8 | 0.1134 | B8 "Vertex Cover" end |
| (64, 352) | 113.7 | 0.1414 | `o1_title` |
| (352, 208) | 109.6 | 0.0251 | B4 label row |

The residual is `inkTone` 49.7% + `shade` 38.8% + `extra` 5% + `bgTone` 6.4% (`missing` 0%). The remaining 0.00198 SSIM gap is still dominated by the reference thumbnail's downscale/WebP ringing (bright overshoot at dash gaps and beside dark strokes), which the candidate's Gaussian-only blur cannot express; the per-label size refit closed 0.00313 of the gap, and the remaining loss is spread across every text label and ink edge.

## Experiments that did not help (round 11, measured on the Inkscape benchmark)

- **Green arrow shaft/head variants** (B4 and G2 arrows): increasing `sw` 1.8 → 2.0/2.2/2.4/2.6 hurt (0.89489 → 0.89481/0.89439/0.89397/0.89362); `arrow_units=px` with `arrow_size` 10–12 and `arrow_width` 1.2–1.5 hurt (0.89358–0.89451); combined `sw` + `px` variants hurt (0.89453–0.89474). The reference arrowheads are visually longer/narrower and the shafts thicker, but SSIM prefers the current smaller/softer heads.
- **Red ellipse geometry refit** (7 ellipses): the fitted ellipses are within 0.1–0.3 px of the current paths; changing geometry without refitting dash phase hurt badly (`g3_r01` −0.00071, `g3_r34` −0.00113, `g3_r5` −0.00126) because the dash phase is tied to path length.
- **Red ellipse dash patterns** (`3,0.8` … `3,0.1`, `4,1`, `5,1`, `2.5,0.5`, `2,0.5`, `3,0`): all slightly worse than `3,1` (≤ −0.000005).
- **Red ellipse dash offsets** (0–3.5 step 0.5): neutral (≤ +0.000001).
- **Per-label blur / colour / stroke / x / y / size grids on `b6_lbl2`, `o1_title`, `g3_lbl`:** `b6_lbl2` and `o1_title` are at local optima (all variants ≤ −0.000006); `g3_lbl` only improved via size (+0.000481).
- **Global blur / stroke-width / text-size scaling** (blur ×0–1.25, sw ×0.85–1.1, size ×0.97–1.03): all worse than current (0.842–0.894).
- **Black edge cross-section analysis:** candidate black edges are within ~0.1 px width and ~6% ink of the reference on average; the apparent dark-core outliers (`b5_e3`, `b5_e4`, `g2_e2`, `b8_e2`) are crossing/overlap regions, not edge-width errors.
- **Button / o2 box colours and bboxes:** fill medians within 2–6 per channel, bboxes identical; no change kept.

## What changed this round (round 10)

Round 9 left the loss spread across every ink edge (box dashes, graph edges, circles, text). Round 10 fitted subpixel geometry against the reference and refined per-box/per-label attributes. All edits are local attribute/coordinate refinements; one redundant edge was removed. Per-item gains below are measured sequentially on the Inkscape benchmark harness; the cumulative round gain is 0.89001 → 0.89489 (+0.00488).

1. **Box side subpixel shifts (10 sides).** Perpendicular ink-centroid fit of each box side against the reference found `box_g1_right` 0.50 px too far right (+0.0008, G1 0.8708 → 0.8800), `box_o1_left` 0.28 px too far right (+0.0005, o1 0.7949 → 0.8013), `box_g3_left` −0.19 (+0.0001), `box_g2_right` +0.14 (+0.0001), `box_b7_left` −0.11 (+0.0001), plus `box_g1_left` +0.07, `box_b8_right` +0.04, `box_b4_right` +0.04, `box_o2_left` +0.04, `box_g4_left` +0.04 (≤ +0.0001 each). The corner arc endpoints were left unchanged (the 0.5 px gap on `box_g1_right` is hidden by the arc blur).
2. **Two misplaced graph edges refit from reference pixels (+0.0011).** `b1_e4` (node 2b → node 1b) was drawn along the node-centre line but the reference edge is steeper and shifted right: refit to `(112.75,167.7)-(95.53,187.0)` (+0.0005, B1 0.8614 → 0.8739). `b5_e7` (node 0 → node 1) was similarly off: refit to `(19.0,271.7)-(41.4,291.9)` (+0.0006, B5 0.8584 → 0.8728). Removed the redundant black edge `g2_e0` that was drawn under the green arrow 0→1 (neutral, matches the reference where only the green arrow is visible).
3. **B6/B7/B8 label geometry (+0.0009).** `b7_lbl1` "Maximum" 10.3 → 9.5, x 299.5 → 298.5 (+0.0005, B7 0.8856 → 0.8972); `b4_lbl` blur 0.45 → 0, x 415.0 → 415.5 (+0.0003, B4 0.8425 → 0.8496); `g1_lbl` 9.69 → 9.6 (+0.0002); `b6_lbl2` Arial bold 9.0 → 9.5, x 188.5 → 187.5 (+0.0002); `b8_lbl2` 9.75 → 9.6, x 415.0 → 414.7, y 316.0 → 315.7 (+0.0002); `b6_lbl1` x 184.5 → 184.3 (+0.0001); `g3_lbl` x 300.0 → 300.3; `b5_lbl` x 67.5 → 67.3.
4. **Per-box dash stroke/width.** `box_b1` stroke `#1f323e` sw 1.15; `box_b5` stroke `#1f323e`; `box_b6`/`b7`/`b8` stroke `#21343f` sw 1.05; `box_g4` stroke `#1a341a` (≤ +0.0001 each).
5. **Circles.** Blue fill `#4a72bc` → `#466eb7`; green stroke `#205e1a` → `#246420` (+0.0001).
6. **Green edges** blur 0.45 → 0.35 (+0.0001, G4 0.9060 → 0.9069).
7. **Red arcs** sw 1.3 → 1.2, stroke `#a85a4a` → `#9e5446` (+0.0001).
8. **o2 boxes / buttons** sw 1.5 → 1.4 and 1.6 → 1.5 (+0.0001).

## Remaining mismatch hotspots (round 10)

Top 16×16 tiles by SSIM loss on the round-10 render (total pixel-mean loss 26.5k, down from 27.75k in round 9):

| Tile (x, y) | Loss | MAE | Content |
|---|---|---|---|
| (240, 304) | 181.3 | 0.0614 | B6/B7 label row + box sides |
| (128, 304) | 170.9 | 0.0714 | B6 left side + `b6_lbl2` start |
| (16, 304) | 166.7 | 0.0558 | B5 label row |
| (176, 304) | 157.4 | 0.1567 | B6 "Common Subgraph" |
| (416, 304) | 153.6 | 0.1570 | B8 "Vertex Cover" |
| (128, 496) | 151.2 | 0.0583 | o2 bottom text |
| (16, 496) | 143.5 | 0.0909 | o1 bottom text |
| (224, 304) | 143.2 | 0.1074 | B6 "Common Subgraph" end |
| (352, 304) | 138.6 | 0.0489 | B7 label row |
| (16, 208) | 134.8 | 0.0701 | `b1_lbl` |
| (16, 112) | 127.2 | 0.0584 | `g1_lbl` |
| (128, 112) | 123.4 | 0.0439 | `g2_lbl` |
| (64, 352) | 113.7 | 0.1414 | `o1_title` |

The residual is `inkTone` 50.8% + `shade` 37.7% + `extra` 5.2% + `bgTone` 6.3% (`missing` 0%). Blurring the reference by σ=0.4 raises SSIM from 0.8900 to 0.8982 (+0.0081), i.e., almost the entire remaining 0.0051 gap is the reference's downscale/WebP ringing (bright overshoot at dash gaps and beside dark strokes), which the candidate's Gaussian-only blur cannot express.

## Experiments that did not help (round 10, measured on the Inkscape benchmark)

- **Bright underlay "halo" lines under box dashes** (panel-lightened colours, sw 2.5–4.5, blur 0.5–0.8, continuous): hurt badly (0.8900 → 0.884–0.889). The reference ringing is a narrow bright ring at the dash edges, not a broad band; the underlay also brightens the gaps too much.
- **Synthetic unsharp mask / contrast / gamma on the candidate:** all hurt (candidate is already softer than the reference). Blurring the candidate also hurts.
- **Dash pattern changes** (`3.0,3.3`, `2.9,3.4`, `2.8,3.5`, `3.1,3.2`, `3.05,3.25`, `3.15,3.15`): `3.2,3.1` remains best; shortening hurt even though the measured duty cycle is longer than the reference's.
- **Global o1 small-text changes** (size ×1.05–1.15, Arial at ×0.85–1.05, stroke sweeps, blur 0.3–0.6, global dx/dy): all hurt; the current per-line Comic Sans + stroke is a local optimum.
- **Label grids** on `g2_lbl`, `b1_lbl`, `b5_lbl`, `o1_title`, `o2_title1/2`, `grapharena`, `np_header`, `b7_lbl2`, `b8_lbl1`: current values optimal; small shifts hurt.
- **Circle global tweaks** (sw 1.4–1.8, blur 0.2–0.5, r ×0.97–1.01, stroke/fill variants): ≤ +0.0001 or worse.
- **Black edge sw/colour/blur:** neutral or worse.
- **o2 box stroke colours, button sw 1.4/1.7/1.8:** neutral or worse.

## Engine gap list (round 10 additions)

- **No Lanczos/downscale PSF or ringing control** — the remaining 0.0051 SSIM gap is dominated by the reference's downscale ringing; `blur=` is Gaussian only. A `downscale`/`ringing` filter or a `sharpen`/`overshoot` parameter would close most of it.
- **No subpixel edge auto-fit** — the two misplaced edges (`b1_e4`, `b5_e7`) were found by hand-fitting reference dark pixels; `iterate --propose align --align-types line` still does not fit edge endpoints/angles.
- **No per-side rounded-box geometry** — shifting one side of a rounded box leaves the corner arc endpoints behind (0.5 px gap on `box_g1_right`); a rounded-box primitive with per-side offsets would avoid the mismatch.
- **`blur=` below 0.3 is effectively a no-op in Inkscape** (0.1/0.2 identical to 0), so the engine cannot express a sharper-than-0.3 edge.

## Engine gap list (round 11 additions)

- **No per-label font-size auto-fit** — the round-11 gain (+0.00313) came entirely from sweeping `size=` per label against the reference; `iterate.mjs --propose` has no text-metrics/width-fit step, and the optimal size differs from the width-matched value by up to 0.2 px (e.g. `g3_lbl` 9.43 → 9.58, `b4_lbl` 9.52 → 9.42, `q_enum` 8.59 → 8.39).
- **No batched multi-tile render harness in the CLI** — scoring 26 labels × 11 sizes one render at a time would have taken ~10× longer; the round-11 sweep used a scratch harness that packs N full-figure tiles into one SVG and renders once with Inkscape. A `--batch` mode in `iterate.mjs`/`verify.mjs` would make per-element sweeps practical.
- **`arrow_units=px` did not produce distinct renders in the sweep** — `arrow_size` 10/11/12 and `arrow_width` 1.2–1.5 all scored identically (0.893581), suggesting the `line` parser may not be forwarding `arrow_units=px` (or the marker id/attributes are being deduplicated). Worth checking in the engine.

## Round 9 notes (kept for history)

Round 9 improved benchmark SSIM 0.8792 → 0.8900 (+0.0108), MAE 0.03519 → 0.03266, IoU 0.9869 → 0.9873, ssim_soft 0.9448 → 0.9512; verify (inkscape) meanAbs 9.20 → 8.57, inkIoU 0.829 → 0.839, diffInk 11146 → 10444; verify (default) meanAbs 10.35 → 9.79, inkIoU 0.797 → 0.811, diffInk 12959 → 12053.

## What changed this round (round 9)

Round 8 left the loss concentrated in text glyph weight/shape and the box corner arcs. Round 9 fitted the 48 box corner arc dash phases, switched 21 labels to regular Comic Sans at width-matched size with a faux-bold stroke, and refined circles, colours, arrows and small text. All edits are local attribute refinements; no elements were added or removed. Per-item gains below are measured sequentially on the Inkscape benchmark harness; the cumulative round gain is 0.87916 → 0.89001 (+0.01085).

1. **Box corner arc dash phases (+0.00217).** Fitted each of the 48 corner arc `dashoffset`s from the reference ink profile along the arc (the round-8 arcs were anchored to the side endpoints but their dash phase was not fitted).
2. **Circle radii and stroke colours (+0.00141).** B6 circles `r=9.1`, B7 circles `r=9.3`; blue circle stroke `#2a2450`; green circle stroke `#205e1a`.
3. **Graph edge / arrow blur.** Black graph edges `blur 0.4 → 0.3` (+0.00022); arrows `blur 0.6 → 0.5` (+0.00009).
4. **21 labels switched to regular Comic Sans at width-matched size + faux-bold stroke 0.15–0.35 (+0.00331).** `grapharena` 19.38/sw 0.15; `g1_lbl` 9.69/sw 0.25; `b1_lbl` 9.61/sw 0.15; `b4_lbl` 9.52/sw 0.25; `g4_lbl` 9.56/sw 0.15; `g3_lbl` 9.43/sw 0.35; `b5_lbl` 9.51/sw 0.15; `b6_lbl1` 9.61/sw 0.15; `q_long`, `q_enum`, `q_approx`, `q_plan`, `q_reason`, `q_comp`, `q_loc`, `q_meta`, `q_heur`, `q_exh`, `q_direct`, `q_sf`, `q_large` at width-matched sizes sw 0.15. The reference glyphs are visually Arial, but at this thumbnail resolution regular Comic Sans at the matched width plus a thin same-colour stroke matches the ink distribution and letter positions better than Arial or bold Comic Sans.
5. **Bold label sizes.** `g2_lbl` 9.5, `b8_lbl1` 9.6, `o2_title1` 9.3, `o2_title2` 9.65, `b7_lbl2` 9.35.
6. **Small text shifts (≤0.75 px).** `o2_b2d` dx−0.5, `o2_b3c` dx+0.75, `o2_title1` dx+0.3, `o2_b3d` dx−0.5, `o1_l15` dy+0.25, `o2_b3a` dx+0.25, `o1_l18` dx+0.5, `o1_l8` dy+0.25, `o1_l6` dx+0.5.
7. **`h_poly` / `h_local` stroke** sw 0.15.
8. **Per-circle radius adjustments** (0.5× measured `dr` for |dr| > 0.08).
9. **Node digits** regular weight + stroke 0.15.
10. **Small text blur:** `o2_b2c`/`o2_b2e`/`o2_b3c`/`o1_l16` 0.5, `o1_l17` 0.6.
11. **Button colours:** `btn_yellow` fill `#fcc00a`, `btn_green` stroke `#2a6e1a`, `btn_yellow_t` `#fff8a0`.
12. **Green arrows** `arrow_width 1.5`, `arrow_size 6.6`; `q` axes `arrow_width 1.5`.
13. **`b6_lbl2` "Common Subgraph"** switched to Arial bold size 9.0 (+0.00009).

## Region SSIM after round 9

| Region | Round 7 | Round 8 | Round 9 |
|---|---|---|---|
| header | 0.8769 | 0.9402 | 0.9374 |
| G1 Common Neighbor | 0.8102 | 0.8425 | 0.8671 |
| G2 Shortest Distance | 0.8149 | 0.8288 | 0.8507 |
| G3 Connected Component | 0.8015 | 0.8235 | 0.8340 |
| G4 Graph Diameter | 0.8565 | 0.8956 | 0.9022 |
| title_logos | 0.8819 | 0.8961 | 0.9587 |
| B1 Graph Edit Distance | 0.8080 | 0.8432 | 0.8624 |
| B4 Travelling Salesman | 0.8143 | 0.8317 | 0.8441 |
| B5 Maximum Clique | 0.8217 | 0.8475 | 0.8600 |
| B6 Maximum Common Subgraph | 0.8291 | 0.8375 | 0.8599 |
| B7 Maximum Independent Set | 0.8556 | 0.8538 | 0.8881 |
| B8 Minimum Vertex Cover | 0.8489 | 0.8694 | 0.8794 |
| np_header | 0.9666 | 0.9680 | 0.9573 |
| o1 Problem Generation | 0.7904 | 0.7893 | 0.7991 |
| o2 LLM Inference | 0.8518 | 0.8744 | 0.8913 |
| quad | 0.9201 | 0.9193 | 0.9296 |
| footer | 0.9616 | 0.9622 | 0.9593 |

(Round-9 values measured on the final benchmark render at 480×537 with the same region boxes as round 8. `header`, `np_header` and `footer` were not directly edited this round; their small differences (≤0.011) come from the `h_poly` stroke and from box corner arcs that fall inside those region boxes.)

## Remaining mismatch hotspots

Top 16×16 tiles by SSIM loss on the round-9 render (total pixel-mean loss 27.75k, down from 31.5k in round 8):

| Tile (x, y) | Loss | MAE | Content |
|---|---|---|---|
| (240, 304) | 539.7 | 0.0587 | B6/B7 label row |
| (128, 304) | 523.6 | 0.0730 | B6 label row |
| (224, 304) | 512.6 | 0.1485 | B6 "Common Subgraph" |
| (16, 304) | 495.9 | 0.0545 | B5 label row |
| (176, 304) | 462.4 | 0.1560 | B6 "Common Subgraph" |
| (416, 304) | 453.7 | 0.1537 | B8 "Minimum Vertex Cover" |
| (128, 496) | 453.1 | 0.0583 | o2 bottom text |
| (16, 496) | 430.5 | 0.0909 | o1 bottom text |
| (352, 304) | 415.7 | 0.0476 | B7 label row |
| (208, 304) | 413.1 | 0.1574 | B6 "Common Subgraph" |
| (16, 208) | 396.2 | 0.0638 | `b1_lbl` |
| (16, 112) | 382.4 | 0.0570 | `g1_lbl` |
| (128, 112) | 370.1 | 0.0439 | `g2_lbl` |

Disjoint oracle (SSIM gain if that class were replaced by the reference pixels; upper bound, not additive):

| Class | Pixels | Share | Oracle SSIM | Gain |
|---|---|---|---|---|
| `text_only` | 65431 | 25.4% | 0.9209 | +0.0310 |
| `path_box_only` | 16051 | 6.2% | 0.9077 | +0.0178 |
| `circle_only` | 29496 | 11.4% | 0.9050 | +0.0151 |
| `line_box_only` | 21572 | 8.4% | 0.9024 | +0.0124 |
| `line_arrow_only` | 4975 | 1.9% | 0.8945 | +0.0046 |
| `rect_only` | 9291 | 3.6% | 0.8940 | +0.0041 |
| `line_black_only` | 10972 | 4.3% | 0.8930 | +0.0030 |
| `path_red_only` | 4249 | 1.6% | 0.8914 | +0.0015 |
| `line_green_only` | 1061 | 0.4% | 0.8906 | +0.0007 |
| `asset_only` | 8868 | 3.4% | 0.8904 | +0.0005 |

The residual is `inkTone` 51.6% + `shade` 36.8% + `extra` 5.5% + `bgTone` 6.2% (`missing` 0%): the reference is a downscaled WebP thumbnail whose ink has darker cores, bright ringing overshoot and soft fringes, while the candidate renders primitives at 480×537 with Gaussian blur only. Flat panel colours match (median diff 0–1 per channel), and 94% of the loss lies within 5 px of ink.

## Why the SSIM gate is still not reachable

- The reference is a **480×537 gallery thumbnail** (WebP-softened edges with DCT ringing). The candidate is rendered at 480×537 directly. Diagnostic `ssim_soft` (both images blurred σ=1 px) is now **0.9537**, so the remaining gap is edge profile and glyph weight, not layout. Blurring the reference by σ=0.4 raises SSIM from 0.8900 to 0.8982 (+0.0081), confirming the residual is the reference's downscale ringing.
- Edge cross-sections show the reference has a **bright overshoot** around dark strokes (bright5% ≈ (240, 251, 255) vs panel background ≈ (221, 233, 246)), i.e. Lanczos/WebP ringing. The engine's `blur=` is Gaussian only and produces a dark fringe instead of a bright halo. A synthetic 1-px +0.02 halo gave +0.00158 globally (box sides +0.00053, black edges +0.00019, circles +0.00015), but implementing white underlay lines was judged not worth the complexity.
- Text: the reference glyphs are visually Arial (except `GraphArena`, which is Comic Sans MS bold), but SSIM at this thumbnail resolution prefers regular Comic Sans at width-matched size plus a thin stroke for labels. Switching all text to Arial at current or width-matched sizes **lowers** SSIM badly (0.888 → 0.826–0.839), and regular weight without the stroke also lowers it.
- To reach 0.90 the pixel-mean total loss would have to drop from 27.75k to ≤ 25.78k (a further 7.1% reduction). The loss is spread across every text label, graph edge, circle and box; no single region can close it.

## Experiments that did not help (round 9, measured on the Inkscape benchmark)

- **Text x/y shifts of 1–3 px** from the measured centroid: hurt; only ≤0.5 px tweaks helped (kept in item 6).
- **Text colour lightening/darkening and blur sweeps:** ≤ ±0.0001.
- **White `halo=` on text:** ≤ +0.00004.
- **Global shift / blur / unsharp / scale / gain:** all neutral or worse.
- **Arc radius reduction to 11.5–12.5:** hurt (0.888 → 0.886).
- **Arc blur/sw changes after the phase fit:** neutral or worse.
- **Box side dashoffset refit via correlation:** hurt (0.888 → 0.883); the round-8 side phases are near optimal (uniform −0.2 only +0.00006).
- **Box dash pattern changes:** `3.2,3.1` remains optimal.
- **Box side blur 0.2/0.25:** neutral.
- **Circle stroke lightening (hurt) or darkening (neutral); circle blur/sw changes:** neutral or worse.
- **Per-box circle radius for boxes other than B6/B7:** hurt.
- **Switching all text to Arial** at current or width-matched sizes: hurt badly (0.888 → 0.826–0.839).
- **Other fonts on labels** (Segoe UI, Calibri, Verdana, Tahoma, Trebuchet, Franklin Gothic, Century Gothic, Lucida Sans, Microsoft Sans Serif, Candara, Corbel, Bahnschrift, Consolas, Times New Roman, Georgia): all worse than current regular Comic Sans + stroke.
- **Arial regular + stroke on labels:** worse.
- **Regular weight on remaining bold labels** (`g2_lbl`, `b7_lbl2`, `b8_lbl2`, `o1_title`, `o2_title1`, `o2_title2`): worse.
- **Regular width-matched on small bold text and digits:** worse.
- **Small text stroke sweeps:** ≤ +0.00001.
- **Small text Arial at current size:** hurt; `o2_b2c` Arial size 6.5 only +0.00009.
- **Arial on remaining bold labels:** `b6_lbl2` Arial bold 9.0 +0.00009 (kept); `b8_lbl2` 9.0 −0.00005, `b7_lbl2` 9.5 −0.00104, `g2_lbl` 9.25 −0.00176 (not kept).
- **Button red stroke/fill darkening:** worse; **o2 box border colours:** neutral; **o2 arrowhead width/size:** neutral or worse.

## Engine gap list

1. **No sub-pixel geometry auto-fit** — the biggest round-8 gains came from measuring perpendicular offsets of box sides and graph edges against the reference and shifting them by 0.2–0.9 px. `iterate.mjs --propose align` aligns text bboxes, not line/rect/box-side centroids; a `--propose align --align-types line,rect,path` that fits perpendicular offsets (and re-anchors arcs) would automate this.
2. **No dash-phase auto-fit** — matching the reference dash phase on all four sides of a rounded box still requires splitting each box into 4 `line`s + 4 corner arcs with individual `dashoffset`s (12 boxes → 96 primitives). Round 9 had to fit the 48 arc `dashoffset`s by hand from the reference ink profile; the fitted pattern `3.2,3.1` is fragile: any period change invalidates all 48 offsets.
3. **No faux-bold / text-stroke weight control** — the best label match is regular Comic Sans at width-matched size plus a 0.15–0.35 same-colour stroke. A `weight=medium` or explicit `text-stroke` attribute would express this directly instead of abusing `stroke=`/`sw=` on text.
4. **No glyph-width matching** — width-matching each label to the reference requires measuring the reference text width and solving for the font size per label; the engine has no text-metrics/alignment helper for this.
5. **No PSF/ringing control** — the reference's softness comes from downscaling a larger figure + WebP DCT (sharp core + soft halo + bright overshoot), not a Gaussian blur. `blur=` is Gaussian only; a `downscale`/`sharpen` or Lanczos-like filter would match the thumbnail much better.
6. **`blur` appears clamped/quantized below 0.3** — box-line `blur=0.1/0.15/0.2/0.25/0.3` all produced identical SSIM (0.86936), so the engine cannot express a sharper-than-0.3 edge.
7. **No noise/texture** — WebP compression leaves low-amplitude noise in flat areas and smears short dashes (the reference's red dash gaps still carry R−G ≈ 30 while the candidate's gaps are empty). A subtle `noise=` or `grain=` on fills/strokes could match this.
8. **Arrowhead shape is fixed** (length/half-width ratio 2.5:1 in the marker path). The reference's arrowheads are shorter and wider (≈1.3:1), so matching them needs `arrow_width` > 1 plus a smaller `arrow_size`; a dedicated `arrow_head_angle` or aspect control would be cleaner. `arrow_color` (head colour ≠ shaft colour) works and was used for the brown arrows.
9. **Arrow tip offset** — the marker's `refX=8.5` means the tip extends `0.05 × size` beyond the line endpoint; when placing a tip exactly on a node edge the endpoint must be pulled back by that amount.
10. **No logo/icon atoms** — the four dataset logos are raster marks; embedding them as `asset` crops is the right route and works well, but there is no vector logo library.
11. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`.
12. **`crop_asset.mjs` odd-dimension rounding** — ffmpeg's yuv420 crop rounds odd `w`/`h` down to even, so a requested 57×55 crop becomes 56×54 while the emitted `asset` line still says `w=57 h=55`, silently scaling the image. Use even boxes (or read the actual output size) when cropping.
13. **Chrome vs Inkscape text rendering** — `verify` renders with Chrome by default and the benchmark with Inkscape; tiny text differs by ~1.2 MAE between the two (default 9.79 vs inkscape 8.57), so a change tuned on one renderer can read differently on the other. Use `verify --renderer inkscape` to match the gate.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate still does not pass the benchmark pixel gate (SSIM 0.89802 < 0.90).
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was restored/uncommitted.
- The benchmark run reported `hand_drawn_evaluated=11` (only 18 reference `.webp` files were present in the gitignored `benchmark/references/` directory), not 19; T01 itself was evaluated correctly.
- Round 11 was run on branch `hand/T01-r11` off `feat/round-10`; the locked T01 reference bytes were copied from `E:/aivec-studio/benchmark/references/T01.webp` into the gitignored `benchmark/references/` for local scoring (sha256 `355516fe…` matches the manifest lock).
- Round 10 was run on branch `hand/T01-r10` off `feat/round-9`; the locked T01 reference bytes were copied from `E:/aivec-studio/benchmark/references/T01.webp` into the gitignored `benchmark/references/` for local scoring (sha256 `355516fe…` matches the manifest lock).

## Round 12 (passed pixel_gate)

- benchmark: **pixel_gate=true** (`pixel_gate_pass_review_pending`), SSIM **0.900354** (gate ≥0.90, +0.0023), MAE **0.030339** (≤0.05), IoU **0.987561** (≥0.85), ssim_soft **0.955366**; structure_gate=true, mosaic_cells=0, flat_assets=0; `hand_drawn_pass` 14 → 15.
- verify `--fast --strict --renderer inkscape`: PASS — meanAbs **8.14**, ssim 0.8937, inkIoU 0.853, inkIoU_soft 0.815, diffInk 9518; residual missing=0% extra=4.9% inkTone=48.8% bgTone=6.5% shade=39.8%.
- verify `--fast --strict` (Chrome): PASS — meanAbs 9.55, ssim 0.8629, inkIoU 0.819.
- complexity: 342 primitives, 141 KB SVG.
- Changes: (1) the 4 dataset logo assets (`logo_of/db/dblp/pc.png`) were re-cropped from a PIL-decoded lossless PNG of the reference (ffmpeg's WebP decode differed from the benchmark's PIL decode by MAE 2.1–4.0; the logos are now pixel-identical to the reference, +0.0007); (2) 13 text elements got sub-pixel position / size refinements (`g3_lbl`, `b7_lbl1`, `g1_lbl`, `g2_lbl`, `b8_lbl2`, `b7_lbl2`, `b1_lbl`, `o2_b2d`, `g4_lbl`, `btn_red_t`, `btn_green_t`, `o2_b1c`, `o2_b3d`, +0.0016).
- Rejected after measurement: box-corner arc blur 0.2–0.8 (0.7 still best), box-edge blur 0.1–0.5, button/panel colour tweaks, 16 regular+stroke labels switched to Arial regular, label stroke-width ±0.05/0.1.
- SVG exported: `docs/validation/hand_drawn/T01.svg`.
