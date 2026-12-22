# Semagram public figure benchmark 1.0

18 public gallery Figure 1 thumbnails, visually inspected during selection, one source per sample. Six categories, 3 each, 6 dev / 6 validation / 6 reserved. Reserved is a fixed future regression set, NOT a blinded holdout. Source: https://scifig.org/gallery ; gallery reports CC BY 4.0, but original license/third-party content must be independently checked before redistribution. Full-resolution paper sources are not yet frozen. No new third-party reference images bundled. Original paper links in manifest where available; some ACL links are derived from gallery's anthology identifier. Unavailable links left null rather than guessed.

`manifest.json` lists exact individually inspected thumbnail URLs. `candidates/F01.scene.json`, `T01.scene.json`, `S01.scene.json` are manual visual approximations; not verified faithful scientific reproductions. Their vector nodes are editable; no reference image embedded. T01 deliberately substitutes icons and summary text and must not be treated as the original scientific result. All other candidates pending.

```sh
python scripts/benchmark.py --fetch --split dev
python scripts/benchmark.py --require-all
```

Reference bytes are stored locally in `references/`; SHA256 frozen in `reference-lock.json`. Changes to locked reference bytes require a benchmark revision. A supplied reference can be locked explicitly with `--lock-local`; this does not authenticate correspondence to the paper. Default evaluation reports missing references/candidates explicitly and compiles/renders present candidates. Pixel tests use centered aspect-preserving fit, no automatic alignment, report SSIM, MAE, and foreground IoU. Provisional thresholds (vector: SSIM ≥ .90, IoU ≥ .85, MAE ≤ .05; mixed: ≥ .85, ≥ .80, ≤ .07) are engineering goals, not validated expert cutoffs. Strict mode requires all selected pixel gates. It never asserts human semantic approval or release readiness. Mixed cases need independent human review of every raster region and editable structure to prevent reference-image embedding shortcuts.

Current build environment cannot resolve `r2.scifig.org`; `--fetch --ids F01` failed with DNS error. 18 entries selected, 3 candidate compilations/renderings succeeded, 0 pixel evaluations. Do not report a public benchmark score from these results. Previous self-rendered comparisons are engineering regressions only.
