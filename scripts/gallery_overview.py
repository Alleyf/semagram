#!/usr/bin/env python3
"""Compose the benchmark overview sheet: every evaluated replica next to its reference.

Reads docs/validation/originals/report.json (the single source of truth for metrics and gate
status), renders each candidate with bin/scene.mjs + headless Chrome, and writes
docs/assets/benchmark_overview.webp. Layout: 5 columns, one pair per cell (reference left,
replica right), labelled with case id, gate status and SSIM.
"""
import json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/assets/benchmark_overview.webp"
THUMB_W = 760
CELL_W, CELL_H, PAD, COLS = 360, 150, 10, 5
ORDER = ["architecture", "framework", "pipeline", "conceptual", "taxonomy", "teaser"]


def browser():
    candidates = [
        os.environ.get("CHROMIUM_PATH"),
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
        "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
        "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
        "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
    ]
    for p in candidates:
        if p and os.path.exists(p):
            return p
    raise SystemExit("No Chrome/Chromium found; set CHROMIUM_PATH")


def svg_size(svg):
    head = svg.read_text(encoding="utf8")[:800]
    vb = re.search(r'viewBox="([\d.\s-]+)"', head)
    if vb:
        _, _, w, h = [float(v) for v in vb.group(1).split()]
        return w, h
    w = re.search(r'width="([\d.]+)', head)
    h = re.search(r'height="([\d.]+)', head)
    return (float(w.group(1)), float(h.group(1))) if w and h else (1280.0, 720.0)


def render(svg, png, chrome, tmp):
    w, h = svg_size(svg)
    scale = min(THUMB_W / w, 2)
    tw, th = max(1, round(w * scale)), max(1, round(h * scale))
    wrap = tmp / f"{svg.stem}.html"
    wrap.write_text(
        '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff}'
        f'img{{display:block;width:100vw;height:100vh}}</style><img src="{svg.name}">',
        encoding="utf8",
    )
    subprocess.run(
        [chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
         f"--window-size={tw},{th}", f"--screenshot={png}", "file:///" + str(wrap).replace("\\", "/")],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    return png


def fit(path, w, h):
    im = Image.open(path).convert("RGB")
    im.thumbnail((w, h))
    return im


def main():
    report = json.loads((ROOT / "docs/validation/originals/report.json").read_text(encoding="utf8"))
    cases = [c for c in report["cases"] if c.get("candidate_present") and c.get("compile_ok") and c.get("metrics")]
    cases.sort(key=lambda c: (ORDER.index(c["category"]), 0 if c.get("pixel_gate") else 1, -c["metrics"]["ssim"]))
    chrome = browser()
    tmp = Path(tempfile.mkdtemp(prefix="semagram-overview-"))
    try:
        rows = (len(cases) + COLS - 1) // COLS
        W = COLS * (CELL_W + PAD) + PAD
        H = rows * (CELL_H + PAD) + PAD + 30
        sheet = Image.new("RGB", (W, H), "#f4f6fa")
        draw = ImageDraw.Draw(sheet)
        try:
            font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 12)
            fontb = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 13)
        except Exception:
            font = fontb = ImageFont.load_default()
        passed = sum(1 for c in cases if c.get("pixel_gate") is True)
        draw.text((PAD, 8), f"Semagram benchmark: reference (left) vs replica (right) - {len(cases)} evaluated, {passed} pass pixel gate", fill="#23364b", font=fontb)
        for i, c in enumerate(cases):
            r, col = divmod(i, COLS)
            x = PAD + col * (CELL_W + PAD)
            y = 30 + PAD + r * (CELL_H + PAD)
            svg = tmp / f"{c['id']}.svg"
            subprocess.run([shutil.which("node") or "node", str(ROOT / "bin/scene.mjs"),
                            str(ROOT / "benchmark/candidates" / f"{c['id']}.scene.json"), "-o", str(svg)],
                           check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            png = render(svg, tmp / f"{c['id']}.png", chrome, tmp)
            ref = ROOT / "docs/gallery" / f"{c['id']}.webp"
            half_w, img_h = (CELL_W - 6) // 2, CELL_H - 22
            for j, p in enumerate((ref, png)):
                if p.exists():
                    im = fit(p, half_w, img_h)
                    sheet.paste(im, (x + j * (half_w + 6) + (half_w - im.width) // 2, y + (img_h - im.height) // 2))
            gate = c.get("pixel_gate") is True
            struct = c.get("structure_gate") is not False
            label = f"{c['id']}  {'PASS' if gate else ('STRUCT' if not struct else 'FAIL')}  SSIM {c['metrics']['ssim']:.3f}"
            draw.text((x + 2, y + CELL_H - 18), label, fill="#166534" if gate else "#b45309", font=font)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(OUT, "WEBP", quality=86, method=6)
        print(json.dumps({"cases": len(cases), "passed": passed, "out": str(OUT.relative_to(ROOT)), "size": list(sheet.size), "kb": round(OUT.stat().st_size / 1024)}))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
