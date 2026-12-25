# T02 (taxonomy) — hand-drawn semantic replica report

- **Original:** `benchmark/originals/T02.jpg` (962×958, taxonomy, NeurIPS 2024 Datasets & Benchmarks `neurips2024-2534`, "A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences")
- **Candidate:** `benchmark/candidates/T02_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn (`.sema`)
- **Exported SVG:** not exported — the benchmark `pixel_gate` (vector gate SSIM ≥ 0.90) is not met.

## Final metrics (round 6)

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **PASS** (exit 0) — `meanAbs=11.0` (gate ≤ 14), `inkIoU=0.963` (gate ≥ 0.45), `inkIoU_soft=0.951`, `diffInk=22372` |
| Residual decomposition | `missingInk=1.7%`, `extraInk=9.3%`, `toneInInk=63.3%`, `backgroundTone=0.5%`, `shade=25.1%` |
| Geometry lint (advisory) | FAIL — `overlap=184 crossings=0 labels=0/0 contrast=3.52` (dense pill layout + muted reference colours; non-blocking) |
| Benchmark `structure_gate` | **true** — `text=199`, `rect=203`, `path=12`, `image=0` (geometry = 215 ≥ 10, text ≥ 3, no bitmap) |
| Benchmark `foreground_iou` | **0.9819** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.03899** (gate ≤ 0.05 — pass) |
| Benchmark `ssim` | **0.7711** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | **0.8669** |
| Benchmark `mosaic_cells` / `flat_assets` | 0 / 0 |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`, SSIM only) |

Round-5 baseline was SSIM 0.7124 / MAE 0.04634 / IoU 0.9793 / verify meanAbs 12.83. Round 6 improves SSIM by **+0.0587**, MAE by −0.0074, IoU by +0.0026, verify meanAbs by −1.8. The candidate passes the verify gate and three of the four benchmark pixel-gate criteria (structure, IoU, MAE); it does **not** reach the vector gate `SSIM ≥ 0.90`. No thresholds or gates were modified.

## What was drawn

Compiled SVG counts: `text=199`, `rect=203`, `path=12`, `circle=26`, `image=0`.

- **Canvas:** 962×958, `bg=#ffffff`, `font=arial`.
- **Blue radial disc (13 concentric year bands):** 13 filled `circle`s from `r=436.25` to `r=34.5` with the measured flat band colours (`#1f6996` outer → `#bbdbf0` centre), then 13 ring `circle`s (`stroke=#0b3f63 sw=1.5 blur=0.5`, outer `sw=1.8`) at the measured radii `34.75, 66.25, 100.25, 134.25, 167.75, 201.5, 235, 268.5, 302.25, 335.75, 369.5, 403, 436.5` (centre 480,480).
- **Year labels (13):** `2024`…`2012` on the vertical axis. Each ring line is interrupted by a two-part gap rect split at the ring radius: a 1.5 px outer-colour strip above the ring (white for 2024) and an inner-colour strip below it (round 6 replaced the old vertical mask rects, which left a white notch at the disc edge and visible colour columns).
- **Sector labels (8, rotated):** `Non-linear embeddings` (−37.3°), `Linear embeddings` (45.5°), `Trust regions` (101°), `Adaptive models` (−35.6°), `Variable selection` (198.6°), `Gradient information` (43.3°), `Structured spaces` (−108.7°), `Other` (−74°), size ≈ 14.3–14.5. Round 6 corrected positions and rotations by cross-correlating the darkness maps against the reference.
- **Method pills (101):** rounded `rect` (`rx=h/2`) with a dark outline `stroke=<0.3×fill> sw=1.2` (round 6; the reference pills have a 1 px dark border on all sides), centred `text` (Arial 13.5, `blur=0.4`), and a small grey `OSS` badge (`rect 11×7 rx=2 fill=#d8d8d8` + 5.0 pt `#555555` text, round 6 resized/shifted to the measured reference badge) on 74 of them. Grouped by category colour:
  - non-linear embeddings (green `#61dc93`, 20): CoBO, KPCA-BO, DSO, VAE-BO + Inv, VAE + DML, LBO, PG-LBO, Weighted R., Deep M. GPs, RTDK-BO, LLMs, LaMBO, LaMBO-2, MGPC-BO, Deep GPs, BO in SG-VAE, LSBO, Uncrt., Attribute adj., Act. Manifolds;
  - linear embeddings (yellow `#ecd861`, 19): PCA-BO, SILBO, SIR, Closed-form ASM, Quantile-GP, MAVE-BO, REMBO 2.0, Mah. Batch BO, BORING, SRE-IMGO, LineBO, ALEBO, Warped REMBO, BAXUS, HeSBO, Act. Learn, SI-BO, REMBO, ASM;
  - trust regions (red `#d5677c`, 7): G-STAR, TRIKE, TURBO, MORBO, TRPO, ROBOT, TREGO;
  - adaptive models (light pink `#ece5f0`, 10): Add-GP-UCB, G-Add-GP-UCB, RPP, Add. substructures, QFF, BO+MCMC, Ensemble BO, RPA-GP, Add-GP-UCB using trees, RDUCB;
  - variable selection (cyan `#5bc1bf`, 7): DSA, Dropout, SOLID, SAASBO, MCTS-VS, GTBO, ECI;
  - gradient information (muted green `#90be92`, 8): d-KG, FOBO, D-SKIP, Scalable FOBO, GIBO, MPD, P's FOBO, AlgFOO;
  - structured spaces (salmon `#edae9d`, 20): CoCaBo, BOCS, CoRel, BOSS, MERCBO, BODI, LADDER, COMBO, GaBO, Prob. Rep., HD-GaBO, BOCK, Bounce, G.M. & Lobato, Amortized BO, HyBO, GAUCHE, CASMOPOLITAN, RMF, AntBO;
  - other (purple `#ba8396`, 9): CMA-BO, TSBO, SCoreBO, Standard BO, Vanilla BO, AIBO, HEBO, Elastic GPs, BOHAMIANN;
  - centre (teal `#6ebabf`, 1): HDS.
- **Legend (bottom-right):** grey `OSS` box (680,910,42×22), `→` at x=722, `Open Source Implementation` at x=738 (round 6 fixed the arrow/text overlap).
- **Not drawn:** the ~60 white curved parent→child arrows. They were hand-approximated and tested, but every subset degraded both SSIM and MAE (see below), so the best-metric candidate omits them.

## Round 6 changes and measured gains

All changes are local edits to `T02_hand.sema`; each was kept only after measuring a positive SSIM gain on the benchmark renderer (inkscape 962×958).

| Change | SSIM | MAE | meanAbs (local eval) | Note |
|---|---|---|---|---|
| Round-5 baseline | 0.7124 | 0.04634 | 12.83 (verify) | — |
| + pill dark outline `stroke=0.3×fill sw=1.2` (101 pills) | 0.7572 | 0.0423 | 10.78 | **+0.0448**; biggest single win. Swept factor 0.2–0.4 and sw 0.8–1.6; 0.3/1.2 best. |
| + `text blur=0.4` on all 199 texts | 0.7590 | 0.0413 | 10.54 | +0.0018; matches JPEG glyph softness. Swept 0.3–0.6; 0.4 best. |
| + year-label mask fix (remove vertical rects, split gap rect at ring radius) | 0.7598 | 0.0411 | 10.49 | +0.0008; removes white notch at disc edge and colour columns. |
| + sector label shifts (cross-correlation) | 0.7638 | 0.0405 | 10.33 | +0.0040; `Trust regions` −8,−6; `Structured spaces` +3,−6; `Variable selection` +1,−7; `Gradient information` −4,−4; `Linear` −3,−2; `Non-linear` +2,−2. |
| + sector label rotations (`Trust` 80→101°, `Variable` 192.6→198.6°, `Gradient` 45.3→43.3°, `Structured` −102.7→−108.7°) + residual shifts | 0.7672 | 0.0400 | 10.19 | +0.0034; `Trust regions` was 21° off. |
| + legend arrow/text de-overlap (arrow x=722, text x=738) | 0.7675 | 0.0399 | 10.18 | +0.0003. |
| + OSS badge resize/shift (13×8 → 11×7, dx=−4, dy=+1, text 5.0 pt) | **0.7711** | **0.0390** | **9.94** | +0.0036; reference badges are ~10×7 and sit further left/down. |

Final verify (ffmpeg renderer + ink-fit): `meanAbs=11.0`, `inkIoU=0.963`, `inkIoU_soft=0.951`, `diffInk=22372`, residual `missing=1.7% extra=9.3% inkTone=63.3% bgTone=0.5% shade=25.1%`.

## Measurement method

`probe.mjs --json --max 200` for text lines/palette, plus radial/colour scans over the raw RGBA (ffmpeg rawvideo) to measure the disc centre/radius, the 13 ring radii and band colours, pill fill bboxes/colours (per-category colour masks), year/sector label centres and angles, and the legend. Round 6 added: pill border colour sampling (darkest 10% of edge pixels per category → ≈0.3×fill), text bbox comparison (all 101 pill texts already match the reference bbox exactly, so no re-layout was needed), and cross-correlation of darkness maps for sector-label shift/rotation. All coordinates were then written as native primitives.

## Remaining mismatch hotspots and causes

Top verify hotspots: `(704,912)`/`(688,912)` → legend `OSS` box/text (L448–L449); `(32,352)` → `Other` label / ring (L84/L21); `(896,912)` → legend text (L451); `(608,624)` → `Add. substructures` (L257–L258); `(208,848)` → `Variable selection` label / ring (L81/L22).

SSIM decomposition (skimage map, final candidate):

| Region | Share of pixels | Mean SSIM | Share of SSIM loss | Note |
|---|---|---|---|---|
| Clean/flat blue bands | 38.1% | 0.743 | 43.4% | includes JPEG ringing halos around pills/arrows/rings; truly clean flat patches are ≈0.94 |
| Near ring lines (±3 px) | 9.3% | 0.589 | 16.9% | thin dark rings vs JPEG-soft reference |
| Pills (fill + border + text) | 18.1% | 0.641 | 28.7% | border 0.753, text 0.523, fill 0.667 |
| White background | 32.9% | 0.957 | 6.2% | JPEG noise near edges |
| White arrows (missing) | 1.0% | 0.252 | 3.2% | plus ~13% of loss in the 4 px halo around them |

Oracle ceilings (copying the reference's own pixels into the candidate for one class at a time, from the round-6 base 0.7711):

| Oracle class | Overall SSIM |
|---|---|
| base candidate | 0.7711 |
| perfect arrows | 0.8031 |
| perfect white background | 0.7930 |
| perfect ring neighbourhoods | 0.8439 |
| perfect pills | 0.8450 |

Dominant irreducible causes:

1. **Thin high-contrast ring lines vs JPEG softness.** The 13 rings are 1.5–2 px dark lines; even with matched radius/width/colour and `blur=0.5`, local ring SSIM stays ≈0.59 because the reference has JPEG ringing/soft transitions. Rings alone cap the overall SSIM at 0.844. Narrowing the rings improved MAE/meanAbs (10.78→10.65) but lowered SSIM (0.7572→0.7544), so the wider ring was kept.
2. **Text glyphs and pill edges.** All 101 pill texts match the reference bbox exactly (width/height/centre dx=dy=0), and `blur=0.4` matches the JPEG softness, but the reference's dark pill shadow/edge and JPEG ringing keep per-pill SSIM ≈0.64. Perfect pills cap overall SSIM at 0.845.
3. **White arrow network.** ~60 thin white curves radiate from the centre to the pills. Hand-approximated paths covered only ~56% of candidate arrow pixels within 2 px of reference arrows and ~59% of reference arrows; adding all arrows dropped SSIM 0.7089 → 0.6827 and MAE 0.0476 → 0.0523 (failing the MAE gate). Every subset tested (pink-pill arrows, top-left, top-right, bottom-left) also degraded SSIM. Perfect arrows would only raise SSIM to 0.803.
4. **JPEG noise in flat bands and white background.** Flat band colours match the reference medians within 1–2 RGB units, but the reference's block-correlated ±3–10 unit noise cannot be reproduced by flat vector fills (clean flat patches ≈0.94; white bg 0.957).

Because even a perfect blue region or a perfect non-blue region individually stays below 0.90, the vector gate `SSIM ≥ 0.90` is not reachable for this 100-pill / 60-arrow radial taxonomy with hand-drawn primitives; it would require near-pixel-identical rendering of every ring, glyph, pill edge and arrow.

## Ineffective / rejected attempts (round 6)

- **Per-ring stroke colours matched to the measured reference core colour** (inner rings lighter, outer darker): SSIM 0.7590 → 0.7579 (worse), although MAE 0.0413 → 0.0409 and `ssim_soft` 0.8512 → 0.8533 improved. SSIM prefers the uniform dark ring because it correlates better with the blurred reference ring. Rejected.
- **Narrower rings** (`sw` 1.0–1.2, `blur` 0.4–0.8, radius −0.25): improved MAE/meanAbs slightly but lowered SSIM (0.7572 → 0.7544–0.7562). Rejected.
- **Wider/softer rings** (`sw` 1.8, `blur` 0.7–0.8): SSIM 0.7546–0.7568, MAE worse. Rejected.
- **Text `stroke=` faux-bold**: not tested in round 6 because ink-count measurement showed the candidate already has ~6% *more* dark pixels than the reference at threshold 110 (the reference only looks bolder because JPEG blur spreads the glyph); adding stroke would increase the excess.
- **Arrows**: not re-attempted; round-5 hand-approximated subsets all degraded SSIM/MAE, and the oracle gain is only +0.032.

## Engine gap list

1. **No radial-gradient fill for `circle`/`ellipse`** — the disc is 13 flat bands; a `fill=c0->c1 radial` (or `radial=1`) on `circle` would express the radial shading as one atom instead of 13 circles. Evidence: 13 band circles + 13 ring circles = 26 primitives for the disc. Suggested: extend `rect fill=c0->c1` gradient syntax to `circle`/`ellipse` with `dir=radial`.
2. **No per-element drop shadow with configurable offset/opacity** — `rect shadow=1` uses a fixed `f_soft` (dy=2.5, blur=3, opacity=0.10); the reference pills have a tighter, darker bottom-right shadow. Tested `shadow=1`: SSIM 0.6974 → 0.6486 (too strong), so it was disabled. Suggested: `shadow="dx,dy,blur,opacity"` attribute on `rect`/`circle`/`path`.
3. **No text halo / background mask** — year labels interrupt the ring lines; this required 26 mask `rect`s (2 per year) with band colours. A `halo=<px>` or `bg=` attribute on `text` (paint a background-coloured stroke/box behind glyphs) would remove them. Suggested: `text halo=<px> halo_color=<c>`.
4. **No curved-arrow fitting aid / no arrow routing for dense radial graphs** — hand-writing ~60 Bézier arrows to 1 px accuracy is the main time sink; `edge a -> b` only does orthogonal/straight routing. Suggested: a `curve` connector mode (`edge a -> b curve=arc|bezier via=x,y`) or an `iterate --propose arrows` that fits control points to the reference's white-line mask (measurement, not tracing).
5. **No per-glyph font matching beyond family passthrough** — Arial 13.5 matches most pill labels, but several long labels (e.g. `Closed-form ASM`, `Weighted R.`, `Add-GP-UCB`) are 5–10% narrower than the reference (likely Helvetica/Liberation Sans metrics). Suggested: document a metric-compatible fallback list or add `font="Helvetica"` mapping.
6. **`blur` on `circle` is supported but not on `text` in the same way for thin strokes** — `blur=0.5` on rings helped slightly (+0.003); a `stroke_blur` or `soften` attribute for thin lines would let ring/arrow softness be tuned without blurring fills. Suggested: keep `blur` as is; document that it applies to stroke+fill.
7. **No `OSS` badge atom** — the small grey `OSS` tag appears on 74 pills and in the legend; it is drawn as `rect` + 5.0 pt `text` (148 primitives). It is a self-contained badge reused ≥ 2 times across figures (T02, likely other taxonomy figures). Suggested: `badge text="OSS" x y w h fill color size` atom or `icon kind=oss`.
8. **`circle` has no `dash`/`dashoffset`** — not needed here, but ring/zone outlines would benefit (already noted in ATOM_CATALOG for `ellipse`).
9. **No per-element text background / halo for label gaps** — same as gap 3; round 6 had to split each year gap rect into two band-coloured rects to avoid painting the wrong band colour across a ring boundary.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark pixel gate is the target and is reported honestly above.
- Geometry contrast lint fails because reference text colours are muted and pills are dense; this is advisory and non-blocking.
- No SVG was exported because the candidate did not pass the pixel gate.
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` as a side effect and restored to HEAD (shared file, not committed).
