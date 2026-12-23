#!/usr/bin/env node
// Break a candidate/original gap into what a re-drawing can actually fix: ink the candidate is
// missing, ink it adds, tone inside ink, background tone, and fine-grained shade error. A case that
// fails on missing ink needs content; a case that fails on tone needs colour; the two are different
// jobs and a single meanAbs number hides which one you have.
//
// Usage: node scripts/residual_decompose.mjs [--cases A03,S01] [--out dir] [--json] [--map]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs, which, imageSize, rawRgba } from "../skills/semagram-figure/scripts/_lib.mjs";
import { loadElements } from "../skills/semagram-figure/scripts/_elements.mjs";
import { mapHotspots } from "../skills/semagram-figure/scripts/review.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opts = parseArgs(process.argv.slice(2));
const ffmpeg = which("ffmpeg");
if (!ffmpeg) throw new Error("ffmpeg required");
const cases = String(opts.cases || "A01,A03,C01,F01,HD08,S01,T03").split(",").map(s => s.trim());
const work = path.resolve(opts.out || fs.mkdtempSync(path.join(os.tmpdir(), "semagram-residual-")));
fs.mkdirSync(work, { recursive: true });

const originals = path.join(root, "benchmark", "originals");
const manifest = path.join(originals, "manifest.json");
if (!fs.existsSync(manifest)) throw new Error("benchmark/originals missing — run `npm run gallery:originals` first");
const entries = Object.fromEntries((JSON.parse(fs.readFileSync(manifest, "utf8")).cases || []).map(c => [c.id, c]));

function render(scene, scale) {
  const dir = path.join(work, path.basename(scene, ".scene.json"));
  fs.mkdirSync(dir, { recursive: true });
  const png = path.join(dir, "cand.png");
  const r = spawnSync(process.execPath, [path.join(root, "skills", "semagram-figure", "scripts", "compile.mjs"),
    scene, "-o", path.join(dir, "cand.svg"), "--png", png, "--raster", "--scale", String(scale)], { encoding: "utf8", timeout: 180000 });
  return fs.existsSync(png) ? { png } : { error: String(r.stdout || r.stderr || "").slice(-200) };
}

// Same fit as review.mjs: aspect preserved, centred on white, so the numbers stay comparable.
function fitTo(png, refSize) {
  const cs = imageSize(png, ffmpeg);
  if (cs.w === refSize.w && cs.h === refSize.h) return png;
  const scale = Math.min(refSize.w / cs.w, refSize.h / cs.h);
  const fw = Math.max(1, Math.round(cs.w * scale)), fh = Math.max(1, Math.round(cs.h * scale));
  const dx = Math.round((refSize.w - fw) / 2), dy = Math.round((refSize.h - fh) / 2);
  const out = path.join(path.dirname(png), "fitted.png");
  const r = spawnSync(ffmpeg, ["-y", "-v", "error", "-i", png, "-vf",
    `scale=${fw}:${fh}:flags=lanczos,pad=${refSize.w}:${refSize.h}:${dx}:${dy}:color=white`, "-frames:v", "1", out], { encoding: "utf8" });
  if (r.status !== 0) throw new Error("ffmpeg fit failed: " + String(r.stderr || "").slice(0, 200));
  return out;
}

const INK = 215, WHITE = 235, TONE = 25, BG_TONE = 12;
const results = [];
for (const id of cases) {
  const entry = entries[id];
  const original = entry?.image_file && path.join(originals, entry.image_file);
  const scene = path.join(root, "benchmark", "candidates", `${id}.scene.json`);
  if (!original || !fs.existsSync(original)) { results.push({ id, skipped: "no original" }); continue; }
  if (!fs.existsSync(scene)) { results.push({ id, skipped: "no candidate" }); continue; }
  // Render at the original's pixel density: a vector replica compares fairly at print density.
  const refSize = imageSize(original, ffmpeg);
  const canvasW = Number(JSON.parse(fs.readFileSync(scene, "utf8")).canvas?.width) || 0;
  const scale = canvasW ? Math.min(4, Math.max(1, Math.round(refSize.w / canvasW))) : 1;
  const cand = render(scene, scale);
  if (cand.error) { results.push({ id, skipped: cand.error }); continue; }
  const rsz = refSize;
  const W = rsz.w, H = rsz.h;
  const A = rawRgba(ffmpeg, original, W, H, false);
  const B = rawRgba(ffmpeg, fitTo(cand.png, rsz), W, H, false);
  const buckets = { missingInk: 0, extraInk: 0, toneInInk: 0, backgroundTone: 0, shade: 0 };
  const cells = new Map();
  const grid = 32;
  let sum = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const px = buf => buf[i + 3] < 128 ? 255 : buf[i], py = buf => buf[i + 3] < 128 ? 255 : buf[i + 1], pz = buf => buf[i + 3] < 128 ? 255 : buf[i + 2];
    const ar = px(A), ag = py(A), ab = pz(A), br = px(B), bg = py(B), bb = pz(B);
    const d = (Math.abs(ar - br) + Math.abs(ag - bg) + Math.abs(ab - bb)) / 3;
    sum += d;
    const la = 0.299 * ar + 0.587 * ag + 0.114 * ab, lb = 0.299 * br + 0.587 * bg + 0.114 * bb;
    const ia = la < INK, ib = lb < INK;
    let cls;
    if (ia && !ib) cls = lb > WHITE ? "missingInk" : "toneInInk";
    else if (ib && !ia) cls = la > WHITE ? "extraInk" : "toneInInk";
    else if (ia && ib) cls = d > TONE ? "toneInInk" : "shade";
    else cls = d > BG_TONE ? "backgroundTone" : "shade";
    buckets[cls] += d;
    if (d > TONE) {
      const key = `${Math.floor(x / grid) * grid},${Math.floor(y / grid) * grid}`;
      const c = cells.get(key) || { x: Math.floor(x / grid) * grid, y: Math.floor(y / grid) * grid, sum: 0, n: 0, largest: cls, largestSum: 0, by: {} };
      c.sum += d; c.n++;
      c.by[cls] = (c.by[cls] || 0) + d;
      if (c.by[cls] > c.largestSum) { c.largest = cls; c.largestSum = c.by[cls]; }
      cells.set(key, c);
    }
  }
  const meanAbs = sum / (W * H);
  const share = k => Number((buckets[k] / sum * 100).toFixed(1));
  const hotspots = [...cells.values()].sort((a, b) => b.sum - a.sum).slice(0, 6)
    .map(c => ({ x: c.x, y: c.y, kind: c.largest, mass: Number(c.sum.toFixed(0)), px: c.n, mix: Object.fromEntries(Object.entries(c.by).map(([k, v]) => [k, Number((v / c.sum * 100).toFixed(0))])) }));
  const rec = { id, meanAbs: Number(meanAbs.toFixed(2)), scale, size: { w: W, h: H },
    share: Object.fromEntries(Object.keys(buckets).map(k => [k, share(k)])), hotspots };
  if (opts.map) {
    const { elements } = await loadElements(scene, root);
    rec.hotspots = mapHotspots(hotspots.map(h => ({ x: h.x, y: h.y })), elements, grid)
      .map((h, i) => ({ ...hotspots[i], near: h.near.map(n => n.id || n.label || n.type) }));
  }
  results.push(rec);
}

const report = {
  scope: "Candidate vs gallery original, in the reference frame: which kind of error carries the gap.",
  classes: {
    missingInk: "reference ink with no candidate ink — content the replica never drew",
    extraInk: "candidate ink the reference does not have",
    toneInInk: "both inked, colour or darkness wrong",
    backgroundTone: "no ink on either side, fill colour wrong",
    shade: "small shade differences under the noise floor",
  },
  cases: results,
};
fs.writeFileSync(path.join(work, "residual.json"), JSON.stringify(report, null, 1));
if (opts.json) console.log(JSON.stringify(report));
else {
  for (const r of results) {
    if (r.skipped) { console.log(`skip ${r.id}: ${r.skipped}`); continue; }
    const s = r.share;
    console.log(`${r.id}  meanAbs ${r.meanAbs}  missing ${s.missingInk}%  extra ${s.extraInk}%  inkTone ${s.toneInInk}%  bgTone ${s.backgroundTone}%  shade ${s.shade}%`);
    for (const h of r.hotspots.slice(0, 3)) {
      console.log(`  (${h.x},${h.y}) ${h.kind} ${h.mass}${h.near?.length ? " -> " + h.near.join(",") : ""}`);
    }
  }
  console.log(`  artifacts: ${work}`);
}
