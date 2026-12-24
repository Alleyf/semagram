# F01 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F01_hand.sema`
Reference: `benchmark/originals/F01.jpg` (814×336)
Canvas: `w=814 h=336 bg=#ffffff font=times`

## Final metrics

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` | **PASS** — `meanAbs=11.46`, `inkIoU=0.677`, `diffInk=16229` | meanAbs ≤ 14, inkIoU ≥ 0.45 |
| Benchmark SSIM | **0.830922** | ≥ 0.85 (not met, gap −0.0191) |
| Benchmark MAE | **0.042492** | ≤ 0.07 (met) |
| Benchmark foreground IoU | **0.987519** | ≥ 0.8 (met) |
| Structure gate | **True** (text=23, path=131, rect=45, ellipse=12, image=0) | met |
| `pixel_gate` | **False** (fails only on SSIM) | — |

Benchmark status: `pixel_gate_failed`; the only failing component is SSIM (0.8309 vs 0.85).
`verify` geometry check reports `overlap=0 crossings=0 labels=0/0 contrast=2.92` with advisory
alignment/hierarchy/palette/colorblind notes; the strict verify verdict itself is PASS.

## What is in the replica

All elements are native primitives (`rect`, `circle`, `ellipse`, `path`, `text`); no bitmaps,
no imported SVG/PPTX/PDF, no raster tracing.

- **Panels**: two rounded rects (`x=13 y=59.5 w=329.5 h=265` cream `#fefdd8`;
  `x=356.5 y=59.5 w=444 h=265` light blue `#d5ebfd`), black 2.6 stroke.
- **Robots** (2, via `def robot` macro, ~25 primitives each): head, eyes, antenna, orange body,
  arms, wheels, treads, shadow ellipse, plus `agent model` titles.
- **Left panel (a)**: legend (red `trial-and-error` arrow + box, green `correct path` arrow + box),
  tree graph with 1 root + 2 L1 + 4 L2 + 6 L3 rings, red/green/pink-dashed edges, manual
  arrowhead triangles, ILLEGAL rings with label bars, `hallucinatory action` label, red X badge.
- **Right panel (b)**: `task knowledge` book icon, `world knowledge` blob (19 nodes, 40 edges),
  `state knowledge` blob (11 nodes, 29 edges), `know. probs` and `agent probs` bar charts with
  brackets, `trajectories` map-pin group (3 pins, green check, red X), `correct path` label,
  `first step` label, tree graph with 1 root + 2 L1 + 4 L2 + 6 L3 rings, green/red/gray edges,
  green check badge, `+` label.
- **Macros**: `def robot cx oy`, `def ring cx cy col sw`, `def leaf cx cy col`; instantiated with
  `use` for robots, rings and leaf legs.

## Residual hotspots (16×16 SSIM error blocks)

| Block (x,y) | Error | Main cause |
| --- | --- | --- |
| (480,192) | 0.887 | state-knowledge blob mesh + `knowledge` text + pink arrow start |
| (400,80) | 0.865 | book icon (`GUIDE` text and circular badges) |
| (384,256) | 0.864 | map-pin group (pin outlines, inner glyphs) |
| (368,256) | 0.829 | map-pin group left pin |
| (496,160) | 0.799 | state blob top nodes + `know. probs` bracket/bar edge |
| (480,176) | 0.775 | state blob node/edge mesh |
| (432,256) | 0.754 | map-pin group right pin |
| (448,176) | 0.751 | state blob right nodes |
| (448,256) | 0.711 | map-pin group right pin |
| (496,80) | 0.686 | book icon right side |
| (256,256) | 0.681 | left-panel ILLEGAL ring + label bar |
| (384,304) | 0.664 | map-pin group bottom |

Region-ceiling analysis (replacing candidate pixels with reference in a region) showed the
largest remaining headroom in: right-panel gray lines/rings (+~0.02), L1–L2 and L2–L3 graph
edges (+~0.02), robot icons (+~0.02), L3 labels (+~0.02), pink dashed arrows (+~0.014),
blobs (+~0.011), pins (+~0.010), legend (+~0.010). Reaching SSIM 0.85 would require most of
these regions to be near-pixel-exact simultaneously.

## Engine / DSL gap list

1. **No separate arrowhead size control**: marker size is tied to stroke width (`sw`), so
   reference arrowheads (larger than the shaft) were drawn as manual filled triangle `path`s.
2. **`rect` defaults**: default `rx=8` and default black stroke produced rounded/outlined
   shapes; every rect needed explicit `rx=0` / `stroke=none`.
3. **Macro expansion breaks `iterate.mjs --propose align`**: reported line numbers refer to the
   macro-expanded source, so the tool emits invalid edits on files using `def`/`use`.
4. **No robot icon matching the reference orange robot**: the built-in `robot` icon is
   blue/white; the orange robot was hand-built from ~25 primitives per instance.
5. **No knowledge-graph blob primitive**: both blobs were hand-placed (19 nodes/40 edges and
   11 nodes/29 edges) with per-node circles and a multi-segment `path` for edges.
6. **No map-pin icon primitive**: pins were hand-built from circles, ellipses and paths.
7. **No brace/bracket primitive**: the horizontal brace above the pins and the bar-chart
   brackets were drawn with `path`.
8. **No per-element arrowhead sizing** (same as 1; affects every graph edge).
9. **Text weight granularity**: `weight=600` and `weight=bold` render identically in Times New
   Roman here, so intermediate weights cannot be matched.
10. **No gradient/shadow primitive**: the robot shadow was approximated with ellipses.
11. **Blob mesh fidelity**: the reference blobs are dense, anti-aliased/JPEG-blurred meshes;
    matching them with crisp vector nodes/edges trades node size against edge density and
    plateaued around SSIM 0.83 (a denser redraw scored lower than the sparser one).

## Deviations from the brief

- Canvas uses `font=times` instead of `font=arial`: the reference text is a serif face
  (Times New Roman Bold), and the serif font matched text metrics/SSIM better.
- Arrowheads are manual filled triangles rather than engine markers (gap 1).

## Reproduce

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/F01_hand.sema \
  --ref benchmark/originals/F01.jpg --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
```
