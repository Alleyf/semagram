#!/usr/bin/env python3
"""Regenerate the Semagram brand lockup from its own DSL source.

Usage: python scripts/gen_logo.py

Single source of truth is examples/semagram_logo.sema (light lockup). The dark
lockup is derived from it by a fixed colour substitution so geometry never
drifts between themes; both are compiled with the engine's own CLI, which is the
point of the logo: it is drawn by Semagram itself.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIGHT = ROOT / "examples" / "semagram_logo.sema"
DARK = ROOT / "examples" / "semagram_logo_dark.sema"
OUT_LIGHT = ROOT / "docs" / "assets" / "semagram_logo.svg"
OUT_DARK = ROOT / "docs" / "assets" / "semagram_logo_dark.svg"

# Ink / paper / accents for GitHub's dark colour scheme. Keep the accents
# recognisable (violet anchors, violet "-gram" wordmark half, teal semantic
# tokens) while lifting luminance.
DARK_COLORS = {
    "#18181b": "#f8fafc",  # frame stroke, S stroke, wordmark
    "#ffffff": "#111827",  # frame fill, halos, anchor interiors
    "#52525b": "#cbd5e1",  # Chinese tagline
    "#94a3b8": "#94a3b8",  # English tagline (already legible on dark)
    "#e4e4e7": "#334155",  # hairline rule
    "#7c3aed": "#a78bfa",  # vector anchors / control handles
    "#0f766e": "#2dd4bf",  # semantic tokens
}


def to_dark(source: str) -> str:
    out = source
    for old, new in DARK_COLORS.items():
        if old != new:
            out = out.replace(old, new)
    return out.replace("# Semagram brand lockup", "# Semagram brand lockup (dark scheme)")


def compile_one(src: Path, dst: Path) -> None:
    cmd = ["node", "bin/semagram.mjs", str(src.relative_to(ROOT)),
           "-o", str(dst.relative_to(ROOT)), "--lint", "--check"]
    proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    if proc.returncode != 0:
        raise SystemExit(f"compile failed for {src.name}: {proc.stdout}{proc.stderr}")
    print(f"  {src.relative_to(ROOT)} -> {dst.relative_to(ROOT)} "
          f"({dst.stat().st_size} bytes)")


def main() -> None:
    light = LIGHT.read_text(encoding="utf-8")
    dark_text = to_dark(light)
    if not DARK.exists() or DARK.read_text(encoding="utf-8") != dark_text:
        DARK.write_text(dark_text, encoding="utf-8", newline="\n")
        print(f"derived {DARK.relative_to(ROOT)}")
    compile_one(LIGHT, OUT_LIGHT)
    compile_one(DARK, OUT_DARK)
    print("logo lockups regenerated (light + dark)")


if __name__ == "__main__":
    main()
