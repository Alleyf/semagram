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
import { compileScene } from "../src/core/scene.mjs";
import { itemBox } from "./compose.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const round = v => Math.round(Number(v) * 10) / 10;
// Eight identical atoms (same size and style) is a structure worth naming; fewer can be coincidence.
const STRUCTURE_MIN = 8;
const boxArea = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const overlapArea = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
// Glyphs do not fill their measured box: a text or formula atom reads above its neighbours, it does
// not paint over them, so only solid shapes can cover content.
const covers = a => a.fill !== undefined && String(a.fill) !== "none" && Number(a.alpha ?? a.opacity ?? 1) >= 1
  && a.type !== "text" && a.type !== "math";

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

// Bounding box of a path in its own frame. Control points are included, so the result is an upper
// bound on the curve — enough to judge coverage and repeats, and exact for the line paths a scene
// usually draws ticks and connectors with.
const pathExtent = d => {
  const tokens = String(d).match(/[A-Za-z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) || [];
  const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  let i = 0, cmd = null, cx = 0, cy = 0, sx = 0, sy = 0;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const mark = (x, y) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); };
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === null) return null;
    if (cmd === "Z" || cmd === "z") { cx = sx; cy = sy; cmd = null; continue; }
    const upper = cmd.toUpperCase(), rel = cmd !== upper, k = arity[upper];
    if (k === undefined || i + k > tokens.length) return null;
    const a = tokens.slice(i, i + k).map(Number);
    i += k;
    const pt = (ix) => [rel ? cx + a[ix] : a[ix], rel ? cy + a[ix + 1] : a[ix + 1]];
    if (upper === "M") { [cx, cy] = pt(0); sx = cx; sy = cy; mark(cx, cy); cmd = rel ? "l" : "L"; }
    else if (upper === "L" || upper === "T") { [cx, cy] = pt(0); mark(cx, cy); }
    else if (upper === "H") { cx = rel ? cx + a[0] : a[0]; mark(cx, cy); }
    else if (upper === "V") { cy = rel ? cy + a[0] : a[0]; mark(cx, cy); }
    else if (upper === "C") { for (const ix of [0, 2, 4]) mark(...pt(ix)); [cx, cy] = pt(4); }
    else if (upper === "S" || upper === "Q") { for (const ix of [0, 2]) mark(...pt(ix)); [cx, cy] = pt(2); }
    else if (upper === "A") {
      // An arc bulges off its chord, and SVG scales radii up when they are too small for it, so the
      // bound is the endpoints widened by twice the effective radius: generous on purpose, since a
      // missed bulge hides real content and an over-wide box only makes coverage conservative.
      const [ex, ey] = pt(5);
      // SVG F.6.6 scales both radii by the same factor when they are too small for the chord, so the
      // radii as written can be far smaller than the curve they describe. The bound uses the radii
      // after that correction, in the ellipse's own frame, which also covers a rotated ellipse.
      let rx = Math.abs(a[0]), ry = Math.abs(a[1]);
      const rot = (Number(a[2]) || 0) * Math.PI / 180;
      const hx = (ex - cx) / 2, hy = (ey - cy) / 2;
      const hxp = Math.cos(rot) * hx + Math.sin(rot) * hy, hyp = -Math.sin(rot) * hx + Math.cos(rot) * hy;
      if (rx > 0 && ry > 0) {
        const lambda = (hxp * hxp) / (rx * rx) + (hyp * hyp) / (ry * ry);
        if (lambda > 1) { const k = Math.sqrt(lambda); rx *= k; ry *= k; }
      } else {
        rx = Math.max(rx, Math.hypot(hx, hy));
        ry = Math.max(ry, Math.hypot(hx, hy));
      }
      const reach = 2 * Math.max(rx, ry);
      for (const [px, py] of [[cx, cy], [ex, ey]]) { mark(px - reach, py - reach); mark(px + reach, py + reach); }
      cx = ex;
      cy = ey;
      mark(cx, cy);
    }
    else return null;
  }
  return Number.isFinite(minX) ? [minX, minY, maxX, maxY] : null;
};
// Final point of a path in its own frame, walking relative commands like pathExtent does.
const pathTip = d => {
  const tokens = String(d).match(/[A-Za-z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) || [];
  const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  let i = 0, cmd = null, cx = 0, cy = 0, sx = 0, sy = 0;
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === null) return null;
    if (cmd === "Z" || cmd === "z") { cx = sx; cy = sy; cmd = null; continue; }
    const upper = cmd.toUpperCase(), rel = cmd !== upper, k = arity[upper];
    if (k === undefined || i + k > tokens.length) return null;
    const a = tokens.slice(i, i + k).map(Number);
    i += k;
    if (upper === "H") cx = rel ? cx + a[0] : a[0];
    else if (upper === "V") cy = rel ? cy + a[0] : a[0];
    else if (upper === "A") { cx = rel ? cx + a[5] : a[5]; cy = rel ? cy + a[6] : a[6]; }
    else {
      const last = k - 2;
      cx = rel ? cx + a[last] : a[last];
      cy = rel ? cy + a[last + 1] : a[last + 1];
      if (upper === "M") { sx = cx; sy = cy; cmd = rel ? "l" : "L"; }
    }
  }
  return [cx, cy];
};
// A Scene is a JSON tree, not DSL text: compiling its bytes as sema yielded one opaque atom per
// line, so the audit reported thousands of generic nodes and no text at all. The compiler is asked
// for the atoms it actually drew instead — layout applied, components expanded, canvas coordinates —
// and an export it rejects fails the audit.
function sceneAtoms(scene) {
  const { atoms, diagnostics } = compileScene(scene, { audit: true });
  const errors = diagnostics.filter(d => d.severity === "error");
  if (errors.length) throw Error(`scene does not compile: ${errors[0].code}${errors[0].id ? " " + errors[0].id : ""} — ${errors[0].message}`);
  // Bounds of one atom in its own frame, before the renderer's matrix: text is measured from its
  // effective style and a formula from its outline, so neither is judged by a default 12px label.
  const localBox = a => {
    if (a.type === "math" && a.outline) {
      const o = a.outline, align = a.style?.align || "start";
      const dx = align === "middle" ? -o.advance / 2 : align === "end" ? -o.advance : 0;
      return [dx, -o.ascent, dx + o.advance, o.descent];
    }
    const attrs = { x: 0, y: 0 };
    if (a.type === "text") Object.assign(attrs, {
      size: a.style?.fontSize, text: String(a.text ?? ""), align: a.style?.align,
      ...(a.style?.fontFamily ? { font: a.style.fontFamily } : {}),
    });
    else Object.assign(attrs, { w: a.w, h: a.h });
    const g = a.geometry;
    // A shape carries its extent in its geometry: a path of absolute commands and a point list both
    // bound themselves, and a line spans its own endpoints.
    if (g?.points) {
      const xs = g.points.map(p => Number(p[0])), ys = g.points.map(p => Number(p[1]));
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    }
    if (g?.d !== undefined) {
      // Relative commands carry displacements, so their extent has to be walked rather than read
      // off the numbers: otherwise every relative path measures 1x1 and they all look alike.
      const extent = pathExtent(g.d);
      if (extent) return extent;
    }
    if (g?.x2 !== undefined) return [Math.min(0, Number(g.x2)), Math.min(0, Number(g.y2)), Math.max(0, Number(g.x2)), Math.max(0, Number(g.y2))];
    return itemBox({ type: a.type === "image" ? "asset" : a.type, attrs }) || [0, 0, Number(a.w) || 0, Number(a.h) || 0];
  };
  const worldBox = (box, m) => {
    const pts = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]]
      .map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const rows = atoms.map(a => {
    const box = worldBox(localBox(a), a.matrix);
    const attrs = {
      x: box[0], y: box[1], w: box[2] - box[0], h: box[3] - box[1],
      fill: a.style?.fill, stroke: a.style?.stroke, sw: a.style?.strokeWidth, rx: a.style?.radius,
      alpha: a.alpha,
      ...(a.text !== null ? { text: a.text } : {}),
      ...(a.src ? { src: a.src } : {}),
      ...(a.group ? { pptx_group: a.group } : {}),
    };
    return { type: a.type === "image" ? "asset" : a.type, id: a.id, attrs };
  });
  // A Scene draws an arrowhead as its own polygon beside a line's endpoint. Those belong to the
  // edge, not to a hand-placed grid of repeated shapes, so they are classified as edges.
  const tips = [];
  const addTip = (a, lx, ly) => {
    const m = a.matrix;
    tips.push([m[0] * lx + m[2] * ly + m[4], m[1] * lx + m[3] * ly + m[5]]);
  };
  for (const a of atoms) {
    if (a.geometry?.x2 !== undefined) addTip(a, Number(a.geometry.x2), Number(a.geometry.y2));
    // An edge is often a path: its final point is where the arrowhead sits, and a relative path
    // ends somewhere its last two numbers do not say.
    else if (a.geometry?.d !== undefined) {
      const tip = pathTip(a.geometry.d);
      if (tip) addTip(a, tip[0], tip[1]);
    }
  }
  for (const row of rows) {
    if (row.type !== "polygon") continue;
    const cx = row.attrs.x + row.attrs.w / 2, cy = row.attrs.y + row.attrs.h / 2;
    const reach = Math.max(row.attrs.w, row.attrs.h) * 1.5;
    if (tips.some(([x, y]) => Math.hypot(x - cx, y - cy) <= reach)) row.type = "edge";
  }
  return rows;
}

function auditFigure(input) {
  const engine = loadEngine();
  const isScene = /\.json$/i.test(input);
  const items = isScene ? sceneAtoms(JSON.parse(fs.readFileSync(input, "utf8"))) : engine.compile(fs.readFileSync(input, "utf8")).doc.items;
  const { layers, repeats } = classify(items);
  const boxes = new Map(items.map(it => [it, itemBox(it)]));

  // Content fully painted over cannot be edited or measured any more; it must be declared.
  const covered = [];
  for (let i = 0; i < items.length; i++) {
    const bi = boxes.get(items[i]);
    if (!bi || boxArea(bi) < 2) continue;
    for (let j = i + 1; j < items.length; j++) {
      const bj = boxes.get(items[j]);
      if (!bj || !covers({ ...(items[j].attrs || {}), type: items[j].type })) continue;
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

// math.scene.json is the input fixture for scripts/test_workflow.py, which runs prepare_math.py on it
// before rendering: it carries expressions, not outlines, so it is not a figure the audit can read.
const FIXTURES = new Set(["math.scene.json"]);
function allExamples() {
  return fs.readdirSync(path.join(root, "examples"), { recursive: true })
    .filter(f => /\.(sema|scene\.json)$/i.test(f) && !FIXTURES.has(path.basename(f)))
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
      // One unusable example must not abort the sweep: it is reported as its own failure, which is
      // what a figure that cannot compile deserves.
      const rows = allExamples().map(file => {
        try { return auditFigure(file); }
        catch (e) { return { input: path.relative(root, file).split(String.fromCharCode(92)).join("/"), error: e.message, pass: false, checks: {}, layers: {}, ungroupedRepeats: [], occluded: [] }; }
      });
      const report = {
        scope: "Edit-action layering over every example: native content, grouped repeats, declared occlusion, independent bitmaps.",
        examples: rows.length,
        pass: rows.filter(r => r.pass).length,
        failures: rows.filter(r => !r.pass).map(r => ({ input: r.input, ...(r.error ? { error: r.error } : {}), checks: r.checks, ungroupedRepeats: r.ungroupedRepeats, occluded: r.occluded.filter(c => !c.declared) })),
        cases: rows,
      };
      const file = write(report);
      if (opts.json) console.log(JSON.stringify(report));
      else {
        console.log(`LAYERS ${report.pass}/${report.examples} pass  ${file ? "report: " + path.relative(root, file) : ""}`);
        for (const r of rows) console.log(`  ${r.pass ? " ok " : "FAIL"} ${r.input}${r.error ? "  " + r.error : `  native=${r.layers.text + r.layers.math + r.layers.nodes + r.layers.edges} grid=${r.layers.grid} photo=${r.layers.photo} overlay=${r.layers.overlay}${r.pass ? "" : "  " + JSON.stringify(r.checks)}`}`);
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
