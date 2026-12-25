# T03 (taxonomy) — hand-drawn semantic replica report

- **Original:** `benchmark/originals/T03.jpg` (928×686, taxonomy, ACL 2025 Findings gallery `acl2025-2025.findings-acl.1113`)
- **Candidate:** `benchmark/candidates/T03_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn
- **Exported SVG:** `docs/validation/hand_drawn/T03.svg`

## Final metrics

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **PASS** (exit 0) — `meanAbs=9.16`, `inkIoU=0.757`, `diffInk=28083` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.56` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`image=0`, no bitmap/asset nodes) |
| Benchmark `foreground_iou` | **0.9719** (gate ≥ 0.80 — pass) |
| Benchmark `mae` | **0.03165** (gate ≤ 0.07 — pass) |
| Benchmark `ssim` | **0.8517** (gate ≥ 0.85 — **pass**) |
| Benchmark `pixel_gate` | **true** (`status: pixel_gate_pass_review_pending`) |

The candidate now passes the verify gate (`meanAbs ≤ 14`, `inkIoU ≥ 0.45`) and all four benchmark pixel-gate criteria (structure, IoU, MAE, SSIM). No thresholds or gates were modified.

## Structure / primitives used

Compiled SVG counts: `text=40`, `path=91`, `rect=173`, `polygon=3`, `ellipse=0`, `image=0`, `g=4`.

- Canvas: 928×686, `bg=#ffffff`, `font=arial`.
- Macros (`def`/`use`): `robot` (3 instances), `ubuntu` (1), `android` (1).
- Primitives: `rect` (panels, sub-panels, boxes, gradient fills for the phone screen, screenshot mosaic cells), `circle` (graph nodes, legend rings, badges), `poly` (block arrows between panels), `path` (connectors, curves, arrows, icons, dashed borders, OpenAI knot), `text` (titles, labels, legend, rotated "Cover Visual Prompt").
- Layout: top cream panel with 4 green sub-panels (Task Pool, Graph Construction, Evaluator Construction, Instruction Generation); bottom-left blue panel (Interactive Environment, ⑤ Output Metrics, Graph Evaluator, Ubuntu logo, desktop screenshot, Android, phone, orange dashed divider, ④ Update Evaluator); bottom-right Agent System panel (① Observe, Main Agent, 3 robots, small Ubuntu/Android badges, ② Plan & Instruct, ③ Take Action); cross-panel green/yellow/blue-dashed connectors.
- Screenshot region (329,394,175×98): coarse 10×10 mosaic of native `rect` cells (median colours) — a stylised abstraction of the photo, not a bitmap.

## What changed in this round (0.8189 → 0.8517 SSIM)

- **Arrowheads:** every arrow now sets an explicit `arrow_size` (4.2–5.5) instead of the default 6; reference arrowheads are ~6–10 px long, the default rendered ~11–15 px. This was the single largest SSIM lever.
- **Arrow geometry re-fitted to the reference centreline:** all 8 Graph Evaluator arrows, the 5 dotted and 3 solid Evaluator Construction arrows, the green/yellow/maroon/blue curves and the two dashed-blue connectors were re-measured and their endpoints/control points corrected (several were 2–5 px off).
- **Panel chrome:** outer panels `sw 1.8→1.1`, stroke `#1f1f1f→#3a3a3a`, `rx 14→18`; sub-panels `sw 1.8→1.3`, stroke `#2a2a2a`; Graph Evaluator panel `sw 1.3`; header dividers `y=99.8 sw=1.4`.
- **Ubuntu logo macro:** ring arcs re-cut so the gaps sit at −120°/0°/120° (the old arcs were rotated ~60°), `sw 5`, dots `r=4` at radius 20.2, orange disc `r=28.5`; small Ubuntu badge arcs thinned.
- **Robot macro:** stroke `sw=5` colour `#6864f0`, head fill `none` (panel background, not white), head/visor/eyes/ears/antenna re-measured from the reference.
- **Android macro:** body extended to the legs (23 px), head/body separator line, legs attached; bottom-right badge android rebuilt without antennae.
- **Phone:** 16 flat bands replaced by 4 `rect fill=c0->c1 dir=down` gradient segments plus a top-shadow gradient; geometry corrected to `x=445 y=530 w=59 h=128`; dark border removed (reference has none); smaller ring-style app circles and bar end-caps.
- **Evaluator Construction:** dashed boxes re-measured (orange `x=393 y=153 w=47 h=64.5`; green `x=451.5 y=112 w=101 h=64` and `y=194.5 h=62`), dash patterns `6.5,5` / `6,5.5`, colours `#ce9029` / `#40a16c`; node circles `r=10.2 sw=2.5`.
- **Graph Evaluator:** node circles `r=10.2`, green stroke `sw=3`, legend box `x=48.5 y=573.8 w=194 h=67.5 dash="2,3"`, legend rings `r=11.5 cy=617`.
- **Agent System:** title baseline `y=343`, "Observe" `size=15.8`, Main Agent `y=487`, "②" circle `cx=834`, "Plan &"/"Instruct" colour `#9a5f7c` and positions, "Take Action" `y=660.5 size=19.2 colour=#e5c24d`, maroon arrows re-fitted `#94506e sw=1.6`.
- **Instruction Generation:** Polish icon bg `#79a89b`, knot `sw=1.15`, Polish text `size=12`, vertical arrows `y=169..188` / `225..243` `sw=1.4 arrow_size=4.8`, composed box fill `#efefef` stroke `#3a3a3a`.
- **Text colours:** Update Evaluator `#5a88cc`, Completed `#46658f`, Active `#c47a58`, Inactive `#8f9c8a`, Observe `#7a9f6a`.
- **Screenshot:** kept the 10×10 mosaic. A jellyfish overlay (bell ellipse + tentacle paths) was simulated offline and **rejected** (global SSIM −0.0005); the mosaic's median colours beat a misaligned shape.

## Remaining mismatch hotspots (SSIM deficit)

Region mean SSIM (skimage map, final candidate):

| Region | Mean SSIM | Note |
|---|---|---|
| Top panel (0–928, 0–305) | 0.873 | text glyph sharpness, 1 px offsets |
| Task Pool (37–162, 70–278) | 0.816 | box border weight, "Ubuntu Tasks" glyphs |
| Graph Construction (196–353, 70–278) | 0.920 | — |
| Evaluator Construction (387–616, 70–278) | 0.798 | dotted arrows, dash phase, node outlines |
| Instruction Generation (650–879, 70–278) | 0.825 | text glyphs, OpenAI knot approximation |
| Bottom-left panel (0–610, 305–686) | 0.834 | screenshot, curves, icons |
| Graph Evaluator (39–256, 394–656) | 0.827 | arrow weight, node outlines |
| Screenshot (329–504, 394–492) | 0.680 | jellyfish photo approximated by 10×10 mosaic |
| Phone (445–504, 530–658) | 0.824 | gradient vs JPEG softness, small icons |
| Bottom-right panel (610–928, 305–686) | 0.846 | maroon arrows, badges, text glyphs |
| Agent System (616–904, 313–676) | 0.846 | "Plan & Instruct" text, maroon arrows, badges |

Worst 16×16 blocks: screenshot jellyfish `(416,448) 0.196`, `(400,448) 0.205`, `(432,448) 0.227`, `(400,416) 0.257`; Agent System `(832,480) 0.262`, `(832,496)/(832,544) 0.307`; "Take Action" `(688,656) 0.305`; green curve `(560,448) 0.314`; instruction text `(832,128) 0.337`, `(816,128) 0.343`; Android badges `(880,624) 0.337`, `(416,576) 0.350`; Evaluator Construction `(560,176) 0.340`; dashed-blue connector `(752,352) 0.363`; legend `(224,640) 0.357`; Polish knot `(752,192) 0.381`.

Dominant irreducible causes: the reference is a JPEG with soft edges/noise while the engine renders crisp Arial glyphs and sharp vector strokes; the screenshot is a photo; and the engine's arrowhead marker is a narrow triangle (width/length 0.8) whereas the reference arrowheads are wider (~1.1–1.2), so `arrow_size` is a length/width compromise.

## Engine gap list (remaining)

1. **No photo/image primitive** — the desktop screenshot (jellyfish photo) is still a 10×10 native `rect` mosaic; an overlay shape tested worse than the mosaic.
2. **Arrowhead marker shape** — `arrow_size` controls size but the marker is a fixed narrow triangle; reference arrowheads are wider. A `arrow_width`/`arrow_ratio` or a wider marker would remove the length/width compromise.
3. **No blur/soft-edge filter** — JPEG softness vs crisp vector edges is a systematic SSIM ceiling.
4. **Font limited to Arial/Times** — no Helvetica/Liberation Sans metrics; glyph shapes differ from the original font.
5. **Alpha only on `ellipse`/`poly`**, not `rect`/`path` — translucent overlays limited.
6. **`rect` default rounded corners (`rx=8`) and default stroke** — sharp-corner / borderless boxes require explicit `rx=0 stroke=none`.
7. **No clip path for gradient rects inside rounded rects** — the phone's bottom rounded corners are handled by drawing a rounded dark rect on top.
8. **`path` stroke-linecap is always round** — arc ends and line caps cannot be set per element (minor).
9. **Dashed rect dash phase is uniform per edge** — reference green box dash phase differs slightly per edge (minor).

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark pixel gate is the target and is reported honestly above.
- Geometry contrast lint fails because reference text colours are muted (e.g. `#7a9f6a`, `#5a88cc`, `#e5c24d`, `#9a5f7c`); this is advisory and non-blocking.
- The exported SVG is gitignored by `docs/validation/**/*.svg`; it was force-added to the commit as requested.
