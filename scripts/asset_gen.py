#!/usr/bin/env python3
"""Deterministic offline data-bitmap generator for the Semagram asset backfill layer.

The Python provider renders scientific-result bitmaps (noise maps, spectrograms,
waveforms, point clouds, feature maps) from a fixed seed and a canvas palette so
that `assets/cache/<sha256>.png` is reproducible on every machine and CI never
needs the network.

Usage:
  python scripts/asset_gen.py --kind noise_map --seed 7 --width 480 --height 360 \
      --colors "#0f172a,#1d4ed8,#93c5fd,#f8fafc" --out assets/cache/<sha>.png
"""
import argparse
import sys

import numpy as np
from PIL import Image

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap

DEFAULT_COLORS = ["#0f172a", "#1d4ed8", "#93c5fd", "#f8fafc"]


def parse_colors(raw):
    cols = [c.strip() for c in (raw or "").split(",") if c.strip()]
    return cols if len(cols) >= 2 else list(DEFAULT_COLORS)


def cmap_of(cols):
    return LinearSegmentedColormap.from_list("semagram", cols, N=256)


def save_array(arr, cols, out, width, height, transparent=False):
    cm = cmap_of(cols)
    lo, hi = float(arr.min()), float(arr.max())
    norm = (arr - lo) / (hi - lo + 1e-9)
    rgba = cm(norm)
    if transparent:
        rgba[..., 3] = np.where(norm < 0.02, 0.0, 1.0)
        img = Image.fromarray((rgba * 255).astype(np.uint8), "RGBA")
    else:
        img = Image.fromarray((rgba[..., :3] * 255).astype(np.uint8), "RGB")
    if img.size != (width, height):
        img = img.resize((width, height), Image.LANCZOS)
    img.save(out, "PNG", optimize=True)


def noise_map(rng, cols, out, width, height):
    from scipy.ndimage import gaussian_filter

    base = rng.normal(size=(96, 128))
    field = gaussian_filter(base, sigma=6.0)
    field = (field - field.min()) / (field.max() - field.min() + 1e-9)
    yy, xx = np.mgrid[0:96, 0:128]
    for _ in range(4):
        cx, cy = rng.uniform(0.15, 0.85) * 128, rng.uniform(0.15, 0.85) * 96
        s = rng.uniform(8, 18)
        field += 0.55 * np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * s * s)))
    save_array(field, cols, out, width, height)


def spectrogram(rng, cols, out, width, height):
    t = np.linspace(0, 1, 160)
    f = np.linspace(0, 1, 96)[:, None]
    energy = np.zeros((96, 160))
    for k in range(3):
        base = 0.18 + 0.22 * k
        chirp = base + 0.34 * t + 0.04 * np.sin(2 * np.pi * (1.5 + k) * t)
        energy += np.exp(-((f - chirp[None, :]) ** 2) / (2 * 0.012 ** 2)) * (1.0 - 0.22 * k)
    for _ in range(6):
        cx, cy = rng.uniform(0.1, 0.9), rng.uniform(0.1, 0.9)
        energy += 0.5 * np.exp(-(((t[None, :] - cx) ** 2) / 0.002 + ((f - cy) ** 2) / 0.004))
    energy += 0.06 * rng.normal(size=energy.shape)
    energy = np.clip(energy, 0, None)
    save_array(energy, cols, out, width, height)


def feature_map(rng, cols, out, width, height):
    tiles, tile = 4, 48
    gap = 3
    canvas = np.zeros((tiles * tile + (tiles - 1) * gap, tiles * tile + (tiles - 1) * gap))
    yy, xx = np.mgrid[0:tile, 0:tile]
    for r in range(tiles):
        for c in range(tiles):
            theta = rng.uniform(0, np.pi)
            freq = rng.uniform(0.18, 0.42)
            phase = rng.uniform(0, 2 * np.pi)
            cx, cy = rng.uniform(14, 34), rng.uniform(14, 34)
            blob = np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * 9.0 ** 2)))
            wave = 0.5 + 0.5 * np.sin(2 * np.pi * freq * (xx * np.cos(theta) + yy * np.sin(theta)) + phase)
            tile_img = 0.65 * blob * wave + 0.35 * blob
            tile_img = (tile_img - tile_img.min()) / (tile_img.max() - tile_img.min() + 1e-9)
            y0, x0 = r * (tile + gap), c * (tile + gap)
            canvas[y0:y0 + tile, x0:x0 + tile] = tile_img
    save_array(canvas, cols, out, width, height)


def point_cloud(rng, cols, out, width, height):
    dpi = 100
    fig = plt.figure(figsize=(width / dpi, height / dpi), dpi=dpi)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_axis_off()
    fig.patch.set_facecolor("white")
    n = 900
    u = rng.uniform(0, 2 * np.pi, n)
    v = rng.uniform(0, np.pi, n)
    r = 1.0 + 0.12 * rng.normal(size=n)
    x = r * np.sin(v) * np.cos(u)
    y = r * np.sin(v) * np.sin(u)
    z = r * np.cos(v)
    depth = (z - z.min()) / (z.max() - z.min() + 1e-9)
    cm = cmap_of(cols)
    ax.scatter(x, y, c=cm(depth), s=6 + 14 * depth, linewidths=0, alpha=0.95)
    ax.set_xlim(-1.25, 1.25)
    ax.set_ylim(-1.25, 1.25)
    ax.set_aspect("equal")
    fig.savefig(out, dpi=dpi, facecolor="white")
    plt.close(fig)


def waveform(rng, cols, out, width, height):
    dpi = 100
    fig = plt.figure(figsize=(width / dpi, height / dpi), dpi=dpi)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_axis_off()
    fig.patch.set_facecolor("white")
    t = np.linspace(0, 1, 1200)
    env = 0.25 + 0.75 * np.exp(-((t - 0.5) ** 2) / 0.045)
    sig = env * (0.62 * np.sin(2 * np.pi * 7 * t) + 0.28 * np.sin(2 * np.pi * 17 * t + 0.6) + 0.10 * np.sin(2 * np.pi * 41 * t))
    sig += 0.05 * rng.normal(size=t.shape)
    ax.plot(t, sig, color=cols[1] if len(cols) > 1 else cols[0], linewidth=1.6)
    ax.axhline(0, color=cols[0], linewidth=0.6, alpha=0.35)
    ax.set_xlim(0, 1)
    ax.set_ylim(-1.15, 1.15)
    fig.savefig(out, dpi=dpi, facecolor="white")
    plt.close(fig)


KINDS = {
    "noise_map": noise_map,
    "spectrogram": spectrogram,
    "feature_map": feature_map,
    "point_cloud": point_cloud,
    "waveform": waveform,
}


def main(argv=None):
    ap = argparse.ArgumentParser(description="Deterministic offline data-bitmap generator")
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
    rng = np.random.default_rng(args.seed)
    KINDS[args.kind](rng, parse_colors(args.colors), args.out, args.width, args.height)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
