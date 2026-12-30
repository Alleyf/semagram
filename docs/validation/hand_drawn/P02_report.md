# P02 hand-drawn replica report

Candidate: `benchmark/candidates/P02_hand.sema`
Reference: `benchmark/originals/P02.jpg` (1155×395, teaser/pipeline pattern, mixed mode)
Canvas: 1155×395, white background, Arial; no embedded bitmap/image nodes.

## Final metrics (round 5)

### Verify (`verify.mjs --fast --strict --ref benchmark/originals/P02.jpg`)

| Metric | Value | Threshold | Result |
| --- | --- | --- | --- |
| meanAbs | **9.04** | ≤ 14 | pass |
| inkIoU | **0.837** | ≥ 0.45 | pass |
| inkIoU_soft | 0.862 | — | — |
| diffInk pixels | 19,648 | — | — |
| compile | ok, 1155×395 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 4.67 | — | advisory |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`).

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Value | Mixed gate | Result |
| --- | --- | --- | --- |
| SSIM | **0.8529** | ≥ 0.85 | **pass** |
| MAE | **0.0284** | ≤ 0.07 | pass |
| foreground IoU | **0.8768** | ≥ 0.80 | pass |
| ssim_soft (diagnostic) | 0.9290 | — | — |
| structure gate | **true** | text ≥ 3, geom ≥ 10, no image | pass |
| mosaic_cells / flat_assets | 0 / 0 | ≤ 400 / 0 | pass |
| pixel_gate | **true** | all of the above | **pass** |

Structure counts: 99 text, 27 path, 32 rect, 33 line, 0 image. Status:
`pixel_gate_pass_review_pending`. SVG exported to `docs/validation/hand_drawn/P02.svg`.

## What was drawn

All geometry was measured from the reference with `probe.mjs` plus pixel scans of the
raw RGB dump (no tracing/vectorization, no imported geometry).

- **Group containers**: two dashed rounded rects (`Part A` x=30.7..724.9, `Part B, C, and D`
  x=732.7..968.1, y=56.3..373.7, `#d9dee2`, `sw=1.9`, `dash="6,3"`), plus the two top
  pills (`Part A`, `Part B, C, and D`, `#cde2fe`).
- **Step pills**: Step 1–4 (`#6eaef8`) and the yellow `Evaluation` pill (`#fee141`).
- **Panels**: four blue-bordered step panels (`#7cace2 sw=1.9`, rx=8) and the yellow
  Evaluation panel (`#f0dc80 sw=1.9`), all at measured 0.1 px bounds.
- **Step 1**: title pill, blue example box (`#0f70e3`) with two white lines, and the
  2-column × 8-row table (header `#cfe2fb`, 1 px `#222222` grid at measured row
  positions, 7 year rows with the base values 9.9568363874 … 8.7489166931).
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
- **Connectors**: Step1→Step2 straight arrow, Step2→Step3 elbow arrow (extended to
  x=517 inside the Step 3 panel), Step3→Step4 straight arrow, Step4→MLM elbow arrow,
  MLM→TBE Metrics down arrow (`#3b4046 sw=2.6`, `arrow_size=4.2 arrow_width=1.5`),
  and the `Times 100` blue pill.

## Round 5 changes and measured gains

Round 5 kept the existing layout and fixed measured geometry/colour offsets. Each step
was evaluated on the benchmark SSIM (mixed gate 0.85):

| Change | SSIM before → after | Gain |
| --- | --- | --- |
| Baseline | 0.7906 | — |
| Top pill fill `#c2d4eb/#c1d3ea` → `#cde2fe` (measured median) | 0.7906 → 0.7914 | +0.0008 |
| Text colour `#111111` → `#000000` (reference text cores are darker) | 0.7914 → 0.7919 | +0.0005 |
| Panel borders re-measured to 0.1 px (x/y/w/h) and `sw=1.5` → `1.9` | 0.7919 → 0.8126 | **+0.0207** |
| Dashed containers re-measured (`sw=1.2` → `1.9`, bounds) | 0.8126 → 0.8143 | +0.0017 |
| Table grids: 1 px `#222222` lines at measured row positions (18.86 px pitch), table bounds, header height, row baselines | 0.8143 → 0.8265 | **+0.0122** |
| All filled rects re-measured to 0.1 px (top pills, step pills, title pills, blue boxes, eval boxes, MLM, Times 100) | 0.8265 → 0.8413 | **+0.0148** |
| Text alignment + `scale_x` on blue-box lines, `Part B, C, and D`, `Chart-to-Table`, `Translation`; chart axes positions/colours; elbow arrow extended to x=517; arrow4/arrow5 x shifts | 0.8413 → 0.8446 | +0.0033 |
| Reverted harmful text shifts (`Generate Base Table`, `Generate Chart Images`, `• Dot`, Step 4 `scale_x`, `Times 100`, `MLM`) | 0.8446 → 0.8492 | +0.0046 |
| Chart 3 line colour/width (`#f2e8ad sw=1.5`) | 0.8492 → 0.8493 | +0.0001 |
| Fill colours `#6eaef8` / `#0f70e3` / `#fee141` | 0.8493 → 0.8499 | +0.0006 |
| Chart x-axis labels moved up 3 px (`y=349` → `346`) | 0.8499 → **0.8529** | +0.0030 |

The dominant insight: the reference's edges are not simply blurred candidate edges — the
candidate's 1.5 px strokes were rendered as 2 px at 50 % coverage while the reference
uses ~1.9 px strokes centred 0.3–0.9 px lower/right, and the table grid is a crisp 1 px
`#222` line at integer pixels. Matching edge centres and stroke widths (not blur) gave
+0.05 SSIM.

## Residual hotspots and causes

Verify hotspots are the Evaluation metrics list (`(1008,304)`, `(1056,112)`, `(1072,288)`,
`(1008,320)`, `(1024,112)`, `(1040,304)`): the superscript/subscript `TBE`/`F1` runs and
`RMS`/`TBE-Raw` glyph advances differ by 1–2 px from PowerPoint's hinting.

Benchmark SSIM loss is now spread across:

| Region | Local SSIM | Main cause |
| --- | --- | --- |
| Step 1 / Step 2 blue box text | 0.55 / 0.55 | 14.5–14.8 px white Arial; per-glyph hinting advances differ (e.g. `1` is ~1 px narrower in the reference), JPEG softens edges. |
| Step 4 blue box text | 0.57 | Same; `scale_x` on the whole line did not help because the width error is per-glyph. |
| Tables 1 & 2 | 0.665 / 0.677 | 12.5 px Arial digits; row 2 (`6.7121211059`, three `1`s) is ~7 px narrower in the reference due to hinting. |
| Evaluation title / metrics list | 0.80 / — | 15.2 px and 11.2 px Arial; superscript/subscript positions and glyph widths differ. |
| Chart 4 | 0.745 | 1.2 px pale polylines; reference lines are JPEG-washed and the 3 series vertices differ by 1–2 px. |
| Chart 3 | 0.875 | 1.2 px pale polyline; vertex positions differ by ~1 px. |
| Dashed containers | — | Reference dash phase is arbitrary per edge; one `dashoffset` cannot phase-match all four edges. |

What was tried and rejected this round (all measured on the benchmark SSIM):

- **Dash offset/period**: `dashoffset=4.7/5.7` aligned the top edge but misaligned the
  other three (0.8143 → 0.8108–0.8130); `dash="6,3.1"` gave 0.8130. Kept `dash="6,3"`.
- **Global blur**: Gaussian σ=0.2–1.2 on the candidate peaks at 0.799 (σ=0.5); text-only
  blur peaks at 0.795. Blur is not the lever.
- **Chart 4 line colour/width** (`#e494b6/#e6cc82/#deb999 sw=1.5`): 0.715 → 0.710
  because the vertices are off by 1–2 px, not the colour.
- **Per-element `scale_x` on Step 4 text**: 0.573 → 0.568; reverted.
- **`scale_x` on `Times 100`** (0.955) and moving `MLM` by (−1,−1): both slightly
  negative; reverted.
- **Shifting `Generate Base Table` / `Generate Chart Images` +1 px**: 0.837 → 0.802 in
  the titles region; reverted (bbox threshold was biased by JPEG blur).

## Engine gaps found while replicating P02

1. **No global/canvas blur or edge-soften primitive.** `blur=<px>` exists per element,
   but blurring the candidate lowers SSIM (0.7906 → 0.799 at best); the reference's
   softness comes from JPEG, not a Gaussian PSF. Suggested: a canvas-level `soften=<px>`
   or an edge-only blur.
2. **Text shaping differs from PowerPoint's Arial.** The reference's per-glyph advances
   are hint-rounded differently (e.g. `1` is ~1 px narrower, `0` ~1 px wider), so a
   centred string drifts by up to 7 px in the middle (`6.7121211059`). `scale_x` is
   uniform and cannot match per-glyph hinting. Suggested: `kerning=0|1` / `textLength` /
   per-run `dx`, or an Office-metrics hinting mode.
3. **No text stroke / weight between 400 and 700.** Reference text cores are slightly
   darker/bolder than Inkscape's Arial 400; `stroke` on `text` is not supported.
4. **No per-edge dash phase for `rect`.** One `dashoffset` cannot phase-match all four
   edges of a dashed rounded rect.
5. **`arrow_size` is multiplied by `stroke-width`** (SVG marker default
   `markerUnits="strokeWidth"`). With `sw=2.6`, `arrow_size=4.2` gives the reference's
   ~10 px head. Suggested: document this or add `arrow_units=userSpaceOnUse`.
6. **Rotated `text` (`rot=-90`) is not documented in the cheatsheet** (it works, as used
   here for `Value`), and `align=end` (not `align=right`) is the right-align keyword.
7. **Small chart tick labels (6.5 px) cannot match the reference's taller/narrower chart
   font.** The reference chart labels are ~8 px tall but only ~13 px wide for `2013`.

## Notes

- No shared engine, script, test, threshold, or CI file was modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run; only the
  candidate, SVG, and this report are committed.
- `pixel_gate` is now **true** (SSIM 0.8529 ≥ 0.85, IoU 0.8768 ≥ 0.80, MAE 0.0284 ≤ 0.07).
