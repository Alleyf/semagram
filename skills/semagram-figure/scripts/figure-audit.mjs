#!/usr/bin/env node
// Mechanism-detail audit: reject text-box-heavy "generated" figures.
// Accepts a mechanism spec JSON, a generated .sema (reads embedded # mechanism-stats), or a hand-written .sema.
// Usage: node figure-audit.mjs <spec.json|fig.sema> [--json] [--min-rich 6] [--min-types 3] [--min-ratio 0.4]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs, findRoot } from "./_lib.mjs";
import { loadElements } from "./_elements.mjs";

// Mechanism micro-visuals only: containers (panel) and generic labels (icon/math) are counted
// separately, so a wall of panels + icons can no longer pass as "mechanism detail".
const RICH_DSL = new Set(["heatmap", "curve", "bars", "grouped_bars", "scatter", "boxplot", "radar", "vec", "vec_col", "slab", "box3d", "op", "illustration", "wave", "hop_graph", "module", "rsi_atom", "timeline", "bubble", "stack", "tokens", "dot_row", "chip_row", "logo"]);
const CONTAINER_DSL = new Set(["panel"]);
const LABEL_DSL = new Set(["icon", "math"]);
const DATA_ATOMS = new Set(["bars", "grouped_bars", "heatmap", "curve", "scatter", "boxplot", "radar"]);
// Concrete artifacts: paper-specific examples, illustrations, 3D blocks, real data and formulas.
const CONCRETE_GROUPS = {
  asset: ["asset", "logo"],
  illustration: ["illustration"],
  threeD: ["box3d", "slab"],
  data: ["heatmap", "curve", "bars", "grouped_bars", "scatter", "boxplot", "radar"],
  tokens: ["tokens", "chip_row", "dot_row"],
  math: ["math"],
};
const TEXTURE_DSL = new Set(["asset", "logo", "illustration", "box3d", "slab"]);

function countBlocks(blocks, stats) {
  for (const b of blocks || []) {
    if (!b || typeof b !== "object") continue;
    if (b.type === "row") countBlocks(b.blocks, stats);
    else stats[b.type] = (stats[b.type] || 0) + 1;
  }
}
function verdict(kind, stats, microTypesList, textBlocks, opts, extra = {}) {
  const rich = microTypesList.reduce((a, t) => a + (stats[t] || 0), 0);
  const microTypes = microTypesList.filter((t) => (stats[t] || 0) > 0).length;
  const dataAtoms = extra.dataAtoms ?? [...DATA_ATOMS].reduce((a, t) => a + (stats[t] || 0), 0);
  const pureData = dataAtoms >= 3 && textBlocks <= 1 && dataAtoms >= rich * 0.5;
  const minRich = Number(opts["min-rich"] ?? (pureData ? 3 : 6));
  const minTypes = Number(opts["min-types"] ?? (pureData ? 2 : 3));
  const minRatio = Number(opts["min-ratio"] ?? 0.4);
  const ratio = rich + textBlocks > 0 ? rich / (rich + textBlocks) : 1;
  const containers = [...CONTAINER_DSL].reduce((a, t) => a + (stats[t] || 0), 0);
  const labels = [...LABEL_DSL].reduce((a, t) => a + (stats[t] || 0), 0);
  const concreteCats = Object.entries(CONCRETE_GROUPS).filter(([, types]) => types.some((t) => (stats[t] || 0) > 0)).map(([g]) => g);
  const texture = [...TEXTURE_DSL].reduce((a, t) => a + (stats[t] || 0), 0);
  const reasons = [];
  if (rich < minRich) reasons.push(`micro-visuals ${rich} < ${minRich}`);
  if (microTypes < minTypes) reasons.push(`distinct micro types ${microTypes} < ${minTypes}`);
  if (ratio < minRatio) reasons.push(`micro ratio ${ratio.toFixed(2)} < ${minRatio} (text blocks dominate)`);
  if (kind === "semagram" && !pureData) {
    if (concreteCats.length < 2) reasons.push(`concrete artifacts ${concreteCats.length} < 2 (${concreteCats.join("/") || "none"})`);
    if (texture < 1) reasons.push("no example/illustration/3D artifact (asset / illustration / box3d / slab)");
  } else if (kind !== "semagram" && dataAtoms < 3) {
    reasons.push(`data micro-visuals ${dataAtoms} < 3 (heatmap / bars / curve / scatter / boxplot / radar)`);
  }
  const pass = reasons.length === 0;
  return {
    kind, pass, rich, microTypes, textBlocks, ratio: Number(ratio.toFixed(3)), dataAtoms, pureData,
    containers, labels, concreteCats, texture,
    blocks: stats, thresholds: { minRich, minTypes, minRatio },
    detail: pass
      ? `micro=${rich} types=${microTypes} textBlocks=${textBlocks} ratio=${ratio.toFixed(2)} concrete=${concreteCats.join("/") || "-"}${pureData ? " (pure-data thresholds)" : ""}`
      : `text-box heavy: ${reasons.join("; ")} — add mechanism micro-visuals (heatmap / curve / bars / graph / tensor / tokens / chain / merge / layers / vec / db / formula) and paper-specific artifacts (asset / illustration / 3D / real tokens / math)`,
    ...extra,
  };
}

export async function auditFigure(file, opts = {}) {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) throw new Error("File not found: " + file);
  const root = findRoot();
  if (/\.json$/i.test(abs)) {
    const spec = JSON.parse(fs.readFileSync(abs, "utf8"));
    if (Array.isArray(spec.panels)) {
      const stats = {};
      spec.panels.forEach((p) => countBlocks(p.blocks, stats));
      const mech = await import(pathToFileURL(path.join(root, "src", "core", "mechanism.mjs")).href);
      const micro = [...mech.MICRO_TYPES];
      const r = verdict("spec", stats, micro, stats.card || 0, opts, { panels: spec.panels.length, micro });
      return { file: abs, ...r };
    }
    return { file: abs, kind: "scene", pass: true, skipped: true, rich: 0, microTypes: 0, textBlocks: 0, ratio: 1, blocks: {}, detail: "skipped (Scene JSON is not audited by the mechanism-detail gate)" };
  }
  const src = fs.readFileSync(abs, "utf8");
  const m = /^#\s*mechanism-stats:\s*(\{.*\})\s*$/m.exec(src.slice(0, 4000));
  if (m) {
    let meta;
    try { meta = JSON.parse(m[1]); } catch { meta = null; }
    if (meta && meta.blocks) {
      const mech = await import(pathToFileURL(path.join(root, "src", "core", "mechanism.mjs")).href);
      const micro = [...mech.MICRO_TYPES];
      const r = verdict("spec-stats", meta.blocks, micro, meta.blocks.card || 0, opts, { micro });
      return { file: abs, ...r };
    }
  }
  const srcEls = await loadElements(abs, root);
  const stats = {};
  let dataAtoms = 0;
  for (const e of srcEls.elements) {
    const t = e.type === "poly" && e.role === "bars" ? "bars" : e.type;
    stats[t] = (stats[t] || 0) + 1;
    if (DATA_ATOMS.has(t)) dataAtoms++;
  }
  const textBoxes = srcEls.elements.filter((e) => e.type === "rect" && e.label).length;
  const micro = [...RICH_DSL];
  const r = verdict("semagram", stats, micro, textBoxes, opts, { micro, dataAtoms });
  return { file: abs, ...r };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const input = opts._[0] || opts.input;
    if (!input) throw new Error("Usage: figure-audit.mjs <spec.json|fig.sema> [--json]");
    const rep = await auditFigure(input, opts);
    if (opts.json) console.log(JSON.stringify(rep));
    else {
      console.log(`DETAIL ${rep.skipped ? "SKIP" : rep.pass ? "PASS" : "FAIL"} [${rep.kind}] ${rep.detail}  ${path.basename(rep.file)}`);
      const entries = Object.entries(rep.blocks || {}).sort((a, b) => b[1] - a[1]).slice(0, 10);
      if (entries.length) console.log("  blocks: " + entries.map(([k, v]) => `${k}:${v}`).join(" "));
    }
    process.exitCode = rep.pass ? 0 : 1;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
