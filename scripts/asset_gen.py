#!/usr/bin/env python3
"""Deterministic offline data-bitmap generator for the Semagram asset backfill layer.

Standard library only (no numpy / scipy / matplotlib / Pillow): the Python provider
must run on a bare CI Python 3.11 as well as on a workstation. Every kind is seeded
and renders a PNG at exactly --width x --height (2x-3x the display size), with the
palette aligned to the canvas colours.

Usage:
  python scripts/asset_gen.py --kind noise_map --seed 7 --width 480 --height 360 \
      --colors "#0f172a,#1d4ed8,#93c5fd,#f8fafc" --out assets/cache/<sha>.png
"""
import argparse
import math
import random
import struct
import sys
import zlib

DEFAULT_COLORS = ["#0f172a", "#1d4ed8", "#93c5fd", "#f8fafc"]


def parse_colors(raw):
    cols = [c.strip() for c in (raw or "").split(",") if c.strip()]
    return cols if len(cols) >= 2 else list(DEFAULT_COLORS)


def hex_rgb(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def palette_at(cols, t):
    t = 0.0 if t < 0 else 1.0 if t > 1 else t
    pos = t * (len(cols) - 1)
    i = min(len(cols) - 2, int(pos))
    f = pos - i
    a, b = cols[i], cols[i + 1]
    return (
        int(round(a[0] + (b[0] - a[0]) * f)),
        int(round(a[1] + (b[1] - a[1]) * f)),
        int(round(a[2] + (b[2] - a[2]) * f)),
    )


def write_png(path, width, height, rows):
    raw = bytearray()
    for row in rows:
        raw.append(0)
        for r, g, b in row:
            raw.append(r)
            raw.append(g)
            raw.append(b)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as fh:
        fh.write(png)


def save_array(arr, cols, out, width, height):
    """arr: rows x cols of floats; bilinear-resampled to width x height."""
    src_h, src_w = len(arr), len(arr[0])
    lo = min(min(r) for r in arr)
    hi = max(max(r) for r in arr)
    span = (hi - lo) or 1.0
    pal = [hex_rgb(c) for c in cols]
    rows = []
    for y in range(height):
        sy = (y + 0.5) * src_h / height - 0.5
        y0 = max(0, min(src_h - 1, int(math.floor(sy))))
        y1 = max(0, min(src_h - 1, y0 + 1))
        fy = max(0.0, min(1.0, sy - y0))
        row = []
        for x in range(width):
            sx = (x + 0.5) * src_w / width - 0.5
            x0 = max(0, min(src_w - 1, int(math.floor(sx))))
            x1 = max(0, min(src_w - 1, x0 + 1))
            fx = max(0.0, min(1.0, sx - x0))
            v = (
                arr[y0][x0] * (1 - fx) * (1 - fy)
                + arr[y0][x1] * fx * (1 - fy)
                + arr[y1][x0] * (1 - fx) * fy
                + arr[y1][x1] * fx * fy
            )
            row.append(palette_at(pal, (v - lo) / span))
        rows.append(row)
    write_png(out, width, height, rows)


def blank(width, height, rgb=(255, 255, 255)):
    return [[rgb for _ in range(width)] for _ in range(height)]


def splat(rows, cx, cy, radius, rgb):
    h, w = len(rows), len(rows[0])
    r2 = radius * radius
    for y in range(max(0, int(cy - radius - 1)), min(h, int(cy + radius + 2))):
        for x in range(max(0, int(cx - radius - 1)), min(w, int(cx + radius + 2))):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r2:
                rows[y][x] = rgb


def line(rows, x0, y0, x1, y1, rgb, thickness=1):
    h, w = len(rows), len(rows[0])
    steps = max(1, int(max(abs(x1 - x0), abs(y1 - y0))))
    for i in range(steps + 1):
        t = i / steps
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t
        for dy in range(-thickness, thickness + 1):
            for dx in range(-thickness, thickness + 1):
                xi, yi = int(round(x)) + dx, int(round(y)) + dy
                if 0 <= xi < w and 0 <= yi < h:
                    rows[yi][xi] = rgb


def noise_map(rng, cols, out, width, height):
    h0, w0 = 96, 128
    field = [[rng.gauss(0.0, 1.0) for _ in range(w0)] for _ in range(h0)]
    for _ in range(2):
        tmp = [[0.0] * w0 for _ in range(h0)]
        for y in range(h0):
            for x in range(w0):
                acc, cnt = 0.0, 0
                for dx in range(-6, 7):
                    xx = x + dx
                    if 0 <= xx < w0:
                        acc += field[y][xx]
                        cnt += 1
                tmp[y][x] = acc / cnt
        field = [[0.0] * w0 for _ in range(h0)]
        for y in range(h0):
            for x in range(w0):
                acc, cnt = 0.0, 0
                for dy in range(-6, 7):
                    yy = y + dy
                    if 0 <= yy < h0:
                        acc += tmp[yy][x]
                        cnt += 1
                field[y][x] = acc / cnt
    lo = min(min(r) for r in field)
    hi = max(max(r) for r in field)
    span = (hi - lo) or 1.0
    field = [[(v - lo) / span for v in row] for row in field]
    for _ in range(4):
        cx, cy = rng.uniform(0.15, 0.85) * w0, rng.uniform(0.15, 0.85) * h0
        s = rng.uniform(8, 18)
        for y in range(h0):
            for x in range(w0):
                field[y][x] += 0.55 * math.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s)))
    save_array(field, cols, out, width, height)


def spectrogram(rng, cols, out, width, height):
    h0, w0 = 96, 160
    energy = [[0.0] * w0 for _ in range(h0)]
    for k in range(3):
        base = 0.18 + 0.22 * k
        for x in range(w0):
            t = x / (w0 - 1)
            chirp = base + 0.34 * t + 0.04 * math.sin(2 * math.pi * (1.5 + k) * t)
            amp = 1.0 - 0.22 * k
            for y in range(h0):
                f = y / (h0 - 1)
                energy[y][x] += math.exp(-((f - chirp) ** 2) / (2 * 0.012 ** 2)) * amp
    for _ in range(6):
        cx, cy = rng.uniform(0.1, 0.9), rng.uniform(0.1, 0.9)
        for y in range(h0):
            f = y / (h0 - 1)
            for x in range(w0):
                t = x / (w0 - 1)
                energy[y][x] += 0.5 * math.exp(-(((t - cx) ** 2) / 0.002 + ((f - cy) ** 2) / 0.004))
    for y in range(h0):
        for x in range(w0):
            energy[y][x] = max(0.0, energy[y][x] + 0.06 * rng.gauss(0.0, 1.0))
    save_array(energy, cols, out, width, height)


def feature_map(rng, cols, out, width, height):
    tiles, tile, gap = 4, 48, 3
    size = tiles * tile + (tiles - 1) * gap
    canvas = [[0.0] * size for _ in range(size)]
    for r in range(tiles):
        for c in range(tiles):
            theta = rng.uniform(0, math.pi)
            freq = rng.uniform(0.18, 0.42)
            phase = rng.uniform(0, 2 * math.pi)
            cx, cy = rng.uniform(14, 34), rng.uniform(14, 34)
            vals = [[0.0] * tile for _ in range(tile)]
            lo, hi = 1e9, -1e9
            for y in range(tile):
                for x in range(tile):
                    blob = math.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * 9.0 ** 2)))
                    wave = 0.5 + 0.5 * math.sin(2 * math.pi * freq * (x * math.cos(theta) + y * math.sin(theta)) + phase)
                    v = 0.65 * blob * wave + 0.35 * blob
                    vals[y][x] = v
                    lo = min(lo, v)
                    hi = max(hi, v)
            span = (hi - lo) or 1.0
            y0, x0 = r * (tile + gap), c * (tile + gap)
            for y in range(tile):
                for x in range(tile):
                    canvas[y0 + y][x0 + x] = (vals[y][x] - lo) / span
    save_array(canvas, cols, out, width, height)


def point_cloud(rng, cols, out, width, height):
    pal = [hex_rgb(c) for c in cols]
    rows = blank(width, height)
    pts = []
    for _ in range(900):
        u = rng.uniform(0, 2 * math.pi)
        v = rng.uniform(0, math.pi)
        r = 1.0 + 0.12 * rng.gauss(0.0, 1.0)
        pts.append((r * math.sin(v) * math.cos(u), r * math.sin(v) * math.sin(u), r * math.cos(v)))
    pts.sort(key=lambda p: p[2])
    for x, y, z in pts:
        depth = (z + 1.12) / 2.24
        depth = 0.0 if depth < 0 else 1.0 if depth > 1 else depth
        px = width * (0.5 + x / 2.5)
        py = height * (0.5 - y / 2.5)
        splat(rows, px, py, 1.0 + 2.0 * depth, palette_at(pal, depth))
    write_png(out, width, height, rows)


def waveform(rng, cols, out, width, height):
    pal = [hex_rgb(c) for c in cols]
    rows = blank(width, height)
    mid = height / 2.0
    zero = pal[0]
    for x in range(width):
        rows[int(mid)][x] = (
            int(zero[0] * 0.35 + 255 * 0.65),
            int(zero[1] * 0.35 + 255 * 0.65),
            int(zero[2] * 0.35 + 255 * 0.65),
        )
    n = 1200
    prev = None
    for i in range(n):
        t = i / (n - 1)
        env = 0.25 + 0.75 * math.exp(-((t - 0.5) ** 2) / 0.045)
        sig = env * (0.62 * math.sin(2 * math.pi * 7 * t) + 0.28 * math.sin(2 * math.pi * 17 * t + 0.6) + 0.10 * math.sin(2 * math.pi * 41 * t))
        sig += 0.05 * rng.gauss(0.0, 1.0)
        px = t * (width - 1)
        py = mid - sig * (height * 0.42)
        if prev is not None:
            line(rows, prev[0], prev[1], px, py, pal[1] if len(pal) > 1 else pal[0], 1)
        prev = (px, py)
    write_png(out, width, height, rows)


KINDS = {
    "noise_map": noise_map,
    "spectrogram": spectrogram,
    "feature_map": feature_map,
    "point_cloud": point_cloud,
    "waveform": waveform,
}


def main(argv=None):
    ap = argparse.ArgumentParser(description="Deterministic offline data-bitmap generator (stdlib only)")
    ap.add_argument("--kind", required=True, choices=sorted(KINDS))
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--width", type=int, required=True)
    ap.add_argument("--height", type=int, required=True)
    ap.add_argument("--colors", default=",".join(DEFAULT_COLORS))
    ap.add_argument("--out", required=True)
    args = ap.parse_args(argv)
    if args.width < 16 or args.height < 16:
        print("asset_gen: width/height must be >= 16", file=sys.stderr)
        return 2
    rng = random.Random(args.seed)
    KINDS[args.kind](rng, parse_colors(args.colors), args.out, args.width, args.height)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
