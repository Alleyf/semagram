#!/usr/bin/env node
// A/B two engine checkouts on the same benchmark candidates, each measured against the gallery
// original of that paper. Answers one question with numbers: did the recent engine work actually
// bring a replica closer to the original, case by case?
//
// Usage: node scripts/benchmark_ab.mjs --a <rootA> --b <rootB> [--cases F01,HD05] [--out dir] [--json]
// Candidates come from this repository for both arms, so only the engine differs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs, which, chromePath, imageSize } from "../skills/semagram-figure/scripts/_lib.mjs";
import { reviewImages } from "../skills/semagram-figure/scripts/review.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opts = parseArgs(process.argv.slice(2));
if (!opts.a || !opts.b) throw new Error("usage: benchmark_ab.mjs --a <rootA> --b <rootB> [--cases ids] [--out dir] [--json]");
const armA = path.resolve(opts.a), armB = path.resolve(opts.b);
const work = path.resolve(opts.out || fs.mkdtempSync(path.join(os.tmpdir(), "semagram-ab-")));
fs.mkdirSync(work, { recursive: true });

const originals = path.join(root, "benchmark", "originals");
const origManifest = path.join(originals, "manifest.json");
if (!fs.existsSync(origManifest)) throw new Error("benchmark/originals missing — run `npm run gallery:originals` first");
const entries = Object.fromEntries((JSON.parse(fs.readFileSync(origManifest, "utf8")).cases || []).map(c => [c.id, c]));
const candidates = fs.readdirSync(path.join(root, "benchmark", "candidates"))
  .filter(f => f.endsWith(".scene.json")).map(f => f.replace(/\.scene\.json$/, "")).sort();
const wanted = opts.cases ? String(opts.cases).split(",").map(s => s.trim()) : candidates;

const chrome = chromePath();
if (!chrome) throw new Error("Chrome/Edge not found; set CHROME_PATH");

// Render one candidate with one engine checkout, at the candidate's own canvas size.
function render(arm, id, dir) {
  const candidate = path.join(root, "benchmark", "candidates", `${id}.scene.json`);
  const svg = path.join(dir, `${id}.svg`), png = path.join(dir, `${id}.png`);
  fs.mkdirSync(dir, { recursive: true });
  const r = spawnSync(process.execPath, [path.join(arm, "bin", "scene.mjs"), candidate, "-o", svg], { cwd: arm, encoding: "utf8", timeout: 180000 });
  if (r.status !== 0 || !fs.existsSync(svg)) return { error: String(r.stderr || r.stdout || "").trim().split("\n").slice(-2).join(" ").slice(0, 200) };
  const text = fs.readFileSync(svg, "utf8");
  const m = /<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/.exec(text) || /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(text);
  const w = Math.max(1, Math.round(Number(m?.[1] || 1200))), h = Math.max(1, Math.round(Number(m?.[2] || 600)));
  const shot = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    "--force-device-scale-factor=1", `--window-size=${w},${h}`, `--screenshot=${png}`, svg], { encoding: "utf8", timeout: 120000, windowsHide: true });
  if (shot.status !== 0 || !fs.existsSync(png)) return { error: "Chrome render failed" };
  return { png, svg, size: { w, h }, sha: fs.readFileSync(svg).length };
}

const cases = [];
for (const id of wanted) {
  const entry = entries[id];
  const original = entry?.image_file && path.join(originals, entry.image_file);
  const row = { id, original: original && fs.existsSync(original) ? path.relative(root, original) : null };
  if (!entry || !row.original) { row.skipped = "no original"; cases.push(row); continue; }
  const a = render(armA, id, path.join(work, "a"));
  const b = render(armB, id, path.join(work, "b"));
  if (a.error || b.error) { row.skipped = `render failed: A=${a.error || "ok"} B=${b.error || "ok"}`; cases.push(row); continue; }
  const [ra, rb] = [await reviewImages({ ref: original, cand: a.png }), await reviewImages({ ref: original, cand: b.png })];
  row.A = { meanAbs: ra.meanAbs, inkIoU: ra.inkIoU, gate: ra.pass };
  row.B = { meanAbs: rb.meanAbs, inkIoU: rb.inkIoU, gate: rb.pass };
  row.delta = { meanAbs: Number((rb.meanAbs - ra.meanAbs).toFixed(2)), inkIoU: Number((rb.inkIoU - ra.inkIoU).toFixed(3)) };
  row.identicalSvg = fs.readFileSync(a.svg).equals(fs.readFileSync(b.svg));
  cases.push(row);
}

const ran = cases.filter(c => c.A && c.B);
const summary = {
  engineA: path.relative(root, armA).split(String.fromCharCode(92)).join("/"),
  engineB: path.relative(root, armB).split(String.fromCharCode(92)).join("/"),
  cases: cases.length, measured: ran.length, skipped: cases.filter(c => c.skipped).length,
  meanAbs: { A: Number((ran.reduce((s, c) => s + c.A.meanAbs, 0) / Math.max(1, ran.length)).toFixed(2)), B: Number((ran.reduce((s, c) => s + c.B.meanAbs, 0) / Math.max(1, ran.length)).toFixed(2)) },
  gatePass: { A: ran.filter(c => c.A.gate).length, B: ran.filter(c => c.B.gate).length },
  improved: ran.filter(c => c.delta.meanAbs < -0.01).length,
  regressed: ran.filter(c => c.delta.meanAbs > 0.01).length,
  byteIdenticalSvg: ran.filter(c => c.identicalSvg).length,
};
const report = {
  kind: "semagram-benchmark-ab/1",
  question: "Does engine B restore the original better than engine A on benchmark candidates?",
  material: "benchmark/candidates/<id>.scene.json rendered by each engine, compared to benchmark/originals/<id>.* (gallery originals, fetched locally).",
  summary, cases, artifacts: work,
};
fs.writeFileSync(path.join(work, "ab.json"), JSON.stringify(report, null, 1));
if (opts.json) console.log(JSON.stringify(report));
else {
  console.log(`A/B ${summary.measured} cases  meanAbs ${summary.meanAbs.A} -> ${summary.meanAbs.B}  improved ${summary.improved}, regressed ${summary.regressed}, gate ${summary.gatePass.A} -> ${summary.gatePass.B}, byte-identical SVG ${summary.byteIdenticalSvg}`);
  for (const c of cases) {
    if (c.skipped) { console.log(`  skip ${c.id}: ${c.skipped}`); continue; }
    const d = c.delta.meanAbs;
    console.log(`  ${d < -0.01 ? "^" : d > 0.01 ? "v" : "="} ${c.id}: ${c.A.meanAbs} -> ${c.B.meanAbs} (${d > 0 ? "+" : ""}${d})  IoU ${c.A.inkIoU} -> ${c.B.inkIoU}  gate ${c.A.gate ? "pass" : "fail"} -> ${c.B.gate ? "pass" : "fail"}${c.identicalSvg ? "  [svg identical]" : ""}`);
  }
  console.log(`  report: ${path.join(work, "ab.json")}`);
}
