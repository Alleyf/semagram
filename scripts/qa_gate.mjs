#!/usr/bin/env node
// QA gate for the replication / generation benchmark sets: the computable layout and legibility
// checks a figure must pass before a round PR can merge.
//
//   overflow        text/math atoms that run past their container (panel/zone/rect) or the canvas
//   textOverlap     two text/math atoms whose boxes overlap
//   textLineCross   a stroke (line/path/polyline) crossing a text/math box
//   arrowThroughNode a stroke crossing a solid shape it does not start/end in
//   codeResidue     [native code], function(...), literal backslash, pseudo-LaTeX, disclaimers
//   elementCount    editable vector elements within the complexity cap
//
// Usage:
//   node scripts/qa_gate.mjs <src.sema> [--json]
//   node scripts/qa_gate.mjs --set dev|holdout|all [--json] [--out file]
//   node scripts/qa_gate.mjs --set all --freeze
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEngine } from "../bin/semagram.mjs";
import { dslAtoms } from "../bin/geometry.mjs";
import { analyzeGeometry } from "../src/core/geometry.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SPLIT_FILE = path.join(root, "docs/validation/benchmark_split.json");
const BASELINE_FILE = path.join(root, "docs/validation/qa_gate/baseline.json");

const area = (b) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const interArea = (a, b) => {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
  const h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  return w > 0 && h > 0 ? w * h : 0;
};
const inside = (p, b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
const polyArea = (pts) => {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s) / 2;
};
// Convex polygon intersection (Sutherland–Hodgman) — used for rotated text boxes so adjacent
// slanted labels are not reported as overlapping when their glyphs do not touch.
const clipPoly = (subject, clip) => {
  let out = subject;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length];
    const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const input = out; out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length];
      const sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) {
        const t = sp / (sp - sq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
  }
  return out;
};
const polyOverlap = (a, b) => {
  const inter = clipPoly(a, b);
  return inter.length >= 3 ? polyArea(inter) : 0;
};
const segHitsBox = (p, q, b, shrink = 1.5) => {
  const x0 = b[0] + shrink, y0 = b[1] + shrink, x1 = b[2] - shrink, y1 = b[3] - shrink;
  if (x1 <= x0 || y1 <= y0) return false;
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const clip = (pp, qq) => {
    if (pp === 0) return qq >= 0;
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, p[0] - x0) && clip(dx, x1 - p[0]) && clip(-dy, p[1] - y0) && clip(dy, y1 - p[1]);
};
// Sample a path into a polyline (curves are sampled so a crossing test sees the curve).
function samplePath(d) {
  const tokens = String(d).match(/[A-Za-z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) || [];
  const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  const pts = [];
  let i = 0, cmd = null, cx = 0, cy = 0, sx = 0, sy = 0;
  const push = (x, y) => { if (!pts.length || Math.hypot(x - pts[pts.length - 1][0], y - pts[pts.length - 1][1]) > 1e-6) pts.push([x, y]); };
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === null) break;
    if (cmd === "Z" || cmd === "z") { cx = sx; cy = sy; cmd = null; continue; }
    const upper = cmd.toUpperCase(), rel = cmd !== upper, k = arity[upper];
    if (k === undefined || i + k > tokens.length) break;
    const a = tokens.slice(i, i + k).map(Number);
    i += k;
    const pt = (ix) => [rel ? cx + a[ix] : a[ix], rel ? cy + a[ix + 1] : a[ix + 1]];
    if (upper === "M") { [cx, cy] = pt(0); sx = cx; sy = cy; push(cx, cy); cmd = rel ? "l" : "L"; }
    else if (upper === "L" || upper === "T") { [cx, cy] = pt(0); push(cx, cy); }
    else if (upper === "H") { cx = rel ? cx + a[0] : a[0]; push(cx, cy); }
    else if (upper === "V") { cy = rel ? cy + a[0] : a[0]; push(cx, cy); }
    else if (upper === "Q") {
      const [x1, y1] = pt(0), [x2, y2] = pt(2);
      for (let t = 0.25; t < 1; t += 0.25) { const u = 1 - t; push(u * u * cx + 2 * u * t * x1 + t * t * x2, u * u * cy + 2 * u * t * y1 + t * t * y2); }
      cx = x2; cy = y2; push(cx, cy);
    } else if (upper === "C") {
      const [x1, y1] = pt(0), [x2, y2] = pt(2), [x3, y3] = pt(4);
      for (let t = 0.25; t < 1; t += 0.25) { const u = 1 - t; push(u ** 3 * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3); }
      cx = x3; cy = y3; push(cx, cy);
    } else if (upper === "S") { const [x2, y2] = pt(2); cx = x2; cy = y2; push(cx, cy); }
    else if (upper === "A") { const [ex, ey] = pt(5); cx = ex; cy = ey; push(cx, cy); }
  }
  const segs = [];
  for (let k = 1; k < pts.length; k++) segs.push([pts[k - 1], pts[k]]);
  return segs;
}

// Connector strokes read back from the compiled SVG: <line>/<path>/<polyline> outside
// data-prim / transform groups (illustration, icon, module internals are not connectors).
function svgStrokes(svg) {
  const out = [];
  const stack = [];
  const re = /<(\/?)(g|line|path|polyline)\b([^>]*?)(\/?)>/g;
  let m;
  while ((m = re.exec(svg))) {
    const closing = m[1] === "/", tag = m[2], attrs = m[3], selfClose = m[4] === "/";
    if (tag === "g") {
      if (closing) stack.pop();
      else if (!selfClose) stack.push(/data-prim=|transform=/.test(attrs));
      continue;
    }
    if (closing || stack.some(Boolean)) continue;
    const overlay = /data-overlay="1"/.test(attrs);
    if (tag === "line") {
      const x1 = Number((/\bx1="([-\d.]+)"/.exec(attrs) || [])[1]), y1 = Number((/\by1="([-\d.]+)"/.exec(attrs) || [])[1]);
      const x2 = Number((/\bx2="([-\d.]+)"/.exec(attrs) || [])[1]), y2 = Number((/\by2="([-\d.]+)"/.exec(attrs) || [])[1]);
      if ([x1, y1, x2, y2].every(Number.isFinite)) out.push({ tag: "line", segs: [[[x1, y1], [x2, y2]]], at: m.index, overlay });
    } else if (tag === "path") {
      if (/fill="(?!none)/.test(attrs) && !/fill="none"/.test(attrs)) continue;
      const d = (/ d="([^"]+)"/.exec(attrs) || [])[1];
      if (!d) continue;
      const segs = samplePath(d);
      if (segs.length) out.push({ tag: "path", segs, at: m.index, overlay });
    } else if (tag === "polyline") {
      const pts = String((/points="([^"]+)"/.exec(attrs) || [])[1] || "").trim().split(/\s+/).map((p) => p.split(",").map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));
      const segs = [];
      for (let k = 1; k < pts.length; k++) segs.push([pts[k - 1], pts[k]]);
      if (segs.length) out.push({ tag: "polyline", segs, at: m.index, overlay });
    }
  }
  return out;
}

// Solid shapes in the compiled SVG with their document position and fill opacity, so a stroke
// that is covered by a later opaque shape (z-order) is not reported as crossing it.
function svgShapes(svg) {
  const out = [];
  const re = /<(rect|circle|ellipse|polygon)\b([^>]*?)\/?>/g;
  let m;
  while ((m = re.exec(svg))) {
    const tag = m[1], attrs = m[2];
    const fill = (/ fill="([^"]*)"/.exec(attrs) || [])[1] || "";
    const op = Number((/ fill-opacity="([^"]*)"/.exec(attrs) || [])[1] ?? 1);
    let box = null;
    if (tag === "rect") {
      const x = Number((/ x="([-\d.]+)"/.exec(attrs) || [])[1]), y = Number((/ y="([-\d.]+)"/.exec(attrs) || [])[1]);
      const w = Number((/ width="([-\d.]+)"/.exec(attrs) || [])[1]), h = Number((/ height="([-\d.]+)"/.exec(attrs) || [])[1]);
      if ([x, y, w, h].every(Number.isFinite)) box = [x, y, x + w, y + h];
    } else if (tag === "circle") {
      const cx = Number((/ cx="([-\d.]+)"/.exec(attrs) || [])[1]), cy = Number((/ cy="([-\d.]+)"/.exec(attrs) || [])[1]), r = Number((/ r="([-\d.]+)"/.exec(attrs) || [])[1]);
      if ([cx, cy, r].every(Number.isFinite)) box = [cx - r, cy - r, cx + r, cy + r];
    } else if (tag === "ellipse") {
      const cx = Number((/ cx="([-\d.]+)"/.exec(attrs) || [])[1]), cy = Number((/ cy="([-\d.]+)"/.exec(attrs) || [])[1]);
      const rx = Number((/ rx="([-\d.]+)"/.exec(attrs) || [])[1]), ry = Number((/ ry="([-\d.]+)"/.exec(attrs) || [])[1]);
      if ([cx, cy, rx, ry].every(Number.isFinite)) box = [cx - rx, cy - ry, cx + rx, cy + ry];
    } else if (tag === "polygon") {
      const pts = String((/ points="([^"]+)"/.exec(attrs) || [])[1] || "").trim().split(/\s+/).map((p) => p.split(",").map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));
      if (pts.length >= 3) { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
    }
    if (box) out.push({ tag, box, opaque: Boolean(fill) && fill !== "none" && fill !== "transparent" && op >= 0.85, at: m.index });
  }
  return out;
}

export function qaOf(input, { engine, theme = "original" } = {}) {
  const src = fs.readFileSync(input, "utf8");
  const eng = engine || loadEngine();
  const data = dslAtoms(eng, src, theme);
  const geo = analyzeGeometry(data);
  const compiled = eng.compile(src, { theme });
  const strokes = svgStrokes(compiled.svg || "");
  const cw = data.canvas?.width || 0, ch = data.canvas?.height || 0;
  const atoms = data.atoms;
  const texts = atoms.filter((a) => a.kind === "text" && a.box && a.text);
  const solids = atoms.filter((a) => a.kind === "shape" && a.box);
  const containers = solids.filter((a) => /^(panel|zone|rect)$/.test(a.type) && area(a.box) > cw * ch * 0.03 && area(a.box) < cw * ch * 0.98);

  // A label made only of baseline punctuation ("...", "·", "-", "_", "~", "=") has no ascender:
  // its visible glyphs sit in a thin band just above the baseline, not the full em box.
  const baselineOnly = (t) => /^[.\-–—_·~=+*:;,]+$/.test(String(t.text || "").trim());
  const glyphBox = (t) => {
    if (baselineOnly(t)) return [t.box[0], t.box[3] - t.fontSize * 0.35, t.box[2], t.box[3]];
    // Math boxes span a full em above the baseline; the visible glyphs stop at cap height.
    if (t.type === "math") return [t.box[0], t.box[1] + t.fontSize * 0.22, t.box[2], t.box[3]];
    return t.box;
  };
  // 1) overflow: text box centre inside a container (or canvas) but box runs past its edge
  const overflow = [];
  for (const t of texts) {
    if (t.clip) continue;
    const gb = glyphBox(t);
    const cx = (gb[0] + gb[2]) / 2, cy = (gb[1] + gb[3]) / 2;
    let host = null;
    for (const c of containers) {
      if (!inside([cx, cy], c.box)) continue;
      // A label that straddles the container edge (a header above the panel, a caption below it)
      // is not "inside" the container; only text mostly inside can overflow it.
      const frac = interArea(gb, c.box) / Math.max(1, area(gb));
      if (frac >= 0.7) { host = c; break; }
    }
    if (host) {
      const over = Math.max(host.box[0] - gb[0], gb[3] - host.box[3], gb[2] - host.box[2], host.box[1] - gb[1]);
      if (over > 3) overflow.push({ text: String(t.text).slice(0, 30), over: Math.round(over * 10) / 10, at: [Math.round(gb[0]), Math.round(gb[1])], host: host.box.map(Math.round) });
    } else if (cw && ch) {
      const over = Math.max(-gb[0], gb[3] - ch, gb[2] - cw, -gb[1]);
      if (over > 3) overflow.push({ text: String(t.text).slice(0, 30), over: Math.round(over * 10) / 10, canvas: true, at: [Math.round(gb[0]), Math.round(gb[1])] });
    }
  }

  // Glyph body: the em box includes leading above the cap height and below the baseline, so
  // overlap/crossing tests use the visible band (rotated text keeps its oriented box).
  const bodyOf = (t) => (baselineOnly(t) ? glyphBox(t) : t.rot ? [t.box[0] + 1, t.box[1] + 1, t.box[2] - 1, t.box[3] - 1] : [t.box[0], t.box[1] + t.fontSize * 0.22, t.box[2], t.box[3] - t.fontSize * 0.19]);
  // 2) text-text overlap (ignore tiny touches and small overlaps); rotated text uses its
  //    oriented quad so adjacent slanted labels are not reported when their glyphs do not touch.
  const textOverlap = [];
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      let ov, minA;
      if (a.poly || b.poly) {
        const pa = a.poly || [[a.box[0], a.box[1]], [a.box[2], a.box[1]], [a.box[2], a.box[3]], [a.box[0], a.box[3]]];
        const pb = b.poly || [[b.box[0], b.box[1]], [b.box[2], b.box[1]], [b.box[2], b.box[3]], [b.box[0], b.box[3]]];
        ov = polyOverlap(pa, pb);
        minA = Math.min(polyArea(pa), polyArea(pb));
      } else {
        const ba = bodyOf(a), bb = bodyOf(b);
        ov = interArea(ba, bb);
        minA = Math.min(area(ba), area(bb));
      }
      if (ov > 12 && ov > 0.2 * minA) {
        textOverlap.push({ a: String(a.text).slice(0, 24), b: String(b.text).slice(0, 24), area: Math.round(ov) });
      }
    }
  }

  // 3) stroke crossing a text box / 4) stroke crossing a solid shape it does not connect to
  //    Text with a halo/background masks the stroke behind it, and an underline sits just below
  //    the baseline — both are intentional and stay exempt.
  const textLineCross = [];
  const arrowThroughNode = [];
  // A node is a filled shape: an unfilled outline (ring, frame, guide circle) is not something a
  // connector can pass "through".
  const smallSolids = solids.filter((sh) => !/^(panel|zone)$/.test(sh.type) && !sh.backdrop && sh.fill && !/^(none|transparent)$/i.test(String(sh.fill)) && area(sh.box) < cw * ch * 0.08 && !(sh.fill && /^#(f|e)[0-9a-f]{5}$/i.test(sh.fill) && area(sh.box) > cw * ch * 0.03));
  // A label sitting inside an opaque chip/circle is masked by that fill: a stroke behind it is not
  // crossing the text the reader sees.
  const chipTexts = new Set();
  for (const t of texts) {
    const cx = (t.box[0] + t.box[2]) / 2, cy = (t.box[1] + t.box[3]) / 2;
    if (solids.some((sh) => sh.fill && area(sh.box) < cw * ch * 0.08 && inside([cx, cy], sh.box))) chipTexts.add(t);
  }
  const onBorder = (p, b, tol = 2.5) => {
    const inX = p[0] >= b[0] - tol && p[0] <= b[2] + tol, inY = p[1] >= b[1] - tol && p[1] <= b[3] + tol;
    const nearV = Math.abs(p[0] - b[0]) <= tol || Math.abs(p[0] - b[2]) <= tol;
    const nearH = Math.abs(p[1] - b[1]) <= tol || Math.abs(p[1] - b[3]) <= tol;
    return (nearV && inY) || (nearH && inX);
  };
  // A shape drawn after the stroke with an opaque fill hides the stroke behind it: the reader
  // sees the node, not a line through it.
  const svgShapeList = svgShapes(compiled.svg || "");
  const occludes = (sh, strokeAt) => svgShapeList.some((s) => s.opaque && s.at > strokeAt && Math.abs(s.box[0] - sh.box[0]) < 1.5 && Math.abs(s.box[1] - sh.box[1]) < 1.5 && Math.abs(s.box[2] - sh.box[2]) < 1.5 && Math.abs(s.box[3] - sh.box[3]) < 1.5);
  for (const s of strokes) {
    const segs = s.segs || [];
    if (!segs.length) continue;
    for (const t of texts) {
      if (t.halo || chipTexts.has(t)) continue;
      // glyph body only: a line sitting on the baseline or under it is not crossing the text
      const body = bodyOf(t);
      if (body[3] - body[1] < 3) continue;
      const underline = segs.length === 1 && Math.abs(segs[0][0][1] - segs[0][1][1]) < 1 && segs[0][0][1] >= t.box[3] - 2 && segs[0][0][1] <= t.box[3] + 6 && Math.min(segs[0][0][0], segs[0][1][0]) >= t.box[0] - 4 && Math.max(segs[0][0][0], segs[0][1][0]) <= t.box[2] + 4;
      if (underline) continue;
      if (segs.some(([p, q]) => segHitsBox(p, q, body, 1))) {
        const hit = segs.find(([p, q]) => segHitsBox(p, q, body, 1));
        textLineCross.push({ stroke: s.tag, text: String(t.text).slice(0, 24), at: [Math.round((hit[0][0] + hit[1][0]) / 2), Math.round((hit[0][1] + hit[1][1]) / 2)], seg: [hit[0].map(Math.round), hit[1].map(Math.round)] });
        break;
      }
    }
    const ends = [segs[0][0], segs[segs.length - 1][1]];
    if (s.overlay) continue;
    for (const sh of smallSolids) {
      if (ends.some((p) => inside(p, [sh.box[0] - 8, sh.box[1] - 8, sh.box[2] + 8, sh.box[3] + 8]))) continue;
      // a stroke that runs along the shape's own border is a box edge, not an arrow through it
      if (segs.every(([p, q]) => onBorder(p, sh.box) && onBorder(q, sh.box))) continue;
      if (occludes(sh, s.at)) continue;
      if (segs.some(([p, q]) => segHitsBox(p, q, sh.box, 2))) {
        const hit = segs.find(([p, q]) => segHitsBox(p, q, sh.box, 2));
        arrowThroughNode.push({ stroke: s.tag, shape: sh.id || sh.type, at: [Math.round((hit[0][0] + hit[1][0]) / 2), Math.round((hit[0][1] + hit[1][1]) / 2)], seg: [hit[0].map(Math.round), hit[1].map(Math.round)] });
        break;
      }
    }
  }

  // 5) code / math rendering residue: text atoms only; math atoms are checked on the compiled SVG
  const residue = [];
  const verbatim = new Set(texts.filter((t) => t.verbatim).map((t) => String(t.text)));
  for (const t of texts) {
    if (t.type !== "text" || t.verbatim) continue;
    const v = String(t.text).replace(/\\n/g, " ");
    if (/\[native code\]|function\s+\w*\s*\(/.test(v)) residue.push({ kind: "nativeCode", text: v.slice(0, 30) });
    if (v.includes("\\")) residue.push({ kind: "backslash", text: v.slice(0, 30) });
    if (/_\{|\^\{|\\[a-zA-Z]{2,}/.test(v)) residue.push({ kind: "pseudoMath", text: v.slice(0, 30) });
    if (/示意|非真实|illustrative|schematic|not real|placeholder/i.test(v)) residue.push({ kind: "disclaimer", text: v.slice(0, 30) });
  }
  const svgText = compiled.svg || "";
  for (const m of svgText.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    if (m[2].includes("\\") && !verbatim.has(m[2])) residue.push({ kind: "mathLeak", text: m[2].slice(0, 30) });
  }

  // 6) element count
  const byType = {};
  for (const a of atoms) byType[a.type] = (byType[a.type] || 0) + 1;
  const primitives = atoms.length;
  const maxType = Math.max(0, ...Object.values(byType));
  const svgBytes = Buffer.byteLength(svgText, "utf8");

  const counts = {
    overflow: overflow.length,
    textOverlap: textOverlap.length,
    textLineCross: textLineCross.length,
    arrowThroughNode: arrowThroughNode.length,
    codeResidue: residue.length,
    primitives,
    maxType,
    svgKB: Math.round(svgBytes / 1024),
  };
  const pass = counts.overflow === 0 && counts.textOverlap === 0 && counts.textLineCross === 0 && counts.arrowThroughNode === 0 && counts.codeResidue === 0 && primitives <= 1500 && maxType <= 800 && svgBytes <= 1536 * 1024;
  return {
    input: path.relative(root, path.resolve(input)).split(String.fromCharCode(92)).join("/"),
    pass,
    counts,
    details: {
      overflow: overflow.slice(0, 12),
      textOverlap: textOverlap.slice(0, 12),
      textLineCross: textLineCross.slice(0, 12),
      arrowThroughNode: arrowThroughNode.slice(0, 12),
      codeResidue: residue.slice(0, 12),
      geometryObstacles: geo.obstacles?.count || 0,
    },
  };
}

function readSplit() {
  return JSON.parse(fs.readFileSync(SPLIT_FILE, "utf8"));
}

function main() {
  const args = process.argv.slice(2);
  const opts = {};
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) { const k = args[i].slice(2); opts[k] = args[i + 1] && !args[i + 1].startsWith("--") ? args[++i] : true; }
    else pos.push(args[i]);
  }
  const engine = loadEngine();
  if (opts.set) {
    const split = readSplit();
    const gen = opts.set === "gen-dev" ? split.generation.dev : opts.set === "gen-holdout" ? split.generation.holdout : null;
    const set = gen || (opts.set === "all" ? [...split.dev, ...split.holdout] : split[opts.set] || []);
    const cases = set.map((id) => {
      const f = gen ? path.join(root, "docs/validation/generation", `${id}.sema`) : path.join(root, "benchmark/candidates", `${id}_hand.sema`);
      if (!fs.existsSync(f)) return { id, missing: true };
      try { return { id, ...qaOf(f, { engine }) }; } catch (e) { return { id, error: e.message }; }
    });
    const measured = cases.filter((c) => !c.missing && !c.error);
    const report = {
      kind: "semagram-qa-gate/1",
      set: opts.set,
      cases: cases.length,
      measured: measured.length,
      pass: measured.filter((c) => c.pass).length,
      totals: {
        overflow: measured.reduce((s, c) => s + c.counts.overflow, 0),
        textOverlap: measured.reduce((s, c) => s + c.counts.textOverlap, 0),
        textLineCross: measured.reduce((s, c) => s + c.counts.textLineCross, 0),
        arrowThroughNode: measured.reduce((s, c) => s + c.counts.arrowThroughNode, 0),
        codeResidue: measured.reduce((s, c) => s + c.counts.codeResidue, 0),
      },
      cases: measured,
    };
    if (opts.freeze) {
      fs.mkdirSync(path.dirname(BASELINE_FILE), { recursive: true });
      const prev = fs.existsSync(BASELINE_FILE) ? JSON.parse(fs.readFileSync(BASELINE_FILE, "utf8")) : {};
      prev[opts.set] = { frozenAt: new Date().toISOString(), pass: report.pass, measured: report.measured, totals: report.totals, perCase: Object.fromEntries(measured.map((c) => [c.id, c.counts])) };
      fs.writeFileSync(BASELINE_FILE, JSON.stringify(prev, null, 2) + "\n", "utf8");
    }
    if (typeof opts.out === "string") { fs.mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true }); fs.writeFileSync(path.resolve(opts.out), JSON.stringify(report, null, 2) + "\n", "utf8"); }
    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(`qa gate [${opts.set}]: ${report.pass}/${report.measured} pass  overflow=${report.totals.overflow} textOverlap=${report.totals.textOverlap} textLineCross=${report.totals.textLineCross} arrowThroughNode=${report.totals.arrowThroughNode} codeResidue=${report.totals.codeResidue}`);
      for (const c of measured) {
        const bad = Object.entries(c.counts).filter(([k, v]) => ["overflow", "textOverlap", "textLineCross", "arrowThroughNode", "codeResidue"].includes(k) && v > 0).map(([k, v]) => `${k}=${v}`);
        console.log(`  ${c.pass ? "ok  " : "FAIL"} ${c.id}  prims=${c.counts.primitives} svg=${c.counts.svgKB}KB${bad.length ? "  [" + bad.join(" ") + "]" : ""}`);
      }
    }
    return;
  }
  const input = pos[0];
  if (!input) { console.error("Usage: node scripts/qa_gate.mjs <src.sema> [--json] | --set dev|holdout|all [--json] [--out file] [--freeze]"); process.exitCode = 2; return; }
  const rep = qaOf(input, { engine });
  if (opts.json) console.log(JSON.stringify(rep, null, 2));
  else {
    console.log(`${rep.input}: ${rep.pass ? "PASS" : "FAIL"}`);
    console.log(`  overflow=${rep.counts.overflow} textOverlap=${rep.counts.textOverlap} textLineCross=${rep.counts.textLineCross} arrowThroughNode=${rep.counts.arrowThroughNode} codeResidue=${rep.counts.codeResidue} primitives=${rep.counts.primitives} svg=${rep.counts.svgKB}KB`);
    for (const [k, v] of Object.entries(rep.details)) if (Array.isArray(v) && v.length) console.log(`  ${k}: ${JSON.stringify(v.slice(0, 5))}`);
  }
  if (!rep.pass) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
