#!/usr/bin/env node
// Closed iteration loop for one figure: hotspot -> element -> single hypothesis -> whole-image gate.
//
// Every round applies ONE edit, re-renders, maps the remaining hotspots back to source elements
// and records the before/after metrics with the decision. A round that does not improve the whole
// image is rolled back, so the working source never regresses and the falsified hypothesis stays
// in the log. The loop stops at a round or render budget and reports what is still wrong.
//
// Usage:
//   node iterate.mjs <fig.sema|fig.scene.json> --ref ref.png [--edits edits.json] [--propose align]
//        [--rounds 5] [--render-budget 24] [--min-gain 0.005] [--outdir out] [--write] [--design] [--json]
//
//   node iterate.mjs <fig.sema|fig.scene.json> --ref ref.png --propose add|align|palette|remove
//   node iterate.mjs <fig.sema> --design [--write] [--outdir out] [--json]
//        (no --ref: refine lint/style-audit/geometry warnings — grid, type/stroke/radius scale,
//         text overflow, contrast — and keep each local fix only when the warning score drops)
//
// edits.json: { version: 1, edits: [ { reason, hypothesis, ops: [ {op:"shift", id|line, dx, dy}
//              | {op:"set", id|line, attr, value} | {op:"replace", id|line, from, to}
//              | {op:"insert", id|line, text, before}          -- DSL: draw something never drawn
//              | {op:"remove", id|line}                        -- drop a drawable line / scene node or edge
//              | {op:"add", value, parent, index} ] } ] }       -- Scene: same, as a real node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { run, which, parseArgs, ensureDir, tempDir, imageSize, rawRgba, findRoot } from "./_lib.mjs";
import { loadElements } from "./_elements.mjs";
import { compileFigure } from "./compile.mjs";
import { reviewImages } from "./review.mjs";

const GATE = { maxMean: 14, minIoU: 0.45 };
// Progress goes to stderr so --json consumers keep a clean stdout stream.
const announce = (...a) => console.error(...a);
const round = (v, n = 4) => Number(Number(v).toFixed(n));

// ---- source edits -----------------------------------------------------------------------
const escapeRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function lineIndex(lines, edit) {
  if (Number.isInteger(edit.line)) return edit.line - 1;
  if (!edit.id) throw new Error("edit needs line or id");
  // ids appear quoted (id="cell_3") and unquoted (id=l1) in the DSL.
  const re = new RegExp(`\\bid=(?:"${escapeRe(edit.id)}"|${escapeRe(edit.id)}(?=\\s|$))`);
  const i = lines.findIndex(l => re.test(l));
  if (i < 0) throw new Error(`no source line with id=${edit.id}`);
  return i;
}
function applyTextOp(lines, op) {
  if (op.op === "insert") {
    // Missing content is still one hypothesis: draw the absent primitive next to a known line and
    // let the whole-image gate decide whether the reference actually wanted it there.
    const text = typeof op.text === "string" ? op.text.trim() : "";
    if (!text || /[\r\n]/.test(op.text)) throw new Error("insert needs one non-empty source line");
    lines.splice(op.before ? lineIndex(lines, op) : lineIndex(lines, op) + 1, 0, text);
    return;
  }
  const i = lineIndex(lines, op), text = lines[i];
  if (op.op === "remove") {
    // Structural lines carry the canvas or a layout block; deleting one breaks the document
    // instead of removing a primitive, so they are refused rather than silently accepted.
    const head = text.trim().split(/\s+/)[0];
    if (!text.trim() || text.trim().startsWith("#") || ["canvas", "row", "col", "grid", "stack", "dag", "def", "use", "end"].includes(head)) {
      throw new Error(`line ${i + 1} is structural and cannot be removed`);
    }
    lines.splice(i, 1);
    return;
  }
  if (op.op === "shift") {
    let next = text;
    if (op.dx) next = next.replace(/\bx=(-?[\d.]+)/, (_, v) => `x=${round(Number(v) + op.dx)}`);
    if (op.dy) next = next.replace(/\by=(-?[\d.]+)/, (_, v) => `y=${round(Number(v) + op.dy)}`);
    if (next === text) throw new Error(`shift found no coordinate on line ${i + 1}`);
    lines[i] = next;
  } else if (op.op === "set") {
    const re = new RegExp(`\\b${escapeRe(op.attr)}=("[^"]*"|\\S+)`);
    if (!re.test(text)) throw new Error(`line ${i + 1} has no ${op.attr}`);
    lines[i] = text.replace(re, `${op.attr}=${op.value}`);
  } else if (op.op === "replace") {
    if (!text.includes(op.from)) throw new Error(`line ${i + 1} does not contain ${op.from}`);
    lines[i] = text.split(op.from).join(op.to);
  } else throw new Error(`unknown op ${op.op}`);
}
function resolveSceneNode(scene, id) {
  const walk = nodes => {
    for (const n of nodes || []) {
      if (n.id === id) return n;
      const hit = walk(n.children);
      if (hit) return hit;
    }
    return null;
  };
  let node = walk(scene.nodes);
  // Element ids from the compiled map are dotted paths ("group.child"); scene nodes carry only the
  // bare id, so resolve the path when a plain lookup misses. Every segment must resolve: a partial
  // match would silently retarget an ancestor.
  if (!node && String(id).includes(".")) {
    const parts = String(id).split(".");
    let level = scene.nodes;
    node = null;
    for (const part of parts) {
      const hit = (level || []).find(n => n.id === part);
      if (!hit) return null;
      node = hit; level = hit.children;
    }
  }
  return node;
}
// Child ids are qualified by their group, so "a.label" and "b.label" are distinct objects. A new
// node is only a duplicate when its own qualified path is taken.
function sceneIdSet(scene) {
  const out = new Set();
  const walk = (nodes, prefix = "") => {
    for (const n of nodes || []) {
      const own = typeof n?.id === "string" && n.id;
      if (own) out.add(prefix + n.id);
      if (n?.type === "group") walk(n.children, own ? prefix + n.id + "." : prefix);
    }
  };
  walk(scene.nodes);
  for (const e of scene.edges || []) if (typeof e?.id === "string" && e.id) out.add(e.id);
  return out;
}
function subtreePaths(node, prefix = "") {
  const own = typeof node?.id === "string" && node.id;
  const out = own ? [prefix + node.id] : [];
  if (node?.type === "group") for (const c of node.children || []) out.push(...subtreePaths(c, own ? prefix + node.id + "." : prefix));
  return out;
}
function applySceneOp(scene, op) {
  if (op.op === "add") {
    const value = structuredClone(op.value);
    if (!value || typeof value !== "object" || typeof value.id !== "string" || !value.id) throw new Error("add needs a value with a string id");
    let container = scene.nodes;
    if (op.parent !== undefined) {
      const parent = resolveSceneNode(scene, op.parent);
      if (!parent || parent.type !== "group") throw new Error(`no group with id="${op.parent}"`);
      parent.children = parent.children || [];
      if (!Array.isArray(parent.children)) throw new Error(`group ${op.parent} has invalid children`);
      container = parent.children;
    }
    const prefix = op.parent === undefined ? "" : op.parent + ".";
    const taken = sceneIdSet(scene);
    for (const path of subtreePaths(value, prefix)) if (taken.has(path)) throw new Error(`scene already has an id="${path}"`);
    const at = op.index === undefined ? container.length : op.index;
    if (!Number.isInteger(at) || at < 0 || at > container.length) throw new Error(`insert index out of range: ${op.index}`);
    container.splice(at, 0, value);
    return;
  }
  if (op.op === "remove") {
    const edges = Array.isArray(scene.edges) ? scene.edges : [];
    const ei = edges.findIndex(e => e && e.id === op.id);
    if (ei >= 0) { edges.splice(ei, 1); return; }
    const find = (nodes, prefix) => {
      for (let i = 0; i < (nodes || []).length; i++) {
        const n = nodes[i];
        const own = typeof n?.id === "string" && n.id;
        const path = own ? prefix + n.id : null;
        if (path === op.id) return { container: nodes, index: i, path };
        if (n?.type === "group") {
          const hit = find(n.children, own ? path + "." : prefix);
          if (hit) return hit;
        }
      }
      return null;
    };
    let hit = find(scene.nodes, "");
    if (!hit) {
      // A bare id inside a group is still addressable, matching resolveSceneNode's lookup.
      const bare = (nodes, prefix) => {
        for (let i = 0; i < (nodes || []).length; i++) {
          const n = nodes[i];
          const own = typeof n?.id === "string" && n.id;
          const path = own ? prefix + n.id : null;
          if (own && n.id === op.id) return { container: nodes, index: i, path };
          const sub = bare(n?.children, own ? path + "." : prefix);
          if (sub) return sub;
        }
        return null;
      };
      hit = bare(scene.nodes, "");
    }
    if (!hit) throw new Error(`no scene node with id="${op.id}"`);
    const removed = hit.container[hit.index];
    hit.container.splice(hit.index, 1);
    // A connector whose endpoint vanished would fail to compile; it goes with the node.
    const gone = new Set(subtreePaths(removed, hit.path.slice(0, hit.path.length - String(removed.id).length)));
    const endpoints = e => [e?.from?.node, e?.to?.node, typeof e?.from === "string" ? e.from : null, typeof e?.to === "string" ? e.to : null].filter(Boolean);
    scene.edges = edges.filter(e => !endpoints(e).some(id => gone.has(id) || [...gone].some(g => id.startsWith(g + "."))));
    return;
  }
  const node = resolveSceneNode(scene, op.id);
  if (!node) throw new Error(`no scene node with id="${op.id}"`);
  if (op.op === "shift") {
    if (op.dx) node.x = round(Number(node.x || 0) + op.dx);
    if (op.dy) node.y = round(Number(node.y || 0) + op.dy);
  } else if (op.op === "set") {
    const value = typeof op.value === "string" && Number.isFinite(Number(op.value)) ? Number(op.value) : op.value;
    // A proportional set scales whatever the node already carries: line weight and type size are
    // ratio decisions measured against the reference, not absolute values chosen by hand.
    const apply = (current) => {
      if (op.scaleFactor === undefined || op.scaleFactor === null) return value;
      const base = Number(current);
      if (!Number.isFinite(base) || base <= 0) throw new Error(`node ${op.id} has no numeric ${op.attr} to scale`);
      return round(base * Number(op.scaleFactor));
    };
    if (op.attr.startsWith("style.")) {
      const key = op.attr.slice(6);
      node.style = { ...(node.style || {}), [key]: apply(node.style?.[key]) };
    } else node[op.attr] = apply(node[op.attr]);
  } else if (op.op === "replace") {
    if (!JSON.stringify(node).includes(op.from)) throw new Error(`node ${op.id} does not contain ${op.from}`);
    const swap = s => typeof s === "string" ? s.split(op.from).join(op.to) : s;
    for (const k of ["text", "expr", "label"]) if (typeof node[k] === "string") node[k] = swap(node[k]);
    if (node.style) for (const k of Object.keys(node.style)) if (typeof node.style[k] === "string") node.style[k] = swap(node.style[k]);
  } else throw new Error(`unknown op ${op.op}`);
}
export function applyEdit(source, edit, scene) {
  if (scene) {
    const next = structuredClone(scene);
    for (const op of edit.ops) applySceneOp(next, op);
    return { text: JSON.stringify(next, null, 1), scene: next };
  }
  const lines = source.split(/\r?\n/);
  for (const op of edit.ops) applyTextOp(lines, op);
  return { text: lines.join("\n") };
}


// ---- design refinement (no reference image) ---------------------------------------------
// A description-only figure has no reference to diff against. Its defects are the measurable
// ones lint/style-audit/geometry already report: text past the canvas, off-grid geometry,
// too many type/stroke/radius levels, and unreadable contrast. Each proposal fixes one of
// those locally and is kept only when the combined warning score drops.
function parseLineAttrs(line) {
  const attrs = [];
  let i = 0;
  const n = line.length;
  while (i < n && !/\s/.test(line[i])) i++;
  while (i < n) {
    while (i < n && /\s/.test(line[i])) i++;
    if (i >= n) break;
    const start = i;
    while (i < n && !/\s|=/.test(line[i])) i++;
    const key = line.slice(start, i);
    if (line[i] !== "=") continue;
    i++;
    let value = "";
    if (line[i] === '"' || line[i] === "'") {
      const q = line[i++], vs = i;
      while (i < n && line[i] !== q) i++;
      value = line.slice(vs, i);
      if (line[i] === q) i++;
    } else {
      const vs = i;
      while (i < n && !/\s/.test(line[i])) i++;
      value = line.slice(vs, i);
    }
    attrs.push({ key, value, start, end: i });
  }
  return attrs;
}
function dslAttr(line, key) {
  const hit = parseLineAttrs(line).find(a => a.key === key);
  return hit ? hit.value : null;
}
const plainText = raw => String(raw ?? "").replace(/\{#([^:}]+):([^}]*)\}/g, "$2").replace(/\$([^$]*)\$/g, "$1");
const setAttrOp = (line, attr, value) => ({ op: "set", line, attr, value });
const addAttrOp = (line, type, attr, value) => ({ op: "replace", line, from: `${type} `, to: `${type} ${attr}=${value} ` });

function designOverflowEdits({ source, lint, canvas }) {
  const lines = source.split(/\r?\n/);
  const edits = [];
  const used = new Set();
  const findLine = (type, pred) => {
    for (let i = 0; i < lines.length; i++) {
      if (used.has(i)) continue;
      const t = lines[i].trim();
      if (!new RegExp(`^${type}\\b`).test(t)) continue;
      if (pred(t, i)) return i;
    }
    return -1;
  };
  for (const w of lint || []) {
    let m = /^越界: text "(.+?)" 超出画布 \((-?[\d.]+)\.\.(-?[\d.]+)\)/.exec(w);
    if (m) {
      const prefix = m[1], left = Number(m[2]), right = Number(m[3]);
      const i = findLine("text", t => plainText(dslAttr(t, "text")).startsWith(prefix));
      if (i < 0) continue;
      const t = lines[i].trim();
      const x = Number(dslAttr(t, "x"));
      if (!Number.isFinite(x)) continue;
      if (right - left > canvas.w - 8) continue;
      let nx = x;
      if (right > canvas.w - 4) nx = x - (right - (canvas.w - 4));
      if (left < 4) nx = x + (4 - left);
      const grid = canvas.snap || 4;
      nx = Math.floor(nx / grid) * grid;
      if (Math.abs(nx - x) < 0.01) continue;
      used.add(i);
      edits.push({
        reason: `text on line ${i + 1} overflows the canvas (${left}..${right})`,
        hypothesis: `moving it to x=${nx} keeps the label inside the canvas`,
        source: "design",
        ops: [setAttrOp(i + 1, "x", nx)],
      });
      continue;
    }
    m = /^越界: (text|math) \((-?[\d.]+),(-?[\d.]+)\)/.exec(w);
    if (m) {
      const type = m[1], px = Number(m[2]), py = Number(m[3]);
      const i = findLine(type, t => Math.abs(Number(dslAttr(t, "x")) - px) < 0.01 && Math.abs(Number(dslAttr(t, "y")) - py) < 0.01);
      if (i < 0) continue;
      const t = lines[i].trim();
      const nx = Math.max(4, Math.min(canvas.w - 4, px)), ny = Math.max(4, Math.min(canvas.h - 4, py));
      const ops = [];
      if (Math.abs(nx - px) > 0.01) ops.push(setAttrOp(i + 1, "x", nx));
      if (Math.abs(ny - py) > 0.01) ops.push(setAttrOp(i + 1, "y", ny));
      if (!ops.length) continue;
      used.add(i);
      edits.push({
        reason: `${type} anchor on line ${i + 1} sits outside the canvas (${px},${py})`,
        hypothesis: `clamping it to (${nx},${ny}) keeps the element on the canvas`,
        source: "design",
        ops,
      });
    }
  }
  return edits;
}

function designGridEdits({ source, style, geometry, canvas }) {
  const near = style?.nearAlign || 0;
  const alignBad = geometry?.advisories?.alignment === false;
  if (near <= 12 && !alignBad) return [];
  const grid = canvas.snap || 4;
  const lines = source.split(/\r?\n/);
  const ops = [];
  const keys = ["x", "y", "w", "h", "cx", "cy", "x1", "y1", "x2", "y2"];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith("#") || /^(canvas|row|col|grid|stack|dag|def|use|end|edge)\b/.test(t)) continue;
    for (const k of keys) {
      const v = dslAttr(t, k);
      if (v === null || !Number.isFinite(Number(v))) continue;
      const n = Number(v), r = Math.round(n / grid) * grid;
      if (Math.abs(r - n) > 0.01) ops.push(setAttrOp(i + 1, k, r));
    }
  }
  if (!ops.length) return [];
  return [{
    reason: `geometry is off the ${grid}px grid (nearAlign=${near}${alignBad ? ", geometry alignment advisory" : ""})`,
    hypothesis: `snapping coordinates to the ${grid}px grid aligns shared edges and gaps`,
    source: "design",
    ops,
  }];
}

function designSizeEdits({ source, style }) {
  if (!(style?.typeSizes > 7)) return [];
  const lines = source.split(/\r?\n/);
  const entries = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    const m = /^(text|math)\b/.exec(t);
    if (!m) continue;
    const raw = dslAttr(t, "size");
    const size = raw !== null && Number.isFinite(Number(raw)) ? Number(raw) : (m[1] === "math" ? 13 : 12.5);
    entries.push({ i, type: m[1], size, has: raw !== null });
  }
  if (entries.length < 2) return [];
  const counts = new Map();
  for (const e of entries) counts.set(e.size, (counts.get(e.size) || 0) + 1);
  const canonical = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 5).map(([s]) => s);
  const edits = [];
  for (const e of entries) {
    if (canonical.includes(e.size)) continue;
    const target = canonical.reduce((best, c) => Math.abs(c - e.size) < Math.abs(best - e.size) ? c : best, canonical[0]);
    edits.push({
      reason: `${e.type} on line ${e.i + 1} uses size ${e.size}, outside the figure's ${canonical.length}-level type scale`,
      hypothesis: `setting size=${target} reduces the type scale to the dominant sizes`,
      source: "design",
      ops: [e.has ? setAttrOp(e.i + 1, "size", target) : addAttrOp(e.i + 1, e.type, "size", target)],
    });
  }
  return edits;
}

function designStrokeEdits({ source, style }) {
  if (!(style?.strokeWidths > 6)) return [];
  const lines = source.split(/\r?\n/);
  const entries = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith("#")) continue;
    const raw = dslAttr(t, "sw");
    if (raw === null || !Number.isFinite(Number(raw))) continue;
    entries.push({ i, value: Number(raw) });
  }
  if (entries.length < 2) return [];
  const counts = new Map();
  for (const e of entries) counts.set(e.value, (counts.get(e.value) || 0) + 1);
  const canonical = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3).map(([v]) => v);
  const edits = [];
  for (const e of entries) {
    if (canonical.includes(e.value)) continue;
    const target = canonical.reduce((best, c) => Math.abs(c - e.value) < Math.abs(best - e.value) ? c : best, canonical[0]);
    edits.push({
      reason: `line ${e.i + 1} uses sw=${round(e.value)}, outside the figure's ${canonical.length}-level stroke scale`,
      hypothesis: `setting sw=${round(target)} unifies stroke widths`,
      source: "design",
      ops: [setAttrOp(e.i + 1, "sw", target)],
    });
  }
  return edits;
}

function designRadiusEdits({ source, style }) {
  if (!(style?.radii > 5)) return [];
  const lines = source.split(/\r?\n/);
  const entries = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith("#")) continue;
    const raw = dslAttr(t, "rx");
    if (raw === null || !Number.isFinite(Number(raw))) continue;
    entries.push({ i, value: Number(raw) });
  }
  if (entries.length < 2) return [];
  const counts = new Map();
  for (const e of entries) counts.set(e.value, (counts.get(e.value) || 0) + 1);
  const canonical = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3).map(([v]) => v);
  const edits = [];
  for (const e of entries) {
    if (canonical.includes(e.value)) continue;
    const target = canonical.reduce((best, c) => Math.abs(c - e.value) < Math.abs(best - e.value) ? c : best, canonical[0]);
    edits.push({
      reason: `line ${e.i + 1} uses rx=${round(e.value)}, outside the figure's ${canonical.length}-level radius scale`,
      hypothesis: `setting rx=${round(target)} unifies corner radii`,
      source: "design",
      ops: [setAttrOp(e.i + 1, "rx", target)],
    });
  }
  return edits;
}

function designContrastEdits({ source, geometry }) {
  const violations = geometry?.contrast?.violations || [];
  if (!violations.length) return [];
  const lines = source.split(/\r?\n/);
  const edits = [];
  const used = new Set();
  const lum = hex => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  };
  for (const v of violations) {
    let idx = -1;
    if (v.id) idx = lines.findIndex((l, i) => !used.has(i) && dslAttr(l.trim(), "id") === v.id);
    if (idx < 0 && v.text) {
      const prefix = String(v.text).slice(0, 12);
      idx = lines.findIndex((l, i) => {
        if (used.has(i)) return false;
        const t = l.trim();
        if (!/^(text|math)\b/.test(t)) return false;
        return plainText(dslAttr(t, "text") ?? dslAttr(t, "expr")).startsWith(prefix);
      });
    }
    if (idx < 0) continue;
    const bgLum = lum(v.background);
    const target = bgLum !== null && bgLum > 0.5 ? "#111827" : "#ffffff";
    const t = lines[idx].trim();
    const type = /^(text|math)\b/.exec(t)?.[1];
    if (!type) continue;
    const hasColor = dslAttr(t, "color") !== null;
    used.add(idx);
    edits.push({
      reason: `text on line ${idx + 1} has contrast ${v.ratio}:1 against ${v.background} (needs ${v.required}:1)`,
      hypothesis: `setting color=${target} reaches the WCAG contrast floor`,
      source: "design",
      ops: [hasColor ? setAttrOp(idx + 1, "color", target) : addAttrOp(idx + 1, type, "color", target)],
    });
  }
  return edits;
}

function designScore({ lint, style, geometry }) {
  let s = (lint?.length || 0) * 2;
  if (style) {
    s += (style.nearAlign || 0) + (style.typeSizes || 0) + (style.strokeWidths || 0) + (style.radii || 0);
    s += (style.warnings?.length || 0) * 0.25;
  }
  if (geometry) {
    s += (geometry.overlap?.count || 0) * 3 + (geometry.crossings?.count || 0) * 2
      + (geometry.labels?.occluded || 0) * 3 + (geometry.contrast?.violations?.length || 0) * 3;
    if (geometry.advisories) {
      if (!geometry.advisories.alignment) s += 2;
      if (!geometry.advisories.hierarchy) s += 1;
      if (!geometry.advisories.colorblind) s += 1;
    }
  }
  return round(s, 3);
}
const designStyleSummary = s => s ? { warnings: s.warnings, nearAlign: s.nearAlign, typeSizes: s.typeSizes, strokeWidths: s.strokeWidths, radii: s.radii } : null;
const designGeoSummary = g => g ? {
  pass: g.pass, overlap: g.overlap?.count, crossings: g.crossings?.count,
  occludedLabels: g.labels?.occluded, contrastViolations: g.contrast?.violations?.length, advisories: g.advisories,
} : null;

async function measureDesign(text, { input, outdir, theme, font, tag }) {
  const dir = path.join(outdir, "rounds");
  ensureDir(dir);
  const ext = /\.json$/i.test(input) ? ".scene.json" : ".sema";
  const tmp = path.join(path.dirname(input), `_iterate_${tag}${ext}`);
  const svg = path.join(dir, `${tag}.svg`);
  fs.writeFileSync(tmp, text, "utf8");
  try {
    const comp = await compileFigure({ _: [tmp], o: svg, theme, font });
    if (!comp.ok) return { ok: false, errors: comp.errors, file: svg };
    const { auditStyle } = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "style-audit.mjs")).href);
    const style = auditStyle(tmp, svg);
    let geometry = null;
    try {
      const { geometryOf } = await import(pathToFileURL(path.join(findRoot(), "bin", "geometry.mjs")).href);
      geometry = geometryOf(tmp, { theme });
    } catch { geometry = null; }
    const lint = comp.lint || [];
    return { ok: true, svg, lint, style, geometry, score: designScore({ lint, style, geometry }), canvas: comp.canvas };
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

async function designIterate(opts, { input, originalText, outdir, roundsBudget, theme, font, isScene, baseScene }) {
  const baseline = await measureDesign(originalText, { input, outdir, theme, font, tag: "r000" });
  if (!baseline.ok) throw new Error("baseline does not compile: " + baseline.errors.join("; "));
  const canvasLine = originalText.split(/\r?\n/).find(l => l.trim().startsWith("canvas")) || "";
  const snapM = /\bsnap=([\d.]+)/.exec(canvasLine);
  const canvas = { w: baseline.canvas?.w || 1000, h: baseline.canvas?.h || 600, snap: snapM ? Math.max(1, Number(snapM[1])) : 0 };
  const proposals = [];
  if (!isScene) {
    proposals.push(...designGridEdits({ source: originalText, style: baseline.style, geometry: baseline.geometry, canvas }));
    proposals.push(...designOverflowEdits({ source: originalText, lint: baseline.lint, canvas }));
    proposals.push(...designSizeEdits({ source: originalText, style: baseline.style }));
    proposals.push(...designStrokeEdits({ source: originalText, style: baseline.style }));
    proposals.push(...designRadiusEdits({ source: originalText, style: baseline.style }));
    proposals.push(...designContrastEdits({ source: originalText, geometry: baseline.geometry }));
  }
  let best = { text: originalText, scene: baseScene, lint: baseline.lint, style: baseline.style, geometry: baseline.geometry, score: baseline.score, tag: "r000" };
  const rounds = [];
  let index = 0;
  while (index < proposals.length && rounds.length < roundsBudget) {
    const edit = proposals[index++];
    let applied;
    try { applied = applyEdit(best.text, edit, best.scene); }
    catch (e) {
      rounds.push({ round: rounds.length + 1, edit, decision: "invalid-edit", reason: e.message, before: { score: best.score }, after: null });
      continue;
    }
    const tag = `r${String(rounds.length + 1).padStart(3, "0")}`;
    const next = await measureDesign(applied.text, { input, outdir, theme, font, tag });
    const accept = next.ok && next.score < best.score - 1e-9;
    const entry = {
      round: rounds.length + 1, edit, decision: accept ? "accept" : "reject",
      reason: next.ok
        ? (accept ? `design score ${best.score} -> ${next.score}` : `no design score gain (${best.score} -> ${next.score})`)
        : "candidate did not compile: " + next.errors.join("; "),
      before: { score: best.score, lint: best.lint.length, style: designStyleSummary(best.style), geometry: designGeoSummary(best.geometry) },
      after: next.ok ? { score: next.score, lint: next.lint.length, style: designStyleSummary(next.style), geometry: designGeoSummary(next.geometry) } : null,
      artifact: next.file,
    };
    if (accept) best = { text: applied.text, scene: applied.scene ?? best.scene, lint: next.lint, style: next.style, geometry: next.geometry, score: next.score, tag };
    rounds.push(entry);
  }
  const stoppedBy = index >= proposals.length ? "edits-exhausted" : "round-budget";
  const accepted = rounds.filter(r => r.decision === "accept").length;
  const report = {
    kind: "semagram-iterate/1", input, ref: null, mode: "design", design: true,
    budget: { rounds: roundsBudget, renders: rounds.length + 1, used: rounds.length + 1 },
    stoppedBy,
    baseline: { score: baseline.score, lint: baseline.lint, style: designStyleSummary(baseline.style), geometry: designGeoSummary(baseline.geometry) },
    rounds, accepted, rejected: rounds.filter(r => r.decision === "reject").length,
    final: {
      score: best.score, lint: best.lint, style: designStyleSummary(best.style), geometry: designGeoSummary(best.geometry),
      source: path.join(outdir, "best" + (isScene ? ".scene.json" : ".sema")),
    },
    artifacts: outdir,
    limitations: "Design refinement fixes measurable lint/style/geometry warnings without a reference image; it cannot judge scientific meaning or visual taste.",
  };
  fs.writeFileSync(path.join(outdir, "report.json"), JSON.stringify(report, null, 1));
  fs.writeFileSync(report.final.source, rebaseAssets(best.text, path.dirname(input), outdir), "utf8");
  if (opts.write) fs.writeFileSync(input, best.text, "utf8");
  return report;
}

// Rebase relative asset references (src="assets/x.png") from the input's directory to the output's.
function rebaseAssets(text, fromDir, toDir) {
  return text.replace(/([\s"]src=")([^"]+)(")/g, (whole, head, ref, tail) => {
    if (/^[a-z]+:/i.test(ref) || path.isAbsolute(ref)) return whole;
    const abs = path.resolve(fromDir, ref);
    const rel = path.relative(toDir, abs).split(path.sep).join("/");
    return head + rel + tail;
  });
}

// ---- gate -------------------------------------------------------------------------------
// Only a strictly better whole image is kept; a local win that costs a region is rejected.
export function decide(before, after, minGain = 0.005, profile = "geometry") {
  if (!after) return { accept: false, reason: "candidate did not compile" };
  if (after.meanAbs > before.meanAbs - minGain) return { accept: false, reason: "no whole-image gain" };
  // Ink overlap is a thresholded proxy for line structure. A colour correction changes tone, not
  // structure, so palette edits are judged by error and per-tile balance instead.
  if (profile !== "palette") {
    if (after.inkIoU < before.inkIoU - 0.002) return { accept: false, reason: "ink overlap dropped" };
    if (after.diffInkPixels > before.diffInkPixels) return { accept: false, reason: "diff ink grew" };
  } else if (after.inkIoU < before.inkIoU - 0.03) {
    // Colour may move ink a little; losing this much overlap means the change traded structure for
    // tone, which is not what a palette correction is for.
    return { accept: false, reason: "ink overlap dropped" };
  }
  // A tile may give back a quarter of the whole-image gain: a wide fix that slightly softens one
  // region is still a win, but it may not buy the whole image at one region's expense.
  const allowed = Math.max(0.5, (before.meanAbs - after.meanAbs) * 0.25);
  const worse = (after.tiles || []).map((t, i) => (before.tiles?.[i] && t.mean > before.tiles[i].mean + allowed ? i : -1)).filter(i => i >= 0);
  if (worse.length) return { accept: false, reason: `tile ${worse.join(",")} regressed` };
  return { accept: true, reason: "whole-image error improved without local regression" };
}
const metricsOf = r => ({
  meanAbs: r.meanAbs, inkIoU: r.inkIoU, diffInkPixels: r.diffInkPixels,
  residual: r.residual?.share,
  tiles: (r.tiles || []).map(t => t.mean),
  hotspots: (r.hotspots || []).slice(0, 6),
});

// Measure any source text. The candidate is written next to the input so relative asset paths
// still resolve, then removed; only the render and report stay in the output directory.
async function measureSource(text, { input, ref, outdir, theme, font, tag, raster, scale }) {
  const dir = path.join(outdir, "rounds");
  ensureDir(dir);
  const ext = /\.json$/i.test(input) ? ".scene.json" : ".sema";
  const tmp = path.join(path.dirname(input), `_iterate_${tag}${ext}`);
  const svg = path.join(dir, `${tag}.svg`), png = path.join(dir, `${tag}.png`);
  fs.writeFileSync(tmp, text, "utf8");
  try {
    const comp = await compileFigure({ _: [tmp], o: svg, png, theme, font, raster, scale });
    if (!comp.ok) return { ok: false, errors: comp.errors, file: svg };
    const review = await reviewImages({ ref, cand: png, map: tmp, grid: 16, "--max-mean": GATE.maxMean, "--min-iou": GATE.minIoU });
    return { ok: true, svg, png, review, metrics: comp.metrics, profile: comp.profile, canvas: comp.canvas };
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

const lumOfKey = k => 0.299 * (((k >> 10) & 31) << 3) + 0.587 * (((k >> 5) & 31) << 3) + 0.114 * ((k & 31) << 3);


// Label colour: the reference's dominant ink colour inside a text element's box.
function labelColourEdits({ scene, elements, ref, refSize, hex, toRef }) {
  if (!elements || !elements.length) return [];
  const canvas = { w: Number(scene.canvas?.width) || 0, h: Number(scene.canvas?.height) || 0 };
  const boxes = new Map(elements.filter(e => e.id && e.w > 2 && e.h > 2).map(e => [e.id, e]));
  const nodes = [];
  const walk = list => {
    for (const n of list || []) {
      if (n.id && /^(text|math)$/i.test(String(n.type || ""))) nodes.push(n);
      if (n.children) walk(n.children);
    }
  };
  walk(scene.nodes);
  const edits = [];
  for (const n of nodes) {
    const box = boxes.get(n.id) || [...boxes.entries()].find(([id]) => id.endsWith("." + n.id))?.[1];
    if (!box || !canvas.w) continue;
    if (box.x < -8 || box.y < -8 || box.x + box.w > canvas.w + 8 || box.y + box.h > canvas.h + 8) continue;
    const [qx0, qy0] = toRef(box.x, box.y), [qx1, qy1] = toRef(box.x + box.w, box.y + box.h);
    const x0 = Math.max(0, Math.round(Math.min(qx0, qx1))), x1 = Math.min(refSize.w, Math.round(Math.max(qx0, qx1)));
    const y0 = Math.max(0, Math.round(Math.min(qy0, qy1))), y1 = Math.min(refSize.h, Math.round(Math.max(qy0, qy1)));
    if (x1 - x0 < 3 || y1 - y0 < 3) continue;
    const counts = new Map();
    let ink = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * refSize.w + x) * 4;
      const l = 0.299 * ref[i] + 0.587 * ref[i + 1] + 0.114 * ref[i + 2];
      if (l >= 215) continue;
      ink++;
      const k = ((ref[i] >> 3) << 10) | ((ref[i + 1] >> 3) << 5) | (ref[i + 2] >> 3);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    if (ink < 12) continue;
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!best || lumOfKey(best[0]) >= 215) continue;
    const want = hex(best[0]), fill = String(n.style?.fill || "");
    const same = /^#[0-9a-f]{6}$/i.test(fill)
      && [0, 2, 4].every(o => Math.abs(parseInt(fill.slice(o + 1, o + 3), 16) - parseInt(want.slice(o + 1, o + 3), 16)) <= 24);
    if (same) continue;
    edits.push({
      reason: `label "${(n.text || n.expression || n.id).slice(0, 24)}" is drawn ${fill || "with the default colour"} over reference ink ${want}`,
      hypothesis: `setting the label fill to ${want} makes it read like the reference's text`,
      source: "palette",
      area: ink,
      ops: [{ op: "set", id: n.id, attr: "style.fill", value: want }],
    });
  }
  return edits;
}

// Per-shape colour: the reference tone under the pixels a shape actually covers. Grouping by colour
// alone averages across regions, so a white panel that should be pale blue is outvoted by genuinely
// white areas; sampling inside the shape's own box keeps each decision local.
function shapeColourEdits({ scene, elements, cand, ref, refSize, candidateSize, hex, keyOf, parseKey, toRef }) {
  if (!elements || !elements.length) return [];
  const canvas = { w: Number(scene.canvas?.width) || 0, h: Number(scene.canvas?.height) || 0 };
  if (!canvas.w || !canvas.h) return [];
  const cs = candidateSize;
  const px = cs.w / canvas.w, py = cs.h / canvas.h;
  const boxes = new Map(elements.filter(e => e.id && e.w > 1 && e.h > 1).map(e => [e.id, e]));
  const nodes = [];
  const walk = list => {
    for (const n of list || []) {
      if (n.id && n.style?.fill && !n.children) nodes.push(n);
      if (n.children) walk(n.children);
    }
  };
  walk(scene.nodes);
  const edits = [];
  for (const n of nodes) {
    const box = boxes.get(n.id) || [...boxes.entries()].find(([id]) => id.endsWith("." + n.id))?.[1];
    if (!box) continue;
    if (box.x < -6 || box.y < -6 || box.x + box.w > canvas.w + 6 || box.y + box.h > canvas.h + 6) continue;
    const cur = parseKey(n.style.fill);
    if (cur === null) continue;
    const x0 = Math.max(0, Math.round(box.x * px)), x1 = Math.min(cs.w, Math.round((box.x + box.w) * px));
    const y0 = Math.max(0, Math.round(box.y * py)), y1 = Math.min(cs.h, Math.round((box.y + box.h) * py));
    if (x1 - x0 < 4 || y1 - y0 < 4) continue;
    const counts = new Map();
    let covered = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * cs.w + x) * 4;
      if (keyOf(cand[i], cand[i + 1], cand[i + 2]) !== cur) continue;
      covered++;
      const [fx, fy] = toRef(x / px, y / py);
      const rx = Math.min(refSize.w - 1, Math.max(0, Math.round(fx))), ry = Math.min(refSize.h - 1, Math.max(0, Math.round(fy)));
      const j = (ry * refSize.w + rx) * 4;
      const k = keyOf(ref[j], ref[j + 1], ref[j + 2]);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    if (covered < 60) continue;
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!best) continue;
    const fill = hex(cur), want = hex(best[0]);
    if (fill === want) continue;
    if (lumOfKey(cur) < 215 && lumOfKey(best[0]) >= 215) continue;
    edits.push({
      reason: `${n.id} is filled ${fill}; the reference under it is ${want}`,
      hypothesis: `setting this shape's fill to ${want} matches the reference locally`,
      source: "palette",
      area: covered,
      ops: [{ op: "set", id: n.id, attr: "style.fill", value: want }],
    });
  }
  return edits.sort((a, b) => b.area - a.area).slice(0, 30);
}

// Palette proposals: every fill keeps its role but takes the reference's colour underneath it.
// Sampling runs on rendered pixels rather than node boxes, so nested group transforms and
// clipping cannot put the sample in the wrong place; colour is measured, not guessed.
function paletteEdits({ scene, candidatePng, refFile, elements, fit, candidateSize }) {
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) throw new Error("ffmpeg required for --propose palette");
  const refSize = imageSize(refFile, ffmpeg);
  const ref = rawRgba(ffmpeg, refFile, refSize.w, refSize.h, false);
  const candSize = imageSize(candidatePng, ffmpeg);
  const cand = rawRgba(ffmpeg, candidatePng, candSize.w, candSize.h, false);
  const canvasW = Number(scene.canvas?.width) || candSize.w, canvasH = Number(scene.canvas?.height) || candSize.h;
  const key = (r, g, b) => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
  const hex = k => {
    const p = v => v.toString(16).padStart(2, "0");
    return `#${p(((k >> 10) & 31) << 3)}${p(((k >> 5) & 31) << 3)}${p((k & 31) << 3)}`;
  };
  const parse = c => {
    const m = /^#?([\da-f]{6})$/i.exec(String(c || "").trim());
    if (!m) return null;
    const n = v => parseInt(m[1].slice(v, v + 2), 16);
    return key(n(0), n(2), n(4));
  };
  const sx = refSize.w / candSize.w, sy = refSize.h / candSize.h;
  const tone = new Map();
  const step = Math.max(1, Math.round(Math.sqrt((candSize.w * candSize.h) / 160000)));
  for (let y = 0; y < candSize.h; y += step) for (let x = 0; x < candSize.w; x += step) {
    const i = (y * candSize.w + x) * 4;
    const k = key(cand[i], cand[i + 1], cand[i + 2]);
    const rx = Math.min(refSize.w - 1, Math.round(x * sx)), ry = Math.min(refSize.h - 1, Math.round(y * sy));
    const j = (ry * refSize.w + rx) * 4;
    const rk = key(ref[j], ref[j + 1], ref[j + 2]);
    let slot = tone.get(k);
    if (!slot) tone.set(k, slot = { pixels: 0, ref: new Map() });
    slot.pixels++;
    slot.ref.set(rk, (slot.ref.get(rk) || 0) + 1);
  }
  // Both fills and strokes carry tone, and a wrong outline colour is as visible as a wrong panel.
  const nodesByFill = new Map();
  const walk = list => {
    for (const n of list || []) {
      for (const attr of ["fill", "stroke"]) {
        const k = parse(n.style?.[attr]);
        if (k === null || !n.id) continue;
        const slotKey = `${attr}:${k}`;
        if (!nodesByFill.has(slotKey)) nodesByFill.set(slotKey, { attr, key: k, ids: [] });
        nodesByFill.get(slotKey).ids.push(n.id);
      }
      if (n.children) walk(n.children);
    }
  };
  walk(scene.nodes);
  const total = (candSize.w * candSize.h) / (step * step);
  let hidden = 0;
  const edits = [];
  for (const { attr, key: k, ids } of nodesByFill.values()) {
    const slot = tone.get(k);
    if (!slot || slot.pixels < Math.max(60, total * 0.001)) continue;
    const best = [...slot.ref.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!best) continue;
    const fill = hex(k), want = hex(best[0]);
    if (fill === want) continue;
    // Turning an inked shape white does not correct a colour, it deletes content: the reference
    // area being blank means the element is misplaced or should not exist, which colour cannot fix.
    if (lumOfKey(k) < 215 && lumOfKey(best[0]) >= 215) {
      hidden++;
      continue;
    }
    edits.push({
      reason: `${ids.length} shape(s) with ${attr} ${fill} sit over reference tone ${want}`,
      hypothesis: `setting ${attr}=${want} matches the reference tone under those shapes`,
      source: "palette",
      area: slot.pixels,
      ops: ids.map(id => ({ op: "set", id, attr: `style.${attr}`, value: want })),
    });
  }
  // A label drawn in the background's own colour is invisible to a colour-group sampler: its pixels
  // are the background. Sample the reference's ink inside the label's own box instead, so washed-out
  // text is corrected on measured evidence rather than by eye.
  // Canvas units -> reference pixels. Three transforms stack: the render scale, the frame fit and
  // the ink registration, so sampling cannot use either raster ratio on its own.
  const frame = fit || {};
  const inkFit = frame.ink || { sx: 1, sy: 1, dx: 0, dy: 0 };
  const s0 = Number(frame.scale || 1), dx0 = Number(frame.dx || 0), dy0 = Number(frame.dy || 0);
  const px = candidateSize ? candidateSize.w / canvasW : 1, py = candidateSize ? candidateSize.h / canvasH : 1;
  const toRef = (x, y) => [
    (x * px * s0 + dx0) * Number(inkFit.sx || 1) + Number(inkFit.dx || 0),
    (y * py * s0 + dy0) * Number(inkFit.sy || 1) + Number(inkFit.dy || 0),
  ];
  const labelEdits = labelColourEdits({ scene, elements, ref, refSize, hex, toRef });
  const parseKey = c => {
    const m = /^#?([\da-f]{6})$/i.exec(String(c || "").trim());
    return m ? key(parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)) : null;
  };
  const shapeEdits = elements
    ? shapeColourEdits({ scene, elements, cand, ref, refSize, candidateSize: candSize, hex, keyOf: key, parseKey, toRef })
    : [];
  if (hidden) announce(`palette: ${hidden} colour group(s) sit over blank reference area — that is content placement, not colour, so they are left to --propose align`);
  return edits.concat(labelEdits, shapeEdits).sort((a, b) => b.area - a.area);
}

// Alignment proposals (measurement-based) become shift edits; each is still gated per round.
function alignEdits({ source, candidatePng, ref, root, search, factor = 1, types = "" }) {
  const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "align.mjs");
  const r = run(process.execPath, [script, source, "--ref", ref, "--cand", candidatePng, "--shift", String(search), ...(types ? ["--types", types] : []), "--json"], { cwd: root });
  if (r.status !== 0) throw new Error("align.mjs failed: " + String(r.stderr || "").slice(0, 300));
  const parsed = JSON.parse(r.stdout);
  return (parsed.items || []).filter(i => i.moved && i.patchable !== false && (i.line || i.id)).sort((a, b) => (b.rowGain + b.colGain) - (a.rowGain + a.colGain)).map(i => ({
    reason: `hotspot at ${i.id || "line " + i.line} (${i.type} "${i.label}") is offset${i.macro ? ` (macro ${i.macro}; use line ${i.line})` : ""}`,
    hypothesis: `moving "${i.label}" by dx=${i.dx} dy=${i.dy} aligns its ink profile with the reference`,
    source: "align.mjs",
    // Scene nodes are addressed by id, DSL atoms by source line. A macro-expanded atom is
    // addressed by its `use` line (align.mjs already remapped it), never by its expanded id.
    // Proposals are measured in reference pixels; source coordinates are canvas units.
    ops: [i.id && !i.macro
      ? { op: "shift", id: i.id, dx: Math.round(i.dx * factor), dy: Math.round(i.dy * factor) }
      : { op: "shift", line: i.line, dx: Math.round(i.dx * factor), dy: Math.round(i.dy * factor) }],
  }));
}

// Removal proposals: candidate ink that lands on blank reference is content the reference does not
// have. Each element whose own box is mostly unexplained ink becomes one remove hypothesis; the
// whole-image gate still decides, so a box that merely overlaps other content is rejected there.
function removeEdits({ elements, candidatePng, refFile, fit, candidateSize, canvas }) {
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) throw new Error("ffmpeg required for --propose remove");
  const refSize = imageSize(refFile, ffmpeg);
  const ref = rawRgba(ffmpeg, refFile, refSize.w, refSize.h, false);
  const candSize = imageSize(candidatePng, ffmpeg);
  const cand = rawRgba(ffmpeg, candidatePng, candSize.w, candSize.h, false);
  const canvasW = Number(canvas?.w) || candSize.w, canvasH = Number(canvas?.h) || candSize.h;
  const frame = fit || {};
  const inkFit = frame.ink || { sx: 1, sy: 1, dx: 0, dy: 0 };
  const s0 = Number(frame.scale || 1), dx0 = Number(frame.dx || 0), dy0 = Number(frame.dy || 0);
  const px = candSize.w / canvasW, py = candSize.h / canvasH;
  // Candidate pixels -> reference pixels through the same registration the gate measured with.
  const toRef = (x, y) => [
    (x * s0 + dx0) * Number(inkFit.sx || 1) + Number(inkFit.dx || 0),
    (y * s0 + dy0) * Number(inkFit.sy || 1) + Number(inkFit.dy || 0),
  ];
  const lum = (buf, i) => 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
  const edits = [];
  for (const el of elements || []) {
    if (!el || !(el.id || el.line) || !(el.w > 0 && el.h > 0)) continue;
    const x0 = Math.max(0, Math.floor(el.x * px)), x1 = Math.min(candSize.w - 1, Math.ceil((el.x + el.w) * px));
    const y0 = Math.max(0, Math.floor(el.y * py)), y1 = Math.min(candSize.h - 1, Math.ceil((el.y + el.h) * py));
    if (x1 < x0 || y1 < y0) continue;
    let ink = 0, stray = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = (y * candSize.w + x) * 4;
      if (lum(cand, i) >= 215) continue;
      ink++;
      const [fx0, fy0] = toRef(x, y);
      const fx = Math.min(refSize.w - 1, Math.max(0, Math.round(fx0)));
      const fy = Math.min(refSize.h - 1, Math.max(0, Math.round(fy0)));
      const j = (fy * refSize.w + fx) * 4;
      if (lum(ref, j) >= 215) stray++;
    }
    if (ink < 12 || stray / ink < 0.6) continue;
    const where = el.id || "line " + el.line;
    edits.push({
      reason: `${el.type} ${where} draws ${stray}/${ink} ink pixels over blank reference`,
      hypothesis: `removing ${el.type} ${where} drops content the reference does not have`,
      source: "remove",
      area: stray,
      ops: [el.id ? { op: "remove", id: el.id } : { op: "remove", line: el.line }],
    });
  }
  return edits.sort((a, b) => b.area - a.area);
}

// Missing-content proposals: reference ink with no candidate ink is content the replica never
// drew. Dense regions become a filled rect, thin ones a line; sparse regions (text, complex
// shapes) are left to a person because a solid block there would hurt more than it helps.
function addEdits({ candidatePng, refFile, fit, candidateSize, canvas, isScene, lastLine }) {
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) throw new Error("ffmpeg required for --propose add");
  const refSize = imageSize(refFile, ffmpeg);
  const ref = rawRgba(ffmpeg, refFile, refSize.w, refSize.h, false);
  const candSize = imageSize(candidatePng, ffmpeg);
  const cand = rawRgba(ffmpeg, candidatePng, candSize.w, candSize.h, false);
  const canvasW = Number(canvas?.w) || candSize.w, canvasH = Number(canvas?.h) || candSize.h;
  const frame = fit || {};
  const inkFit = frame.ink || { sx: 1, sy: 1, dx: 0, dy: 0 };
  const s0 = Number(frame.scale || 1), dx0 = Number(frame.dx || 0), dy0 = Number(frame.dy || 0);
  const px = candSize.w / canvasW, py = candSize.h / canvasH;
  const toRef = (x, y) => [
    (x * s0 + dx0) * Number(inkFit.sx || 1) + Number(inkFit.dx || 0),
    (y * s0 + dy0) * Number(inkFit.sy || 1) + Number(inkFit.dy || 0),
  ];
  const toCanvas = (rx, ry) => [
    (((rx - Number(inkFit.dx || 0)) / Number(inkFit.sx || 1) - dx0) / s0) / px,
    (((ry - Number(inkFit.dy || 0)) / Number(inkFit.sy || 1) - dy0) / s0) / py,
  ];
  const lum = (buf, i) => 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
  const CELL = 8;
  // Two kinds of missing content: dark/mid ink the candidate never drew, and pale fills the
  // candidate left as background. They are clustered separately so a panel and the text on it
  // never merge into one solid block.
  const inkCells = new Map(), bgCells = new Map();
  const addCell = (map, x, y, j) => {
    const key = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
    let c = map.get(key);
    if (!c) map.set(key, c = { n: 0, x0: x, y0: y, x1: x, y1: y, colors: new Map() });
    c.n++;
    if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x;
    if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
    const k = ((ref[j] >> 3) << 10) | ((ref[j + 1] >> 3) << 5) | (ref[j + 2] >> 3);
    c.colors.set(k, (c.colors.get(k) || 0) + 1);
  };
  for (let y = 0; y < candSize.h; y++) for (let x = 0; x < candSize.w; x++) {
    const i = (y * candSize.w + x) * 4;
    const [fx0, fy0] = toRef(x, y);
    const fx = Math.min(refSize.w - 1, Math.max(0, Math.round(fx0))), fy = Math.min(refSize.h - 1, Math.max(0, Math.round(fy0)));
    const j = (fy * refSize.w + fx) * 4;
    const la = lum(ref, j), lb = lum(cand, i);
    if (lb >= 235 && la < 215) addCell(inkCells, x, y, j);
    else if (la >= 215 && lb >= 215) {
      const d = (Math.abs(ref[j] - cand[i]) + Math.abs(ref[j + 1] - cand[i + 1]) + Math.abs(ref[j + 2] - cand[i + 2])) / 3;
      if (d > 12) addCell(bgCells, x, y, j);
    }
  }
  const hex = k => {
    const p = v => v.toString(16).padStart(2, "0");
    return `#${p(((k >> 10) & 31) << 3)}${p(((k >> 5) & 31) << 3)}${p((k & 31) << 3)}`;
  };
  const components = (cells) => {
    const seen = new Set(), comps = [];
    for (const key of cells.keys()) {
      if (seen.has(key)) continue;
      const stack = [key];
      seen.add(key);
      const comp = { n: 0, x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, colors: new Map() };
      while (stack.length) {
        const k = stack.pop();
        const c = cells.get(k);
        comp.n += c.n;
        comp.x0 = Math.min(comp.x0, c.x0); comp.y0 = Math.min(comp.y0, c.y0);
        comp.x1 = Math.max(comp.x1, c.x1); comp.y1 = Math.max(comp.y1, c.y1);
        for (const [ck, cv] of c.colors) comp.colors.set(ck, (comp.colors.get(ck) || 0) + cv);
        const [cx, cy] = k.split(",").map(Number);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nk = `${cx + dx},${cy + dy}`;
          if (!seen.has(nk) && cells.has(nk)) { seen.add(nk); stack.push(nk); }
        }
      }
      comps.push(comp);
    }
    return comps;
  };
  const edits = [];
  let seq = 0;
  const all = [...components(inkCells).map(c => ({ ...c, kind: "ink" })), ...components(bgCells).map(c => ({ ...c, kind: "bg" }))];
  for (const c of all.sort((a, b) => b.n - a.n).slice(0, 8)) {
    if (c.n < 24) continue;
    const area = (c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1);
    const density = c.n / Math.max(1, area);
    const best = [...c.colors.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!best) continue;
    const color = hex(best[0]);
    const [ax, ay] = toCanvas(c.x0, c.y0), [bx, by] = toCanvas(c.x1 + 1, c.y1 + 1);
    const x = Math.round(Math.min(ax, bx) * 2) / 2, y = Math.round(Math.min(ay, by) * 2) / 2;
    const w = Math.round((Math.max(ax, bx) - Math.min(ax, bx)) * 2) / 2, h = Math.round((Math.max(ay, by) - Math.min(ay, by)) * 2) / 2;
    if (!(w > 0 && h > 0)) continue;
    const thinH = c.kind === "ink" && h <= 5 && w >= 3 * h, thinV = c.kind === "ink" && w <= 5 && h >= 3 * w;
    if (!(density >= 0.5 || thinH || thinV)) continue;
    const where = `(${Math.round(x)},${Math.round(y)}) ${Math.round(w)}x${Math.round(h)}`;
    let ops, what;
    if (thinH || thinV) {
      const sw = Math.max(1, Math.round(Math.min(w, h) * 10) / 10);
      const x1 = x, y1 = y + h / 2, x2 = x + w, y2 = y + h / 2;
      what = "line";
      ops = isScene
        ? [{ op: "add", value: { type: "line", id: `add_${++seq}`, x1, y1, x2, y2, style: { stroke: color, strokeWidth: sw } } }]
        : [{ op: "insert", line: lastLine, text: `line x1=${x1} y1=${y1} x2=${x2} y2=${y2} stroke=${color} sw=${sw}` }];
      if (thinV) {
        ops = isScene
          ? [{ op: "add", value: { type: "line", id: `add_${++seq}`, x1: x + w / 2, y1: y, x2: x + w / 2, y2: y + h, style: { stroke: color, strokeWidth: sw } } }]
          : [{ op: "insert", line: lastLine, text: `line x1=${x + w / 2} y1=${y} x2=${x + w / 2} y2=${y + h} stroke=${color} sw=${sw}` }];
      }
    } else {
      what = "rect";
      ops = isScene
        ? [{ op: "add", value: { type: "rect", id: `add_${++seq}`, x, y, width: w, height: h, style: { fill: color, stroke: "none" } } }]
        : [{ op: "insert", line: lastLine, text: `rect x=${x} y=${y} w=${w} h=${h} rx=0 fill=${color} stroke=none` }];
    }
    edits.push({
      reason: c.kind === "bg"
        ? `reference fill at ${where} differs from the candidate background (${c.n} px, density ${density.toFixed(2)})`
        : `reference ink at ${where} has no candidate ink (${c.n} px, density ${density.toFixed(2)})`,
      hypothesis: `adding a ${what} ${color} at ${where} covers content the replica never drew`,
      source: "add",
      area: c.n,
      ops,
    });
  }
  return edits;
}
// Text tracking is a whole-figure property: the same font measures wider in one rasteriser than
// another, so every label drifts a fraction of a percent and each glyph edge lands beside the
// reference's. The size of that drift is a measurement, not a taste, so the width of the text is
// searched and the winner has to survive the same gate as any other round.
function textNodes(scene) {
  const out = [];
  const walk = node => {
    if (node && node.type === "text" && typeof node.id === "string") out.push(node);
    for (const child of node?.children || []) walk(child);
  };
  for (const node of scene?.nodes || []) walk(node);
  return out;
}

function trackingEdit(scene, delta) {
  const ops = textNodes(scene).filter(n => n.style && /^[A-Za-z]/.test(n.text || "")).map(n => ({
    op: "set", id: n.id, attr: "style.letterSpacing", value: round(Number(n.style.letterSpacing || 0) + delta),
  }));
  return ops.length ? {
    reason: "text is drawn at a different width than the reference sets it",
    hypothesis: `shifting every label's tracking by ${delta} px lines its glyph edges up with the reference`,
    source: "tracking",
    ops,
  } : null;
}

async function trackingEditMeasured({ scene, baseline, deltas, measure }) {
  let best = null;
  for (const delta of deltas) {
    const edit = trackingEdit(scene, delta);
    if (!edit) continue;
    const { text } = applyEdit(JSON.stringify(scene), edit, structuredClone(scene));
    const trial = await measureSource(text, { ...measure, tag: "track" + String(delta).replace(".", "_").replace("-", "m") });
    if (!trial.ok) continue;
    if (best === null || trial.review.meanAbs < best.review.meanAbs) best = { delta, edit, review: trial.review };
  }
  if (!best || best.review.meanAbs >= baseline.review.meanAbs - 0.01) return { edit: null, probe: best };
  return { edit: best.edit, probe: best };
}

export async function iterate(opts) {
  const input = path.resolve(opts.input || opts._[0] || "");
  if (!input || !fs.existsSync(input)) throw new Error("input file required");
  const root = findRoot();
  const outdir = path.resolve(opts.outdir || path.join(path.dirname(input), "iterate_out"));
  ensureDir(outdir);
  const roundsBudget = Math.max(1, Number(opts.rounds || 5));
  const renderBudget = Math.max(1, Number(opts["render-budget"] || 24));
  const minGain = Number(opts["min-gain"] || 0.005);
  const theme = opts.theme || "original", font = opts.font || "arial";
  const design = !!opts.design;
  const isScene = /\.json$/i.test(input);
  const originalText = fs.readFileSync(input, "utf8");
  const baseScene = isScene ? JSON.parse(originalText) : null;
  // --design without a reference is warning-driven refinement: lint/style-audit/geometry
  // proposals need no pixels, so it works on description-only figures.
  if (design && !opts.ref) {
    return await designIterate(opts, { input, originalText, outdir, roundsBudget, theme, font, isScene, baseScene });
  }
  const ref = path.resolve(opts.ref || "");
  if (!opts.ref || !fs.existsSync(ref)) throw new Error("--ref reference image required (or pass --design for warning-driven refinement)");
  let edits = [];
  if (opts.edits) {
    const spec = JSON.parse(fs.readFileSync(path.resolve(opts.edits), "utf8"));
    edits = Array.isArray(spec) ? spec : spec.edits || [];
  }
  let renders = 0;
  const raster = !!opts.raster;
  // A replica authored on a smaller canvas is still vector: rendering it at the reference's pixel
  // density compares drawings, not the resolution someone happened to export at.
  const refSize = imageSize(ref, which("ffmpeg"));
  const canvasW = isScene ? Number(baseScene.canvas?.width) || 0 : 0;
  const autoScale = canvasW ? Math.min(4, Math.max(1, Math.round(refSize.w / canvasW))) : 1;
  const scale = String(opts.scale || "").toLowerCase() === "auto" ? autoScale : Math.max(1, Number(opts.scale || 1));
  const baseline = await measureSource(originalText, { input, ref, outdir, theme, font, raster, tag: "r000", scale });
  renders++;
  if (!baseline.ok) throw new Error("baseline does not compile: " + baseline.errors.join("; "));
  if (opts.propose === "palette") {
    if (!isScene) throw new Error("--propose palette works on Scene inputs (fills are node styles)");
    const { elements } = await loadElements(input, root);
    const proposals = paletteEdits({ scene: baseScene, candidatePng: baseline.png, refFile: ref, elements,
      fit: baseline.review.candidateFit, candidateSize: baseline.review.candidateSize });
    // A palette is harmonised as one decision: colour shifts trade ink for tone, so they are
    // judged together instead of one colour at a time.
    edits = opts["batch-palette"] && proposals.length
      ? [{ reason: "palette drift against the reference", hypothesis: `adopting ${proposals.length} sampled fills matches the reference tone`, source: "palette", ops: proposals.flatMap(p => p.ops) }]
      : edits.concat(proposals);
    announce(`palette proposals: ${edits.length}`);
  }
  if (opts.propose === "align") {
    // A candidate rendered at a different size still yields usable proposals; they must be
    // converted from reference pixels to canvas units before they reach the source.
    const factor = baseline.canvas?.w ? baseline.canvas.w / baseline.review.width : 1;
    edits = edits.concat(alignEdits({ source: input, candidatePng: baseline.png, ref, root, factor, types: opts["align-types"] || "", search: Math.max(1, Math.min(24, Number(opts["align-shift"] || 8))) }));
    announce(`align proposals: ${edits.length}`);
  }
  if (opts.propose === "remove") {
    const { elements, canvas } = await loadElements(input, root);
    const proposals = removeEdits({ elements, candidatePng: baseline.png, refFile: ref,
      fit: baseline.review.candidateFit, candidateSize: baseline.review.candidateSize,
      canvas: canvas || baseline.canvas });
    edits = edits.concat(proposals);
    announce(`remove proposals: ${edits.length}`);
  }
  if (opts.propose === "add") {
    const { canvas } = await loadElements(input, root);
    const lastLine = originalText.split(/\r?\n/).length;
    const proposals = addEdits({ candidatePng: baseline.png, refFile: ref,
      fit: baseline.review.candidateFit, candidateSize: baseline.review.candidateSize,
      canvas: canvas || baseline.canvas, isScene, lastLine });
    edits = edits.concat(proposals);
    announce(`add proposals: ${edits.length}`);
  }
  if (opts.propose === "tracking") {
    if (!isScene) throw new Error("--propose tracking works on Scene inputs (tracking is a node style)");
    const probe = await trackingEditMeasured({ scene: baseScene, baseline, deltas: [-0.24, -0.12, 0.12, 0.24],
      measure: { input, ref, outdir, theme, font, raster, scale } });
    if (probe.edit) { edits = edits.concat(probe.edit); announce(`tracking proposal: ${probe.probe.delta} px (meanAbs ${baseline.review.meanAbs.toFixed(2)} -> ${probe.probe.review.meanAbs.toFixed(2)})`); }
    else announce(`tracking: no delta beat the baseline${probe.probe ? ` (best ${probe.probe.delta} px at ${probe.probe.review.meanAbs.toFixed(2)})` : ""}`);
  }
  if (!edits.length) throw new Error("no edits: pass --edits <json> or --propose add|align|palette|remove|tracking");
  const allowScaled = !!opts["allow-scaled"];
  if (baseline.review.candidateScaled && !allowScaled) throw new Error(`candidate ${baseline.review.width}x${baseline.review.height} is not at reference size; iterate at native size only (--allow-scaled for hold-out checks, not for delivery)`);

  let best = { text: originalText, scene: baseScene, review: baseline.review, tag: "r000" };
  const rounds = [];
  let index = 0, spent = 1;
  while (index < edits.length && rounds.length < roundsBudget && renders < renderBudget) {
    const edit = edits[index++];
    let applied;
    try {
      applied = applyEdit(best.text, edit, best.scene);
    } catch (e) {
      rounds.push({ round: rounds.length + 1, edit, decision: "invalid-edit", reason: e.message, before: metricsOf(best.review), after: null });
      continue;
    }
    const tag = `r${String(rounds.length + 1).padStart(3, "0")}`;
    const next = await measureSource(applied.text, { input, ref, outdir, theme, font, raster, tag, scale });
    renders++;
    const profile = edit.source === "palette" ? "palette" : "geometry";
    const gain = profile === "palette" ? Math.max(minGain, 0.05) : minGain;
    const verdict = next.ok ? decide(best.review, next.review, gain, profile) : { accept: false, reason: "candidate did not compile: " + next.errors.join("; ") };
    const entry = {
      round: rounds.length + 1, edit, decision: verdict.accept ? "accept" : "reject", reason: verdict.reason,
      before: metricsOf(best.review), after: next.ok ? metricsOf(next.review) : null,
      delta: next.ok ? round(next.review.meanAbs - best.review.meanAbs) : null,
      artifact: next.file,
    };
    // Design figures are judged by a person; metrics only inform that judgement.
    if (design && verdict.accept) entry.decision = "advisory-accept", entry.humanReview = true;
    if (verdict.accept) {
      best = { text: applied.text, scene: applied.scene ?? best.scene, review: next.review, tag };
    }
    rounds.push(entry);
  }
  const stoppedBy = index >= edits.length ? "edits-exhausted" : rounds.length >= roundsBudget ? "round-budget" : "render-budget";
  const accepted = rounds.filter(r => r.decision === "accept" || r.decision === "advisory-accept").length;
  const report = {
    kind: "semagram-iterate/1", input, ref, mode: design ? "design" : "replica",
    scaled: !!baseline.review.candidateScaled,
    budget: { rounds: roundsBudget, renders: renderBudget, used: renders },
    gate: GATE, minGain, stoppedBy,
    baseline: { metrics: metricsOf(baseline.review), pass: baseline.review.pass },
    rounds, accepted, rejected: rounds.filter(r => r.decision === "reject").length,
    final: {
      metrics: metricsOf(best.review), pass: best.review.pass,
      residualHotspots: (best.review.hotspots || []).slice(0, 8),
      source: path.join(outdir, "best" + (isScene ? ".scene.json" : ".sema")),
    },
    artifacts: outdir,
    limitations: "The gate compares pixels to one reference; it cannot judge scientific meaning, and design figures still need a person.",
  };
  fs.writeFileSync(path.join(outdir, "report.json"), JSON.stringify(report, null, 1));
  // The saved copy lives somewhere else than the input, so relative asset paths must be rebased or
  // the figure that passed measurement will not compile from where it was saved.
  fs.writeFileSync(report.final.source, rebaseAssets(best.text, path.dirname(input), outdir), "utf8");
  if (opts.write) fs.writeFileSync(input, best.text, "utf8");
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const rep = await iterate(opts);
    if (opts.json) console.log(JSON.stringify(rep));
    else if (rep.mode === "design" && rep.design) {
      console.log(`ITERATE design ${rep.input}  score ${rep.baseline.score} -> ${rep.final.score}  accepted ${rep.accepted}/${rep.rounds.length}  stopped by ${rep.stoppedBy}`);
      for (const r of rep.rounds) console.log(`  [${r.decision === "accept" ? " ok " : r.decision === "reject" ? "drop" : r.decision}] ${r.round}. ${r.reason}`);
      console.log(`  best source: ${rep.final.source}${opts.write ? " (written to input)" : " (pass --write to replace the input)"}`);
    } else {
      console.log(`ITERATE gate ${rep.final.pass ? "PASS" : "BELOW"} ${rep.input}  ${rep.baseline.metrics.meanAbs} -> ${rep.final.metrics.meanAbs}  accepted ${rep.accepted}/${rep.rounds.length}  stopped by ${rep.stoppedBy}`);
      const rs = rep.final.metrics.residual;
      if (rs) console.log(`  residual: missing=${rs.missingInk}% extra=${rs.extraInk}% inkTone=${rs.toneInInk}% bgTone=${rs.backgroundTone}% shade=${rs.shade}%`);
      for (const r of rep.rounds) {
        const d = r.delta === null || r.delta === undefined ? "n/a" : (r.delta > 0 ? "+" : "") + r.delta;
        console.log(`  [${r.decision === "accept" ? " ok " : r.decision === "reject" ? "drop" : r.decision}] ${r.round}. ${r.reason}; MAE ${r.before.meanAbs} -> ${r.after ? r.after.meanAbs : "n/a"} (${d})`);
      }
      if (rep.final.residualHotspots.length) {
        const where = n => n.id || (n.line ? "L" + n.line : n.type);
        const text = rep.final.residualHotspots.map(h => `(${h.x},${h.y})${h.near?.length ? "→" + h.near.map(where).join(",") : ""}`).join(" ");
        console.log("  residual: " + text);
      }
      console.log(`  best source: ${rep.final.source}${opts.write ? " (written to input)" : " (pass --write to replace the input)"}`);
    }
    if (opts.strict && rep.final.pass === false) process.exitCode = 1;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
