# P02 hand-drawn replica report

Candidate: `benchmark/candidates/P02_hand.sema`
Reference: `benchmark/originals/P02.jpg` (1155×395, teaser/pipeline pattern, mixed mode)
Canvas: 1155×395, white background, Arial; no embedded bitmap/image nodes.

## Final metrics

### Verify (`verify.mjs --fast --strict`)

| Metric | Value | Threshold | Result |
| --- | --- | --- | --- |
| meanAbs | **11.21** | ≤ 14 | pass |
| inkIoU | **0.726** | ≥ 0.45 | pass |
| diffInk pixels | 35,291 | — | — |
| compile | ok, 1155×395 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 4.67 | — | advisory |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`).

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Value | Mixed gate | Result |
| --- | --- | --- | --- |
| SSIM | **0.7906** | ≥ 0.85 | **fail** (−0.0594) |
| MAE | **0.0383** | ≤ 0.07 | pass |
| foreground IoU | **0.8205** | ≥ 0.80 | pass |
| structure gate | **true** | text ≥ 3, geom ≥ 10, no image | pass |
| pixel_gate | **false** | all of the above | **fail** |

Structure counts: 99 text, 27 path, 32 rect, 33 line, 0 image. The only failing
component is SSIM: 0.7906 vs the 0.85 mixed gate. No SVG was exported because the
benchmark gate was not reached.

## What was drawn

All geometry was measured from the reference with `probe.mjs` plus pixel scans of the
raw RGB dump (no tracing/vectorization, no imported geometry).

- **Group containers**: two dashed rounded rects (`Part A` x=30..724.5, `Part B, C, and D`
  x=732..968, y=56..373.5, `#d9dee2`, `dash="6,3"`), plus the two top pills (`Part A`,
  `Part B, C, and D`, `#c2d4eb`/`#c1d3ea`).
- **Step pills**: Step 1–4 (`#6ab2fd`) and the yellow `Evaluation` pill (`#fee244`).
- **Panels**: four blue-bordered step panels (`#7cace2 sw=1.5`, rx=8) and the yellow
  Evaluation panel (`#f0dc80 sw=1.5`).
- **Step 1**: title pill, blue example box (`#0e70e0`) with two white lines, and the
  2-column × 8-row table (header `#cfe2fb`, `#444444` grid, 7 year rows with the
  base values 9.9568363874 … 8.7489166931).
- **Step 2**: two-line title pill, blue example box (`Digit Length = 3`), and the
  2-column × 8-row table with the ×100 values 995.68363874 … 874.89166931.
- **Step 3**: title pill, blue bullet box (`• Line / • Dot / • Bar / Ex) Line`), and the
  single-series line chart (axis, faint vertical gridlines, 7-point yellow polyline,
  1000/800/600/400/200/0 ticks, 2010–2016 labels, rotated `Value`, `Year`).
- **Step 4**: title pill, blue bullet box (`• # of Major Ticks (B) / • Ranges (C) /
  • Formats (D) / Ex) 3 Major Ticks`), and the 3-series line chart (pink/yellow/orange
  polylines, 3 major ticks 1000/500/0, 2010–2016 labels, rotated `Value`, `Year`).
- **Evaluation**: `Chart-to-Table Translation` yellow box, dashed light-yellow `MLM` box,
  `TBE Metrics` yellow box, and the yellow metrics list (`RMS^{TBE}_{F1}`,
  `RMS^{TBE}_{F1}-Sig`, `TBE-Raw`, `SES` with separate superscript/subscript text).
- **Connectors**: Step1→Step2 straight arrow, Step2→Step3 elbow arrow, Step3→Step4 straight
  arrow, Step4→MLM elbow arrow, MLM→TBE Metrics down arrow (`#3b4046 sw=2.6`,
  `arrow_size=4.2 arrow_width=1.5`), and the `Times 100` blue pill.

## Residual hotspots and causes

Verify hotspots are the top pills (`Part B, C, and D` at (784,32)/(752,32)/(768,32),
`Part A` at (48,32), and the Step 4 pill at (736,32)); the text is within 1–2 px of the
reference but the glyph rasterization differs.

Benchmark SSIM loss is spread evenly across the whole figure: per-cell headroom
(replacing the candidate with the reference in a 96×99 cell) is only +0.002…+0.009 in
every cell, and the worst 40×40 blocks are the small text areas:

| Region | Local SSIM | Main cause |
| --- | --- | --- |
| Step 1 blue box text | 0.50 | 14.5 px white Arial; reference glyph advances (e.g. `Ex)`) are ~20% tighter than Inkscape's Arial, and the JPEG softens edges. |
| Step 2 blue box text | 0.46 | Same as Step 1 (`Ex)Digit Length = 3`). |
| Step 4 blue box text | 0.58 | 14.8 px white Arial; bullet + text spacing differs by 1–2 px. |
| Evaluation title / metrics list | 0.57 / 0.60 | 15.2 px and 11.2 px Arial; superscript/subscript positions and glyph widths differ. |
| Tables 1 & 2 | 0.57 / 0.58 | 12.5 px Arial digits; per-glyph advance differences accumulate across 12-character numbers. |
| Chart 4 | 0.66 | 1.2 px pale polylines; reference lines are JPEG-washed and the 3 series cross at slightly different subpixels. |
| Dashed containers | 0.62–0.70 | Reference dash phase is arbitrary (PowerPoint dash pattern); top/right/bottom edges cannot all be phase-matched by one rect `dashoffset`. |

What was tried and rejected (all measured on the benchmark SSIM):

- **Fonts**: Arial is best overall. Calibri improves only the Step 1 blue box
  (local 0.46 → 0.55, global +0.001); Segoe UI / Tahoma / Verdana / Liberation Sans are
  worse. Global Calibri (sizes ×1.10–1.16) drops SSIM to 0.766–0.769.
- **Blur**: global `blur=0.3/0.4/0.5` on all elements drops SSIM to 0.763/0.768/0.769;
  blurring only the Step 1 text gives +0.03 local but washes out the 1 px white strokes.
- **Letter spacing**: negative `letter_spacing` with larger sizes (14.8–15.5) drops the
  Step 1 box local SSIM to 0.43–0.46.
- **Subpixel alignment**: per-region SSIM grid search (±1.5 px, 0.25 px steps) was applied
  to every text block; remaining optimal shifts are ≤0.5 px.
- **Colors**: blue box `#0e70e0`, yellow `#fee244`, panel border `#7cace2`, chart lines
  lightened to `#f2d98a/#f2a8bc/#f5d98a/#f2bca0 sw=1.2`; horizontal chart gridlines removed
  and vertical gridlines lightened to `#f5f5f5 sw=0.5`.
- **Panel/box bounds**: re-measured to 0.5 px (panel1 x=30 w=215, panel2 x=266 w=211.5,
  panel3 x=500.7 w=215.6, panel4 x=743 w=216, blue boxes y=149/150.5/146/146.5).

The dominant limiter is the same as in the P01 report: the reference is a JPEG of a
PowerPoint render (blurred, grayscale-antialiased, with compression ringing), while the
candidate is crisp Inkscape vector text. Blurring both images to σ=1.0 raises SSIM above
0.85, so reaching the 0.85 gate without a global soften/blur primitive would require
near-pixel-exact glyph shaping across ~99 text elements and ~60 small geometric elements
simultaneously.

## Engine gaps found while replicating P02

1. **No global/canvas blur or edge-soften primitive.** The reference's JPEG blur is the
   single largest SSIM limiter. `blur=<px>` exists on individual elements, but applying it
   to text washes out 1 px strokes (the blur is centered, not edge-only) and applying it
   globally lowers SSIM. Suggested: a canvas-level `soften=<px>` or an edge-only blur
   (e.g. `feGaussianBlur` on the composited image, or a `blur` that preserves stroke cores).
2. **Text shaping differs from PowerPoint's Arial.** The reference's `Ex)` advance is ~20%
   tighter than Inkscape/HarfBuzz Arial, and `)` + `D` kerning differs. Suggested: expose
   `kerning=0|1` / `textLength` / per-run `dx` on `text`, or a `font="Arial"` hinting mode
   that matches Office metrics.
3. **No per-edge dash phase for `rect`.** One `dashoffset` cannot phase-match all four
   edges of a dashed rounded rect; the reference's top/right/bottom dash phases differ.
   Suggested: `dashoffset` per side, or allow `line`/`path` with `dash` to build the
   container (already possible, but verbose for rounded corners).
4. **`arrow_size` is multiplied by `stroke-width`** (SVG marker default
   `markerUnits="strokeWidth"`). With `sw=2.6`, `arrow_size=11` produced a ~30 px arrowhead;
   the reference's ~10 px head required `arrow_size=4.2`. Suggested: document this or add
   `arrow_units=userSpaceOnUse` so `arrow_size` is in px.
5. **Rotated `text` (`rot=-90`) is not documented in the cheatsheet** (it works, as used by
   T03 and here for `Value`), and `align=end` (not `align=right`) is the right-align
   keyword; the cheatsheet only lists `align=middle`. Suggested: document `align=end` and
   `rot` on `text`.
6. **Small chart tick labels (6.5 px) cannot match the reference's taller/narrower chart
   font.** The reference chart labels are ~8 px tall but only ~13 px wide for `2013`
   (a condensed chart font); Arial at 6.5 px matches the width but is 5 px tall. Suggested:
   a `font="Calibri"`/condensed chart font option is already available via literal font
   passthrough, but the reference chart font could not be identified from the JPEG.

## Notes

- No shared engine, script, test, threshold, or CI file was modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run; only the
  candidate and this report are committed.
- `pixel_gate` is still false (SSIM 0.7906 vs 0.85); no SVG was exported.
