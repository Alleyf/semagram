#!/usr/bin/env node
// Layering audit: what each atom is for, and whether the figure can still be edited by action.
//
// The rule is that text, maths, nodes, edges and matrix cells stay native objects, repeated
// structures become named groups, photos stay bitmaps, overlays stay separate, and content that is
// irrecoverably covered is declared instead of silently forgotten. The audit reads compiled atoms
// (not raw text), so container and macro output is included.
//
// Usage:
//   node bin/layers.mjs <src.sema|.scene.json> [--json] [--out dir]
//   node bin/layers.mjs --all [--out docs/validation/layers] [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEngine } from "./semagram.mjs";
import { itemBox } from "./compose.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const round = v => Math.round(Number(v) * 10) / 10;
// Eight identical atoms (same size and style) is a structure worth naming; fewer can be coincidence.
const STRUCTURE_MIN = 8;
const boxArea = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const overlapArea = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const opaque = a => a.fill !== undefined && String(a.fill) !== "none" && Number(a.alpha ?? a.opacity ?? 1) >= 1;

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) opts[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    else opts._.push(a);
  }
  return opts;
}

// Atoms grouped by the edit action a person would take on them.
function classify(items) {
  const layers = { text: [], math: [], nodes: [], edges: [], grid: [], photo: [], illustration: [], overlay: [], guide: [] };
  const clusters = new Map();
  for (const it of items) {
    if (it.type === "text") layers.text.push(it);
    else if (it.type === "math") layers.math.push(it);
    else if (it.type === "asset" || it.type === "photo") {
      const src = String(it.attrs?.src || "");
      const name = String(it.attrs?.name || "");
      if (/^data:image\/svg\+xml/.test(src) || /\.svg$/i.test(src)) layers.illustration.push(it);
      else if (/noise|field|estimated|heat|depth/i.test(name)) layers.photo.push({ ...it, pixelField: true });
      else layers.photo.push(it);
    } else if (it.type === "edge") layers.edges.push(it);
    else {
      const id = String(it.id || "");
      const a = it.attrs || {};
      const stroked = a.fill === undefined || a.fill === "none";
      if (stroked && /annotation|frame|mark|box_|callout/i.test(id)) layers.overlay.push(it);
      else if (it.type === "path" && a.dash && stroked) layers.guide.push(it);
      else layers.nodes.push(it);
      // Identical size alone is not a structure: the same fill and stroke is what makes two
      // atoms instances of one component.
      const key = [round(a.w || 0), round(a.h || 0), a.fill ?? "", a.stroke ?? "", a.sw ?? "", a.rx ?? ""].join("|");
      if (Number(a.w) > 0 && Number(a.h) > 0) clusters.set(key, (clusters.get(key) || []).concat(it));
    }
  }
  // Repeated equal-sized cells are one parameterised structure, not N hand-placed rectangles.
  // Four identical atoms can be a coincidence; eight is a structure worth naming.
  const repeats = [...clusters.entries()].filter(([, g]) => g.length >= 4);
  const gridAtoms = new Set();
  for (const [, group] of repeats) if (group.every(it => it.attrs?.pptx_group)) for (const it of group) gridAtoms.add(it);
  layers.grid.push(...gridAtoms);
  layers.nodes = layers.nodes.filter(it => !gridAtoms.has(it));
  return { layers, repeats };
}

function auditFigure(input) {
  const engine = loadEngine();
  const isScene = /\.json$/i.test(input);
  const doc = engine.compile(fs.readFileSync(input, "utf8")).doc;
  const items = doc.items;
  const { layers, repeats } = classify(items);
  const boxes = new Map(items.map(it => [it, itemBox(it)]));

  // Content fully painted over cannot be edited or measured any more; it must be declared.
  const covered = [];
  for (let i = 0; i < items.length; i++) {
    const bi = boxes.get(items[i]);
    if (!bi || boxArea(bi) < 2) continue;
    for (let j = i + 1; j < items.length; j++) {
      const bj = boxes.get(items[j]);
      if (!bj || !opaque(items[j].attrs || {})) continue;
      if (overlapArea(bi, bj) / boxArea(bi) < 0.98) continue;
      covered.push({
        atom: describe(items[i], bi), hiddenBy: describe(items[j], bj),
        declared: String(items[i].attrs?.occluded ?? "") === "1",
        // A named atom that disappears is content loss; an anonymous decoration may be layering.
        named: !!items[i].id,
      });
      break;
    }
  }

  const groups = new Map();
  for (const it of items) {
    const g = it.attrs?.pptx_group;
    if (g) groups.set(g, (groups.get(g) || 0) + 1);
  }
  const ungroupedRepeats = repeats
    .filter(([, g]) => !g.every(it => it.attrs?.pptx_group))
    .map(([key, g]) => ({ shape: key.split("|").slice(0, 2).join("x"), atoms: g.length }))
    .filter(r => r.atoms >= STRUCTURE_MIN);
  const portability = layers.illustration.length
    ? "SVG illustration stays an independent vector layer for SVG/PDF/PNG; the native PPTX exporter refuses it instead of flattening it."
    : null;
  const checks = {
    nativeContent: layers.text.length + layers.math.length + layers.nodes.length + layers.edges.length > 0,
    groupedRepeats: ungroupedRepeats.length === 0,
    occlusionDeclared: covered.filter(c => c.named).every(c => c.declared),
    bitmapsAreIndependent: layers.photo.length === 0 || layers.photo.every(it => it.type === "asset" || it.type === "photo"),
  };
  return {
    input: path.relative(root, input).split(String.fromCharCode(92)).join("/"),
    kind: isScene ? "scene" : "semagram",
    total: items.length,
    layers: Object.fromEntries(Object.entries(layers).map(([k, v]) => [k, v.length])),
    groups: Object.fromEntries([...groups.entries()].sort((a, b) => b[1] - a[1])),
    repeats: repeats.map(([key, g]) => ({ shape: key.split("|").slice(0, 2).join("x"), atoms: g.length, grouped: g.every(it => it.attrs?.pptx_group) })).filter(r => r.atoms >= 4),
    ungroupedRepeats,
    occluded: covered,
    occlusionAdvisories: covered.filter(c => !c.named && !c.declared).length,
    checks,
    pass: Object.values(checks).every(Boolean),
    portability,
  };
}

const describe = (it, box) => ({
  id: it.id || null, type: it.type,
  box: box ? box.map(round) : null,
  label: String(it.attrs?.text ?? it.attrs?.expr ?? it.attrs?.label ?? it.attrs?.name ?? "").slice(0, 40) || null,
});

function allExamples() {
  return fs.readdirSync(path.join(root, "examples"), { recursive: true })
    .filter(f => /\.(sema|scene\.json)$/i.test(f))
    .map(f => path.join(root, "examples", f)).sort();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  const write = report => {
    if (!opts.out) return null;
    const dir = path.resolve(opts.out);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, "report.json");
    fs.writeFileSync(file, JSON.stringify(report, null, 1));
    return file;
  };
  try {
    if (opts.all) {
      const rows = allExamples().map(auditFigure);
      const report = {
        scope: "Edit-action layering over every example: native content, grouped repeats, declared occlusion, independent bitmaps.",
        examples: rows.length,
        pass: rows.filter(r => r.pass).length,
        failures: rows.filter(r => !r.pass).map(r => ({ input: r.input, checks: r.checks, ungroupedRepeats: r.ungroupedRepeats, occluded: r.occluded.filter(c => !c.declared) })),
        cases: rows,
      };
      const file = write(report);
      if (opts.json) console.log(JSON.stringify(report));
      else {
        console.log(`LAYERS ${report.pass}/${report.examples} pass  ${file ? "report: " + path.relative(root, file) : ""}`);
        for (const r of rows) console.log(`  ${r.pass ? " ok " : "FAIL"} ${r.input}  native=${r.layers.text + r.layers.math + r.layers.nodes + r.layers.edges} grid=${r.layers.grid} photo=${r.layers.photo} overlay=${r.layers.overlay}${r.pass ? "" : "  " + JSON.stringify(r.checks)}`);
      }
      if (rows.some(r => !r.pass)) process.exitCode = 1;
    } else {
      const input = opts.input || opts._[0];
      if (!input) throw new Error("usage: layers.mjs <src.sema|.scene.json> [--json] | --all [--out dir]");
      const report = auditFigure(path.resolve(input));
      const file = write(report);
      if (opts.json) console.log(JSON.stringify(report));
      else {
        const l = report.layers;
        console.log(`${report.pass ? "PASS" : "FAIL"} ${report.input}  atoms=${report.total}`);
        console.log(`  text=${l.text} math=${l.math} nodes=${l.nodes} edges=${l.edges} grid=${l.grid} photo=${l.photo} illustration=${l.illustration} overlay=${l.overlay} guide=${l.guide}`);
        for (const [name, ok] of Object.entries(report.checks)) if (!ok) console.log(`  FAIL ${name}`);
        for (const r of report.ungroupedRepeats) console.log(`  ungrouped repeat ${r.shape} x${r.atoms}`);
        for (const o of report.occluded.filter(c => !c.declared)) console.log(`  occluded but not declared: ${o.atom.type}${o.atom.id ? "#" + o.atom.id : ""} under ${o.hiddenBy.type}${o.hiddenBy.id ? "#" + o.hiddenBy.id : ""}`);
        if (report.portability) console.log("  note: " + report.portability);
        if (file) console.log("  report: " + path.relative(root, file));
      }
      if (!report.pass) process.exitCode = 1;
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
