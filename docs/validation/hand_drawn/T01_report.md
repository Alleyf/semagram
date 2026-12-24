# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn (`.sema`)

## Final metrics

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **FAIL** — `meanAbs=18.32` (gate ≤ 14), `inkIoU=0.594` (gate ≥ 0.45, pass), `diffInk=29237` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.57` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`image=0`, no bitmap/asset nodes) |
| Benchmark `foreground_iou` | **0.9810** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.06618** (gate ≤ 0.05 — **not met**) |
| Benchmark `ssim` | **0.6715** (gate ≥ 0.90 — **not met**) |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=60`, `rect=22`, `ellipse=8`, `line=102`, `polygon=0`, `polyline=0`, `image=0`, `g=390`.

The candidate passes the structure gate and IoU gate, but **does not reach the SSIM ≥ 0.90 / MAE ≤ 0.05 vector gate**. No thresholds or gates were modified.

## What was drawn

Redrawn from scratch after measuring the 480×537 thumbnail with `probe.mjs` plus pixel scans (panel bounds, dashed-box bounds, node centres/radii, edge endpoints, text baselines/widths, red dashed ellipses, logo element positions):

- **Three panels** (`rect rx=5`, no stroke): green `#daf1d2` (y 7–123.5), blue `#ddeaf8` (123.5–341.5), orange `#fae4d5` (341.5–530.5), x 6.5–472.5.
- **12 dashed rounded boxes** (`rect rx=13 stroke=#2f3b3b sw=1.3 dash="4.5,2.5"`): 4 green-row (Common Neighbor, Shortest Distance, Connected Component, Graph Diameter), 4 blue-row-1/2 (Graph Edit Distance, Travelling Salesman, Maximum Clique, Maximum Common Subgraph, Maximum Independent Set, Minimum Vertex Cover), 2 orange (Problem Generation, LLM Inference + Scorer).
- **51 graph nodes** (`circle r=8.9 sw=1.6`; green fill `#4fa531` with dark-green outline `#2f6a2f`, blue fill `#4e6db7` with dark-navy outline `#312441`; white bold labels size 9.5) and ~40 edges (`line sw=2.2` black; `#155b1d sw=2.8` green shortest-path/tour edges; `#1b5a35 dash="2,2"` green dotted edit-distance edges; arrowheads via `arrow=end arrow_size=8`).
- **7 red dashed ellipses** (G1 ×2, G2 ×2, G3 ×3; the three G3 ellipses are rotated, drawn as `path` elliptical arcs because `ellipse` has no `rot`), plus the red double-headed arrow in Maximum Common Subgraph.
- **Header** (`Local ←`, `Polynomial-Time Problems`, `→ global`), **GraphArena** title, and **4 dataset logos** approximated with native primitives: OpenFlights globe (circle + red/blue arcs + grid + dots + airplane path + underline), DBpedia (yellow curved network + filled navy open-book path), DBLP (24-node coloured network with distance-threshold edges), PubChem (7 fused hexagon rings + red atoms + bonds).
- **Orange panel:** Problem Generation 19-line prompt block (size 5.5, bold/regular per line), LLM Inference / Scorer titles, 3 inner boxes (`rx=6 fill=#fce5d6 stroke=#7a4a30`), 3 coloured scorer buttons (green/yellow/red) with white labels, brown arrows, and the vertical arrow from Maximum Clique down to Problem Generation.
- **Reasoning Quadrants:** grey double-arrow axes (`line arrow=both`), P/NP, 6 quadrant labels, Small/Large Graphs, Reasoning Quadrants, Evaluation Framework.

## What changed this round

1. Replaced the old `T01.scene.json` (SSIM 0.263 / IoU 0.919 / MAE 0.140) with a from-scratch `.sema` built from measured coordinates.
2. Fixed the engine's default `rect` stroke (`stroke=none` must be written explicitly) — this alone removed dark outlines around all panels and boxes.
3. Matched node outline colours (green nodes have dark-green outlines, blue nodes dark-navy), node radius, edge widths, and red-ellipse geometry/rotation.
4. Applied per-region sub-pixel shifts (+0.3…+0.8 px) measured by cross-correlation between reference and render.
5. Optimised every text element's size, x, baseline and weight against the reference patches (Arial bold/regular), and re-fitted the 19-line Problem Generation block and the 3 LLM-output boxes at size 5.5.
6. Fixed inner-box fill (`#fce5d6`, nearly the panel colour) and border, and enriched the four logos.

## Remaining mismatch hotspots

| Region | SSIM | Main cause |
|---|---|---|
| Problem Generation body (o1) | 0.43 | 19 lines of ~4.5 px reference text; Arial glyph shapes/weight differ and the reference is denser |
| Connected Component (g3) | 0.51 | Three rotated red dashed ellipses (approximated with arcs), dash phase, overlapping nodes |
| Dataset logos (arena) | 0.54 | OpenFlights/DBLP/PubChem are detailed raster logos approximated with a few dozen primitives; largest single hotspot |
| LLM Inference + Scorer (o2) | 0.58 | 5.5 px text glyphs, inner-box border weight, button label glyphs |
| Dashed boxes | 0.50–0.62 | Dash phase/period cannot be matched per edge; reference dashes are ~4 on / 3 off with JPEG-softened ends |
| Graph boxes (g1/g2/g4, b1–b8) | 0.66–0.78 | Node labels and box labels use a rounded handwritten font (Comic Sans-like) vs engine Arial; 1–2 px edge/outline differences |

## Why the gate is not reachable with the current engine

The reference is a **480×537 gallery thumbnail** (dense fine detail, WebP-softened edges) whose text uses a **rounded handwritten font (Comic Sans MS-like)**. The engine only maps `font=` to Arial or Times New Roman.

Measured decomposition (reference vs current render):

- **Candidate shapes + reference text** (i.e. text mismatch removed): SSIM **0.8024**, MAE 0.0373.
- **Reference shapes + candidate text** (i.e. shape mismatch removed): SSIM **0.8676**, MAE 0.0290.
- **Ceiling estimate** (reference shapes kept, text pixels replaced by the best-fitting Arial/Comic Sans rendering at optimised size/position): SSIM **≈ 0.898**, MAE ≈ 0.021 — i.e. even with pixel-perfect shapes the 0.90 SSIM gate is at the theoretical limit for this thumbnail, and with the engine's Arial text the practical ceiling is ~0.87–0.90.
- Sensitivity check: shifting the reference by 0.5 px drops SSIM to 0.806; by 1 px to 0.502. The gate therefore requires sub-0.3 px alignment of every edge, dash, glyph and logo detail.

So the remaining 0.23 SSIM gap is split roughly 60/40 between shape/detail fidelity (logos, dashes, tiny text blocks) and the irreducible font/thumbnail-softness mismatch. Reaching 0.90 would require either a much larger reference (full-resolution original) or a handwritten/rounded font in the engine, plus near-pixel-perfect logo reproduction.

## Engine gap list

1. **Font family limited to Arial / Times New Roman** (`textFont` in `src/core/engine.js` maps `font=` to `FONT_SANS` or `FONT_SERIF`). T01's reference uses a Comic Sans-like handwritten font; `font=comic` / arbitrary `font-family` passthrough (or a bundled rounded sans) would be needed for taxonomy figures of this style. Evidence: text-only SSIM ceiling ~0.87–0.90; `font=Comic Sans MS` currently falls back to Times.
2. **`ellipse` has no `rot`** — the three rotated red dashed ellipses in Connected Component had to be written as `path` elliptical arcs (`A rx ry rot ...`). Adding `rot` to `ellipse` (like `rect`'s label-only `rot` gap) would keep them as atoms.
3. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`. This is documented as a known gap but still a common trap when redrawing from measurements.
4. **Dash phase control is global per shape** — `dashoffset` exists, but matching the reference's dash phase on all four sides of a rounded rect simultaneously is not possible; the reference's dash pattern (~4 on / 3 off) also renders as ~3 on / 4 off at `sw=1.3` with `dash="4,3"`, so `dash="4.5,2.5"` was needed.
5. **No soft-edge / JPEG-blur emulation** — the thumbnail's edges are 2–3 px soft transitions; crisp vector strokes at 480 px leave a systematic SSIM deficit (already noted in the playbook).
6. **No logo/icon atoms for OpenFlights, DBpedia, DBLP, PubChem** — these are self-contained logos; each had to be approximated with 10–30 primitives, and they remain the largest hotspot (arena SSIM 0.54).

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate did not pass the pixel gate.
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was left uncommitted.
