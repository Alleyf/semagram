# Benchmark A/B records

Two arms of the same benchmark candidates, each compared to the gallery original of that paper.

- `svg_ab.json` — engine `c467abc` vs current working tree, SVG render at candidate size.
  19 measured cases; **19/19 byte-identical SVG**, mean MAE 14.79 in both arms, gate 12/19 in both.
- `office_ab.json` — same arms through native PPTX and PowerPoint slide render.
  Only pure-vector candidates can be exported to PPTX (image nodes are refused), so 4 cases:
  HD05, HD16, F01, S01. MAE identical in both arms.

- `palette_pass.json` — current working tree: palette proposals plus the two measurement corrections
  that came with them (ink-extent registration instead of frame registration, and rendering candidates
  at the original's pixel density) plus a font-family fix in the renderer. 19 paired cases:
  mean MAE 12.47 -> 11.89, 5 improved (F01, C01, S01, HD08, HD17), 0 regressed, gate 14/19.
  Five still fail: S01/F01/HD27 miss or add ink (content), HD08 is stroke weight and node geometry,
  C01 is layout.

The two `*_ab.json` records above were measured under the older stretching fit (and the earlier palette pass under a frame-only fit), so their absolute MAE
(14.79) is not comparable with `palette_pass.json` (12.47/11.89); the A/B comparison inside each record
still holds, because both arms of an A/B share one fit. Re-run them if the absolute number matters.

Reading: the recent engine work (native PPTX geometry, corner/dash/OMML placement, obstacle avoidance)
does not change SVG output and does not change these benchmark renders. The candidates themselves still
miss 7 of 19 pixel gates (A03, C01, F01, HD08, S01, T03 and one more), which is replica quality, not engine
regression.

Reproduce (needs `npm run gallery:originals` first, and Windows + PowerPoint for the Office arm):

```bash
git worktree add --detach ../wt_prev c467abc
node scripts/benchmark_ab.mjs --a ../wt_prev --b . --out output/ab
node scripts/benchmark_ab_office.mjs --a ../wt_prev --b . --cases HD05,HD16,F01,S01 --out output/ab-office
```
