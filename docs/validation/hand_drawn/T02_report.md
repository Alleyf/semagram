# T02 (taxonomy) — hand-drawn semantic replica report

- **Original:** `benchmark/originals/T02.jpg` (962×958, taxonomy, NeurIPS 2024 Datasets & Benchmarks `neurips2024-2534`, "A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences")
- **Candidate:** `benchmark/candidates/T02_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn (`.sema`)
- **Exported SVG:** not exported — the benchmark `pixel_gate` (vector gate SSIM ≥ 0.90) is not met.

## Final metrics (round 7)

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` (default ffmpeg renderer) | **PASS** (exit 0) — `meanAbs=10.13` (gate ≤ 14), `inkIoU=0.964` (gate ≥ 0.45), `inkIoU_soft=0.954`, `diffInk=21831` |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS** — `meanAbs=9.50`, `ssim=0.7807`, `inkIoU=0.966`, `inkIoU_soft=0.954`, `diffInk=20589` |
| Residual decomposition (inkscape) | `missingInk=0.8%`, `extraInk=9.3%`, `toneInInk=58.6%`, `backgroundTone=0.8%`, `shade=30.5%` |
| Geometry lint (advisory) | FAIL — `overlap=182 crossings=0 labels=0/0 contrast=3.52` (dense pill layout + muted reference colours; non-blocking) |
| Benchmark `structure_gate` | **true** — `text=198`, `rect=304`, `path=13`, `line=1`, `image=0` (geometry ≥ 10, text ≥ 3, no bitmap) |
| Benchmark `foreground_iou` | **0.9845** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.03538** (gate ≤ 0.05 — pass) |
| Benchmark `ssim` | **0.7952** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | **0.8855** |
| Benchmark `mosaic_cells` / `flat_assets` | 0 / 0 |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`, SSIM only) |

Round-6 baseline was SSIM 0.7711 / MAE 0.03899 / IoU 0.9819 / `ssim_soft` 0.8669 / verify meanAbs 11.0 (ffmpeg) and 10.38 (inkscape). Round 7 improves SSIM by **+0.0241**, MAE by −0.0036, IoU by +0.0026, `ssim_soft` by +0.0186, verify meanAbs by −0.87 (ffmpeg) / −0.88 (inkscape). The candidate passes the verify gate and three of the four benchmark pixel-gate criteria (structure, IoU, MAE); it does **not** reach the vector gate `SSIM ≥ 0.90`. No thresholds or gates were modified.

## What was drawn

Compiled SVG counts: `text=198`, `rect=304`, `path=13`, `line=1`, `image=0` (plus 26 `circle`s for the 13 bands + 13 rings, which the benchmark counter does not list).

- **Canvas:** 962×958, `bg=#ffffff`, `font=arial`.
- **Blue radial disc (13 concentric year bands):** 13 filled `circle`s from `r=436.25` to `r=34.5` with the measured flat band colours (`#1f6996` outer → `#bbdbf0` centre), then 13 ring `circle`s (`stroke=#0b3f63 sw=1.4 blur=0.5`, outer `sw=1.8`) at the measured radii `34.75, 66.25, 100.25, 134.25, 167.75, 201.5, 235, 268.5, 302.25, 335.75, 369.5, 403, 436.5` (centre 480,480).
- **Year labels (13):** `2024`…`2012` on the vertical axis, now `font="Calibri"`, sizes scaled ×0.92 (17.1 → 8.3), shifted +1.5 px right to match the reference glyphs. Each ring line is interrupted by a two-part gap rect split at the ring radius: a 1.5 px outer-colour strip above the ring (white for 2024) and an inner-colour strip below it.
- **Sector labels (8, rotated):** `Non-linear embeddings` (−37.3°), `Linear embeddings` (45.5°), `Trust regions` (101°), `Adaptive models` (−35.6°), `Variable selection` (198.6°), `Gradient information` (43.3°), `Structured spaces` (−108.7°), `Other` (−74°), size ≈ 14.3–14.5, `blur=0` (round 7; the reference sector labels are crisp, not JPEG-soft).
- **Method pills (101):** rounded `rect` inset 0.3 px (`x+0.3, y+0.3, w−0.6, h−0.6, rx−0.3`) so the centred stroke lands on the reference border, fill = measured per-category median (`#66dd95`, `#edd967`, `#d56e82`, `#ede6f1`, `#60bfbe`, `#93be94`, `#eeb0a0`, `#ba8597`, `#5ec0be`), dark outline `stroke=0.35×fill sw=1.1`, and a soft drop shadow emulated with a blurred black rect behind each pill (`y+2.2`, `blur=2`, `opacity=0.45`). Centred `text` (Arial 13.5, `blur=0.4`, `stroke=#000000 sw=0.08` faux-bold), plus a small grey `OSS` badge (`rect 12.5×8.5 rx=2.5 fill=#d8d8d8` at `x−1.5, y−0.6` + 4.5 pt `#333333` text) on 74 of them. Grouped by category colour:
  - non-linear embeddings (green `#66dd95`, 20): CoBO, KPCA-BO, DSO, VAE-BO + Inv, VAE + DML, **LOL-BO** (round 7; was `LBO`), PG-LBO, Weighted R., Deep M. GPs, RTDK-BO, LLMs, LaMBO, LaMBO-2, MGPC-BO, Deep GPs, BO in SG-VAE, LSBO, **Uncert.** (round 7; was `Uncrt.`), Attribute adj., Act. Manifolds;
  - linear embeddings (yellow `#edd967`, 19): PCA-BO, SILBO, SIR, Closed-form ASM, Quantile-GP, MAVE-BO, REMBO 2.0, Mah. Batch BO, BORING, SRE-IMGO, LineBO, ALEBO, Warped REMBO, BAXUS, HeSBO, Act. Learn, SI-BO, REMBO, ASM;
  - trust regions (red `#d56e82`, 7): G-STAR, TRIKE, **TuRBO** (round 7; was `TURBO`), MORBO, **TRPBO** (round 7; was `TRPO`), ROBOT, TREGO;
  - adaptive models (light pink `#ede6f1`, 10): Add-GP-UCB, G-Add-GP-UCB, RPP, Add. substructures, QFF, BO+MCMC, Ensemble BO, RPA-GP, Add-GP-UCB using trees, RDUCB;
  - variable selection (cyan `#60bfbe`, 7): DSA, Dropout, SOLID, SAASBO, MCTS-VS, GTBO, ECI;
  - gradient information (muted green `#93be94`, 8): d-KG, FOBO, D-SKIP, Scalable FOBO, GIBO, MPD, P's FOBO, AlgFOO;
  - structured spaces (salmon `#eeb0a0`, 20): CoCaBo, BOCS, CoRel, BOSS, **MercBO** (round 7; was `MERCBO`), BODI, LADDER, COMBO, GaBO, Prob. Rep., HD-GaBO, BOCK, Bounce, G.M. & Lobato, Amortized BO, HyBO, GAUCHE, CASMOPOLITAN, RMF, AntBO;
  - other (purple `#ba8597`, 9): CMA-BO, TSBO, SCoreBO, Standard BO, Vanilla BO, AIBO, HEBO, Elastic GPs, BOHAMIANN;
  - centre (teal `#5ec0be`, 1): HDS.
- **Legend (bottom-right):** grey `OSS` box (680,910,42×22), thin `line` arrow (724→735 at y=920.5, `sw=1.1`, `arrow_size=4 arrow_units=px`; round 7 replaced the thick `→` glyph), `Open Source Implementation` at x=738, size 14.0 (round 7; was 15.8 and 11% too wide).
- **Not drawn:** the ~60 white curved parent→child arrows. Hand-approximated subsets degraded both SSIM and MAE in round 6, and auto-vectorising the arrow mask is outside the allowed route, so they remain omitted.

## Round 7 changes and measured gains

All changes are local edits to `T02_hand.sema`; each was kept only after measuring a positive SSIM gain on the benchmark renderer (inkscape 962×958, skimage SSIM).

| Change | SSIM | MAE | Note |
|---|---|---|---|
| Round-6 baseline | 0.7711 | 0.03899 | — |
| + pill drop shadow (`rect y+2 blur=2 opacity=0.4 fill=#000000` behind each pill) + measured category fills | 0.7780 | 0.03802 | **+0.0069**; reference pills have a soft shadow extending ~4 px below (measured profile matches within 1 luma unit). |
| + pill rect inset 0.3 px (stroke lands on the reference border) | 0.7842 | 0.03725 | **+0.0062**; the reference border centre is 0.5 px inside the fill bbox; inset 0.3–0.4 optimal. |
| + OSS badge geometry 11×7 → 12.5×8.5, shift (−1.5, −0.6), text `#333333` 4.5 pt | 0.7848 | 0.03716 | +0.0006; measured reference badge bbox median 12×8 at dx −1.5, dy −0.6. |
| + legend text 15.8 → 14.1 pt, `→` glyph → thin `line` arrow | 0.7855 | 0.03701 | +0.0007; reference legend text is 186 px wide vs candidate 207 px. |
| + 5 text transcription fixes (`LBO`→`LOL-BO`, `Uncrt.`→`Uncert.`, `TURBO`→`TuRBO`, `TRPO`→`TRPBO`, `MERCBO`→`MercBO`) | 0.7868 | 0.03684 | **+0.0013**; found by comparing per-pill text bboxes against the reference and inspecting contact sheets. |
| + per-pill text tweaks (`MPD` 16.5 pt +2 px, `CoRel` 14.5 pt −2.5,−1, `RPP`/`QFF` 12.0, `TRIKE` 12.5, `letter_spacing` 0.2–0.6 on 10 long labels) | 0.7908 | 0.03626 | **+0.0040**; reference face is 5–10% wider than Arial on several long labels. |
| + sector labels `blur=0` | 0.7911 | 0.03622 | +0.0003; reference sector labels are crisp. |
| + year labels `font="Calibri"`, size ×0.92, dx +1.5 | 0.7928 | 0.03594 | **+0.0017**; candidate year glyphs were 2 px taller and ~30–50% heavier than the reference. |
| + pill border `0.3×fill sw=1.2` → `0.35×fill sw=1.1`, shadow `dy=2.2 opacity=0.45`, badge 12.5×8.5 | 0.7944 | 0.03552 | +0.0016. |
| + ring `sw=1.5` → `1.4`, legend 14.0 pt, pill text `stroke=#000000 sw=0.08` | **0.7952** | **0.03538** | +0.0008. |

Final verify (inkscape): `meanAbs=9.50`, `ssim=0.7807`, `inkIoU=0.966`, `inkIoU_soft=0.954`, `diffInk=20589`, residual `missing=0.8% extra=9.3% inkTone=58.6% bgTone=0.8% shade=30.5%`. Default ffmpeg verify: `meanAbs=10.13`, `inkIoU=0.964`, `inkIoU_soft=0.954`, `diffInk=21831`.

## Measurement method

`probe.mjs --json --max 200` for text lines/palette, plus radial/colour scans over the raw RGBA (ffmpeg rawvideo) to measure the disc centre/radius, the 13 ring radii and band colours, pill fill bboxes/colours (per-category colour masks), year/sector label centres and angles, and the legend. Round 6 added pill border colour sampling and cross-correlation of darkness maps for sector-label shift/rotation. Round 7 added: per-pill fill medians (interior, luma > 140), average pill border/shadow vertical profiles across all 101 pills, aligned badge patch averaging and neutral-pixel badge bbox detection, per-pill text bbox comparison (dark-pixel bbox inside each pill interior), contact-sheet visual verification of all 101 labels, and cross-correlation of year/sector label darkness maps. All coordinates were then written as native primitives.

## Remaining mismatch hotspots and causes

Top verify hotspots (inkscape): `(896,912)` → legend text (L552), `(688,912)`/`(704,912)` → legend `OSS` text/box (L550/L549); `(32,352)` → `Other` label / ring (L84/L21); `(704,864)`/`(688,880)` → outer ring / blue band; `(208,848)` → `Variable selection` label / ring; `(544,560)` → `Add-GP-UCB` pill (L295–L297).

SSIM decomposition (skimage map, round-7 candidate):

| Region | Share of pixels | Mean SSIM | Share of SSIM loss | Note |
|---|---|---|---|---|
| Pills (fill + border + text + shadow) | 19.1% | 0.70 | ~29% | improved from 0.645 in round 6; remaining is JPEG noise in fills, glyph shape, border/shadow micro-profile |
| Near ring lines (±3.5 px) | 10.7% | 0.594 | ~20% | thin dark rings vs JPEG-soft reference |
| Blue disc other (flat bands + halos) | 37.0% | 0.756 | ~42% | dominated by JPEG block noise (±3–10 RGB) around pills/arrows/rings |
| White background + labels | 34.6% | 0.943 | ~9% | sector/year labels and legend |

Oracle ceilings (round 6, copying the reference's own pixels into the candidate for one class at a time, from the 0.7711 base):

| Oracle class | Overall SSIM |
|---|---|
| base candidate | 0.7711 |
| perfect arrows | 0.8031 |
| perfect white background | 0.7930 |
| perfect ring neighbourhoods | 0.8439 |
| perfect pills | 0.8450 |

Dominant irreducible causes:

1. **White arrow network.** ~60 thin white curves radiate from the centre to the pills; they are still missing. Perfect arrows would only raise SSIM to ~0.803, and hand-approximated subsets degraded SSIM/MAE in round 6. Auto-vectorising the reference arrow mask is prohibited by the route.
2. **Thin high-contrast ring lines vs JPEG softness.** The reference ring cross-section has a narrower dark core than the candidate plus a wider soft tail (JPEG ringing); Gaussian blur cannot reproduce the ringing, and adding a blurred low-opacity halo circle behind each ring lowered SSIM by 0.003–0.006.
3. **Pill micro-detail.** Fill colours now match the reference medians exactly, the shadow profile matches within ~1 luma unit, and the border is inset to the reference centre; the remaining per-pill SSIM ≈ 0.70 is JPEG noise in the fill, glyph-shape differences (the reference face is 5–10% wider than Arial on long labels), and the reference's dark border core being darker than a 1.1 px vector stroke can render.
4. **JPEG noise in flat bands and white background.** Flat band colours match the reference medians within 0–2 RGB units, but the reference's block-correlated ±3–10 unit noise cannot be reproduced by flat vector fills.

Because even a perfect blue region or a perfect non-blue region individually stays below 0.90, the vector gate `SSIM ≥ 0.90` is not reachable for this 100-pill / 60-arrow radial taxonomy with hand-drawn primitives; it would require near-pixel-identical rendering of every ring, glyph, pill edge and arrow.

## Ineffective / rejected attempts (round 7)

- **Ring parameter sweep** (`sw` 1.0–1.6, `blur` 0.4–0.8, colour `#1a3f55`/`#0a3550`/`#123a50`, radius −0.25): narrower rings improve MAE and `ssim_soft` but lower SSIM; only `sw=1.4` gave a small positive (+0.0003) and was kept. Darker ring colours hurt.
- **Ring halo** (wider blurred low-opacity circle behind each ring, `sw` 3–5, `blur` 1–2, `opacity` 0.15–0.3): SSIM 0.7918 → 0.7858–0.7893. Rejected.
- **Darker/thicker pill borders** (`stroke_factor` 0.1–0.25, `sw` 1.5–1.8): SSIM 0.765–0.770, MAE worse, although visually closer to the reference's near-black border; the JPEG-blurred reference prefers the current `0.35×fill sw=1.1`. Rejected.
- **Pill text faux-bold** `sw=0.15–0.2`: no SSIM gain, MAE worse; `sw=0.08` gave +0.0003 and was kept.
- **Per-pill fill colours** from reference medians: no gain (0.7928 vs 0.7928). Rejected.
- **Sector label shifts** from cross-correlation (`Adaptive models` +3,−2; `Other` −1,−1; `Non-linear` −1,0; `Gradient` −1,0): SSIM 0.7918 → 0.7909. Rejected.
- **Badge fill tint** `#d8dde0`, **year label** scale 0.88/0.96 or colour `#111111`, **legend** size 14.2: neutral or negative. Rejected.
- **Arrows**: not re-attempted (see above).

## Engine gap list

1. **No radial-gradient fill for `circle`/`ellipse`** — the disc is 13 flat bands; a `fill=c0->c1 radial` (or `radial=1`) on `circle` would express the radial shading as one atom instead of 13 circles. Evidence: 13 band circles + 13 ring circles = 26 primitives for the disc. Suggested: extend `rect fill=c0->c1` gradient syntax to `circle`/`ellipse` with `dir=radial`.
2. **No configurable drop shadow** — `rect shadow=1` uses a fixed `f_soft` (dy=2.5, blur=3, opacity=0.10); the reference pills need dy≈2.2, blur≈2, opacity≈0.45. Round 7 emulated it with a blurred black `rect` behind each pill (101 extra rects, `rect blur=` works). Suggested: `shadow="dx,dy,blur,opacity[,color]"` attribute on `rect`/`circle`/`path`.
3. **No text halo / background mask** — year labels interrupt the ring lines; this still requires 26 mask `rect`s (2 per year) with band colours. Suggested: `text halo=<px> halo_color=<c>`.
4. **No curved-arrow fitting aid / no arrow routing for dense radial graphs** — hand-writing ~60 Bézier arrows to 1 px accuracy is the main time sink; `edge a -> b` only does orthogonal/straight routing. Suggested: a `curve` connector mode (`edge a -> b curve=arc|bezier via=x,y`) or an `iterate --propose arrows` that fits control points to the reference's white-line mask (measurement, not tracing).
5. **Font metric mismatch beyond family passthrough** — Arial 13.5 matches most pill labels, but several long labels (`Add. substructures`, `Closed-form ASM`, `SRE-IMGO`, `Attribute adj.`, `Act. Manifolds`, `Uncert.`) are 5–10% narrower than the reference (likely Helvetica/Liberation Sans metrics); round 7 worked around it with per-label `letter_spacing`. A metric-compatible fallback list or `font="Helvetica"` mapping would remove the per-label tweaks.
6. **No `OSS` badge atom** — the small grey `OSS` tag appears on 74 pills and in the legend; it is drawn as `rect` + 5 pt `text` (148 primitives). Suggested: `badge text="OSS" x y w h fill color size` atom or `icon kind=oss`.
7. **`circle` has no `dash`/`dashoffset`** — not needed here, but ring/zone outlines would benefit (already noted in ATOM_CATALOG for `ellipse`).
8. **`rect blur=` applies to the whole rect (fill + stroke)** — good enough for shadow emulation, but a `shadow=` attribute would avoid the extra primitive and let the shadow sit behind the fill without duplicating geometry.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark pixel gate is the target and is reported honestly above.
- Geometry contrast lint fails because reference text colours are muted and pills are dense; this is advisory and non-blocking.
- No SVG was exported because the candidate did not pass the pixel gate.
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` as a side effect and restored to HEAD (shared file, not committed).
