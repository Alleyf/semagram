# T02 (taxonomy) — hand-drawn semantic replica report

- **Original:** `benchmark/originals/T02.jpg` (962×958, taxonomy, NeurIPS 2024 Datasets & Benchmarks `neurips2024-2534`, "A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences")
- **Candidate:** `benchmark/candidates/T02_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn (`.sema`)
- **Exported SVG:** not exported — the benchmark `pixel_gate` (vector gate SSIM ≥ 0.90) is not met.

## Final metrics

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **PASS** (exit 0) — `meanAbs=12.83` (gate ≤ 14), `inkIoU=0.955` (gate ≥ 0.45), `diffInk=27151` |
| Residual decomposition | `missingInk=4.0%` (0.51 abs), `extraInk=9.2%` (1.20 abs), `toneInInk=66.3%` (8.66 abs), `backgroundTone=0.6%` (0.08 abs), `shade=19.9%` (2.54 abs) |
| Geometry lint (advisory) | FAIL — `overlap=125 crossings=0 labels=0/0 contrast=3.52` (dense pill layout + muted reference colours; non-blocking) |
| Benchmark `structure_gate` | **true** — `text=199`, `rect=203`, `path=12`, `image=0` (geometry = 215 ≥ 10, text ≥ 3, no bitmap) |
| Benchmark `foreground_iou` | **0.9793** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.04634** (gate ≤ 0.05 — pass) |
| Benchmark `ssim` | **0.7124** (gate ≥ 0.90 — **not met**) |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

The candidate passes the verify gate and three of the four benchmark pixel-gate criteria (structure, IoU, MAE); it does **not** reach the vector gate `SSIM ≥ 0.90`. No thresholds or gates were modified.

## What was drawn

Compiled SVG counts: `text=199`, `rect=203`, `path=12`, `circle=26`, `image=0`.

- **Canvas:** 962×958, `bg=#ffffff`, `font=arial`.
- **Blue radial disc (13 concentric year bands):** 13 filled `circle`s from `r=436.25` to `r=34.5` with the measured flat band colours (`#1f6996` outer → `#bbdbf0` centre), then 13 ring `circle`s (`stroke=#0b3f63 sw=1.5 blur=0.5`, outer `sw=1.8`) at the measured radii `34.5, 66, 100, 134, 167.5, 201.25, 234.75, 268.25, 302, 335.5, 369.25, 402.75, 436.25` (centre 480,480).
- **Year labels (13):** `2024`…`2012` on the vertical axis, each with a two-part band-coloured mask rect that interrupts the ring line, font size scaled with ring radius (`8.2 + 0.0239·r`, ≈ 18.6 pt outer → 9.0 pt inner).
- **Sector labels (8, rotated):** `Non-linear embeddings` (−37.3°), `Linear embeddings` (45.5°), `Trust regions` (80°), `Adaptive models` (−35.6°), `Variable selection` (192.6°), `Gradient information` (45.3°), `Structured spaces` (−102.7°), `Other` (−74°), size ≈ 14.3–14.5.
- **Method pills (101):** rounded `rect` (`rx=h/2`) + centred `text` (Arial 13.5) + small grey `OSS` tag on 74 of them. Grouped by category colour:
  - non-linear embeddings (green `#61dc93`, 20): CoBO, KPCA-BO, DSO, VAE-BO + Inv, VAE + DML, LBO, PG-LBO, Weighted R., Deep M. GPs, RTDK-BO, LLMs, LaMBO, LaMBO-2, MGPC-BO, Deep GPs, BO in SG-VAE, LSBO, Uncrt., Attribute adj., Act. Manifolds;
  - linear embeddings (yellow `#ecd861`, 19): PCA-BO, SILBO, SIR, Closed-form ASM, Quantile-GP, MAVE-BO, REMBO 2.0, Mah. Batch BO, BORING, SRE-IMGO, LineBO, ALEBO, Warped REMBO, BAXUS, HeSBO, Act. Learn, SI-BO, REMBO, ASM;
  - trust regions (red `#d5677c`, 7): G-STAR, TRIKE, TURBO, MORBO, TRPO, ROBOT, TREGO;
  - adaptive models (light pink `#ece5f0`, 10): Add-GP-UCB, G-Add-GP-UCB, RPP, Add. substructures, QFF, BO+MCMC, Ensemble BO, RPA-GP, Add-GP-UCB using trees, RDUCB;
  - variable selection (cyan `#5bc1bf`, 7): DSA, Dropout, SOLID, SAASBO, MCTS-VS, GTBO, ECI;
  - gradient information (muted green `#90be92`, 8): d-KG, FOBO, D-SKIP, Scalable FOBO, GIBO, MPD, P's FOBO, AlgFOO;
  - structured spaces (salmon `#edae9d`, 20): CoCaBo, BOCS, CoRel, BOSS, MERCBO, BODI, LADDER, COMBO, GaBO, Prob. Rep., HD-GaBO, BOCK, Bounce, G.M. & Lobato, Amortized BO, HyBO, GAUCHE, CASMOPOLITAN, RMF, AntBO;
  - other (purple `#ba8396`, 9): CMA-BO, TSBO, SCoreBO, Standard BO, Vanilla BO, AIBO, HEBO, Elastic GPs, BOHAMIANN;
  - centre (teal `#6ebabf`, 1): HDS.
- **Legend (bottom-right):** grey `OSS` box (680,910,42×22), `→`, `Open Source Implementation`.
- **Not drawn:** the ~60 white curved parent→child arrows. They were hand-approximated and tested, but every subset degraded both SSIM and MAE (see below), so the best-metric candidate omits them.

## Measurement method

`probe.mjs --json --max 200` for text lines/palette, plus radial/colour scans over the raw RGBA (ffmpeg rawvideo) to measure the disc centre/radius, the 13 ring radii and band colours, pill fill bboxes/colours (per-category colour masks), year/sector label centres and angles, and the legend. All coordinates were then written as native primitives.

## Remaining mismatch hotspots and causes

Top verify hotspots (mapped to source lines): `(368,928)` and `(384,928)` → `Variable selection` label (L81) / `ECI` pill (L300); `(704,912)`/`688,912` → legend `OSS` box/text (L448–L449); `(48,656)` → ring lines (L6/L21); `(608,624)` → `Add. substructures` (L257–L258).

SSIM decomposition (skimage map, final candidate):

| Region | Share of pixels | Mean SSIM | Note |
|---|---|---|---|
| White background | 33.4% | 0.937 | JPEG noise near edges |
| Blue disc (bands + rings) | 49.9% | ~0.65 | flat bands ≈ 0.86–0.91; ring bands ≈ 0.53 |
| Pill fills + text + labels + legend | 16.5% | ~0.37–0.45 | per-pill mean ≈ 0.46 |

Oracle ceilings (copying the reference's own pixels into the candidate for one class at a time):

| Oracle class | Overall SSIM |
|---|---|
| base candidate | 0.7124 |
| perfect arrows | 0.7433 |
| perfect pill fills | 0.7668 |
| perfect ring lines | 0.7858 |
| perfect dark pixels (text + rings + labels) | 0.8321 |
| perfect blue region | 0.8571 |
| perfect non-blue region | 0.8567 |

Dominant irreducible causes:

1. **Thin high-contrast ring lines vs JPEG softness.** The 13 rings are 1.5–2 px dark lines; even with matched radius/width/colour and `blur=0.5`, local ring SSIM stays ≈ 0.54 because the reference has JPEG ringing/soft transitions. Rings alone cap the overall SSIM at 0.786.
2. **Text glyphs and pill edges.** 101 pills carry ~199 text elements; Arial 13.5 matches most text bboxes within 1–2 px, but glyph rasterisation, the reference's dark pill shadow/edge, and JPEG blur keep per-pill SSIM ≈ 0.46. Perfect dark pixels cap overall SSIM at 0.832.
3. **White arrow network.** ~60 thin white curves radiate from the centre to the pills. Hand-approximated paths covered only ~56% of candidate arrow pixels within 2 px of reference arrows and ~59% of reference arrows; adding all arrows dropped SSIM 0.7089 → 0.6827 and MAE 0.0476 → 0.0523 (failing the MAE gate). Every subset tested (pink-pill arrows, top-left, top-right, bottom-left) also degraded SSIM. Perfect arrows would only raise SSIM to 0.743.
4. **JPEG noise in flat bands.** Flat band colours match the reference medians within 1–2 RGB units, but the reference's ±3–10 unit noise cannot be reproduced by flat vector fills (flat-band SSIM ≈ 0.86–0.91).

Because even a perfect blue region (0.857) or a perfect non-blue region (0.857) individually stays below 0.90, the vector gate `SSIM ≥ 0.90` is not reachable for this 100-pill / 60-arrow radial taxonomy with hand-drawn primitives; it would require near-pixel-identical rendering of every ring, glyph, pill edge and arrow.

## Engine gap list

1. **No radial-gradient fill for `circle`/`ellipse`** — the disc is 13 flat bands; a `fill=c0->c1 radial` (or `radial=1`) on `circle` would express the radial shading as one atom instead of 13 circles. Evidence: 13 band circles + 13 ring circles = 26 primitives for the disc. Suggested: extend `rect fill=c0->c1` gradient syntax to `circle`/`ellipse` with `dir=radial`.
2. **No per-element drop shadow with configurable offset/opacity** — `rect shadow=1` uses a fixed `f_soft` (dy=2.5, blur=3, opacity=0.10); the reference pills have a tighter, darker bottom-right shadow. Tested `shadow=1`: SSIM 0.6974 → 0.6486 (too strong), so it was disabled. Suggested: `shadow="dx,dy,blur,opacity"` attribute on `rect`/`circle`/`path`.
3. **No text halo / background mask** — year labels interrupt the ring lines; this required 26 mask `rect`s (2 per year) with band colours. A `halo=<px>` or `bg=` attribute on `text` (paint a background-coloured stroke/box behind glyphs) would remove them. Suggested: `text halo=<px> halo_color=<c>`.
4. **No curved-arrow fitting aid / no arrow routing for dense radial graphs** — hand-writing ~60 Bézier arrows to 1 px accuracy is the main time sink; `edge a -> b` only does orthogonal/straight routing. Suggested: a `curve` connector mode (`edge a -> b curve=arc|bezier via=x,y`) or an `iterate --propose arrows` that fits control points to the reference's white-line mask (measurement, not tracing).
5. **No per-glyph font matching beyond family passthrough** — Arial 13.5 matches most pill labels, but several long labels (e.g. `Closed-form ASM`, `Weighted R.`, `Add-GP-UCB`) are 5–10% narrower than the reference (likely Helvetica/Liberation Sans metrics). Suggested: document a metric-compatible fallback list or add `font="Helvetica"` mapping.
6. **`blur` on `circle` is supported but not on `text` in the same way for thin strokes** — `blur=0.5` on rings helped slightly (+0.003); a `stroke_blur` or `soften` attribute for thin lines would let ring/arrow softness be tuned without blurring fills. Suggested: keep `blur` as is; document that it applies to stroke+fill.
7. **No `OSS` badge atom** — the small grey `OSS` tag appears on 74 pills and in the legend; it is drawn as `rect` + 5.2 pt `text` (148 primitives). It is a self-contained badge reused ≥ 2 times across figures (T02, likely other taxonomy figures). Suggested: `badge text="OSS" x y w h fill color size` atom or `icon kind=oss`.
8. **`circle` has no `dash`/`dashoffset`** — not needed here, but ring/zone outlines would benefit (already noted in ATOM_CATALOG for `ellipse`).

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark pixel gate is the target and is reported honestly above.
- Geometry contrast lint fails because reference text colours are muted and pills are dense; this is advisory and non-blocking.
- No SVG was exported because the candidate did not pass the pixel gate.
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` as a side effect and restored to HEAD (shared file, not committed).
