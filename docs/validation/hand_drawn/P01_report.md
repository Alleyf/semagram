# P01 hand-drawn replica report

Candidate: `benchmark/candidates/P01_hand.sema`
Reference: `benchmark/originals/P01.jpg` (1010×576, pipeline pattern, mixed mode)
Canvas: 1010×576, white background, no embedded bitmap/image nodes.

## Final metrics

### Verify (`verify.mjs --fast --strict`)

| Metric | Value | Threshold | Result |
| --- | --- | --- | --- |
| meanAbs | **12.64** | ≤ 14 | pass |
| inkIoU | **0.864** | ≥ 0.45 | pass |
| diffInk pixels | 34,028 | — | — |
| compile | ok, 1010×576 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 1.44 | — | advisory fail |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`). The geometry step reports
`contrast=1.44` because the faint BERT hidden-layer tokens (`#9fb8cc` on `#bdd5e8`) are
intentionally low-contrast in the reference; overlap and crossing counts are zero. The
`--geometry` flag was not passed, so this is advisory.

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Value | Mixed gate | Result |
| --- | --- | --- | --- |
| SSIM | **0.7443** | ≥ 0.85 | **fail** |
| MAE | **0.0459** | ≤ 0.07 | pass |
| foreground IoU | **0.9026** | ≥ 0.80 | pass |
| structure gate | true | text ≥ 3, geom ≥ 10, no image | pass |
| pixel_gate | **false** | all of the above | **fail** |

Benchmark status: `pixel_gate_failed` (human review pending). The gap is SSIM only:
0.7443 vs the 0.85 mixed gate. MAE and foreground IoU pass, and the structure gate passes
with 209 text, 153 path, 55 rect, 3 polygon, 0 image SVG elements.

## Structure and inventory

- 468 lines, 10 macros, 134 macro uses, 87 `text`, 58 `path`, 33 `rect`, 13 `circle`,
  8 `math`, 3 `poly`, 1 `canvas`.
- Macros: `tok` (visible BERT token ellipse + math label), `ftok` (faint hidden-layer token),
  `gdot`/`rdot` (panel grid dots), `gcirc`/`rcirc`/`bcirc`/`bcircd` (sequence-row circles),
  `ztdot` (red/blue half-disk split circle for the `z_t` row), `ebox` (embedding box + math label).
- Sections: left pcap preprocessing column (file stack, session, IP header boxes, hex boxes,
  tokenization), middle BERT panel (top/bottom token rows, two faint hidden rows, attention
  mesh, BERT title, yellow prediction heads, embedding box with green/yellow/orange rows),
  right diffusion column (packet-sequence panels, `z_0`/`z_{t-1}`/`z_t`/`z_T` rows, `q`/`p`
  math labels, brackets, legend).
- Two vertical dashed separators at x=186 and x=685.5; embedding dashed box at
  x=199..671, y=411..560; `z_t` dashed box at x=841..962, y=389..414.

## Remaining mismatch hotspots and causes

Verify hotspots (largest local diff pixels): `(224,416)` Token/Embedding label,
`(16,496)` Tokenization, `(240,480)` Embedding, `(592,160)` top-row ellipsis,
`(720,352)` `q(z_t|z_{t-1})`, `(208,528)` Segment/Embedding.

Benchmark SSIM loss is concentrated in text-bearing regions (SSIM map mean 0.744):

| Region | Region SSIM | Main cause |
| --- | --- | --- |
| BERT title | 0.49 | Reference "BERT" ink is between regular and bold Times; engine has no semibold face for Times New Roman (regular 462 dark px vs ref 567, bold 680). |
| "Bidirectional / Flow-based / splitting" | 0.61 | Glyph rasterisation/hinting differs from the reference PDF renderer; sub-pixel stroke placement. |
| Header bars + titles | 0.63 | Reference uses Arial; candidate now uses Arial via per-element `font=sans`, but the header gradient is approximated with 4 stacked bands instead of a true linear gradient. |
| Hex boxes | 0.54 | Reference text is bold Arial; candidate matches size/weight but glyph shapes still differ. |
| Embedding labels/boxes | 0.70 | Small serif labels; per-row sizes differ slightly in the reference. |
| BERT panel interior | 0.67 | Faint attention mesh and faint token rows are low-contrast approximations; mesh line endpoints/opacity differ. |
| `q`/`p` math labels | ~0.6 | Math font metrics narrower than the reference's math typesetting. |

The dominant SSIM limiter is high-frequency text glyph mismatch across the dense small
labels (the reference is a JPEG of a PDF/PowerPoint render; the candidate is crisp Inkscape
text). Blurring both images to sigma 1.5 raises SSIM to 0.878, confirming the residual is
mostly edge/glyph rasterisation rather than layout. No global or per-region translation
improves the match (optimal shift is dx=0, dy=0 for every region).

## Engine gaps found while replicating P01

1. **Per-element font override is ignored when the canvas font is `times`/`serif`.**
   `textFont()` returns `FONT_SERIF` before checking `a.font`, so `font=sans` on a text
   element has no effect. Workaround used here: omit `font` from the canvas so the default
   branch returns `MATH_FONT` (serif) and `font=sans`/`font=arial` elements get `FONT_SANS`.
   With `canvas font=arial`, the reverse override (`font=times`) is also impossible.
2. **No solid-fill ellipse primitive.** `ellipse` renders a radial gradient, so every
   ellipse (tokens, dots, circles) had to be drawn as a two-arc `path`.
3. **No linear gradient for rects.** The three header bars are approximated with four
   stacked solid bands; the reference has a smooth vertical gradient.
4. **No semibold weight for Times New Roman.** `weight=semibold` renders the same as bold
   in Inkscape; the reference "BERT" sits between regular and bold.
5. **Math font is narrower than the reference math typesetting.** `q(z_t|z_{t-1})`,
   `p_theta(...)`, `S^{ben}`, `S^{mal}` cannot match both width and height.
6. **No ellipsis primitive.** `...` is drawn as text or three small circles.
7. **No arrowhead size control.** Arrowheads are fixed relative to stroke width.
8. **`inspect.mjs` line numbers are macro-expanded** and do not match source line numbers.
9. **Sub-pixel text antialiasing colour fringes** in the Chromium verify render differ from
   the reference's grayscale antialiasing (the Inkscape benchmark render is closer).

## Notes

- The canvas omits `font` (instead of `font=times`) so serif body text and sans headers can
  coexist; this is a workaround for gap 1, not a change to the engine.
- No shared engine, script, test, or threshold files were modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run and is left
  modified in the worktree; only the candidate and this report are committed.
