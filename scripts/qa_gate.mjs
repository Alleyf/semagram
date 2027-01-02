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
import { dslAtoms, samplePath } from "../bin/geometry.mjs";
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
      if ([x1, y1, x2, y2].every(Number.isFinite)) out.push({ tag: "line", segs: [[[x1, y1], [x2, y2]]], at: m.index, overlay, marker: /marker-end=/.test(attrs) });
    } else if (tag === "path") {
      if (/fill="(?!none)/.test(attrs) && !/fill="none"/.test(attrs)) continue;
      const d = (/ d="([^"]+)"/.exec(attrs) || [])[1];
      if (!d) continue;
      const pts = samplePath(d), segs = [];
      for (let k = 1; k < pts.length; k++) segs.push([pts[k - 1], pts[k]]);
      if (segs.length) out.push({ tag: "path", segs, at: m.index, overlay, marker: /marker-end=/.test(attrs) });
    } else if (tag === "polyline") {
      const pts = String((/points="([^"]+)"/.exec(attrs) || [])[1] || "").trim().split(/\s+/).map((p) => p.split(",").map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));
      const segs = [];
      for (let k = 1; k < pts.length; k++) segs.push([pts[k - 1], pts[k]]);
      if (segs.length) out.push({ tag: "polyline", segs, at: m.index, overlay, marker: /marker-end=/.test(attrs) });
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

  // 5b) arrow gap (Round 54, tightened in Round 55): an arrow that stops short of the module it
  //     points at — the tip sits 8–48px away from the nearest module inside the pointing cone —
  //     is a dangling connector, not a wire. Round 55 adds the panel-stub case: a panel/zone frame
  //     is not a module, so an endpoint that lands only on a container frame is measured against
  //     the nearest module-level element (a leaf card, a glyph, a label or another wire) instead;
  //     a frame landing 24–96px from every module is pointing at the frame, not at a module.
  //     Legacy figures (round 36 replicas and the benchmark hand replicas, which carry no
  //     `figure=`) stay exempt, the same contract scope style-audit uses for its modern gates.
  const arrowGap = [];
  const flowMissing = [];
  const flowUncovered = [];
  const flowOrphan = [];
  const flowLeak = [];
  const canvasLine = (src.match(/^canvas\b.*$/m) || [""])[0];
  const legacyFigure = /^#\s*reference:\s*legacy\b/im.test(src) || !/\bfigure=/.test(canvasLine);
  if (!legacyFigure && cw && ch) {
    const insideBox = (p, b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
    const borderDist = (p, b) => (insideBox(p, b)
      ? Math.min(p[0] - b[0], b[2] - p[0], p[1] - b[1], b[3] - p[1])
      : Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3])));
    const nearestOnBox = (p, b) => {
      const cx = Math.max(b[0], Math.min(p[0], b[2])), cy = Math.max(b[1], Math.min(p[1], b[3]));
      if (cx !== p[0] || cy !== p[1]) return [cx, cy];
      const ds = [p[0] - b[0], b[2] - p[0], p[1] - b[1], b[3] - p[1]];
      const k = ds.indexOf(Math.min(...ds));
      return k === 0 ? [b[0], p[1]] : k === 1 ? [b[2], p[1]] : k === 2 ? [p[0], b[1]] : [p[0], b[3]];
    };
    const segDist = (p, a, b) => {
      const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy;
      let t = L2 > 0 ? ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vy));
    };
    const shapes = atoms.filter((a) => (a.kind === "shape" || a.kind === "image") && a.box).map((a) => ({ ...a, box: area(a.box) === 0 && a.anchor ? [a.anchor[0] - 14, a.anchor[1] - 14, a.anchor[0] + 14, a.anchor[1] + 14] : a.box }))
      .filter((a) => area(a.box) < cw * ch * 0.98);
    const allShapes = shapes.filter((a) => area(a.box) < cw * ch * 0.5);
    const boxHas = (outer, inner) => inner[0] >= outer[0] - 1 && inner[1] >= outer[1] - 1 && inner[2] <= outer[2] + 1 && inner[3] <= outer[3] + 1 && area(inner) < area(outer) * 0.92;
    const isCard = (a) => a.kind === "shape" && area(a.box) >= cw * ch * 0.004 && texts.some((t) => insideBox([(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2], a.box));
    const containers = new Set(shapes.filter((a) => a.kind === "shape" && (a.type === "panel" || a.type === "zone" || (area(a.box) >= cw * ch * 0.06 && shapes.some((o) => o !== a && o.kind === "shape" && isCard(o) && boxHas(a.box, o.box))))));
    const targets = allShapes.filter((a) => !containers.has(a));
    const frames = [...containers];
    const connectors = strokes.filter((s) => !s.overlay);
    for (const s of connectors) {
      if (!s.marker || !s.segs.length) continue;
      const first = s.segs[0], last = s.segs[s.segs.length - 1];
      const ends = [
        { p: last[1], dir: [last[1][0] - last[0][0], last[1][1] - last[0][1]], end: "head" },
        { p: first[0], dir: [first[0][0] - first[1][0], first[0][1] - first[1][1]], end: "tail" },
      ];
      for (const e of ends) {
        const p = e.p;
        const len = Math.hypot(e.dir[0], e.dir[1]);
        if (len < 1e-6) continue;
        const u = [e.dir[0] / len, e.dir[1] / len];
        if (targets.some((sh) => borderDist(p, sh.box) <= 4 || (area(sh.box) < cw * ch * 0.08 && insideBox(p, sh.box)))) continue;
        if (texts.some((t) => borderDist(p, t.box) <= 8 || insideBox(p, t.box))) continue;
        if (connectors.some((o) => o !== s && o.segs.some(([a, b]) => segDist(p, a, b) <= 4))) continue;
        const onFrame = frames.some((f) => borderDist(p, f.box) <= 4);
        let best = Infinity, bestSh = null, bestQ = null;
        for (const sh of targets) {
          const q = nearestOnBox(p, sh.box);
          const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (d < best) { best = d; bestSh = sh; bestQ = q; }
        }
        const lo = onFrame ? 24 : 8, hi = onFrame ? 96 : 48;
        if (!bestSh || best < lo || best > hi) continue;
        const cos = ((bestQ[0] - p[0]) / best) * u[0] + ((bestQ[1] - p[1]) / best) * u[1];
        if (cos < 0.55) continue;
        arrowGap.push({ end: e.end, at: [Math.round(p[0]), Math.round(p[1])], gap: Math.round(best), to: bestSh.id || bestSh.type, via: onFrame ? "frame" : "none" });
      }
    }

    // Round 57: the declared data flow has to be drawn. `# flow: A -> B -> C; D -> E` names the
    // method's module chain(s); every declared edge must be carried by a wire whose tail lands on
    // module A and whose head lands on module B. Figures that declare no `# flow:` keep the old
    // contract (the `# evidence: modules=` list alone), so historical figures stay untouched.
    const flowDecl = /^#\s*flow:\s*(.+)$/mi.exec(src);
    if (flowDecl) {
      const normFlow = (v) => String(v).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const holderOf = (name) => {
        const n = normFlow(name);
        const hits = texts.filter((t) => {
          const tt = normFlow(t.text);
          return tt === n || tt.includes(n) || (n.includes(tt) && tt.length >= 4);
        });
        if (!hits.length) return null;
        const boxes = [];
        for (const t of hits) {
          boxes.push(t.box);
          const c = [(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2];
          const hs = shapes.filter((sh) => insideBox(c, sh.box) && area(sh.box) >= cw * ch * 0.004).sort((a, b) => area(a.box) - area(b.box));
          if (hs[0]) boxes.push(hs[0].box);
        }
        return boxes;
      };
      const onAny = (p, boxes) => boxes.some((b) => borderDist(p, b) <= 6 || insideBox(p, b));
      const chains = flowDecl[1].split(";").map((v) => v.trim()).filter(Boolean);
      const edges = [];
      for (const ch of chains) {
        const parts = ch.split(/->|→/).map((v) => v.trim()).filter(Boolean);
        for (let i = 0; i + 1 < parts.length; i++) edges.push([parts[i], parts[i + 1]]);
      }
      for (const [a, b] of edges) {
        const A = holderOf(a), B = holderOf(b);
        if (!A || !B) {
          flowMissing.push({ edge: `${a} -> ${b}`, why: !A ? `no label for "${a}"` : `no label for "${b}"` });
          continue;
        }
        const ok = connectors.some((s) => {
          if (!s.marker || !s.segs.length) return false;
          const first = s.segs[0], last = s.segs[s.segs.length - 1];
          return onAny(first[0], A) && onAny(last[1], B);
        });
        if (!ok) flowMissing.push({ edge: `${a} -> ${b}`, why: "no wire runs from A to B" });
      }

      // Round 58: `# flow:` is self-attested — the loop above only proves that the edges it names
      // are drawn, so a declared module that never joins the flow, a module card that no wire
      // touches, and a results/benchmark chart wired in as a method's downstream all still pass.
      // Under a declared `# flow:` the closure is audited too:
      //   flowUncovered  a module in `# evidence: modules=` that neither appears in `# flow:` nor
      //                  carries a wire (its label, its card, or — for a panel title — its stage)
      //   flowOrphan     a module-scale card (>=20px title, 0.5-6% canvas, not nested) with no wire
      //   flowLeak       an arrow head landing on a data glyph (bars/heatmap/curve) whose caption
      //                  or host card title reads as a result/metric (%, results, benchmark, ...)
      const glyphTypes = new Set(["bars", "curve", "heatmap"]);
      const solidShapes = shapes.filter((a) => !glyphTypes.has(a.type));
      const wireEnds = connectors.filter((s) => s.marker && s.segs.length).map((s) => ({ tail: s.segs[0][0], head: s.segs[s.segs.length - 1][1] }));
      const nearWire = (b, tol = 8) => wireEnds.some((e) => [e.tail, e.head].some((p) => borderDist(p, b) <= tol || insideBox(p, b)));
      const holderCard = (t) => {
        const c = [(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2];
        return solidShapes.filter((sh) => insideBox(c, sh.box) && area(sh.box) >= cw * ch * 0.004).sort((a, b) => area(a.box) - area(b.box))[0] || null;
      };
      const normTexts = (name) => {
        const n = normFlow(name);
        return texts.filter((t) => { const tt = normFlow(t.text); return tt === n || tt.includes(n) || (n.includes(tt) && tt.length >= 4); });
      };
      const sameName = (a, b) => { const x = normFlow(a), y = normFlow(b); return x === y || (x.length >= 3 && y.includes(x)) || (y.length >= 3 && x.includes(y)); };
      const namedInFlow = (name) => edges.some(([a, b]) => sameName(a, name) || sameName(b, name));
      const evDecl = /^#\s*evidence:\s*(.+)$/mi.exec(src);
      const declaredModules = evDecl ? String((/modules=([^;]+)/.exec(evDecl[1]) || [])[1] || "").split("|").map((v) => v.trim()).filter(Boolean) : [];
      for (const name of declaredModules) {
        if (namedInFlow(name)) continue;
        const labels = normTexts(name);
        let covered = false;
        for (const t of labels) {
          if (nearWire(t.box)) { covered = true; break; }
          const card = holderCard(t);
          if (!card) continue;
          if (!containers.has(card)) { if (nearWire(card.box)) { covered = true; break; } continue; }
          // a label sitting at the top of a panel names that stage: the stage joins the flow when
          // the panel or any card inside it carries a wire
          if (t.box[1] - card.box[1] <= 26 && (nearWire(card.box) || shapes.some((o) => o !== card && isCard(o) && boxHas(card.box, o.box) && nearWire(o.box)))) { covered = true; break; }
        }
        if (!covered) flowUncovered.push({ module: name, why: labels.length ? "no wire on its label or card" : "no label for module" });
      }
      for (const card of solidShapes.filter((a) => a.kind === "shape" && !containers.has(a) && isCard(a) && area(a.box) >= cw * ch * 0.005 && area(a.box) <= cw * ch * 0.06)) {
        const inner = texts.filter((t) => insideBox([(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2], card.box));
        const title = inner.slice().sort((a, b) => (b.fontSize || 0) - (a.fontSize || 0))[0];
        if (!title || (title.fontSize || 0) < 20) continue;
        if (nearWire(card.box)) continue;
        if (namedInFlow(title.text) || declaredModules.some((m) => sameName(m, title.text))) continue;
        // a sub-card of a declared module (a flow node's own rows, sub-boxes, list items) belongs
        // to that module rather than floating on its own
        const titleOf = (b) => texts.filter((t) => { const c = [(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2]; return insideBox(c, b) && !solidShapes.some((o) => o.kind === "shape" && boxHas(b, o.box) && insideBox(c, o.box)); }).sort((a, b2) => (b2.fontSize || 0) - (a.fontSize || 0))[0];
        const hostChain = (c) => solidShapes.filter((o) => o !== c && o.kind === "shape" && boxHas(o.box, c.box)).sort((a, b2) => area(a.box) - area(b2.box));
        let hosted = false;
        for (const h of hostChain(card)) { const ht = titleOf(h.box); if (ht && (namedInFlow(ht.text) || declaredModules.some((m) => sameName(m, ht.text)))) { hosted = true; break; } }
        if (hosted) continue;
        flowOrphan.push({ card: String(title.text).slice(0, 24), box: card.box.map(Math.round) });
      }
      const resultsWord = /\b(results?|benchmarks?|metrics?|evaluation|eval|accuracy|misuse|success rate|win rate|performance|findings?|leaderboard)\b|%/i;
      for (const g of atoms.filter((a) => glyphTypes.has(a.type) && a.box)) {
        const cap = texts.filter((t) => t.box[3] <= g.box[1] + 4 && t.box[3] >= g.box[1] - 44 && t.box[2] >= g.box[0] - 8 && t.box[0] <= g.box[2] + 8).sort((a, b) => b.box[3] - a.box[3])[0];
        const host = solidShapes.filter((sh) => sh.kind === "shape" && insideBox([(g.box[0] + g.box[2]) / 2, (g.box[1] + g.box[3]) / 2], sh.box)).sort((a, b) => area(a.box) - area(b.box))[0];
        const hostTitle = host ? texts.filter((t) => insideBox([(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2], host.box)).sort((a, b) => (b.fontSize || 0) - (a.fontSize || 0))[0] : null;
        const caption = cap ? String(cap.text) : "";
        const heading = hostTitle ? String(hostTitle.text) : "";
        if (!resultsWord.test(caption) && !resultsWord.test(heading)) continue;
        for (const e of wireEnds) {
          const onCard = host && !containers.has(host) && (borderDist(e.head, host.box) <= 6 || insideBox(e.head, host.box));
          if (borderDist(e.head, g.box) <= 6 || insideBox(e.head, g.box) || onCard) {
            flowLeak.push({ head: e.head.map(Math.round), glyph: g.type, caption: (caption || heading).slice(0, 30) });
          }
        }
      }
    }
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
    arrowGap: arrowGap.length,
    flowMissing: flowMissing.length,
    flowUncovered: flowUncovered.length,
    flowOrphan: flowOrphan.length,
    flowLeak: flowLeak.length,
    codeResidue: residue.length,
    primitives,
    maxType,
    svgKB: Math.round(svgBytes / 1024),
  };
  const pass = counts.overflow === 0 && counts.textOverlap === 0 && counts.textLineCross === 0 && counts.arrowThroughNode === 0 && counts.arrowGap === 0 && counts.flowMissing === 0 && counts.flowUncovered === 0 && counts.flowOrphan === 0 && counts.flowLeak === 0 && counts.codeResidue === 0 && primitives <= 1500 && maxType <= 800 && svgBytes <= 1536 * 1024;
  return {
    input: path.relative(root, path.resolve(input)).split(String.fromCharCode(92)).join("/"),
    pass,
    counts,
    details: {
      overflow: overflow.slice(0, 12),
      textOverlap: textOverlap.slice(0, 12),
      textLineCross: textLineCross.slice(0, 12),
      arrowThroughNode: arrowThroughNode.slice(0, 12),
      arrowGap: arrowGap.slice(0, 12),
      flowMissing: flowMissing.slice(0, 12),
      flowUncovered: flowUncovered.slice(0, 12),
      flowOrphan: flowOrphan.slice(0, 12),
      flowLeak: flowLeak.slice(0, 12),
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
        arrowGap: measured.reduce((s, c) => s + (c.counts.arrowGap || 0), 0),
        flowMissing: measured.reduce((s, c) => s + (c.counts.flowMissing || 0), 0),
        flowUncovered: measured.reduce((s, c) => s + (c.counts.flowUncovered || 0), 0),
        flowOrphan: measured.reduce((s, c) => s + (c.counts.flowOrphan || 0), 0),
        flowLeak: measured.reduce((s, c) => s + (c.counts.flowLeak || 0), 0),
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
      console.log(`qa gate [${opts.set}]: ${report.pass}/${report.measured} pass  overflow=${report.totals.overflow} textOverlap=${report.totals.textOverlap} textLineCross=${report.totals.textLineCross} arrowThroughNode=${report.totals.arrowThroughNode} arrowGap=${report.totals.arrowGap} flowMissing=${report.totals.flowMissing} flowUncovered=${report.totals.flowUncovered} flowOrphan=${report.totals.flowOrphan} flowLeak=${report.totals.flowLeak} codeResidue=${report.totals.codeResidue}`);
      for (const c of measured) {
        const bad = Object.entries(c.counts).filter(([k, v]) => ["overflow", "textOverlap", "textLineCross", "arrowThroughNode", "arrowGap", "flowMissing", "flowUncovered", "flowOrphan", "flowLeak", "codeResidue"].includes(k) && v > 0).map(([k, v]) => `${k}=${v}`);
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
    console.log(`  overflow=${rep.counts.overflow} textOverlap=${rep.counts.textOverlap} textLineCross=${rep.counts.textLineCross} arrowThroughNode=${rep.counts.arrowThroughNode} arrowGap=${rep.counts.arrowGap} flowMissing=${rep.counts.flowMissing} flowUncovered=${rep.counts.flowUncovered} flowOrphan=${rep.counts.flowOrphan} flowLeak=${rep.counts.flowLeak} codeResidue=${rep.counts.codeResidue} primitives=${rep.counts.primitives} svg=${rep.counts.svgKB}KB`);
    for (const [k, v] of Object.entries(rep.details)) if (Array.isArray(v) && v.length) console.log(`  ${k}: ${JSON.stringify(v.slice(0, 5))}`);
  }
  if (!rep.pass) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
