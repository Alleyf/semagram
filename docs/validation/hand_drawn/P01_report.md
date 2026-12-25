# P01 hand-drawn replica report

Candidate: `benchmark/candidates/P01_hand.sema`
Reference: `benchmark/originals/P01.jpg` (1010×576, pipeline pattern, mixed mode)
Canvas: 1010×576, white background, no embedded bitmap/image nodes.

## Final metrics (round 5)

### Verify (`verify.mjs --fast --strict --ref benchmark/originals/P01.jpg`)

| Metric | Round 4 | Now | Threshold | Result |
| --- | --- | --- | --- | --- |
| meanAbs | 10.73 | **9.84** | ≤ 14 | pass |
| inkIoU | 0.882 | **0.888** | ≥ 0.45 | pass |
| inkIoU_soft | 0.837 | **0.846** | — | — |
| diffInk pixels | 29,297 | **27,665** | — | — |
| compile | ok, 1010×576 | ok, 1010×576 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 7.8 | overlap 0, crossings 0, labels 0/0, contrast 7.8 | — | pass |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`).

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Round 4 | Now | Mixed gate | Result |
| --- | --- | --- | --- | --- |
| SSIM | 0.8195 | **0.8315** | ≥ 0.85 | **fail** (−0.0185) |
| ssim_soft (diagnostic) | 0.8992 | **0.9075** | — | — |
| MAE | 0.0367 | **0.0344** | ≤ 0.07 | pass |
| foreground IoU | 0.9195 | **0.9255** | ≥ 0.80 | pass |
| structure gate | true | **true** | text ≥ 3, geom ≥ 10, no image | pass |
| pixel_gate | false | **false** | all of the above | **fail** |

Benchmark status: `pixel_gate_failed`. Structure counts: 178 text, 216 path, 43 rect,
3 polygon, 0 image; `mosaic_cells: 0`, `mosaic_suspect: false`, `flat_assets: 0`.
The only failing component remains SSIM: 0.8315 vs the 0.85 mixed gate. No SVG was exported
because the gate was not reached.

## What changed this round

All edits are local refinements to the existing `.sema`; no rewrite, no shared files touched.
Measured gains: **+0.0120 SSIM**, −0.0024 MAE, +0.0061 IoU, +0.0083 ssim_soft,
−0.89 meanAbs, −1,632 diffInk. Each item below was measured against the state at the time.

1. **Vertical dashed separators (+0.00382, largest single gain).** The two separators were
   `#222222 sw=2.4 dash="7,2.2"` at x=186 / 685.5. The engine emits `stroke-linecap="round"`
   on paths by default, so the 2.2 px gaps were almost filled in by the round caps (the
   reference has clear 2–3 px gaps and a 9.3 px period). Moved to x=186.5 / 686.0 (the
   reference lines sit 0.5 px right), `#000000 sw=2.4`, `linecap=butt`, `dash="7,2.3"`.
2. **BERT arrows repositioned (+0.00213).** Measured shaft centroids in the reference:
   top arrows at x = 268.9, 323.3, 374.3, 452.6, 509.2, 563.2, 631.9 (the candidate was up to
   4.4 px off), spanning y=202→178 (candidate 206→176); bottom arrows start at y=410 (the
   embedding container top), not 417. Stroke `#444444`, `arrow_size=8`.
3. **Left / middle arrows (+0.00239).** The reference arrows are thin grey shafts with black
   heads, and several were mispositioned: pcap→session at x=69.5 (not 71), ending at y=211
   (not 206); session→split at x=70.5, `#777 sw=1.0`; the splitting branch horizontal line
   extends left to x=22.5 (not 39) and is `#a0a0a0 sw=1.5`; the left branch arrow is at
   x=22.5 (16.5 px left of the candidate) and both branches end at y=298 (not 308);
   hex→tokenization at x=85.5, y=488→518; token→prediction-head arrows at x=267 / 511.5,
   y=140→111, `#b0b0b0` / `#888`, `arrow_size=8`.
4. **Right-side arrows (+0.00019).** The reference arrows in the diffusion section are black
   and thicker: z0→z_{t-1} shaft at x=820.5 `sw=2.0`, arrow ending at y=291; z_{t-1}→z_t at
   x=822 `sw=2.0`; curved p_θ arrow `sw=2.0`; targeted-noising arrow at x=899.5 `sw=1.5`;
   z_t→z_T at x=823 `sw=1.5`; legend arrows `sw=2.0`, second at x=780.5; all `#000`,
   `arrow_size=8`.
5. **Token ellipse geometry (+0.00070).** Measured fill bounding boxes per token: the
   candidate ellipses were 2–3 px too tall, `[SEP]`/`[MASK]` 3–5 px too narrow, `5056` 3 px
   too wide, and several centres 0.5–1 px off. The `tok` macro now takes per-token `rx`, `ry`
   and text baseline `ty`; fill `#0ea9e4` → `#01b0f1` (reference median `[1,176,241]`).
6. **z_{t-1} crescents (+0.00109).** Reference red circle r≈9.5 with a smaller blue circle
   (r≈7.5, offset +3.5/+5.5); the candidate blue circle was r=9.5 and the pair sat 1.5 px
   right/down. Updated `zcres` and the five centres.
7. **z_t crescents (+0.00027).** The red segment covered ~57% of the circle (198 px vs 158 px
   in the reference); the reference chord is a 45° diameter through the centre (equal red and
   blue halves). Changed the chord endpoints to `(cx±7.42, cy∓7.42)` and nudged centres +0.5 px.
8. **`rect blur=0.4` (+0.00098).** Softening all rect borders/fills toward the JPEG reference;
   the gain is spread across z rows (+0.00054), pcap/ipv4/hex boxes (+0.00031), panels
   (+0.00017) and the embedding container (+0.00005).
9. **`text blur=0.3` (+0.00037).** Softens all text toward the JPEG reference.
10. **S^{ben}/S^{mal} sizes (+0.00012).** 27→25 and 26.5→27.

## Remaining mismatch hotspots and causes

Region loss shares (1−local SSIM, 16 px grid; total loss 96,533):

| Region | Share of loss | Main cause |
| --- | --- | --- |
| BERT panel | 29.8% | Visible token rows 11.8% (crisp glyphs vs JPEG-blurred italic subscripts; math subscripts are upright at fixed 0.64 scale), mesh bands 7.6% (52 extracted lines vs ~98 in the reference; weak lines hurt), hidden rows 6.6% (only fills drawn; faint borders/text hurt when crisp), arrows 5.4%, BERT title 1.2%. |
| Embedding box | 19.0% | Box text is lighter than the reference (ink count 46–68 vs 85–112) but larger/bold text hurts; dashed border phase (current 4.2,2.8 offset 2 is optimal); row labels. |
| Right middle | 15.1% | Formulas q(z_t\|z_{t-1}) / p_θ(z_{t-1}\|z_t) (crisp glyphs, fixed subscript scale, no tall parentheses), S labels, z rows. |
| Mid top | 8.5% | Yellow prediction boxes: the B channel has structure 0.31 because the saturated yellow fill (B≈0) carries JPEG chroma noise in the reference while the candidate is flat; text weight. |
| Right top | 8.1% | Dot panels (dot centres/sizes now match; residual is JPEG noise), labels. |
| Left middle | 6.4% | IPv4 box micro-text, splitting labels. |
| Left bottom | 5.0% | Hex-box text weight, Tokenization label. |
| Left top | 4.4% | Pcap stack fold geometry and text weight. |
| Right bottom | 3.8% | Legend labels and arrows. |

Key quantitative findings:

- **The loss is now dominated by the structure term, not luminance or contrast.**
  Decomposing SSIM into luminance/contrast/structure per region: token ellipses have
  luminance 0.88–1.00 and contrast 0.70–0.92 but structure 0.41–0.86; the yellow box B
  channel has structure 0.31; the embedding boxes have structure 0.75–0.77. The remaining
  gap is local pattern correlation — crisp vector glyphs/edges against JPEG-blurred ones —
  not colour or placement.
- **Global alignment is exact** (0.5 px shift drops SSIM to ~0.80; 0.25 px to ~0.82).
- **The flat-region colour calibration is nearly exhausted.** Fixing the segment `E_D` boxes
  (`#f7c8ac` → `#f3b185`), token boxes (`#c1d8b2` → `#c5e0b4`), session box, green panel and
  hidden fill changed SSIM by ≤ +0.0001 each (MAE improved), because the structure term
  dominates; only the token fill change was kept (bundled with the geometry fix).
- **Text position/size tweaks are at a local optimum.** Moving row labels, headers, or the
  embedding-box math by 1–3 px toward the threshold-140 bounding boxes consistently lost
  0.0003–0.0018 SSIM; the reference bounding boxes are widened by JPEG blur, not by larger
  glyphs.

## Invalid attempts (measured, reverted)

| Attempt | SSIM | Δ vs round-5 baseline | Why it failed |
| --- | --- | --- | --- |
| Token math italic subscripts (`\mathit{[CLS]}` etc.) | 0.82302 | −0.00031 | Slant matches but crisp outlines still miss the blurred reference. |
| Token math italic + size 17.5 | 0.82341 | +0.00009 | Within noise; not kept. |
| Mesh no blur / `#b0c8dc` / `#a8c2da` / blur 0.3 / sw1.2 blur0.4 | 0.8190–0.8181 | −0.0003…−0.0060 | Current `#b8cfe2 sw=1.0 blur=0.6` is optimal for the extracted lines. |
| Token border `#0a7aa8`/`#0e7fae`/`#0c78a4`/`#1078a0` sw1.3–1.5 | 0.8290–0.8300 | −0.0001…−0.0011 | Reference border is more cyan but crisp colour changes hurt. |
| Embedding border dash sweep (5 dash × 7 offset) | ≤ 0.81951 | ≤ 0 | Current `4.2,2.8 offset 2` is the optimum. |
| Formula q without space / p shifted +3 px / sizes 23.5–26 | 0.8255–0.8272 | −0.0008…−0.0026 | Candidate spacing/size is already locally optimal. |
| Row label / header text position & size tweaks | 0.8269–0.8285 | −0.0003…−0.0018 | Threshold-140 bboxes are inflated by JPEG blur. |
| Embedding-box math size 15–17 / bold | 0.8266–0.8307 | −0.0007…−0.0048 | Reference ink count is higher due to blur, not larger glyphs. |
| Red dot size rx 5.3–5.6 | 0.8301–0.8311 | −0.0004…−0.0014 | Current `5.1×6.5` is optimal. |
| Token ellipse `blur=0.3–0.5` | 0.8231–0.8233 | −0.0081 | Blurring the ellipse fill/border destroys the edge match. |
| Pcap fold flap triangle / diagonal variants | 0.8313–0.8314 | ≤ 0 | Fold geometry is already close; flap fill/stroke did not help. |
| Custom black triangle arrowheads (grey shaft + `poly` head) | 0.8250 | +0.0017 | Worse than the marker with `arrow_size=8` (+0.0021). |
| Arrow / bracket `blur=0.3–0.4` | 0.8315–0.8316 | ≤ +0.0001 | Within noise; not kept. |
| `path blur=0.3` on all paths | 0.8209 | −0.0092 | Overrode the mesh's `blur=0.6` and blurred token ellipses. |

## Engine gaps found while replicating P01

1. **Path default `stroke-linecap="round"` silently closes small dash gaps.** The separators'
   `dash="7,2.2"` rendered as nearly continuous lines because round caps extend each dash by
   `sw/2` on both sides. `linecap=butt` fixes it, but the default is surprising for dashed
   paths and dashed rects behave differently (rects use butt).
2. **`math` ignores `blur=`.** The `math` case in `engine.js` never reads `a.blur`, unlike
   `text`, `rect`, `path`, `circle` and `poly`. Math-heavy figures cannot soften glyphs toward
   a raster reference; `text blur=0.3` helped (+0.00037) but math elements were unaffected.
3. **Arrow markers inherit the stroke colour.** The reference arrows are grey shafts with
   black heads; the marker uses the stroke colour, so matching both requires drawing the head
   as a separate `poly` (which measured worse than a single `#444` marker with `arrow_size=8`).
4. **Math subscript scale/offset are fixed at 0.64 / +0.24·size.** Reference subscripts are
   ~0.75 scale and ~4 px higher; there is no way to change them without splitting the formula
   into separate `math` elements. `\left`/`\right` are stripped (no tall parentheses).
5. **`-` renders as a short hyphen.** The reference minus sign is ~9 px wide; Unicode `−`
   is accepted but did not improve SSIM in the formula test.
6. **No canvas/group blur.** Per-element `blur=` is the only option; `rect blur=0.4` and
   `text blur=0.3` helped, but a canvas-level blur matching the reference's JPEG softness
   would be more uniform.
7. **No mesh / connector-graph primitive.** The attention mesh is still 52 hard-coded
   segments extracted from the reference.

## Notes

- The canvas omits `font` so serif body text and sans headers can coexist.
- No shared engine, script, test, or threshold files were modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run and is left
  modified in the worktree; only the candidate and this report are committed.
- `pixel_gate` is still false (SSIM 0.8315 vs 0.85 mixed gate); no SVG was exported.
