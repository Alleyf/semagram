#!/usr/bin/env python3
"""Round yield check: did a round actually change the figures, or is it RSI micro-tuning?

Compares two directories of rendered PNGs (same file names, before vs after) and reports the
share of pixels that changed per figure. A round where >= 70% of the figures are pixel-identical
and every other figure moved < 2% of its pixels is a low-yield round: the next round must
restructure the layout (genre / hierarchy / whitespace) instead of tuning font sizes by +-1px.

Usage:
  python scripts/round_yield.py <before_dir> <after_dir> [--json] [--min-changed 2]
"""
import json
import os
import sys

from PIL import Image
import numpy as np


def changed_pct(before_path, after_path):
    a = Image.open(before_path).convert("RGB")
    b = Image.open(after_path).convert("RGB")
    if a.size != b.size:
        return None, a.size, b.size
    x = np.asarray(a).astype(np.int16)
    y = np.asarray(b).astype(np.int16)
    diff = np.abs(x - y).max(axis=2)
    return float((diff > 8).mean() * 100.0), a.size, b.size


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    if len(args) < 2:
        print(__doc__.strip())
        return 1
    before_dir, after_dir = args[0], args[1]
    as_json = "--json" in argv
    min_changed = 2.0
    if "--min-changed" in argv:
        min_changed = float(argv[argv.index("--min-changed") + 1])
    names = sorted(f[:-4] for f in os.listdir(after_dir) if f.lower().endswith(".png"))
    rows = []
    for n in names:
        bp = os.path.join(before_dir, n + ".png")
        ap = os.path.join(after_dir, n + ".png")
        if not (os.path.exists(bp) and os.path.exists(ap)):
            continue
        pct, sa, sb = changed_pct(bp, ap)
        rows.append({"figure": n, "changed_pct": None if pct is None else round(pct, 2),
                     "size_before": list(sa), "size_after": list(sb),
                     "resized": pct is None})
    if not rows:
        print("no matching PNG pairs found")
        return 1
    identical = [r for r in rows if r["changed_pct"] == 0.0]
    moved = [r for r in rows if r["changed_pct"] is None or r["changed_pct"] > 0.0]
    big = [r for r in rows if r["changed_pct"] is None or r["changed_pct"] >= min_changed]
    identical_share = len(identical) / len(rows)
    low_yield = identical_share >= 0.70 and not big
    verdict = "LOW-YIELD (RSI micro-tuning)" if low_yield else "OK"
    out = {
        "figures": len(rows),
        "identical": len(identical),
        "identical_share": round(identical_share, 3),
        "moved": len(moved),
        "moved_ge_min": len(big),
        "min_changed_pct": min_changed,
        "verdict": verdict,
        "rows": rows,
    }
    if as_json:
        print(json.dumps(out, ensure_ascii=False, indent=2))
    else:
        for r in rows:
            pct = "resized" if r["changed_pct"] is None else f'{r["changed_pct"]:.2f}%'
            print(f'  {r["figure"]:<26} {pct}')
        print(f'figures={out["figures"]} identical={out["identical"]} ({out["identical_share"] * 100:.0f}%) '
              f'moved>= {min_changed}%: {out["moved_ge_min"]}  ->  {verdict}')
        if low_yield:
            print("  next round: restructure the layout (genre / hierarchy / whitespace), not +-1px font tuning")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
