# F01 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F01_hand.sema`
Reference: `benchmark/originals/F01.jpg` (814×336)
Canvas: `w=814 h=336 bg=#ffffff font=times`
Exported SVG: `docs/validation/hand_drawn/F01.svg`

## Final metrics

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` | **PASS** — `meanAbs=10.19`, `inkIoU=0.725`, `diffInk=13730` | meanAbs ≤ 14, inkIoU ≥ 0.45 |
| Benchmark SSIM | **0.851561** | ≥ 0.85 (met) |
| Benchmark MAE | **0.038063** | ≤ 0.07 (met) |
| Benchmark foreground IoU | **0.990014** | ≥ 0.8 (met) |
| Structure gate | **True** (text=23, path=140, rect=51, ellipse=12, image=0) | met |
| `pixel_gate` | **True** (`pixel_gate_pass_review_pending`) | — |

`hand_drawn_pass` in `docs/validation/hand_drawn/report.json` moved from 4 to 5 with F01.
`verify` geometry check still reports `overlap=0 crossings=0 labels=0/0 contrast=3.1` with advisory
alignment/hierarchy/palette/colorblind notes; the strict verify verdict itself is PASS.

## What is in the replica

All elements are native primitives (`rect`, `circle`, `ellipse`, `path`, `text`); no bitmaps,
no imported SVG/PPTX/PDF, no raster tracing.

- **Panels**: two rounded rects (`x=13.5 y=60 w=329 h=265` cream `#fefdd8`;
  `x=356.9 y=60 w=443.9 h=264.7` light blue `#d5ebfd`), black 2.4 stroke, `rx=7.5`.
- **Robots** (2, via `def robot` macro, ~28 primitives each): head with light eye rings + pupils,
  orange stripe with dark inner bar, dark-brown neck, two-tone orange body with chest and bottom
  edge, arms/bars/forearms/U-hands, wheels with light face + dark hub rings + light centers,
  soft shadow ellipse (`solid=1 opacity=0.9`), plus `agent model` titles.
- **Left panel (a)**: legend (red `trial-and-error` arrow + box, green `correct path` arrow + box),
  tree graph with 1 root + 2 L1 + 4 L2 + 6 L3 rings, red/green/pink-dashed edges, manual
  arrowhead triangles, ILLEGAL rings with label bars, `hallucinatory action` label, red X badge.
- **Right panel (b)**: `task knowledge` book icon, `world knowledge` blob (19 nodes, 45 edges),
  `state knowledge` blob (11 nodes, 23 edges), `know. probs` and `agent probs` bar charts with
  brackets, `trajectories` map-pin group (3 pins, green check, red X), `correct path` label,
  `first step` label, tree graph with 1 root + 2 L1 + 4 L2 + 6 L3 rings, green/red/gray edges,
  green check badge, `+` label.
- **Macros**: `def robot cx oy`, `def ring cx cy col sw`, `def leaf cx cy col`; instantiated with
  `use` for robots, rings and leaf legs.

## This round: what changed (SSIM 0.8309 → 0.8516)

1. **Panel borders**: measured edge centers from the reference; shifted/resized both panels
   (`A: x=13.5 y=60 w=329 h=265`, `B: x=356.9 y=60 w=443.9 h=264.7`), `rx 10→7.5`, `sw 2.6→2.4`.
2. **Robot macro**: rebuilt from 1px color maps — head 37×17.5 with 12.5-wide stripe and dark
   inner bar, eye light rings r=7.5 + pupils r=4, dark-brown neck, body 39×29 with chest 22×13
   and bottom edge, arm circles/bars/forearms/U-hands, wheels with light face + dark hub rings
   (r=5.5) + light centers, shadow `ellipse solid=1 opacity=0.9`; colors muted to measured values.
3. **Legend**: arrow shafts/heads re-measured (red tip x=50.5, green y=99.8), box strokes muted
   (`#a84829` / `#469426`) and thickened, text nudged, `(a)` resized to 21.
4. **Graph A**: ring macro `r 11.5→11.85`, `sw 3.2→2.4`, color `#050505`; gray rings
   `#8a8a80 sw=2.8`; gray edges `sw=2.5`; red edges muted `#c83018 sw=2.9`; green edges
   `#349a20`; pink dashed curves redrawn to the measured paths with smaller arrowheads;
   leaf macro legs re-anchored, dotted lines removed where the reference has none and re-added
   in light colors where present; ILLEGAL rings `r=12.4 sw=2.5` with 28-wide label bars.
5. **Graph B**: same ring/edge/leaf changes; `first step` arrow re-aimed; trajectory bracket
   redrawn with center notch; badges `r 9.6`; check/X strokes thinned.
6. **Blobs**: world blob edges `#101820 sw=1.9`, nodes `r=3.8 sw=1.7`, topology corrected
   (+6 edges, −1 edge); state blob nodes/edges re-measured, topology corrected (−4 extra edges),
   edge color `#4a5c68`.
7. **Trajectories**: pins re-measured (gray L/T, black L/R head/tail/base), dashed loops redrawn
   as rounded rectangles (`#888 sw=0.8`), badges `r 9.6`.
8. **Guide book**: geometry/colors/badges/text re-measured (book `#00619c`, band `#ffc406`,
   tab `#e16d30`, badges at x=405.5/416.5, `GUIDE` text `#9cc0dc`).
9. **Text**: `state`/`knowledge`/`task knowledge` sizes up, purple muted to `#7a2e5c`,
   `know. probs` to `#76506f`, `(a)` size 21.

## Residual hotspots (16×16 SSIM error blocks)

| Block (x,y) | Error | Main cause |
| --- | --- | --- |
| (480,160) | 0.637 | state-knowledge blob mesh + `knowledge` text |
| (384,192) | 0.526 | world-knowledge blob bottom nodes/edges |
| (64,256) | 0.524 | left-panel gray L3 ring + leaf legs |
| (448,160) | 0.521 | state-knowledge blob left nodes/edges |
| (160,32) | 0.492 | robot A body shading / chest |
| (416,256) | 0.490 | map-pin group right pin |
| (576,96) | 0.468 | `first step` text/arrow + green edge |
| (608,64) / (640,64) | 0.437 / 0.404 | robot B wheels |
| (608,32) | 0.436 | robot B body |
| (320,288) | 0.425 | `(a)` label + `hallucinatory action` text |
| (576,160) | 0.423 | bar-chart brackets / `know. probs` text |
| (384,128) | 0.419 | world-knowledge blob top nodes/edges |

The remaining gap is dominated by JPEG blur vs crisp vector edges on text and dense meshes
(world/state blobs, robot wheels), plus font-shape differences in Times bold.

## Engine / DSL gap list

1. **No separate arrowhead size control**: marker size is tied to stroke width (`sw`), so
   reference arrowheads (larger than the shaft) were drawn as manual filled triangle `path`s.
2. **`rect` defaults**: default `rx=8` and default black stroke produced rounded/outlined
   shapes; every rect needed explicit `rx=0` / `stroke=none`.
3. **Macro expansion breaks `iterate.mjs --propose align`**: reported line numbers refer to the
   macro-expanded source, so the tool emits invalid edits on files using `def`/`use`.
4. **No robot icon matching the reference orange robot**: the built-in `robot` icon is
   blue/white; the orange robot was hand-built from ~28 primitives per instance.
5. **No knowledge-graph blob primitive**: both blobs were hand-placed (19 nodes/45 edges and
   11 nodes/23 edges) with per-node circles and a multi-segment `path` for edges.
6. **No map-pin icon primitive**: pins were hand-built from circles, ellipses and paths.
7. **No brace/bracket primitive**: the horizontal brace above the pins and the bar-chart
   brackets were drawn with `path`.
8. **No per-element arrowhead sizing** (same as 1; affects every graph edge).
9. **Text weight granularity**: `weight=600` and `weight=bold` render identically in Times
   Roman here, so intermediate weights cannot be matched.
10. **No gradient/shadow primitive**: the robot shadow was approximated with a solid ellipse +
    `opacity`; `ellipse` defaults to a radial gradient with `alpha=0.45` unless `solid=1` is set,
    which is easy to miss when a flat fill is intended.
11. **Blob mesh fidelity**: the reference blobs are dense, anti-aliased/JPEG-blurred meshes;
    matching them with crisp vector nodes/edges trades node size against edge density and
    plateaued around SSIM 0.85 (a denser redraw scored lower than the sparser one).

## Deviations from the brief

- Canvas uses `font=times` instead of `font=arial`: the reference text is a serif face
  (Times New Roman Bold), and the serif font matched text metrics/SSIM better.
- Arrowheads are manual filled triangles rather than engine markers (gap 1).

## Reproduce

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/F01_hand.sema \
  --ref benchmark/originals/F01.jpg --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
node bin/semagram.mjs benchmark/candidates/F01_hand.sema -o docs/validation/hand_drawn/F01.svg
```
