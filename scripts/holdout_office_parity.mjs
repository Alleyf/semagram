#!/usr/bin/env node
// Office hold-out comparison: for every example, render the PPTX produced by the
// current engine and by a baseline engine in PowerPoint, then measure the difference
// against the SVG render. This answers whether an export-layer change actually
// improves the PowerPoint output on figures that were not used for tuning.
//
// Usage: node scripts/holdout_office_parity.mjs --baseline <baseline semagram.html>
//        [--out output/holdout_office] [--limit 12]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs, which, rawRgba, imageSize, chromePath, run } from "../skills/semagram-figure/scripts/_lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opts = parseArgs(process.argv.slice(2));
const baselineHtml = path.resolve(opts.baseline || "");
if (!opts.baseline) throw new Error("Usage: holdout_office_parity.mjs --baseline <baseline semagram.html> [--out output/holdout_office] [--limit 12]");
if (!fs.existsSync(baselineHtml)) throw new Error("--baseline file not found: " + baselineHtml);
const outDir = path.resolve(opts.out || path.join(root, "output/holdout_office"));
fs.mkdirSync(outDir, { recursive: true });
const limit = Number(opts.limit || 12);

const { loadEngine } = await import(pathToFileURL(path.join(root, "bin/semagram.mjs")).href);
const current = loadEngine();
const baseline = loadEngine(baselineHtml);
const ffmpeg = which("ffmpeg");

let profileSeq = 0;
// Render an SVG file through the skill's own compile path, which is the variant that
// has been exercised in production runs. A private profile avoids profile locks.
function renderSvg(svgFile, pngFile, w, h) {
  const chrome = chromePath();
  if (!chrome) return false;
  const profile = path.join(outDir, `_profile_${process.pid}_${profileSeq++}`);
  // Chrome resolves --screenshot relative to its own working directory, so the
  // output path must be absolute.
  const r = run(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    `--user-data-dir=${profile}`, "--force-device-scale-factor=1",
    `--window-size=${w},${h}`, `--screenshot=${path.resolve(pngFile)}`, pathToFileURL(path.resolve(svgFile)).href],
    { encoding: "utf8", timeout: 60000 });
  if (r.status !== 0 || !fs.existsSync(pngFile)) {
    if (process.env.HOLDOUT_VERBOSE) {
      console.error(`render failed ${svgFile}: status=${r.status} err=${String(r.stderr).slice(0, 300)}`);
    }
    return false;
  }
  return true;
}

// Render the first slide of several PPTX files in one PowerPoint COM session.
// Starting PowerPoint per file costs tens of seconds, so the session is reused.
function renderOfficeBatch(jobs) {
  if (process.platform !== "win32") return [];
  const lines = jobs.map((j, i) => {
    const esc = j.pptx.replace(/'/g, "''");
    const out = j.png.replace(/'/g, "''");
    return `$p=$app.Presentations.Open('${esc}',$true,$false,$false);$p.Slides.Item(1).Export('${out}','PNG',${j.w},${j.h});$p.Close();`;
  }).join("");
  const ps = `$ErrorActionPreference='Stop';$app=New-Object -ComObject PowerPoint.Application;try{${lines}Write-Output 'OK'}catch{Write-Output ('FAIL:'+$_.Exception.Message)}finally{[void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)}`;
  const r = run("powershell", ["-NoProfile", "-NonInteractive", "-Command", ps], { encoding: "utf8", timeout: 300000 });
  const out = String(r.stdout || "").trim();
  return jobs.map(j => ({ ...j, ok: fs.existsSync(j.png) }));
}

// SVG is not a raster format, so ffprobe cannot size it. Read the width and height
// from the SVG header and fall back to the viewBox.
function svgSize(svgFile) {
  const head = fs.readFileSync(svgFile, "utf8").slice(0, 2000);
  const attr = /<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/.exec(head);
  if (attr) return { w: Math.round(Number(attr[1])), h: Math.round(Number(attr[2])) };
  const box = /viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"/.exec(head);
  if (box) return { w: Math.round(Number(box[1])), h: Math.round(Number(box[2])) };
  throw new Error("Cannot read SVG size: " + svgFile);
}

function meanAbs(aFile, bFile, W, H) {
  const A = rawRgba(ffmpeg, aFile, W, H, false), B = rawRgba(ffmpeg, bFile, W, H, false);
  let sum = 0;
  for (let i = 0; i < A.length; i += 4) {
    sum += (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3;
  }
  return sum / (A.length / 4);
}

const examples = fs.readdirSync(path.join(root, "examples")).filter(f => f.endsWith(".sema")).sort();
const rows = [];
const pending = [];
for (const file of examples.slice(0, limit)) {
  const id = file.replace(/\.sema$/, "");
  const dsl = fs.readFileSync(path.join(root, "examples", file), "utf8");
  const dir = path.join(outDir, id);
  fs.mkdirSync(dir, { recursive: true });
  const row = { id };
  try {
    const cur = await current.exportNativePptx(dsl, { theme: "original", font: "arial" });
    const base = await baseline.exportNativePptx(dsl, { theme: "original", font: "arial" });
    const curPptx = path.join(dir, "current.pptx"), basePptx = path.join(dir, "baseline.pptx");
    fs.writeFileSync(curPptx, Buffer.from(await cur.bytes.arrayBuffer()));
    fs.writeFileSync(basePptx, Buffer.from(await base.bytes.arrayBuffer()));
    const curSvg = path.join(dir, "current.svg"), baseSvg = path.join(dir, "baseline.svg");
    fs.writeFileSync(curSvg, current.compile(dsl).svg);
    fs.writeFileSync(baseSvg, baseline.compile(dsl).svg);
    const size = svgSize(curSvg);
    const W = size.w, H = size.h;
    const curPng = path.join(dir, "current.png"), basePng = path.join(dir, "baseline.png");
    if (!renderSvg(curSvg, curPng, W, H)) throw new Error("svg render failed");
    const curOffice = path.join(dir, "current.office.png"), baseOffice = path.join(dir, "baseline.office.png");
    // The baseline SVG has to be rendered here as well: Office export and SVG render
    // both need the files to exist before the batch step.
    if (!renderSvg(baseSvg, basePng, W, H)) throw new Error("baseline svg render failed");
    pending.push({ id, pptx: curPptx, png: curOffice, w: W, h: H, row, curPng, basePng, curOffice, baseOffice,
      curSvg, basePptx, baseSvg, W, H, dir });
  } catch (e) {
    row.error = String(e.message);
    row.stage = "prepare";
    rows.push(row);
  }
}
// One PowerPoint session for every file, then the SVG renders for the baseline side.
const officeJobs = [];
for (const p of pending) {
  officeJobs.push({ pptx: p.pptx, png: p.curOffice, w: p.W, h: p.H });
  officeJobs.push({ pptx: p.basePptx, png: p.baseOffice, w: p.W, h: p.H });
}
renderOfficeBatch(officeJobs);
for (const p of pending) {
  const row = p.row;
  try {
    if (!fs.existsSync(p.curOffice) || !fs.existsSync(p.baseOffice)) throw new Error("office render missing");
    if (!fs.existsSync(p.basePng)) throw new Error("baseline svg render missing");
    row.maeCur = Number(meanAbs(p.curOffice, p.curPng, p.W, p.H).toFixed(3));
    row.maeBase = Number(meanAbs(p.baseOffice, p.basePng, p.W, p.H).toFixed(3));
    row.delta = Number((row.maeCur - row.maeBase).toFixed(3));
    row.svgIdentical = fs.readFileSync(p.curSvg, "utf8") === fs.readFileSync(p.baseSvg, "utf8");
    delete row.error;
  } catch (e) {
    row.error = String(e.message);
    row.stage = "compare";
  }
  rows.push(row);
}
const valid = rows.filter(r => !r.error && r.delta !== undefined);
const improved = valid.filter(r => r.delta < -0.01).map(r => r.id);
const regressed = valid.filter(r => r.delta > 0.01).map(r => r.id);
const report = {
  scope: "Office hold-out: PowerPoint render versus SVG render, current engine against a baseline engine. Export-layer quality on untuned figures.",
  baseline: path.basename(baselineHtml),
  examples: rows.length, evaluated: valid.length,
  improved, regressed, unchanged: valid.length - improved.length - regressed.length,
  cases: rows,
};
fs.writeFileSync(path.join(outDir, "office_parity.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ evaluated: valid.length, improved, regressed,
  meanDelta: valid.length ? Number((valid.reduce((s, r) => s + r.delta, 0) / valid.length).toFixed(3)) : null,
  rows: valid.map(r => [r.id, r.maeBase, r.maeCur]) }, null, 2));
