#!/usr/bin/env node
// Pixel-level hold-out comparison: compile every example with the current engine and
// with the baseline engine, then measure the rendered difference per example.
// This is the check that tells whether an engine change generalises beyond the
// figure it was tuned on.
//
// Usage: node scripts/holdout_parity.mjs --baseline <baseline semagram.html>
//        [--out output/holdout_parity] [--min-delta 0.5]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs, which, rawRgba, imageSize } from "../skills/semagram-figure/scripts/_lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opts = parseArgs(process.argv.slice(2));
const baselineHtml = path.resolve(opts.baseline || "");
if (!opts.baseline) throw new Error("Usage: holdout_parity.mjs --baseline <baseline semagram.html> [--out output/holdout_parity] [--min-delta 0.5]");
if (!fs.existsSync(baselineHtml)) throw new Error("--baseline file not found: " + baselineHtml);
const outDir = path.resolve(opts.out || path.join(root, "output/holdout_parity"));
fs.mkdirSync(outDir, { recursive: true });
const minDelta = Number(opts["min-delta"] || 0.5);

const { loadEngine } = await import(pathToFileURL(path.join(root, "bin/semagram.mjs")).href);
const { run, chromePath } = await import(pathToFileURL(path.join(root, "skills/semagram-figure/scripts/_lib.mjs")).href);

// Render one SVG file to PNG with headless Chrome, so each engine variant is
// rendered from its own SVG instead of both going through the current engine.
function renderSvg(svgFile, pngFile, w, h) {
  const chrome = chromePath();
  if (!chrome) return false;
  const r = run(chrome, [
    "--headless", "--disable-gpu", "--no-first-run", "--hide-scrollbars",
    `--user-data-dir=${path.join(outDir, "_profile")}`,
    "--force-device-scale-factor=1",
    `--window-size=${w},${h}`,
    `--screenshot=${pngFile}`,
    pathToFileURL(svgFile).href,
  ], { encoding: "utf8" });
  return r.status === 0 && fs.existsSync(pngFile);
}

const current = loadEngine();
const baseline = loadEngine(baselineHtml);
const chrome = process.env.CHROME_PATH;

const examples = fs.readdirSync(path.join(root, "examples")).filter(f => f.endsWith(".sema")).sort();
const rows = [];
for (const file of examples) {
  const src = path.join(root, "examples", file);
  const dsl = fs.readFileSync(src, "utf8");
  const dir = path.join(outDir, file.replace(/\.sema$/, ""));
  fs.mkdirSync(dir, { recursive: true });
  const cur = current.compile(dsl);
  const base = baseline.compile(dsl);
  const curSvg = path.join(dir, "current.svg"), baseSvg = path.join(dir, "baseline.svg");
  fs.writeFileSync(curSvg, cur.svg); fs.writeFileSync(baseSvg, base.svg);
  const curPng = path.join(dir, "current.png"), basePng = path.join(dir, "baseline.png");
  let mae = null, changed = null;
  try {
    const ffmpeg = which("ffmpeg");
    const size = imageSize(curSvg, ffmpeg);
    if (!renderSvg(curSvg, curPng, size.w, size.h)) throw new Error("current render failed");
    if (!renderSvg(baseSvg, basePng, size.w, size.h)) throw new Error("baseline render failed");
    const W = size.w, H = size.h;
    const A = rawRgba(ffmpeg, curPng, W, H, false), B = rawRgba(ffmpeg, basePng, W, H, false);
    let sum = 0, diff = 0;
    for (let i = 0; i < A.length; i += 4) {
      const d = (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3;
      sum += d; if (d > 8) diff++;
    }
    mae = sum / (A.length / 4);
    changed = diff / (A.length / 4);
  } catch (e) {
    rows.push({ id: file.replace(/\.sema$/, ""), error: String(e.message) });
    continue;
  }
  rows.push({
    id: file.replace(/\.sema$/, ""),
    mae: Number(mae.toFixed(4)),
    changedShare: Number((changed * 100).toFixed(3)),
    svgChanged: cur.svg !== base.svg,
    svgLengthDelta: cur.svg.length - base.svg.length,
  });
}
const affected = rows.filter(r => r.mae !== null && r.mae >= minDelta);
const report = {
  scope: "Hold-out pixel comparison between the current engine and the baseline engine over every example. Measures engine-change reach, not reference fidelity.",
  baseline: path.basename(baselineHtml),
  examples: rows.length,
  changed: affected.length,
  unchanged: rows.length - affected.length,
  minDelta,
  cases: rows,
};
fs.writeFileSync(path.join(outDir, "parity.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ examples: rows.length, changed: affected.length, top: affected.sort((a, b) => b.mae - a.mae).slice(0, 8).map(r => [r.id, r.mae, r.changedShare]) }, null, 2));
