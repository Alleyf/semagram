# P01 hand-drawn replica report

Candidate: `benchmark/candidates/P01_hand.sema`
Reference: `benchmark/originals/P01.jpg` (1010×576, pipeline pattern, mixed mode)
Canvas: 1010×576, white background, no embedded bitmap/image nodes.

## Final metrics (round 6)

### Verify (`verify.mjs --fast --strict --ref benchmark/originals/P01.jpg`)

| Metric | Round 5 | Now | Threshold | Result |
| --- | --- | --- | --- | --- |
| meanAbs | 9.84 | **8.84** | ≤ 14 | pass |
| inkIoU | 0.888 | **0.905** | ≥ 0.45 | pass |
| inkIoU_soft | 0.846 | **0.871** | — | — |
| diffInk pixels | 27,665 | **23,378** | — | — |
| compile | ok, 1010×576 | ok, 1010×576 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 7.8 | overlap 0, crossings 0, labels 0/0, contrast 7.8 | — | pass |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`).

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Round 5 | Now | Mixed gate | Result |
| --- | --- | --- | --- | --- |
| SSIM | 0.8315 | **0.8506** | ≥ 0.85 | **pass** (+0.0006 margin) |
| ssim_soft (diagnostic) | 0.9075 | **0.9219** | — | — |
| MAE | 0.0344 | **0.0309** | ≤ 0.07 | pass |
| foreground IoU | 0.9255 | **0.9416** | ≥ 0.80 | pass |
| structure gate | true | **true** | text ≥ 3, geom ≥ 10, no image | pass |
| pixel_gate | false | **true** | all of the above | **pass** |

Benchmark status: `pixel_gate_pass_review_pending`. Structure counts: 177 text, 216 path, 43 rect,
3 polygon, 0 image; `mosaic_cells: 0`, `mosaic_suspect: false`, `flat_assets: 0`.
`hand_drawn_pass` went from 4 to 5. SVG exported to `docs/validation/hand_drawn/P01.svg`.

## What changed this round

All edits are local refinements to the existing `.sema`; no rewrite, no shared files touched.
Measured gains: **+0.0191 SSIM**, −0.0035 MAE, +0.0161 IoU, +0.0144 ssim_soft,
−1.00 meanAbs, −4,287 diffInk. Each item below was measured against the state at the time.

1. **Embedding container half-pixel alignment (+0.00239).** The dashed container was at
   x=199 / y=411; the reference dashes sit 0.7 px right/down. Moved to x=199.7 / y=411.7
   (dash `4.2,2.8` offset 2 unchanged). This was the single largest gain.
2. **z-row box geometry (+0.00350).** Measured border centroids showed the four z-row boxes
   were off by 0.2–0.5 px per edge. Adjusted each box to the measured reference edges:
   z0 `x=702.12 y=202.87 w=260.87 h=32.82`, z_{t-1} `x=703.72 y=294.74 w=260.84 h=31.27`,
   z_t `x=704.77 y=386.23 w=262.71 h=33.67`, z_T `x=700.68 y=487.1 w=260.85 h=32.13`
   (borders `sw=1.5 blur=0.3` from round 6 tuning).
3. **Yellow prediction boxes (+0.00262).** The reference boxes are 1 px taller at the top
   (y=69.5, h=41) and 0.7–1.0 px wider on the right; border `#222222 sw=1.0 blur=0.3`.
   This also fixed the yellow B-channel mean (candidate B=0 vs reference B≈13).
4. **Bracket half-pixel alignment (+0.00091).** The segment brackets, hex bracket and pairing
   bracket were on integer coordinates, so inkscape split each 1 px line across two pixels
   (170/170) while the reference lines are crisp 1 px (117–188). Moved to half-pixel
   coordinates (e.g. hex bracket x=21.5/142.5, vertical x=83.5; pairing bracket
   x=752.5/884.5, y=163.5, vertical x=815.5, sw=1.2).
5. **Pcap stack page shifts (+0.00086).** Pages 2 and 3 were 0.5–1 px too high; shifted
   page 2 +0.5 px and page 3 +1 px (polygons and fold paths).
6. **Curved arrow from hex box to embedding container (+0.00079).** Traced the reference
   curve and fitted a cubic Bézier: `M 147 520 C 145.4 473.4 176.6 456.3 204 428`
   (endpoint was 8 px too high before).
7. **Right-side arrows (+0.00073).** Legend arrows, targeted-noising arrow, z_{t-1}→z_t and
   z_t→z_T arrows had `arrow_size=8` with `sw=1.4–2.0`, giving 11–16 px heads vs 5–7 px in
   the reference; reduced to 4–6 and aligned shafts to the reference pixels (x=705, 780,
   900, 823.5, 821.8). Curved p_θ arrow refit (+0.00029) with `arrow_size=4`.
8. **Left arrows grey shaft + black head (+0.00065).** The reference arrows in the left
   column have grey shafts and black heads; used `arrow_color=#000000` and reduced
   `arrow_size` to 3–6 (pcap→session, split branches, hex→tokenization, token→prediction).
9. **Token text per-token position (+0.00065).** The reference token labels are hand-placed
   and vary by up to 4 px vertically; `tok` macro now takes `tx` and each token has its own
   `tx`/`ty` offset. Also reduced token math size 18.5→16 with `script_scale=0.7` (+0.00056).
10. **Hex box geometry (+0.00048).** Left edge 0.36 px left, bottom 0.2–0.4 px lower.
11. **q formula (+0.00076).** Removed the space after `q`, size 24.5→22, baseline 358→357.
12. **S^{ben}/S^{mal} (+0.00020).** Size 25→23 / 27→24, `script_scale=0.72`, baselines +1/+−1.
13. **Embedding box borders (+0.00110).** `ebox` border `#444444 sw=1.3 blur=0.3` (was
    `#555555 sw=1.0 blur=0.4`); green panel border lightened to `#b0cfa4` (+0.00023).
14. **Selection boxes (+0.00078).** Reference boxes are 1–2 px narrower with lighter
    borders: sel1 `x=745 w=15`, sel2 `x=871.5 w=20`, `#333333 sw=1.3 blur=0.3`.
15. **E_D segment box fill (+0.00010).** The four `E_D` boxes are saturated orange
    (`#f2b084`); `E_S` boxes stay pale (`#f7caad`). Green/yellow box fills nudged to
    `#c4dfb3` / `#ffe696`.
16. **Ellipsis dots (+0.00018).** The `...` dots in the dot panels were 5 px wide and dark;
    reference dots are ~2 px light grey (r=0.9, `#8a8a8a`).
17. **Dotted z0→z_{t-1} arrow (+0.00020).** Shafts shifted +0.5 px, `arrow_size=5`.
18. **BERT arrows (+0.00007).** `#666666 sw=1.2 arrow_color=#000000 arrow_size=7`.

## Remaining mismatch hotspots and causes

Region loss shares (1−local SSIM, 16 px grid; total loss 85,500):

| Region | Share of loss | Main cause |
| --- | --- | --- |
| BERT panel | 32.4% | Visible token rows (crisp glyphs vs JPEG-blurred italic subscripts), mesh bands (52 extracted lines vs ~98 in the reference), hidden rows (only fills drawn; crisp borders/text hurt), arrows. |
| Embedding box | 19.2% | Box math text is ~1.5–2× lighter in ink than the reference (JPEG blur spreads ink); crisp borders vs blurred reference. |
| Right middle | 14.0% | Formulas q(z_t\|z_{t-1}) / p_θ(z_{t-1}\|z_t) (crisp glyphs, fixed subscript scale, narrower spacing than reference), z rows. |
| Right top | 7.7% | Dot panels (dot centres/sizes match; residual is JPEG noise), pairing bracket/text. |
| Mid top | 7.6% | Yellow prediction boxes: B channel has JPEG chroma noise in the reference while the candidate is flat; text weight. |
| Left middle | 6.5% | IPv4 box micro-text, splitting labels. |
| Left bottom | 4.5% | Hex-box text weight, Tokenization label. |
| Left top | 4.5% | Pcap stack fold geometry and text weight. |
| Right bottom | 3.6% | Legend labels and arrows. |

Key quantitative findings:

- **Half-pixel alignment is the dominant lever for thin lines and borders.** Inkscape renders
  a 1 px line at integer SVG x split across two pixels (≈50% coverage each), while the
  reference lines are crisp 1 px at half-pixel coordinates. Fixing the container, brackets
  and z-row boxes accounted for ~0.007 SSIM.
- **The remaining gap is still crisp-vector vs JPEG softness.** `ssim_soft` is 0.922 vs raw
  0.851; the structure term dominates the residual. Global blur (`text blur` 0.5–0.9,
  `rect blur` 0.6–0.8, `math blur` 0.2–0.4, `circle blur` 0.2–0.3) all lost SSIM.
- **Math subscripts and glyph weight are the main text gap.** The reference subscripts are
  ~0.75 scale and the glyphs are heavier; `script_scale` 0.75 on the embedding boxes and
  `\mathit` token subscripts both lost SSIM, so the current 0.64/0.7 values are local optima.
- **Global alignment is exact** (0,0 optimal for every region at 0.25 px resolution).

## Invalid attempts (measured, reverted)

| Attempt | SSIM | Δ vs round-6 start | Why it failed |
| --- | --- | --- | --- |
| Global `text blur` 0.5 / 0.7 / 0.9 | 0.8191 / 0.7989 / 0.7879 | −0.011…−0.042 | Blurring text loses contrast more than it gains structure. |
| Global `rect blur` 0.6 / 0.8 | 0.8205 / 0.8047 | −0.009…−0.025 | Same. |
| `math blur` 0.2–0.4 | 0.8246 | −0.0054 | Math blur is quantized to one filter and over-blurs. |
| `circle blur` 0.2–0.3 | 0.8297 | −0.0003 | Slightly worse. |
| Hidden-row fill `#b4cade` / stroke / text | 0.8275–0.8295 | −0.0005…−0.0025 | Crisp hidden-row strokes/text hurt; current light fill is optimal. |
| Mesh darker (`#aec6da`, blur 0.3/0) | 0.8241–0.8245 | −0.0055 | Current `#b8cfe2 sw=1.0 blur=0.6` is optimal. |
| Cambria Math on math elements | 0.8270–0.8290 | −0.001…−0.003 | Times New Roman matches the reference better. |
| Token math `\mathit` subscripts | 0.8438 | −0.0001 | Slant matches but crisp outlines miss the blurred reference. |
| Embedding box `script_scale` 0.72–0.8 / size 14.5–15 | 0.8348–0.8374 | −0.001…−0.003 | Reference ink is heavier due to blur, not larger glyphs. |
| `text stroke=` faux-bold 0.2–0.4 | 0.8369–0.8408 | −0.003…−0.007 | Over-thickens. |
| p formula size 22–25.5 / x 930–934 | 0.8431–0.8433 | −0.0006…−0.0008 | Current x=928 y=357 size=24 is a local optimum. |
| Header bar resize (w−1, h−1) | 0.8338 | −0.0015 | Gradient fill makes the border centroid measurement biased; current size is better. |
| Session box taller / lighter border | 0.8349–0.8464 | ≤0 | No gain. |
| z0 box widen (old sw/blur) | 0.8329 | −0.0015 | Only helped after the sw=1.5/blur=0.3 retune. |
| IPv4 box1 shrink 0.5 px | 0.8329 | −0.0000 | Neutral. |
| BERT arrows grey shaft + black head | 0.8407–0.8416 | −0.0002…−0.0012 | Grey heads matched better than black at arrow_size 8. |
| Targeted-noising bracket half-pixel | 0.8425 | −0.0004 | Worse. |
| z_{t-1} crescent radius/offset variants | 0.8293–0.8301 | ≤+0.0001 | Reference crescent is a circle split by a ~45° chord; current params are near-optimal. |
| Ellipsis size 28 / letter_spacing 2 | 0.8436 | −0.0003 | Worse. |

## Engine gaps found while replicating P01

1. **Path default `stroke-linecap="round"` silently closes small dash gaps.** The separators'
   `dash="7,2.2"` rendered as nearly continuous lines because round caps extend each dash by
   `sw/2` on both sides. `linecap=butt` fixes it, but the default is surprising for dashed
   paths and dashed rects behave differently (rects use butt).
2. **Integer-coordinate thin lines render split across two pixels.** A 1 px `path` at x=752
   renders as 170/170 on pixels 751–752; the reference crisp line needs x=752.5. This is
   correct SVG rasterization, but a `snap=0.5` or pixel-aligned stroke hint would make
   hand-measured replicas much easier to match.
3. **Math subscripts are fixed at 0.64 scale and upright.** `\mathit` works but `script_scale`
   only applies per element, and multi-character subscripts like `[CLS]` render upright by
   default. The reference uses ~0.75 scale italic subscripts.
4. **No faux-bold for `math`.** `text` supports `stroke=`/`sw=` for heavier glyphs, but `math`
   has no equivalent; the reference math glyphs are ~1.5–2× heavier in ink.
5. **`math blur=` is quantized.** `blur=0.2`, `0.3` and `0.4` all produced identical output
   (SSIM 0.82456), suggesting the math blur filter is snapped to one value.
6. **Arrow markers inherit the stroke colour unless `arrow_color=` is set.** The reference
   arrows are grey shafts with black heads; `arrow_color` works on `path`/`line` but is not
   documented for `path` in the DSL spec.
7. **No mesh / connector-graph primitive.** The attention mesh is still 52 hard-coded
   segments extracted from the reference.

## Notes

- The canvas omits `font` so serif body text and sans headers can coexist.
- No shared engine, script, test, or threshold files were modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run and is left
  modified in the worktree; only the candidate, this report and the exported SVG are committed.
- `pixel_gate` is now **true** (SSIM 0.8506 vs 0.85 mixed gate, MAE 0.0309, IoU 0.9416);
  `docs/validation/hand_drawn/P01.svg` was exported.
