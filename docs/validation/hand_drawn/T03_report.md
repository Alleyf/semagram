# T03 (taxonomy) — hand-drawn semantic replica report

- **Original:** `benchmark/originals/T03.jpg` (928×686, taxonomy, ACL 2025 Findings gallery `acl2025-2025.findings-acl.1113`)
- **Candidate:** `benchmark/candidates/T03_hand.sema` (hand-written native primitives only; no raster tracing, no embedded bitmaps, no PPTX/PDF/SVG import)
- **Provenance:** hand-drawn

## Final metrics

| Check | Result |
|---|---|
| `verify.mjs --fast --strict` | **PASS** (exit 0) — `meanAbs=11.38`, `inkIoU=0.719`, `diffInk=34338` |
| Geometry lint (advisory) | FAIL — `overlap=0 crossings=0 labels=0/0 contrast=1.65` (muted reference text colours; non-blocking) |
| Benchmark `structure_gate` | **true** (`image=0`, no bitmap/asset nodes) |
| Benchmark `foreground_iou` | **0.9642** (gate ≥ 0.80 — pass) |
| Benchmark `mae` | **0.04003** (gate ≤ 0.07 — pass) |
| Benchmark `ssim` | **0.8189** (gate ≥ 0.85 — **not met**) |
| Benchmark `pixel_gate` | **false** (`status: pixel_gate_failed`) |

The candidate passes the verify gate (`meanAbs ≤ 14`, `inkIoU ≥ 0.45`) and three of the four benchmark pixel-gate criteria (structure, IoU, MAE), but **does not reach the SSIM ≥ 0.85 threshold** (0.8189, gap 0.031). No thresholds or gates were modified.

## Structure / primitives used

Compiled SVG counts: `text=40`, `path=81`, `rect=177`, `polygon=3`, `ellipse=0`, `image=0`, `g=4`.

- Canvas: 928×686, `bg=#ffffff`, `font=arial`.
- Macros (`def`/`use`): `robot` (3 instances), `ubuntu` (1), `android` (1).
- Primitives: `rect` (panels, sub-panels, boxes, gradient bands, screenshot mosaic cells), `circle` (graph nodes, legend rings, badges), `poly` (block arrows between panels), `path` (connectors, curves, arrows, icons, dashed borders, OpenAI knot), `text` (titles, labels, legend, rotated "Cover Visual Prompt").
- Layout: top cream panel with 4 green sub-panels (Task Pool, Graph Construction, Evaluator Construction, Instruction Generation); bottom-left blue panel (Interactive Environment, ⑤ Output Metrics, Graph Evaluator, Ubuntu logo, desktop screenshot, Android, phone, orange dashed divider, ④ Update Evaluator); bottom-right Agent System panel (① Observe, Main Agent, 3 robots, small Ubuntu/Android badges, ② Plan & Instruct, ③ Take Action); cross-panel green/yellow/blue-dashed connectors.
- Screenshot region (329,394,175×98): coarse 10×10 mosaic of native `rect` cells (median colours) — a stylised abstraction of the photo, not a bitmap.

## Remaining mismatch hotspots (SSIM deficit)

Total SSIM deficit is 0.181; 80% lies within 4 px of reference edges. Largest contributors:

| Region / block | Deficit share | Cause |
|---|---|---|
| Agent System panel (616–904, 313–676) | 19.7% | Robot icon strokes/arrowheads, maroon arrows, small badges, text glyph metrics |
| Blue panel remainder (curves, Cover text, phone, Android, Ubuntu) | 15.4% | 1–2 px curve offsets (green/yellow/blue dashed), font glyph shapes, icon detail |
| Evaluator Construction (387–616, 70–278) | 10.7% | Dashed box dash phase, arrowhead size/weight, node outline colours (now darkened to ref) |
| Graph Evaluator (39–255, 394–655) | 10.6% | Arrow stroke weight/arrowhead size, legend text colour, node outline colours |
| Instruction Generation (650–879, 70–278) | 7.0% | Text glyph shapes, OpenAI knot approximation (6-ellipse pinwheel vs exact knot) |
| Screenshot (329–504, 394–492) | 6.0% | Photo content approximated by 10×10 colour mosaic; SSIM 0.664 vs 0.577 before mosaic |
| Header + top-other + Task Pool + Graph Construction | 16.1% | Font rendering differences, 1 px node/arrow offsets |

Dominant irreducible cause: the reference is a JPEG with soft edges and noise (denoised-ref SSIM ceiling ≈ 0.90), while the engine renders clean Arial glyphs and sharp vector strokes; glyph shapes and icon geometry differ from the original font/icons.

## Engine gap list

1. **No gradient fills** (`linear-gradient`/`radial-gradient`) for `rect`/`poly` — screenshot background and phone gradient had to be approximated with bands/mosaic cells.
2. **No image/photo primitive** or gradient support — the desktop screenshot (jellyfish photo) can only be approximated with native shapes.
3. **Font limited to Arial/Times** — no Helvetica/Liberation Sans metrics; reference text glyph shapes cannot be matched exactly.
4. **Arrowhead marker sizing not controllable** — `arrow=end` marker size is fixed relative to stroke; reference arrowheads are larger/solid black, requiring thicker strokes as a compromise.
5. **`rect` default rounded corners (`rx=8`)** — sharp-corner boxes require explicit `rx=0`.
6. **No `line` primitive** — straight connectors must be written as `path`.
7. **Alpha only on `ellipse`/`poly`**, not `rect`/`path` — translucent overlays (jellyfish dome) limited.
8. **No blur/soft-edge filter** — cannot emulate JPEG/photo softness.
9. **Dashed line phase control** — dash offset not exposed, so dash alignment with the reference is approximate.
10. **Icons not in ICONS registry** — OpenAI knot, Ubuntu logo, Android robot and robot avatar had to be hand-built from primitives; the OpenAI knot is approximated by a 6-ellipse pinwheel.
11. **Text rotation works** (`rot=-90` for "Cover Visual Prompt") — no gap there.

## Notes

- `verify --fast` is not delivery-ready (PPTX audit skipped); the benchmark gate is the target and is reported honestly above.
- Geometry contrast lint fails because reference text colours are muted (e.g. `#6f9460`, `#4f70a0`, `#d5bf66`, `#805a6a`); this is advisory and non-blocking.
