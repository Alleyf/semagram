#!/usr/bin/env node
// Cross-figure regression gate: freeze hand-drawn replica baselines and re-check them after any
// engine change. One figure may improve; no figure may regress beyond the drift bounds.
//
// Usage:
//   node scripts/regression_gate.mjs                  # check every frozen case
//   node scripts/regression_gate.mjs --case F01       # check one case
//   node scripts/regression_gate.mjs --freeze         # (re)freeze baselines from current sources
//   node scripts/regression_gate.mjs --require-refs   # fail when a reference image is absent
//   node scripts/regression_gate.mjs --json
//
// Manifest: docs/validation/regression/baselines.json
//   { kind, cases: [ { id, input, ref, font?, theme? } ] }
// Baselines: docs/validation/regression/<id>.json (written by scripts/baseline.mjs freeze)
// Gallery originals are not redistributed, so a checkout without them skips those cases instead
// of failing; pass --require-refs where the originals are present.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, run } from "../skills/semagram-figure/scripts/_lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "docs", "validation", "regression");
const manifestFile = path.join(dir, "baselines.json");
const baselineScript = path.join(root, "scripts", "baseline.mjs");
const DRIFT = { meanAbs: 0.25, inkIoU: 0.01, tileMean: 1.0, diffInk: 0.1 };

function loadManifest() {
  if (!fs.existsSync(manifestFile)) throw new Error(`missing manifest: ${manifestFile}`);
  const m = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  if (!Array.isArray(m.cases) || !m.cases.length) throw new Error("manifest has no cases");
  return m;
}

function freezeCase(c) {
  const input = path.resolve(root, c.input), ref = path.resolve(root, c.ref);
  if (!fs.existsSync(input)) throw new Error(`case ${c.id}: missing source ${input}`);
  if (!fs.existsSync(ref)) return { id: c.id, status: "skipped", reason: `reference absent: ${c.ref}` };
  const out = path.join(dir, `${c.id}.json`);
  const r = run(process.execPath, [baselineScript, "freeze", "--input", input, "--ref", ref, "--out", out,
    "--font", c.font || "arial", "--theme", c.theme || "original"], { cwd: root });
  // A baseline may be frozen before its figure passes the gate: the gate exit code is not a freeze failure.
  if (!fs.existsSync(out)) throw new Error(`case ${c.id}: freeze failed: ${(r.stderr || r.stdout || "").trim().slice(0, 400)}`);
  return { id: c.id, status: "frozen", baseline: path.relative(root, out).replace(/\\/g, "/"), line: String(r.stdout || "").trim() };
}

function checkCase(c) {
  const ref = path.resolve(root, c.ref);
  if (!fs.existsSync(ref)) return { id: c.id, status: "skipped", pass: true, reason: `reference absent: ${c.ref}`, problems: [], changes: [] };
  const file = path.join(dir, `${c.id}.json`);
  if (!fs.existsSync(file)) return { id: c.id, status: "failed", pass: false, problems: [`no frozen baseline ${path.relative(root, file)} (run --freeze)`], changes: [] };
  const r = run(process.execPath, [baselineScript, "check", "--baseline", file, "--allow-source-change", "--json"], { cwd: root });
  let report = null;
  try { report = JSON.parse(String(r.stdout || "").trim().split(/\r?\n/).pop()); } catch {}
  if (!report) return { id: c.id, status: "failed", pass: false, problems: [`check failed: ${(r.stderr || r.stdout || "").trim().slice(0, 400)}`], changes: [] };
  return { id: c.id, status: report.pass ? "ok" : "failed", pass: report.pass, problems: report.problems || [], changes: report.changes || [], metrics: report.metrics, baselineMetrics: report.baselineMetrics };
}

const opts = parseArgs(process.argv.slice(2));
try {
  const manifest = loadManifest();
  const cases = manifest.cases.filter(c => !opts.case || String(c.id) === String(opts.case));
  if (!cases.length) throw new Error(`no case matches --case ${opts.case}`);
  if (opts.freeze) {
    const frozen = cases.map(freezeCase);
    if (opts.json) console.log(JSON.stringify({ kind: "semagram-regression-gate/1", mode: "freeze", frozen }, null, 1));
    else for (const f of frozen) console.log(f.status === "frozen" ? `froze ${f.id}: ${f.line}` : `skip ${f.id}: ${f.reason}`);
    process.exit(0);
  }
  const results = cases.map(checkCase);
  const missingRefs = results.filter(r => r.status === "skipped");
  const pass = results.every(r => r.pass) && (!opts["require-refs"] || missingRefs.length === 0);
  const sum = pick => results.reduce((a, r) => a + (pick(r) || 0), 0);
  const report = {
    kind: "semagram-regression-gate/1", mode: "check", drift: DRIFT, pass,
    checked: results.filter(r => r.status !== "skipped").length,
    skipped: missingRefs.map(r => r.id),
    cases: results,
    aggregate: {
      meanAbs: { before: Number(sum(r => r.baselineMetrics?.meanAbs).toFixed(2)), after: Number(sum(r => r.metrics?.meanAbs).toFixed(2)) },
      inkIoU: { before: Number(sum(r => r.baselineMetrics?.inkIoU).toFixed(4)), after: Number(sum(r => r.metrics?.inkIoU).toFixed(4)) },
    },
  };
  if (opts.json) console.log(JSON.stringify(report, null, 1));
  else {
    console.log(`${pass ? "PASS" : "FAIL"} regression gate: ${results.filter(r => r.pass && r.status !== "skipped").length}/${results.length} cases within drift` +
      (missingRefs.length ? ` (${missingRefs.length} skipped: reference absent)` : ""));
    for (const r of results) {
      if (r.status === "skipped") { console.log(`  skip ${r.id}  ${r.reason}`); continue; }
      const b = r.baselineMetrics, a = r.metrics;
      const m = b && a ? `meanAbs ${b.meanAbs}->${a.meanAbs} inkIoU ${b.inkIoU}->${a.inkIoU}` : "no metrics";
      console.log(`  ${r.pass ? "ok  " : "FAIL"} ${r.id}  ${m}`);
      for (const c of r.changes) console.log(`       change: ${c}`);
      for (const p of r.problems) console.log(`       problem: ${p}`);
    }
    if (report.checked) console.log(`  aggregate meanAbs ${report.aggregate.meanAbs.before} -> ${report.aggregate.meanAbs.after}, inkIoU ${report.aggregate.inkIoU.before} -> ${report.aggregate.inkIoU.after}`);
  }
  if (!pass) process.exitCode = 1;
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
