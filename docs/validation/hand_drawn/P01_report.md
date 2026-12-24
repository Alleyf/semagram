# P01 hand-drawn replica report

Candidate: `benchmark/candidates/P01_hand.sema`
Reference: `benchmark/originals/P01.jpg` (1010×576, pipeline pattern, mixed mode)
Canvas: 1010×576, white background, no embedded bitmap/image nodes.

## Final metrics (this pass)

### Verify (`verify.mjs --fast --strict`)

| Metric | Previous | Now | Threshold | Result |
| --- | --- | --- | --- | --- |
| meanAbs | 10.87 | **10.85** | ≤ 14 | pass |
| inkIoU | 0.882 | **0.882** | ≥ 0.45 | pass |
| diffInk pixels | 29,314 | **29,297** | — | — |
| compile | ok, 1010×576 | ok, 1010×576 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 1.02 | overlap 0, crossings 0, labels 0/0, contrast 1.02 | — | advisory fail |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`). The geometry step reports
`contrast=1.02` because the faint BERT hidden-layer tokens and attention mesh are
intentionally low-contrast in the reference; overlap and crossing counts are zero. The
`--geometry` flag was not passed, so this is advisory.

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Previous | Now | Mixed gate | Result |
| --- | --- | --- | --- | --- |
| SSIM | 0.8127 | **0.8131** | ≥ 0.85 | **fail** (−0.0369) |
| ssim_soft (diagnostic) | 0.8952 | **0.8958** | — | — |
| MAE | 0.0372 | **0.0371** | ≤ 0.07 | pass |
| foreground IoU | 0.9195 | **0.9195** | ≥ 0.80 | pass |
| structure gate | true | **true** | text ≥ 3, geom ≥ 10, no image | pass |
| pixel_gate | false | **false** | all of the above | **fail** |

Benchmark status: `pixel_gate_failed`. Structure counts: 210 text, 153 path, 43 rect,
3 polygon, 0 image; `mosaic_suspect: false`. The only failing component remains SSIM:
0.8131 vs the 0.85 mixed gate (the vector-mode gate is 0.90; P01 is scored as mixed).
No SVG was exported because the gate was not reached.

## What changed this pass

All edits are local refinements to the existing `.sema`; no rewrite, no shared files touched.
This pass was a diagnostic + micro-fix pass; the measured gains are small (+0.0004 SSIM,
−0.0001 MAE, +0.0006 ssim_soft):

1. **`z_{t-1}` blue crescent shape (main structural fix, +0.0002).** The reference red
   circles are r=9 with a blue crescent at the bottom-right, which is a blue circle of the
   same radius shifted (+3,+5) drawn *behind* the red circle (visible crescent area ≈ 68 px²).
   Replaced the old r=10 red + r=6.5 blue dot with a new `zcres` macro; blue fill `#475ba0`,
   red `#fa0200`.
2. **`z_t` red/blue split angle (+0.0001).** The reference split is a straight diagonal at
   ~53° (red covers ~189° of the circle, blue ~171°), not 45°. Replaced the blue offset
   circle + 45° red half with a full blue circle r=10.5 and a 188.7° red arc
   (`M cx+6.92 cy-7.9 A 10.5 10.5 0 1 0 cx-5.64 cy+8.86 Z`).
3. **Embedding box `te7` alignment.** Green box 7 was 6 px left of the reference
   (ref x 613..655 vs cand 607..649); moved to `x=612.5 w=42 cx=633.5`.
4. **Color calibration.** `gcirc` green fill `#afd6a0` → `#a8d197` (+0.0002); green packet
   panel `#e3f0df` → `#eaf5e5`; red packet panel `#fa9e96` → `#fea098`.
5. **Iterate align accepted edits.** `Embedding` row label x 201.5 → 205.5 and `S^{mal}`
   y 259 → 260 (from `iterate.mjs --propose align`, MAE 10.87 → 10.81 in verify terms).

## Remaining mismatch hotspots and causes

Region loss shares (1−local SSIM, 16 px grid):

| Region | Share of loss | Main cause |
| --- | --- | --- |
| BERT panel | 29.7% | Attention mesh + hidden rows are missing texture (16.6% of total loss); visible token rows are 12.5%. |
| Embedding box | 18.6% | Dashed border phase (5.6%), green row (4.0%), row labels (2.8%), brackets (3.2%). |
| Right middle | 14.3% | `q`/`p` math glyphs, `S^{ben}`/`S^{mal}`, circle edges, arrows. |
| Mid top | 7.8% | Yellow prediction boxes + header bar gradient. |
| Right top | 7.5% | Dot grid, selection boxes, small serif labels. |
| Left middle | 7.3% | 6–11 px micro-text and IPv4 box text weight. |
| Left bottom | 5.1% | Hex-box text weight and Tokenization label. |
| Left top | 4.7% | Pcap stack text and fold geometry. |
| Right bottom | 4.1% | Legend labels and arrows. |

Key quantitative findings from this pass:

- **The BERT mesh/hidden rows are the single largest missing texture.** 25.6% of total
  SSIM loss sits in regions where the candidate is flat (local std < 0.005) but the
  reference is textured (std > 0.01); almost all of it is inside the BERT panel
  (x 320–640, y 224–352). The reference mesh is a faint complete bipartite graph between
  two hidden rows (vertical lines measured at x = 268, 322, 373, 454, 510, 564, 623/624;
  peak darkness 8–13 lum over ~1 px), and the hidden ellipses are visible at ~10–20 lum
  below the panel background. However, drawing the mesh or hidden ellipses at any tested
  colour/width (see invalid attempts) lowers whole-image SSIM: the reference mesh geometry
  does not match the candidate's straight-line graph closely enough, so added ink lands
  where the reference has none. The reference hidden token x positions also differ from
  the visible rows for tokens 3, 4 and 7 (≈373, 454, 624 vs 377, 457, 635), and the mesh
  pattern could not be recovered reliably from the JPEG (line-detection correlation only
  ~0.13).
- **Text weight is systematically lighter than the reference.** Dark-pixel counts inside
  identical bounding boxes are 15–35% lower for the candidate (e.g. `Embedding` 153 vs 193,
  `Malicious` 114 vs 149, `E_{[CLS]}` 42 vs 80, `z_0` 33 vs 62, `BERT` 507 vs 569). The
  reference is a JPEG of a PDF/PowerPoint render, so its glyphs are blurred and slightly
  heavier; Times New Roman regular is the closest installed face, and bold/semibold
  overshoots and changes advance widths (see invalid attempts).
- **Crisp-vs-soft gap.** `ssim_soft` (both images blurred σ=1) is 0.8958 while crisp SSIM
  is 0.8131. The structure is close; the remaining gap is sub-pixel edge/glyph shape
  mismatch amplified by crisp vector edges. Blurring the candidate globally peaks at
  +0.002 (σ=0.3) and then falls; it cannot close the gap.
- **Global alignment is exact** (whole-image SSIM drops from 0.813 to 0.71 at a 1 px shift),
  and most element bounding boxes match within 1 px. The remaining loss is distributed
  across many small glyph/edge mismatches rather than one large misplacement.

## Invalid attempts (measured, reverted)

| Attempt | SSIM | Δ vs baseline | Why it failed |
| --- | --- | --- | --- |
| Visible mesh `#a8bcd6 sw=0.55` (old geometry) | 0.7976 | −0.0151 | Mesh lines land where reference has none. |
| Visible hidden rows `#b9cfe4/#b1c7dc/#a8c0d4` | 0.8107 | −0.0020 | Faint ellipses/labels misaligned; added contrast hurts. |
| Corrected hidden x + visible mesh `#b4c6dc sw=0.45` | 0.8084 | −0.0047 | Line correlation only 0.13; pattern mismatch. |
| Corrected hidden x + visible hidden rows (lighter) | 0.8128 | −0.0000 | Neutral at best. |
| Mesh colour sweep `#bccde2`…`#c4d4e6`, sw 0.35–0.6 | 0.8085–0.8105 | −0.0026…−0.0046 | Monotonic: any visible mesh hurts. |
| `math font="Cambria Math"` on all math labels | 0.8096 | −0.0030 | Heavier glyphs match ink count but shapes/advances misalign. |
| `q`/`p` upright `\mathrm{z}` + U+2212 minus, Times 22 | 0.8116 | −0.0015 | Bbox matches (h 19 vs 18) but ink 165 vs 229; lighter. |
| `q`/`p` Cambria Math upright 21.5 | 0.8117 | −0.0014 | Ink matches (223 vs 229) but glyph shapes still misalign. |
| `q`/`p` bold | 0.8123 | −0.0008 | Overshoots (274 vs 229). |
| `font="Cambria"` on all serif text | 0.7766 | −0.0365 | Different metrics shift every label. |
| `weight=semibold` on serif text | 0.7782 | −0.0349 | Inkscape snaps to bold; advances change. |
| `blur=0.3` on all text/math | 0.8131 | +0.0003 | Negligible. |
| Right-column arrows black `sw=2`, `arrow_size=9` | 0.8124 | −0.0007 | Larger arrowheads + longer shafts overshoot; per-arrow tests neutral. |
| Embedding dash `4,3.2` offset −2 / `4.2,3` | 0.8128–0.8129 | −0.0002 | Top edge phase fixed, bottom/side phases still drift. |
| Row labels `Embedding`/`Segment` moved to ref left edge | 0.8115 | −0.0016 | Candidate glyphs narrower; left-edge match misaligns right side. |
| Token fill `#00b1f0` / stroke `#0a6a94` | 0.8122–0.8126 | −0.0005…−0.0003 | Ref fill is brighter but JPEG-blurred; crisp brighter fill hurts. |
| BERT panel fill `#c2d8eb`…`#c4daee` | 0.8126–0.8131 | ≤ 0 | `#c4dbed` already optimal. |
| Header gradient `#a3afdf->#8198ce` | 0.8131 | 0.0000 | Neutral. |

## Engine gaps found while replicating P01

1. **No group/canvas blur or soften primitive.** `blur=` works per element, but the
   reference's JPEG softness is global; per-element blur on text gave only +0.0003 and
   global shape blur is negative. A canvas-level blur would let a replica match the
   reference's edge softness without touching geometry.
2. **No text stroke / semibold weight for Times New Roman.** `weight=500/600` snaps to
   regular or bold in Inkscape (no medium face); the reference glyphs are 15–35% heavier
   than regular but well below bold. A `stroke=` on text (or a synthetic weight) would
   close this systematically across all 210 text elements.
3. **`math` has no per-element `font=` in the old report — now supported**, but Cambria
   Math's italic glyphs (swash `z`, curly `q`) do not match the reference's upright `z` +
   italic `q`/`p`; the engine's `\mathrm{}` works, and U+2212 minus is needed for the wide
   minus (ASCII `-` renders as a short hyphen). Worth documenting in the DSL spec.
4. **No sub-pixel line placement for 1 px strokes.** The reference mesh verticals sit at
   x = 268, 322, 373, 454, 510, 564, 623.5; the engine's `path` accepts decimals but
   Inkscape's anti-aliasing puts a 0.45 px line at the nearest half-pixel, so matching
   faint 1 px lines requires 0.5 px nudges per line.
5. **Dashed rounded rect phase is not controllable per edge.** The reference embedding
   border has top and bottom dashes in phase (period 7.2, dash 4); a single SVG `rect`
   path cannot satisfy both because the perimeter is not a multiple of the period.
   Separate per-edge dashed paths (or a `dash_phase` per side) would fix the 5.6% loss
   in the border band.
6. **No faint-mesh / low-opacity line primitive.** The reference attention mesh is a
   low-contrast graph; `stroke` + `sw` can approximate it, but without a way to match the
   exact connection pattern (or a `mesh` primitive with random/partial edges) the added
   lines hurt SSIM. A `mesh` primitive with a deterministic edge subset would help.
7. **`rect` default `rx=8`** still catches hand-written boxes that omit `rx`; explicit
   `rx=0` is required (already fixed for the IP/hex boxes).

## Notes

- The canvas omits `font` so serif body text and sans headers can coexist.
- No shared engine, script, test, or threshold files were modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run and is left
  modified in the worktree; only the candidate and this report are committed.
- `pixel_gate` is still false (SSIM 0.8131 vs 0.85 mixed gate); no SVG was exported.
