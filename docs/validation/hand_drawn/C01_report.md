# C01 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C01_hand.sema`
Reference: `benchmark/originals/C01.jpg` (1148×496)
Canvas: `w=1148 h=496 bg=#ffffff font=arial`
Exported SVG: `docs/validation/hand_drawn/C01.svg`

## Final metrics (round 5)

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --ref C01.jpg --fast --strict` | **PASS** — `meanAbs=9.39`, `inkIoU=0.747`, `inkIoU_soft=0.744`, `diffInk=27994` | meanAbs ≤ 14, inkIoU ≥ 0.45 (met) |
| Benchmark SSIM | **0.850234** | ≥ 0.85 (met) |
| Benchmark MAE | **0.033319** | ≤ 0.07 (met) |
| Benchmark foreground IoU | **0.805064** | ≥ 0.80 (met) |
| `ssim_soft` (diagnostic) | **0.927045** | — |
| Structure gate | **True** (text=114, path=60, rect=30, polygon=14, line=34, image=2, g=12) | met |
| `mosaic_cells` / `mosaic_suspect` | **0 / False** | ≤ 400 (met) |
| `flat_assets` | **0** | none (met) |
| `pixel_gate` | **True** (`pixel_gate_pass_review_pending`) | — |

`hand_drawn_pass` in `docs/validation/hand_drawn/report.json` rose from 5 to 6 with C01 passing
the mixed pixel gate.

`verify` geometry check is advisory here (not run with `--geometry`): `overlap=0 crossings=0
labels=0/0 contrast=1.58`; the contrast violations are the reference's own white-on-green
`02380 557723` label (ratio ~1.6) and the green `#Tokens` labels on white.

## What changed in round 5

Baseline at start of round: SSIM 0.7911 / IoU 0.7479 / MAE 0.0428; verify meanAbs 11.84 /
inkIoU 0.672.

| Change | Effect |
| --- | --- |
| **Photo asset**: replaced the ~30-rect building approximation with a lossless 1:1 PNG crop of the reference photo (`crop_asset.mjs --box 804,85,132,86` → `assets/C01_photo.png`, `asset` primitive). Red highlight box and in-photo arrow segments are baked into the crop; outside arrow segments redrawn from x=935 to the arrowheads; green box moved to measured `x=943 y=108 w=54 h=15 fill=#75e1c1`. | Photo SSIM 0.35→0.98, IoU 0.93→0.998; overall SSIM +0.013, IoU +0.005. |
| **Python logo asset**: replaced the crude rounded-rect logo with a lossless crop (`--box 1087,207,46,47` → `assets/C01_pylogo.png`). | Logo SSIM 0.34→0.96; `r_mid_code` +0.12. |
| **SFT/GRPO icons**: measured 7 nodes (was 6; missing middle-lower node), 10 edges (was 8), node `r=6.5 sw=3`, exact centers `(100.5,45.5)…`; GRPO color `#9a5a5a`. | `left_icons` SSIM 0.78→0.88, IoU 0.44→0.86; overall SSIM +0.012. |
| **ARM2 icon**: node centers corrected (`x=99.7/68.1/135`), 13 edges (removed false LT–B, added T–MU and ML–B), `r=6.5 sw=2.2`, colors `#ff663d/#76c3fb/#f4c51d`. | `icon_arm2` SSIM 0.78→0.87, IoU 0.73→0.84. |
| **Blue arrows**: `sw=3 arrow_size=3.2`, y+0.5, x2=358.5. **Gray arrows**: extended to their true starts inside panels 1/2 at `(412,134)` / `(412,295)`, `sw=4.5 arrow_size=4.2`; third arrow `M 755 361 Q 760 312 790 288 sw=4.2 arrow_size=4.8`. | `arrows_blue` SSIM 0.87→0.95; `arrows_gray` 0.80→0.91. |
| **Legend dots**: `r=5.5`, `cy+0.5`, `cx=x-13.5` (measured 12px dots at x 433–444). | Legend IoU +0.03. |
| **Right-panel text**: `q3` prompt lines rebuilt at measured glyph positions (size 14, baseline 353/373, `∠` as size-9 glyph, literal `\angle`, `$`/`50`/`and`/`60`/`Find` segments); `cot` baselines corrected (l2 419, l3 434, l4 450); code lines shifted 1px (`solution` x=944, `(exterior_ang` x=995, `le…` x=944 y=281, `return`/`x,y` y=296); bottom `</Code>` y 314→311; dashed rule 2 y 321→318; header rule single 1px at y=42.5; token boxes resized (`1074,300,61,17` / `1068,470,67,17`) and text size 8.5→9. | `r_bot_q` 0.62→0.72, `r_mid_code` 0.55→0.70, `r_bot_cot` 0.58→0.64, `r_mid_q` 0.67→0.70. |
| **Prompt font**: gray prompt text (`color=#5a5a5a`) switched to `font="Segoe UI"` (measured glyph widths/heights match the reference face better than Arial); `letter_spacing=0.55` / `0.35` on the two long q3 segments. | `q1_prompt` 0.42→0.62, `q2_prompt` 0.44→0.70, `q3_l1` 0.37→0.69, `q3_l2` 0.51→0.76; overall SSIM +0.006, IoU +0.006. |
| **Geometry diagrams**: geo2 lines `#3a6f8a sw=1.4 arrow_size=4.5`, q line y=438.5, pink chevrons `#d63a78`, math labels size 13.5 at measured positions, numbers size 10 at measured positions; triangle path `sw=1.0 #444444`, arcs `sw=1.2`, labels size 15 with `italic=1` for x/y and baselines +3/+4. | `r_bot_geo` 0.74→0.79, `r_mid_geo` 0.77→0.82. |
| **Charts**: bars resized to measured extents (e.g. panel 1 `592,62,27,61.5` / `644,118,27.5,5.5` / `697,120,27.5,4.5`), blue line `sw=4.2`, grid lines moved to crisp half-pixel rows with measured colors (`#d2d4d3` top 3, `#e6e6e6` 4th), single axis line at y+0.5 `sw=1.2`. | `chart1` 0.85→0.90, `chart2` 0.85→0.88, `chart3` 0.86→0.85. |
| **Callouts**: yellow fill rects moved to measured bounds (`32,153,236,34` / `18,312,268,33`), shadows widened, warning triangles redrawn at measured apex/base (`46,161 56,177 36,177` / `33,320 46,335 21,335`), `!` recentred. | `callout1` 0.61→0.63, `callout2` 0.62→0.65. |

## Residual hotspots and causes

Benchmark 32×32 SSIM blocks (worst first) and regional metrics:

| Region | SSIM | IoU | Main cause |
| --- | --- | --- | --- |
| Legend text (`480,64` / `480,96` blocks) | 0.26–0.30 | 0.73–0.78 | 12px Arial glyph shapes/kerning differ from the reference face; JPEG halo around thin strokes. |
| Code text (`960,256` / `1024,256`) | 0.30 | 0.66 | 14.7px code glyphs; candidate strokes ~25% heavier than JPEG-soft reference. |
| Right-panel small text (`cot`, `direct`) | 0.64–0.79 | 0.66–0.67 | Crisp vector glyphs vs JPEG-soft reference; 1px baseline/width differences. |
| Donut rings (3 panels) | 0.71–0.78 | 0.85–0.88 | Ring geometry/colors match; residual is JPEG ringing at the 4 ring edges (per-element `blur=` made it worse). |
| Callout text | 0.63–0.65 | 0.87–0.88 | Reference serif bold is taller (cap 14px) but lighter-stroked than Times New Roman Bold at matching width; no font variant tested beat the current one. |
| Left icons / titles | 0.88 | 0.85–0.86 | Remaining 1px node/edge offsets and JPEG halo. |
| Charts | 0.85–0.90 | 0.84–0.91 | Bar/line edges vs JPEG softness; label glyph shapes. |
| Geo2 / triangle | 0.79 / 0.82 | 0.64 / 0.57 | Thin lines and small labels; 1px offsets dominate IoU. |
| Photo | 0.98 | 0.998 | Asset crop is exact; residual is Inkscape resampling at the 1px border. |
| Right panel (overall) | 0.806 | 0.744 | Small text + thin geometry + JPEG softness. |
| Middle panels (overall) | 0.844 | 0.850 | Donut ring edges + legend text. |
| Left column (overall) | 0.912 | 0.831 | Titles + icon edges. |

## Invalid attempts (measured, rolled back)

- **Per-element `blur=0.5` on the 15 donut paths**: SSIM 0.829→0.823 (donut1 0.70→0.61); JPEG
  ringing is not Gaussian softness, so blurring the ring hurt.
- **Global text blur sweep (0.0/0.2/0.6/0.8/1.0)**: 0.4 is optimal overall; 0.6 helped gray prompt
  text with Arial but hurt bold headings and dropped IoU. With Segoe UI, 0.4 remains optimal.
- **Darker text colors** (`#2a6684` blue, `#8a3a32` red): darkest reference pixels are darker,
  but the JPEG average is lighter; darkening the crisp candidate moved away from the mean and
  dropped `r_bot_cot` 0.59→0.57. Reverted.
- **Callout font variants**: Times New Roman normal 21px (c1 0.48), bold 21px (0.46), bold 21
  `scale_x=0.85` (0.52), bold 20 `scale_x=0.9` (0.55), Georgia (0.51), Cambria (0.57) — all below
  the current Times New Roman Bold 18/19.3 (0.63).
- **Alternative fonts for other groups**: Segoe UI/Tahoma/Calibri on `Question:` headers, blue
  headers, legend text, chart labels, and model titles all scored below Arial. Only the gray
  prompt text prefers Segoe UI.
- **Callout word x-shifts** (Format/Collapse/Direct/Long/CoT −1..−3px): callout SSIM dropped
  0.63→0.62 / 0.65→0.64; reverted.
- **Inference header** size 19 / y 34.5: header SSIM 0.80→0.66; reverted.

## Engine gap list (updated)

1. **No canvas-level softness / JPEG-halo model.** Per-element `blur=` is Gaussian and hurts
   large flat shapes; the remaining gap is dominated by JPEG ringing around crisp vector edges
   (donut rings, bars, thin lines, text). A global softness hint or a slight downscale/upscale
   render option would close much of the residual.
2. **`text` has no per-glyph math fallback.** The reference prints a small `∠` (5×4px) inside
   Arial text; we had to emit it as a separate size-9 `text` element. `math` now supports
   `\angle`/`\circ`, but inline mixing with sans text still needs manual splitting.
3. **`font=` literal family works well** (Segoe UI matched the reference prompt face), but
   `weight=` only has normal/bold; the reference's medium-weight serif callout text cannot be
   matched (Times Bold is too heavy, Times Regular too light).
4. **`arrow_size` is in stroke-width units** (already catalogued); still requires trial-and-error
   to match measured head sizes.
5. **`asset` works as intended** for photos and logos (`crop_asset.mjs` lossless PNG, 1:1);
   `flat_assets` correctly stayed 0 for both the photo and the Python logo.
6. **`letter_spacing=`** was essential to match the reference prompt width with Segoe UI; worth
   documenting alongside `scale_x=`.
