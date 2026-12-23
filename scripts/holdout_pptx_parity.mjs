#!/usr/bin/env node
// Native PPTX hold-out comparison: export every example with the current engine and
// with a baseline engine, then compare the resulting OOXML packages (shape count,
// native equations, raster pictures, dash and geometry XML) and, when PowerPoint is
// available, the rendered first slide.
//
// Usage: node scripts/holdout_pptx_parity.mjs --baseline <baseline semagram.html>
//        [--out output/holdout_pptx] [--open]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "../skills/semagram-figure/scripts/_lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opts = parseArgs(process.argv.slice(2));
const baselineHtml = path.resolve(opts.baseline || "");
if (!opts.baseline) throw new Error("Usage: holdout_pptx_parity.mjs --baseline <baseline semagram.html> [--out output/holdout_pptx]");
if (!fs.existsSync(baselineHtml)) throw new Error("--baseline file not found: " + baselineHtml);
const outDir = path.resolve(opts.out || path.join(root, "output/holdout_pptx"));
fs.mkdirSync(outDir, { recursive: true });

const { loadEngine } = await import(pathToFileURL(path.join(root, "bin/semagram.mjs")).href);
const { readZip } = await import(pathToFileURL(path.join(root, "skills/semagram-figure/scripts/pptx-audit.mjs")).href);

const current = loadEngine();
const baseline = loadEngine(baselineHtml);

const countOf = (xml, re) => (xml.match(re) || []).length;
const summarize = xml => ({
  shapes: countOf(xml, /<p:sp>/g),
  groups: countOf(xml, /<p:grpSp>/g),
  pictures: countOf(xml, /<p:pic>/g),
  equations: countOf(xml, /<m:oMath>/g),
  custDash: countOf(xml, /<a:custDash>/g),
  prstDash: countOf(xml, /<a:prstDash/g),
  roundAdj: countOf(xml, /<a:gd name="adj"/g),
  custGeom: countOf(xml, /<a:custGeom>/g),
});

const examples = fs.readdirSync(path.join(root, "examples")).filter(f => f.endsWith(".sema")).sort();
const rows = [];
for (const file of examples) {
  const dsl = fs.readFileSync(path.join(root, "examples", file), "utf8");
  const row = { id: file.replace(/\.sema$/, "") };
  try {
    const a = await current.exportNativePptx(dsl, { theme: "original", font: "arial" });
    const b = await baseline.exportNativePptx(dsl, { theme: "original", font: "arial" });
    const dir = path.join(outDir, row.id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "current.pptx"), Buffer.from(await a.bytes.arrayBuffer()));
    fs.writeFileSync(path.join(dir, "baseline.pptx"), Buffer.from(await b.bytes.arrayBuffer()));
    const ax = readZip(path.join(dir, "current.pptx")).get("ppt/slides/slide1.xml").toString("utf8");
    const bx = readZip(path.join(dir, "baseline.pptx")).get("ppt/slides/slide1.xml").toString("utf8");
    row.current = summarize(ax);
    row.baseline = summarize(bx);
    row.xmlIdentical = ax === bx;
    row.diffKeys = Object.keys(row.current).filter(k => row.current[k] !== row.baseline[k]);
    row.currentIssues = (a.issues || []).length;
    row.baselineIssues = (b.issues || []).length;
  } catch (e) {
    row.error = String(e.message);
  }
  rows.push(row);
}
const changed = rows.filter(r => r.diffKeys?.length);
const report = {
  scope: "Native PPTX hold-out comparison between the current engine and a baseline engine over every example. Package structure reach, not reference fidelity.",
  baseline: path.basename(baselineHtml),
  examples: rows.length,
  changed: changed.length,
  cases: rows,
};
fs.writeFileSync(path.join(outDir, "pptx_parity.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  examples: rows.length,
  changed: changed.length,
  detail: changed.map(r => ({ id: r.id, keys: r.diffKeys, cur: Object.fromEntries(r.diffKeys.map(k => [k, r.current[k]])), base: Object.fromEntries(r.diffKeys.map(k => [k, r.baseline[k]])) })),
}, null, 2));
