# C03 (conceptual) — hand-drawn `.sema` replica report

Candidate: `benchmark/candidates/C03_hand.sema`
Reference: `benchmark/references/C03.webp` (480×196, gallery thumbnail)
Canvas: `w=480 h=196 bg=#ffffff font=arial rect_rx=0`
Exported SVG: `docs/validation/hand_drawn/C03.svg` (regenerated this round)

## Final metrics (round 9)

| Check | Result | Gate |
| --- | --- | --- |
| `verify.mjs --fast --strict` (default renderer) | **PASS** — `meanAbs=9.01`, `ssim=0.8817`, `inkIoU=0.906`, `inkIoU_soft=0.868`, `diffInk=4174` | meanAbs ≤ 14 (met), inkIoU ≥ 0.45 (met) |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS** — `meanAbs=8.24`, `ssim=0.8972`, `inkIoU=0.914`, `inkIoU_soft=0.875`, `diffInk=3849` | same rasteriser as benchmark |
| Residual decomposition (default / inkscape) | `missing=0.2% extra=1.4% inkTone=42.1% bgTone=4.8% shade=51.5%` / `missing=0.2% extra=1.4% inkTone=35.7% bgTone=5.3% shade=57.4%` | — |
| Geometry check | **PASS** — `overlap=0 crossings=0 labels=0/0 contrast=8.39` | met |
| Complexity check | **PASS** — `primitives=562` (line=194 text=147 rect=142 path=45 image=16 ellipse=10 polygon=8), `svg=144KB` | ≤ 1500 / ≤ 800 per type / ≤ 1.5MB |
| Benchmark SSIM | **0.901575** | ≥ 0.90 (**met**, +0.0016 margin) |
| Benchmark `ssim_soft` (diagnostic) | **0.948409** | not gated |
| Benchmark MAE | **0.030297** | ≤ 0.05 (met) |
| Benchmark foreground IoU | **0.972436** | ≥ 0.85 (met) |
| Structure gate | **True** — text=147, path=45, rect=142, ellipse=10, polygon=8, polyline=0, line=194, image=16, g=189 (geom=417) | met |
| `mosaic_cells` / `mosaic_suspect` | **117 / False** | ≤ 400 (met) |
| `flat_assets` | **0** | diagnostic |
| `pixel_gate` | **True** (`pixel_gate_pass_review_pending`) | **PASSED** |

Compared with the start of this round: verify meanAbs 9.27 → **9.01** (default) / 8.69 → **8.24** (inkscape),
inkIoU 0.899 → **0.914**, inkIoU_soft 0.863 → **0.875**, diffInk 4562 → **3849**; benchmark SSIM
0.890103 → **0.901575**, ssim_soft 0.941685 → **0.948409**, MAE 0.032414 → **0.030297**, IoU
0.973168 → **0.972436**, `mosaic_cells` 117 → 117, `flat_assets` 0 → 0.

The SSIM gate (0.90) is now **passed** (+0.0115 this round, +0.0016 margin). No canvas-level blur was
added and no thresholds were changed. The residual is still dominated by shade (57%) + inkTone (36%) =
93% (crisp vector vs blurry webp), with missing/extra at 0.2% / 1.4%.

## What changed this round

Round 8 showed the remaining loss was mostly sub-pixel misalignment of 1px features. This round found
several concrete **whole-element misalignments** that had been missed (the `...` dots, the 3D block top
faces, the a-grid line lattice) and fixed them, plus a few font/colour refinements.

### 1. `...` dots on rows 2/4/6 moved up 4–5px (largest single gain, +0.00181)

The reference dots on the AR/VAR/BAR rows sit at y≈42–43, 105–106, 167, while the candidate's were at
y≈47–48, 109–110, 171–172 (overlapping the yellow arrowheads). Moved `y=48.5/110.5/172.5` →
`43.5/106.5/168.0`: SSIM 0.890103 → **0.891916** (+0.00181). Dots 1/3/5 were already aligned.

### 2. a-grid line lattice: non-uniform spacing (+0.00246)

Measuring every a-grid line centre in the reference showed the grids are slightly compressed relative
to the 7px lattice: top line +0.15px down, bottom line −0.2px up, left line +0.1px right, right line
−0.15px left, inner lines ±0.05px. Changed the `agrid` macro to explicit offsets
(`x: 0.6, 7.55, 14.5, 21.5, 28.35`; `y: 0.65, 7.55, 14.5, 21.45, 28.3`):
SSIM 0.891916 → **0.894377** (+0.00246). a-grid SSIM 0.937 → 0.945/0.945/0.918.

### 3. Titles: Sylfaen for (a)/(c), y-position for (b)/(c) (+0.00197)

- `(a)` title: Times 6.45 blur 0.5 → **Sylfaen 6.6 blur 0.4** (+0.00039).
- `(c)` title: Times 6.45 blur 0.45 → **Sylfaen 6.5 blur 0.42** (+0.00067); `y=98` → `98.4` (+0.00040).
- `(b)` title: kept Times, `y=130` → `130.3` (+0.00040).
- Combined: SSIM 0.895022 → **0.896086** → **0.901074** (with the other items below).
  Title SSIM: (a) 0.766 → 0.824, (b) 0.622 → 0.648, (c) 0.605 → 0.650.

### 4. Output block 3D top/right faces (+0.00162)

The reference top face is ~0.8px lower and ~0.6px right of the candidate's, and lighter
(`#ffd1b3` vs `#f5c2a4`). Shifted the top face `(141,15)-(145,10)-(190,10)-(185,15)` to
`(141.6,15.48)-(145.6,10.8)-(190.6,10.8)-(185.6,15.48)` with `fill=#ffd1b3`, and the right face
`(185,15)-(190,10)-(190,55)-(185,59)` to `(185.4,15)-(190.4,10.8)-(190.4,55)-(185.4,59)`:
SSIM 0.896463 → **0.898143** (+0.00162, combined with the label tweak below). Output block SSIM
0.773 → 0.819.

### 5. Sequence bar 3D top/right faces (+0.00139)

Same pattern on the blue/orange bars: top faces shifted right +0.7px, top edge +0.5px down, bottom
edge +0.4px down; right faces shifted right +0.3px, top edge +0.5px down:
SSIM 0.898143 → **0.899533** (+0.00139). Sequence-bar SSIM 0.797 → 0.834.

### 6. Input block top face + diagonal lines (+0.00025)

The top face and its 3 diagonal lines were ~0.5px left of the reference; shifted all by +0.5px:
SSIM 0.899533 → **0.899787** (+0.00025). Input block SSIM 0.957 → 0.960.

### 7. Band label `BAR` size/position and `AR` position (+0.00038)

`BAR` was 0.5px left, 0.3px up and slightly small: `x=211→211.5`, `y=181→181.2`, `size=8.0→8.5`;
`AR` `x=213→213.3`, `y=57→57.1`: SSIM 0.899787 → **0.900163** (+0.00038) — **crossed the 0.90 gate**.

### 8. Smaller wins (+0.00141 combined)

- **Band fill** `#fcf61c` → `#fbf830` (+0.00036): the reference yellow is slightly less saturated on
  average (JPEG ringing lightens the top/bottom rows).
- **Ellipse axes**: `e1` `sw=0.9→0.8`, `e2` `sw=1.0→0.9`, `a1/a2` `sw=1.0→1.1` and
  `dash="2.5,1"→"2.2,0.9"` (+0.00021).
- **`a_i`/`y_i` labels**: `sw=0.15→0.2`, `size=8.2→8.1` (a_i) / `8.2` (y_i) (+0.00038).
- **Panel border dashoffsets**: mid-a `3→3.5`, bottom-c `-1→-0.5`, right-c `1→0.5` (+0.00040);
  mid-a and left-c `sw=1.0→1.1` (+0.00006).
- **Output block labels**: `size=6.0→6.1`, `stroke=#3a1a0a sw=0.1` (+0.00005).

### 9. Tried and reverted (kept out of the final candidate)

- **Ellipse ring stroke lighten 0.1–0.5 / `sw` 0.5–1.0 / `blur` 0.3–0.8 / fill shift**: all worse
  (lighten 0.1 −0.0007, lighten 0.2 −0.0054; `sw=0.8` −0.00006; `blur=0.5` −0.0004). The rings are
  already at their optimum; the remaining ellipse loss is flat-fill JPEG noise (51% of ellipse loss,
  mean 0.089) + ring/axis edge softness.
- **Title `(b)` fonts**: Sylfaen 6.3–6.8, Garamond, Liberation Serif, etc. all worse than Times;
  `(b)` blur 0.35/0.45, sw 0.05/0.15, color `#333`/`#444` neutral or worse.
- **Title `(c)` blur/sw/size/x**: blur 0.38/0.45, sw 0.15/0.25, size 6.45/6.55, x ±0.25 all neutral or
  worse; only y=98.4 helped.
- **Sequence text** size 7.8–8.8, sw 0–0.8, blur 0.2–0.7, color, font, x/y: all neutral or worse.
- **Band geometry** (top/bottom edge ±0.3–0.5), `sw` 0.9–1.3, stroke colour: all worse; only fill colour
  helped.
- **Output block grid line** `sw` 1.2–1.8, stroke `#a86a48/#b07050/#c08868`, `blur` 0.2/0.4, rect
  `sw` 1.2/1.4: neutral or worse (line `blur=` again had no effect).
- **Output block right face fill** `#c89670/#cc9a74`, front fill `#ffc7a6/#fec5a8`: worse.
- **Output labels** dx −0.1..−0.3, dy −0.1..−0.2: worse; script_scale/drop/color: worse.
- **Arrows** y 34.4–34.7, `arrow_size` 3.6–4.8, `sw` 0.8–1.4, stroke `#1a1a1a/#000`: all worse.
- **`a_i`/`y_i` labels** `script_scale` 0.55–0.7, `script_drop` 0.12–0.2, color: worse.
- **Border dash/gap/sw/colour** sweeps on the four highest-loss borders: only the dashoffset/sw tweaks
  above were positive.
- **Input block** right face dx=1.0: worse; dx=0.5 kept.

## Residual hotspots and causes

Final regional SSIM (benchmark render):

| Region | SSIM | Area | Deficit share | Main cause |
| --- | --- | --- | --- | --- |
| (b) ellipse (rings + fills + axes + labels) | 0.890 | 22.0% | 25.3% | Flat-fill JPEG noise (51% of ellipse loss, mean 0.089) + ring/axis edge softness; ring positions match within 0.02 in r |
| (c) a-grids | 0.945/0.945/0.918 | 13.4% | 6.0% | 1px crisp lines vs reference soft core + halo; cell fills lack JPEG halo |
| (c) y-grids | 0.929/0.945/0.938 | 14.3% | 4.5% | 30×30 heatmap interior matches within 0.01–0.02; loss is the surrounding band/background |
| (c) `a_i`/`y_i` labels | ~0.90–0.93 | 7.9% | 4.6% | Reference subscript is larger (5px vs 3px) and glyph shapes differ; Constantia is the closest installed face |
| (c) bands + AR/VAR/BAR | 0.936/0.951/0.926 | 15.2% | 9.3% | Yellow fill edge rows (JPEG ringing) and band edges |
| (c) left/right margins + dots | 0.86–0.93 | 9.4% | 9.3% | JPEG noise floor in flat panel; dots are 1–2px features |
| (a) output block | 0.819 | 2.9% | 5.6% | Thin math labels vs bold serif; face edges |
| (a) sequence bars | 0.834 | 3.4% | 6.3% | Text boldness, bottom edge/shadow |
| (a) input block | 0.960 | 3.1% | 1.2% | Embedded patch asset (webp decode shift) |
| panel borders | 0.90–0.95 | 10.0% | 5.5% | Reference has JPEG bright ringing halos next to the dark dashes; candidate has no halo |
| (a)/(b)/(c) titles | 0.824/0.648/0.650 | 3.7% | 14.0% | Blurry bold serif vs crisp; glyph-level mismatch (Sylfaen matches (a)/(c) better than Times) |
| (c) dashed dividers | 0.855 | 1.2% | 1.6% | — |

The remaining gap is still shade (57%) + inkTone (36%) = 93% of the residual. Flat-area JPEG noise alone
accounts for ~15% of the total loss (mean loss 0.05–0.09 in flat fills), which cannot be reproduced
without adding noise. The rest is 1px feature softness and glyph-shape mismatch. No canvas-level blur was
added to game SSIM and no thresholds were changed.

## Engine gap list

1. **`math` subscripts are single-character unless braced** (carried over). `expr="y_10"` renders `y`
   with subscript `1` followed by a full-size `0`; `expr="y_{10}"` is required.
2. **`math` `blur=` filter region** (carried over; not retried this round).
3. **`heatmap` colour ramp is 1D** (carried over; y-grid interiors already match within 0.01–0.02).
4. **`heatmap` has no compact encoding for fine grids** (carried over; now auto-rasterised to `<image>`).
5. **`heatmap` `blur` filter region is `-10%..120%`** (carried over).
6. **`rect` has no `linecap` control** (carried over).
7. **`math` labels render thinner than bold serif reference glyphs** (carried over; `stroke=`/`sw=`
   helps slightly on the a_i/y_i and output labels).
8. **`crop_asset.mjs` / ffmpeg yuv420p→RGB decode differs from PIL's webp decode** (carried over).
9. **`ellipse blur=` interacts strongly with geometry alignment** (carried over).
10. **`line blur=` has no visible effect**: output-block grid lines with `blur=0.2` and `blur=0.4`
    produced identical SSIM (and a-grid line `blur=` was likewise flat in round 8). The filter is either
    quantised or not applied to `line`; worth checking the SVG filter region / `stdDeviation` for `line`.
11. **`math` subscript size and advance are coupled** (carried over): the reference subscript is ~5px
    tall while the `=` sits 1px left of the candidate's; increasing `script_scale` pushes `=` right.
12. **Rasterised `heatmap` cannot be sub-pixel shifted** without resampling the `<image>` (carried over).
13. **No 3D block atom with consistent face geometry**: the output/sequence/input 3D blocks are hand-built
    from `poly` + `rect` + `line`, and each face needed independent sub-pixel shifts (top faces were
    0.5–0.8px off in both x and y). A `block3d` atom (front/top/right faces sharing corners, with
    `depth_x`/`depth_y` and per-face fills) would make these blocks align consistently and cut the
    hand-tuned coordinates.
14. **Rotated `text` glyph metrics vary by font at 6.5px**: Times New Roman matched `(b)` best while
    Sylfaen matched `(a)` and `(c)` better at the same nominal size; the reference was likely rendered
    at a larger size and downscaled, so hinting differences dominate. A `text` `scale=` (render at 2×
    then scale down) or font-independent glyph outline would remove the per-title font guesswork.
