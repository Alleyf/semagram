# F02 (framework) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/F02_hand.sema`
Reference: `benchmark/references/F02.webp` (480×266, gallery thumbnail)
Canvas: `w=480 h=266 bg=#ffffff font=arial`
Exported SVG: not exported (benchmark gate not met)

## Final metrics

| Check | Result | Gate | Status |
| --- | --- | --- | --- |
| `verify.mjs --fast --strict` | `meanAbs=25.76`, `inkIoU=0.408`, `diffInk=28695` | meanAbs ≤ 14, inkIoU ≥ 0.45 | **FAIL** |
| Benchmark SSIM | **0.3501** | ≥ 0.90 | FAIL |
| Benchmark `ssim_soft` (diagnostic) | **0.5338** | — | — |
| Benchmark foreground IoU | **0.6980** | ≥ 0.85 | FAIL |
| Benchmark MAE | **0.1006** | ≤ 0.05 | FAIL |
| Structure gate | **True** (`text=68`, `path=69`, `rect=470`, `ellipse=37`, `polygon=15`, `line=105`, `image=0`) | text ≥ 3, geom ≥ 10, no bitmap | PASS |
| `mosaic_suspect` | **False** (`rect=470` < 1500) | — | — |
| `pixel_gate` | **False** (`pixel_gate_failed`) | — | — |

`verify` residual decomposition: `missingInk=27.4%` (7.05 abs), `extraInk=21.1%` (5.43),
`toneInInk=31.9%` (8.22), `backgroundTone=8.3%` (2.13), `shade=11.4%` (2.93).
Candidate ink box is already aligned within 1 px of the reference (`candidateFit.ink.skipped`).

**Honest verdict: the replica is structurally complete and compiles cleanly, but it does not pass
either the `verify --fast --strict` gate or the benchmark `pixel_gate`.** The remaining gap is
dominated by the 480 px JPEG thumbnail's softness and the dense 5–10 px text/graph glyphs, not by
missing structure.

## What is in the replica

All elements are native primitives (`rect`, `circle`, `ellipse`, `path`, `poly`, `line`, `text`,
`icon`, `heatmap`-equivalent cell rects); no bitmaps, no imported SVG/PPTX/PDF, no raster tracing.

- **Panels (7)**: yellow `Imbalance Distribution` (`x=13 y=10 w=62 h=122`), green
  `Graph Perturbation Strategy` (`78,10,169,65`), purple `Local/Global Topology Encoding`
  (`79,79,168,52`), GNN column (`254,13,32,120`), blue `Dynamic Balanced Prototype(DBP)`
  (`294,13,176,119`), pink `Salient Attention` (`13,146,232,111`), purple2
  `Load Balance Optimization` (`255,146,215,111`); dashed borders, measured pastel fills.
- **Graphs**: reusable `topo` macro (10 nodes, 15 edges; orange/white/blue nodes with measured
  `#fdd3b4` / `#ffffff` / `#88b0e4` fills and `#e08a4a` / `#1a1a1a` / `#3a6bc4` strokes),
  `topoY` (yellow-panel graph 1), `topo2` (9-node graph 2). Instantiated for yellow graph 1,
  yellow graph 2, green perturbation graph, local graph, global graph, DBP bottom-layer left/right
  blobs, and the mixing-graph front card.
- **Top-left**: bar-chart icon, `Imbalance Distribution`, two graph boxes, `{V, E, A, X}`,
  `N ×`, `Input Graphs`, yellow smiley.
- **Top-middle**: `Graph Perturbation Strategy`, `Avg. Degree` (rot 90), 4-column MLP (15 circles,
  44 edges), chevron arrow, perturbation graph with red X/+ marks, `Learnable`, `Drop edges` /
  `Mask nodes` legend, `icon kind=sync` recycle mark.
- **Top-middle purple**: local box with yellow/blue soft blobs + graph + red + marks; global box
  with yellow blob + graph + red X/+; `+`; `Local/Global Topology Encoding` labels.
- **GNN column**: `GNN`, orange and teal gradient blocks (`fill=c0->c1 dir=down`), two vertical
  `Embedding` labels, `H` / `H'`, orange `+`, `2N ×`.
- **DBP panel**: blue `2` and red `1` badges, three dashed parallelogram layers, 8 prototype
  ovals (4 top + 4 middle, `proto` macro with icon, label and 3 squares), `Balanced activation`,
  `Load Balance Optimization`, two filled curved ribbon arrows, `Prototype` pill, `Balance` /
  `Perceive`, legend (`icon kind=scale` Balance, hand-built Weaken/Boost), two bottom-layer graph
  blobs, `Dynamic Balanced Prototype(DBP)`.
- **Bottom-left**: red `1` badge, `K × Prototypes` / `2N × Graphs` vertical labels, two 14×9
  heatmaps (cell rects sampled from the reference), brackets, `2N × Graphs` / `K × Prototypes`
  labels, `Salient Attention`, `Select TopK1 Prototypes`, `TopK₁(SHᵀ/√dₖ)` box, cloud with
  `K × Prototypes` / `Similarity` and gray circular arrow, 3 stacked mixing cards + graph,
  `Mixing Graphs`.
- **Bottom-right**: blue `2` badge, `2N ×`, 16×10 heatmap, right bracket, `K × Prototypes`
  vertical, `2N × Graphs`, `(5, 6, 6, 8, 8, 3, 7, 7)`, two cream boxes (`The activation times of
  each prototype`, `Average frequency of Prototypes`), `2N × TopK1 / K = 6`, `Load Balance
  Optimization` box, bottom formula with 6 small icons, yellow smiley.
- **Macros**: `topo`, `topoY`, `topo2`, `proto`, `smiley`, `badge`.

## Residual hotspots (16×16 SSIM error blocks / verify hotspots)

| Block (x,y) | Verify diffPx | Main cause |
| --- | --- | --- |
| (336,96) / (368,112) | 155 / 149 | DBP bottom-layer graph blobs: reference nodes are ~2.5 px and heavily blurred; crisp 2.3–2.6 px nodes + thick edges still differ |
| (384,64) | 151 | DBP middle-layer prototypes: tiny 3–4 px `PrototypeN` labels and pastel ovals |
| (96,48) | 148 | MLP: 15 circles + 44 edges at 3–4 px; reference edges are soft gray |
| (240,80) | 147 | Purple panel right box / `Global Topology Encoding` label and soft blob |
| (128,176) | 145 | H1 heatmap right edge + `Salient Attention` text |
| (32,128) / (48,128) | 140 / 137 | `N ×` / `Input Graphs` / yellow panel bottom edge |
| (360,190) | — (SSIM 0.06) | `Average frequency of Prototypes` box + bottom formula: dense 6–8 px text |

SSIM map is lowest in the DBP panel (0.06–0.15), green panel (0.23–0.27) and purple panel
(0.12–0.20), and highest in the heatmap/panel areas (0.60–0.67). The reference is a 480 px
gallery thumbnail: text is 5–10 px tall, anti-aliased and JPEG-blurred, while the candidate is
crisp vector text at the same size. `ssim_soft` (both images blurred σ=1 px) rises to 0.534,
confirming that a large share of the gap is edge softness and glyph-shape mismatch rather than
missing structure.

## Engine / DSL gap list

1. **`heatmap` primitive is unusable at thumbnail cell sizes** — fixed `rx=2`, 1 px gap and
   `ch=(h-18)/rows` (18 px reserved for labels), plus only `viridis`/warm palettes. At 4.1×3.3 px
   cells the rounded corners + gap blend ~50% of the panel background into the cells (measured
   candidate cell `(177,146,187)` vs reference `(37,46,111)`). Workaround: 412 sampled cell `rect`s
   (still `mosaic_suspect=false`). Suggested: add `gap=0`, `rx=0`, `labels=0` (no 18 px reserve)
   and `colors="c0,c1,…"` (explicit per-cell colors) to `heatmap`; no new atom needed.
2. **No cloud/bubble container atom** — the `K × Prototypes Similarity` cloud was hand-built from
   a `path` + two inner arcs. A self-contained `cloud` atom (outline + fill, optional `tail=`)
   would be reusable in conceptual/framework figures; per the granularity principle it is a
   self-contained shape, not a composite.
3. **No recycle icon atom** — the green recycle mark at the top of the green panel was
   approximated with `icon kind=sync` (two circular arrows). Suggested: add `icon kind=recycle`
   (3-arrow recycle symbol) as a self-contained icon atom.
4. **No matching Weaken/Boost legend icons** — `Balance` uses `icon kind=scale`; `Weaken` and
   `Boost` are hand-built from `rect`/`path`/`poly`. Per the granularity principle, hold off on
   new icon atoms until they recur in ≥2 figures.
5. **Comic-style text is wider than the reference** — the reference uses a tall, narrow comic
   bold italic; `Comic Sans MS` needed `scale_x` on ~20 text elements (e.g. title `scale_x=0.72`,
   `Load Balance Optimization` `scale_x=0.61`). `scale_x` already covers this; document
   `font="Comic Sans MS"` + `scale_x` as the standard recipe for comic-style thumbnails.
6. **Curved ribbon arrows need filled paths** — `path arrow=end` markers follow the tangent and
   cannot reproduce the reference's large triangular head on a curved ribbon; the two DBP arrows
   are filled `path`s. No new atom needed; document the filled-path recipe.
7. **Per-element `blur` only** — `blur=0.3` was applied to text/shapes to match the JPEG
   softness (meanAbs 26.58 → 25.99, SSIM 0.3417 → 0.3454). A group/canvas-level blur would be
   cleaner for thumbnail replicas (already catalog gap #6).
8. **Geometry overlap false positives** — the three numbered badges intentionally overlap panel
   corners (`overlap=3`); the geometry check flags them. Suggested: allow `obstacle=0` or a
   `decor=1` flag on badges to exclude them from overlap checks.
9. **`rect` defaults** — default `rx=8` and default stroke still require explicit `rx=0` /
   `stroke=none` on every rect; canvas `rect_rx=0` helps but the default stroke remains (catalog
   gap #1).

## Deviations from the brief

- Heatmaps are drawn as sampled cell `rect` grids instead of the `heatmap` primitive (gap 1);
  the cells are data cells, not a bitmap/photo mosaic, and the total rect count stays below the
  `mosaic_suspect` threshold.
- `blur=0.3` is applied to text and shapes to match the JPEG-soft reference (gap 7).
- Font is `Comic Sans MS` (element-level `font=`) with `scale_x` compression; canvas remains
  `font=arial` as required.
- The SVG was not exported because the benchmark gate was not met.

## Reproduce

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/F02_hand.sema \
  --ref benchmark/references/F02.webp --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
```
