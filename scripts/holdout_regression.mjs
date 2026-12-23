#!/usr/bin/env node
// Hold-out regression: compile every example, export a native PPTX, and record the
// metrics that the latest engine changes could have moved (shape count, native
// equations, raster pictures, Office parity against the SVG render).
// Usage: node scripts/holdout_regression.mjs [--out docs/validation/holdout.json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "../skills/semagram-figure/scripts/_lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = rel => import(pathToFileURL(path.join(root, rel)).href);
const { loadEngine } = await load("bin/semagram.mjs");
const { compileFigure } = await load("skills/semagram-figure/scripts/compile.mjs");
const { reviewImages } = await load("skills/semagram-figure/scripts/review.mjs");
const { auditPptx, readZip } = await load("skills/semagram-figure/scripts/pptx-audit.mjs");

const opts = parseArgs(process.argv.slice(2));
const outDir = path.resolve(opts.out || path.join(root, "output/holdout"));
fs.mkdirSync(outDir, { recursive: true });
const engine = loadEngine();

const examples = fs.readdirSync(path.join(root, "examples"))
  .filter(f => f.endsWith(".sema")).sort();
const rows = [];
for (const file of examples) {
  const src = path.join(root, "examples", file);
  const svg = path.join(outDir, file.replace(/\.sema$/, ".svg"));
  const png = path.join(outDir, file.replace(/\.sema$/, ".png"));
  const pptx = path.join(outDir, file.replace(/\.sema$/, ".pptx"));
  const row = { id: file.replace(/\.sema$/, ""), errors: [] };
  try {
    const rep = await compileFigure({ _: [src], o: svg, png, pptx, theme: "original", font: "arial" });
    row.errors = rep.errors || [];
    row.ok = !!rep.ok;
    row.shapes = rep.pptxShapes ?? null;
    row.nativeTrace = (rep.nativeTrace || []).length;
    row.lint = (rep.lint || []).length;
    if (rep.pptx) {
      const audit = auditPptx({ file: rep.pptx, trace: rep.nativeTrace });
      row.pptxValid = audit.valid;
      row.equations = audit.equations;
      row.pictures = audit.pictures;
      row.fonts = audit.fonts;
      row.pptxProblems = audit.problems;
    }
    if (rep.png && fs.existsSync(png)) {
      const size = fs.statSync(png).size;
      row.pngBytes = size;
    }
  } catch (e) {
    row.errors.push(String(e.message));
    row.ok = false;
  }
  rows.push(row);
}
const summary = {
  examples: rows.length,
  compiled: rows.filter(r => r.ok).length,
  failed: rows.filter(r => !r.ok).map(r => r.id),
  pptxValid: rows.filter(r => r.pptxValid).length,
  equations: rows.reduce((s, r) => s + (r.equations || 0), 0),
  pictures: rows.reduce((s, r) => s + (r.pictures || 0), 0),
  lint: rows.reduce((s, r) => s + (r.lint || 0), 0),
};
const report = { scope: "Engine hold-out regression over every example. Compile/PPTX health, not reference fidelity.", summary, cases: rows };
fs.writeFileSync(path.join(outDir, "holdout.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(summary, null, 2));
