"""High-resolution crops from a paper's original figure, sedimented into the asset library.

A method figure often shows a concrete object (multi-view renders, pointmaps, 3D shapes, modality
icons). Those bitmaps already exist at print resolution inside the paper's original figure: instead
of synthesising a stand-in, crop the region at 1:1 (no resampling) from the 300 DPI original and
register it in assets/cache/manifest.json so later figures can reuse it on demand.

Policy: crops are taken at *revision* time, after the original figure is unsealed — blind generation
only ever sees the paper's Abstract + Method text, so a crop can never feed the blind draft.

Usage:
  python scripts/asset_crop.py add --src <original.png> --box x,y,w,h --id <id> --semantic photo_sample \
      --tags "object,views,input" --arxiv 2612.50274 --paper "TwinRecon: ..." --figure "Fig. 2" \
      --note "three multi-view input renders of the same object"
  python scripts/asset_crop.py list [--json]
  python scripts/asset_crop.py check
"""
import argparse
import hashlib
import io
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "assets", "cache")
MANIFEST = os.path.join(CACHE, "manifest.json")
PROVIDER = "paper-crop"


def load_manifest():
    raw = json.load(io.open(MANIFEST, encoding="utf8"))
    entries = raw if isinstance(raw, list) else raw.get("entries", [])
    return raw, entries


def save_manifest(raw, entries):
    out = entries if isinstance(raw, list) else {**raw, "entries": entries}
    with io.open(MANIFEST, "w", encoding="utf8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write("\n")


def sha256_file(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def parse_box(text, sw, sh):
    parts = [int(round(float(v))) for v in text.split(",")]
    if len(parts) != 4:
        raise SystemExit("--box must be x,y,w,h")
    x, y, w, h = parts
    if w <= 0 or h <= 0:
        raise SystemExit("--box width/height must be positive")
    if x < 0 or y < 0 or x + w > sw or y + h > sh:
        raise SystemExit(f"--box {x},{y},{w},{h} falls outside the source image ({sw}x{sh})")
    return x, y, w, h


def cmd_add(args):
    if not os.path.isfile(args.src):
        raise SystemExit(f"source image not found: {args.src}")
    im = Image.open(args.src)
    sw, sh = im.size
    x, y, w, h = parse_box(args.box, sw, sh)
    crop = im.convert("RGB").crop((x, y, x + w, y + h))
    if args.max_width and w > args.max_width:
        nw = args.max_width
        nh = max(1, round(h * nw / w))
        crop = crop.resize((nw, nh), Image.LANCZOS)
    buf = io.BytesIO()
    crop.save(buf, format="PNG", optimize=True)
    data = buf.getvalue()
    sha = hashlib.sha256(data).hexdigest()
    dst = os.path.join(CACHE, sha + ".png")
    with open(dst, "wb") as f:
        f.write(data)

    raw, entries = load_manifest()
    arxiv = args.arxiv or ""
    paper = args.paper or ""
    figure = args.figure or ""
    tags = [t.strip() for t in (args.tags or "").split(",") if t.strip()]
    source_url = args.source_url or (f"https://arxiv.org/abs/{arxiv}" if arxiv else None)
    if not source_url:
        raise SystemExit("either --arxiv or --source-url is required")
    license_name = args.license or (f"paper figure crop (arXiv {arxiv})" if arxiv else "paper figure crop")
    credit = args.credit or ("Crop from " + " ".join(v for v in [f"arXiv {arxiv}".strip(), figure] if v))
    rec = {
        "id": args.id,
        "semantic": args.semantic,
        "provider": PROVIDER,
        "query_or_prompt": f"crop:{'arXiv ' + arxiv if arxiv else source_url} {figure} @ ({x},{y},{w},{h}) — {args.note or args.id}".strip(),
        "source_url": source_url,
        "seed": None,
        "license": license_name,
        "width": crop.size[0],
        "height": crop.size[1],
        "sha256": sha,
        "is_synthetic": False,
        "is_crop": True,
        "file": "assets/cache/" + sha + ".png",
        "tags": tags,
        "author": args.author or "paper authors (figure crop)",
        "credit": credit,
        "crop": {
            "source_file": os.path.basename(args.src),
            "source_sha256": sha256_file(args.src),
            "source_width": sw,
            "source_height": sh,
            "box": [x, y, w, h],
            "scale": round(crop.size[0] / w, 4),
        },
        "paper": {"title": paper, "arxiv": arxiv, "figure": figure},
        "note": args.note or "",
    }
    entries = [e for e in entries if e.get("id") != args.id]
    entries.append(rec)
    save_manifest(raw, entries)
    print(json.dumps({k: rec[k] for k in ("id", "sha256", "width", "height", "semantic", "credit")}, ensure_ascii=False))


def cmd_list(args):
    _, entries = load_manifest()
    crops = [e for e in entries if e.get("provider") == PROVIDER]
    if args.json:
        print(json.dumps(crops, ensure_ascii=False, indent=1))
        return
    for e in crops:
        c = e.get("crop", {})
        print(f"{e['id']:<28} {e['semantic']:<13} {e['width']}x{e['height']:<4} {e['sha256'][:12]}  {c.get('source_file')} @ {c.get('box')}  {e.get('credit')}")
    print(f"{len(crops)} crops")


def cmd_check(args):
    _, entries = load_manifest()
    errs = []
    for e in entries:
        if e.get("provider") != PROVIDER:
            continue
        path = os.path.join(ROOT, e.get("file", ""))
        if not os.path.isfile(path):
            errs.append(f"{e['id']}: cache file missing")
            continue
        if sha256_file(path) != e.get("sha256"):
            errs.append(f"{e['id']}: sha256 mismatch")
        im = Image.open(path)
        if im.size != (e["width"], e["height"]):
            errs.append(f"{e['id']}: dimensions {im.size} != manifest {e['width']}x{e['height']}")
        for field in ("source_url", "license", "credit", "tags", "crop"):
            if not e.get(field):
                errs.append(f"{e['id']}: missing {field}")
        box = (e.get("crop") or {}).get("box") or []
        if len(box) != 4:
            errs.append(f"{e['id']}: crop.box must be [x,y,w,h]")
        elif e.get("crop", {}).get("scale", 1) > 1.0001:
            errs.append(f"{e['id']}: crop was upscaled (scale {e['crop']['scale']}) — crops must stay 1:1 or downscaled")
        if not e.get("paper", {}).get("arxiv") and "arxiv.org" not in str(e.get("source_url")):
            errs.append(f"{e['id']}: provenance needs an arXiv id or source_url")
    if errs:
        print("crop check FAILED")
        for x in errs:
            print("  -", x)
        raise SystemExit(1)
    print(f"crop check ok ({sum(1 for e in entries if e.get('provider') == PROVIDER)} crops)")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("add")
    a.add_argument("--src", required=True)
    a.add_argument("--box", required=True, help="x,y,w,h in source pixels")
    a.add_argument("--id", required=True)
    a.add_argument("--semantic", required=True, choices=["photo_sample", "teaser_sample", "data_bitmap", "icon", "logo", "illustration"])
    a.add_argument("--tags", default="")
    a.add_argument("--arxiv", default="")
    a.add_argument("--paper", default="")
    a.add_argument("--figure", default="")
    a.add_argument("--note", default="")
    a.add_argument("--license", default="")
    a.add_argument("--author", default="")
    a.add_argument("--credit", default="")
    a.add_argument("--source-url", default="")
    a.add_argument("--max-width", type=int, default=0, help="downscale so the crop is at most this wide (never upscales)")
    a.set_defaults(func=cmd_add)
    l = sub.add_parser("list")
    l.add_argument("--json", action="store_true")
    l.set_defaults(func=cmd_list)
    c = sub.add_parser("check")
    c.set_defaults(func=cmd_check)
    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8")
    main()
