# A03 hand-drawn replica report (architecture)

Candidate: `benchmark/candidates/A03_hand.sema`
Reference: `benchmark/originals/A03.jpg` (1070×526, `acl2023-2023.findings-acl.508`)
Canvas: `w=1070 h=526 bg=#ffffff font=times`
Exported SVG: `docs/validation/hand_drawn/A03.svg`

## Final metrics

### Verify (`verify.mjs --fast --strict`)

| Check | Result |
|---|---|
| compile | ok, semagram, 1070×526 |
| review | **PASS** — `meanAbs=10.44`, `inkIoU=0.804`, `diffInk=22812` |
| geometry (advisory) | `overlap=0 crossings=0 labels=0/0 contrast=3.59`; advisory: alignment, hierarchy, palette, colorblind |
| overall | `VERIFY PASS [FAST]` (PPTX audit skipped, not delivery-ready) |

### Benchmark (`scripts/benchmark_handdrawn.py`)

| Metric | Value | Gate | Result |
|---|---|---|---|
| SSIM | **0.8544** | ≥ 0.85 | pass |
| MAE | **0.0389** | ≤ 0.07 | pass |
| foreground IoU | **0.9491** | ≥ 0.8 | pass |
| structure gate | **true** | required | pass |
| pixel gate | **true** | required | pass |
| status | `pixel_gate_pass_review_pending` | — | pass |

The candidate is a genuine semantic replica (no embedded images, no raster tracing) and now clears the mixed pixel gate (SSIM 0.8544, MAE 0.0389, foreground IoU 0.9491) as well as the structure gate. Thresholds were not modified.

## What changed in this round

All edits were local refinements measured against the reference with `probe.mjs` and pixel scans; no whole-figure rewrite.

- **Generative Modeling box (b):** title resized/repositioned (`size 23→19.4`, `x 909→894`, `y 76`), box `w/h` +1 px; the five orange `z` bars were narrowed and re-anchored to their measured outer widths/heights (10–14 px wide, 62–64 px tall); `z_0`/`z_{T-1}` labels repositioned; `q(...)` arrow shortened to `786→983`; `p_θ(...)` math enlarged (`16→17`) and re-centered; the two curved arrows from the length regulator were reshaped into S-curves with a vertical stem to the box bottom and smaller arrowheads (`arrow_size=4`); the `p_θ` curve was reshaped.
- **Dashed input box (b):** rect moved/resized to measured bounds (`x=524 y=65 w=206.5 h=90.5 rx=12`); Prosody Encoder trapezoid reshaped to measured corners `(651,73)-(719,90)-(719,132)-(651,149)`; input/output arrows moved to `y=112.5` and shortened; "Prosody" baseline 1 px up.
- **Prosody Encoder (a):** trapezoid reshaped to measured corners `(66,250.5)-(193,250.5)-(202,285)-(57,285)`.
- **Quantized stack:** cell heights corrected (red 22, yellow 24, green 23), yellow fill `#ffc200`, cell text enlarged `14→18` with corrected baselines, dots repositioned.
- **VQ block:** front-face text enlarged `22→24` and moved up 5 px; `...` moved up 7 px with `ls=3.5`; yellow fill `#ffc200`.
- **Lock macro:** body widened `13→15`, shackle shifted; instances moved to `(323,255)` and `(456,256)` to match the reference icons.
- **Boxes/text:** decoder box height `37→36`; Transformer Encoder box `y=340 h=36` and text `size=18.5`; Head boxes `y=52 h=35`; "Perturbation" `ls=0.5`.
- **Tokens:** top row `y=178 h=22`, bottom row `y=209 h=22`, 1 px x shifts, blue box re-anchored.
- **Arrows:** head→loss and decoder→head arrows shifted to measured x positions; straight arrows use `arrow_size=5`; Mel Decoder arrow moved to `y=209`.

## Element inventory

Source `.sema` elements (378 lines, 303 non-comment):

| Primitive | Count |
|---|---|
| `rect` | 170 |
| `text` | 61 |
| `path` | 43 |
| `math` | 11 |
| `poly` | 12 |
| `circle` | 2 |
| `use` (macro `lock`) | 2 |
| `def` (`lock`) | 1 |
| `canvas` | 1 |

Rendered SVG counts reported by the benchmark:

| SVG element | Count |
|---|---|
| `text` | 96 |
| `path` | 60 |
| `rect` | 172 |
| `polygon` | 12 |
| `ellipse` | 0 |
| `polyline` | 0 |
| `line` | 0 |
| `image` | 0 |
| `g` | 15 |

No `image` elements: all rects, paths, polygons, circles, texts and math expressions are hand-written native primitives. The only macro is `def lock` (one rounded rect + one shackle path), instantiated twice for the padlock icons in panel (a).

## Residual hotspots and unmatched regions

Verify hotspots (16×16 blocks, score → line pair):

| Coordinate | Score | Lines | Cause |
|---|---|---|---|
| (432,16) | 118 | L18, L34 | `ℒ_e` calligraphic glyph vs engine math script L |
| (320,16) | 109 | L17, L33 | `ℒ_p` calligraphic glyph |
| (880,352) | 104 | L373, L372 | "Transformer Encoder" glyph shapes |
| (192,112) | 100 | L42, L41 | "Transformer Decoder" glyph shapes |
| (288,256) | 98 | L103, L101 | "Linguistic Encoder" glyph shapes |
| (832,352) | 98 | L373, L372 | "Transformer Encoder" glyph shapes |

Region SSIM (Python/skimage on the verify PNG; benchmark SSIM is slightly higher due to its RGBA pad/composite path):

| Region | Mean SSIM | Note |
|---|---|---|
| dark ink pixels | ~0.65 | text glyph mismatch dominates |
| non-dark pixels | ~0.88 | fills, borders, background |
| far background | ~0.999 | — |
| spectrogram (b) | 0.479 | 6×6 flat color grid vs smooth gradient |
| thumbnails | 0.486 | 4×3 flat color grid vs smooth gradient |
| mask spectrogram | 0.746 | 3×3 cell grids + red grid |
| waveform | 0.719 | filled envelope poly vs spiky waveform |
| token boxes | 0.658 | bold token glyphs + borders |
| generative model | 0.773 | title/q math glyphs, p_θ, curved arrows |
| VQ block | 0.711 | JPEG-blurred edges/colors + text |
| encoders (a) | 0.742 | text glyphs + trapezoid edges |
| right boxes | 0.755 | text glyphs |

Worst 16×16 blocks: (432,16) −0.040, (1008,160) 0.020, (880,352) 0.024, (896,384) 0.028, (192,112) 0.036, (288,256) 0.069. All are text/math glyphs; top 25 blocks = 6.7% of total SSIM deficit, so no single block dominates.

## Engine / workflow gaps

1. **Canvas font vs reference font.** The reference uses a serif face (Times-like) with a wider, lighter glyph set than the engine's Times New Roman. The candidate sets `font=times` on the canvas; per-text `font=` overrides are now honored (canvas only sets the default), but the remaining glyph-shape mismatch is a font-metric difference, not a size error.
2. **Math glyph coverage (top remaining gap).** `math` renders single letters italic and lacks upright bold `\mathrm`/`\mathbf`/`\mathcal` variants in the SVG path (the PPTX OMML path supports them, the SVG renderer does not). The reference's `ℒ_g/ℒ_d/ℒ_p/ℒ_e` and upright bold `z_0/z_T/z_{T-1}` are the worst top-row hotspots. Suggested atom: upright/bold math styles in SVG (`\mathrm`, `\mathbf`, `\mathcal`) or `math style=upright|bold`.
3. **Heatmap palette/geometry.** The new `heatmap values="..."` primitive only offers the engine's `viridis` (and a hot fallback), draws 1 px gaps and `rx=2` cells, and does not match the reference's teal/green spectrogram ramp. The spectrograms therefore remain measured flat-color `rect` grids; a custom color ramp and gapless cells would let `heatmap` replace them.
4. **No text blur/letter-spacing weight control.** `letter_spacing`/`ls` is now used for the VQ dots and "Perturbation"; the reference text is JPEG-blurred and slightly wider, engine text is crisp. Suggested atom: `blur`/`opacity` on text (evaluate carefully to avoid metric gaming).
5. **`def`/`use` macro syntax.** The macro body has no explicit `end` terminator and relies on indentation; `use` only supports `ox`/`oy` offsets.
6. **`rect` defaults.** `rect` defaults to `rx=8` and a visible stroke; every sharp box must explicitly set `rx=0` and `stroke=none`/`stroke=#…`.
7. **Geometry check is advisory in fast mode.** `verify --fast --strict` reports `[FAIL] geometry` (contrast 3.59, advisory alignment/hierarchy/palette/colorblind) while still exiting 0 / `VERIFY PASS`; the geometry failure is not actionable against the reference image.

## Primitives and macros used

- `canvas` (size, background, `font=times`)
- `rect` (boxes, token chips, heatmap cells, bars, grid lines; `rx`, `fill`, `stroke`, `sw`, `dash`)
- `path` (arrows with `arrow=end`/`arrow_size`, connectors, bracket, dashed box, red grid, lock shackle, S-curves)
- `poly` (prosody/linguistic/speaker trapezoids, VQ 3-D box faces, waveform envelope)
- `circle` (plus nodes)
- `text` (labels, upright bold token labels and subscripts, captions; `ls` letter spacing)
- `math` (loss labels `ℒ_g/ℒ_d/ℒ_p/ℒ_e`, `z_0/z_T/z_{T-1}`, `q(...)`, `p_θ(...)`)
- `def lock` / `use lock` (2 padlock instances)

## Verification commands

```
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/A03_hand.sema \
  --ref benchmark/originals/A03.jpg --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
node bin/semagram.mjs benchmark/candidates/A03_hand.sema -o docs/validation/hand_drawn/A03.svg
```

Final verify: `VERIFY PASS`, `meanAbs=10.44 inkIoU=0.804 diffInk=22812`.
Final benchmark: `ssim=0.8544 mae=0.0389 foreground_iou=0.9491 structure_gate=true pixel_gate=true status=pixel_gate_pass_review_pending`.
