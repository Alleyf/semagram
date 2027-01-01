#!/usr/bin/env node
// L1 geometry report: the computable layout and legibility checks a compiled figure can be held to
// without a reference image. Reads what the renderer actually drew (layout-resolved atoms and
// routed edges) for both Scene JSON and the legacy DSL, and reports overlaps, edge crossings, edge
// label occlusion, whitespace, grid alignment, type hierarchy, WCAG contrast, palette size and
// colour-blind collisions.
//
// Usage:
//   node bin/geometry.mjs <src.sema|.scene.json> [--json] [--out file] [--check] [--theme original]
//   node bin/geometry.mjs --all [--out docs/validation/geometry] [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEngine, estimateTextWidth, strictLayout } from "./semagram.mjs";
import { compileScene } from "../src/core/scene.mjs";
import { analyzeGeometry } from "../src/core/geometry.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const round = (v, n = 2) => Math.round(v * 10 ** n) / 10 ** n;

// Theme names the DSL resolves at render time (original palette, the CLI default).
const THEME = { ink: "#111827", bg: "#ffffff", muted: "#475569", known: "#4a86c5", emerging: "#fce588", query: "#9d83be", clsGreen: "#4f7c3c", repBrown: "#7c3008", genBlue: "#2f578e", accent: "#7c3aed" };
const EXTRA = { blue: "#3b82c4", cyan: "#0ea5e9", red: "#dc2626", violet: "#7c3aed", emerald: "#16a34a", amber: "#d97706", slate: "#475569" };
const resolve = (v, fallback) => {
  if (v === undefined || v === null || v === "") return fallback;
  const s = String(v);
  if (s === "none" || s === "transparent") return null;
  if (Object.hasOwn(THEME, s)) return THEME[s];
  if (Object.hasOwn(EXTRA, s)) return EXTRA[s];
  return s;
};
// Composite primitives snap their micro-labels to the five-step type scale (12/16/20/24/28).
const snapType = (v, d = 12) => {
  const n = Number.isFinite(Number(v)) && v !== "" && v !== undefined ? Number(v) : d;
  let best = 12, bd = Infinity;
  for (const s of [12, 16, 20, 24, 28]) { const dd = Math.abs(s - n); if (dd < bd) { bd = dd; best = s; } }
  return best;
};

// Rendered width of a formula: the LaTeX source is far wider than the glyphs it draws, so strip
// commands, braces and script markers down to the visible symbols before measuring.
const MATH_SYMBOLS = { cdot: "·", times: "×", div: "÷", pm: "±", mp: "∓", le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠", approx: "≈", sim: "∼", to: "→", rightarrow: "→", leftarrow: "←", Rightarrow: "⇒", Leftarrow: "⇐", leftrightarrow: "↔", infty: "∞", partial: "∂", nabla: "∇", sum: "∑", prod: "∏", int: "∫", sqrt: "√", alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", theta: "θ", lambda: "λ", mu: "μ", pi: "π", sigma: "σ", tau: "τ", phi: "φ", varphi: "φ", psi: "ψ", omega: "ω", kappa: "κ", vartheta: "ϑ", chi: "χ", zeta: "ζ", eta: "η", iota: "ι", nu: "ν", xi: "ξ", upsilon: "υ", varrho: "ϱ", varsigma: "ς", varpi: "ϖ", Re: "ℜ", Im: "ℑ", aleph: "ℵ", triangle: "△", square: "□", diamond: "◇", blacksquare: "■", Delta: "Δ", Gamma: "Γ", Lambda: "Λ", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω", ldots: "…", cdots: "⋯", dots: "…", quad: " ", qquad: " ", left: "", right: "", mathit: "", mathbf: "", mathrm: "", text: "", operatorname: "", mathcal: "", mathbb: "" };
export function mathRenderedWidth(expr, size) {
  // Recursive width estimate that matches how the engine lays out math: scripts at 0.64,
  // \frac at 0.78, \sqrt at 0.92, \sum at 1.48, accents/styled groups at 1.0.
  const sym = (name) => {
    if (Object.hasOwn(MATH_SYMBOLS, name)) return MATH_SYMBOLS[name];
    let out = "", rest = name;
    while (rest) {
      let hit = "";
      for (let k = rest.length; k > 1; k--) if (Object.hasOwn(MATH_SYMBOLS, rest.slice(0, k))) { hit = rest.slice(0, k); break; }
      if (hit) { out += MATH_SYMBOLS[hit]; rest = rest.slice(hit.length); }
      else { out += rest[0]; rest = rest.slice(1); }
    }
    return out;
  };
  const readBraced = (s, i) => {
    if (s[i] !== "{") return { val: s[i] || "", end: i + 1 };
    let depth = 0, st = i + 1;
    for (let j = i; j < s.length; j++) {
      if (s[j] === "{") depth++;
      else if (s[j] === "}") { depth--; if (depth === 0) return { val: s.slice(st, j), end: j + 1 }; }
    }
    return { val: s.slice(st), end: s.length };
  };
  const width = (s, sz) => {
    let w = 0, i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { w += sz * 0.28; i++; continue; }
      if (ch === "\\") {
        const m = /^\\([A-Za-z]+)/.exec(s.slice(i));
        if (m) {
          const cmd = m[1];
          i += m[0].length;
          if (cmd === "frac") {
            const a = readBraced(s, i); i = a.end;
            const b = readBraced(s, i); i = b.end;
            w += Math.max(width(a.val, sz * 0.78), width(b.val, sz * 0.78)) + 9;
          } else if (cmd === "sqrt") {
            const a = readBraced(s, i); i = a.end;
            w += width(a.val, sz * 0.92) + 12;
          } else if (cmd === "hat" || cmd === "bar" || cmd === "tilde" || cmd === "vec") {
            const a = readBraced(s, i); i = a.end;
            w += width(a.val, sz);
          } else if (cmd === "text" || cmd === "mathrm" || cmd === "mathbf" || cmd === "mathit" || cmd === "mathcal" || cmd === "mathbb" || cmd === "operatorname") {
            const a = readBraced(s, i); i = a.end;
            w += width(a.val, sz);
          } else if (cmd === "sum" || cmd === "prod") {
            w += estimateTextWidth(cmd === "sum" ? "∑" : "∏", `${sz * 1.48}px Times New Roman`);
            if (s[i] === "_" || s[i] === "^") { i++; const a = readBraced(s, i); i = a.end; w = Math.max(w, width(a.val, sz * 0.62)); }
            if (s[i] === "_" || s[i] === "^") { i++; const a = readBraced(s, i); i = a.end; }
          } else {
            w += estimateTextWidth(sym(cmd), `${sz}px Times New Roman`);
          }
          continue;
        }
        i++;
        if (i < s.length && /[,;:! ]/.test(s[i])) { w += sz * 0.28; i++; }
        else if (i < s.length) { w += estimateTextWidth(s[i], `${sz}px Times New Roman`); i++; }
        continue;
      }
      if (ch === "_" || ch === "^") {
        i++;
        const a = readBraced(s, i); i = a.end;
        w += width(a.val, sz * 0.64);
        continue;
      }
      if (ch === "{" || ch === "}") { i++; continue; }
      let j = i;
      while (j < s.length && !/[\s\\{}^_]/.test(s[j])) j++;
      if (j === i) j++;
      w += estimateTextWidth(s.slice(i, j), `${sz}px Times New Roman`);
      i = j;
    }
    return w;
  };
  return Math.max(1, width(String(expr ?? ""), size));
};

// ---------- path extent (control points included: an upper bound on the curve) ----------
function pathExtent(d) {
  const tokens = String(d).match(/[A-Za-z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) || [];
  const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  let i = 0, cmd = null, cx = 0, cy = 0, sx = 0, sy = 0;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const mark = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === null) break;
    if (cmd === "Z" || cmd === "z") { cx = sx; cy = sy; cmd = null; continue; }
    const upper = cmd.toUpperCase(), rel = cmd !== upper, k = arity[upper];
    if (k === undefined || i + k > tokens.length) break;
    const a = tokens.slice(i, i + k).map(Number);
    i += k;
    const pt = ix => [rel ? cx + a[ix] : a[ix], rel ? cy + a[ix + 1] : a[ix + 1]];
    if (upper === "M") { [cx, cy] = pt(0); sx = cx; sy = cy; mark(cx, cy); cmd = rel ? "l" : "L"; }
    else if (upper === "L" || upper === "T") { [cx, cy] = pt(0); mark(cx, cy); }
    else if (upper === "H") { cx = rel ? cx + a[0] : a[0]; mark(cx, cy); }
    else if (upper === "V") { cy = rel ? cy + a[0] : a[0]; mark(cx, cy); }
    else if (upper === "C") { for (const ix of [0, 2, 4]) mark(...pt(ix)); [cx, cy] = pt(4); }
    else if (upper === "S" || upper === "Q") { for (const ix of [0, 2]) mark(...pt(ix)); [cx, cy] = pt(2); }
    else if (upper === "A") { const [ex, ey] = pt(5); const r = Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.hypot(ex - cx, ey - cy) / 2); mark(cx - r, cy - r); mark(cx + r, cy + r); mark(ex, ey); cx = ex; cy = ey; }
  }
  return Number.isFinite(x0) ? [x0, y0, x1, y1] : null;
}

// ---------- Scene JSON ----------
function sceneAtoms(scene) {
  const { atoms, edges, diagnostics } = compileScene(scene, { audit: true });
  const errors = diagnostics.filter(d => d.severity === "error");
  if (errors.length) throw Error(`scene does not compile: ${errors[0].code}${errors[0].id ? " " + errors[0].id : ""} — ${errors[0].message}`);
  const worldBox = (matrix, local) => {
    const [a, b, c, d, e, f] = matrix;
    const pts = [[local[0], local[1]], [local[2], local[1]], [local[0], local[3]], [local[2], local[3]]].map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const localBox = a => {
    const style = a.style || {};
    if (a.type === "text") {
      const size = Number(style.fontSize) || 14, align = style.align || "start", leading = Number(style.lineHeight) || size * 1.25;
      const lines = String(a.text ?? "").split("\n");
      const w = Math.max(1, ...lines.map(l => estimateTextWidth(l, `${style.fontWeight || "normal"} ${size}px ${style.fontFamily || "Arial"}`)));
      const left = align === "middle" ? -w / 2 : align === "end" ? -w : 0;
      return [left, -size, left + w, (lines.length - 1) * leading + size * 0.25];
    }
    if (a.type === "math" && a.outline) {
      const o = a.outline, align = style.align || "start";
      const dx = align === "middle" ? -o.advance / 2 : align === "end" ? -o.advance : 0;
      return [dx, -o.ascent, dx + o.advance, o.descent];
    }
    if (a.type === "line") return [Math.min(0, a.geometry?.x2 ?? 0), Math.min(0, a.geometry?.y2 ?? 0), Math.max(0, a.geometry?.x2 ?? 0), Math.max(0, a.geometry?.y2 ?? 0)];
    if (a.geometry?.points) {
      const xs = a.geometry.points.map(p => Number(p[0])), ys = a.geometry.points.map(p => Number(p[1]));
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    }
    if (a.geometry?.d !== undefined) {
      const ext = pathExtent(Array.isArray(a.geometry.d) ? a.geometry.d.join(" ") : a.geometry.d);
      if (ext) return ext;
    }
    return [0, 0, a.w, a.h];
  };
  const worldPoints = (matrix, pts) => {
    const [a, b, c, d, e, f] = matrix;
    return pts.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
  };
  const out = atoms.map(a => {
    const style = a.style || {};
    const kind = a.type === "text" || a.type === "math" ? "text" : a.type === "image" ? "image" : a.type === "path" || a.type === "polyline" || a.type === "line" ? "stroke" : "shape";
    const poly = a.type === "polygon" && a.geometry?.points ? worldPoints(a.matrix, a.geometry.points.map(p => [Number(p[0]), Number(p[1])])) : null;
    const anchor = a.type === "text" || a.type === "math"
      ? worldPoints(a.matrix, [[0, 0]])[0]
      : a.type === "ellipse" ? worldPoints(a.matrix, [[Number(a.w) / 2 || 0, Number(a.h) / 2 || 0]])[0] : null;
    const rot = a.type === "text" && a.matrix ? Math.round(Math.atan2(a.matrix[1], a.matrix[0]) * 180 / Math.PI) : 0;
    return {
      id: a.id, type: a.type, kind, box: worldBox(a.matrix, localBox(a)), anchor, poly, rot,
      fill: style.fill && style.fill !== "none" ? style.fill : null, stroke: style.stroke && style.stroke !== "none" ? style.stroke : null,
      strokeWidth: Number(style.strokeWidth) || 1, alpha: a.alpha ?? 1,
      text: a.text ?? null, fontSize: Number(style.fontSize) || (a.type === "math" ? Number(a.fontSize) || 16 : 12),
      fontWeight: style.fontWeight || "normal", fontFamily: style.fontFamily || "Arial", align: style.align || "start",
    };
  });
  const edgeOut = edges.map(e => ({
    id: e.id, points: e.points, stroke: e.style?.stroke, strokeWidth: e.style?.strokeWidth,
    label: e.label ? { text: e.label.text, box: labelBox(e.label.text, e.label.x, e.label.y, e.label.size, "Times New Roman") } : null,
  }));
  return { atoms: out, edges: edgeOut, background: scene.canvas?.background || "#ffffff", canvas: { width: scene.canvas?.width, height: scene.canvas?.height } };
}

// A label's box from its anchor and baseline: the renderer centres the run on x and sits the
// baseline at y, so the box spans one em above the baseline and a quarter em below it.
function labelBox(text, x, y, size, family) {
  const w = estimateTextWidth(text, `${size}px ${family}`);
  return [x - w / 2, y - size, x + w / 2, y + size * 0.25];
}

// ---------- legacy DSL ----------
export function dslAtoms(engine, source, theme) {
  const res = engine.compile(source, { theme });
  const doc = res.doc;
  const strip = s => String(s ?? "").replace(/\{#([^:}]+):([^}]*)\}/g, "$2").replace(/\$([^$]*)\$/g, "$1");
  const runsOf = (text, base) => {
    const out = [];
    const re = /\{#([^:}]+):([^}]*)\}/g;
    let last = 0, m;
    while ((m = re.exec(String(text ?? "")))) {
      if (m.index > last) out.push({ text: strip(text.slice(last, m.index)), fill: base });
      out.push({ text: m[2], fill: m[1].startsWith("#") || /^rgb/i.test(m[1]) ? m[1] : "#" + m[1] });
      last = m.index + m[0].length;
    }
    if (last < String(text ?? "").length) out.push({ text: strip(text.slice(last)), fill: base });
    return out.length ? out : [{ text: strip(text), fill: base }];
  };
  const num = (a, k, d) => (a[k] !== undefined && Number.isFinite(Number(a[k])) ? Number(a[k]) : d);
  const atoms = [];
  // Paint order: back, then mid, then front — the same order the renderer emits, so the topmost
  // solid behind a text run is the one the reader actually sees.
  const layerRank = (it) => (it.attrs?.layer === "back" ? 0 : it.attrs?.layer === "front" ? 2 : 1);
  const ordered = doc.items.map((it, i) => ({ it, i })).sort((p, q) => layerRank(p.it) - layerRank(q.it) || p.i - q.i).map(x => x.it);
  // Text labels keyed by id, so an `icon ref=<text-id>` can be placed against the run it annotates
  // (same rule the renderer uses: icon size follows the label, centred on its line box, gap px apart).
  const textRefs = new Map();
  for (const it of ordered) {
    if (it.type !== "text" || !it.id) continue;
    const a = it.attrs || {};
    let size = num(a, "size", 12);
    const rawFont = String(a.font || "").trim();
    const family = /sans|arial|calibri|comic/i.test(rawFont) ? "Arial" : "Times New Roman";
    const fontFactor = /narrow/i.test(rawFont) ? 0.82 : /calibri/i.test(rawFont) ? 0.90 : 1;
    const wt = a.weight || "normal";
    let lines = strip(a.text).split(/\\n|\n/);
    const wrapW = num(a, "wrap", 0);
    if (wrapW > 0) {
      const out = [];
      for (const p of lines) {
        const words = p.split(/\s+/).filter(Boolean);
        let cur = "";
        for (const wd of words) {
          const cand = cur ? cur + " " + wd : wd;
          if (cur && estimateTextWidth(cand, `${wt} ${size}px ${family}`) > wrapW) { out.push(cur); cur = wd; }
          else cur = cand;
        }
        if (cur) out.push(cur);
      }
      lines = out.length ? out : [""];
    }
    let w = Math.max(1, ...lines.map(l => estimateTextWidth(l, `${wt} ${size}px ${family}`))) * fontFactor * num(a, "scale_x", 1);
    const maxw = num(a, "maxw", 0);
    if (maxw > 0 && w > maxw) { size = size * (maxw / w); w = maxw; }
    const x = num(a, "x", 0), y = num(a, "y", 0);
    const leftRel = a.align === "middle" ? -w / 2 : a.align === "end" ? -w : 0;
    textRefs.set(String(it.id), { left: x + leftRel, right: x + leftRel + w, size, baseline: y });
  }
  for (const it of ordered) {
    const a = it.attrs || {};
    const type = it.type;
    let box = null, kind = "shape", fill = null, stroke = null, text = null, fontSize = 12, fontWeight = "normal", fontFamily = "Arial", align = "start", runs = null, anchor = null, rot = 0, rotPoly = null;
    if (type === "text") {
      kind = "text";
      let size = num(a, "size", 12);
      let lines = strip(a.text).split(/\\n|\n/);
      const rawFont = String(a.font || "").trim();
      const family = /sans|arial|calibri|comic/i.test(rawFont) ? "Arial" : "Times New Roman";
      // Narrow / humanist faces are narrower than Arial; scale the estimate so the QA gate does
      // not report phantom overlaps on condensed labels.
      const fontFactor = /narrow/i.test(rawFont) ? 0.82 : /calibri/i.test(rawFont) ? 0.90 : 1;
      const wt = a.weight || "normal";
      const wrapW = num(a, "wrap", 0);
      if (wrapW > 0) {
        const out = [];
        for (const p of lines) {
          const words = p.split(/\s+/).filter(Boolean);
          let cur = "";
          for (const wd of words) {
            const cand = cur ? cur + " " + wd : wd;
            if (cur && estimateTextWidth(cand, `${wt} ${size}px ${family}`) > wrapW) { out.push(cur); cur = wd; }
            else cur = cand;
          }
          if (cur) out.push(cur);
        }
        lines = out.length ? out : [""];
      }
      let w = Math.max(1, ...lines.map(l => estimateTextWidth(l, `${wt} ${size}px ${family}`))) * fontFactor * num(a, "scale_x", 1);
      const maxw = num(a, "maxw", 0);
      if (maxw > 0 && w > maxw) { size = size * (maxw / w); w = maxw; }
      const x = num(a, "x", 0), y = num(a, "y", 0);
      const leftRel = a.align === "middle" ? -w / 2 : a.align === "end" ? -w : 0;
      const topRel = -size, botRel = (lines.length - 1) * size * 1.25 + size * 0.25;
      rot = num(a, "rot", 0);
      if (rot) {
        // Rotated text: rotate the four corners around the anchor (x, y) and take the bounding box;
        // the oriented quad is kept so overlap tests can use the real glyph footprint.
        const rad = rot * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
        const corners = [[leftRel, topRel], [leftRel + w, topRel], [leftRel + w, botRel], [leftRel, botRel]]
          .map(([px, py]) => [x + px * cos - py * sin, y + px * sin + py * cos]);
        const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
        box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        rotPoly = corners;
      } else {
        box = [x + leftRel, y + topRel, x + leftRel + w, y + botRel];
      }
      anchor = [x, y];
      fill = resolve(a.color, THEME.ink); text = strip(a.text); fontSize = size; fontWeight = a.weight || "normal"; fontFamily = family; align = a.align || "start";
      runs = runsOf(a.text, fill);
    } else if (type === "math") {
      kind = "text";
      let size = num(a, "size", 12);
      const expr = String(a.expr ?? "");
      let w = mathRenderedWidth(expr, size);
      const maxw = num(a, "maxw", 0);
      if (maxw > 0 && w > maxw) { size = size * (maxw / w); w = maxw; }
      const x = num(a, "x", 0), y = num(a, "y", 0);
      const left = a.align === "middle" ? x - w / 2 : a.align === "end" ? x - w : x;
      box = [left, y - size, left + w, y + size * 0.25];
      anchor = [x, y];
      fill = resolve(a.color, THEME.ink); text = expr; fontSize = size; fontFamily = "Times New Roman"; align = a.align || "start";
      runs = [{ text: expr, fill }];
    } else if (type === "circle" || type === "dot") {
      const cx = num(a, "cx", 0), cy = num(a, "cy", 0), r = num(a, "r", 0);
      box = [cx - r, cy - r, cx + r, cy + r]; anchor = [cx, cy]; fill = resolve(a.fill, null); stroke = resolve(a.stroke, null);
    } else if (type === "ellipse") {
      const cx = num(a, "cx", 0), cy = num(a, "cy", 0), rx = num(a, "rx", 0), ry = num(a, "ry", 0);
      box = [cx - rx, cy - ry, cx + rx, cy + ry]; anchor = [cx, cy]; fill = resolve(a.fill, null); stroke = resolve(a.stroke, null);
    } else if (type === "path") {
      kind = "stroke"; box = pathExtent(a.d); stroke = resolve(a.stroke, null);
    } else if (type === "brace") {
      kind = "stroke"; stroke = resolve(a.stroke, null);
      const hasX = a.x1 !== undefined && a.x2 !== undefined, hasY = a.y1 !== undefined && a.y2 !== undefined;
      if (hasX) {
        const xa = Math.min(num(a, "x1", 0), num(a, "x2", 0)), xb = Math.max(num(a, "x1", 0), num(a, "x2", 0));
        const y0 = num(a, "y", 0), d = Math.max(4, num(a, "depth", num(a, "size", 12)));
        box = [xa, y0 - d, xb, y0 + d];
      } else if (hasY) {
        const ya = Math.min(num(a, "y1", 0), num(a, "y2", 0)), yb = Math.max(num(a, "y1", 0), num(a, "y2", 0));
        const x0 = num(a, "x", 0), d = Math.max(4, num(a, "depth", num(a, "size", 12)));
        box = [x0 - d, ya, x0 + d, yb];
      } else {
        const x = num(a, "x", 0), y = num(a, "y", 0), h = num(a, "h", 0), w = num(a, "w", 0), dir = String(a.dir || "right").toLowerCase();
        if (dir === "up" || dir === "down") box = [x, y - Math.abs(h), x + w, y + Math.abs(h)];
        else box = [x - 24, y, x + 24, y + h];
      }
    } else if (type === "legend") {
      const lx = num(a, "x", 0), ly = num(a, "y", 0), dir = String(a.dir || "row").toLowerCase();
      const items = String(a.items || a.labels || "").split(",").map(v => v.trim()).filter(Boolean);
      const cols = String(a.colors || a.item_colors || "known,emerging,query").split(",").map(v => v.trim()).filter(Boolean).map(v => resolve(v, "#e0f2fe"));
      const size = num(a, "size", 11), color = resolve(a.color, THEME.ink), alpha = num(a, "opacity", 1);
      const swatch = num(a, "swatch", size * 0.95), lgap = num(a, "gap", size * 0.45), itemGap = num(a, "item_gap", size * 1.4);
      const fontRaw = String(a.font || (doc.canvas && doc.canvas.font) || res.canvas?.font || "").trim();
      const family = /^(sans|arial)$/i.test(fontRaw) ? "Arial" : /^(times|serif|math)$/i.test(fontRaw) || !fontRaw ? "Times New Roman" : fontRaw;
      let cursor = 0;
      items.forEach((t, i) => {
        const col = cols[i % cols.length], tw = estimateTextWidth(t, `${size}px ${family}`);
        if (dir === "col") {
          const yy = ly + cursor, cy = yy + size * 0.32;
          atoms.push({
            id: it.id ? `${it.id}:${i}` : null, type: "rect", kind: "shape", box: [lx, cy - swatch * 0.36, lx + swatch, cy + swatch * 0.36], poly: null,
            fill: col, stroke: null, strokeWidth: 1, alpha, text: null, fontSize: 12, fontWeight: "normal", fontFamily: "Arial", align: "start", runs: null,
          });
          atoms.push({
            id: it.id ? `${it.id}:${i}:text` : null, type: "text", kind: "text", box: [lx + swatch + lgap, yy, lx + swatch + lgap + tw, yy + size], anchor: [lx + swatch + lgap, cy], poly: null,
            fill: color, stroke: null, strokeWidth: 1, alpha, text: t, fontSize: size, fontWeight: "normal", fontFamily: family, align: "start", runs: [{ text: t, fill: color }],
          });
          cursor += size * num(a, "lh", 1.5);
        } else {
          const xx = lx + cursor, cy = ly + size * 0.32;
          atoms.push({
            id: it.id ? `${it.id}:${i}` : null, type: "rect", kind: "shape", box: [xx, cy - swatch * 0.36, xx + swatch, cy + swatch * 0.36], poly: null,
            fill: col, stroke: null, strokeWidth: 1, alpha, text: null, fontSize: 12, fontWeight: "normal", fontFamily: "Arial", align: "start", runs: null,
          });
          atoms.push({
            id: it.id ? `${it.id}:${i}:text` : null, type: "text", kind: "text", box: [xx + swatch + lgap, ly, xx + swatch + lgap + tw, ly + size], anchor: [xx + swatch + lgap, cy], poly: null,
            fill: color, stroke: null, strokeWidth: 1, alpha, text: t, fontSize: size, fontWeight: "normal", fontFamily: family, align: "start", runs: [{ text: t, fill: color }],
          });
          cursor += swatch + lgap + tw + itemGap;
        }
      });
      continue;
    } else if (type === "zoom_callout") {
      // Source frame + magnified target panel are two rects; the label sits inside the target.
      const sx = num(a, "x", 0), sy = num(a, "y", 0), sw0 = num(a, "w", 60), sh0 = num(a, "h", 40);
      const tx = num(a, "tx", sx + sw0 + 80), ty = num(a, "ty", sy), tw = num(a, "tw", 200), th = num(a, "th", 140);
      const col = resolve(a.stroke, "#1d4ed8"), lw = num(a, "sw", 1.2);
      const tgtFill = resolve(a.fill, "#edf1fc");
      atoms.push({
        id: it.id ? `${it.id}:src` : null, type: "rect", kind: "shape", box: [sx, sy, sx + sw0, sy + sh0], anchor: null, poly: null,
        fill: a.src_fill ? resolve(a.src_fill, null) : null, stroke: col, strokeWidth: lw, alpha: 1, text: null, fontSize: 12, fontWeight: "normal", fontFamily: "Arial", align: "start", runs: null,
      });
      atoms.push({
        id: it.id ? `${it.id}:tgt` : null, type: "rect", kind: "shape", box: [tx, ty, tx + tw, ty + th], anchor: null, poly: null,
        fill: tgtFill, stroke: col, strokeWidth: lw, alpha: 1, text: null, fontSize: 12, fontWeight: "normal", fontFamily: "Arial", align: "start", runs: null,
      });
      const zlbl = String(a.label || a.title || "");
      if (zlbl) {
        const lsz = snapType(num(a, "label_size", 12));
        const lw2 = estimateTextWidth(zlbl, `700 ${lsz}px Arial`);
        const lx = tx + 8, ly = ty + lsz + 6, lcol = resolve(a.label_color, col);
        atoms.push({
          id: it.id ? `${it.id}:label` : null, type: "text", kind: "text", box: [lx, ly - lsz, lx + lw2, ly + lsz * 0.25], anchor: [lx, ly], poly: null,
          fill: lcol, stroke: null, strokeWidth: 1, alpha: 1, text: zlbl, fontSize: lsz, fontWeight: "700", fontFamily: "Arial", align: "start", runs: [{ text: zlbl, fill: lcol }],
        });
      }
      continue;
    } else if (type === "status_badge") {
      const STATUS = {
        ok: ["#e9f8ee", "#166534", "check"], fail: ["#fdecec", "#b91c1c", "cross"], warn: ["#fff6df", "#b45309", "warn"],
        info: ["#eaf2fd", "#1d4ed8", "bulb"], frozen: ["#eef2f7", "#475569", "lock"], train: ["#eaf2fd", "#1d4ed8", "flame"],
        ours: ["#fff6df", "#b45309", "star"], new: ["#f3ecfd", "#6d28d9", "lightning"], neutral: ["#f1f5f9", "#334155", "tick"],
      };
      const stKey = String(a.status || "neutral").toLowerCase();
      const def = STATUS[stKey] || STATUS.neutral;
      const bx = num(a, "x", 0), by = num(a, "y", 0);
      const ssz = snapType(num(a, "size", 12));
      const bh = Math.max(ssz + 8, num(a, "h", ssz + 8));
      const txt = String(a.text || a.label || "");
      const hasIcon = Boolean(a.icon || def[2]);
      const isz = hasIcon ? num(a, "icon_size", Math.min(bh - 8, ssz * 1.05)) : 0;
      const spad = num(a, "pad", 8), sgap = hasIcon ? num(a, "gap", 4) : 0;
      const tw = estimateTextWidth(txt, `600 ${ssz}px Arial`);
      const bw = a.w !== undefined ? num(a, "w", 0) : Math.max(bh, tw + spad * 2 + (hasIcon ? isz + sgap : 0));
      const sfill = resolve(a.fill, def[0]), sink = resolve(a.color, def[1]);
      atoms.push({
        id: it.id || null, type: "rect", kind: "shape", box: [bx, by, bx + bw, by + bh], anchor: null, poly: null,
        fill: sfill, stroke: a.stroke && a.stroke !== "none" ? resolve(a.stroke, def[1]) : null, strokeWidth: num(a, "sw", 0.8), alpha: 1, text: null, fontSize: 12, fontWeight: "normal", fontFamily: "Arial", align: "start", runs: null,
      });
      if (txt) {
        const stx = hasIcon ? bx + spad + isz + sgap + (bw - spad * 2 - isz - sgap) / 2 : bx + bw / 2;
        const by2 = by + bh / 2 + ssz * 0.35;
        atoms.push({
          id: it.id ? `${it.id}:text` : null, type: "text", kind: "text", box: [stx - tw / 2, by2 - ssz, stx + tw / 2, by2 + ssz * 0.25], anchor: [stx, by2], poly: null,
          fill: sink, stroke: null, strokeWidth: 1, alpha: 1, text: txt, fontSize: ssz, fontWeight: "600", fontFamily: "Arial", align: "middle", runs: [{ text: txt, fill: sink }],
        });
      }
      continue;
    } else if (type === "poly") {
      const pts = String(a.pts || "").trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite));
      if (pts.length) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
      fill = resolve(a.fill, null); stroke = resolve(a.stroke, null);
    } else if (type === "asset" || type === "photo") {
      kind = "image"; const x = num(a, "x", 0), y = num(a, "y", 0), w = num(a, "w", 0), h = num(a, "h", 0); box = [x, y, x + w, y + h];
    } else if (type === "icon") {
      let x = num(a, "x", 0), y = num(a, "y", 0), s = num(a, "size", 16);
      const ref = a.ref ? textRefs.get(String(a.ref)) : null;
      if (ref) {
        s = a.size !== undefined ? num(a, "size", 16) : ref.size * num(a, "icon_scale", 1);
        const gap = num(a, "gap", 6), pos = String(a.pos || "left").toLowerCase();
        x = (pos === "right" ? ref.right + gap : ref.left - gap - s) + num(a, "dx", 0);
        y = ref.baseline - ref.size * 0.35 - s / 2 + num(a, "dy", 0);
        box = [x, y, x + s, y + s];
      } else box = [x, y, x + s * 1.2, y + s * 1.2];
      fill = resolve(a.color, null);
    } else if (type === "logo") {
      const x = num(a, "x", 0), y = num(a, "y", 0), s = num(a, "size", num(a, "w", num(a, "h", 24)));
      box = [x, y, x + s, y + s]; fill = resolve(a.color, null);
    } else if (type === "illustration") {
      const x = num(a, "x", 0), y = num(a, "y", 0), s = num(a, "size", num(a, "w", num(a, "h", 96)));
      box = [x, y, x + num(a, "w", s), y + num(a, "h", s)]; fill = resolve(a.color, null);
    } else if (type === "vec") {
      const x = num(a, "x", 0), y = num(a, "y", 0), n = num(a, "n", 1), cw = num(a, "cw", 12), ch = num(a, "ch", 12);
      box = [x, y, x + ((a.dir || "h") === "h" ? n * cw : cw), y + ((a.dir || "h") === "h" ? ch : n * ch)]; fill = resolve(a.fill, null); stroke = resolve(a.stroke, null);
    } else if (type === "vec_col") {
      const x = num(a, "x", 0), y = num(a, "y", 0), n = num(a, "n", 1), r = num(a, "r", 5), gap = num(a, "gap", 14);
      box = [x - r, y - r, x + r, y + (n - 1) * gap + r]; fill = resolve(a.fill, null); stroke = resolve(a.stroke, null);
    } else if (type === "star") {
      const cx = num(a, "cx", 0), cy = num(a, "cy", 0), r = num(a, "r", 0); box = [cx - r, cy - r, cx + r, cy + r]; anchor = [cx, cy]; fill = resolve(a.fill, null); stroke = resolve(a.stroke, null);
    } else if (type === "op") {
      const cx = num(a, "cx", 0), cy = num(a, "cy", 0), rx = num(a, "rx", 0), ry = num(a, "ry", 0); box = [cx - rx, cy - ry, cx + rx, cy + ry]; anchor = [cx, cy]; fill = resolve(a.fill, null); stroke = resolve(a.stroke, null);
    } else if (type === "wave") {
      const x = num(a, "x", 0), y = num(a, "y", 0), w = num(a, "w", 0), h = num(a, "h", 0); box = [x, y, x + w, y + h]; fill = resolve(a.fill, null); stroke = resolve(a.stroke, null);
    } else if (type === "curve") {
      const x = num(a, "x", 0), y = num(a, "y", 0), w = num(a, "w", 0), h = num(a, "h", 0); box = [x, y, x + w, y + h]; fill = resolve(a.fill, null); stroke = resolve(a.c ?? a.stroke, null);
    } else if (type === "hop_graph") {
      const cx = num(a, "cx", 0), cy = num(a, "cy", 0), rings = num(a, "rings", 1), step = num(a, "r_step", 30), r = num(a, "node_r", 6);
      const reach = rings * step + r; box = [cx - reach, cy - reach, cx + reach, cy + reach]; anchor = [cx, cy];
    } else if (type === "radar") {
      const cx = num(a, "cx", 0), cy = num(a, "cy", 0), r = num(a, "r", 0); box = [cx - r, cy - r, cx + r, cy + r]; anchor = [cx, cy];
    } else if (type === "tokens") {
      const x = num(a, "x", 0), y = num(a, "y", 0), w = num(a, "w", 34), h = num(a, "h", 20), gap = num(a, "gap", 4);
      const items = String(a.items || a.labels || "x_1,x_2,x_3").split(",").map(v => v.trim()).filter(Boolean);
      const cols = a.item_colors
        ? String(a.item_colors).split(",").map(c => c.trim()).filter(Boolean).map(c => resolve(c, "#e0f2fe"))
        : a.colors ? String(a.colors).split(",").map(c => c.trim()).filter(Boolean) : [resolve(a.fill, "#e0f2fe")];
      const st = a.stroke === "none" ? null : resolve(a.stroke, THEME.ink);
      const sw = num(a, "sw", 1.2), size = num(a, "size", 10.5), color = resolve(a.color, THEME.ink), alpha = num(a, "opacity", 1);
      const fontRaw = String(a.font || (doc.canvas && doc.canvas.font) || res.canvas?.font || "").trim();
      const family = /^(sans|arial)$/i.test(fontRaw) ? "Arial" : /^(times|serif|math)$/i.test(fontRaw) || !fontRaw ? "Times New Roman" : fontRaw;
      items.forEach((t, i) => {
        const bx = x + i * (w + gap), cx = bx + w / 2, cy = y + h / 2;
        atoms.push({
          id: it.id ? `${it.id}:${i}` : null, type: "rect", kind: "shape", box: [bx, y, bx + w, y + h], poly: null,
          fill: cols[i % cols.length], stroke: st, strokeWidth: sw, alpha, text: null, fontSize: 12, fontWeight: "normal", fontFamily: "Arial", align: "start", runs: null,
        });
        const tw = estimateTextWidth(t, `${size}px ${family}`);
        atoms.push({
          id: it.id ? `${it.id}:${i}:text` : null, type: "text", kind: "text", box: [cx - tw / 2, cy - size * 0.7, cx + tw / 2, cy + size * 0.3], anchor: [cx, cy], poly: null,
          fill: color, stroke: null, strokeWidth: 1, alpha, text: t, fontSize: size, fontWeight: "normal", fontFamily: family, align: "middle", runs: [{ text: t, fill: color }],
        });
      });
      continue;
    } else if (type === "dot_row") {
      const x = num(a, "x", 0), y = num(a, "y", 0), n = Math.max(1, Math.min(60, Math.round(num(a, "n", 5))));
      const r = Math.max(1, num(a, "r", 5)), gap = num(a, "gap", 14);
      const cols = String(a.colors || "#cbd5e1").split(",").map(v => v.trim()).filter(Boolean).map(v => resolve(v, "#cbd5e1"));
      const actCol = resolve(a.active_color, "#1d4ed8");
      const act = new Set(String(a.active || "").split(",").map(v => Number(v.trim())).filter(Number.isFinite));
      const st = a.stroke === "none" ? null : resolve(a.stroke, THEME.ink), sw = num(a, "sw", 1.2), alpha = num(a, "opacity", 1);
      const labs = a.labels ? String(a.labels).split(",").map(v => v.trim()) : [];
      const lsz = num(a, "label_size", 10.5), lcol = resolve(a.label_color, "#475569");
      const fontRaw = String(a.font || (doc.canvas && doc.canvas.font) || res.canvas?.font || "").trim();
      const family = /^(sans|arial)$/i.test(fontRaw) ? "Arial" : /^(times|serif|math)$/i.test(fontRaw) || !fontRaw ? "Times New Roman" : fontRaw;
      for (let i = 0; i < n; i++) {
        const cx = x + i * gap, cy = y;
        atoms.push({
          id: it.id ? `${it.id}:${i}` : null, type: "circle", kind: "shape", box: [cx - r, cy - r, cx + r, cy + r], anchor: [cx, cy], poly: null,
          fill: act.has(i + 1) ? actCol : cols[i % cols.length], stroke: st, strokeWidth: sw, alpha, text: null, fontSize: 12, fontWeight: "normal", fontFamily: "Arial", align: "start", runs: null,
        });
        if (labs[i]) {
          const tw = estimateTextWidth(labs[i], `${lsz}px ${family}`);
          atoms.push({
            id: it.id ? `${it.id}:${i}:text` : null, type: "text", kind: "text", box: [cx - tw / 2, cy + r + 3, cx + tw / 2, cy + r + 3 + lsz], anchor: [cx, cy + r + 3 + lsz * 0.8], poly: null,
            fill: lcol, stroke: null, strokeWidth: 1, alpha, text: labs[i], fontSize: lsz, fontWeight: "normal", fontFamily: family, align: "middle", runs: [{ text: labs[i], fill: lcol }],
          });
        }
      }
      continue;
    } else if (type === "chip_row") {
      const x = num(a, "x", 0), y = num(a, "y", 0), w = num(a, "w", 44), h = num(a, "h", 22), gap = num(a, "gap", 6), rx = num(a, "rx", 6);
      const items = String(a.items || a.labels || "a,b,c").split(",").map(v => v.trim()).filter(Boolean);
      const colsRaw = a.colors || a.item_colors;
      const cols = colsRaw ? String(colsRaw).split(",").map(v => v.trim()).filter(Boolean).map(v => resolve(v, "#e0f2fe")) : [resolve(a.fill, "#e0f2fe")];
      const st = a.stroke === "none" ? null : resolve(a.stroke, THEME.ink), sw = num(a, "sw", 1.2), size = num(a, "size", 11), color = resolve(a.color, "#111827"), alpha = num(a, "opacity", 1);
      const fontRaw = String(a.font || (doc.canvas && doc.canvas.font) || res.canvas?.font || "").trim();
      const family = /^(sans|arial)$/i.test(fontRaw) ? "Arial" : /^(times|serif|math)$/i.test(fontRaw) || !fontRaw ? "Times New Roman" : fontRaw;
      items.forEach((t, i) => {
        const bx = x + i * (w + gap), cx = bx + w / 2, cy = y + h / 2;
        atoms.push({
          id: it.id ? `${it.id}:${i}` : null, type: "rect", kind: "shape", box: [bx, y, bx + w, y + h], poly: null,
          fill: cols[i % cols.length], stroke: st, strokeWidth: sw, alpha, text: null, fontSize: 12, fontWeight: "normal", fontFamily: "Arial", align: "start", runs: null,
        });
        const tw = estimateTextWidth(t, `${size}px ${family}`);
        atoms.push({
          id: it.id ? `${it.id}:${i}:text` : null, type: "text", kind: "text", box: [cx - tw / 2, cy - size * 0.7, cx + tw / 2, cy + size * 0.3], anchor: [cx, cy], poly: null,
          fill: color, stroke: null, strokeWidth: 1, alpha, text: t, fontSize: size, fontWeight: "normal", fontFamily: family, align: "middle", runs: [{ text: t, fill: color }],
        });
      });
      continue;
    } else if (a.x !== undefined && a.y !== undefined && a.w !== undefined && a.h !== undefined) {
      const x = num(a, "x", 0), y = num(a, "y", 0), w = num(a, "w", 0), h = num(a, "h", 0); box = [x, y, x + w, y + h];
      fill = resolve(a.fill, type === "rsi_atom" ? a.color : null); stroke = resolve(a.stroke, null);
    }
    if (!box || !box.every(Number.isFinite)) continue;
    const poly = type === "poly" ? String(a.pts || "").trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite)) : (rotPoly || null);
    atoms.push({
      id: it.id || null, type, kind, box, anchor: anchor && anchor.every(Number.isFinite) ? anchor : null, poly: poly && poly.length >= 3 ? poly : null, fill, stroke, strokeWidth: num(a, "sw", 1), alpha: num(a, "opacity", 1), rot,
      text, fontSize, fontWeight, fontFamily, align, runs, clip: /^(1|true|yes)$/i.test(String(a.clip ?? "")),
      halo: Boolean(a.halo || a.bg), verbatim: Boolean(a.verbatim), backdrop: Boolean(a.backdrop),
    });
  }
  const edges = dslEdges(res.svg);
  return { atoms, edges, background: resolve(res.canvas?.bg, THEME.bg), canvas: { width: res.canvas?.w, height: res.canvas?.h } };
}

// Edges are read back from the compiled SVG: the DSL draws them as paths inside #layer_edges and
// puts each label in a pill right after its path.
function dslEdges(svg) {
  const group = /<g id="layer_edges">([\s\S]*?)<\/g>/.exec(svg || "");
  if (!group) return [];
  const body = group[1];
  const out = [];
  const re = /<path\b[^>]*\bd="([^"]+)"[^>]*>|<text\b([^>]*)>([^<]*)<\/text>/g;
  let m, current = null;
  while ((m = re.exec(body))) {
    if (m[1] !== undefined) {
      const points = samplePath(m[1]);
      if (points.length >= 2) { current = { id: null, points, label: null }; out.push(current); }
    } else if (current && m[3]) {
      const attrs = m[2];
      const x = Number((/\bx="([-\d.]+)"/.exec(attrs) || [])[1] || 0), y = Number((/\by="([-\d.]+)"/.exec(attrs) || [])[1] || 0);
      const text = m[3].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
      const w = estimateTextWidth(text, "10.5px Times New Roman") + 10;
      current.label = { text, box: [x - w / 2, y - 9, x + w / 2, y + 7] };
    }
  }
  return out;
}
// Sample an SVG elliptical arc (endpoint parameterisation) into points along the real curve.
// Rounded panels, dashed card corners and ellipse outlines are drawn as arcs; treating an arc as
// its chord bends every corner inward and invents crossings with labels that sit outside the corner.
function arcPoints(x1, y1, rx0, ry0, rotDeg, largeArc, sweep, x2, y2) {
  let rx = Math.abs(rx0), ry = Math.abs(ry0);
  if (!rx || !ry) return [[x2, y2]];
  const phi = (Number(rotDeg) || 0) * Math.PI / 180, cosP = Math.cos(phi), sinP = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const x1p = cosP * dx + sinP * dy, y1p = -sinP * dx + cosP * dy;
  const lam = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
  if (lam > 1) { const s = Math.sqrt(lam); rx *= s; ry *= s; }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const co = (Boolean(Number(largeArc)) !== Boolean(Number(sweep)) ? 1 : -1) * Math.sqrt(Math.max(0, den ? num / den : 0));
  const cxp = co * rx * y1p / ry, cyp = -co * ry * x1p / rx;
  const cx = cosP * cxp - sinP * cyp + (x1 + x2) / 2, cy = sinP * cxp + cosP * cyp + (y1 + y2) / 2;
  const ux = (x1p - cxp) / rx, uy = (y1p - cyp) / ry, vx = (-x1p - cxp) / rx, vy = (-y1p - cyp) / ry;
  const ang = (ax, ay, bx, by) => Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  let theta = ang(1, 0, ux, uy), delta = ang(ux, uy, vx, vy);
  if (!Number(sweep) && delta > 0) delta -= 2 * Math.PI;
  if (Number(sweep) && delta < 0) delta += 2 * Math.PI;
  const n = Math.max(2, Math.ceil(Math.abs(delta) / (Math.PI / 18)));
  const pts = [];
  for (let k = 1; k <= n; k++) {
    const t = theta + delta * k / n, c = Math.cos(t), s = Math.sin(t);
    pts.push([cx + rx * c * cosP - ry * s * sinP, cy + rx * c * sinP + ry * s * cosP]);
  }
  return pts;
}
// Sample a path into a polyline: line segments keep their endpoints, curves are sampled so a
// crossing test sees the curve rather than its chord.
export function samplePath(d) {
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
    const pt = ix => [rel ? cx + a[ix] : a[ix], rel ? cy + a[ix + 1] : a[ix + 1]];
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
    else if (upper === "A") {
      const [ex, ey] = pt(5);
      // The frozen ruler keeps the chord (benchmark figures are calibrated to it); strict layout
      // samples the real arc so rounded panel corners neither hide nor invent a crossing.
      if (strictLayout()) for (const [ax, ay] of arcPoints(cx, cy, a[0], a[1], a[2], a[3], a[4], ex, ey)) push(ax, ay);
      cx = ex; cy = ey; push(cx, cy);
    }
  }
  return pts;
}

// ---------- CLI ----------
function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) opts[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    else opts._.push(a);
  }
  return opts;
}

export function geometryOf(input, { theme = "original", engine } = {}) {
  const isScene = /\.json$/i.test(input);
  const data = isScene ? sceneAtoms(JSON.parse(fs.readFileSync(input, "utf8"))) : dslAtoms(engine || loadEngine(), fs.readFileSync(input, "utf8"), theme);
  const report = analyzeGeometry(data);
  return { kind: "semagram-geometry/1", input: path.relative(root, path.resolve(input)).split(String.fromCharCode(92)).join("/"), ...report };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.all) {
    const outDir = typeof opts.out === "string" ? opts.out : path.join(root, "docs/validation/geometry");
    const engine = loadEngine();
    const files = [
      ...fs.readdirSync(path.join(root, "examples")).filter(f => f.endsWith(".sema")).map(f => path.join(root, "examples", f)),
      ...fs.readdirSync(path.join(root, "examples")).filter(f => f.endsWith(".scene.json")).map(f => path.join(root, "examples", f)),
    ].sort();
    const cases = [];
    for (const f of files) {
      try { cases.push(geometryOf(f, { engine })); }
      catch (e) { cases.push({ kind: "semagram-geometry/1", input: path.relative(root, f).split(String.fromCharCode(92)).join("/"), error: e.message }); }
    }
    const measured = cases.filter(c => !c.error);
    const report = {
      kind: "semagram-geometry/1",
      scope: "examples/*.sema + examples/*.scene.json",
      examples: cases.length,
      measured: measured.length,
      pass: measured.filter(c => c.pass).length,
      clean: measured.filter(c => c.clean).length,
      failures: measured.filter(c => !c.pass).map(c => ({ input: c.input, failed: Object.entries(c.checks).filter(([, ok]) => !ok).map(([k]) => k) })),
      totals: {
        overlaps: measured.reduce((s, c) => s + c.overlap.count, 0),
        crossings: measured.reduce((s, c) => s + c.crossings.count, 0),
        occludedLabels: measured.reduce((s, c) => s + c.labels.occluded, 0),
        contrastViolations: measured.reduce((s, c) => s + c.contrast.violations.length, 0),
      },
      cases,
    };
    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, "report.json");
    fs.writeFileSync(file, JSON.stringify(report, null, 2) + "\n", "utf8");
    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(`geometry report: ${measured.length}/${cases.length} measured, ${report.pass} pass`);
      for (const c of measured) {
        const bad = Object.entries(c.checks).filter(([, ok]) => !ok).map(([k]) => k);
        const warn = Object.entries(c.advisories).filter(([, ok]) => !ok).map(([k]) => k);
        console.log(`  ${bad.length ? "FAIL" : "ok  "} ${c.input}  overlap=${c.overlap.count} cross=${c.crossings.count} labels=${c.labels.occluded}/${c.labels.total} contrast=${c.contrast.min ?? "-"}${bad.length ? "  [" + bad.join(",") + "]" : ""}${warn.length ? "  (" + warn.join(",") + ")" : ""}`);
      }
      console.log(`wrote ${path.relative(root, file)}`);
    }
    return;
  }
  const input = opts._[0];
  if (!input) { console.error("Usage: node bin/geometry.mjs <src.sema|.scene.json> [--json] [--out file] [--check] | --all [--out dir]"); process.exitCode = 2; return; }
  const report = geometryOf(input, { theme: opts.theme || "original" });
  if (typeof opts.out === "string") { fs.mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true }); fs.writeFileSync(opts.out, JSON.stringify(report, null, 2) + "\n", "utf8"); }
  if (opts.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`${report.input}: ${report.pass ? "PASS" : "FAIL"}`);
    console.log(`  atoms=${report.counts.atoms} text=${report.counts.text} shapes=${report.counts.shapes} edges=${report.counts.edges}`);
    console.log(`  overlap=${report.overlap.count} crossings=${report.crossings.count} labelOcclusion=${report.labels.occluded}/${report.labels.total} whitespace=${report.whitespace.whitespace}`);
    console.log(`  alignment: within ${report.alignment.tolerance}px of ${report.alignment.gridStep}px grid=${report.alignment.withinTolerance} sharedEdges=${report.alignment.sharedEdgeFraction}`);
    console.log(`  hierarchy: sizes=[${report.hierarchy.sizes.join(", ")}] monotone=${report.hierarchy.monotone}`);
    console.log(`  contrast: min=${report.contrast.min ?? "-"} violations=${report.contrast.violations.length}`);
    console.log(`  palette: chromatic=${report.palette.chromatic} neutral=${report.palette.neutral} colorblind=${report.colorblind.protanopia.length + report.colorblind.deuteranopia.length}`);
    const bad = Object.entries(report.checks).filter(([, ok]) => !ok).map(([k]) => k);
    const warn = Object.entries(report.advisories).filter(([, ok]) => !ok).map(([k]) => k);
    if (bad.length) console.log(`  failed checks: ${bad.join(", ")}`);
    if (warn.length) console.log(`  advisories: ${warn.join(", ")}`);
  }
  if (opts.check && !report.pass) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
