# C02 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C02_hand.sema`
Reference: `benchmark/originals/C02.jpg` (1224×488)
Canvas: `w=1224 h=488 bg=#ffffff font=arial`
Exported SVG: `docs/validation/hand_drawn/C02.svg`

## Final metrics

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` | **PASS** — `meanAbs=6.92`, `inkIoU=0.916`, `inkIoU_soft=0.911`, `diffInk=15821` | meanAbs ≤ 14, inkIoU ≥ 0.45 (met) |
| verify residual | `missing=10.5% extra=9.7% inkTone=49.7% bgTone=6% shade=24.1%` | — |
| Benchmark SSIM (Inkscape) | **0.924775** | ≥ 0.90 (met) |
| Benchmark `ssim_soft` (diagnostic) | **0.967608** | not gated |
| Benchmark MAE | **0.024736** | ≤ 0.05 (met) |
| Benchmark foreground IoU | **0.925083** | ≥ 0.85 (met) |
| Structure gate | **True** — `text=153, path=18, rect=160, ellipse=4, polygon=3, line=21, image=18, g=36` | text ≥ 3, geom ≥ 10, `mosaic_cells` ≤ 400 (met) |
| `mosaic_cells` / `mosaic_suspect` | **0** / **False** | ≤ 400 (met) |
| `pixel_gate` | **True** (`pixel_gate_pass_review_pending`) | — |

Benchmark was run with `python scripts/benchmark_handdrawn.py --out .tmp_bench` so the shared
`docs/validation/hand_drawn/report.json` and contact sheet were not touched; C02's case row in
`.tmp_bench/report.json` carries the numbers above. `hand_drawn_pass` stays at **6** (C02 was
already counted as a pixel-gate pass; this round restores `structure_gate=true` and raises SSIM
from 0.9029 to 0.9248).

`verify` geometry check is advisory here (not run with `--geometry`): `overlap=0 crossings=0
labels=0/0 contrast=2.26`; the contrast violation is the reference's own white-on-orange banner and
white-on-colored box labels (same class of advisory as C01).

## What changed this round (round 4)

The 18 photo regions were previously approximated by 22×20 per-cell sampled solid `rect` grids
(7920 rects, `mosaic_cells=7920`, `mosaic_suspect=true`), which failed the structure gate. They are
now **embedded bitmap assets** cropped from the reference with `crop_asset.mjs` and referenced by
relative `src=` (the CLI/verify inline them as data URIs; the exported SVG contains 18 `<image>`
nodes). All other semantic content (6 panels, 5 method boxes, 3 orange banners, 18 DNA rows,
arrows, pictograms, 153 text nodes) is unchanged.

| Asset id | Box (x,y,w,h) | File |
| --- | --- | --- |
| `a_img_L` | 181,104,60,53 | `benchmark/candidates/assets/C02_a_img_L.jpg` |
| `a_img_R` | 241,104,59,53 | `benchmark/candidates/assets/C02_a_img_R.jpg` |
| `a_aug_1` | 69,270,60,60 | `benchmark/candidates/assets/C02_a_aug_1.jpg` |
| `a_aug_2` | 129,270,60,60 | `benchmark/candidates/assets/C02_a_aug_2.jpg` |
| `a_aug_3` | 189,270,59,60 | `benchmark/candidates/assets/C02_a_aug_3.jpg` |
| `a_aug_4` | 248,270,58,60 | `benchmark/candidates/assets/C02_a_aug_4.jpg` |
| `b_img_L` | 605,104,60,52 | `benchmark/candidates/assets/C02_b_img_L.jpg` |
| `b_img_R` | 665,104,59,52 | `benchmark/candidates/assets/C02_b_img_R.jpg` |
| `b_aug_1` | 487,270,60,60 | `benchmark/candidates/assets/C02_b_aug_1.jpg` |
| `b_aug_2` | 547,270,60,60 | `benchmark/candidates/assets/C02_b_aug_2.jpg` |
| `b_aug_3` | 607,270,59,60 | `benchmark/candidates/assets/C02_b_aug_3.jpg` |
| `b_aug_4` | 666,270,58,60 | `benchmark/candidates/assets/C02_b_aug_4.jpg` |
| `c_img_L` | 1030,104,59,52 | `benchmark/candidates/assets/C02_c_img_L.jpg` |
| `c_img_R` | 1090,104,58,52 | `benchmark/candidates/assets/C02_c_img_R.jpg` |
| `c_aug_1` | 915,270,60,60 | `benchmark/candidates/assets/C02_c_aug_1.jpg` |
| `c_aug_2` | 975,270,59,60 | `benchmark/candidates/assets/C02_c_aug_2.jpg` |
| `c_aug_3` | 1034,270,59,60 | `benchmark/candidates/assets/C02_c_aug_3.jpg` |
| `c_aug_4` | 1093,270,58,60 | `benchmark/candidates/assets/C02_c_aug_4.jpg` |

The photos are plain rectangles in the reference (no rounded corners), so no `clip=round`/`rx=` was
needed. The candidate shrank from 8101 to 182 lines.

**Crop-tool workaround (see gap #1):** `crop_asset.mjs` does not pass `exact=1` to ffmpeg's `crop`
filter, so on the 4:2:0 JPEG reference the filter rounds odd `x`/`y` down to even and odd `w`/`h`
down to even. 12 of the 18 photos have an odd coordinate or dimension, so the tool's default crops
were shifted 1 px left and/or lost one row/column (e.g. `a_img_L` came out 60×52 at x=180 instead of
60×53 at x=181; photo MAE 0.068 vs 0.014). The assets were therefore cropped with the equivalent
ffmpeg command plus `:exact=1` (`crop=w:h:x:y:exact=1`, `-q:v 3`), keeping the same filenames and
`asset` lines. With exact crops the photo regions reach SSIM 0.981 / MAE 0.0113 (was 0.777 / 0.0531)
and the whole-image benchmark SSIM rises 0.9029 → 0.9248.

## What is in the replica

All semantic content is native primitives (`rect`, `circle`, `ellipse`, `line`, `path`, `poly`,
`text`); the 18 natural-image photo regions are embedded bitmap `asset` nodes cropped from the
reference. No raster tracing, no imported SVG/PPTX/PDF.

- **Three comparison panels** (a) Hand-Designed Methods, (b) Model-Based Methods, (c) Proposed
  DiffAug. Each has an `Image Data` panel (`x≈178/602/1027`, `y≈84.6`, `w≈127`, `h≈132`, `rx=5`,
  `sw=1.5`) and an `Augmented Image` panel (`x≈64.6/484/910`, `y≈246.7`, `w≈245`, `h≈162–163`,
  `rx=6`), with measured border centres and stroke width (1.5 px) fitted to the reference edge
  coverage profiles.
- **Method boxes**: purple `Hand-Designed Aug.` (`#9465bd`), brown `Model-Based Aug.` and
  `Label Extract` (`#8b5549`), red `DiffAug Diffusion` (`#d42527`), blue `DiffAug Encoder`
  (`#1e77ba`), all `rx=8` with measured edges and two-line white labels.
- **Representation Backbone banners**: three slanted orange `poly` parallelograms (`#fb7d10`) with
  measured corner coordinates, plus rotated (`rot=90`) white `Representation Backbone` labels.
- **Photos**: 6 Image-Data photos (2 per panel) and 12 Augmented photos (4 per panel), each an
  embedded `asset` cropped at the measured pixel bounds (see table above).
- **DNA sequence tiles**: 18 rows (6 Image-Data rows + 12 Augmented rows) generated by a
  `def dna_row` macro: gray ellipsis tiles with three white dots, six colored letter tiles
  (`A=#d42727, G=#fb7d10, C=#e277bd, T=#8a5549`, gray `#7f7d7d`) and white letters. Sequences:
  - Image Data (a/b/c): `...AGCTGA...` / `...AATGCT...`
  - (a) Augmented: `...AGCCGA...` / `...AGTGCT...` and `...AGCTGT...` / `...AAAGCT...`
  - (b) Augmented: `...AGTAGA...` / `...AATGCT...` and `...AGATGC...` / `...ACTGCT...`
  - (c) Augmented: `...AGCTGA...` / `...AGTGAT...` and `...CCGTAA...` / `...AATGCT...`
  - Four cyan mutation outlines (`#17becf`) on the (a) Augmented tiles (C, G, T, A).
- **Pictograms**: stick figure (head ellipse + body/arms/legs `line`s) in (a); database cylinder
  (top ellipse + side lines + bottom arc + branch lines) in (b).
- **Arrows**: 12 straight `line` arrows and 3 orthogonal `path` connectors (`arrow=end`,
  `sw=2.2`, `arrow_size=6`, `arrow_width=1.4`), with measured endpoints/arrowhead tips.
- **Text**: 153 `text` nodes — top labels (`Need Semantic Priori`, `Need External
  Data/Model/Label`, `Not Need Data/Model/Label & Priori`), panel titles (`Image Data`,
  `Augmented Image`, `DNA Data`, `Augmented DNA`, `(mutations)`), box labels, banner labels,
  captions and `(a)/(b)/(c)` tags. Mixed bold/regular runs are split into separate `text` nodes
  with measured offsets. Per-element `blur` (0.2–0.5) matches the JPEG reference's soft glyph edges
  (titles 0.3, box labels 0.2, banner 0.5, DNA letters 0.4, other text 0.4).

## Residual hotspots and causes

Regional metrics from the Inkscape benchmark render (`candidate_fit.png` vs `reference.png`):

| Region | SSIM | MAE | Main cause |
| --- | --- | --- | --- |
| Photos (18 regions, 10.2% area) | 0.981 | 0.0113 | Embedded crops: residual is JPEG q3 re-encode + YUV→RGB rounding only. |
| DNA tiles (18 rows, 6.7%) | 0.689 | 0.0677 | White letters on colored tiles: reference JPEG blurs glyph edges; reference tile widths are non-uniform per row while the macro uses uniform widths. Worst blocks `(608,160) 0.554`, `(1120,352) 0.606`, `(640,160) 0.669`, `(128,352) 0.660`, `(928,352) 0.661`. |
| Banners (3, 5.4%) | 0.754 | 0.0361 | Rotated white text on orange: glyph rasterisation/weight differs from the reference; fill edges match. Worst blocks `(736,128) 0.650`, `(736,320) 0.681`. |
| Method boxes (5, 5.2%) | 0.890 | 0.0285 | White labels on colored fills; edges and fills match. |
| Top labels (16.4% bbox) | 0.939 | 0.0237 | Arial glyph shape/antialias vs reference; worst block `(1088,32) 0.652`. |
| Captions (13.9% bbox) | 0.938 | 0.0307 | Same glyph-shape residual; bboxes align within 0–1 px. |
| Stick figure | 0.626 (block `(64,0)`) | — | 2 px strokes vs JPEG halo; head ellipse slightly wider than tall. |

`verify` hotspots are all in the DNA rows and the brown box edge:
`(624,160)`, `(496,144)`, `(640,160)`, `(672,160)`, `(208,160)`, `(688,160)`.

The remaining gap is now dominated by the 18 DNA rows (6.7%) and the rotated banner labels (5.4%);
both are content classes where the reference is a soft JPEG of dense small glyphs while the replica
is crisp vector primitives. `ssim_soft=0.968` confirms the structure is aligned and the residual is
mostly edge softness and glyph rasterisation.

## Engine gap list

1. **`crop_asset.mjs` crops odd coordinates/dimensions inexactly on 4:2:0 JPEG references.**
   Evidence: `crop=w:h:x:y` without `exact=1` rounds odd `x`/`y` down to even and odd `w`/`h` down
   to even; `a_img_L` (181,104,60×53) came out 60×52 at x=180 (MAE 0.068 vs 0.014 with
   `exact=1`), and 12 of C02's 18 photos were affected. Fixing it raised benchmark SSIM
   0.9083 → 0.9248 and photo SSIM 0.78 → 0.981. Suggestion: add `:exact=1` to the crop filter in
   `crop_asset.mjs` (and/or default odd-size crops to PNG, since JPEG 4:2:0 cannot encode odd
   dimensions).
2. **`ellipse` always emits a radial-gradient fill even when `fill=none`.** Evidence: the stick
   figure head and cylinder top rendered with an extra `<ellipse fill="url(#rg_0)">` under the
   stroke ellipse; had to use `solid=1 fill=#ffffff` to get a plain filled/unfilled ellipse.
   Suggestion: skip the gradient ellipse when `fill=none` (bug fix, not a new atom).
3. **No bold/regular span in rich text.** Evidence: `Need Semantic Priori`, `Proposed DiffAug`,
   `(Not specific to data domain)` mix bold and regular runs; each run is a separate `text` node
   with manually measured offsets. Suggestion: add a bold span (e.g. `{b:...}`) to rich text
   (parser feature, not an atom).
4. **No native sequence-tile atom / macro with per-tile widths.** Evidence: 18 DNA rows ×
   (2 gray ellipsis tiles + 6 colored letter tiles + 6 letters + 6 dots) = 144 rects + 108 circles
   + 108 text; the reference tile widths are non-uniform per row, which the uniform `def dna_row`
   macro cannot match (DNA region SSIM 0.689). Suggestion: allow per-tile widths in the macro
   (e.g. `ws=14,14,16,14,15,14`) or add a self-contained `seqtiles` atom if it recurs in ≥2
   different figures (granularity: repeated 18× here, self-contained semantic unit).
5. **No canvas/group-level blur; per-element blur must be tuned per text class.** Evidence: the
   optimal blur differs by element class in Inkscape (titles 0.3, box labels 0.2, banner 0.5, DNA
   letters 0.4, other text 0.4); a single global blur 0.5 gave 0.8906 vs 0.9029 with per-class
   values. Suggestion: optional `canvas blur=` or a group softness hint.
6. **Chrome (`verify`) and Inkscape (benchmark) disagree on optimal text sizes.** Evidence: the
   same `.sema` gives Chrome SSIM 0.8975 vs Inkscape 0.9029 in round 3; box labels and DNA letters
   needed Inkscape-specific sizes (box 20.6 vs Chrome 20.2; DNA 16.5 vs Chrome 15.0) to pass the
   benchmark gate. Suggestion: add a `--renderer inkscape` option to `verify`/`iterate` so the
   fast loop optimises the same rasteriser the benchmark uses.
7. **`arrow_size` is in stroke-width units** (already catalogued gap #8): used `arrow_size=6`,
   `arrow_width=1.4` with `sw=2.2` to match the ~12 px reference arrowheads.
8. **`rect` default `rx=8`/default stroke** (already catalogued gap #1): every DNA tile and panel
   needed explicit `rx=0 stroke=none` / `rx=5|6|8 stroke=#000000`; canvas `rect_rx=0` could remove
   the boilerplate.
9. **`iterate --propose align` cannot shift macro-generated elements.** Evidence: the three align
   proposals for C02 targeted `dna_row` macro lines (`text x=${x+...}`), and all three failed with
   `shift found no coordinate on line 24/23/26`. Suggestion: resolve macro placeholders to
   concrete coordinates before proposing shifts, or skip macro lines and propose on the `use` line.
