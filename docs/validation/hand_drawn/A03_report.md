# A03 hand-drawn replica report (architecture)

Candidate: `benchmark/candidates/A03_hand.sema`
Reference: `benchmark/originals/A03.jpg` (1070×526, `acl2023-2023.findings-acl.508`)
Canvas: `w=1070 h=526 bg=#ffffff font=times`

## Final metrics

### Verify (`verify.mjs --fast --strict`)

| Check | Result |
|---|---|
| compile | ok, semagram, 1070×526 |
| review | **PASS** — `meanAbs=12.39`, `inkIoU=0.77`, `diffInk=27521` |
| geometry (advisory) | `overlap=0 crossings=0 labels=0/0 contrast=3.59`; advisory: alignment, hierarchy, palette, colorblind |
| overall | `VERIFY PASS [FAST]` (PPTX audit skipped, not delivery-ready) |

### Benchmark (`scripts/benchmark_handdrawn.py`)

| Metric | Value | Gate | Result |
|---|---|---|---|
| SSIM | **0.8219** | ≥ 0.85 | fail |
| MAE | **0.0469** | ≤ 0.07 | pass |
| foreground IoU | **0.9432** | ≥ 0.8 | pass |
| structure gate | **true** | required | pass |
| pixel gate | **false** | required | fail |
| status | `pixel_gate_failed` | — | — |

The candidate is a genuine semantic replica (no embedded images, no raster tracing) and passes verify, MAE, foreground IoU and the structure gate. It does **not** reach the benchmark pixel gate because SSIM is 0.8219 vs the 0.85 threshold; the remaining gap is dominated by font glyph-shape mismatch (see below). Thresholds were not modified.

## Element inventory

Source `.sema` elements (302 lines excluding comments):

| Primitive | Count |
|---|---|
| `rect` | 170 |
| `text` | 61 |
| `path` | 42 |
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
| `path` | 57 |
| `rect` | 172 |
| `polygon` | 12 |
| `ellipse` | 0 |
| `polyline` | 0 |
| `line` | 0 |
| `image` | 0 |
| `g` | 15 |

No `image` elements: all 170 rects, 42 paths, 12 polygons, 2 circles, 61 texts and 11 math expressions are hand-written native primitives. The only macro is `def lock ox=0 oy=0` (body: one rounded rect + one path) instantiated twice with `use lock ox=328 oy=258` and `use lock ox=458 oy=258` for the two padlock icons in panel (a).

## Residual hotspots and unmatched regions

Verify hotspots (16×16 blocks, score → line pair):

| Coordinate | Score | Lines | Cause |
|---|---|---|---|
| (992,64) | 137 | L299, L293 | "Generative Modeling" / `z_T` glyph shapes and 2–3 px vertical offset |
| (432,16) | 118 | L14, L30 | `ℒ_e` calligraphic glyph vs engine math script L |
| (656,64) | 116 | L285, L241 | dashed-box top edge dash phase/length and "Prosody Encoder" glyphs |
| (944,64) | 113 | L293, L292 | "Modeling" glyph shapes |
| (320,16) | 109 | L13, L29 | `ℒ_p` calligraphic glyph |
| (800,240) | 107 | L318, L335 | `p_θ(z_t | z_{t-1})` italic math vs upright bold reference |

SSIM map analysis (final candidate, Python/skimage on the verify PNG):

| Region | Mean SSIM | Note |
|---|---|---|
| dark ink pixels (9.8% of image) | 0.611 | text glyph mismatch dominates |
| non-dark pixels (90.2%) | 0.843 | fills, borders, background |
| far background | ~0.999 | — |
| spectrogram (534,74–620,146) | 0.469 | 6×6 flat color grid vs smooth gradient |
| thumbnails (40,295–215,335) | 0.542 | 4×3 flat color grid vs smooth gradient |
| mask (44,340–223,463) | 0.735 | 3×3 cell grids + red grid; improved from 0.626 |
| waveform (300,415–480,465) | 0.670 | filled envelope poly vs spiky waveform |
| token boxes (44,170–430,235) | 0.683 | bold token glyphs + borders; improved from 0.591 |
| generative model (740,55–1035,280) | 0.678 | text glyphs + dashed border + math |
| right boxes (820,280–995,430) | 0.784 | text glyphs |
| bottom labels (0,480–1070,526) | 0.959 | — |

Worst 16×16 blocks: (656,64) −0.052, (432,16) −0.040, (800,240) −0.037, (992,64) −0.005, (1008,160) 0.004, (320,256) 0.009, (896,384) 0.028, (880,64) 0.029, (672,64) 0.031, (192,112) 0.036. All are text/math glyphs or the dashed border; no single block dominates (top 25 blocks = 15% of total SSIM deficit).

## Engine / workflow gaps

1. **Canvas font vs reference font.** The reference uses a serif face (Times-like) with a wider, lighter glyph set than the engine's Times New Roman. The task default `font=arial` fails verify (meanAbs ≈ 15.6) while `font=times` passes (12.39), so the candidate sets `font=times` on the canvas. This is a deliberate deviation from the `font=arial` default; per-text `font=` overrides are ignored by the engine when the canvas font is `arial` (textFont checks only `sans`/`arial` vs math font), so the canvas-level switch is the only working lever. Suggested atom: honor per-text `font=serif|sans|mono` independently of the canvas default.
2. **Math glyph coverage.** `math` renders single letters italic and lacks upright bold `\mathrm`/`\mathbf`/`\mathcal` variants matching the reference's upright bold tokens and calligraphic `ℒ`. Workaround: token labels (`m_1`, `p_2`, `x_2`, …) were converted to upright bold `text` base + subscript pairs; `ℒ_g/ℒ_d/ℒ_p/ℒ_e` remain `math` and are the worst top-row hotspots. Suggested atom: upright/bold math styles (`\mathrm`, `\mathbf`, `\mathcal`) or a `math style=upright|bold` option.
3. **No heatmap/spectrogram primitive.** Smooth spectrograms (main spectrogram, 4 thumbnails, masked spectrogram) are approximated with coarse flat-color `rect` grids (6×6, 4×3, 3×3). This is semantic but caps region SSIM at 0.47–0.73. Suggested atom: `heatmap`/`spectrogram` with a color ramp and bilinear interpolation, or a `gradient` fill on rects.
4. **No text blur/letter-spacing/weight control.** The reference text is JPEG-blurred and slightly wider; engine text is crisp and has no `letter-spacing`, `blur`, or intermediate weights (weight 500 falls back to 400). Suggested atom: `letter-spacing` and `blur`/`opacity` on text.
5. **`def`/`use` macro syntax.** The macro body has no explicit `end` terminator and relies on indentation; `use` only supports `ox`/`oy` offsets. Documented here because the `lock` macro is the only reuse in the figure.
6. **`rect` defaults.** `rect` defaults to `rx=8` and a visible stroke; every sharp box must explicitly set `rx=0` and `stroke=none`/`stroke=#…`. This is a footgun for hand-drawn replicas but not a blocker.
7. **Geometry check is advisory in fast mode.** `verify --fast --strict` reports `[FAIL] geometry` (contrast 3.59, advisory alignment/hierarchy/palette/colorblind) while still exiting 0 / `VERIFY PASS`; the geometry failure is not actionable against the reference image.

## Primitives and macros used

- `canvas` (size, background, `font=times`)
- `rect` (boxes, token chips, heatmap cells, bars, grid lines; `rx`, `fill`, `stroke`, `sw`, `dash`)
- `path` (arrows with `arrow=end`, connectors, bracket, dashed box, red grid, lock shackle)
- `poly` (prosody/linguistic/speaker trapezoids, VQ 3-D box faces, waveform envelope)
- `circle` (plus node, lock body via rect)
- `text` (labels, upright bold token labels and subscripts, captions)
- `math` (loss labels `ℒ_g/ℒ_d/ℒ_p/ℒ_e`, `z_0/z_T/z_{T-1}`, `q(...)`, `p_θ(...)`)
- `def lock` / `use lock` (2 padlock instances)

## Verification commands

```
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/A03_hand.sema \
  --ref benchmark/originals/A03.jpg --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
```

Final verify: `VERIFY PASS`, `meanAbs=12.39 inkIoU=0.77 diffInk=27521`.
Final benchmark: `ssim=0.8219 mae=0.0469 foreground_iou=0.9432 structure_gate=true pixel_gate=false status=pixel_gate_failed`.
