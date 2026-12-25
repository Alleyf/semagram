# C01 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C01_hand.sema`
Reference: `benchmark/originals/C01.jpg` (1148×496)
Canvas: `w=1148 h=496 bg=#ffffff font=arial`
Exported SVG: not exported (benchmark pixel gate not met; see below)

## Final metrics

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` | **PASS** — `meanAbs=11.84`, `inkIoU=0.672`, `diffInk=37762` | meanAbs ≤ 14, inkIoU ≥ 0.45 (met) |
| Benchmark SSIM | **0.791117** | ≥ 0.85 (not met, −0.059) |
| Benchmark MAE | **0.042846** | ≤ 0.07 (met) |
| Benchmark foreground IoU | **0.747924** | ≥ 0.8 (not met, −0.052) |
| Structure gate | **True** (text=104, path=59, rect=61, polygon=19, line=38, image=0) | met |
| `pixel_gate` | **False** (`pixel_gate_failed`) | — |

`hand_drawn_pass` in `docs/validation/hand_drawn/report.json` is unchanged (5); C01 is counted as
hand-drawn and evaluated, but fails the mixed pixel gate on SSIM and foreground IoU.

`verify` geometry check is advisory here (not run with `--geometry`): `overlap=0 crossings=0
labels=0/0 contrast=1.6`; the contrast violations are the reference's own white-on-green
`02380 557723` label (ratio 1.6) and the green `#Tokens` labels on white (ratio 3.38).

## What is in the replica

All elements are native primitives (`rect`, `circle`, `path`, `poly`, `line`, `text`, `math`);
no bitmaps, no imported SVG/PPTX/PDF, no raster tracing.

- **Left column**: three neural-net icons — `def netline` macro (6 ring nodes + 8 edges, no vertical
  edges) for SFT (teal `#4a9a9a`) and GRPO (muted red `#a85a5e`); ARM2 icon with 7 filled nodes
  (blue/red/yellow) and 14 edges including the left vertical and three middle verticals; titles
  `SFT Model`, `GRPO Model`, `ARM2 (Ours)`; three blue arrows (`line arrow=end`).
- **Format-collapse callouts**: two yellow boxes (`#ebed64`) with light-gray border + shadow,
  warning triangle + `!`, and serif bold dark-red text split into words (`Format`, `Collapse`,
  `Direct` / `Long`, `CoT`) with a drawn dash line to match the reference word positions; two gray
  curved arrows from the middle panels to the callouts.
- **Middle panels**: three rounded blue-bordered panels (`x=368.5 w=383`, `y=12.5/175.5/340.5`,
  `h=147.5/147/147.5`). Each has:
  - a 5-segment donut (`path` with SVG `A` arcs, outer `66.5×66`, inner `48.5×49`, colors
    `#05a3fc/#5cd935/#929292/#f9b805/#fb2705`, segment angles measured from the reference:
    p1 `0/248/280/307/336`, p2 `0/25/57/84/113`, p3 `0/72/144/216/289`);
  - a 5-row legend (`def legrow`: colored dot + label `Direct / Short CoT / Code-Text / Code-Exec /
    Long CoT`);
  - a bar + line chart: `Acc`/`#Token` legend, 5 grid lines + axis, 3 green bars (`#93b776`),
    blue polyline (`#05a3fc`), `Easy / Medium / Hard` labels.
- **Right inference panel**: blue-bordered rounded panel (`x=794.5 y=10.5 w=341.5 h=477.5`), gray
  `Inference` header band with bottom rule, three question sections separated by dashed lines:
  - Section 1: `Question:` + prompt, native approximation of the HOP INN building photo
    (~30 rects/polys: sky, brick building, chimneys, roof, windows, storefront, greenery, two dark
    cars, white car, wall, road, rounded corners), red highlight box + two red arrows, green
    `02380 557723` box, `<Direct>` / `The number is 02380` / `557723` / `</Direct>`, `#Tokens: 10`.
  - Section 2: `Question:` + prompt, geometry box with triangle, angle arcs and `x°/50°/y°/120°`
    labels, `</Code>` + `def solution(exterior_angle, known_angle):... return x,y` + `</Code>`,
    gray arrow, Python logo (blue/yellow interlocking rounded shapes + eyes), `#Tokens: 300`.
  - Section 3: `Question:` + prompt with literal `$m∠1 = 50$ and $m∠3 = 60$. Find` and
    `$\angle 2$.` (split into segments so `$` is not consumed by rich-span parsing), parallel-line
    geometry diagram (p/q horizontal lines, j/k/m/n transversals, blue arrowheads, pink arrowhead
    triangles, italic labels via `math`, numbers 1–8), `<Long CoT>` + 6 body lines (blue/red) +
    `</Long CoT>`, `#Tokens: 3000`.
- **Macros**: `def netline cx cy col`, `def legrow x y cy col label`.
- **Softness**: `blur=0.4` on `text` elements to match the JPEG reference's soft glyph edges
  (improved SSIM 0.7887→0.7911, MAE 0.0435→0.0428, IoU 0.742→0.748).

## Residual hotspots and causes

Benchmark 32×32 SSIM blocks (worst first) and regional metrics:

| Region | SSIM | IoU | Main cause |
| --- | --- | --- | --- |
| Photo (803,85,132×85) | 0.302 | 0.933 | Real building photo approximated by flat rects; no bitmap allowed. |
| Right panel text (`code`, `longcot`) | 0.55–0.57 | 0.50–0.54 | 1px glyph-shape/antialias differences vs JPEG; Arial metrics differ slightly from the reference face. |
| Geo1 triangle diagram | 0.746 | 0.432 | Thin 1.2px lines + bold serif labels; 1px offsets dominate IoU. |
| Geo2 parallel-line diagram | 0.644 | 0.532 | Thin blue lines, small pink arrowheads, italic labels; 1px offsets. |
| Yellow callouts | 0.595 / 0.598 | 0.808 / 0.847 | Serif bold text: reference word widths differ from Times New Roman (`Format` 55px vs 59px at same size); split into words to align. |
| Icons (SFT/GRPO/ARM2) | 0.53 / 0.60 / 0.70 | 0.42 / 0.47 / 0.72 | 3px strokes vs JPEG halo; small node/edge offsets. |
| Donut legends | 0.51 / 0.65 / 0.61 | 0.70 / 0.74 / 0.74 | 12px text; 1px offsets. |
| Middle panels (overall) | 0.828 | 0.825 | Donuts/charts align well; residual is text antialias + ring edges. |
| Left column (overall) | 0.856 | 0.731 | Icons + small text. |
| Right panel (overall) | 0.682 | 0.664 | Photo + small text + thin geometry lines. |

The gap to the mixed gate (SSIM 0.85, IoU 0.8) is concentrated in the right inference panel
(28% of the canvas, SSIM 0.68): the reference is a JPEG with soft glyph edges and a real photo,
while the replica is crisp vector text plus a flat-shape photo approximation. Middle panels and
the left column are already at SSIM 0.83–0.86.

## Engine gap list

1. **`text` has no italic attribute; `$...$` is consumed by rich-span parsing.**
   Evidence: the reference prompt literally prints `$m∠1 = 50$ and $m∠3 = 60$. Find` and
   `$\angle 2$.`; `renderRichSpans` treats `$...$` as italic delimiters and strips the `$`, so
   literal dollar signs required splitting the line into 8 separate `text` elements (and 4 for
   line 2). Geometry labels `p,q,j,k,m,n` are italic serif; we used `math` single letters as a
   workaround. Suggestion: add `italic=1` to `text` and an escape for literal `$` (e.g. `\$`).
2. **`math` lacks `\circ` and `\angle`.**
   Evidence: degree labels `x°`, `50°`, `y°`, `120°` and `\angle` in the prompt. We used Unicode
   `°`/`∠` in `text` and literal `\angle`. Suggestion: extend the math symbol table with
   `\circ`, `\angle`, `\degree` (symbol table, not a new atom).
3. **`arrow_size` is in stroke-width units, not pixels.**
   Evidence: `markerUnits` defaults to `strokeWidth`; blue arrows `sw=2.6 arrow_size=9` rendered
   19px-tall heads vs 8px in the reference; had to use `arrow_size=4.5` (and `5.5` for the 4.5px
   gray arrow). Suggestion: emit `markerUnits="userSpaceOnUse"` or document the unit; optionally
   add `arrow_units=px`.
4. **No donut/pie chart atom.**
   Evidence: 3 donuts × 5 segments = 15 hand-computed `path` wedges (`A` arcs with outer/inner
   radii); correcting segment angles required recomputing coordinates externally. Suggestion:
   `donut cx cy r ri values="..." colors="..."` (or a `pie`/`arc` atom) — self-contained chart
   atom consistent with `heatmap`/`bars`; granularity passes (cannot be decomposed further and is
   reusable across chart figures).
5. **No photo/illustration atom (inherent to the no-bitmap rule).**
   Evidence: 132×85 building photo in the reference; approximated with ~30 rects/polys (IoU 0.933,
   SSIM 0.302). Suggestion: keep as a documented limitation of the semantic hand-drawn route; do
   not add a bitmap-backed atom.
6. **`rect` default `rx=8` / default stroke** (already catalogued gap #2): every rect needed
   explicit `rx=0 stroke=none`.
7. **No canvas-level softness.** `blur=` works per element; `blur=0.4` on text helped, but the
   same on thin lines hurt SSIM (0.791→0.772), so JPEG softness cannot be matched globally.
   Suggestion: optional `canvas blur=` or a global softness hint for raster-reference replicas.
