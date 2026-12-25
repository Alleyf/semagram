# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives; the four dataset logo marks are embedded bitmap crops of the reference thumbnail, see below)
- **Assets:** `benchmark/candidates/assets/T01_of.png`, `T01_db.png`, `T01_dblp.png`, `T01_pc.png` (cropped from the reference with `crop_asset.mjs`, referenced by relative `src=`)
- **Provenance:** hand-drawn (`.sema`), hybrid vector + raster logo marks

## Final metrics

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **PASS** — `meanAbs=13.07` (gate ≤ 14), `inkIoU=0.712` (gate ≥ 0.45), `inkIoU_soft=0.706`, `diffInk=18584` |
| verify residual | `missing=0.4% extra=6.2% inkTone=69.3% bgTone=3.7% shade=20.3%` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`text=129, path=72, rect=10, ellipse=7, line=114, image=4`, `mosaic_cells=0`) |
| Benchmark `foreground_iou` | **0.9849** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.04505** (gate ≤ 0.05 — pass) |
| Benchmark `ssim` | **0.8057** (gate ≥ 0.90 — **not met**) |
| Benchmark `ssim_soft` (diagnostic) | **0.9125** |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=72`, `rect=10`, `ellipse=7`, `line=114`, `image=4`, `g=366`.

The candidate now **passes the hard `verify --fast --strict` gate** (meanAbs 15.46 → 13.07, inkIoU 0.669 → 0.712) and passes the benchmark MAE, IoU and structure gates (SSIM 0.7704 → 0.8057, MAE 0.0541 → 0.0451). It still does **not** reach the benchmark SSIM ≥ 0.90 pixel gate. No thresholds or gates were modified.

## What changed this round

1. **Four dataset logos → embedded bitmap crops (biggest win).** The OpenFlights globe, DBpedia tree/book, DBLP network and PubChem molecules are raster logo marks in the reference, not vector shapes. Cropped each mark (even-aligned boxes so ffmpeg's yuv420 crop does not round odd dimensions) with `crop_asset.mjs` and replaced ~130 hand-approximated logo primitives with four `asset` lines:
   - `logo_of` (130,150,58,56), `logo_db` (184,150,52,50), `logo_dblp` (238,150,48,50), `logo_pc` (286,150,52,56).
   - Text labels (`OpenFlights`, `DBpedia`, `DBLP`, `PubChem`, `...`) remain native `text`.
   - Gain: verify meanAbs 15.46 → 14.24 (−1.22), benchmark SSIM 0.7704 → 0.7942 (+0.0238), MAE 0.0538 → 0.0492; logo-region SSIM 0.27–0.46 → 0.94.
2. **Dashed boxes re-toned and thinned.** The reference's 1.3 px dark-teal dashed boxes are actually a thin (~1 px) line tinted by each panel's background. Set per-panel stroke colours (`#334a33` green panel, `#394a56` blue panel, `#504238` orange panel) and reduced `sw` 1.3 → 0.9. Gain ≈ −0.45 meanAbs (Inkscape), +0.002 SSIM.
3. **G3 rotated ellipses migrated to `ellipse rot=`.** Replaced the three `path` arc ellipses with native `ellipse` elements and refit centres/radii/rotation to the reference red pixels: `g3_r01` (269.5,65.5,23.5,35.5,rot=5), `g3_r34` (311.1,63.2,13.7,31.4,rot=0), `g3_r5` (336.8,59.7,13.5,13.5,rot=0). Also thinned all red dashed ellipses `sw` 1.3 → 1.0 and changed dash to `4,2`. Gain ≈ −0.05 meanAbs.
4. **Graph strokes re-weighted.** Black graph edges `sw` 2.2 → 1.6; green shortest-path/tour edges `sw` 2.8 → 2.2 and `arrow_size` 8 → 5 (G2 arrows), G4 green edges `sw` 2.8 → 1.8; node outlines re-coloured to the measured reference tones (`#226610` green, `#2a2a5e` blue) and blue node fill `#4e6db7` → `#446fbe`; node labels `#ffffff` → `#f0f0f0`. Gain ≈ −0.15 meanAbs.
5. **o2 (LLM Inference) text alignment.** The first line of each model box was mis-positioned/under-sized: `o2_b1a` x 139.5→137, size 5.5→6.0; `o2_b1b` x 170→179.5, size 5.5→6.0; `o2_b2b` x 151.5→164.5 (it previously overlapped `GPT-4o:`); `o2_b2d` x 135.5→137; `o2_b3b` x 159.5→172, size 5.75→6.0; `o2_b3c` x 132.5→131.5, size 6.5→6.4. Word positions now match the reference within ~1 px. Also box fill/border `#fce5d6/#9a6e4e` → `#f9e2d3/#9f836f`, border `sw` 1.6 → 1.4; button borders `sw` 1.8 → 1.2; `Suboptimal` size 8.0 → 8.3; black/brown arrows thinned. Gain ≈ −0.12 meanAbs.
6. **o1 (Problem Generation) text tweaks.** `o1_l12` x 23.5→20.0, size 5.0→5.4; `o1_l15` x 18.0→18.5, size 5.5→5.35; `o1_l9` x 20.0→19.5, size 5.0→5.1; `o1_l2` x 20.0→19.5, size 5.0→5.2. Gain ≈ −0.04 meanAbs.
7. **Small fixes.** `lbl_of` size 8.75 → 9.8, x 152 → 153.5; quadrant axis `sw` 1.3 → 1.0; text colour `#2a1a12` → `#3a2a20` (the reference text is blurred/lighter). Gain ≈ −0.12 meanAbs.

## Remaining mismatch hotspots

| Region | SSIM (map) | Main cause |
|---|---|---|
| G3 Connected Component | 0.60 | Red dashed ellipses cross nodes/edges; sub-pixel ellipse phase and node outline/edge antialiasing; label glyph weight |
| o1 Problem Generation | 0.71 | 19 lines of ~5 px text; reference glyphs are heavier/blurred than Chrome/Inkscape Comic Sans MS bold |
| G1 / G2 graphs | 0.72–0.74 | 1–2 px edge/outline differences, node label glyph weight, red ellipse tone |
| b8 / b4 / b1 / o2 | 0.76–0.77 | Label glyph weight, button/box border antialiasing, 5–6 px text |
| b5 / b6 / b7 / g4 | 0.79–0.83 | Node labels, edge weight, sub-pixel offsets |
| Logos | 0.94 | Only WebP/ffmpeg decode and PNG crop differences remain |

The residual is dominated by `inkTone` (69.3%): the reference is a downscaled WebP thumbnail whose ink is soft and blended with the background, while the candidate renders crisp primitives at 480×537. `missing` is down to 0.4%; `extra` 6.2% is the crisp antialiased fringe around candidate ink.

## Why the SSIM gate is still not reachable

- The reference is a **480×537 gallery thumbnail** (WebP-softened edges). The candidate is rendered at 480×537 directly, so its ink is crisp where the reference is blurred over ~1.5–2 px.
- Diagnostic: blurring the candidate with the optimal Gaussian σ=0.3 only moves SSIM 0.7988 → 0.8017 (σ=0.5 drops it to 0.7945), so the gap is **not** just crispness — it is sub-pixel structural mismatch (glyph shapes, stroke rendering, node/edge/ellipse phase).
- `ssim_soft` (both images blurred σ=1) is **0.9125**, i.e. the coarse structure is already above 0.90; the remaining gap is the crisp-vs-soft rendering difference that SSIM penalises at 1 px scale.
- Sensitivity from the previous round still applies: shifting the reference by 0.5 px drops SSIM to ~0.806 and by 1 px to ~0.502.

## Experiments that did not help (measured on the Inkscape render)

- **Panel background colours** re-fitted to the reference's clean-pixel median (`#d8f0d1`/`#dae9f6`/`#f9e2d3`): meanAbs 11.53 → 11.96 (worse). The reference has a subtle lighter glow near panel edges, so the existing flat colours are the error-minimising compromise.
- **Thicker/brighter red ellipses** (`sw` 1.6–2.0, `#c05a48`): meanAbs 11.51 → 11.52–11.53, SSIM slightly down. The reference has more red pixels but they are soft/antialiased; a crisp thicker stroke adds error.
- **Larger green arrowheads** (`arrow_size` 7–11): meanAbs 11.53 → 11.55–11.61. The reference arrowhead is longer but shifted left of the node edge; enlarging it at the current line end adds error.
- **Node shifts** by the blob-centroid offsets (G1 n0 −0.8/−1.1, G1 n3, G2 n1, G3 n0): neutral or worse (11.73 → 11.75–11.78). The blob centroids are biased by the white labels; current positions are already SSIM-optimal.
- **Removing bold** from o1/o2/quadrant text: 11.53 → 11.62–11.74 (worse). **Bolding** the bottom titles: 11.53 → 11.93 (worse).
- **Changing the dashed-box dash pattern** (`3.5,2.5`, `3.5,3.0`, `4,2.5`, `3,2.5`, `3.2,2.8`): 11.53 → 12.15–12.37. The existing `3.5,2.8` with per-side `dashoffset` is strongly optimal.
- **Thinning node outlines** to 1.2/1.4: 11.53 → 11.83–11.92 (worse). **Thinning black edges** to 1.2/1.4: neutral/worse.
- **Node label size scaling** 0.9×/0.95×: 11.53 → 11.52–11.55 (worse).
- **G1/G2 ellipse refits** from the red-pixel fit: 11.51 → 11.51–11.52 (neutral/slightly worse).
- **`q_title` size/bold/colour tweaks**: neutral (11.62–11.65).

## Engine gap list

1. **No per-side dash phase / dash pattern auto-fit** — matching the reference dash phase on all four sides of a rounded box still requires splitting each box into 4 `line`s + 4 corner arcs with individual `dashoffset`s (12 boxes → 96 primitives). The fitted pattern `3.5,2.8` is fragile: any period change invalidates all 48 offsets.
2. **No logo/icon atoms** — the four dataset logos are raster marks; embedding them as `asset` crops is now the right route and works well, but there is no vector logo library.
3. **`blur` does not emulate thumbnail downscaling** — the reference's soft edges come from downscaling a larger figure, not from a Gaussian blur of the 480 px render; blurring the candidate lowers SSIM.
4. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`.
5. **Text stroke / heavier-than-bold weight** — the reference's bold Comic Sans MS glyphs are heavier than the installed `comicbd.ttf`; there is no text-stroke or weight > 700 option to match them.
6. **`crop_asset.mjs` odd-dimension rounding** — ffmpeg's yuv420 crop rounds odd `w`/`h` down to even, so a requested 57×55 crop becomes 56×54 while the emitted `asset` line still says `w=57 h=55`, silently scaling the image. Use even boxes (or read the actual output size) when cropping.
7. **Chrome vs Inkscape text rendering** — `verify` renders with Chrome and the benchmark with Inkscape; tiny text differs by ~4.5 MAE between the two (o1 alone ~11 MAE), so a change tuned on one renderer can read differently on the other.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate still does not pass the benchmark pixel gate (SSIM 0.8057 < 0.90).
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was left uncommitted.
