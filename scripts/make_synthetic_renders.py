"""Render the three object-centric sample images used by the TwinRecon challenge figure
(docs/validation/challenge/r57_twinrecon.sema) and register them in assets/cache/manifest.json:

  1) r57_twin_views    — four unposed input views of one object (2x2 grid)
  2) r57_twin_pointmap — canonical pointmap renderings (pseudo-color XYZ) for two views
  3) r57_twin_shape    — shaded canonical 3D shape render

The object is a small mug (rounded cylinder + torus handle + hollow top) rendered by sphere
tracing with numpy; the output is a synthetic sample, not a photograph, so every manifest entry
carries license="generated", is_synthetic=true and points at this script as its source.

Usage: python scripts/make_synthetic_renders.py [--check]
  --check  re-render and verify the cached files still match the registered sha256 (writes nothing)
"""
import hashlib
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "assets", "cache")
MANIFEST = os.path.join(CACHE, "manifest.json")
SOURCE_URL = "https://github.com/Alleyf/semagram/blob/main/scripts/make_synthetic_renders.py"


def sd_mug(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    rho = np.sqrt(x * x + z * z)
    R, hh, rr = 0.56, 0.62, 0.10
    qx = rho - (R - rr)
    qy = np.abs(y) - (hh - rr)
    body = np.minimum(np.maximum(qx, qy), 0.0) + np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) - rr
    cavity = np.maximum(rho - 0.44, 0.28 - y)
    body = np.maximum(body, -cavity)
    hx = x - 0.74
    ring = np.sqrt(hx * hx + y * y) - 0.30
    torus = np.sqrt(ring * ring + z * z) - 0.085
    handle = np.maximum(torus, 0.56 - x)
    k = 0.06
    h = np.clip(0.5 + 0.5 * (handle - body) / k, 0.0, 1.0)
    return handle * (1 - h) + body * h - k * h * (1 - h)


def camera(az_deg, el_deg, dist=3.1, target=(0.16, 0.0, 0.0)):
    az, el = np.radians(az_deg), np.radians(el_deg)
    t = np.array(target, dtype=np.float64)
    eye = t + dist * np.array([np.cos(el) * np.sin(az), np.sin(el), np.cos(el) * np.cos(az)])
    fwd = t - eye
    fwd /= np.linalg.norm(fwd)
    right = np.cross(fwd, np.array([0.0, 1.0, 0.0]))
    right /= np.linalg.norm(right)
    return eye, fwd, right, np.cross(right, fwd)


def render(w, h, az, el, mode, focal=1.95):
    eye, fwd, right, up = camera(az, el)
    xs = (np.arange(w) + 0.5) / w * 2 - 1
    ys = (np.arange(h) + 0.5) / h * 2 - 1
    gx, gy = np.meshgrid(xs, -ys * (h / w))
    d = fwd[None, None, :] + (gx[..., None] * right + gy[..., None] * up) / focal
    d = d / np.linalg.norm(d, axis=-1, keepdims=True)
    o = eye[None, None, :] + np.zeros((h, w, 3))
    t = np.zeros((h, w))
    hit = np.zeros((h, w), dtype=bool)
    for _ in range(96):
        dist = sd_mug(o + d * t[..., None])
        hit |= dist < 1e-3
        t = t + np.clip(dist, 0.0, None) * 0.85
        if hit.all():
            break
    p = o + d * t[..., None]
    e = 1e-3
    n = np.stack([
        sd_mug(p + np.array([e, 0, 0])) - sd_mug(p - np.array([e, 0, 0])),
        sd_mug(p + np.array([0, e, 0])) - sd_mug(p - np.array([0, e, 0])),
        sd_mug(p + np.array([0, 0, e])) - sd_mug(p - np.array([0, 0, e])),
    ], axis=-1)
    n = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)
    if mode == "pointmap":
        img = np.zeros((h, w, 3))
        col = np.clip((p + 1.0) / 2.0, 0, 1)
    elif mode == "shape":
        light = np.array([0.45, 0.75, 0.5])
        light = light / np.linalg.norm(light)
        lam = np.clip((n * light).sum(-1), 0, 1)
        shade = 0.34 + 0.66 * lam
        col = np.clip(np.stack([0.62 * shade + 0.30, 0.60 * shade + 0.29, 0.58 * shade + 0.28], axis=-1), 0, 1)
        img = np.ones((h, w, 3))
    else:
        light = np.array([0.35, 0.8, 0.45])
        light = light / np.linalg.norm(light)
        lam = np.clip((n * light).sum(-1), 0, 1)
        shade = 0.40 + 0.60 * lam
        col = np.clip(np.stack([0.78 * shade + 0.16, 0.77 * shade + 0.16, 0.76 * shade + 0.16], axis=-1), 0, 1)
        img = np.ones((h, w, 3))
    img[hit] = col[hit]
    return (np.clip(img, 0, 1) * 255).astype(np.uint8)


def build():
    cell_w, cell_h = 256, 160
    views = np.ones((cell_h * 2, cell_w * 2, 3), dtype=np.uint8) * 255
    for i, az in enumerate([20, 110, 200, 290]):
        gy, gx = divmod(i, 2)
        views[gy * cell_h:(gy + 1) * cell_h, gx * cell_w:(gx + 1) * cell_w] = render(cell_w, cell_h, az, 18, "view")
    pm = np.zeros((288, 480, 3), dtype=np.uint8)
    pm[:, :240] = render(240, 288, 20, 18, "pointmap")
    pm[:, 240:] = render(240, 288, 110, 18, "pointmap")
    shape = render(480, 384, 35, 20, "shape")
    return {
        "r57_twin_views": (views, "photo_sample", "four unposed input views of one object (2x2 grid), sphere-traced mug render", ["object", "views", "input", "multi-view"]),
        "r57_twin_pointmap": (pm, "data_bitmap", "canonical pointmap renderings (pseudo-color XYZ) for two views of the same mug", ["pointmap", "canonical", "maps", "pointmaps"]),
        "r57_twin_shape": (shape, "photo_sample", "shaded canonical 3D shape render of the same mug", ["shape", "3d", "mesh", "canonical"]),
    }


def main():
    check = "--check" in sys.argv[1:]
    raw = json.load(open(MANIFEST, encoding="utf8"))
    entries = raw if isinstance(raw, list) else raw.get("entries", [])
    changed = 0
    for eid, (arr, sem, prompt, tags) in build().items():
        h, w = arr.shape[:2]
        buf = None
        sha = None
        old = next((e for e in entries if e.get("id") == eid), None)
        if check:
            assert old, f"{eid} missing from manifest"
            path = os.path.join(CACHE, old["sha256"] + ".png")
            got = hashlib.sha256(open(path, "rb").read()).hexdigest()
            assert got == old["sha256"], f"{eid} sha256 mismatch"
            print(f"{eid} ok {got[:16]} {w}x{h}")
            continue
        tmp = os.path.join(CACHE, f".{eid}.png")
        Image.fromarray(arr).save(tmp, optimize=True)
        buf = open(tmp, "rb").read()
        sha = hashlib.sha256(buf).hexdigest()
        dst = os.path.join(CACHE, sha + ".png")
        if os.path.exists(tmp):
            os.replace(tmp, dst)
        rec = {
            "id": eid, "semantic": sem, "provider": "python",
            "query_or_prompt": "python:twinrecon " + prompt,
            "source_url": SOURCE_URL, "seed": None, "license": "generated",
            "width": w, "height": h, "sha256": sha, "is_synthetic": True,
            "file": "assets/cache/" + sha + ".png",
            "tags": tags,
            "author": "Round 57 renderer (scripts/make_synthetic_renders.py, numpy sphere tracing)",
            "credit": "Synthetic render: scripts/make_synthetic_renders.py (semagram, round 57)",
            "note": "synthetic object-centric render produced for the TwinRecon challenge figure (round 57)",
        }
        entries = [e for e in entries if e.get("id") != eid]
        entries.append(rec)
        changed += 1
        print(eid, sha[:16], f"{w}x{h}", sem)
    if check:
        return
    out = entries if isinstance(raw, list) else {**raw, "entries": entries}
    with open(MANIFEST, "w", encoding="utf8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("registered", changed, "entries")


if __name__ == "__main__":
    main()
