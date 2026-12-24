# P01 hand-drawn replica report

Candidate: `benchmark/candidates/P01_hand.sema`
Reference: `benchmark/originals/P01.jpg` (1010×576, pipeline pattern, mixed mode)
Canvas: 1010×576, white background, no embedded bitmap/image nodes.

## Final metrics (this pass)

### Verify (`verify.mjs --fast --strict`)

| Metric | Previous | Now | Threshold | Result |
| --- | --- | --- | --- | --- |
| meanAbs | 12.13 | **10.87** | ≤ 14 | pass |
| inkIoU | 0.869 | **0.882** | ≥ 0.45 | pass |
| diffInk pixels | 32,645 | **29,314** | — | — |
| compile | ok, 1010×576 | ok, 1010×576 | — | pass |
| geometry (advisory) | overlap 0, crossings 0, labels 0/0, contrast 1.02 | overlap 0, crossings 0, labels 0/0, contrast 1.02 | — | advisory fail |

Overall verify verdict: **PASS** (`ok: true`, `strict: true`). The geometry step reports
`contrast=1.02` because the faint BERT hidden-layer tokens and attention mesh are
intentionally low-contrast in the reference; overlap and crossing counts are zero. The
`--geometry` flag was not passed, so this is advisory.

### Benchmark (`python scripts/benchmark_handdrawn.py`)

| Metric | Previous | Now | Mixed gate | Result |
| --- | --- | --- | --- | --- |
| SSIM | 0.7738 | **0.8127** | ≥ 0.85 | **fail** (−0.0373) |
| MAE | 0.0431 | **0.0372** | ≤ 0.07 | pass |
| foreground IoU | 0.9080 | **0.9195** | ≥ 0.80 | pass |
| structure gate | true | **true** | text ≥ 3, geom ≥ 10, no image | pass |
| pixel_gate | false | **false** | all of the above | **fail** |

Benchmark status: `pixel_gate_failed`. Structure counts: 210 text, 153 path, 43 rect,
3 polygon, 0 image. The only failing component remains SSIM: 0.8127 vs the 0.85 mixed gate.
No SVG was exported because the gate was not reached.

## What changed this pass

All edits are local refinements to the existing `.sema`; no rewrite, no shared files touched.
The dominant gain came from sub-pixel alignment, not from new elements:

1. **Sub-pixel text/math alignment (main gain, +0.019 SSIM).** A coordinate-descent pass
   measured the local SSIM of every literal `text`/`math` element against the reference and
   applied 0.5–1.5px shifts where they improved the whole-image score. Most labels moved
   ≤1px; the largest corrections were the IP-header micro-text (baselines −0.5 to −1px),
   the pcap page text (−0.5 to −1px), the hex-box text (+0.5 to +1px, −0.5px), the
   `Token`/`Embedding`/`Segment` row labels, `Gaussian Noise` (+1px), `Forward` (−1px),
   `z_0`/`z_T`, `Pcap Preprocessing` (−1px), and the header text.
2. **Sub-pixel shape alignment (+0.003).** The same pass shifted `rect`, `circle`, `use`
   (tokens, dots, embedding boxes) and `path`/`poly` elements by ≤1.5px where it improved
   the global score.
3. **Embedding-box label alignment (+0.003).** Each `use ebox` label (`cx`, `by`) was
   shifted independently of its box; 14 labels moved 0.5–1.5px.
4. **Sharp corners on IP-header and hex boxes (+0.0027).** Added `rx=0` to the four
   `#afabaa` boxes (they previously inherited the default `rx=8`); the reference boxes are
   square-cornered.
5. **Token labels resized.** `tok` math size 21 → 18.5, baseline `cy+3` → `cy+4` (+0.0012);
   token ellipse fill `#00aae0` → `#0ea9e4` (+0.0003).
6. **Embed dashed border.** `dash="4,3.5"` → `dash="4.2,2.8" dashoffset=2` (+0.0006),
   matching the reference's 4-on/3-off period and phase.
7. **Smaller fixes.** `p_θ` math size 25 → 24 (+0.0005); red dot `rdot` radii 5.3/6.7 →
   5.1/6.5 (+0.0003); BERT panel border `sw=0.9` → `sw=1.1` (+0.0003).

## Remaining mismatch hotspots and causes

The remaining SSIM loss is spread across the dense figure. Region loss shares (1−cs):

| Region | Share of loss | Main cause |
| --- | --- | --- |
| BERT attention mesh + hidden rows | 10.8% + 6.1% | Reference mesh is a faint, non-complete graph of lines; crisp lines at any tested colour/width/blur score lower than the near-invisible current mesh. Hidden ellipses/labels are low-contrast and their glyphs differ. |
| BERT token rows (top + bottom) | 5.5% + 5.9% | Token labels are Times math glyphs; the reference's math face has different `h`/subscript shapes. Ellipse geometry and fill now match within 1px. |
| Prediction boxes + headers | 4.3% + 4.1% | Text glyph rasterisation (Times/Arial vs the reference's PDF render); box geometry and gradient already match. |
| Embedding box (green/yellow/orange rows, labels, brackets) | ~12% | Small `E_{...}` math labels and 13–16px serif row labels; glyph shapes and stroke weight differ. |
| Right middle (`q`/`p`, `z` rows, targeted noising) | ~10% | Math font (Times vs Cambria Math), red/blue crescent split in `z_{t-1}`/`z_t`, small body labels. |
| Left column (pcap, IP, hex, tokenization) | ~10% | 6–11px micro-text and the pcap page fold flap; box geometry now matches. |
| Right top panels/labels | ~6.4% | Dot grid and panel fills match; remaining loss is the small serif labels and selection-box edges. |

The dominant limiter remains **high-frequency glyph/edge mismatch**: the reference is a JPEG
of a PDF/PowerPoint render (blurred, grayscale-antialiased, compression noise), while the
candidate is crisp vector text. Blurring both images to σ=1.0 still gives SSIM 0.856, but
blurring only the candidate hurts (σ=0.3 gives +0.004 at baseline, and global shape blur is
negative); the remaining gap is geometric/glyph-level, not edge softness.

## Engine gaps found while replicating P01

1. **No group/canvas blur or soften primitive.** `blur=` works per element, but blurring
   shapes globally lowers SSIM because it reduces edge contrast without matching the
   reference's glyph geometry. A group-level blur would help only after glyph alignment.
2. **Math font is fixed Times New Roman.** The reference math glyphs (`h`, `E`, `q`, `p`,
   `z`, `S`) are wider/heavier (Cambria Math-like); `math` has no `font=` override, and
   `text` cannot express subscripts/superscripts without manual extra elements.
3. **No text stroke or semibold weight for Times New Roman.** Small reference labels are
   slightly heavier than regular Times; `weight=bold` overshoots, `weight=500/600` renders
   as regular (no medium face installed).
4. **No per-element `font=` for `math`** (only `text`), so math labels cannot use
   `font="Cambria Math"` while keeping the math layout engine.
5. **Faint line/mesh texture is hard to match.** The reference mesh is a low-contrast
   non-complete graph; crisp `path` lines at any tested colour/width/blur reduce SSIM.
   A low-opacity/blurred line primitive or a group opacity would help.
6. **`rect` default `rx=8`** still catches hand-written boxes that omit `rx`; explicit
   `rx=0` is required (fixed here for the IP/hex boxes).
7. **Sub-pixel text positioning is manual.** The engine accepts decimal `x`/`y`, but there
   is no built-in alignment pass; a `--propose align` that works on dense small text would
   save most of this pass's manual coordinate descent.

## Notes

- The canvas omits `font` so serif body text and sans headers can coexist.
- No shared engine, script, test, or threshold files were modified.
- `docs/validation/hand_drawn/report.json` is regenerated by the benchmark run and is left
  modified in the worktree; only the candidate and this report are committed.
- `pixel_gate` is still false (SSIM 0.8127 vs 0.85); no SVG was exported.
