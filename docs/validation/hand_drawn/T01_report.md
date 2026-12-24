# T01 (taxonomy) — hand-drawn semantic replica report

- **Reference:** `benchmark/references/T01.webp` (480×537 gallery thumbnail; full-resolution original is not present in this checkout)
- **Candidate:** `benchmark/candidates/T01_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn (`.sema`)

## Final metrics

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **FAIL** — `meanAbs=15.97` (gate ≤ 14), `inkIoU=0.652` (gate ≥ 0.45, pass), `diffInk=24356` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.42` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`image=0`, no bitmap/asset nodes) |
| Benchmark `foreground_iou` | **0.9821** (gate ≥ 0.85 — pass) |
| Benchmark `mae` | **0.05615** (gate ≤ 0.05 — **not met**) |
| Benchmark `ssim` | **0.7559** (gate ≥ 0.90 — **not met**) |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

Compiled SVG counts: `text=129`, `path=110`, `rect=10`, `ellipse=8`, `line=147`, `polygon=0`, `polyline=0`, `image=0`, `g=473`.

The candidate passes the structure gate and IoU gate, but **does not reach the SSIM ≥ 0.90 / MAE ≤ 0.05 vector gate**. No thresholds or gates were modified.

## What was drawn

Redrawn from scratch after measuring the 480×537 thumbnail with `probe.mjs` plus pixel scans (panel bounds, dashed-box bounds, node centres/radii, edge endpoints, text baselines/widths, red dashed ellipses, logo element positions):

- **Three panels** (`rect rx=5`, no stroke): green `#daf1d2` (y 7–123.5), blue `#ddeaf8` (123.5–341.5), orange `#fae4d5` (341.5–530.5), x 6.5–472.5.
- **12 dashed rounded boxes**, each split into 4 straight dashed `line`s + 4 corner `path` arcs (`stroke=#2f3b3b sw=1.3 dash="3.5,2.8"`), with a per-side `dashoffset` fitted against the reference dash phase (top/bottom/left/right each matched to within 0–9 px of the reference dash pattern).
- **51 graph nodes** (`circle r=8.9 sw=1.6`; green fill `#4fa531` with dark-green outline `#2f6a2f`, blue fill `#4e6db7` with dark-navy outline `#312441`; white Comic Sans MS bold labels) and ~40 edges (`line sw=2.2` black; `#155b1d sw=2.8` green shortest-path/tour edges; `#1b5a35 dash="2,2"` green dotted edit-distance edges; arrowheads via `arrow=end arrow_size=8`).
- **7 red dashed ellipses** (G1 ×2, G2 ×2, G3 ×3; the three G3 ellipses are rotated, drawn as `path` elliptical arcs because `ellipse` has no `rot`), plus the red double-headed arrow in Maximum Common Subgraph.
- **Header** (`Local ←`, `Polynomial-Time Problems`, `→ global`), **GraphArena** title, and **4 dataset logos** approximated with native primitives: OpenFlights globe (r=22 at (156,174), pink/blue hemisphere fills, red/blue parallels and meridians, 9 dots, 4-path airplane), DBpedia (yellow curved tree + filled navy open-book path with spine notch), DBLP (22-node coloured network with distance-threshold edges), PubChem (3+3 fused hexagon rings + red atoms + bonds).
- **Orange panel:** Problem Generation 19-line prompt block (Comic Sans MS, size 5.0–5.5, bold/regular per line), LLM Inference / Scorer titles, 3 inner boxes (`rx=6 fill=#fce5d6 stroke=#8b5a3c sw=1.2`), 3 coloured scorer buttons (green `#50aa31` / yellow `#ffc002` / red `#f50202`, dark borders, tinted white labels), brown arrows, and the vertical arrow from Maximum Clique down to Problem Generation.
- **Reasoning Quadrants:** warm-grey double-arrow axes (`line arrow=both stroke=#9a8a82`), P/NP, 6 quadrant labels, Small/Large Graphs, Reasoning Quadrants, Evaluation Framework.

## What changed this round

1. Cherry-picked engine commit `7362fc51` (literal `font-family` passthrough) and switched every text element to `font="Comic Sans MS"`, then re-optimised each element's size, x and baseline against the reference with Comic Sans MS (bold/regular).
2. Replaced each dashed-box `rect` with 4 straight dashed lines + 4 corner arcs, fitting a separate `dashoffset` per side against the reference dash phase (`dash="3.5,2.8"`). This was the largest single gain (SSIM 0.724 → 0.755).
3. Fixed scorer-button fills/borders to the sampled reference colours and tinted the button labels (light green/yellow/pink instead of pure white); enlarged `Hallucinatory` to match the reference width.
4. Fixed inner-box fill (`#fce5d6`), border colour/width, and the box→button arrow weight/arrowhead size.
5. Redrew the four logos (larger OpenFlights globe at the measured centre/radius, DBpedia book spine notch, denser DBLP network, smaller PubChem rings) and the quadrant axis colour/position.

## Remaining mismatch hotspots

| Region | SSIM | Deficit share | Main cause |
|---|---|---|---|
| LLM Inference + Scorer (o2) | 0.71 | 14.2% | 5.5–6.5 px text glyphs, inner-box border weight, button label glyphs, arrowheads |
| Dataset logos (arena) | 0.64 | 13.4% | OpenFlights 0.39, DBLP 0.27, PubChem 0.37, DBpedia 0.55 — detailed raster logos approximated with a few dozen primitives |
| Reasoning Quadrants | 0.79 | 10.0% | Axis line weight/colour, 7–9 px labels, arrowheads |
| Problem Generation (o1) | 0.70 | 8.4% | 19 lines of ~4.5 px reference text; glyph shapes/weight differ |
| Connected Component (g3) | 0.58 | 6.6% | Three rotated red dashed ellipses (arc approximation), overlapping nodes/edges |
| Graph boxes (g1/g2/g4, b1–b8) | 0.72–0.84 | 3–5% each | Node labels, box labels, 1–2 px edge/outline differences, dash corner phase |
| Header | 0.84 | 3.1% | `Polynomial-Time Problems` glyph metrics |

## Why the gate is not reachable yet

The reference is a **480×537 gallery thumbnail** (dense fine detail, WebP-softened edges). With the new font passthrough, text is no longer the main blocker:

- **Reference shapes + candidate text**: SSIM **0.9106**, MAE 0.0229 — text alone is compatible with the 0.90 gate.
- **Candidate shapes + reference text**: SSIM **0.8431**, MAE 0.0338 — shapes are now the bottleneck.
- **Current**: SSIM **0.7559**, MAE 0.0562.

To pass SSIM ≥ 0.90 the shapes would need to be ~99% pixel-identical to the reference (the 0.90 gate sits just below the ~0.91 ceiling measured with perfect shapes + current text). Sensitivity: shifting the reference by 0.5 px drops SSIM to 0.806 and by 1 px to 0.502, so every edge, dash, glyph and logo detail must align within ~0.3 px. The remaining deficit is spread across the four detailed logos, the 19-line tiny-text block, the 3 rotated red ellipses, the quadrant axes/labels, and sub-pixel node/edge/outline differences.

## Engine gap list

1. **`ellipse` has no `rot`** — the three rotated red dashed ellipses in Connected Component had to be written as `path` elliptical arcs (`A rx ry rot ...`). Adding `rot` to `ellipse` would keep them as atoms.
2. **`rect` default stroke** — omitting `stroke` draws the default `#111827 sw=1.3` outline; every filled panel/box must write `stroke=none`.
3. **Dash phase is per-shape, not per-side** — matching the reference dash phase on all four sides of a rounded box required splitting each box into 4 `line`s + 4 corner arcs with individual `dashoffset`s (12 boxes → 96 primitives). A `dashoffset` per side or a `dash_phase="auto"` option would avoid this.
4. **No soft-edge / JPEG-blur emulation** — the thumbnail's edges are 2–3 px soft transitions; crisp vector strokes at 480 px leave a systematic SSIM deficit.
5. **No logo/icon atoms for OpenFlights, DBpedia, DBLP, PubChem** — each is a self-contained logo approximated with 10–40 primitives; they remain the largest hotspot (arena SSIM 0.64).
6. **Font passthrough works** (`font="Comic Sans MS"` resolves to the installed face in Inkscape/Chrome) — this closed the earlier font gap and raised text-only SSIM from ~0.87 to ~0.91.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- No SVG was exported because the candidate did not pass the pixel gate.
- `docs/validation/hand_drawn/report.json` was regenerated by `python scripts/benchmark_handdrawn.py` but is a shared file and was left uncommitted.
