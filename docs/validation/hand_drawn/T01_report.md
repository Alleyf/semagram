# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives; the four dataset logo marks are embedded bitmap crops of the reference thumbnail, see below)
- **Assets:** `benchmark/candidates/assets/T01_of.png`, `T01_db.png`, `T01_dblp.png`, `T01_pc.png` (cropped from the reference with `crop_asset.mjs`, referenced by relative `src=`)
- **Provenance:** hand-drawn (`.sema`), hybrid vector + raster logo marks

## Final metrics (round 6)

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **PASS** — `meanAbs=11.53` (gate ≤ 14), `inkIoU=0.757` (gate ≥ 0.45), `inkIoU_soft=0.744`, `diffInk=15871` |
| verify residual | `missing=0.4% extra=6.9% inkTone=65.1% bgTone=3.6% shade=24.1%` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`text=129, path=83, rect=10, ellipse=0, line=114, image=4`, `mosaic_cells=0`, `flat_assets=0`) |
| Benchmark `foreground_iou` | **0.9855** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.03941** (gate ≤ 0.05 — pass) |
| Benchmark `ssim` | **0.8541** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | **0.9399** |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=83`, `rect=10`, `ellipse=0`, `line=114`, `image=4`, `g=366`.

Round 6 improved the candidate on every metric: verify meanAbs 12.84 → 11.53, inkIoU 0.724 → 0.757; benchmark SSIM 0.8247 → 0.8541 (+0.0294), MAE 0.04422 → 0.03941, IoU 0.9855 (unchanged), ssim_soft 0.9226 → 0.9399. The candidate still does **not** reach the benchmark SSIM ≥ 0.90 pixel gate. No thresholds or gates were modified.

## What changed this round

1. **Graph edges re-registered against the reference (biggest geometric win).** A robust per-edge fitter sampled the reference along each candidate edge (per-point darkness-weighted centroid within ±3 px, iteratively reweighted linear fit of offset vs. position) and corrected the endpoints of the edges whose reference position/angle differed. Kept only the corrections that improved whole-image SSIM when tested individually (per-edge revert sweep):
   - G1 `g1_e1` (off +0.7, −2.8°), `g1_e3` (+1.5 px); G2 `g2_e1` (−0.7, +4.0°); G3 `g3_e0` (+1.65), `g3_e1` (−2.17), `g3_e2` (+1.9, −3.2°); G4 `g4_e1` (+1.5, +3.3°), `g4_e2`, `g4_e3`, `g4_e4`; B1 `b1_e2`; B7 `b7_e0`; B8 `b8_e1`, `b8_e3`, `b8_e4`.
   - Gain ≈ +0.008 SSIM (G3 0.665 → 0.732, G1 0.746 → 0.791, G4 0.813 → 0.853, B8 0.789 → 0.833). Corrections that hurt (B4, B5, B6, some G2/B1/B7/B8 edges) were reverted.
2. **G3 big red ellipse refit.** The reference's big ellipse around nodes 0/1/2 is axis-aligned (`rx 22.1, ry 34.6, rot 0`, centre 269.2, 65.1); the candidate had `rx 23.5, ry 35.5, rot 5°`. Refit to `rx 22.1, ry 35.0, rot 0`. G3 0.665 → 0.696 (+0.031), overall +0.0012. The mid ellipse already matched; the small ellipse fit was biased by node occlusion and kept as-is.
3. **G2 and B4 green arrows: tips at the node edge + larger heads.** In the reference the green arrows stop at the node boundary so their arrowheads are visible; the candidate drew them centre-to-centre, hiding the heads under the node circles. Shortened `g2_a0/a1/a2` and `b4_a0..a3` to the node edge and set `arrow_size=6.8 arrow_width=1.35` (head ≈ 10 px long, 10 px wide). G2 0.788 → 0.805, B4 0.785 → 0.812, overall +0.002.
4. **o2 arrows re-fitted.** Black arrows `o2_a0..a2`: `x2` 242 → 243.5, `arrow_size=2.5 arrow_width=1.9` (shorter, wider head matching the reference's 4×6 px head). Brown arrows: `o2_arr0` moved to y=355.0, x 113.5–135.5, shaft `#936a51`; `o2_arr1` x 223.5–246.5, shaft `#6b3b20`; `o2_arr_down` shaft `#62463b`; all three with `arrow_color=#6e3719/#783c23`, `arrow_size=3.1 arrow_width=1.5`. o2 0.808 → 0.834, overall +0.0012.
5. **B6 red arrow refit.** Reference arrow spans x 177–191 with ~4.5 px heads; candidate spanned 175–192 with 6 px heads. Set `x1=177.5 x2=191.5 sw=1.6 arrow_size=3.1 arrow_width=1.6 stroke=#c01a1a`. B6 0.814 → 0.824.
6. **Text position refinement (patch matching + greedy whole-image gate).** Matched each text element's candidate patch against the reference over ±2 px (0.25 px steps) and applied the proposed shifts greedily, keeping only those that improved whole-image SSIM (35 of 70 kept in the first pass, 5 in the second). Biggest: `q_small`/`q_sf` dy −1, `q_p` (−0.25, +1.75), `lbl_of` (+0.5, +0.25), `q_approx` (+0.5, −0.25), `g1_lbl` (−0.5, −0.25), `b8_lbl1` (−0.5, 0), `o1_title` (+0.25, −0.5), `b4_lbl` (−0.5, −0.25), `q_loc` (−0.25, −0.5), `o2_title1` (+0.25, +0.5), `q_meta` (−0.25, +0.5), `h_poly` (+0.5, +0.25), `o2_b2d`/`o2_b3c`/`o2_b3d`, `q_reason`, `q_large`, `q_enum`, `q_heur`, `o2_b1a`/`o2_b1b`, `o1_l3`, `b1_lbl`, `q_direct`, `o1_l17` (−1.5, +0.25), `b7_lbl2`, `grapharena`, `o1_l16`, `np_header`, `o1_l2`, `o_title`, `btn_red_t`, `o1_l0`, `o1_l7`, `q_title`, `o1_l12`, `o1_l11`, `btn_yellow_t`, `btn_green_t`. Gain ≈ +0.008 SSIM (quad 0.870 → 0.916, o2 0.808 → 0.842, o1 0.760 → 0.778, np_header 0.915 → 0.957, footer 0.938 → 0.962).
7. **`LLM Inference` title re-centred.** The reference title is centred over the left box (x 146–211, centre 178.5, width 66) while the candidate sat at x 168.5 (overlapping the brown arrow). Set `x=178.5 y=358.0 size=9.0`. o2 0.834 → 0.842.
8. **`Polynomial-Time Problems` / `Local` / `global` regular weight.** The reference header text is regular weight at a slightly larger size, not bold: `h_poly` bold 11.6 → regular 12.0, `h_local` bold 10.75 → regular 11.0, `h_global` bold 10.5 → regular 10.8. Header 0.841 → 0.880 (+0.039), overall +0.0015.
9. **Dashed boxes: dash pattern 3.5,2.8 → 3.2,3.1** (same 6.3 px period, so all 48 fitted `dashoffset`s stay valid). Gain +0.0003, MAE 0.0404 → 0.0402.
10. **Text stroke bolding (`stroke=<same colour> sw=`).** Small same-colour strokes improved glyph weight on the small text: `o1_l*` sw=0.1 (with per-line 0.05/0.15/0.18 tuning on the lines whose ink count differed most), `o2_b*` sw=0.1, dataset labels `lbl_*` sw=0.15, quadrant text `q_*` sw=0.05, graph labels sw=0.05. Gain ≈ +0.0015 SSIM (o1 0.778 → 0.790, o2 0.842 → 0.844, title_logos 0.948 → 0.949).
11. **Smaller refinements.** Black graph edges `sw 1.6 → 1.8, blur 0.45 → 0.40` (+0.0002); `o1` text blur 0.4 → 0.45; quadrant text blur 0.4 → 0.35; node digits blur 0.4 → 0.35; blue node fill `#446fbe → #4a72bc`; `g1_r1` ellipse refit (`15.2×16.2, rot 2.4°`); quadrant axes `q_vaxis` x=391.0 sw=1.3, `q_haxis` sw=1.2, `arrow_width=1.3` (quad 0.915 → 0.919); `b6_lbl2` x −5.5.

## Remaining mismatch hotspots

| Region | SSIM (map) | Main cause |
|---|---|---|
| G3 Connected Component | 0.742 | Red dashed ellipse phase/softness (the reference's red is spread over ~40% more pixels than the candidate's stroke), node outline and edge antialiasing, label glyph weight |
| o1 Problem Generation | 0.790 | 19 lines of ~5 px text; reference glyphs are softer/blurrier than Comic Sans MS at 5 px; per-line ink counts still differ by up to ±90 px |
| G1 Common Neighbor | 0.804 | Diagonal edge antialiasing, node outline, red ellipse phase, label glyph weight |
| G2 Shortest Distance | 0.805 | Edge/outline antialiasing, red ellipse phase, node label weight |
| B1 / B4 / B6 / B5 / B8 | 0.812–0.838 | 1–2 px edge/outline differences, label glyph weight |
| o2 LLM Inference | 0.844 | 5–6 px box text weight, button text weight, border antialiasing |
| G4 / B7 | 0.854–0.858 | Edge antialiasing, label glyph weight |
| Logos | 0.955 | Only WebP/ffmpeg decode and PNG crop differences remain |

The residual is still dominated by `inkTone` (65%): the reference is a downscaled WebP thumbnail whose ink is soft and blended with the background, while the candidate renders primitives at 480×537. `missing` is 0.4%; `extra` 6.9% is the soft antialiased fringe added by the per-element blur.

## Why the SSIM gate is still not reachable

- The reference is a **480×537 gallery thumbnail** (WebP-softened edges). The candidate is rendered at 480×537 directly. Diagnostic `ssim_soft` (both images blurred σ=1 px) is now **0.9399**, so the remaining gap is almost entirely edge softness and glyph-shape mismatch, not layout.
- Global blur on the candidate does not help (σ=0.2 → 0.8245 on the round-5 baseline; σ=0.4 → 0.8185); 2× supersampling (render at 960×1074, downscale LANCZOS) also did not help (0.8206 vs 0.8247 on the round-5 baseline). The reference's edges are sharper than a σ=1 blur but softer than crisp vector edges, and the per-element blur (0.3–0.65) is already at its optimum for each class.
- SSIM is extremely sensitive to sub-pixel text phase: bbox-centroid alignment of text lines and graph labels consistently **lowers** SSIM (see below), so the remaining text mismatch is glyph shape/weight, not position.
- To reach 0.90 the total SSIM loss would have to drop from ~37.7k to ≤ 25.8k (a further 32% reduction). The largest single region (o2) is 14% of the loss; making any one region perfect would not suffice.

## Experiments that did not help (measured on the Inkscape benchmark)

- **Global text stroke** (`sw=0.2/0.3/0.4` on all 129 text elements): SSIM 0.8247 → 0.8235/0.8204/0.8163. Reverted; only targeted small-text strokes helped.
- **Graph labels regular weight** (all 13 labels, size ×1.0/1.05/1.1): 0.8507 → 0.8439/0.8463/0.8316. Reverted; bold matches the reference's layout width better.
- **`GraphArena` regular weight**: 0.8492 → 0.8490. Reverted (bold ink count 478 vs reference 502).
- **o1 per-line bbox size/x fit** (size × ref/cand width, x to ref left edge): o1 0.778 → 0.763. Reverted; only the greedy patch-match shifts helped.
- **o2 box2/box3 line bbox refits** (size/x/y): o2 0.842 → 0.815. Reverted.
- **o2 box border darker** (`#926951 → #855d48`): 0.8532 → 0.8531. Reverted.
- **Longer dashed-box dashes** (`4.0,2.3`, `4.2,2.1`, `4.4,1.9`, `4.6,1.7`): 0.8460 → 0.8417/0.8394/0.8370/0.8345. Shorter (`3.2,3.1`) was the best.
- **Red ellipse stroke/dash** (`sw 1.4/1.6`, `dash 2.5,1.5`/`3,1.5`/`3,2`): all ≤ 0.8492 vs 0.8492 baseline; kept `sw=1.2 dash="3,1"`.
- **G1/G2 red ellipse fit-based refits**: only `g1_r1` (+0.0001); the others hurt.
- **Node digit size reductions** on the nodes with excess ink (`g3_n0_t` 10.5 → 9.5, etc.): neutral/slightly worse.
- **Node shifts** for B1/B6/B7/B8 (patch matching): hurt (B1 −0.020, B6 −0.007); only G1/G2/G3 node shifts helped.
- **o2 box text blur 0.45/0.5**, **o1 blur 0.5/0.55**, **quad blur 0.45/0.5**: all worse than the chosen values.
- **B4 vertical edge corrections** (`b4_e0/e1`): 0.8519 → 0.8518.

## Engine gap list

1. **`ellipse` stroke blur** — fixed in round 6 (blur now wraps the stroke too). The red dashed ellipses remain two-arc `path`s because they already match; a native `ellipse` with `dash`/`blur` would be cleaner but is not required.
2. **No per-side dash phase / dash pattern auto-fit** — matching the reference dash phase on all four sides of a rounded box still requires splitting each box into 4 `line`s + 4 corner arcs with individual `dashoffset`s (12 boxes → 96 primitives). The fitted pattern `3.2,3.1` is fragile: any period change invalidates all 48 offsets.
3. **Arrowhead shape is fixed** (length/half-width ratio 2.5:1 in the marker path). The reference's arrowheads are shorter and wider (≈1.3:1), so matching them needs `arrow_width` > 1 (which also widens the head) plus a smaller `arrow_size`; a dedicated `arrow_head_angle` or aspect control would be cleaner. `arrow_color` (head colour ≠ shaft colour) works and was used for the brown arrows.
4. **Arrow tip offset** — the marker's `refX=8.5` means the tip extends `0.05 × size` beyond the line endpoint; when placing a tip exactly on a node edge the endpoint must be pulled back by that amount.
5. **No logo/icon atoms** — the four dataset logos are raster marks; embedding them as `asset` crops is the right route and works well, but there is no vector logo library.
6. **`blur` does not emulate thumbnail downscaling** — the reference's soft edges come from downscaling a larger figure, not from a Gaussian blur of the 480 px render; a global blur lowers SSIM, and only per-element blur at 0.3–0.65 helps.
7. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`.
8. **`crop_asset.mjs` odd-dimension rounding** — ffmpeg's yuv420 crop rounds odd `w`/`h` down to even, so a requested 57×55 crop becomes 56×54 while the emitted `asset` line still says `w=57 h=55`, silently scaling the image. Use even boxes (or read the actual output size) when cropping.
9. **Chrome vs Inkscape text rendering** — `verify` renders with Chrome and the benchmark with Inkscape; tiny text differs by ~4.5 MAE between the two (o1 alone ~11 MAE), so a change tuned on one renderer can read differently on the other.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate still does not pass the benchmark pixel gate (SSIM 0.8541 < 0.90).
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was left uncommitted.
