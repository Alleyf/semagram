#!/usr/bin/env node
// A/B the native PPTX layer in PowerPoint: export the same candidate with two engine checkouts,
// render slide 1 through COM, and compare both renders to the paper original.
// SVG A/B cannot see export-layer work, so this is the arm that measures it.
//
// Usage: node scripts/benchmark_ab_office.mjs --a <rootA> --b <rootB> [--cases F01,HD05] [--out dir] [--json]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../skills/semagram-figure/scripts/_lib.mjs";
import { auditPptx } from "../skills/semagram-figure/scripts/pptx-audit.mjs";
import { reviewImages } from "../skills/semagram-figure/scripts/review.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opts = parseArgs(process.argv.slice(2));
if (!opts.a || !opts.b) throw new Error("usage: benchmark_ab_office.mjs --a <rootA> --b <rootB> [--cases ids] [--out dir] [--json]");
if (process.platform !== "win32") throw new Error("Office A/B needs Windows with PowerPoint installed");
const armA = path.resolve(opts.a), armB = path.resolve(opts.b);
const work = path.resolve(opts.out || fs.mkdtempSync(path.join(os.tmpdir(), "semagram-ab-office-")));
fs.mkdirSync(work, { recursive: true });

const originals = path.join(root, "benchmark", "originals");
const manifest = path.join(originals, "manifest.json");
if (!fs.existsSync(manifest)) throw new Error("benchmark/originals missing — run `npm run gallery:originals` first");
const entries = Object.fromEntries((JSON.parse(fs.readFileSync(manifest, "utf8")).cases || []).map(c => [c.id, c]));
const ids = opts.cases ? String(opts.cases).split(",").map(s => s.trim()) : ["HD02", "HD05", "HD12", "HD13", "HD15", "HD16", "HD17", "P01"];

function canvasOf(id) {
  const scene = JSON.parse(fs.readFileSync(path.join(root, "benchmark", "candidates", `${id}.scene.json`), "utf8"));
  return { w: Math.round(Number(scene.canvas?.width) || 0), h: Math.round(Number(scene.canvas?.height) || 0) };
}

// One arm: export the PPTX with that engine, open it in PowerPoint and render slide 1.
function office(arm, id, tag) {
  const candidate = path.join(root, "benchmark", "candidates", `${id}.scene.json`);
  // Two checkouts can share a basename (/one/semagram, /two/semagram); the arm tag keeps their
  // artifacts apart so B never overwrites A before A is reviewed.
  const dir = path.join(work, `${tag}-${id}`);
  fs.mkdirSync(dir, { recursive: true });
  const pptx = path.join(dir, `${id}.pptx`);
  fs.rmSync(pptx, { force: true });
  // Both arms must use the same Python runtime: the scene exporter needs the validation deps.
  const python = process.env.PYTHON_PATH || path.join(root, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  const env = { ...process.env, PYTHON_PATH: python };
  const r = spawnSync(process.execPath, [path.join(arm, "bin", "scene.mjs"), candidate, "-o", pptx], { cwd: arm, encoding: "utf8", timeout: 180000, env });
  if (r.status !== 0 || !fs.existsSync(pptx)) return { error: String(r.stderr || r.stdout || "").trim().split("\n").slice(-1)[0].slice(0, 160) };
  const canvas = canvasOf(id);
  const render = { file: path.join(dir, "office.png"), w: canvas.w || 1280, h: canvas.h || 720 };
  const audit = auditPptx({ file: pptx, render, open: true });
  if (!audit.powerpointOpen?.opened || !fs.existsSync(render.file)) return { error: "PowerPoint render failed: " + (audit.powerpointOpen?.error || "") };
  return { pptx, png: render.file, shapes: audit.shapes, equations: audit.equations, valid: audit.valid };
}

const cases = [];
for (const id of ids) {
  const entry = entries[id];
  const original = entry?.image_file && path.join(originals, entry.image_file);
  const row = { id, original: original && fs.existsSync(original) ? path.relative(root, original) : null };
  if (!row.original) { row.skipped = "no original"; cases.push(row); continue; }
  const a = office(armA, id, "a"), b = office(armB, id, "b");
  if (a.error || b.error) { row.skipped = `A=${a.error || "ok"} B=${b.error || "ok"}`; cases.push(row); continue; }
  const [ra, rb] = [await reviewImages({ ref: original, cand: a.png }), await reviewImages({ ref: original, cand: b.png })];
  row.A = { meanAbs: ra.meanAbs, inkIoU: ra.inkIoU, gate: ra.pass, shapes: a.shapes };
  row.B = { meanAbs: rb.meanAbs, inkIoU: rb.inkIoU, gate: rb.pass, shapes: b.shapes };
  row.delta = { meanAbs: Number((rb.meanAbs - ra.meanAbs).toFixed(2)), inkIoU: Number((rb.inkIoU - ra.inkIoU).toFixed(3)) };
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
};
const report = {
  kind: "semagram-benchmark-ab-office/1",
  question: "Does engine B's native PPTX render closer to the paper original than engine A's in PowerPoint?",
  material: "benchmark/candidates rendered to PPTX by each engine, slide 1 exported by PowerPoint, compared to benchmark/originals.",
  summary, cases, artifacts: work,
};
fs.writeFileSync(path.join(work, "ab-office.json"), JSON.stringify(report, null, 1));
if (opts.json) console.log(JSON.stringify(report));
else {
  console.log(`OFFICE A/B ${summary.measured} cases  meanAbs ${summary.meanAbs.A} -> ${summary.meanAbs.B}  improved ${summary.improved}, regressed ${summary.regressed}, gate ${summary.gatePass.A} -> ${summary.gatePass.B}`);
  for (const c of cases) {
    if (c.skipped) { console.log(`  skip ${c.id}: ${c.skipped}`); continue; }
    const d = c.delta.meanAbs;
    console.log(`  ${d < -0.01 ? "^" : d > 0.01 ? "v" : "="} ${c.id}: ${c.A.meanAbs} -> ${c.B.meanAbs} (${d > 0 ? "+" : ""}${d})  IoU ${c.A.inkIoU} -> ${c.B.inkIoU}  shapes ${c.A.shapes} -> ${c.B.shapes}`);
  }
  console.log(`  report: ${path.join(work, "ab-office.json")}`);
}
