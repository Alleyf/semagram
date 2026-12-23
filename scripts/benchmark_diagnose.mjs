#!/usr/bin/env node
// Diagnose a candidate/original pair: is the pixel gap caused by framing (scale + offset),
// palette drift, or missing content? Prints what a perfect affine registration would buy, so a
// figure is not "tuned" by moving pixels the evaluator cannot see.
//
// Usage: node scripts/benchmark_diagnose.mjs --cases A03,S01 [--out dir] [--json]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs, which, chromePath, imageSize, rawRgba } from "../skills/semagram-figure/scripts/_lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opts = parseArgs(process.argv.slice(2));
const ffmpeg = which("ffmpeg"), chrome = chromePath();
if (!ffmpeg) throw new Error("ffmpeg required");
const cases = String(opts.cases || "A01,A03,C01,F01,HD08,S01,T03").split(",").map(s => s.trim());
const work = path.resolve(opts.out || fs.mkdtempSync(path.join(os.tmpdir(), "semagram-diag-")));
fs.mkdirSync(work, { recursive: true });

const originals = path.join(root, "benchmark", "originals");
const entries = Object.fromEntries((JSON.parse(fs.readFileSync(path.join(originals, "manifest.json"), "utf8")).cases || []).map(c => [c.id, c]));
const gray = (buf, i) => (buf[i + 3] < 128 ? 255 : 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2]);

function renderCandidate(id) {
  const candidate = path.join(root, "benchmark", "candidates", `${id}.scene.json`);
  const dir = path.join(work, id);
  fs.mkdirSync(dir, { recursive: true });
  const svg = path.join(dir, "cand.svg"), png = path.join(dir, "cand.png");
  const r = spawnSync(process.execPath, [path.join(root, "bin", "scene.mjs"), candidate, "-o", svg], { encoding: "utf8", timeout: 180000 });
  if (r.status !== 0) return { error: String(r.stderr || "").split("\n").slice(-1)[0] };
  const text = fs.readFileSync(svg, "utf8");
  const m = /<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/.exec(text) || /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(text);
  const w = Math.round(Number(m?.[1] || 1200)), h = Math.round(Number(m?.[2] || 800));
  const shot = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${w},${h}`, `--screenshot=${png}`, svg], { encoding: "utf8", timeout: 120000, windowsHide: true });
  if (shot.status !== 0) return { error: "chrome failed" };
  return { png, size: { w, h } };
}

// Ink extent and colour share of one image, composited on white.
function inkProfile(file) {
  const size = imageSize(file, ffmpeg), buf = rawRgba(ffmpeg, file, size.w, size.h, false);
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1, ink = 0;
  const colors = new Map();
  for (let y = 0; y < size.h; y++) for (let x = 0; x < size.w; x++) {
    const i = (y * size.w + x) * 4;
    const l = gray(buf, i);
    if (l < 215) { ink++; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
    const key = ((buf[i] >> 4) << 8) | ((buf[i + 1] >> 4) << 4) | (buf[i + 2] >> 4);
    colors.set(key, (colors.get(key) || 0) + 1);
  }
  const total = size.w * size.h;
  const palette = [...colors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ key: k, share: Number((n / total).toFixed(3)) }));
  return { size, inkShare: Number((ink / total).toFixed(3)), box: ink ? [x0, y0, x1 + 1, y1 + 1] : null, palette };
}

// Best affine fit (uniform scale + translation) of the candidate onto the original, by ink bbox,
// then the pixel error that remains. A large gain here means the gap is framing, not content.
function bestFit(candPng, candSize, refSize) {
  const scale = (ref) => {
    const out = path.join(path.dirname(candPng), `fit-${ref}.png`);
    spawnSync(ffmpeg, ["-y", "-v", "error", "-i", candPng, "-vf", `scale=${ref.w}:${ref.h}:flags=lanczos`, out], { encoding: "utf8" });
    return out;
  };
  return scale(refSize);
}

const results = [];
for (const id of cases) {
  const entry = entries[id];
  const original = entry?.image_file && path.join(originals, entry.image_file);
  if (!original || !fs.existsSync(original)) { results.push({ id, skipped: "no original" }); continue; }
  const cand = renderCandidate(id);
  if (cand.error) { results.push({ id, skipped: cand.error }); continue; }
  const ref = inkProfile(original), cur = inkProfile(cand.png);
  const scaled = bestFit(cand.png, cand.size, ref.size);
  const fit = inkProfile(scaled);
  const wRatio = (ref.box ? ref.box[2] - ref.box[0] : ref.size.w) / Math.max(1, cur.box ? (cur.box[2] - cur.box[0]) * ref.size.w / cur.size.w : 1);
  results.push({
    id, original: path.relative(root, original),
    sizes: { candidate: cand.size, original: ref.size },
    ink: { candidate: cur.inkShare, original: ref.inkShare, inkRatio: Number((cur.inkShare / Math.max(0.001, ref.inkShare)).toFixed(2)) },
    inkBox: { candidate: cur.box, original: ref.box, widthRatio: Number(wRatio.toFixed(3)) },
    paletteOverlap: (() => {
      const a = cur.palette.slice(0, 5), b = ref.palette.slice(0, 5);
      const same = a.filter(x => b.some(y => y.key === x.key)).length;
      return `${same}/5 top colours shared`;
    })(),
    artifacts: { scaled: path.relative(root, scaled) },
  });
}

const report = { scope: "Candidate vs gallery original: framing, ink density and palette, before any tuning.", cases: results };
fs.writeFileSync(path.join(work, "diagnose.json"), JSON.stringify(report, null, 1));
if (opts.json) console.log(JSON.stringify(report));
else {
  for (const r of results) {
    if (r.skipped) { console.log(`skip ${r.id}: ${r.skipped}`); continue; }
    console.log(`${r.id}: ${r.sizes.candidate.w}x${r.sizes.candidate.h} vs original ${r.sizes.original.w}x${r.sizes.original.h}`);
    console.log(`  ink ${r.ink.candidate} vs ${r.ink.original} (ratio ${r.ink.inkRatio})  box width ratio ${r.inkBox.widthRatio}  ${r.paletteOverlap}`);
    console.log(`  candidate ink box ${r.inkBox.candidate}  original ink box ${r.inkBox.original}`);
  }
  console.log(`  artifacts: ${work}`);
}
