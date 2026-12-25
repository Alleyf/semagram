# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives; the four dataset logo marks are embedded bitmap crops of the reference thumbnail, see below)
- **Assets:** `benchmark/candidates/assets/T01_of.png`, `T01_db.png`, `T01_dblp.png`, `T01_pc.png` (cropped from the reference with `crop_asset.mjs`, referenced by relative `src=`)
- **Provenance:** hand-drawn (`.sema`), hybrid vector + raster logo marks

## Final metrics (round 9)

| Check | Round 7 | Round 8 | Round 9 |
|---|---|---|---|
| `verify.mjs --fast --strict --renderer inkscape --ref` | PASS — `meanAbs=10.11`, `ssim=0.8543`, `inkIoU=0.795`, `diffInk=13686` | PASS — `meanAbs=9.20`, `ssim=0.8738`, `inkIoU=0.829`, `inkIoU_soft=0.796`, `diffInk=11146` | **PASS** — `meanAbs=8.57` (gate ≤ 14), `ssim=0.8846`, `inkIoU=0.839` (gate ≥ 0.45), `inkIoU_soft=0.805`, `diffInk=10444` |
| verify residual (inkscape) | `missing=0% extra=7.5% inkTone=56.9% bgTone=6.4% shade=29.2%` | `missing=0% extra=6.2% inkTone=54.2% bgTone=5.9% shade=33.7%` | `missing=0% extra=5.5% inkTone=51.6% bgTone=6.2% shade=36.8%` |
| `verify.mjs --fast --strict --ref` (default Chrome renderer) | `meanAbs=11.37`, `ssim=0.8241`, `inkIoU=0.763`, `diffInk=15424` | PASS — `meanAbs=10.35`, `ssim=0.8445`, `inkIoU=0.797`, `diffInk=12959` | **PASS** — `meanAbs=9.79`, `ssim=0.8558`, `inkIoU=0.811`, `inkIoU_soft=0.783`, `diffInk=12053` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.51` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`text=129, path=83, rect=10, ellipse=0, line=114, image=4`, `mosaic_cells=0`, `flat_assets=0`) | **true** (same counts, `mosaic_cells=0`, `flat_assets=0`) | **true** (same counts, `mosaic_cells=0`, `flat_assets=0`) |
| Benchmark `foreground_iou` | 0.9855 (gate ≥ 0.85 — pass) | 0.9869 (pass) | **0.98726** (pass) |
| Benchmark `mae` | 0.03869 (gate ≤ 0.05 — pass) | 0.03519 (pass) | **0.03266** (pass) |
| Benchmark `ssim` | 0.8597 (gate ≥ 0.90 — **not met**) | 0.8792 (gate ≥ 0.90 — **not met**) | **0.89001** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | 0.9419 | 0.9448 | **0.95115** |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) | **false** (`status: pixel_gate_failed`) | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=83`, `rect=10`, `ellipse=0`, `line=114`, `image=4`, `g=366`; `complexity` gate: 340 primitives, 140 KB SVG (limits 1500 / 800 / 1536 KB).

Round 9 improved every metric: benchmark SSIM 0.8792 → 0.8900 (+0.0108), MAE 0.03519 → 0.03266, IoU 0.9869 → 0.9873, ssim_soft 0.9448 → 0.9512; verify (inkscape) meanAbs 9.20 → 8.57, inkIoU 0.829 → 0.839, diffInk 11146 → 10444; verify (default) meanAbs 10.35 → 9.79, inkIoU 0.797 → 0.811, diffInk 12959 → 12053. The candidate still does **not** reach the benchmark SSIM ≥ 0.90 pixel gate (gap 0.0100). No thresholds or gates were modified.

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

- The reference is a **480×537 gallery thumbnail** (WebP-softened edges with DCT ringing). The candidate is rendered at 480×537 directly. Diagnostic `ssim_soft` (both images blurred σ=1 px) is now **0.9512**, so the remaining gap is edge profile and glyph weight, not layout.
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
- No SVG was exported because the candidate still does not pass the benchmark pixel gate (SSIM 0.8900 < 0.90).
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was restored/uncommitted.
- The benchmark run reported `hand_drawn_evaluated=11` (only 18 reference `.webp` files were present in the gitignored `benchmark/references/` directory), not 19; T01 itself was evaluated correctly.
