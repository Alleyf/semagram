# Semagram 7.9 — audit, changes, and release criteria

**Status: engineering preview, not production-certified.** This release adds a scene compiler and a usable local workbench while preserving the v7.8 DSL. It is not a complete vectorization or natural-language design system.

## Evidence and changes

- Original project: 2,767-line core with UI coupling; CLI simulated browser environment; 7 preset regression suite; 6 themes; 32 separate DSL files. Existing test passed before edits.
- Legacy fixes: preserve newlines in quoted attributes, recursive anchor resolution with cycle/missing reference diagnostics, error on unsupported primitives, preserve dangling-edge diagnostics before detail filtering, consistent browser/CLI RSI registry compiled into the build with whole-component scaling, theme handling, approximate PPTX style and coordinate fixes, truthful preview messages. No complete compatibility/security guarantee.
- New module `src/core/scene.mjs` is independent of DOM and third-party packages. It implements generic geometry, groups, component instances, explicit layout, SVG generation, named ports, obstacle-aware routing, structured diagnostics, vector-only checks, basic limits.
- `semagram_scene.html`: local JSON editor, live compiled preview on Apply, named node selection/drag, basic inspector, add/delete/duplicate, undo/redo, JSON import/export, SVG export, reference raster overlay, browser bounds check. It does not implement unrestricted vector path editing or full WYSIWYG layout. Reference raster is not exported. The new scene and old DSL editors are separate.

## Results

| Test | Result |
|---|---|
| Original 7 preset tests + new scene tests | pass |
| All 32 external DSL examples at 4 detail levels | 128 outputs; 48 no warning, 80 with warning, 0 compilation failures |
| Strict audit before multiline repair | 28 failed renders (7 distinct examples) |
| XML syntax check | 128/128 parse |
| New pure vector scene | 78 expanded nodes, 5 connectors, 0 images, no compiler diagnostics |
| Browser smoke in Chromium | passed via Playwright set_content; direct file navigation blocked by the sandbox's browser policy, not tested on users' OS |
| Legacy MER-TKGR native PPTX structure | existing verifier passed, 152 shapes + 47 connections; visual equivalence not tested |
| zrLLM reference reconstruction | 198 expanded nodes, 0 raster images, manually recreated with generic vectors; small-font warnings remain |

Reports under `docs/validation/`. The actual supplied zrLLM reference (cropped from [25,24,1107,352]) is compared using identical white-background contain fitting and CairoSVG rasterization: old DSL SSIM 0.46766 / foreground IoU 0.11906 / normalized MAE 0.12442; manual new scene SSIM 0.76536 / IoU 0.82704 / MAE 0.04656. Old canvas ratio differs, and manual reconstruction spent additional design effort; no causal claim or general automatic reproduction claim. Metrics depend on framing/font and are not proof of semantic correctness. Math uses approximate Unicode/text in this reconstruction. Exact original vector PDF unavailable in bundle. Other gallery references are not independently verified. Existing claims in legacy README and asset labels are historical, not independently verified by this release.

## Production release gates (proposed, not passed)

| Priority | Gate | Required implementation and acceptance |
|---|---|---|
| P0 | Scene model completeness | Shared IR for DSL and JSON; stable IDs, affine transforms, clipping, masks, z-order, text spans, parametric components; schema and migrations; golden tests. No loss of supported objects in round-trip. |
| P0 | Geometry & typography | Accurate path/curve bounds, deterministic font metrics and math shaping, intrinsic sizing and constraint solver, edge/label collisions, local reflow; evaluate at target 1/2-column publication widths. |
| P0 | Rendering/export | Canonical scene to SVG, PDF and native PPTX with per-object fallback/report; verify real exports by render comparison across office/browser/viewer. No silent omission. |
| P0 | Safety and reliability | Safe SVG import and asset resolution, untrusted plugin isolation, resource quotas, schema fuzzing, recovery and undo transactions, autosave, malicious fixture tests. Legacy DSL trusted only until audited. |
| P1 | Reference pipeline | PDF/SVG object extraction first; raster detection, OCR, vector fitting for remaining images; provenance and editability checks; benchmark with diverse legally available independent references. |
| P1 | Original design pipeline | Typed semantic plan, layout search, visual encodings, external LLM/VLM adapters, render-feedback revision with stop conditions; expert scientific correctness checks. |
| P1 | Workbench | Full layer and path editing, snapping, alignment/distribution, selection, constraints, group transformations, component library, text/math editor, source/reference/candidate panels. |
| P2 | Product operations | Visual CI with pinned fonts and runtime, performance/load tests (100/1k/10k nodes), browser/OS matrix, release packaging, versioned project schema, accessibility, docs. |

Proposed acceptance benchmark: build a held-out corpus of at least 30 diverse figures (architecture, algorithms, graphs, multi-panel experiments, illustrated pipeline), with original vector or cropped reference and semantic graph. Measure independent visual similarity (SSIM/foreground overlap plus matched shape/text geometry), scientific text/edge correctness, true vector object coverage, render/export consistency, manual correction time, and runtime. Compare baseline v7.8, manual Scene, and automatic planner on the same references, use matched edit budgets, record failures. Thresholds must be calibrated on the corpus; do not declare production status from the one zrLLM case or passing parser tests alone.
