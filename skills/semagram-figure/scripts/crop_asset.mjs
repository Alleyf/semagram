#!/usr/bin/env node
// Crop a photographic region out of the reference image and emit a ready-to-paste `asset` line.
// Photos stay embedded bitmaps (never mosaicked into colour grids): the crop is written next to the
// candidate and referenced with a relative src=, which the CLI/verify inline as a data URI.
// Usage: node crop_asset.mjs --ref ref.jpg --box x,y,w,h --out assets/photo1.jpg [--id photo1]
//        [--format jpeg|png] [--quality 3] [--max 0] [--clip round|circle] [--rx 8] [--fit cover|meet]
//        [--sema candidate.sema] [--json]
import fs from "node:fs";
import path from "node:path";
import { which, run, parseArgs, ensureDir, imageSize } from "./_lib.mjs";

export function cropAsset(opts) {
  const ref = path.resolve(String(opts.ref || ""));
  if (!opts.ref || !fs.existsSync(ref)) throw new Error("--ref image not found: " + (opts.ref || "(missing)"));
  const box = String(opts.box || "").split(",").map(Number);
  if (box.length !== 4 || box.some(v => !Number.isFinite(v)) || box[2] < 1 || box[3] < 1) throw new Error("--box expects x,y,w,h");
  const out = path.resolve(String(opts.out || ""));
  if (!opts.out) throw new Error("--out is required (the cropped image lives next to the candidate)");
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) throw new Error("ffmpeg not found in PATH (required for crop_asset; run doctor.mjs)");
  const full = imageSize(ref, ffmpeg);
  const x = Math.max(0, Math.round(box[0])), y = Math.max(0, Math.round(box[1]));
  const w = Math.min(Math.round(box[2]), full.w - x), h = Math.min(Math.round(box[3]), full.h - y);
  if (w < 1 || h < 1) throw new Error(`--box ${box.join(",")} falls outside the ${full.w}x${full.h} reference`);
  const fmt = String(opts.format || (/\.jpe?g$/i.test(out) ? "jpeg" : "png")).toLowerCase();
  const max = Math.max(0, Number(opts.max || 0));
  const up = Math.max(1, Number(opts.scale || 1));
  const vf = [`format=rgb24`, `crop=${w}:${h}:${x}:${y}:exact=1`];
  if (up > 1) vf.push(`scale=${Math.round(w * up)}:${Math.round(h * up)}:flags=lanczos`);
  else if (max && Math.max(w, h) > max) vf.push(`scale=${Math.round(w * max / Math.max(w, h))}:${Math.round(h * max / Math.max(w, h))}:flags=lanczos`);
  ensureDir(path.dirname(out));
  const args = ["-y", "-v", "error", "-i", ref, "-vf", vf.join(","), "-frames:v", "1"];
  if (fmt === "jpeg" || fmt === "jpg") args.push("-q:v", String(Math.max(1, Math.min(31, Number(opts.quality || 3)))));
  args.push(out);
  const r = run(ffmpeg, args);
  if (r.status !== 0) throw new Error("ffmpeg crop failed: " + String(r.stderr || "").slice(0, 200));
  const id = String(opts.id || path.basename(out).replace(/\.[^.]+$/, ""));
  const semaDir = opts.sema ? path.dirname(path.resolve(String(opts.sema))) : path.dirname(out);
  let src = path.relative(semaDir, out).split(path.sep).join("/");
  if (!src.startsWith(".") && !src.startsWith("/")) src = "./" + src;
  const attrs = [`id=${id}`, `x=${x}`, `y=${y}`, `w=${w}`, `h=${h}`, `src="${src}"`];
  if (opts.fit) attrs.push(`fit=${opts.fit}`);
  if (opts.clip) attrs.push(`clip=${opts.clip}`);
  if (opts.rx !== undefined) attrs.push(`rx=${opts.rx}`);
  const line = `asset ${attrs.join(" ")}`;
  if (opts.sema) fs.appendFileSync(path.resolve(String(opts.sema)), "\n" + line + "\n", "utf8");
  return { line, out, box: [x, y, w, h], src, bytes: fs.statSync(out).size };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const res = cropAsset(opts);
    if (opts.json) console.log(JSON.stringify(res));
    else console.log(res.line);
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
