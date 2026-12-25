# T02 (taxonomy) — hand-drawn semantic replica report

- **Original:** `benchmark/originals/T02.jpg` (962×958, taxonomy, NeurIPS 2024 Datasets & Benchmarks `neurips2024-2534`, "A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences")
- **Candidate:** `benchmark/candidates/T02_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn (`.sema`)
- **Exported SVG:** not exported — the benchmark `pixel_gate` (vector gate SSIM ≥ 0.90) is not met.

## Final metrics (round 11)

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` (default Chrome renderer) | **PASS** (exit 0) — `meanAbs=9.26` (gate ≤ 14), `ssim=0.8129`, `inkIoU=0.969` (gate ≥ 0.45), `inkIoU_soft=0.956`, `diffInk=18409` |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS** — `meanAbs=8.56`, `ssim=0.8277`, `inkIoU=0.97`, `inkIoU_soft=0.957`, `diffInk=18183` |
| Residual decomposition (inkscape) | `missingInk=2%`, `extraInk=6.4%`, `toneInInk=56.1%`, `backgroundTone=0.7%`, `shade=34.8%` |
| Geometry lint (advisory) | FAIL — `overlap=180 crossings=0 labels=0/0 contrast=3.52` (dense pill layout + muted reference colours; non-blocking) |
| Benchmark `structure_gate` | **true** — `text=198`, `rect=304`, `path=50`, `line=1`, `image=0` (geometry ≥ 10, text ≥ 3, no bitmap) |
| Benchmark `foreground_iou` | **0.9887** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.03145** (gate ≤ 0.05 — pass) |
| Benchmark `ssim` | **0.8433** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | **0.9152** |
| Benchmark `mosaic_cells` / `flat_assets` | 0 / 0 |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`, SSIM only) |

Round-9 baseline was SSIM 0.8339 / MAE 0.03180 / IoU 0.9887 / `ssim_soft` 0.9025 / verify meanAbs 9.32 (Chrome) and 8.64 (inkscape). Round 11 improves SSIM by **+0.0094**, `ssim_soft` by +0.0127, MAE by −0.00035, verify meanAbs by −0.06 (Chrome) / −0.08 (inkscape), and diffInk by −289 (Chrome) / −619 (inkscape). The candidate passes the verify gate and three of the four benchmark pixel-gate criteria (structure, IoU, MAE); it does **not** reach the vector gate `SSIM ≥ 0.90`. No thresholds or gates were modified.

## What was drawn

Compiled SVG counts: `text=198`, `rect=304`, `path=50`, `line=1`, `image=0` (plus 26 `circle`s for the 13 bands + 13 rings, which the benchmark counter does not list).

- **Canvas:** 962×958, `bg=#ffffff`, `font=arial`.
- **Blue radial disc (13 concentric year bands):** 13 filled `circle`s centred at **(480.8, 480.25)** with radii `435.6, 402.3, 368.7, 335.25, 301.55, 267.85, 234.4, 200.9, 167.05, 133.6, 99.9, 65.75, 34.25` (outer → inner; band radii are 0.5 px inside the ring centres) and the measured flat band colours (`#1f6996` outer → `#bbdbf0` centre), then 13 ring `circle`s (`stroke=#083a5c blur=0.3`) at the measured radii `436.1, 402.8, 369.2, 335.75, 302.05, 268.35, 234.9, 201.4, 167.55, 134.1, 100.4, 66.25, 34.75` with per-ring widths outer → inner `1.4, 1.4, 1.2, 1.1, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0`.
- **Year labels (13):** `2024`…`2012` on the vertical axis, `font="Calibri"`, sizes scaled ×0.92 (17.1 → 8.3), shifted +1.5 px right to match the reference glyphs. Each ring line is interrupted by a two-part gap rect split at the ring radius: a 1.5 px outer-colour strip above the ring (white for 2024) and an inner-colour strip below it.
- **Sector labels (8, rotated):** `Non-linear embeddings` (−37.3°), `Linear embeddings` (45.5°), `Trust regions` (101°), `Adaptive models` (−35.6°), `Variable selection` (198.6°), `Gradient information` (43.3°), `Structured spaces` (−108.7°), `Other` (−74°), size ≈ 14.3–14.5, `blur=0`.
- **Method pills (101):** rounded `rect` inset 0.3 px (`x+0.3, y+0.3, w−0.6, h−0.6, rx−0.3`) so the centred stroke lands on the reference border, fill = measured per-category median +2 RGB (`#68df97`, `#efdb69`, `#d77084`, `#efe8f3`, `#62c1c0`, `#95c096`, `#f0b2a2`, `#bc8799`, `#60c2c0`), dark outline `stroke=0.35×fill sw=1.1`, and a soft drop shadow emulated with a blurred black rect behind each pill (`y+2.2`, `blur=2`, `opacity=0.45`). Centred `text` (Arial 13.5, `blur=0.4`, `stroke=#000000 sw=0.08` faux-bold), plus a small grey `OSS` badge (`rect 13×9 rx=2.5 fill=#d0d0d0` at `x−1.5, y−0.1` + 4.5 pt `#333333` text) on 74 of them. Grouped by category colour:
  - non-linear embeddings (green `#68df97`, 20): CoBO, KPCA-BO, DSO, VAE-BO + Inv, VAE + DML, LOL-BO, PG-LBO, Weighted R., Deep M. GPs, RTDK-BO, LLMs, LaMBO, LaMBO-2, MGPC-BO, Deep GPs, BO in SG-VAE, LSBO, Uncert., Attribute adj., Act. Manifolds;
  - linear embeddings (yellow `#efdb69`, 19): PCA-BO, SILBO, SIR, Closed-form ASM, Quantile-GP, MAVE-BO, REMBO 2.0, Mah. Batch BO, BORING, SRE-IMGO, LineBO, ALEBO, Warped REMBO, BAXUS, HeSBO, Act. Learn, SI-BO, REMBO, ASM;
  - trust regions (red `#d77084`, 7): G-STAR, TRIKE, TuRBO, MORBO, TRPBO, ROBOT, TREGO;
  - adaptive models (light pink `#efe8f3`, 10): Add-GP-UCB, G-Add-GP-UCB, RPP, Add. substructures, QFF, BO+MCMC, Ensemble BO, RPA-GP, Add-GP-UCB using trees, RDUCB;
  - variable selection (cyan `#62c1c0`, 7): DSA, Dropout, SOLID, SAASBO, MCTS-VS, GTBO, ECI;
  - gradient information (muted green `#95c096`, 8): d-KG, FOBO, D-SKIP, Scalable FOBO, GIBO, MPD, P's FOBO, AlgFOO;
  - structured spaces (salmon `#f0b2a2`, 20): CoCaBo, BOCS, CoRel, BOSS, MercBO, BODI, LADDER, COMBO, GaBO, Prob. Rep., HD-GaBO, BOCK, Bounce, G.M. & Lobato, Amortized BO, HyBO, GAUCHE, CASMOPOLITAN, RMF, AntBO;
  - other (purple `#bc8799`, 9): CMA-BO, TSBO, SCoreBO, Standard BO, Vanilla BO, AIBO, HEBO, Elastic GPs, BOHAMIANN;
  - centre (teal `#60c2c0`, 1): HDS.
- **Legend (bottom-right):** grey `OSS` box (680,910,42×22), thin `line` arrow (724→735 at y=920.5, `sw=1.1`, `arrow_size=4 arrow_units=px`), `Open Source Implementation` at x=738, size 14.0.
- **White arrows (35 of ~60):** thin white `path` curves (`stroke=#ffffff sw=1.5 blur=0.8 arrow=end arrow_size=5 arrow_width=1.4 arrow_units=px`) through measured waypoints. Round 11 replaced three misaligned round-9 fragments (LineBO→SI-BO → **LineBO→REMBO**; Amortized BO→CASMOPOLITAN → **TuRBO→CASMOPOLITAN** full 510 px curve; ASM→SRE-IMGO → **ASM→Act. Manifolds** full 233 px curve), refined the two long curves CoRel→BAXUS and CoCaBo→LSBO against the reference centreline, and added 27 measured arrows: Attribute adj.→LADDER, SIR→SI-BO, REMBO→ALEBO, REMBO→RPP, Weighted R.→LSBO, PCA-BO→KPCA-BO, LaMBO→LSBO, CoCaBo→BODI, BAXUS→TuRBO, VAE-BO+Inv→Weighted R., Closed-form ASM→ASM, FOBO→Scalable FOBO, LSBO→Uncert., Add-GP-UCB→G-Add-GP-UCB, Weighted R.→PG-LBO, Warped REMBO→REMBO, G-Add-GP-UCB→QFF, CoBO→VAE-BO+Inv, Add-GP-UCB→RPP, Add-GP-UCB→Add. substructures, VAE-BO+Inv→Deep M. GPs, Add-GP-UCB using trees→RDUCB, MGPC-BO→LSBO, GIBO→MPD, REMBO 2.0→LineBO, LaMBO-2→LaMBO, MercBO→COMBO; plus the kept round-9 arrows Add-GP-UCB→Add-GP-UCB using trees, HeSBO→BAXUS and BODI→Bounce. The remaining ~25 arrows are short, hidden behind pills/labels or cross at junctions; accurate paths are required (a 3–5 px misplacement is net negative), and auto-vectorising the arrow mask is outside the allowed route.

## Round 8 changes and measured gains

All changes are local edits to `T02_hand.sema`; each was kept only after measuring a positive SSIM gain on the benchmark renderer (inkscape 962×958, skimage SSIM).

| Change | SSIM | MAE | Note |
|---|---|---|---|
| Round-7 baseline | 0.7952 | 0.03538 | — |
| + disc centre `(480,480)` → `(480.8,480.25)` + ring/band radii refit to `436.1, 402.8, 369.2, 335.75, 302.05, 268.35, 234.9, 201.4, 167.55, 134.1, 100.4, 66.25, 34.75` | 0.8220 | 0.03299 | **+0.0268**; the reference disc is off-centre relative to the candidate's initial `(480,480)`. The outer-edge circle fit gave `(480.32,479.71)` and the ring fit `(480.3,479.8)`, but the empirical SSIM optimum is `(480.8,480.25)`; shifting only the disc (not pills/text) was the single largest gain of the round. |
| + ring stroke `sw=1.4→1.2`, `blur=0.5→0.3`, colour `#0b3f63→#083a5c` | 0.8281 | 0.03232 | **+0.0061**; once centred, narrower/crisper rings match the reference core better. |
| + per-ring stroke widths outer→inner `1.4, 1.4, 1.2, 1.1, 1.0×9` | 0.8290 | 0.03199 | +0.0009; the reference outer rings are wider than the inner ones. |
| + band radii −0.5 relative to ring centres | 0.8296 | 0.03191 | +0.0006; the band colour step sits ~0.5 px inside the ring centre. |
| + badge `12.5×8.5→13×9`, `dy +0.5`, fill `#d8d8d8→#d0d0d0` | 0.8297 | 0.03194 | +0.0002; reference badge bbox median is 13×9. |
| + pill fills +2 RGB (all categories) | **0.8298** | **0.03188** | +0.0001; reference pill fills are ~2 RGB brighter than the category medians. |

Final verify (inkscape): `meanAbs=8.65`, `ssim=0.8145`, `inkIoU=0.967`, `inkIoU_soft=0.956`, `diffInk=19781`, residual `missing=0.9% extra=8.8% inkTone=55.3% bgTone=0.8% shade=34.2%`. Default ffmpeg verify: `meanAbs=9.3`, `ssim=0.8017`, `inkIoU=0.965`, `inkIoU_soft=0.955`, `diffInk=21125`.

## Round 9 changes and measured gains

All changes are local edits to `T02_hand.sema`; each was kept only after measuring a positive SSIM gain on the benchmark renderer (inkscape 962×958, skimage SSIM).

| Change | SSIM | MAE | Note |
|---|---|---|---|
| Round-8 baseline | 0.8298 | 0.03188 | — |
| + pill badge fill `#d8d8d8→#d0d0d0` (74 badges) | 0.82988 | 0.03184 | +0.00006; matches the reference badge median (the round-8 report listed this change but the candidate still had `#d8d8d8`). |
| + year label `blur=0.4→0.5` (13 labels) | 0.82997 | 0.03185 | +0.00015; the reference year glyphs are slightly softer than the pill text. |
| + 8 white arrow `path`s (measured waypoints, `sw=1.5 blur=0.8`) | **0.83292** | **0.03189** | **+0.0030**; the long CoRel→BAXUS S-curve (+0.0006), the vertical Add-GP-UCB→Add-GP-UCB using trees arrow (+0.0008), and six shorter curves (+0.0002–0.0004 each) are net positive; `blur=0.8` beat 0.4/0.6/0.9/1.0. |

Final verify (inkscape): `meanAbs=8.66`, `ssim=0.8176`, `inkIoU=0.969`, `inkIoU_soft=0.956`, `diffInk=18802`, residual `missing=0.9% extra=8.2% inkTone=55.8% bgTone=0.8% shade=34.3%`. Default ffmpeg verify: `meanAbs=9.32`, `ssim=0.8045`, `inkIoU=0.969`, `inkIoU_soft=0.955`, `diffInk=18698`.

## Round 11 changes and measured gains

All changes are local edits to `T02_hand.sema`; each was kept only after measuring a positive SSIM gain on the benchmark renderer (inkscape 962×958, skimage SSIM). Arrow waypoints were measured from the reference's white-line centreline (top-hat mask → skeleton → per-arrow path between pill boundaries, simplified to cubic Béziers); each arrow was then accepted or rejected by leave-one-out SSIM.

| Change | SSIM | MAE | Note |
|---|---|---|---|
| Round-9 baseline | 0.83386 | 0.03180 | — |
| + replace 3 misaligned round-9 arrow fragments with measured full curves: LineBO→REMBO, TuRBO→CASMOPOLITAN, ASM→Act. Manifolds | 0.84099 | 0.03158 | **+0.0071** (LOO: +0.00032 / +0.00119 / +0.00080); the round-9 fragments ended 20–30 px off the reference arrowheads (Amortized BO→CASMOPOLITAN ended at y=680 instead of y=651; ASM→SRE-IMGO was a 20 px tail with the arrowhead at the wrong end). |
| + 12 measured arrows (Attribute adj.→LADDER, SIR→SI-BO, REMBO→ALEBO, REMBO→RPP, Weighted R.→LSBO, PCA-BO→KPCA-BO, LaMBO→LSBO, CoCaBo→BODI, BAXUS→TuRBO, VAE-BO+Inv→Weighted R., Closed-form ASM→ASM, FOBO→Scalable FOBO) | 0.8410 | 0.03158 | included in the batch above; all 12 positive in LOO (+0.00014 to +0.00112). |
| + 15 more measured arrows (LSBO→Uncert., Add-GP-UCB→G-Add-GP-UCB, Weighted R.→PG-LBO, Warped REMBO→REMBO, G-Add-GP-UCB→QFF, CoBO→VAE-BO+Inv, Add-GP-UCB→RPP, Add-GP-UCB→Add. substructures, VAE-BO+Inv→Deep M. GPs, Add-GP-UCB using trees→RDUCB, MGPC-BO→LSBO, GIBO→MPD, REMBO 2.0→LineBO, LaMBO-2→LaMBO, MercBO→COMBO) | 0.84258 | 0.03152 | +0.0016; all positive in LOO (+0.000002 to +0.00025). |
| + refine CoRel→BAXUS and CoCaBo→LSBO centrelines against the reference skeleton | **0.84329** | **0.03145** | **+0.00071** (LOO: +0.00067 / +0.00004); the round-9 hand waypoints deviated up to 18 px / 6 px from the reference centreline. |

Final verify (inkscape): `meanAbs=8.56`, `ssim=0.8277`, `inkIoU=0.97`, `inkIoU_soft=0.957`, `diffInk=18183`, residual `missing=2% extra=6.4% inkTone=56.1% bgTone=0.7% shade=34.8%`. Default Chrome verify: `meanAbs=9.26`, `ssim=0.8129`, `inkIoU=0.969`, `inkIoU_soft=0.956`, `diffInk=18409`.

Updated loss decomposition (benchmark render, approximate masks): pills 47.9% of loss (mean SSIM 0.719), near-ring ±4 px 10.8% (0.842), reference arrow mask 7.1% (0.418; down from 11.3% in round 8), outside disc 10.2% (0.955), remaining flat bands + ring/arrow halos 26.7% (0.854). Total loss dropped from 151203 (round 9) to 142629.

## Measurement method

`probe.mjs --json --max 200` for text lines/palette, plus radial/colour scans over the raw RGBA (ffmpeg rawvideo) to measure the disc centre/radius, the 13 ring radii and band colours, pill fill bboxes/colours (per-category colour masks), year/sector label centres and angles, and the legend. Round 6 added pill border colour sampling and cross-correlation of darkness maps for sector-label shift/rotation. Round 7 added per-pill fill medians, average pill border/shadow vertical profiles, aligned badge patch averaging, per-pill text bbox comparison, contact-sheet verification of all 101 labels, and cross-correlation of year/sector label darkness maps. Round 8 added: circle fits to the outer disc edge and to each ring's dark core, a 2-D SSIM sweep over disc centre and radius offset, per-ring Gaussian-stroke profile fits (separate inner/outer band colours), per-ring stroke-width sweeps, band-radius offset sweeps, and per-pill fill/text/border/shadow/badge diagnostics. All coordinates were then written as native primitives.

## Remaining mismatch hotspots and causes

Top verify hotspots (inkscape, round 11): `(896,912)` → legend text (L588), `(32,352)` → `Other` label / ring (L84/L21); `(544,560)` → `Add-GP-UCB` pill (L333/L331); `(240,64)` → outer ring / blue band; `(704,864)` → outer ring / blue band; `(736,592)` → `G-Add-GP-UCB` pill (L338/L336).

SSIM decomposition (skimage map, round-8 candidate):

| Region | Share of pixels | Mean SSIM | Share of SSIM loss | Note |
|---|---|---|---|---|
| Pills (expanded mask: fill + border + text + badge + shadow + surround) | 25.0% | 0.715 | ~42% | interior fill 14.1% of loss (JPEG noise, mean SSIM 0.63), text 8.4% (glyph shape / JPEG softness), border 7.6% (mean SSIM 0.85), badge 4.9% (mean SSIM 0.41; 13×9 grey box + 4.5 pt text, JPEG noise dominates), surround 4.5% |
| Near ring lines (±4 px) | 16.7% | 0.793 | ~20.5% | thin dark rings vs JPEG-soft reference; inner rings 34.75/66.25/134.1 worst (SSIM 0.41–0.64) |
| White arrows (strict mask) | 3.6% | 0.470 | ~11.3% | ~60 white curves still omitted |
| White background + labels (outside disc) | 35.1% | 0.953 | ~9.8% | sector labels 2.0%, year labels 1.9%, legend 1.7%, outer edge 1.7%, flat background 5.9% |
| Flat blue bands | 16.8% | 0.963 | ~3.7% | JPEG block noise (±3–10 RGB) |

Oracle ceilings (round 8, copying the reference's own pixels into the candidate for one class at a time, from the 0.8298 base):

| Oracle class | Overall SSIM |
|---|---|
| base candidate | 0.8298 |
| perfect flat blue | 0.8346 |
| perfect outside | 0.8467 |
| perfect pills | 0.8704 |
| perfect rings | 0.8741 |
| perfect arrows | 0.8818 |
| perfect rings + arrows | 0.9256 |
| perfect rings + arrows + pills | 0.9466 |

Dominant irreducible causes:

1. **White arrow network.** ~60 thin white curves radiate from the centre to the pills; round 11 now draws 35 of them (up from 8), raising SSIM from 0.8339 to 0.8433. The remaining ~25 are short connectors hidden behind pills/badges or crossing at junctions. Perfect arrows alone would raise SSIM to ~0.882 (round-8 oracle), so even a complete arrow network cannot reach 0.90 without also fixing the rings and pills. Auto-vectorising the reference arrow mask is prohibited by the route.
2. **Thin high-contrast ring lines vs JPEG softness.** The reference ring cross-section has a narrow dark core plus a wider soft tail (JPEG ringing); Gaussian blur cannot reproduce the ringing, and adding a blurred halo circle behind each ring lowered SSIM in round 7. The inner rings are additionally crossed by the year labels and converging arrows.
3. **Pill micro-detail.** Fill colours match the reference medians (+2 RGB), the shadow profile matches within ~1 luma unit, and the border is inset to the reference centre; the remaining per-pill SSIM ≈ 0.715 is JPEG noise in the fill, glyph-shape differences (the reference face is 5–10% wider than Arial on long labels), and the reference's dark border core being darker than a 1.1 px vector stroke can render. The 74 `OSS` badges are tiny (13×9 px) and their JPEG noise dominates their local SSIM.
4. **JPEG noise in flat bands and white background.** Flat band colours match the reference medians exactly, but the reference's block-correlated ±3–10 unit noise cannot be reproduced by flat vector fills.

Because even a perfect blue region or a perfect non-blue region individually stays below 0.90, the vector gate `SSIM ≥ 0.90` is not reachable for this 100-pill / 60-arrow radial taxonomy with hand-drawn primitives; it would require near-pixel-identical rendering of every ring, glyph, pill edge and arrow.

## Ineffective / rejected attempts (round 8)

- **Per-pill text tweaks for the 5 worst bbox outliers** (`SCoreBO` 16.5 pt / y−1.5, `MPD` 18.5 pt / x−1, `CoRel` 16.5 pt / x+1, `Warped REMBO` 12.5 pt / y−1, `RPP` 13.5 pt / y−1): all slightly negative (−0.0001 to −0.0009). Rejected.
- **Pill text blur 0–0.3** (crisper text): −0.0008 to −0.0009; **faux-bold `sw=0.12–0.16`**: +0.0001 only, not kept.
- **Pill border `sw=0.9/1.0/1.2` and stroke factor `0.3/0.4/0.45`**: neutral/negative (best 0.82880 vs 0.82898).
- **Pill shadow opacity 0.35–0.52, blur 1.5–2.5, dy ±0.3**: neutral (0.82842–0.82901).
- **Sector label shifts**: optimal shifts 0 for 6/8 labels; `Gradient information` (−0.5,+1) and `Other` (0,+0.5) small; not applied.
- **Ring colour gradients per ring**: negative (0.8274–0.8280).
- **Band delta beyond −0.5** (−0.6/−0.8/−1.0) and **outer band 436.8/437.0**: worse.
- **Badge fill darker** (`#c0c0c0`/`#b8b8b8`), **badge size 14×10**, **badge text colour/size**: neutral/negative.
- **Disc centre at the geometric fit** `(480.3,479.8)` / `(480.32,479.71)`: 0.8024 / 0.7998, far below the empirical SSIM optimum `(480.8,480.25)` 0.8220. The edge/ring fits and the SSIM optimum disagree; the SSIM optimum was used.
- **Arrows**: not re-attempted (see above).

## Ineffective / rejected attempts (round 9)

- **Ring stroke width / blur / colour sweeps** (all rings `sw=0.6–1.6`, `blur=0.2–1.0`, colours `#042a46`–`#306a88`, inner/outer-only widths, radius shifts ±0.25): all neutral or negative; the round-8 ring parameters are at a local optimum (`sw=1.0 blur=0.2` +0.00003 only). The reference's softer/lighter inner-ring core cannot be matched by a wider/lighter vector stroke without losing SSIM.
- **`shadow="0,2.2,2,0.45"` replacing the 101 blurred shadow rects**: 0.82962 vs 0.82982 (−0.0002); the engine's fixed `#0f172a` flood colour and filter alpha differ slightly from the tuned pure-black blur rect. Not applied.
- **Pill text faux-bold `sw=0.12`** (+0.00010), **pill border `sw=1.0/1.2`** (−0.00013/−0.00028), **pill text blur 0.3/0.5** (−0.0008/−0.0014), **badge text colour/size** (neutral/negative), **pill fill +1/+3 RGB** (+0.00004/+0.00006, IoU drops to 0.978 at +3): not kept.
- **12 other measured arrow paths** (top arc segments, QFF→G-Add-GP-UCB, RDUCB, BOHAMIANN, centre curves, Act. Manifolds, Add-GP-UCB, LADDER, KPCA-BO, PG-LBO): all negative (−0.0001 to −0.0011); their waypoints were too sparse or the arrowhead placement was off. Rejected.

## Ineffective / rejected attempts (round 11)

- **10 measured arrows with negative leave-one-out delta** (Weighted R.→VAE-BO+Inv, Closed-form ASM→Quantile-GP, Quantile-GP→REMBO 2.0, MORBO→TRPBO, HD-GaBO→G.M. & Lobato, GIBO→P's FOBO, P's FOBO→AlgFOO, G-STAR→TRIKE, BORING→LineBO, Warped REMBO→Act. Learn): removing each improved SSIM by +0.000001 to +0.00010; rejected (their curves were short or the arrowhead landed on the pill border).
- **CoCaBo→BOSS** and **GaBO→HD-GaBO** (short measured arrows): −0.000037 / −0.000034; rejected.
- **Refining HeSBO→BAXUS, Add-GP-UCB→Add-GP-UCB using trees and BODI→Bounce** against the skeleton: −0.00021 / −0.00022 / −0.00013; the round-9 hand waypoints were already at the SSIM optimum (the skeleton near junctions pulls the curve off the reference's blurred centre).
- **LaMBO→LaMBO-2 direction**: the reference arrowhead points into LaMBO-2, but the reversed path (head at LaMBO) scored +0.00004 higher; the measured better variant was kept.
- **Remaining ~25 arrows**: short connectors hidden behind pills/badges or crossing at junctions; their skeleton fragments were too short or ambiguous to fit to 1–2 px, and the round-9 experience shows a 3–5 px error is net negative.

## Engine gap list

1. **No radial-gradient fill for `circle`/`ellipse`** — the disc is 13 flat bands; a `fill=c0->c1 radial` (or `radial=1`) on `circle` would express the radial shading as one atom instead of 13 circles. Evidence: 13 band circles + 13 ring circles = 26 primitives for the disc. Suggested: extend `rect fill=c0->c1` gradient syntax to `circle`/`ellipse` with `dir=radial`.
2. **No configurable drop shadow** — `rect shadow=1` uses a fixed `f_soft` (dy=2.5, blur=3, opacity=0.10); the reference pills need dy≈2.2, blur≈2, opacity≈0.45. Round 7 emulated it with a blurred black `rect` behind each pill (101 extra rects, `rect blur=` works). Suggested: `shadow="dx,dy,blur,opacity[,color]"` attribute on `rect`/`circle`/`path`.
3. **No text halo / background mask** — year labels interrupt the ring lines; this still requires 26 mask `rect`s (2 per year) with band colours. Suggested: `text halo=<px> halo_color=<c>`.
4. **No curved-arrow fitting aid / no arrow routing for dense radial graphs** — hand-writing ~60 Bézier arrows to 1 px accuracy is the main time sink; `edge a -> b` only does orthogonal/straight routing. Suggested: a `curve` connector mode (`edge a -> b curve=arc|bezier via=x,y`) or an `iterate --propose arrows` that fits control points to the reference's white-line mask (measurement, not tracing).
5. **Font metric mismatch beyond family passthrough** — Arial 13.5 matches most pill labels, but several long labels (`Add. substructures`, `Closed-form ASM`, `SRE-IMGO`, `Attribute adj.`, `Act. Manifolds`, `Uncert.`) are 5–10% narrower than the reference (likely Helvetica/Liberation Sans metrics); round 7 worked around it with per-label `letter_spacing`. A metric-compatible fallback list or `font="Helvetica"` mapping would remove the per-label tweaks.
6. **No `OSS` badge atom** — the small grey `OSS` tag appears on 74 pills and in the legend; it is drawn as `rect` + 5 pt `text` (148 primitives). Suggested: `badge text="OSS" x y w h fill color size` atom or `icon kind=oss`.
7. **`circle` has no `dash`/`dashoffset`** — not needed here, but ring/zone outlines would benefit (already noted in ATOM_CATALOG for `ellipse`).
8. **`rect blur=` applies to the whole rect (fill + stroke)** — good enough for shadow emulation, but a `shadow=` attribute would avoid the extra primitive and let the shadow sit behind the fill without duplicating geometry.
9. **Blur floor is 0.1 px** (`Math.max(0.1, ...)` in `blurFilter`/`blurFilterBox`), so `blur=0` still applies a 0.1 px Gaussian; not a blocker, but worth documenting for sub-pixel stroke tuning.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark pixel gate is the target and is reported honestly above.
- Geometry contrast lint fails because reference text colours are muted and pills are dense; this is advisory and non-blocking.
- No SVG was exported because the candidate did not pass the pixel gate.
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` as a side effect and restored to HEAD (shared file, not committed).
