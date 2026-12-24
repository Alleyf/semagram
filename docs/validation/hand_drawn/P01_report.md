# P01 hand-drawn replica report

Candidate: `benchmark/candidates/P01_hand.sema`
Reference: `benchmark/originals/P01.jpg` (1010×576, pipeline pattern, mixed mode)
Canvas: 1010×576, white background, no embedded bitmap/image nodes.

## Final metrics (this pass)

### Verify (`verify.mjs --fast --strict`)

| Metric | Value | Threshold | Result |
| --- | --- | --- | --- |
| meanAbs | **12.13** | ≤ 14 | pass |
| inkIoU | **0.869** | ≥ 0.45 | pass |
| diffInk pixels | 32,645 | — | — |
| compile | ok, 1010×576 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 1.02 | — | advisory fail |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`). The geometry step reports
`contrast=1.02` because the faint BERT hidden-layer tokens and attention mesh are
intentionally low-contrast in the reference; overlap and crossing counts are zero. The
`--geometry` flag was not passed, so this is advisory.

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Previous | Now | Mixed gate | Result |
| --- | --- | --- | --- | --- |
| SSIM | 0.7443 | **0.7738** | ≥ 0.85 | **fail** (−0.0762) |
| MAE | 0.0459 | **0.0431** | ≤ 0.07 | pass |
| foreground IoU | 0.9026 | **0.9080** | ≥ 0.80 | pass |
| structure gate | true | **true** | text ≥ 3, geom ≥ 10, no image | pass |
| pixel_gate | false | **false** | all of the above | **fail** |

Benchmark status: `pixel_gate_failed`. Structure counts: 210 text, 153 path, 43 rect,
3 polygon, 0 image. The only failing component remains SSIM: 0.7738 vs the 0.85 mixed gate.

## What changed this pass

All edits are local refinements to the existing `.sema`; no rewrite, no shared files touched.

1. **Header bars → true linear gradients.** Replaced the four stacked solid bands per header
   with `rect fill=#a6b5e0->#8aa2d8 dir=down` (and `#a5b4e0->#8aa2d8` for headers 2/3),
   matching the reference's vertical gradient profile (top ≈ `#a6b5e0`, bottom ≈ `#8aa2d8`).
2. **Faint BERT attention mesh and hidden tokens lightened.** The reference mesh is much
   fainter than the original `#b4cde0 sw=0.8`; A/B sweeps found `#c8d8e8 sw=0.45` optimal
   (+0.007 global SSIM). Hidden-token ellipse stroke changed `#9fbcd4` → `#c8d8e8` (+0.004)
   and hidden labels `#aec4d9` → `#c8d8e8` (+0.0003).
3. **Top/bottom BERT token rows.** Token ellipses enlarged to `rx=23 ry=13.5`, fill
   `#00b6ef` → `#00aae0`, stroke `sw=1.3`; per-token centers re-measured from the reference
   (top row y 161.5–164, bottom row y 378.5–381); token math labels enlarged to size 21 and
   raised to `cy+3`; ellipses resized to size 20–24 and repositioned.
4. **BERT title** enlarged from 31 to 32.5 (regular Times; bold was tested and scored lower).
5. **Math labels `q(z_t|z_{t-1})` and `p_θ(z_{t-1}|z_t)`.** The engine renders `q(z` as one
   upright run; inserting a space (`q (z_t|z_{t-1})`) makes `q` italic like the reference.
   Tuned sizes/positions (`q`: size 24.5; `p`: x=928, size 25) — local SSIM 0.32→0.42 and
   0.46→0.50.
6. **Embedding labels** re-measured and resized: `Token` 14.5, `Embedding` 13.8/13.5/13.8,
   `Position` 14.6, `Segment` 16.5, with corrected baselines (Emb1 y=448, Emb2 y=495,
   Segment y=521.5, Emb3 y=539).
7. **Left column text.** `Pcap files` → sans 10.6; `Src-to-dst &` 13.6; `Dst-to-src` 12.9;
   `Bidirectional`/`Flow-based`/`splitting` baselines corrected (178/194/211).
8. **Right column text.** `Normal (benign)` 14.4 at x=762.5; `Packet Seq.` (benign) 14.4 at
   x=762.5 (earlier 18/777.5 was based on a measurement contaminated by the arrow at x=821);
   left `sequences` 14.7; `Malicious` 14.6; `Reverse` 14.4; `origin Prediction` 16.7;
   `Flow Model` 16.7. (Sans-serif was tested for the body labels and reverted: the reference
   body labels are serif Times, only the three header bars are Arial.)
9. **IP header boxes.** Text switched to sans bold, size 6.2, baselines re-measured to
   321.5/329.5/338.5/347.5/355.5/364.5/373.5/381.5.
10. **Pcap page text.** Bold, size 6.1, baselines tightened to 115/122.5/130.5/137/144.5/153
    (local SSIM 0.27→0.60).
11. **Colors.** Green dots/circles `#a8cb97` → `#afd6a0` with lighter stroke `#9bbf8a`; red
    dots/circles `#fc1603` → `#ff1401` with stroke `#e02010`; blue row circles `#4471c5` →
    `#4671c0` with stroke `#4a6fb5`; token fill `#00b6ef` → `#00aae0`; hidden token fill
    `#bdd5e8` → `#c2d8ec`; session box `#cacaca` → `#c6c6c6`; green panel `#e8f3e2` →
    `#e3f0df`; token embedding boxes `#c4ddb7` → `#c1d8b2`; BERT panel border `#333333
    sw=1.0` → `#444444 sw=0.9`.
12. **z-row geometry.** `z_{t-1}` red/blue circles were A/B-tested at several radii/offsets;
    the original `r=10` + `r=6.5` blue circle scored best and was kept.

## Remaining mismatch hotspots and causes

Verify hotspots: `(16,496)` Tokenization, `(208,528)`/`(208,512)` Segment/Embedding labels,
`(592,160)` top-row ellipsis, `(240,480)` Position/Embedding, `(736,240)` q-math.

Benchmark SSIM loss is still spread across the whole figure (per-tile SSIM 0.54–0.96).
Region headroom (replacing candidate with reference in a region) is largest in:

| Region | Headroom | Main cause |
| --- | --- | --- |
| BERT panel | +0.077 | Faint 7×7 attention mesh line endpoints/positions differ from the reference; hidden-token labels are Times vs the reference's math face; token-row glyphs differ. |
| Embedding box | +0.041 | Small serif labels and `E_{...}` math subscripts; box stroke/rounding at 1px scale. |
| Left column | +0.038 | Pcap page micro-text (5–6px), IP-box text, `Tokenization`/`Session` glyph rasterisation. |
| Right middle | +0.031 | `q`/`p` math labels (Times vs Cambria Math), `z_{t-1}` blue crescent, row-box edges. |

The dominant limiter is **high-frequency edge/glyph mismatch**: the reference is a JPEG of a
PDF/PowerPoint render (blurred, grayscale-antialiased, with compression noise), while the
candidate is crisp Inkscape vector text. Blurring both images to σ=1.0 raises SSIM to 0.856;
σ=1.2 gives 0.874. Global alignment is already optimal at (0,0). Reaching 0.85 without a
blur/soften primitive would require near-pixel-exact glyph and mesh geometry across ~210
text elements and ~100 mesh lines simultaneously.

## Engine gaps found while replicating P01

1. **No global/edge blur or soften primitive.** The reference's JPEG blur is the single
   largest SSIM limiter (crisp vs blurred edges). `ellipse blur=` only blurs radial-gradient
   ellipses; there is no `blur` on `text`/`path`/`rect` or on the canvas.
2. **Math runs do not italicise a leading variable when followed by punctuation.**
   `q(z_t|z_{t-1})` renders `q(z` as one upright run because `isVar` only matches a single
   letter; inserting a space works around it but adds a visible gap. A `{q}` group or
   per-character italicisation would fix it.
3. **Math font is Times New Roman, not Cambria Math.** Reference math glyphs are wider and
   heavier; `q`/`p`/`z`/`S` labels cannot match both width and height.
4. **No semibold weight for Times New Roman.** `weight=bold` overshoots the reference
   "BERT"/small-label weight; `weight=600` renders as regular.
5. **No ellipsis primitive.** `...` is drawn as text; the reference dots are smaller and
   positioned differently per row.
6. **No arrowhead size control** (fixed relative to stroke width).
7. **`inspect.mjs` line numbers** are now macro-aware, but `iterate.mjs --propose align`
   still reports noisy hotspots on dense small text; manual A/B measurement was more reliable.
8. **Sub-pixel text antialiasing colour fringes** in the Chromium verify render differ from
   the reference's grayscale antialiasing (the Inkscape benchmark render is closer).

## Notes

- The canvas omits `font` (instead of `font=times`) so serif body text and sans headers can
  coexist; this is a workaround for the per-element font override gap, not an engine change.
- No shared engine, script, test, or threshold files were modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run and is left
  modified in the worktree; only the candidate and this report are committed.
- `pixel_gate` is still false (SSIM 0.7738 vs 0.85); no SVG was exported because the gate
  was not reached.
