// Compact element geometry for source files (Scene JSON + .sema DSL).
// Used by inspect.mjs (token-lean source map) and review.mjs (hotspot -> element mapping).
// Bounding boxes are estimates for locating/editing, not layout truth: render and review for pixels.
import fs from "node:fs";
import path from "node:path";
import { systemWidth } from "../../../bin/font-metrics.mjs";

const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/u;
// Widths are in canvas pixels (the same unit the SVG renderer uses). Use the installed font's
// hmtx advances through bin/font-metrics.mjs, falling back to a per-glyph estimate only when
// the face is unavailable.
export function textWidth(text, size, bold, family = "Arial") {
  const font = `${bold ? "bold " : ""}${size}px ${family}`;
  return Math.max(systemWidth(String(text ?? ""), font, (ch, f) => {
    const s = Number((/([\d.]+)px/.exec(f) || [])[1]) || 12;
    return CJK.test(ch) ? s : s * (bold ? 0.58 : 0.55);
  }), size * 0.3);
}
export function mathWidth(expr, size, family = "Times New Roman") {
  const plain = String(expr ?? "").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}^_\\]/g, "");
  return Math.max(size * 0.6, systemWidth(plain, `${size}px ${family}`, (ch, f) => {
    const s = Number((/([\d.]+)px/.exec(f) || [])[1]) || 12;
    return s * 0.52;
  }));
}
export function bboxOfPath(d) {
  const ts = String(d || "").match(/[AaCcHhLlMmQqSsTtVvZz]|[+-]?(?:\d+\.?\d*|\.\d+)/g) || [];
  const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  let i = 0, cmd = null, cx = 0, cy = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, started = false;
  const add = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; started = true;
  };
  while (i < ts.length) {
    if (/^[A-Za-z]$/.test(ts[i])) { cmd = ts[i++].toUpperCase(); if (cmd === "Z") continue; }
    if (!cmd) break;
    const k = arity[cmd];
    if (k === undefined || i + k > ts.length) break;
    const v = ts.slice(i, i + k).map(Number); i += k;
    if (cmd === "M" || cmd === "L" || cmd === "T") { cx = v[0]; cy = v[1]; add(cx, cy); if (cmd === "M") cmd = "L"; }
    else if (cmd === "H") { cx = v[0]; add(cx, cy); }
    else if (cmd === "V") { cy = v[0]; add(cx, cy); }
    else if (cmd === "C") { add(v[0], v[1]); add(v[2], v[3]); add(v[4], v[5]); cx = v[4]; cy = v[5]; }
    else if (cmd === "S" || cmd === "Q") { add(v[0], v[1]); add(v[2], v[3]); cx = v[2]; cy = v[3]; }
    else if (cmd === "A") { add(v[5], v[6]); cx = v[5]; cy = v[6]; }
  }
  if (!started) return null;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function boxFromPoints(pts) {
  if (!Array.isArray(pts) || !pts.length) return null;
  const xs = [], ys = [];
  for (const p of pts) {
    if (Array.isArray(p)) { xs.push(Number(p[0])); ys.push(Number(p[1])); }
    else if (p && typeof p === "object") { xs.push(Number(p.x)); ys.push(Number(p.y)); }
  }
  if (!xs.length || xs.some(v => !Number.isFinite(v)) || ys.some(v => !Number.isFinite(v))) return null;
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
}

function textBox(x, y, size, align, lines, bold, baseline = true, family = "Arial") {
  const w = Math.max(...lines.map(l => textWidth(l, size, bold, family)), 1);
  const h = size * 1.18 * lines.length;
  const left = align === "middle" ? x - w / 2 : align === "end" ? x - w : x;
  const top = baseline ? y - size * 0.82 : y;
  return { x: left, y: top, w, h };
}

export function sceneElements(scene) {
  const elements = [];
  const canvas = { w: Number(scene?.canvas?.width) || 1000, h: Number(scene?.canvas?.height) || 600 };
  const push = (e) => {
    if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
    e.w = Number.isFinite(e.w) ? Math.max(0, e.w) : 0;
    e.h = Number.isFinite(e.h) ? Math.max(0, e.h) : 0;
    e.label = String(e.label ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
    elements.push(e);
  };
  const walk = (list, prefix, ox, oy) => {
    for (const n of list || []) {
      if (!n || typeof n !== "object") continue;
      const id = n.id ? prefix + n.id : null;
      const st = n.style || {};
      const at = (bx) => bx && { x: bx.x + ox, y: bx.y + oy, w: bx.w, h: bx.h };
      let box = null, label = "", size = null;
      if (n.type === "text") {
        size = Number(st.fontSize ?? n.fontSize ?? 14);
        const lines = String(n.text ?? "").split("\n");
        box = at(textBox(Number(n.x) || 0, Number(n.y) || 0, size, st.align || "start", lines, st.fontWeight === "bold" || st.fontWeight === "b" || Number(st.fontWeight) >= 600, true, st.fontFamily || "Arial"));
        label = lines.join(" ");
      } else if (n.type === "math") {
        size = Number(n.fontSize ?? 16);
        const o = n.outline || {};
        const adv = Number(o.advance) || mathWidth(n.expression, size, st.fontFamily || "Times New Roman");
        const asc = Number(o.ascent) || size * 0.86, desc = Number(o.descent) || size * 0.24;
        const align = st.align || "start";
        const left = align === "middle" ? (Number(n.x) || 0) - adv / 2 : align === "end" ? (Number(n.x) || 0) - adv : (Number(n.x) || 0);
        box = at({ x: left, y: (Number(n.y) || 0) - asc, w: adv, h: asc + desc });
        label = n.expression || "";
      } else if (n.type === "line") {
        const xs = [n.x1, n.x2].map(Number), ys = [n.y1, n.y2].map(Number);
        if (xs.every(Number.isFinite) && ys.every(Number.isFinite)) box = at({ x: Math.min(...xs), y: Math.min(...ys), w: Math.abs(xs[1] - xs[0]), h: Math.abs(ys[1] - ys[0]) });
      } else if (n.type === "group") {
        if (Number.isFinite(n.x) && Number.isFinite(n.y)) box = at({ x: n.x, y: n.y, w: Number(n.width) || 0, h: Number(n.height) || 0 });
        label = `${(n.children || []).length} children`;
      } else if (Number.isFinite(n.x) && Number.isFinite(n.y)) {
        if (n.type === "path") {
          const b = bboxOfPath(n.d);
          box = b ? at({ x: n.x + b.x, y: n.y + b.y, w: b.w, h: b.h }) : at({ x: n.x, y: n.y, w: Number(n.width) || 0, h: Number(n.height) || 0 });
        } else if (n.type === "polygon" || n.type === "polyline") {
          const b = boxFromPoints(n.points);
          box = b ? at({ x: n.x + b.x, y: n.y + b.y, w: b.w, h: b.h }) : null;
        } else {
          box = at({ x: n.x, y: n.y, w: Number(n.width) || 0, h: Number(n.height) || 0 });
        }
        label = n.text || n.expression || "";
      }
      if (box) push({ id, type: n.type, line: null, ...box, size, label });
      if (n.type === "group") walk(n.children, id ? id + "." : prefix, ox + (Number(n.x) || 0), oy + (Number(n.y) || 0));
      if (n.type === "instance") walk(scene?.components?.[n.component]?.children, id ? id + "." : prefix, ox + (Number(n.x) || 0), oy + (Number(n.y) || 0));
    }
  };
  walk(scene?.nodes, "", 0, 0);
  for (const e of scene?.edges || []) {
    if (!e || typeof e !== "object") continue;
    const pts = e.points || e.route?.points;
    const b = boxFromPoints(pts);
    if (b) push({ id: e.id || null, type: "edge", line: null, ...b, size: null, label: e.label || "" });
  }
  return { kind: "scene", canvas, elements };
}

export function dslElements(doc) {
  const canvas = { w: Number(doc?.canvas?.w) || 1000, h: Number(doc?.canvas?.h) || 600 };
  const elements = [];
  const push = (e) => {
    if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
    e.w = Number.isFinite(e.w) ? Math.max(0, e.w) : 0;
    e.h = Number.isFinite(e.h) ? Math.max(0, e.h) : 0;
    e.label = String(e.label ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
    elements.push(e);
  };
  for (const it of doc?.items || []) {
    const a = it.attrs || {}, type = it.type;
    const num = k => Number(a[k]);
    let box = null, label = "", size = null;
    if (type === "text") {
      size = num("size") || 12;
      const lines = String(a.text ?? "").split("\n");
      const kw = (f) => f === "times" || f === "serif" ? "Times New Roman" : f === "sans" || f === "arial" ? "Arial" : f === "math" ? "Times New Roman" : null;
      const rawFont = String(a.font || "").trim();
      const family = kw(rawFont.toLowerCase()) || rawFont || kw(String(doc?.canvas?.font || "").trim().toLowerCase()) || String(doc?.canvas?.font || "").trim() || "Times New Roman";
      box = textBox(num("x") || 0, num("y") || 0, size, a.align || "start", lines, a.weight === "bold" || a.fontWeight === "bold", true, family);
      label = lines.join(" ");
    } else if (type === "math") {
      size = num("size") || 12;
      const kw = (f) => f === "times" || f === "serif" ? "Times New Roman" : f === "sans" || f === "arial" ? "Arial" : f === "math" ? "Times New Roman" : null;
      const rawFont = String(a.font || "").trim();
      const family = kw(rawFont.toLowerCase()) || rawFont || "Times New Roman";
      const w = mathWidth(a.expr, size, family), h = size * 1.15;
      const align = a.align || "start";
      const left = align === "middle" ? (num("x") || 0) - w / 2 : align === "end" ? (num("x") || 0) - w : (num("x") || 0);
      box = { x: left, y: (num("y") || 0) - size * 0.85, w, h };
      label = a.expr || "";
    } else if (type === "circle" || type === "dot") {
      const r = num("r") || 0;
      box = { x: (num("cx") || 0) - r, y: (num("cy") || 0) - r, w: 2 * r, h: 2 * r };
    } else if (type === "op") {
      // operator badge: geometry is cx/cy/r, not x/y — without this it never lands in the element list
      const r = num("r") || 12;
      box = { x: (num("cx") || 0) - r, y: (num("cy") || 0) - r, w: 2 * r, h: 2 * r };
      label = a.sym || a.label || "op";
    } else if (type === "poly") {
      const pts = String(a.pts || "").trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite));
      if (pts.length) {
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
      }
    } else if (type === "ellipse") {
      const rx = num("rx") || num("r") || 0, ry = num("ry") || num("r") || 0;
      box = { x: (num("cx") || 0) - rx, y: (num("cy") || 0) - ry, w: 2 * rx, h: 2 * ry };
    } else if (type === "line") {
      box = { x: Math.min(num("x1") || 0, num("x2") || 0), y: Math.min(num("y1") || 0, num("y2") || 0), w: Math.abs((num("x2") || 0) - (num("x1") || 0)), h: Math.abs((num("y2") || 0) - (num("y1") || 0)) };
    } else if (type === "path") {
      const b = bboxOfPath(a.d);
      if (b) box = b;
      label = a.d || "";
    } else if (type === "dot_row") {
      const n = Math.max(1, Math.round(num("n") || 5)), r = Math.max(1, num("r") || 5), gap = num("gap") || 14;
      const x = num("x") || 0, y = num("y") || 0;
      box = { x: x - r, y: y - r, w: (n - 1) * gap + 2 * r, h: 2 * r + (a.labels ? (num("label_size") || 10.5) + 4 : 0) };
      label = a.labels || "";
    } else if (type === "brace") {
      const hasX = a.x1 !== undefined && a.x2 !== undefined, hasY = a.y1 !== undefined && a.y2 !== undefined;
      const d = Math.max(4, num("depth") || num("size") || 12);
      if (hasX) {
        const xa = Math.min(num("x1") || 0, num("x2") || 0), xb = Math.max(num("x1") || 0, num("x2") || 0), y0 = num("y") || 0;
        box = { x: xa, y: y0 - d, w: xb - xa, h: d * 2 };
      } else if (hasY) {
        const ya = Math.min(num("y1") || 0, num("y2") || 0), yb = Math.max(num("y1") || 0, num("y2") || 0), x0 = num("x") || 0;
        box = { x: x0 - d, y: ya, w: d * 2, h: yb - ya };
      } else if (/^(up|down)$/i.test(String(a.dir || ""))) {
        const x = num("x") || 0, y = num("y") || 0, w = num("w") || 100, h = Math.abs(num("h") || 24);
        box = { x, y: y - h, w, h: h * 2 };
      } else {
        const x = num("x") || 0, y = num("y") || 0, h = num("h") || 100;
        box = { x: x - 24, y, w: 48, h };
      }
      label = a.label || "";
    } else if (type === "legend") {
      const lx = num("x") || 0, ly = num("y") || 0, dir = String(a.dir || "row").toLowerCase();
      const items = String(a.items || a.labels || "").split(",").map(v => v.trim()).filter(Boolean);
      const size = num("size") || 11, swatch = num("swatch") || size * 0.95, lgap = num("gap") || size * 0.45, itemGap = num("item_gap") || size * 1.4;
      if (dir === "col") {
        box = { x: lx, y: ly, w: swatch + lgap + Math.max(0, ...items.map(t => textWidth(t, size, false))), h: Math.max(size, items.length * size * num("lh") || items.length * size * 1.5) };
      } else {
        const total = items.reduce((acc, t) => acc + swatch + lgap + textWidth(t, size, false) + itemGap, -itemGap);
        box = { x: lx, y: ly, w: Math.max(0, total), h: size };
      }
      label = items.join(" ");
    } else if (type === "chip_row") {
      const items = String(a.items || a.labels || "a,b,c").split(",").filter(v => v.trim());
      const w = num("w") || 44, h = num("h") || 22, gap = num("gap") || 6;
      box = { x: num("x") || 0, y: num("y") || 0, w: items.length * w + Math.max(0, items.length - 1) * gap, h };
      label = items.join(" ");
    } else if (type === "logo") {
      const sz = num("size") || num("w") || num("h") || 24;
      box = { x: num("x") || 0, y: num("y") || 0, w: sz, h: sz };
      label = a.name || a.brand || a.kind || "";
    } else if (["rect", "panel", "wave", "block_arrow", "image", "box"].includes(type)) {
      box = { x: num("x") || 0, y: num("y") || 0, w: num("w") || 0, h: num("h") || 0 };
    } else if (Number.isFinite(num("x")) && Number.isFinite(num("y"))) {
      box = { x: num("x"), y: num("y"), w: num("w") || 0, h: num("h") || 0 };
    }
    if (box && !label) label = a.label || a.text || a.expr || "";
    if (box) push({ id: it.id || null, type, line: it.line || null, macro: it.macro || null, role: a.role || null, ...box, size, label });
  }
  for (const e of doc?.edges || []) {
    const a = e.attrs || {};
    const b = boxFromPoints(a.points || a.via);
    if (b) push({ id: a.id || null, type: "edge", line: null, ...b, size: null, label: `${e.from}->${e.to}${a.label ? " " + a.label : ""}` });
  }
  return { kind: "semagram", canvas, elements };
}

// Load elements for a .scene.json or .sema file. For DSL, `root` must point at the Semagram runtime.
export async function loadElements(file, root) {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) throw new Error("Source not found: " + file);
  if (/\.json$/i.test(abs)) {
    const scene = JSON.parse(fs.readFileSync(abs, "utf8"));
    if (!scene || !Array.isArray(scene.nodes)) throw new Error("Not a Scene JSON (missing nodes[]): " + file);
    return { ...sceneElements(scene), file: abs };
  }
  if (!root) throw new Error("DSL inspection needs the Semagram runtime root");
  const { pathToFileURL } = await import("node:url");
  const mod = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const Semagram = mod.loadEngine();
  const doc = Semagram.parse(fs.readFileSync(abs, "utf8"));
  return { ...dslElements(doc), file: abs, errors: doc.errors || [] };
}
