# C03 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C03_hand.sema`
Reference: `benchmark/references/C03.webp` (480×196, gallery thumbnail)
Canvas: `w=480 h=196 bg=#ffffff font=arial rect_rx=0`
Exported SVG: not exported (verify gate not met; see below)

## Final metrics

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` | **FAIL** — `meanAbs=17.37`, `inkIoU=0.788`, `diffInk=9871` | meanAbs ≤ 14 (not met, +3.37), inkIoU ≥ 0.45 (met) |
| Residual decomposition | `missing=4.6% extra=5.2% inkTone=62.8% bgTone=4.9% shade=22.5%` | — |
| Geometry check | **PASS** — `overlap=0 crossings=0 labels=0/0 contrast=4.51` | met |
| Benchmark SSIM | **0.671155** | ≥ 0.90 (not met, −0.229) |
| Benchmark `ssim_soft` (diagnostic) | **0.814274** | not gated |
| Benchmark MAE | **0.063978** | ≤ 0.05 (not met, +0.014) |
| Benchmark foreground IoU | **0.928167** | ≥ 0.85 (met) |
| Structure gate | **True** — text=193, path=30, rect=926, ellipse=10, polygon=8, line=338, image=0 | met |
| `mosaic_suspect` | **False** (rect=926 < 1500) | — |
| `pixel_gate` | **False** (`pixel_gate_failed`) | — |

`hand_drawn_pass` in `docs/validation/hand_drawn/report.json` is unchanged (5); C03 is counted as
hand-drawn and evaluated, but fails the vector pixel gate on SSIM and MAE, and fails the verify
`meanAbs` gate. The candidate is structurally complete and visually matches the reference; the
remaining gap is dominated by the sharp-vector vs blurry-thumbnail tone difference (see below).

## What is in the replica

All elements are native primitives (`rect`, `line`, `poly`, `path`, `ellipse`, `text`, `math`,
`def/use` macros); no bitmaps, no imported SVG/PPTX/PDF, no raster tracing.

- **Three dashed rounded panels** (`rect rx=4 dash="5,3"` with per-panel `dashoffset` tuned to the
  reference right-border phase, plus a solid light-gray underlay stroke to approximate the
  thumbnail's blurred dash gaps):
  - (a) green `#d9efd2`, `x=5 y=5 w=187.5 h=61`;
  - (b) beige `#f8e2d3`, `x=5 y=69 w=187.5 h=122.5`;
  - (c) blue `#dbe8f6`, `x=195.5 y=5 w=279 h=186.5`, with dashed row separators at `y=67.5/129.5`.
- **(a) Linear transform** (`x=5..192.5, y=5..66`):
  - input 3D patch block: front face `x=17 y=15 w=43 h=45` filled with a 4×4 patch grid sampled
    3×3 per patch (144 solid `rect`s, the allowed photo-region approximation), blue top/right
    faces (`poly`), dark-blue grid lines, white/dark `math` labels `x_1..x_16`;
  - blue 3D bar `sequence x` (`rect` + top/right `poly`, rotated `text`), orange 3D bar
    `sequence y`, output 3D block `x=141 y=15 w=42.5 h=44` with 4×4 orange cells, grid lines and
    `math` labels `y_1..y_16`;
  - two small black arrows (`line arrow=end`), the white block arrow (`path`), and bold serif
    `y = Ax`.
- **(b) Tokens as projections on basis** (`x=5..192.5, y=69..191.5`):
  - five nested rotated solid ellipses (`ellipse solid=1 rot=-30.2`, center `(103,129)`,
    semi-axes `83.7×42.1 / 70.5×35 / 56×28 / 42.5×21 / 28×14`, fills `#d6d6b3 / #baca97 / #a6c484 /
    #95bb74 / #88b867`);
  - dashed coordinate axes (`y=129`, `x=103.5`), two dashed basis diagonals (`a_2` from `(62,75)`
    to `(149,190)`, `a_1` from `(16,190)` to `(160,89)`), two dashed projection lines;
  - four vectors from the center: green `x` to `(134,80)`, orange `y` to `(145,106)`, teal `e_1`
    to `(132,129)`, teal `e_2` to `(103.5,90)`; `math` labels `a_1 a_2 e_1 e_2 x y`.
- **(c) Autoregressive modeling with different transform matrix A** (`x=195.5..474.5, y=5..191.5`):
  - three rows (AR / VAR / BAR) separated by dashed lines; each row has five 4×4 `a_i` grids
    (purple `#8f5f92` lines, 7px cells, magenta fills per measured pattern) and five 4×4 `y_i`
    grids (orange-brown `#9a5a3a` lines at `opacity=0.7`, sampled 2×2 photo cells, 624 solid
    `rect`s), plus `...` at the right;
  - three yellow arrow bands (`path` with arrowhead, `#fcf61c` fill, dark-olive stroke) labelled
    `AR` / `VAR` / `BAR`;
  - `math` labels `a_1 = .. a_5 =` and `y_1 = .. y_5 =` for each row;
  - rotated serif bold panel captions `(a) Linear transform`, `(b) Tokens as projections on
    basis`, `(c) Autoregressive modeling with different transform matrix A`.
- **Macros**: `def agrid gx gy` (10 grid lines), `def ygrid gx gy` (10 grid lines, opacity 0.7).

## Residual hotspots and causes

`verify` hotspots are all on the panel a/b right border at `x=192` (`(192,96)`, `(192,64)`,
`(192,176)`, `(192,32)`, `(192,160)`, `(192,48)` → panel border lines). Regional MAD breakdown:

| Region | MAD | Share of total | Main cause |
| --- | --- | --- | --- |
| (c) y-grids (15 grids) | 19.0–21.5 | ~24% | Natural-image cells approximated by 2×2 solid rects; reference is a blurry webp. |
| (c) a-grids (15 grids) | 13.6–14.6 | ~17% | Crisp 1px grid lines vs blurred 2px reference lines; cell tint `#fdf7fd` vs `#fbf8fc`. |
| (c) yellow bands | 23.3–26.1 | ~10% | Band border blur (reference border spans 2px, candidate 1.1px) + arrowhead edge. |
| (c) left caption strip | 43.5 | ~5% | Rotated serif caption: crisp glyphs vs blurred reference glyphs; 1px width difference. |
| (c) right strip / bg | 16.7–37.4 | ~10% | Right border dash phase and top/bottom border blur. |
| (a) input patch block | 37.0 | ~5% | 16 natural-image patches approximated by 3×3 solid rects; reference has continuous gradients. |
| (a) output block | 34.7 | ~5% | Orange cell labels/grid lines crisp vs blurred; cell fill `#ffc4a8` vs `#f8baaf`. |
| (a) blue/orange bars | 27.0 / 32.6 | ~3% | Rotated `sequence x/y` text and bar edge blur. |
| (b) ellipse | 10.8 | ~11% | Ring boundaries and fills align; residual is the blurred ring outlines. |
| (b) caption strip | 46.4 | ~4% | Rotated serif caption crisp vs blurred. |

The residual decomposition is dominated by `inkTone=62.8%` and `shade=22.5%`, i.e. tone
differences inside ink rather than missing/extra content (`missing=4.6%`, `extra=5.2%`). The
reference is a 480px webp gallery thumbnail with heavy compression blur; the candidate is crisp
vector rendered at 480px. Even with both images blurred by σ=1px, `ssim_soft=0.814` remains below
the 0.90 gate, because the 16 photo patches, 15 image grids and ~190 tiny labels cannot be
reproduced exactly by solid primitives. Per the playbook, no blur was added to the candidate to
game SSIM (a solid border underlay was used only to approximate the blurred dash gaps; it
improved meanAbs 17.46→17.37 and inkIoU 0.781→0.788).

## Engine gap list

1. **Per-edge dash phase on `rect` borders.**
   Evidence: the reference panel borders have different dash phases on each side (right border
   dashes at `y=11,19,27…`, left at `y=7,16,24…`, top at `x=10,18,26…`), while a single `rect`
   has one continuous dash phase. We tuned `dashoffset` to the right border (the hotspot side)
   and accepted mismatch on the left/top. Suggestion: add `dash_offsets="t,r,b,l"` to `rect`/`zone`
   (or document drawing borders as four `line` segments with individual `dashoffset`).
2. **Blurred dash gaps / soft borders.**
   Evidence: the thumbnail's border gaps are partially filled (`#c5c5c5` in gaps vs `#d9efd2`
   background); crisp `dash="5,3"` leaves gaps fully open. We added a solid `#c8c8c8` underlay
   stroke behind the dashed border to approximate this. Suggestion: an optional `dash_soft=`
   (underlay opacity) or a diagnostic-only `ssim_soft`-style field for border softness; do not
   add a global blur (per playbook).
3. **Tiny `math` labels render as separate text nodes with subpixel fringes.**
   Evidence: `x_1..x_16` and `a_1 = .. y_5 =` at 5–8px render the base and subscript as two
   `<text>` elements; at 5px the subscript sits higher than the reference and Chrome's subpixel
   antialiasing produces colored fringes. Suggestion: a `text` rich-span subscript syntax
   (`{sub:1}`) or a `math` option to emit a single text node for simple `a_1` labels; keep `math`
   for real formulas.
4. **Photo-region approximation has no dedicated macro/atom.**
   Evidence: 16 input patches (3×3 each = 144 rects) and 15 y-grids (2×2 per 7px cell = 624
   rects) are sampled solid-rect grids; the reference has continuous gradients. Suggestion: keep
   the sampled rect grid as the documented photo approximation (no bitmap/mosaic atom per
   playbook); optionally a `def photo_grid` macro pattern in the catalog for reuse, not a new
   primitive.
5. **Contrast lint vs photo backgrounds.**
   Evidence: white `x_2/x_3/x_4/x_7/x_8` labels on sampled photo cells triggered contrast
   violations (1.52–3.16) because the sampled center subcell included the white label itself; we
   darkened those subcells to the surrounding patch tone to pass `--strict`. Suggestion: let the
   contrast lint skip text over photo/mosaic regions or sample the background excluding the text
   box.
6. **`ellipse solid=1 rot=` and `line`/`path` arrowheads worked as documented** (5 nested rotated
   ellipses, 4 vectors, 3 yellow arrow bands); no gap.
