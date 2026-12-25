# P01 hand-drawn replica report

Candidate: `benchmark/candidates/P01_hand.sema`
Reference: `benchmark/originals/P01.jpg` (1010×576, pipeline pattern, mixed mode)
Canvas: 1010×576, white background, no embedded bitmap/image nodes.

## Final metrics (this pass)

### Verify (`verify.mjs --fast --strict`)

| Metric | Previous | Now | Threshold | Result |
| --- | --- | --- | --- | --- |
| meanAbs | 10.85 | **10.73** | ≤ 14 | pass |
| inkIoU | 0.882 | **0.882** | ≥ 0.45 | pass |
| inkIoU_soft | 0.832 | **0.837** | — | — |
| diffInk pixels | 29,297 | **29,297** | — | — |
| compile | ok, 1010×576 | ok, 1010×576 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 1.02 | overlap 0, crossings 0, labels 0/0, **contrast 7.8** | — | **pass** |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`). The geometry step now also
passes (contrast 7.8 vs 1.02 before) because the BERT attention mesh is visible again.

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Previous | Now | Mixed gate | Result |
| --- | --- | --- | --- | --- |
| SSIM | 0.8131 | **0.8195** | ≥ 0.85 | **fail** (−0.0305) |
| ssim_soft (diagnostic) | 0.8958 | **0.8992** | — | — |
| MAE | 0.0371 | **0.0367** | ≤ 0.07 | pass |
| foreground IoU | 0.9195 | **0.9195** | ≥ 0.80 | pass |
| structure gate | true | **true** | text ≥ 3, geom ≥ 10, no image | pass |
| pixel_gate | false | **false** | all of the above | **fail** |

Benchmark status: `pixel_gate_failed`. Structure counts: 178 text, 206 path, 43 rect,
3 polygon, 0 image; `mosaic_cells: 0`, `mosaic_suspect: false`. The only failing component
remains SSIM: 0.8195 vs the 0.85 mixed gate. No SVG was exported because the gate was not
reached.

## What changed this pass

All edits are local refinements to the existing `.sema`; no rewrite, no shared files touched.
Measured gains: **+0.0064 SSIM**, −0.0004 MAE, +0.0034 ssim_soft, −0.12 meanAbs.

1. **BERT attention mesh rebuilt from the reference (main gain, +0.0050 SSIM).**
   The old mesh was 49+49 straight lines at `#c8d8e8 sw=0.45` — effectively invisible on the
   `#c4dbed` panel (lum 216 vs 217), so it contributed nothing while still adding path
   geometry. The reference mesh is *not* a complete bipartite graph between token centres:
   a grid search over line endpoints `(x_top at y=229, x_bot at y=282)` with 3×3-min
   darkness sampling (BERT text masked) found 23 strong lines in band 1 and 29 in band 2,
   with endpoints scattered ±10–25 px around the token centres (the original figure's
   connectors snap to arbitrary points on the ellipse perimeters). Those extracted lines
   plus the 7 verticals at the corrected hidden-token x positions
   (`268, 322, 373.5, 454.5, 509, 563, 624.5`) are drawn at `#b8cfe2 sw=1.0 blur=0.6`.
   Band correlation rose from ~0.02–0.13 (complete bipartite) to 0.65–0.69, and clean-band
   SSIM from 0.75 to 0.86–0.88.
2. **Hidden-row ellipse fills (+0.0004).** The reference hidden ellipses have fill
   `#bed4e9` (measured; 6–7 lum below the panel) with a faint `#b4cade` border and
   `#aec5d9` text. Only the fill is drawn: adding the border or the text lowered SSIM
   (crisp shapes misaligned with the JPEG-blurred reference), and the old invisible
   `ftok` ellipses/labels/dots were removed entirely.
3. **IPv4 header-box text weight (+0.0002).** `weight=bold` → regular on the 16 small
   `IPv4`/`IPdst`/`TCPsrcPort` labels; the reference ink count is 28–58 px vs the
   candidate's 37–71 px with bold, and the regular weight matches better.
4. **Removed the faint hidden-row `...` dots** (slightly misaligned; −0.0001 when kept).

## Remaining mismatch hotspots and causes

Region loss shares (1−local SSIM, 16 px grid; regions cover ~94% of total loss):

| Region | Share of loss | Main cause |
| --- | --- | --- |
| BERT panel | 27.5% | Visible token rows 11.0% (crisp glyphs vs JPEG-blurred italic subscripts), mesh bands 7.8%, hidden rows 7.2% (only fills drawn). |
| Right middle | 16.2% | `S^{ben}`/`S^{mal}` italic superscripts, `q`/`p` tall parentheses, circle edges, arrows. |
| Embedding box | 15.3% | Dashed border phase (5.6% of old loss), box-label weight, row labels, brackets. |
| Left middle | 8.3% | 6–11 px micro-text and IPv4 box text weight. |
| Mid top | 6.2% | Yellow prediction boxes + header bar gradient. |
| Right top | 5.5% | Dot grid, selection boxes, small serif labels. |
| Top headers | 4.9% | Header text weight (reference is JPEG-blurred, not bold). |
| Left bottom | 4.0% | Hex-box text weight and Tokenization label. |
| Left top | 3.4% | Pcap stack text and fold geometry. |
| Right bottom | 2.8% | Legend labels and arrows. |

Key quantitative findings from this pass:

- **The mesh geometry is now recovered, but the remaining BERT loss is glyph/edge shape.**
  The mesh bands still hold 7.8% of loss: the extracted lines are only the strongest 52 of
  an estimated ~98 connectors; lowering the extraction threshold to 3.4–3.8 added false
  lines and lowered SSIM (0.8168–0.8177 vs 0.8195). The hidden rows hold 7.2%: the
  reference's faint borders and labels are visible, but every crisp attempt at them lost
  SSIM (see invalid attempts).
- **Visible token rows are the single largest sub-region (11.0%).** The reference
  `h_[CLS]` has a smaller italic `h` and an *italic* subscript `[CLS]`; the engine's math
  renders `[CLS]` upright (the italic rule only applies to pure-letter chunks ≤ 2 chars)
  and at a fixed 0.64 subscript scale. Replacing the math with two italic `text` elements
  (`h` + subscript) matched the slant but lost SSIM (0.8192–0.8193 vs 0.8195) because the
  crisp glyph outlines still do not overlap the JPEG-blurred reference.
- **Text weight is not uniformly light.** With a 180-lum threshold the candidate and
  reference bounding boxes match within 1–2 px everywhere measured; the reference simply
  has more mid-gray anti-aliased pixels. Some candidate labels are already *heavier* than
  the reference (hex boxes 347 vs 269 ink px, IPv4 bold 71 vs 58) and some lighter
  (`Embedding` 126–144 vs 174–177, `Tokenization` 115 vs 138). Bold/semibold overshoots
  and changes advance widths.
- **Crisp-vs-soft gap.** `ssim_soft` (both images blurred σ=1) is 0.8992 while crisp SSIM
  is 0.8195. Blurring the rendered candidate peaks at σ=0.3 (+0.0023) and then falls; the
  engine has no canvas-level blur, and per-element blur on the mesh (`blur=0.6`) was the
  one place where it helped (+0.0007).
- **Global alignment is exact** (1 px shift drops SSIM to ~0.71; per-region optimal shift
  is dx=dy=0 for the token rows and embedding box). The remaining loss is distributed
  across many small glyph/edge mismatches rather than one large misplacement.

## Invalid attempts (measured, reverted)

| Attempt | SSIM | Δ vs new baseline | Why it failed |
| --- | --- | --- | --- |
| Complete bipartite mesh, centre-to-centre `#a8c2da sw=0.8` | 0.7953 | −0.0242 | Reference mesh is not complete bipartite; clean-band correlation 0.02–0.13. |
| Complete bipartite mesh, edge-to-edge `#a8c2da sw=0.8` | 0.7976 | −0.0219 | Same; endpoints snap to arbitrary ellipse-perimeter points. |
| Complete bipartite mesh, edge-to-edge `#b8cfe2 sw=0.8` | 0.8086 | −0.0109 | Still misaligned; lighter colour only reduces the penalty. |
| Extracted mesh, threshold 3.8 / 3.4 | 0.8177 / 0.8168 | −0.0018 / −0.0027 | Extra low-score lines are false positives. |
| Extracted mesh `#a8c2da sw=0.8 blur=0.6` | 0.8161 | −0.0034 | Too dark; reference mesh is fainter. |
| Hidden tokens with border + text (`#bed4e9/#b4cade/#aec5d9`) | 0.8182 | −0.0013 | Crisp border/text misaligned with JPEG-blurred reference. |
| Hidden tokens, text only (`#aec5d9`) | 0.8182 | −0.0013 | Same. |
| Hidden tokens, border + fill only | 0.8186 | −0.0009 | Border hurts; fill only is best. |
| Visible token fill `#02aef0` + border `#3c80a9` | 0.8190 | −0.0005 | Brighter fill matches ref colour but crisp edge hurts. |
| Visible token math size 17.5 / 17 / 18 | 0.8189 / 0.8189 / 0.8189 | −0.0006 | Reference `h` is smaller but subscripts are italic; size alone misaligns. |
| Two-text italic token labels (`h` + italic subscript) | 0.8192–0.8193 | −0.0002 | Slant matches but crisp outlines still miss the blurred reference. |
| Hidden→visible arrows grey `#869bac` / `#6f8aa0` | 0.8195 | −0.0000 | Reference has grey shaft + dark head; uniform grey is neutral. |
| Embedding dash offset 0/1/3/4/5 | 0.8190–0.8195 | ≤ 0 | Offset 2 remains best. |
| Bracket labels `Src-to-dst`/`Dst-to-src` size 17–20 | 0.8170–0.8161 | −0.0025…−0.0034 | Threshold-110 bbox was misleading; at 180 the candidate already matches. |
| Embedding box math size 15–17 | 0.8181–0.8147 | −0.0015…−0.0048 | Same; crisp larger glyphs hurt. |
| Hex-box text regular (was bold) | 0.8188 | −0.0007 | Reference hex text is bold; candidate ink count is high due to crispness. |
| `Pcap files` size 12.5 | 0.8190 | −0.0005 | Reference bbox height is JPEG blur, not a larger font. |
| Header text bold (one / all three) | 0.8175 / 0.8131 | −0.0020 / −0.0064 | Reference header text is regular, just blurred. |
| Fill calibration (`#a8a5a5` pcap, `#cdcdcd` session, `#c2ddb2` green box) | 0.8194–0.8195 | ≤ 0 | Neutral; `#e5f0df` green panel +0.00003, not kept. |

## Engine gaps found while replicating P01

1. **No canvas/group blur or soften primitive.** `blur=` works per element (and helped the
   mesh, +0.0007), but the reference's JPEG softness is global; per-element blur on text
   gave only +0.0003 and global shape blur is negative. A canvas-level blur would let a
   replica match the reference's edge softness without touching geometry.
2. **No text stroke / semibold weight for Times New Roman.** `weight=500/600` snaps to
   regular or bold in Inkscape (no medium face); the reference glyphs are heavier than
   regular but well below bold. A `stroke=` on text (or a synthetic weight) would close
   this systematically across all text elements.
3. **Math italic rule is too narrow for subscripts.** `layoutMathToken` italicises only
   single letters or pure-letter chunks of length ≤ 2; `[CLS]`, `[SEP]`, `[MASK]`, `[PAD]`
   and `ben`/`mal` render upright while the reference uses math italic. There is no
   `\mathit{}` command, and `{...}` is rendered as literal braces rather than a group, so
   there is no way to force italic on a multi-character subscript/superscript.
4. **Math subscript scale is fixed at 0.64 and there is no `\left(`/`\right)`.** The
   reference `q(z_t|z_{t-1})` and `p_θ(z_{t-1}|z_t)` use full-height parentheses and a
   smaller subscript; the engine's parentheses stay at base size.
5. **No sub-pixel line placement for 1 px strokes.** The reference mesh verticals sit at
   x = 268, 322, 373.5, 454.5, 509, 563, 624.5; matching faint 1 px lines requires 0.5 px
   nudges per line.
6. **Dashed rounded rect phase is not controllable per edge.** The reference embedding
   border has top and bottom dashes in phase (period 7, dash 4); a single SVG `rect` path
   cannot satisfy both because the perimeter is not a multiple of the period.
7. **No mesh / connector-graph primitive.** The reference attention mesh is a set of
   connectors whose endpoints snap to arbitrary points on the ellipse perimeters; the
   engine only offers straight `path` lines, so the geometry had to be extracted from the
   reference and hard-coded as 52 individual segments.
8. **`rect` default `rx=8`** still catches hand-written boxes that omit `rx`; explicit
   `rx=0` is required.

## Notes

- The canvas omits `font` so serif body text and sans headers can coexist.
- No shared engine, script, test, or threshold files were modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run and is left
  modified in the worktree; only the candidate and this report are committed.
- `pixel_gate` is still false (SSIM 0.8195 vs 0.85 mixed gate); no SVG was exported.
