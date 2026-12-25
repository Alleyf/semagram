# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives; the four dataset logo marks are embedded bitmap crops of the reference thumbnail, see below)
- **Assets:** `benchmark/candidates/assets/T01_of.png`, `T01_db.png`, `T01_dblp.png`, `T01_pc.png` (cropped from the reference with `crop_asset.mjs`, referenced by relative `src=`)
- **Provenance:** hand-drawn (`.sema`), hybrid vector + raster logo marks

## Final metrics (round 5)

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **PASS** — `meanAbs=12.84` (gate ≤ 14), `inkIoU=0.724` (gate ≥ 0.45), `inkIoU_soft=0.716`, `diffInk=18107` |
| verify residual | `missing=0.3% extra=7.4% inkTone=68.0% bgTone=3.1% shade=21.2%` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`text=129, path=80, rect=10, ellipse=0, line=114, image=4`, `mosaic_cells=0`, `flat_assets=0`) |
| Benchmark `foreground_iou` | **0.9855** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.04422** (gate ≤ 0.05 — pass) |
| Benchmark `ssim` | **0.8247** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | **0.9226** |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=80`, `rect=10`, `ellipse=0`, `line=114`, `image=4`, `g=366`.

Round 5 improved the candidate on every metric: verify meanAbs 13.07 → 12.84, inkIoU 0.712 → 0.724; benchmark SSIM 0.8057 → 0.8247 (+0.0190), MAE 0.04505 → 0.04422, IoU 0.9849 → 0.9855, ssim_soft 0.9125 → 0.9226. The candidate still does **not** reach the benchmark SSIM ≥ 0.90 pixel gate. No thresholds or gates were modified.

## What changed this round

1. **Reasoning Quadrants text re-fitted (biggest win).** Measured every label's ink bbox in the reference vs the candidate and corrected sizes/positions:
   - `q_title` "Reasoning Quadrants" was far too small: size 9.5 → 12.1, x 397 → 397.5, y 522 → 523.5 (ref bbox 117×13 px vs candidate 92×10 px). Titles-region SSIM 0.833 → 0.925.
   - `q_sf` 6.75 → 8.1 (x 348.5 → 352.5, y 381.5 → 382.5), `q_comp` 7.5 → 8.2 (x 350 → 352), `q_exh` 8.25 → 8.4, `q_enum` 9.0 → 8.5 (x 431 → 432.5), `q_direct` 8.5 → 8.2 (x 356.5 → 357, y 423 → 422.5), `q_reason` 8.0 → 8.4 (y 433 → 432.5), `q_meta` 6.75 → 7.8 (x 430.5 → 432, y 422 → 421.5), `q_plan` x 431.5 → 432, `q_long` 8.75 → 8.0 (x 354.5 → 355.5, y 465 → 464.5), `q_loc` 6.5 → 8.5 (x 356.5 → 355.5, y 474 → 475.5), `q_heur` 6.75 → 8.1 (x 430.5 → 433.5, y 463.5 → 464.5), `q_approx` 8.25 → 8.4 (x 433.5 → 433, y 474 → 474.5), `q_small` 9.75 → 9.0 (x 393 → 394.5, y 362 → 362.8), `q_large` 10.0 → 9.4 (x 392.5 → 394.5), `q_p` y 433.5 → 438.5 (x 324 → 323), `q_np` 7.5 → 9.0 (x 464 → 465, y 438.5 → 439.5).
   - Quadrant-region SSIM 0.828 → 0.870; titles 0.833 → 0.925. Gain ≈ +0.0085 SSIM overall.
2. **Soft-edge `blur=` per element class (second biggest win).** The reference is a downscaled WebP thumbnail whose ink edges are soft; the candidate rendered crisp. Added `blur=` to native primitives and tuned per class on the Inkscape benchmark:
   - `text` blur=0.4 (o1 region 0.743 → 0.762; all-text blur sweep 0.2/0.3/0.4/0.5 showed 0.4 optimal).
   - `line` blur=0.45, `circle` blur=0.3, `path` blur=0.65, `rect` no blur (rect blur hurt). Gain ≈ +0.004 SSIM.
3. **Red dashed ellipses → blurred `path` arcs.** The engine's `ellipse` stroke ignores `blur=` (the filter is only attached to the fill ellipse), so the seven red dashed ellipses were converted to two-arc `path`s with `blur=0.45`, `sw=1.2`, `dash="3,1"` (denser dash than `4,2` matched the reference's near-continuous red line). Gain ≈ +0.001 SSIM; G3 0.658 → 0.666.
4. **Dashed boxes re-toned and thickened.** `sw` 0.9 → 1.0 and stroke colours darkened toward the measured reference core (`#334a33` → `#1e3a1e`, `#394a56` → `#253a48`, `#504238` → `#3a2e26`). Gain ≈ +0.001 SSIM, MAE 0.0444 → 0.0442.
5. **Orange-panel ink darkened.** The reference's small text is darker/heavier than the candidate's `#3a2a20`: o1 lines, o2 box text and quadrant labels → `#1e0c04`; `q_title` `#6b3a2a` → `#522509`; `o_title` `#6b3a2a` → `#4a1c02`. Gain ≈ +0.0012 SSIM (o1 0.759 → 0.763, o2 0.803 → 0.806, quad 0.870 → 0.873, titles 0.926 → 0.931).
6. **Buttons and o2 arrows.** Button fills/borders re-measured (`btn_green` fill `#4ea62d` border `#2f7a20` sw 1.6; `btn_yellow` border `#8a5208` sw 1.6; `btn_red` fill `#fa0202` border `#b01a16` sw 1.6), button text set `weight=bold`; o2 box fill `#fae4d5`, border `#926951` sw 1.5. o2 arrows re-fitted: black box→button arrows `arrow_size` 3.5 → 5.5, `sw` 1.6 → 1.8, y +0.5; brown top arrows `sw` 1.3 → 1.6, `arrow_size` 5 → 6, endpoints trimmed to the measured reference extents; down arrow y2 344 → 345.5. o2 region 0.795 → 0.803.
7. **Header arrows and B7/B8 label sizes.** `h_local_arrow` x1 68 → 66, x2 46 → 49; `h_global_arrow` x1 408 → 411; `h_poly` size 11.25 → 11.6. `b7_lbl1` size 10.5 → 10.3, `b8_lbl1` 10.25 → 9.9, `b8_lbl2` y 315.5 → 316.0. Header 0.848 → 0.853.
8. **Graph label / header ink colours.** `np_header` `#2f3a4a` → `#082337`; `grapharena` `#1f2a2a` → `#0a0f12`; blue-panel labels `#1f2a2a` → `#0f1924`; green-panel labels `#1a2a1a` → `#1c2b16`; header `#33402f` → `#344e2b`. Gain ≈ +0.0002 SSIM (npheader 0.925 → 0.930).

## Remaining mismatch hotspots

| Region | SSIM (map) | Main cause |
|---|---|---|
| G3 Connected Component | 0.666 | Red dashed ellipse phase/softness, node outline and edge antialiasing, label glyph weight |
| G1 Common Neighbor | 0.739 | Diagonal edge antialiasing, node outline, red ellipse phase, label glyph weight |
| o1 Problem Generation | 0.763 | 19 lines of ~5 px text; reference glyphs are heavier/blurred than Comic Sans MS bold |
| G2 Shortest Distance | 0.761 | Edge/outline antialiasing, red ellipse phase, node label weight |
| B8 Minimum Vertex Cover | 0.771 | Label glyph weight, edge antialiasing |
| B4 / B1 / G4 / B6 / B5 | 0.780–0.817 | 1–2 px edge/outline differences, label glyph weight |
| o2 LLM Inference | 0.806 | 5–6 px box text weight, button text weight, border antialiasing |
| Logos | 0.955 | Only WebP/ffmpeg decode and PNG crop differences remain |

The residual is still dominated by `inkTone` (68%): the reference is a downscaled WebP thumbnail whose ink is soft and blended with the background, while the candidate renders primitives at 480×537. `missing` is down to 0.3%; `extra` 7.4% is the soft antialiased fringe added by the per-element blur.

## Why the SSIM gate is still not reachable

- The reference is a **480×537 gallery thumbnail** (WebP-softened edges). The candidate is rendered at 480×537 directly.
- Diagnostic: blurring **both** images with σ=1 gives SSIM 0.9226 (`ssim_soft`); blurring only the candidate with σ=0.3–0.4 gives at most ~0.809 on the round-4 baseline. The gap is not just crispness — it is sub-pixel structural mismatch (glyph shapes, stroke rendering, node/edge/ellipse phase) that survives any global blur.
- Per-element `blur=` recovered ~+0.013 SSIM (0.8057 → 0.8185 before colour/geometry fixes), but pushing blur higher (≥0.55 on lines, ≥0.5 on text, ≥0.45 on rects) lowers SSIM and raises MAE.
- SSIM is extremely sensitive to sub-pixel text phase: shifting a label by 0.5 px to match its ink centroid dropped G1 SSIM 0.723 → 0.705 and overall SSIM by ~0.008. The round-4 label positions were already SSIM-optimal even where the bbox centroid differed by 0.5–1 px.

## Experiments that did not help (measured on the Inkscape benchmark)

- **Shifting graph labels by 0.5–1.5 px** to match ink-bbox centroids (`g1_lbl`, `g2_lbl`, `g4_lbl`, `b1_lbl`, `b4_lbl`, `b5_lbl`, `lbl_of`): SSIM 0.8147 → 0.8054 (much worse). Reverted.
- **Shifting B7/B8 labels** (`b7_lbl1` x −1, `b7_lbl2` y +0.5, `b8_lbl1` x −0.5, `b8_lbl2` x −1/y +1): SSIM 0.8147 → 0.8139. Reverted; only the size changes helped.
- **Shifting o1 lines** to match ink-bbox edges (11 lines): o1 SSIM 0.763 → 0.741, overall 0.8220 → 0.8203. Reverted.
- **Increasing o1 line sizes** (`o1_l14` 5.0 → 5.3, `o1_l15` 5.35 → 5.4, `o1_l3` 5.0 → 5.3): SSIM 0.8169 → 0.8164–0.8166. Reverted.
- **Bolding all o2 box text**: SSIM 0.8187 → 0.8164, o2 0.800 → 0.782. Reverted.
- **Blurring `rect` elements** (0.3/0.45): SSIM 0.8185 → 0.8183/0.8175. Reverted.
- **Higher text blur** (o2 box 0.6, o1 0.5, or all text 0.5): SSIM 0.8187 → 0.8153–0.8171. Reverted.
- **Darker box stroke colours** (`#102810`/`#1b2b37`/`#2c201a`): SSIM 0.8204 → 0.8198, MAE 0.0443 → 0.0447. Reverted; the mid tone `#1e3a1e`/`#253a48`/`#3a2e26` was best.
- **Thicker graph edges** (black 1.8/2.0, green 2.0/2.2): SSIM 0.8195 → 0.8192–0.8194. Reverted.
- **G3 r01 ellipse refits** (rot 2/8, cx 270/271, rx 24.5/ry 34.5): SSIM 0.8206 → 0.8201–0.8204. Reverted.
- **Even darker orange text** (`#140a04`, `#0e0602`): SSIM 0.8247 → 0.8246. Reverted.
- **Button text size/position tweaks** (`btn_green_t` 8.5 → 9.0, etc.): SSIM 0.8169 → 0.8165. Reverted.

## Engine gap list

1. **`ellipse` stroke ignores `blur=`** — the `blur` filter is only attached to the fill ellipse (`f_blur11..14`), never to the stroke ellipse. Workaround used here: draw the red dashed ellipses as two-arc `path`s (which do support `blur=`). A native `ellipse` stroke blur would avoid the path conversion.
2. **`ellipse` blur is quantised to 11–14** (stdDeviation 5.5–8.5) for the fill, so small soft-edge values (0.3–0.6) are impossible on ellipse fills.
3. **No per-side dash phase / dash pattern auto-fit** — matching the reference dash phase on all four sides of a rounded box still requires splitting each box into 4 `line`s + 4 corner arcs with individual `dashoffset`s (12 boxes → 96 primitives). The fitted pattern `3.5,2.8` is fragile: any period change invalidates all 48 offsets.
4. **No logo/icon atoms** — the four dataset logos are raster marks; embedding them as `asset` crops is the right route and works well, but there is no vector logo library.
5. **`blur` does not emulate thumbnail downscaling** — the reference's soft edges come from downscaling a larger figure, not from a Gaussian blur of the 480 px render; a global blur lowers SSIM, and only per-element blur at 0.3–0.65 helps.
6. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`.
7. **Text stroke / heavier-than-bold weight** — the reference's bold Comic Sans MS glyphs are heavier than the installed `comicbd.ttf`; there is no text-stroke or weight > 700 option to match them.
8. **`crop_asset.mjs` odd-dimension rounding** — ffmpeg's yuv420 crop rounds odd `w`/`h` down to even, so a requested 57×55 crop becomes 56×54 while the emitted `asset` line still says `w=57 h=55`, silently scaling the image. Use even boxes (or read the actual output size) when cropping.
9. **Chrome vs Inkscape text rendering** — `verify` renders with Chrome and the benchmark with Inkscape; tiny text differs by ~4.5 MAE between the two (o1 alone ~11 MAE), so a change tuned on one renderer can read differently on the other.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate still does not pass the benchmark pixel gate (SSIM 0.8247 < 0.90).
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was left uncommitted.
