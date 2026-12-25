# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives; the four dataset logo marks are embedded bitmap crops of the reference thumbnail, see below)
- **Assets:** `benchmark/candidates/assets/T01_of.png`, `T01_db.png`, `T01_dblp.png`, `T01_pc.png` (cropped from the reference with `crop_asset.mjs`, referenced by relative `src=`)
- **Provenance:** hand-drawn (`.sema`), hybrid vector + raster logo marks

## Final metrics (round 7)

| Check | Result |
|---|---|
| `verify.mjs --fast --strict --renderer inkscape --ref` | **PASS** — `meanAbs=10.11` (gate ≤ 14), `inkIoU=0.795` (gate ≥ 0.45), `inkIoU_soft=0.772`, `diffInk=13686`, `ssim=0.8543` (verify's own decode) |
| verify residual | `missing=0% extra=7.5% inkTone=56.9% bgTone=6.4% shade=29.2%` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`text=129, path=83, rect=10, ellipse=0, line=114, image=4`, `mosaic_cells=0`, `flat_assets=0`) |
| Benchmark `foreground_iou` | **0.9855** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.03869** (gate ≤ 0.05 — pass) |
| Benchmark `ssim` | **0.8597** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | **0.9419** |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=83`, `rect=10`, `ellipse=0`, `line=114`, `image=4`, `g=366`.

Round 7 improved the candidate on every metric: verify meanAbs 11.53 → 10.11, inkIoU 0.757 → 0.795; benchmark SSIM 0.8541 → 0.8597 (+0.0056), MAE 0.03941 → 0.03869, IoU 0.9855 (unchanged), ssim_soft 0.9399 → 0.9419. The candidate still does **not** reach the benchmark SSIM ≥ 0.90 pixel gate. No thresholds or gates were modified.

## What changed this round (round 7)

1. **Red dashed ellipses: geometry re-fitted by coordinate descent against whole-image SSIM (biggest win).** The seven red ellipses (`g1_r0/r1`, `g2_r0/r5`, `g3_r01/r34/r5`) were fitted by a per-ellipse coordinate descent on `cx/cy/rx/ry` (±0.25/±0.5 px steps, 3 passes, keeping only moves that raised the region SSIM). Because the red ellipses are thin dashed lines, a 0.25–0.5 px shift changes the dash overlap strongly:
   - `g3_r01` (22.1×35.0 → 22.1×34.5, cy +0.5), `g3_r34` (13.7×31.4 → 13.45×30.9, cy −0.5), `g3_r5` (13.5×13.5 → 13.0×13.5, cx +0.25), `g1_r0` (cy −0.25, ry −0.25), `g1_r1` (rx −0.25, cy +0.25), `g2_r0` (cx −0.25, cy +0.5), `g2_r5` (rx +0.25, cy +0.25).
   - Also `sw 1.2 → 1.3` and stroke `#b06a58 → #a85a4a` (slightly darker/more saturated red, closer to the reference's red pixel distribution).
   - Gain: G3 0.7420 → 0.8029 (+0.061), G1 0.8042 → 0.8151 (+0.011), G2 0.8054 → 0.8160 (+0.011); overall +0.0035.
2. **Dashed-box dash phases re-fitted (G3 and B8).** A full sweep of all 48 box-side `dashoffset`s (0–6 in 0.5 steps, per-side best) found four sides whose phase was off: `box_g3_left` 4.75 → 3.5, `box_g3_right` 1.75 → 0.5, `box_b8_left` 5.25 → 4.5, `box_b8_right` 3.0 → 2.0. The other 44 sides were already at their optimum. Gain: G3 0.7884 → 0.8029 (+0.0145), B8 0.8385 → 0.8484 (+0.010), overall +0.0012.
3. **o2 box3 left border 1 px shift.** The reference's third LLM box left border is at x≈131.0 while the candidate's was at x≈130.0 (the right border already matched). `o2_box3 x 130.4 → 131.1`. Gain: o2 0.8435 → 0.8506 (+0.0071), overall +0.0009.
4. **B6/B7/B8 labels: removed the same-colour text stroke** (`stroke=#0f1924 sw=0.05`). These three labels were 20–60% heavier than the reference in dark-pixel count; stripping the stroke brought B6 0.8242 → 0.8250, B7 0.8575 → 0.8579, B8 0.8380 → 0.8385, MAE 0.03941 → 0.03934.
5. **`LLM Inference` title size 9.0 → 9.5** (o2 0.8435 → 0.8455, +0.0002 overall).
6. **Blur class tuning:** titles (`o1_title`, `o2_title*`, `grapharena`, `np_header`, `o_title`, `h_*`) blur 0.4 → 0.3; arrows (`g*_a*`, `b4_a*`, `o2_a*`, `o2_arr*`, `h_*_arrow`, `q_*axis`) blur 0.45 → 0.6. Gain ≈ +0.0004 (B4 0.8122 → 0.8153, G2 0.8054 → 0.8062, quad 0.9188 → 0.9197).

## Region SSIM after round 7

| Region | Round 6 | Round 7 |
|---|---|---|
| header | 0.8798 | 0.8865 |
| G1 Common Neighbor | 0.8042 | 0.8151 |
| G2 Shortest Distance | 0.8054 | 0.8160 |
| G3 Connected Component | 0.7420 | 0.8029 |
| G4 Graph Diameter | 0.8544 | 0.8544 |
| title_logos | 0.9494 | 0.9498 |
| B1 Graph Edit Distance | 0.8116 | 0.8116 |
| B4 Travelling Salesman | 0.8122 | 0.8153 |
| B5 Maximum Clique | 0.8287 | 0.8287 |
| B6 Maximum Common Subgraph | 0.8242 | 0.8250 |
| B7 Maximum Independent Set | 0.8575 | 0.8579 |
| B8 Minimum Vertex Cover | 0.8380 | 0.8484 |
| np_header | 0.9568 | 0.9610 |
| o1 Problem Generation | 0.7900 | 0.7899 |
| o2 LLM Inference | 0.8435 | 0.8525 |
| quad | 0.9188 | 0.9197 |
| footer | 0.9625 | 0.9616 |

## Remaining mismatch hotspots

| Region | SSIM (map) | Main cause |
|---|---|---|
| o1 Problem Generation | 0.790 | 19 lines of ~5 px text; reference glyphs are softer/blurrier than Comic Sans MS at 5 px; candidate dark-pixel count is 20–50% higher per line (stroke + blur), but removing the stroke or blurring more lowers SSIM |
| B1 / B4 / B5 / B6 / B8 | 0.812–0.848 | 1–2 px edge/outline differences, label glyph weight, node digit weight |
| G1 / G2 | 0.815–0.816 | Diagonal edge antialiasing, node outline/digit weight, red ellipse dash softness |
| G3 | 0.803 | Red dashed ellipses (reference red is smeared over ~1.7× more pixels with gaps still reddish; candidate gaps are empty), node 1 outline/digit, label glyph weight |
| o2 LLM Inference | 0.853 | 5–6 px box text weight, button text/border antialiasing, `LLM Inference` glyph weight |
| G4 / B7 | 0.854–0.858 | Edge antialiasing, label glyph weight |
| Logos | 0.950 | Only WebP/ffmpeg decode and PNG crop differences remain |

The residual is still dominated by `inkTone` (56.9%) and `shade` (29.2%): the reference is a downscaled WebP thumbnail whose ink is soft and blended with the background, while the candidate renders primitives at 480×537. `missing` is 0%; `extra` 7.5% is the soft antialiased fringe added by the per-element blur.

## Why the SSIM gate is still not reachable

- The reference is a **480×537 gallery thumbnail** (WebP-softened edges). The candidate is rendered at 480×537 directly. Diagnostic `ssim_soft` (both images blurred σ=1 px) is now **0.9419**, so the remaining gap is almost entirely edge softness and glyph-shape mismatch, not layout.
- 57% of the SSIM loss sits on pixels whose luma differs by < 0.02 (the soft ink fringe and panel background), and 71% of the loss is on pixels with a reference gradient (edges). The reference's ink has darker cores and lighter fringes than the candidate's Gaussian-blurred ink (Lanczos downscale ringing vs Gaussian blur); the engine has no ringing/PSF control.
- Global canvas blur (`canvas blur=0.15–0.5`) on top of the per-element blur lowers SSIM (0.8541 → 0.8537 at 0.15, 0.8310 at 0.5); canvas blur alone with per-element blur stripped is also worse (0.8501 at σ=0.4). Per-element blur at 0.3–0.65 is already at its optimum for each class.
- SSIM is extremely sensitive to sub-pixel text phase: bbox-centroid alignment of text lines and graph labels consistently **lowers** SSIM, so the remaining text mismatch is glyph shape/weight, not position.
- To reach 0.90 the total SSIM loss would have to drop from ~36.8k to ≤ 25.8k (a further 30% reduction). The largest single region (o2) is 14% of the loss; making any one region perfect would not suffice.

## Experiments that did not help (measured on the Inkscape benchmark)

- **Red ellipses drawn on top of the nodes** (the reference's red visibly crosses the node edges): SSIM 0.8541 → 0.8526; with `opacity=0.8/0.65` → 0.8531/0.8534. Reverted; keeping the red paths under the circles is better overall.
- **Red ellipse stroke/dash/colour sweep** (`sw 1.4–2.0`, `blur 0.55–0.75`, `dash 2,1.5 / 2.5,1.5 / 3,1.5 / 3,2 / 2,2`, colours `#b06050/#a85a4a/#b87060/#b46a5a/#aa5c4c`): all ≤ 0.8542 vs 0.8541 baseline; only `sw=1.3` + `#a85a4a` was kept (+0.0001).
- **o2 box2/box3 text size/x refits** (size 5.7–6.2, x to reference left edge): o2 0.8435 → 0.8274. Reverted; the reference's glyphs are wider than their dark-pixel bbox suggests (blur), so shrinking the size hurts.
- **o2 text stroke 0 / 0.05 / 0.15**: 0.8540 / 0.8541 / 0.8540 — neutral.
- **o1 text stroke 0 / 0.05 / 0.15**: 0.8536 / 0.8540 / 0.8539 — neutral; current per-line values are at the optimum.
- **B6/B7/B8 labels regular weight** (and regular + larger size): 0.8529 / 0.8490 — bold matches the reference layout better.
- **`GraphArena` regular weight** (size 19/20): 0.8537 / 0.8513 — bold is better.
- **o2 box1 height 34.7** (border centroid fit): 0.8535 — reverted.
- **o2_title1 x+2**: 0.8529 — reverted.
- **Global blur scaling ×0.5 / ×0.25 / ×0**: 0.8460 / 0.8457 / 0.8457 — per-element blur is genuinely helping.
- **Black edge sw 1.6–2.2 × blur 0.2–0.4**: best 0.8539 (sw 2.0 blur 0.3/0.4) vs 0.8541 baseline — neutral.
- **Per-class blur sweep** (box lines, black/green edges, red, circles, node digits, labels, o1/o2/quad text, titles, arrows over 0.2–0.7): all classes were already at their optimum except titles (0.3) and arrows (0.6), which were kept.
- **Global sub-pixel shift** (±0.25/±0.5 px in x/y): (0,0) is optimal (0.8534 vs 0.8433 at +0.25,0).

## Engine gap list

1. **No dash-phase auto-fit** — matching the reference dash phase on all four sides of a rounded box still requires splitting each box into 4 `line`s + 4 corner arcs with individual `dashoffset`s (12 boxes → 96 primitives). The fitted pattern `3.2,3.1` is fragile: any period change invalidates all 48 offsets. A per-side dash phase or a `dashoffset` on a rounded `rect` would remove ~80 primitives.
2. **No PSF/ringing control** — the reference's softness comes from downscaling a larger figure (sharp core + soft halo + ringing), not a Gaussian blur. `blur=` is Gaussian only; a `downscale`/`sharpen` or Lanczos-like filter would match the thumbnail much better.
3. **No noise/texture** — WebP compression leaves low-amplitude noise in flat areas and smears short dashes (the reference's red dash gaps still carry R−G ≈ 30 while the candidate's gaps are empty). A subtle `noise=` or `grain=` on fills/strokes could match this.
4. **Arrowhead shape is fixed** (length/half-width ratio 2.5:1 in the marker path). The reference's arrowheads are shorter and wider (≈1.3:1), so matching them needs `arrow_width` > 1 plus a smaller `arrow_size`; a dedicated `arrow_head_angle` or aspect control would be cleaner. `arrow_color` (head colour ≠ shaft colour) works and was used for the brown arrows.
5. **Arrow tip offset** — the marker's `refX=8.5` means the tip extends `0.05 × size` beyond the line endpoint; when placing a tip exactly on a node edge the endpoint must be pulled back by that amount.
6. **No logo/icon atoms** — the four dataset logos are raster marks; embedding them as `asset` crops is the right route and works well, but there is no vector logo library.
7. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`.
8. **`crop_asset.mjs` odd-dimension rounding** — ffmpeg's yuv420 crop rounds odd `w`/`h` down to even, so a requested 57×55 crop becomes 56×54 while the emitted `asset` line still says `w=57 h=55`, silently scaling the image. Use even boxes (or read the actual output size) when cropping.
9. **Chrome vs Inkscape text rendering** — `verify` renders with Chrome by default and the benchmark with Inkscape; tiny text differs by ~4.5 MAE between the two (o1 alone ~11 MAE), so a change tuned on one renderer can read differently on the other. Use `verify --renderer inkscape` to match the gate.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate still does not pass the benchmark pixel gate (SSIM 0.8597 < 0.90).
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was left uncommitted.
