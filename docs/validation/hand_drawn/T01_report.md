# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn (`.sema`)

## Final metrics

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **FAIL** — `meanAbs=15.55` (gate ≤ 14), `inkIoU=0.664` (gate ≥ 0.45, pass), `diffInk=23469` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`image=0`, no bitmap/asset nodes) |
| Benchmark `foreground_iou` | **0.9840** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.05414** (gate ≤ 0.05 — **not met**) |
| Benchmark `ssim` | **0.7696** (gate ≥ 0.90 — **not met**) |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=106`, `rect=10`, `ellipse=10`, `line=166`, `polygon=0`, `polyline=0`, `image=0`, `g=491`.

The candidate passes the structure gate and IoU gate, and improved over the previous round (SSIM 0.7559 → 0.7696, MAE 0.0562 → 0.0541, verify meanAbs 15.97 → 15.55), but **does not reach the SSIM ≥ 0.90 / MAE ≤ 0.05 vector gate**. No thresholds or gates were modified.

## What was drawn

Redrawn from scratch after measuring the 480×537 thumbnail with `probe.mjs` plus pixel scans (panel bounds, dashed-box bounds, node centres/radii, edge endpoints, text baselines/widths, red dashed ellipses, logo element positions):

- **Three panels** (`rect rx=5`, no stroke): green `#daf1d2` (y 7–123.5), blue `#ddeaf8` (123.5–341.5), orange `#fae4d5` (341.5–530.5), x 6.5–472.5.
- **12 dashed rounded boxes**, each split into 4 straight dashed `line`s + 4 corner `path` arcs (`stroke=#2f3b3b sw=1.3 dash="3.5,2.8"`), with a per-side `dashoffset` fitted against the reference dash phase.
- **51 graph nodes** (`circle r=8.9 sw=1.6`; green fill `#4fa531` with dark-green outline `#2f6a2f`, blue fill `#4e6db7` with dark-navy outline `#312441`; white Comic Sans MS bold labels) and ~40 edges (`line sw=2.2` black; `#155b1d sw=2.8` green shortest-path/tour edges; `#1b5a35 dash="2,2"` green dotted edit-distance edges; arrowheads via `arrow=end arrow_size=8`).
- **7 red dashed ellipses** (G1 ×2, G2 ×2, G3 ×3; the three G3 ellipses are rotated, drawn as `path` elliptical arcs), plus the red double-headed arrow in Maximum Common Subgraph.
- **Header** (`Local ←`, `Polynomial-Time Problems`, `→ global`), **GraphArena** title, and **4 dataset logos** drawn with native primitives: OpenFlights globe (r=24 at (157,174), pink/blue hemisphere fills, red/blue parallels and meridians, 9 dots, 2-path airplane), DBpedia (yellow tree with 10 nodes + curved edges, filled navy open-book path with spine notch), DBLP (22-node coloured network with 40 distance-threshold edges), PubChem (two fused-ring molecules + red atoms + bonds).
- **Orange panel:** Problem Generation 19-line prompt block (Comic Sans MS, size 5.0–5.5, bold/regular per line), LLM Inference / Scorer titles, 3 inner boxes (`rx=6 fill=#fce5d6 stroke=#9a6e4e sw=1.6`), 3 coloured scorer buttons (green `#50aa31` / yellow `#ffc002` / red `#f50202`, dark borders, tinted white labels), brown arrows, and the vertical arrow from Maximum Clique down to Problem Generation.
- **Reasoning Quadrants:** warm-grey double-arrow axes (`line arrow=both stroke=#9a8a82`), P/NP, 6 quadrant labels, Small/Large Graphs, Reasoning Quadrants, Evaluation Framework.

## What changed this round

1. **Panel boundary:** moved the blue/orange boundary down 1 px (blue `h=218`, orange `y=341.5 h=189`) to match the measured reference transition at y≈341.5.
2. **Dashed-box edges:** shifted box `g3` up 1.2 px (top 26.2 / bottom 118.2), box `b8` up 0.6 px, box `b4` bottom down 0.7 px, and box `o2` right edge left 0.7 px, from pixel-profile measurements of each side.
3. **Redrew all four dataset logos** from ASCII/pixel maps of the reference: OpenFlights globe re-centred at (157,174) with rx=24/ry=22.5, a 3×3 grid of parallels/meridians and 9 dots at the measured intersections, and a larger airplane silhouette; DBpedia tree re-laid out with 10 nodes at measured centres, curved edges and a thicker open-book path; DBLP network expanded from 22 to 22 nodes over the full 240–292 × 150–200 extent with 40 edges and smaller muted nodes; PubChem replaced with two separate fused-ring molecules at the measured positions with red atoms at the detected clusters.
4. **Scorer panel:** inner boxes re-positioned (top edges +0.6–0.7 px) and borders lightened/thickened (`#9a6e4e sw=1.6`); green/yellow/red buttons shifted to the measured fill extents (`x=245/245.5/245`, `y=372/418/468`, widths 63/62.5/64) with heavier borders (`sw=1.8`).
5. **Graph details:** muted the red dashed ellipses (`#b06a58 sw=1.3`) to match the reference's blurred tone; fixed the Travelling Salesman diagonal arrow direction (2→0 instead of 0→2) and reduced green arrow weight/arrowhead (`sw=2.2 arrow_size=6`).

## Remaining mismatch hotspots

| Region | SSIM | Main cause |
|---|---|---|
| OpenFlights globe (132–181, 151–196) | 0.27 | Dense wireframe grid + 9 dots + airplane; reference is a soft 480 px thumbnail, crisp primitives cannot match the blurred grid |
| DBLP network (240–286, 155–197) | 0.42 | 22-node mesh with ~40 edges; node positions/colours approximate, edges denser in reference |
| PubChem molecules (293–335, 157–203) | 0.46 | Two fused-ring molecules; ring vertices and red-atom positions approximate |
| Connected Component (g3) | 0.59 | Three rotated red dashed ellipses (arc approximation), label glyph weight, node/edge sub-pixel offsets |
| Problem Generation (o1) | 0.69 | 19 lines of ~4.5 px reference text; glyph shapes/weight differ |
| G1 / G2 graphs | 0.72–0.73 | Node labels, 1–2 px edge/outline differences, red ellipse tone |
| Travelling Salesman (b4) | 0.76 | Green arrowheads/weights, node label glyphs |
| LLM Inference + Scorer (o2) | 0.77 | 5.5–6.5 px text glyphs, button label glyphs, arrowheads |
| Reasoning Quadrants | 0.79 | 7–9 px labels, axis weight/colour |
| Graph Diameter (g4) | 0.83 | Node labels, green edge weight |

## Why the gate is not reachable yet

The reference is a **480×537 gallery thumbnail** (dense fine detail, WebP-softened edges). With the new font passthrough, text is no longer the main blocker:

- **Reference shapes + candidate text**: SSIM **0.961**, MAE 0.012 — text alone is compatible with the 0.90 gate.
- **Candidate shapes + reference text**: SSIM **0.796**, MAE 0.044 — shapes are the bottleneck.
- **Current**: SSIM **0.770**, MAE 0.054.

To pass SSIM ≥ 0.90 the shapes would need to be ~60–70 % closer to the reference. Sensitivity: shifting the reference by 0.5 px drops SSIM to 0.806 and by 1 px to 0.502, so every edge, dash, glyph and logo detail must align within ~0.3 px. The remaining deficit is spread across the four detailed logos, the 19-line tiny-text block, the 3 rotated red ellipses, the quadrant axes/labels, and sub-pixel node/edge/outline differences.

Experiments this round that did **not** help (all measured on the benchmark renderer):
- Global or text-only `blur=0.3–0.7` (SSIM 0.756 → 0.756/0.751/0.726; blur spreads ink and hurts SSIM).
- Re-fitting the dash pattern (`3.0,3.3`, `3.2,3.1`, `4.0,2.3`) with analytic per-side phase: 0.746–0.751, worse than the existing fitted `3.5,2.8` (0.756).
- Shifting all graph nodes/edges by the detected bbox-centre offset (−0.5,−0.4): 0.738 (the bbox centre is biased by the blurred fill; the current positions are SSIM-optimal).
- Removing bold from all text (0.743) or scaling text 0.95× (0.717).

## Engine gap list

1. **No per-side dash phase / dash pattern auto-fit** — matching the reference dash phase on all four sides of a rounded box required splitting each box into 4 `line`s + 4 corner arcs with individual `dashoffset`s (12 boxes → 96 primitives). The reference dash is ~4 px on / 2 px off while the fitted pattern is 3.5/2.8; changing the period invalidates all 48 fitted offsets.
2. **No logo/icon atoms for OpenFlights, DBpedia, DBLP, PubChem** — each is a self-contained logo approximated with 10–40 primitives; they remain the largest hotspot (OpenFlights 0.27, DBLP 0.42, PubChem 0.46).
3. **`blur` does not emulate thumbnail downscaling** — the reference's soft edges come from downscaling a larger figure, not from a Gaussian blur of the 480 px render; Gaussian blur lowers peak contrast and hurts SSIM.
4. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`.
5. **`ellipse rot=` is now available** (this round's engine commit) but the three G3 ellipses remain `path` arcs from the previous round; converting them is a follow-up.
6. **Font passthrough works** (`font="Comic Sans MS"` resolves to the installed face in Inkscape/Chrome).

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate did not pass the pixel gate.
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was left uncommitted.
