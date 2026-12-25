# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives; the four dataset logo marks are embedded bitmap crops of the reference thumbnail, see below)
- **Assets:** `benchmark/candidates/assets/T01_of.png`, `T01_db.png`, `T01_dblp.png`, `T01_pc.png` (cropped from the reference with `crop_asset.mjs`, referenced by relative `src=`)
- **Provenance:** hand-drawn (`.sema`), hybrid vector + raster logo marks

## Final metrics (round 8)

| Check | Round 7 | Round 8 |
|---|---|---|
| `verify.mjs --fast --strict --renderer inkscape --ref` | PASS — `meanAbs=10.11`, `ssim=0.8543`, `inkIoU=0.795`, `diffInk=13686` | **PASS** — `meanAbs=9.20` (gate ≤ 14), `ssim=0.8738`, `inkIoU=0.829` (gate ≥ 0.45), `inkIoU_soft=0.796`, `diffInk=11146` |
| verify residual (inkscape) | `missing=0% extra=7.5% inkTone=56.9% bgTone=6.4% shade=29.2%` | `missing=0% extra=6.2% inkTone=54.2% bgTone=5.9% shade=33.7%` |
| `verify.mjs --fast --strict --ref` (default Chrome renderer) | `meanAbs=11.37`, `ssim=0.8241`, `inkIoU=0.763`, `diffInk=15424` | **PASS** — `meanAbs=10.35`, `ssim=0.8445`, `inkIoU=0.797`, `diffInk=12959` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`text=129, path=83, rect=10, ellipse=0, line=114, image=4`, `mosaic_cells=0`, `flat_assets=0`) | **true** (same counts, `mosaic_cells=0`, `flat_assets=0`) |
| Benchmark `foreground_iou` | 0.9855 (gate ≥ 0.85 — pass) | **0.9869** (pass) |
| Benchmark `mae` | 0.03869 (gate ≤ 0.05 — pass) | **0.03519** (pass) |
| Benchmark `ssim` | 0.8597 (gate ≥ 0.90 — **not met**) | **0.8792** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | 0.9419 | **0.9448** |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=83`, `rect=10`, `ellipse=0`, `line=114`, `image=4`, `g=366`; `complexity` gate: 340 primitives, 134 KB SVG (limits 1500 / 800 / 1536 KB).

Round 8 improved every metric: benchmark SSIM 0.8597 → 0.8792 (+0.0195), MAE 0.03869 → 0.03519, IoU 0.9855 → 0.9869, ssim_soft 0.9419 → 0.9448; verify (inkscape) meanAbs 10.11 → 9.20, inkIoU 0.795 → 0.829, diffInk 13686 → 11146; verify (default) meanAbs 11.37 → 10.35. The candidate still does **not** reach the benchmark SSIM ≥ 0.90 pixel gate. No thresholds or gates were modified.

## What changed this round (round 8)

The round-7 report concluded the remaining loss was mostly edge softness. Round 8 found that a large part of it was actually **sub-pixel geometric misalignment** of the thin dashed box sides and graph edges (0.2–0.9 px), which the previous rounds had not fitted. All edits are local coordinate/attribute refinements; no elements were added or removed.

1. **Dashed box sides: perpendicular position refit (biggest win).** Measured the perpendicular ink centroid of every one of the 48 box sides in the reference vs the candidate (sampling at dash centres, ±3 px window, both-dark columns only) and shifted each side line by the measured offset; the 48 corner arcs were re-anchored to the shifted side endpoints. Offsets were up to 0.95 px (`box_b8_bot` +0.95, `box_b6_bot` +0.51, `box_g3_top/bot` +0.49, `box_b7_bot` +0.47, `box_g4_right` −0.46, `box_b1_right` −0.38, `box_b5_right` −0.38, `box_o2_left` +0.38, `box_o1_bot`/`box_o2_bot` +0.37). Gain: SSIM 0.8597 → 0.8659 (+0.0062).
2. **Dashed box line blur 0.45 → 0.3.** With the sides aligned, the reference box lines are sharper than the candidate's 0.45 blur (reference cores are darker, candidate had dark fringes). Gain: 0.8659 → 0.8694 (+0.0035). (`sw 1.0` remained best; `sw 1.1/1.2` were worse.)
3. **Graph edges: perpendicular position refit.** Same centroid method on the 45 black/green graph edges, 13 arrows and the quadrant axes; shifted each line along its normal (offsets up to 0.76 px: `g4_e3` +0.76, `b8_e4` +0.72, `g1_e2` −0.70, `b1_e2` +0.69, `b4_a2` +0.69, `g2_a2` −0.68, `b8_e1` −0.57, `g3_e2` +0.56, `g1_e0` −0.52, `g2_e0/e1` −0.50). Gain: 0.8694 → 0.8749 (+0.0056).
4. **Class blur tweaks:** red ellipses 0.45 → 0.3, labels 0.4 → 0.3, green dashed edges 0.45 → 0.6, box arcs 0.65 → 0.7, node digits 0.35 → 0.3. Gain: 0.8749 → 0.8752 (+0.0003).
5. **Top text elements:** `h_poly` x+0.5 y+0.5; `g2_lbl` x−0.25, size 9.3, `scale_x=0.98`; `grapharena` x−0.25; `b4_lbl` size 9.2, `scale_x=1.02`, blur 0.45; `b6_lbl2` blur 0.45; `o1_title` blur 0.35; `b4_a2` sw 1.6. Gain: 0.8752 → 0.8770 (+0.0018).
6. **o2 boxes and buttons geometry refit:** `o2_box1/2/3` x/y/w/h adjusted by the measured border-centroid offsets (up to 0.39 px), `btn_green`/`btn_yellow`/`btn_red` y/h/x/w adjusted (e.g. `btn_red` h 20 → 19.5, `btn_yellow` x+0.5 w−0.5). Gain: 0.8770 → 0.8788 (+0.0018).
7. **Panel edges:** `panel_green` y+0.27 h−0.27 w−0.11, `panel_blue` w+0.19, `panel_orange` h−0.23. Gain: 0.8788 → 0.8792 (+0.0004).

## Region SSIM after round 8

| Region | Round 7 | Round 8 |
|---|---|---|
| header | 0.8769 | 0.9402 |
| G1 Common Neighbor | 0.8102 | 0.8425 |
| G2 Shortest Distance | 0.8149 | 0.8288 |
| G3 Connected Component | 0.8015 | 0.8235 |
| G4 Graph Diameter | 0.8565 | 0.8956 |
| title_logos | 0.8819 | 0.8961 |
| B1 Graph Edit Distance | 0.8080 | 0.8432 |
| B4 Travelling Salesman | 0.8143 | 0.8317 |
| B5 Maximum Clique | 0.8217 | 0.8475 |
| B6 Maximum Common Subgraph | 0.8291 | 0.8375 |
| B7 Maximum Independent Set | 0.8556 | 0.8538 |
| B8 Minimum Vertex Cover | 0.8489 | 0.8694 |
| np_header | 0.9666 | 0.9680 |
| o1 Problem Generation | 0.7904 | 0.7893 |
| o2 LLM Inference | 0.8518 | 0.8744 |
| quad | 0.9201 | 0.9193 |
| footer | 0.9616 | 0.9622 |

(Region SSIM measured on the Inkscape render at 480×537; `o1`, `B7` and `quad` moved by ≤0.002 and are within noise of the box/edge refits.)

## Remaining mismatch hotspots

Element-level SSIM loss attribution on the round-8 render (total loss 31.5k, down from 35.4k):

| Element | Loss | Main cause |
|---|---|---|
| `b6_lbl2` "Common Subgraph" | 530 | Candidate ink mass 1.31× reference; bold glyphs are heavier than the WebP-softened reference |
| `h_poly` "Polynomial-Time Problems" | 522 | Glyph weight/shape; reference has WebP ringing overshoot around strokes |
| `b4_lbl` "Travelling Salesman" | 445 | Glyph weight; reference strokes are thinner |
| `o1_title` "Problem Generation" | 423 | Glyph weight |
| `g2_lbl` / `g1_lbl` / `g3_lbl` | 391 / 318 / 309 | Label glyph weight and softness |
| `grapharena` | 385 | Bold strokes ~1.2× reference ink mass; reference has ringing |
| `b4_a2` | 362 | Diagonal edge antialiasing + arrowhead shape |
| `btn_red_t` / `btn_red` | 287 / 262 | Light-pink text on red; reference button has softer border and slightly different red |
| `o2_b3c` / `o2_b2e` | 282 / 275 | 6 px text glyph weight |
| `b8_lbl2`, `o2_box3`, `o2_title1`, `b1_lbl`, `b7_lbl1`, `b5_e4`, `o1_l17` | 200–245 | Text weight, box border softness, diagonal edge |

The residual is now `inkTone` 54.2% + `shade` 33.7% + `extra` 6.2% + `bgTone` 5.9% (`missing` 0%): the reference is a downscaled WebP thumbnail whose ink has darker cores, bright ringing overshoot and soft fringes, while the candidate renders primitives at 480×537 with Gaussian blur only.

## Why the SSIM gate is still not reachable

- The reference is a **480×537 gallery thumbnail** (WebP-softened edges with DCT ringing). The candidate is rendered at 480×537 directly. Diagnostic `ssim_soft` (both images blurred σ=1 px) is now **0.9448**, so the remaining gap is edge profile and glyph weight, not layout.
- Edge cross-sections show the reference has a **bright overshoot** around dark strokes (e.g. black edge `b1_e0`: ref `[243, 157, 2, 120, 246]` vs cand `[231, 168, 11, 110, 230]`), i.e. Lanczos/WebP ringing. The engine's `blur=` is Gaussian only and produces a dark fringe instead of a bright halo.
- Text ink mass is 1.06–1.31× the reference on bold labels, but removing the stroke or switching to regular weight **lowers** SSIM (regular labels −0.0067, stroke removal −0.0001 to −0.0003): SSIM rewards the wider soft ink footprint even when the core is too heavy. The reference glyphs are thinner but blurrier; Gaussian blur cannot reproduce that combination.
- To reach 0.90 the total loss would have to drop from 31.5k to ≤ 25.8k (a further 18% reduction). The loss is spread across every text label, graph edge, circle and box; no single region can close it.

## Experiments that did not help (round 8, measured on the Inkscape benchmark)

- **Supersampled render + downscale:** rendering the SVG at 2×/3× and downscaling to 480×537 with Lanczos/bicubic/box gave 0.8536–0.8609 (baseline 0.8597); the best (`blur×0.5` + 3× bicubic) was only +0.0012 and requires a 4× larger canvas, so it was not adopted.
- **Low-resolution render + upscale** (240–440 px wide, Lanczos/bicubic/bilinear): 0.743–0.849, all worse.
- **Text weight/stroke:** removing the same-colour stroke on all labels / `q_*` / `o2_b*` text: −0.00003 to −0.00030; regular weight on labels −0.0067, on `q_*` −0.0022.
- **Per-text x/y/size sweeps** (30 top text elements, ±0.5/±1 px, ±0.3 size): almost all negative; the candidate was already at its local optimum except the small tweaks kept in item 5.
- **`GraphArena` font/weight/size sweep** (Comic Sans MS / Segoe Print / Ink Free / MV Boli / Gabriola, regular/bold, 18–21): Comic Sans MS bold 19 is optimal (region SSIM 0.8656 vs 0.8119 for regular 19; other fonts ≤ 0.55).
- **Second-iteration box side shifts** (re-measured after the first fit): right sides −0.0010, bottom sides −0.0002, top sides −0.00005; only left sides +0.00013 (not applied). The wide-window centroid is biased on the right/bottom sides by the adjacent panel/box edges.
- **o2 box border** `sw 1.0/1.2/1.3` and colours `#9a6f58/#a07860/#8a5f48`: neutral (±0.0001); **button fill colours** `#f50d0f`/`#fcc20e`: neutral.
- **o1 box line blur** 0.4/0.45/0.5: +0.00006/−0.00005/−0.00029; **quad text blur** 0.3/0.4: −0.00002/−0.00029.
- **Per-element blur sweep** on 30 top elements (±0.1/±0.2): all within ±0.0002 of current values (the kept class tweaks in item 4 were the only consistent gains).

## Engine gap list

1. **No sub-pixel geometry auto-fit** — the biggest round-8 gains came from measuring perpendicular offsets of box sides and graph edges against the reference and shifting them by 0.2–0.9 px. `iterate.mjs --propose align` aligns text bboxes, not line/rect/box-side centroids; a `--propose align --align-types line,rect,path` that fits perpendicular offsets (and re-anchors arcs) would automate this.
2. **No dash-phase auto-fit** — matching the reference dash phase on all four sides of a rounded box still requires splitting each box into 4 `line`s + 4 corner arcs with individual `dashoffset`s (12 boxes → 96 primitives). The fitted pattern `3.2,3.1` is fragile: any period change invalidates all 48 offsets.
3. **No PSF/ringing control** — the reference's softness comes from downscaling a larger figure + WebP DCT (sharp core + soft halo + bright overshoot), not a Gaussian blur. `blur=` is Gaussian only; a `downscale`/`sharpen` or Lanczos-like filter would match the thumbnail much better.
4. **`blur` appears clamped/quantized below 0.3** — box-line `blur=0.1/0.15/0.2/0.25/0.3` all produced identical SSIM (0.86936), so the engine cannot express a sharper-than-0.3 edge.
5. **No noise/texture** — WebP compression leaves low-amplitude noise in flat areas and smears short dashes (the reference's red dash gaps still carry R−G ≈ 30 while the candidate's gaps are empty). A subtle `noise=` or `grain=` on fills/strokes could match this.
6. **Arrowhead shape is fixed** (length/half-width ratio 2.5:1 in the marker path). The reference's arrowheads are shorter and wider (≈1.3:1), so matching them needs `arrow_width` > 1 plus a smaller `arrow_size`; a dedicated `arrow_head_angle` or aspect control would be cleaner. `arrow_color` (head colour ≠ shaft colour) works and was used for the brown arrows.
7. **Arrow tip offset** — the marker's `refX=8.5` means the tip extends `0.05 × size` beyond the line endpoint; when placing a tip exactly on a node edge the endpoint must be pulled back by that amount.
8. **No logo/icon atoms** — the four dataset logos are raster marks; embedding them as `asset` crops is the right route and works well, but there is no vector logo library.
9. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`.
10. **`crop_asset.mjs` odd-dimension rounding** — ffmpeg's yuv420 crop rounds odd `w`/`h` down to even, so a requested 57×55 crop becomes 56×54 while the emitted `asset` line still says `w=57 h=55`, silently scaling the image. Use even boxes (or read the actual output size) when cropping.
11. **Chrome vs Inkscape text rendering** — `verify` renders with Chrome by default and the benchmark with Inkscape; tiny text differs by ~1.1 MAE between the two (default 10.35 vs inkscape 9.20), so a change tuned on one renderer can read differently on the other. Use `verify --renderer inkscape` to match the gate.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate still does not pass the benchmark pixel gate (SSIM 0.8792 < 0.90).
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was left uncommitted.
