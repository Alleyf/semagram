// Semagram mechanism figure compiler: structured mechanism spec -> editable .sema DSL.
// Purpose: make reference-guided figures mechanism-level (micro-visuals: token strips, tensors,
// heatmaps, curves, bars, chains, merge gates, graphs, DBs, vectors, formulas) instead of
// stacking labelled rectangles. Output is plain DSL, so the normal engine exports SVG/PNG/PPTX
// (native OMML math, Arial/Times + SimSun) without extra runtime dependencies.

import { readableOn, readablePair } from './contrast.mjs';

const TONES = {
  blue:   { fill: "#eff6ff", line: "#2563eb", deep: "#1e3a8a", tint: "#dbeafe", mid: "#93c5fd" },
  yellow: { fill: "#fffbeb", line: "#d97706", deep: "#92400e", tint: "#fde68a", mid: "#fbbf24" },
  green:  { fill: "#f0fdf4", line: "#16a34a", deep: "#14532d", tint: "#bbf7d0", mid: "#86efac" },
  purple: { fill: "#faf5ff", line: "#7c3aed", deep: "#4c1d95", tint: "#e9d5ff", mid: "#c4b5fd" },
  rose:   { fill: "#fef2f2", line: "#dc2626", deep: "#7f1d1d", tint: "#fecaca", mid: "#fca5a5" },
  orange: { fill: "#fff7ed", line: "#ea580c", deep: "#9a3412", tint: "#fed7aa", mid: "#fdba74" },
  cyan:   { fill: "#ecfeff", line: "#0891b2", deep: "#164e63", tint: "#a5f3fc", mid: "#67e8f9" },
  slate:  { fill: "#f8fafc", line: "#475569", deep: "#0f172a", tint: "#e2e8f0", mid: "#cbd5e1" },
};
const INK = "#0f172a", BODY = "#334155", MUTED = "#64748b", RULE = "#cbd5e1", GRID = "#e2e8f0";
const TONE_ORDER = ["blue", "yellow", "green", "purple", "orange", "cyan", "rose", "slate"];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const r1 = (v) => { const x = Math.round(v * 10) / 10; return Number.isInteger(x) ? String(x) : x.toFixed(1); };
const fmt = (v) => { const x = Math.round(v * 1000) / 1000; return String(x); };

function hexRgb(h) {
  let s = String(h || "#000000").replace("#", "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  const v = parseInt(s.slice(0, 6), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function rgbHex([r, g, b]) {
  const h = (x) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0");
  return "#" + h(r) + h(g) + h(b);
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b), k = clamp(t, 0, 1);
  return rgbHex([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k]);
}
function ramp(stops, t) {
  const s = Array.isArray(stops) && stops.length ? stops : ["#eff6ff", "#3b82f6"];
  const k = clamp(t, 0, 1) * (s.length - 1);
  const i = Math.min(s.length - 2, Math.floor(k));
  return mix(s[i], s[i + 1], k - i);
}
const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/u;
function tw(text, size, bold = false) {
  let w = 0;
  for (const ch of String(text ?? "")) {
    if (CJK.test(ch)) w += size * 1.02;
    else if (ch === " ") w += size * 0.3;
    else if (/[ilI.,:;'|!]/.test(ch)) w += size * 0.32;
    else if (/[MW@#%]/.test(ch)) w += size * 0.86;
    else if (/[A-Z]/.test(ch)) w += size * 0.68;
    else w += size * 0.55;
  }
  return w * (bold ? 1.05 : 1);
}
function escText(s) {
  return String(s ?? "").replace(/"/g, "'").replace(/\r/g, "").replace(/\t/g, " ");
}
function q(s) { return '"' + escText(s).replace(/\n/g, "\\n") + '"'; }
function qm(s) { return '"' + escText(s).replace(/\n/g, " ") + '"'; }
function wrapText(text, maxW, size, bold = false) {
  const out = [];
  for (const para of String(text ?? "").split(/\n/)) {
    if (!para.trim()) { out.push(""); continue; }
    let line = "";
    const flush = () => { if (line.trim()) out.push(line.trim()); line = ""; };
    for (const word of para.trim().split(/\s+/)) {
      const parts = CJK.test(word) ? Array.from(word) : [word];
      for (const part of parts) {
        const sep = line && !CJK.test(part) && !CJK.test(line.slice(-1)) ? " " : "";
        if (line && tw(line + sep + part, size, bold) > maxW) flush();
        line += (line && !CJK.test(part) && !CJK.test(line.slice(-1)) ? " " : "") + part;
      }
    }
    flush();
  }
  return out;
}

const line = {
  text(x, y, text, o = {}) {
    const { size = 8.4, color = BODY, weight = null, align = null, font = null, id = null } = o;
    return `text${id ? " id=" + id : ""} x=${r1(x)} y=${r1(y)} size=${size}${weight ? " weight=" + weight : ""}${font ? " font=" + font : ""}${align ? " align=" + align : ""} color=${color} text=${q(text)}`;
  },
  math(x, y, expr, o = {}) {
    const { size = 10, color = INK, align = null, weight = null } = o;
    return `math x=${r1(x)} y=${r1(y)} size=${size}${weight ? " weight=" + weight : ""}${align ? " align=" + align : ""} color=${color} expr=${qm(expr)}`;
  },
  rect(x, y, w, h, o = {}) {
    const { fill = "#ffffff", stroke = RULE, sw = 1.1, rx = 6, dash = null, label = null, ls = 8.4, lc = INK, weight = "bold", font = "sans", rot = null } = o;
    let s = `rect x=${r1(x)} y=${r1(y)} w=${r1(w)} h=${r1(h)} rx=${rx} fill=${fill} stroke=${stroke} sw=${sw}${dash ? " dash=" + dash : ""}`;
    if (label !== null) s += ` label=${q(label)} label_size=${ls} label_color=${lc} font=${font} weight=${weight}`;
    if (rot) s += ` rot=${rot}`;
    return s;
  },
  path(d, o = {}) {
    const { stroke = INK, sw = 1.2, dash = null, fill = null, arrow = null } = o;
    return `path d=${q(d)} stroke=${stroke} sw=${sw}${dash ? " dash=" + dash : ""}${fill ? " fill=" + fill : ""}${arrow ? " arrow=" + arrow : ""}`;
  },
  circle(cx, cy, r, o = {}) {
    const { fill = "#ffffff", stroke = INK, sw = 1.2, alpha = null } = o;
    return `circle cx=${r1(cx)} cy=${r1(cy)} r=${r1(r)} fill=${fill}${alpha ? " alpha=" + alpha : ""} stroke=${stroke} sw=${sw}`;
  },
  op(cx, cy, sym, o = {}) {
    const { r = 11, fill = "#ffffff", stroke = INK, sw = 1.4, size = 12, color = null } = o;
    return `op cx=${r1(cx)} cy=${r1(cy)} r=${r1(r)} fill=${fill} stroke=${stroke} sw=${sw} sym=${q(sym)} size=${size}${color ? " color=" + color : ""}`;
  },
  icon(name, cx, cy, size, color) {
    if (["db", "gpu", "server", "lock", "clock"].includes(name)) return `icon name=${name} cx=${r1(cx)} cy=${r1(cy)} r=${r1(size / 2)} color=${color}`;
    return `icon name=${name} x=${r1(cx - size / 2)} y=${r1(cy - size / 2)} size=${size} color=${color}`;
  },
};
function arrowPath(x1, y1, x2, y2, color = "#475569", sw = 1.2, dash = null) {
  return line.path(`M ${r1(x1)} ${r1(y1)} L ${r1(x2)} ${r1(y2)}`, { stroke: color, sw, arrow: "end", dash });
}

// ===================== Block renderers =====================
// Each renderer receives (block, x, y, w, tone, env) with y = body top and returns { h, lines }.

function renderTokens(b, x, y, w, T) {
  const items = (b.items || []).map((it) => (typeof it === "string" ? { text: it } : it));
  if (!items.length) return { h: 0, lines: [] };
  const fs = b.fs ?? 8.4, ch = b.ch ?? 22, gap = b.gap ?? 5, sep = b.separator || null;
  const sepW = sep ? tw(sep, fs + 1) + 8 : gap;
  const widths = items.map((it) => Math.max(20, tw(it.text, fs, true) + 14));
  const rows = [];
  let cur = [], curW = 0;
  items.forEach((it, i) => {
    const need = cur.length ? sepW + widths[i] : widths[i];
    if (cur.length && curW + need > w) { rows.push(cur); cur = []; curW = 0; }
    cur.push(i);
    curW += cur.length === 1 ? widths[i] : sepW + widths[i];
  });
  if (cur.length) rows.push(cur);
  const lines = [];
  rows.forEach((row, ri) => {
    let cx = x, cy = y + ri * (ch + 4);
    row.forEach((idx, k) => {
      const it = items[idx];
      const IT = it.tone ? TONES[it.tone] : null;
      const fill = it.fill || (IT ? IT.tint : mix(T.fill, "#ffffff", 0.4));
      const stroke = it.stroke || (IT ? IT.line : T.line);
      const color = readableOn(fill, it.color || INK).color;
      lines.push(line.rect(cx, cy, widths[idx], ch, { fill, stroke, sw: 1.0, rx: 5, label: it.text, ls: fs, lc: color, weight: "bold", font: "sans" }));
      if (k < row.length - 1 && sep) lines.push(line.text(cx + widths[idx] + sepW / 2, cy + ch / 2 + 3.2, sep, { size: fs + 1, color: T.muted, align: "middle", weight: "bold" }));
      cx += widths[idx] + (k < row.length - 1 ? sepW : 0);
    });
  });
  return { h: rows.length * (ch + 4) - 4, lines };
}

function renderTensor(b, x, y, w, T) {
  const slices = clamp(Math.round(num(b.slices, 3)), 1, 6);
  const rows = clamp(Math.round(num(b.rows, 3)), 1, 6);
  const cols = clamp(Math.round(num(b.cols, 1)), 1, 4);
  const bw = num(b.w, 54), bh = num(b.h, 40), dx = num(b.dx, 6), dy = num(b.dy, 5);
  const color = b.color || T.mid, edge = b.edge || T.deep;
  const stackW = bw + (slices - 1) * dx, stackH = bh + (slices - 1) * dy;
  const lines = [];
  for (let i = slices - 1; i >= 0; i--) {
    lines.push(line.rect(x + i * dx, y + (slices - 1 - i) * dy, bw, bh, { fill: mix(color, "#ffffff", 0.08 + 0.12 * i), stroke: edge, sw: 1.05, rx: 3 }));
  }
  const fy = y + (slices - 1) * dy;
  for (let r = 1; r < rows; r++) lines.push(line.path(`M ${r1(x)} ${r1(fy + (bh * r) / rows)} L ${r1(x + bw)} ${r1(fy + (bh * r) / rows)}`, { stroke: edge, sw: 0.55 }));
  for (let c = 1; c < cols; c++) lines.push(line.path(`M ${r1(x + (bw * c) / cols)} ${r1(fy)} L ${r1(x + (bw * c) / cols)} ${r1(fy + bh)}`, { stroke: edge, sw: 0.55 }));
  const tx = x + stackW + 10, ty = y + stackH / 2 + 3;
  if (b.math) lines.push(line.math(tx, ty, b.math, { size: num(b.mathSize, 9.4), color: readableOn(T.fill, T.deep).color }));
  else if (b.shape) lines.push(line.text(tx, ty, b.shape, { size: num(b.shapeSize, 9.0), color: readableOn(T.fill, T.deep).color, font: "serif" }));
  else if (b.caption) lines.push(line.text(tx, ty, b.caption, { size: 8.2, color: T.muted }));
  return { h: stackH, lines };
}

function heatValues(b, rows, cols) {
  const raw = b.values;
  let v = null;
  if (Array.isArray(raw) && raw.length) {
    if (Array.isArray(raw[0])) v = raw.map((row) => Array.from({ length: cols }, (_, c) => num(row[c], 0)));
    else if (raw.length === rows * cols) v = Array.from({ length: rows }, (_, r) => raw.slice(r * cols, (r + 1) * cols).map(Number));
  }
  if (!v) {
    const seed = num(b.seed, 1);
    v = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
      const pat = b.pattern || "wave";
      if (pat === "diag") return Math.max(0.05, 1 - Math.abs(r - c) / Math.max(1, rows - 1));
      if (pat === "gradient") return cols === 1 ? 1 - r / Math.max(1, rows - 1) : c / Math.max(1, cols - 1);
      if (pat === "blocks") return ((r + (b.seed ? seed : 0)) % 2 === 0 ? 0.72 : 0.28) * (0.6 + 0.4 * Math.sin(c * 0.8 + r));
      return clamp(0.5 + 0.5 * Math.sin((r + 1) * 1.27 + (c + 1) * 0.86 + seed), 0, 1);
    }));
  }
  const max = Math.max(1, ...v.flat().map((x) => Math.abs(x)));
  if (max > 1) v = v.map((row) => row.map((x) => x / max));
  if (b.diagonal) for (let i = 0; i < Math.min(rows, cols); i++) v[i][i] = clamp(v[i][i] + 0.45, 0, 1);
  return v.map((row) => row.map((x) => clamp(x, 0, 1)));
}

function renderHeatmap(b, x, y, w, T) {
  const rows = clamp(Math.round(num(b.rows, 4)), 2, 16);
  const cols = clamp(Math.round(num(b.cols, 6)), 2, 20);
  const cellH = num(b.cellH, 14);
  const rowLabels = b.rowLabels || [], colLabels = b.colLabels || [];
  const labelW = rowLabels.length ? Math.max(...rowLabels.map((s) => tw(String(s), 7.2))) + 6 : 0;
  const scaleW = b.scale === false ? 0 : 26;
  const gridW = w - labelW - scaleW;
  const cellW = gridW / cols;
  const vals = heatValues(b, rows, cols);
  const stops = b.colors || [mix(T.tint, "#ffffff", 0.25), T.mid, T.line];
  const lines = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = x + labelW + c * cellW, cy = y + r * cellH;
      lines.push(line.rect(cx + 0.5, cy + 0.5, Math.max(1, cellW - 1), Math.max(1, cellH - 1), { fill: ramp(stops, vals[r][c]), stroke: "#ffffff", sw: 0.6, rx: 1.5 }));
      if (Array.isArray(b.highlight) && b.highlight.some((h) => h[0] === r && h[1] === c)) {
        lines.push(line.rect(cx - 0.5, cy - 0.5, cellW + 1, cellH + 1, { fill: "none", stroke: "#f59e0b", sw: 1.5, rx: 2 }));
      }
      if (b.showValues) { const cf = ramp(stops, vals[r][c]); lines.push(line.text(cx + cellW / 2, cy + cellH / 2 + 2.3, fmt(vals[r][c]), { size: 6.0, color: readableOn(cf, vals[r][c] > 0.55 ? "#ffffff" : "#334155").color, align: "middle" })); }
    }
    if (rowLabels[r] !== undefined) lines.push(line.text(x + labelW - 4, y + r * cellH + cellH / 2 + 2.6, String(rowLabels[r]), { size: 7.2, color: T.muted, align: "end" }));
  }
  const gridH = rows * cellH;
  if (colLabels.length) {
    colLabels.slice(0, cols).forEach((lb, c) => {
      lines.push(line.text(x + labelW + c * cellW + cellW / 2, y + gridH + 10, String(lb), { size: 7.0, color: T.muted, align: "middle" }));
    });
  }
  if (scaleW) {
    const sx = x + w - 6, segs = 10, segH = gridH / segs;
    for (let i = 0; i < segs; i++) {
      const t = 1 - i / (segs - 1);
      lines.push(line.rect(sx, y + i * segH, 6, segH + 0.4, { fill: ramp(stops, t), stroke: "none", sw: 0, rx: 1 }));
    }
    lines.push(line.text(sx - 3, y + 5, b.scaleMax || "1", { size: 6.4, color: T.muted, align: "end" }));
    lines.push(line.text(sx - 3, y + gridH, b.scaleMin || "0", { size: 6.4, color: T.muted, align: "end" }));
  }
  return { h: gridH + (colLabels.length ? 12 : 0), lines };
}

function renderBars(b, x, y, w, T) {
  const cats = (b.categories || []).map(String);
  const palette = [T.line, "#94a3b8", "#f59e0b", "#7c3aed"];
  const series = (b.series || []).map((s, i) => ({ ...s, color: s.color || palette[i % palette.length] }));
  if (!series.length) return { h: 0, lines: [] };
  const plotH = num(b.h, 62);
  const hasLegend = series.some((s) => s.name);
  const legendH = hasLegend ? 12 : 0;
  const plotX = x + 24, plotW = w - 28, plotY = y + legendH + 4, baseline = plotY + plotH;
  const maxRaw = b.max ?? Math.max(0.001, ...series.flatMap((s) => (s.values || []).map(Number).filter(Number.isFinite))) * 1.18;
  const lines = [];
  for (const g of [0.25, 0.5, 0.75, 1]) {
    const gy = baseline - g * plotH;
    lines.push(line.path(`M ${r1(plotX)} ${r1(gy)} L ${r1(plotX + plotW)} ${r1(gy)}`, { stroke: GRID, sw: 0.7, dash: "3,3" }));
  }
  lines.push(line.path(`M ${r1(plotX)} ${r1(plotY)} L ${r1(plotX)} ${r1(baseline)} L ${r1(plotX + plotW)} ${r1(baseline)}`, { stroke: "#475569", sw: 1.0 }));
  lines.push(line.text(plotX - 4, plotY + 6, b.maxLabel || (maxRaw <= 1 ? "1" : fmt(Math.round(maxRaw))), { size: 6.4, color: T.muted, align: "end" }));
  lines.push(line.text(plotX - 4, baseline, "0", { size: 6.4, color: T.muted, align: "end" }));
  const n = Math.max(1, cats.length), slot = plotW / n, inner = slot * 0.68;
  const bw = clamp((inner - (series.length - 1) * 2) / series.length, 5, 18);
  const usedW = series.length * bw + (series.length - 1) * 2;
  cats.forEach((cat, i) => {
    const gx = plotX + slot * i + (slot - usedW) / 2;
    if (b.highlight === cat) lines.push(line.rect(plotX + slot * i + 2, plotY - 1, slot - 4, plotH + 1, { fill: mix(T.tint, "#ffffff", 0.35), stroke: "none", sw: 0, rx: 4 }));
    series.forEach((s, j) => {
      const v = Math.max(0, Number(s.values?.[i] || 0));
      const bh = clamp(v / maxRaw, 0, 1) * plotH;
      const bx = gx + j * (bw + 2);
      lines.push(line.rect(bx, baseline - bh, bw, Math.max(0.6, bh), { fill: s.color, stroke: mix(s.color, "#000000", 0.35), sw: 0.5, rx: 1.5 }));
      if (b.showValues !== false && series.length <= 2 && bw >= 8) {
        lines.push(line.text(bx + bw / 2, baseline - bh - 2.5, b.valueLabels?.[i]?.[j] ?? fmt(v), { size: 6.8, color: BODY, align: "middle" }));
      }
    });
    lines.push(line.text(plotX + slot * (i + 0.5), baseline + 10.5, cat, { size: 7.0, color: BODY, align: "middle" }));
  });
  if (hasLegend) {
    let lx = x + 2;
    series.forEach((s) => {
      lines.push(line.rect(lx, y + 1.5, 7, 7, { fill: s.color, stroke: "none", sw: 0, rx: 1.5 }));
      lines.push(line.text(lx + 10, y + 8.4, s.name || "", { size: 7.2, color: BODY }));
      lx += 10 + tw(s.name || "", 7.2) + 10;
    });
  }
  return { h: legendH + 4 + plotH + 12, lines };
}

function smoothPath(pts) {
  if (pts.length < 3) return "M " + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(" L ");
  let d = `M ${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d;
}

function renderCurve(b, x, y, w, T) {
  const palette = [T.line, "#94a3b8", "#f59e0b", "#7c3aed"];
  const series = (b.series || []).map((s, i) => ({ ...s, color: s.color || palette[i % palette.length], values: (s.values || []).map(Number) }));
  if (!series.length) return { h: 0, lines: [] };
  const plotH = num(b.h, 62), hasLegend = series.some((s) => s.name), legendH = hasLegend ? 12 : 0;
  const plotX = x + 24, plotW = w - 30, plotY = y + legendH + 4, baseline = plotY + plotH;
  const maxV = b.yMax ?? Math.max(0.001, ...series.flatMap((s) => s.values)) * 1.12;
  const minV = b.yMin ?? 0;
  const span = Math.max(1e-6, maxV - minV);
  const lines = [];
  for (const g of [0.25, 0.5, 0.75, 1]) {
    const gy = baseline - g * plotH;
    lines.push(line.path(`M ${r1(plotX)} ${r1(gy)} L ${r1(plotX + plotW)} ${r1(gy)}`, { stroke: GRID, sw: 0.7, dash: "3,3" }));
  }
  lines.push(line.path(`M ${r1(plotX)} ${r1(plotY)} L ${r1(plotX)} ${r1(baseline)} L ${r1(plotX + plotW)} ${r1(baseline)}`, { stroke: "#475569", sw: 1.0 }));
  lines.push(line.text(plotX - 4, plotY + 6, b.yMaxLabel || (maxV <= 1 ? "1" : fmt(Math.round(maxV))), { size: 6.4, color: T.muted, align: "end" }));
  lines.push(line.text(plotX - 4, baseline, b.yMinLabel || "0", { size: 6.4, color: T.muted, align: "end" }));
  const xLabels = b.xLabels || [];
  const nPts = Math.max(...series.map((s) => s.values.length));
  series.forEach((s) => {
    const pts = s.values.map((v, i) => [plotX + (i / Math.max(1, nPts - 1)) * plotW, baseline - ((clamp(v, minV, maxV) - minV) / span) * plotH]);
    if (!pts.length) return;
    if (s.area !== false) {
      const areaD = s.values.length > 2
        ? smoothPath(pts) + ` L ${r1(pts[pts.length - 1][0])} ${r1(baseline)} L ${r1(pts[0][0])} ${r1(baseline)} Z`
        : `M ${pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(" L ")} L ${r1(pts[pts.length - 1][0])} ${r1(baseline)} L ${r1(pts[0][0])} ${r1(baseline)} Z`;
      lines.push(line.path(areaD, { fill: mix(s.color, "#ffffff", 0.84), stroke: "none", sw: 0 }));
    }
    lines.push(line.path(b.smooth === false || pts.length < 3 ? "M " + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(" L ") : smoothPath(pts), { stroke: s.color, sw: num(b.sw, 1.9), dash: s.dash || null }));
    if (pts.length <= 8) pts.forEach((p) => lines.push(line.circle(p[0], p[1], 2.1, { fill: "#ffffff", stroke: s.color, sw: 1.2 })));
    else { const last = pts[pts.length - 1]; lines.push(line.circle(last[0], last[1], 2.4, { fill: s.color, stroke: "#ffffff", sw: 0.9 })); }
  });
  if (xLabels.length) {
    const picks = xLabels.length <= 3 ? xLabels.map((lb, i) => ({ lb, t: xLabels.length === 1 ? 0.5 : i / (xLabels.length - 1) })) : xLabels.map((lb, i) => ({ lb, t: i / (xLabels.length - 1) }));
    picks.forEach(({ lb, t }) => lines.push(line.text(plotX + t * plotW, baseline + 10.5, lb, { size: 6.8, color: T.muted, align: t < 0.1 ? "start" : t > 0.9 ? "end" : "middle" })));
  }
  if (b.marker && series[b.marker.series ?? 0]) {
    const s = series[b.marker.series ?? 0], i = clamp(Math.round(num(b.marker.index, s.values.length - 1)), 0, s.values.length - 1);
    const mx = plotX + (i / Math.max(1, nPts - 1)) * plotW, my = baseline - ((clamp(s.values[i], minV, maxV) - minV) / span) * plotH;
    lines.push(line.circle(mx, my, 3.1, { fill: s.color, stroke: "#ffffff", sw: 1.0 }));
    if (b.marker.label) { const lb = readableOn(s.area !== false ? mix(s.color, "#ffffff", 0.84) : T.fill, s.color).color; lines.push(line.text(clamp(mx, plotX + 20, plotX + plotW - 20), my - 6, b.marker.label, { size: 7.2, color: lb, align: "middle", weight: "bold" })); }
  }
  if (hasLegend) {
    let lx = x + 2;
    series.forEach((s) => {
      if (!s.name) return;
      lines.push(line.rect(lx, y + 1.5, 7, 7, { fill: s.color, stroke: "none", sw: 0, rx: 1.5 }));
      lines.push(line.text(lx + 10, y + 8.4, s.name, { size: 7.2, color: BODY }));
      lx += 10 + tw(s.name, 7.2) + 10;
    });
  }
  return { h: legendH + 4 + plotH + 12, lines };
}

function renderChain(b, x, y, w, T) {
  const items = (b.items || []).map((it) => (typeof it === "string" ? { label: it } : it));
  if (!items.length) return { h: 0, lines: [] };
  const n = items.length, gap = num(b.gap, 13), h = num(b.h, 34);
  const iw = (w - gap * (n - 1)) / n;
  const lines = [];
  items.forEach((it, i) => {
    const IT = it.tone ? TONES[it.tone] : T;
    const ix = x + i * (iw + gap);
    const fs = clamp(iw / Math.max(6, tw(it.label, 1, true)) , 6.4, 8.8);
    lines.push(line.rect(ix, y, iw, h, { fill: IT.fill, stroke: IT.line, sw: 1.1, rx: 6 }));
    if (it.icon) lines.push(line.icon(it.icon, ix + 12, y + h / 2, 14, IT.deep));
    const tx = it.icon ? ix + 22 + (iw - 26) / 2 : ix + iw / 2;
    const ink = readableOn(IT.fill, INK).color, sub = readableOn(IT.fill, MUTED).color;
    if (it.sub) {
      lines.push(line.text(tx, y + h / 2 - 1.5, it.label, { size: fs, color: ink, align: "middle", weight: "bold" }));
      lines.push(line.text(tx, y + h / 2 + 9.5, it.sub, { size: 6.8, color: sub, align: "middle" }));
    } else {
      lines.push(line.text(tx, y + h / 2 + 3, it.label, { size: fs, color: ink, align: "middle", weight: "bold" }));
    }
    if (i < n - 1) lines.push(arrowPath(ix + iw + 2, y + h / 2, ix + iw + gap - 2, y + h / 2, "#475569", 1.25));
  });
  return { h, lines };
}

function renderMerge(b, x, y, w, T) {
  const inputs = (b.inputs || []).map((it) => (typeof it === "string" ? { label: it } : it));
  if (!inputs.length) return { h: 0, lines: [] };
  const n = inputs.length, chipH = 24, gap = 6;
  const inW = num(b.inW, Math.min(124, w * 0.36));
  const outW = num(b.outW, Math.min(146, w * 0.38));
  const opX = x + inW + (w - inW - outW) * 0.48;
  const outX = x + w - outW;
  const inputsH = n * chipH + (n - 1) * gap;
  const opLabelH = b.opLabel ? 11 : 0;
  const bodyH = Math.max(48, inputsH) + opLabelH;
  const opCy = y + Math.max(48, inputsH) / 2;
  const lines = [];
  const startY = y + (Math.max(48, inputsH) - inputsH) / 2;
  inputs.forEach((it, i) => {
    const IT = it.tone ? TONES[it.tone] : T;
    const iy = startY + i * (chipH + gap), cy = iy + chipH / 2;
    lines.push(line.rect(x, iy, inW, chipH, { fill: IT.fill, stroke: IT.line, sw: 1.1, rx: 6 }));
    const ink = readableOn(IT.fill, INK).color, sub = readableOn(IT.fill, MUTED).color;
    if (it.sub) {
      lines.push(line.text(x + inW / 2, iy + 11, it.label, { size: 8.4, color: ink, align: "middle", weight: "bold" }));
      lines.push(line.text(x + inW / 2, iy + 20, it.sub, { size: 6.8, color: sub, align: "middle" }));
    } else lines.push(line.text(x + inW / 2, cy + 3, it.label, { size: 8.4, color: ink, align: "middle", weight: "bold" }));
    lines.push(line.path(`M ${r1(x + inW)} ${r1(cy)} L ${r1(opX - 13)} ${r1(opCy)}`, { stroke: "#475569", sw: 1.2, arrow: "end" }));
    if (b.weights && b.weights[i] !== undefined) {
      const wx = x + inW + (opX - 13 - x - inW) * 0.45, wy = cy + (opCy - cy) * 0.45 - 4;
      lines.push(line.text(wx, wy, b.weights[i], { size: 7.6, color: readableOn(T.fill, T.deep).color, align: "middle", weight: "bold" }));
    }
  });
  lines.push(line.op(opX, opCy, b.op || "⊕", { r: 12, fill: "#ffffff", stroke: T.deep, sw: 1.5, size: 12.5, color: readableOn("#ffffff", T.deep).color }));
  if (b.opLabel) lines.push(line.text(opX, opCy + 24, b.opLabel, { size: 7.0, color: T.muted, align: "middle" }));
  lines.push(arrowPath(opX + 13, opCy, outX - 2, opCy, T.deep, 1.4));
  const OT = b.out?.tone ? TONES[b.out.tone] : T;
  lines.push(line.rect(outX, opCy - 14, outW, 28, { fill: OT.fill, stroke: OT.line, sw: 1.3, rx: 6 }));
  const oink = readableOn(OT.fill, INK).color, osub = readableOn(OT.fill, MUTED).color;
  if (b.out?.sub) {
    lines.push(line.text(outX + outW / 2, opCy - 1.5, b.out.label || "output", { size: 8.6, color: oink, align: "middle", weight: "bold" }));
    lines.push(line.text(outX + outW / 2, opCy + 8.5, b.out.sub, { size: 6.8, color: osub, align: "middle" }));
  } else {
    lines.push(line.text(outX + outW / 2, opCy + 3, b.out?.label || "output", { size: 8.6, color: oink, align: "middle", weight: "bold" }));
  }
  return { h: bodyH, lines };
}

function renderLayers(b, x, y, w, T) {
  const items = (b.items || []).map((it) => (typeof it === "string" ? { label: it } : it));
  if (!items.length) return { h: 0, lines: [] };
  const ih = num(b.h, 26), gap = num(b.gap, 5);
  const lines = [];
  items.forEach((it, i) => {
    const IT = it.tone ? TONES[it.tone] : T;
    const iy = y + i * (ih + gap);
    lines.push(line.rect(x, iy, w, ih, { fill: IT.fill, stroke: IT.line, sw: 1.1, rx: 6 }));
    lines.push(line.rect(x, iy + 4, 3.2, ih - 8, { fill: IT.line, stroke: "none", sw: 0, rx: 1.5 }));
    lines.push(line.text(x + 12, iy + ih / 2 + 3, it.label, { size: 8.6, color: readableOn(IT.fill, INK).color, weight: "bold" }));
    if (it.tag) {
      const tagW = tw(it.tag, 6.8, true) + 10;
      lines.push(line.rect(x + w - tagW - 7, iy + (ih - 14) / 2, tagW, 14, { fill: "#ffffff", stroke: IT.line, sw: 0.9, rx: 7, label: it.tag, ls: 6.8, lc: readableOn("#ffffff", IT.deep).color, weight: "bold" }));
    }
    if (it.sub) lines.push(line.text(x + w - (it.tag ? tw(it.tag, 6.8, true) + 26 : 9), iy + ih / 2 + 3, it.sub, { size: 7.2, color: readableOn(IT.fill, MUTED).color, align: "end" }));
  });
  return { h: items.length * ih + (items.length - 1) * gap, lines };
}

function renderVec(b, x, y, w, T) {
  const n = clamp(Math.round(num(b.n, 6)), 2, 24);
  const vertical = b.dir === "v";
  const cell = num(b.cell, vertical ? 12 : 15);
  const stops = b.colors || [mix(T.tint, "#ffffff", 0.25), T.mid, T.line];
  const cols = Array.from({ length: n }, (_, i) => ramp(stops, n === 1 ? 0.5 : i / (n - 1)));
  const labels = Array.isArray(b.labels) ? b.labels.join(",") : b.labels || "";
  const lines = [];
  lines.push(`vec x=${r1(x)} y=${r1(y)} n=${n} cw=${r1(vertical ? cell : cell)} ch=${r1(vertical ? cell : cell)} dir=${vertical ? "v" : "h"} colors=${q(cols.join(","))} stroke=${b.stroke || T.deep}${labels ? " labels=" + q(labels) + " label_size=7.6" : ""}`);
  if (b.caption) lines.push(line.text(x + (vertical ? cell + 8 : n * cell + 8), y + (vertical ? n * cell / 2 + 3 : cell / 2 + 3), b.caption, { size: 7.8, color: T.muted }));
  return { h: vertical ? n * cell : cell, lines };
}

function renderDb(b, x, y, w, T) {
  const items = b.items || [];
  const rowH = 17, gap = 3;
  const listH = items.length ? items.length * rowH + (items.length - 1) * gap : 26;
  const bodyH = Math.max(34, listH);
  const lines = [];
  lines.push(line.icon("db", x + 14, y + bodyH / 2, 26, T.deep));
  let iy = y + (bodyH - listH) / 2;
  items.forEach((it) => {
    lines.push(line.rect(x + 34, iy, w - 34, rowH, { fill: "#ffffff", stroke: T.line, sw: 0.9, rx: 4 }));
    lines.push(line.text(x + 40, iy + 12, typeof it === "string" ? it : it.text, { size: 7.6, color: BODY }));
    iy += rowH + gap;
  });
  if (!items.length && b.label) lines.push(line.text(x + 36, y + bodyH / 2 + 3, b.label, { size: 8.2, color: BODY }));
  return { h: bodyH, lines };
}


function mathW(expr, size) {
  const s = String(expr || "").replace(/\\left|\\right/g, "");
  let w = 0, i = 0;
  const readBrace = (k) => { let d = 0; for (let j = k; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}") { d--; if (d === 0) return j; } } return s.length - 1; };
  while (i < s.length) {
    const c = s[i];
    if (c === "\\") {
      const m = /^\\[a-zA-Z]+/.exec(s.slice(i));
      if (m) {
        const cmd = m[0];
        if ((cmd === "\\frac") && s[i + cmd.length] === "{") {
          const e1 = readBrace(i + cmd.length), e2 = s[e1 + 1] === "{" ? readBrace(e1 + 1) : e1;
          const a = mathW(s.slice(i + cmd.length + 1, e1), size * 0.78), b = mathW(s.slice(e1 + 2, e2), size * 0.78);
          w += Math.max(a, b) + 4; i = e2 + 1; continue;
        }
        if (cmd === "\\sqrt" && s[i + cmd.length] === "{") { const e1 = readBrace(i + cmd.length); w += mathW(s.slice(i + cmd.length + 1, e1), size * 0.9) + 12; i = e1 + 1; continue; }
        if (["\\hat", "\\bar", "\\tilde", "\\vec", "\\text", "\\mathrm", "\\mathbb", "\\mathcal"].includes(cmd) && s[i + cmd.length] === "{") { const e1 = readBrace(i + cmd.length); w += mathW(s.slice(i + cmd.length + 1, e1), size); i = e1 + 1; continue; }
        if (cmd === "\\sum" || cmd === "\\prod") { w += size * 1.3; i += cmd.length; continue; }
        w += size * 0.6; i += cmd.length; continue;
      }
      w += size * 0.5; i++; continue;
    }
    if (c === "_" || c === "^") {
      let arg = "", j = i + 1;
      if (s[j] === "{") { const e = readBrace(j); arg = s.slice(j + 1, e); j = e + 1; } else { arg = s[j] || ""; j++; }
      w += mathW(arg, size * 0.64); i = j; continue;
    }
    if (c === "{" || c === "}") { i++; continue; }
    if (c === " ") { w += size * 0.28; i++; continue; }
    if (/[∑∏]/.test(c)) w += size * 1.1;
    else if (CJK.test(c)) w += size * 1.02;
    else if (/[A-Z]/.test(c)) w += size * 0.66;
    else if (/[ilI.,:;'|!]/.test(c)) w += size * 0.32;
    else w += size * 0.52;
    i++;
  }
  return w;
}

function renderFormula(b, x, y, w, T) {
  const lines = [];
  const align = b.align || "middle";
  const tx = align === "start" ? x : x + w / 2;
  const expr = b.expr || "";
  let size = num(b.size, 10.2);
  const est = mathW(expr, size);
  if (est > w - 2) size = Math.max(6.4, Math.floor(size * ((w - 2) / est) * 10) / 10);
  lines.push(line.math(tx, y + 13, expr, { size, color: readableOn(T.fill, T.deep).color, align: align === "start" ? null : "middle" }));
  return { h: 19, lines };
}

function renderGraph(b, x, y, w, T) {
  const nodes = (b.nodes || []).map((nd, i) => (typeof nd === "string" ? { id: nd, label: nd } : nd));
  if (!nodes.length) return { h: 0, lines: [] };
  const edges = (b.edges || []).map((e) => (Array.isArray(e) ? { from: e[0], to: e[1], label: e[2] } : e));
  const idx = new Map(nodes.map((nd, i) => [nd.id, i]));
  const H = num(b.h, 90);
  const layout = b.layout || "chain";
  const boxH = 20;
  const explicit = nodes.every((nd) => Number.isFinite(Number(nd.x)) && Number.isFinite(Number(nd.y)));
  const centers = new Array(nodes.length);
  let boxW = num(b.nodeW, 0);
  const maxLabelW = Math.max(...nodes.map((nd) => tw(nd.label || nd.id, 7.4, true)));
  if (explicit) {
    boxW = boxW || clamp(maxLabelW + 14, 30, 82);
    nodes.forEach((nd, i) => { centers[i] = [x + 10 + Number(nd.x) * (w - 20), y + 12 + Number(nd.y) * (H - 24)]; });
  } else if (layout === "tree") {
    const children = new Map(nodes.map((nd) => [nd.id, []]));
    const indeg = new Map(nodes.map((nd) => [nd.id, 0]));
    edges.forEach((e) => { if (children.has(e.from) && idx.has(e.to)) { children.get(e.from).push(e.to); indeg.set(e.to, (indeg.get(e.to) || 0) + 1); } });
    const root = b.root || (nodes.find((nd) => (indeg.get(nd.id) || 0) === 0) || nodes[0]).id;
    let leaf = 0, maxDepth = 0;
    const pos = new Map();
    const walk = (id, depth, seen) => {
      if (seen.has(id)) return null;
      seen.add(id);
      maxDepth = Math.max(maxDepth, depth);
      const ch = children.get(id) || [];
      let px;
      if (!ch.length) { px = leaf++; }
      else {
        const xs = ch.map((c) => walk(c, depth + 1, seen)).filter((v) => v !== null);
        px = xs.length ? xs.reduce((a, v) => a + v, 0) / xs.length : leaf++;
      }
      pos.set(id, { x: px, depth });
      return px;
    };
    walk(root, 0, new Set());
    nodes.forEach((nd, i) => { if (!pos.has(nd.id)) pos.set(nd.id, { x: leaf++, depth: 0 }); });
    const slots = Math.max(1, leaf);
    boxW = boxW || clamp((w - 8) / slots - 5, 26, 68);
    nodes.forEach((nd, i) => {
      const p = pos.get(nd.id);
      const cx = x + 4 + boxW / 2 + (slots === 1 ? (w - 8 - boxW) / 2 : (p.x / (slots - 1)) * (w - 8 - boxW));
      const cy = y + 12 + (maxDepth ? (p.depth / maxDepth) * (H - 24) : (H - 24) / 2);
      centers[i] = [cx, cy];
    });
  } else if (layout === "ring") {
    boxW = boxW || clamp(maxLabelW + 14, 32, 64);
    const cx = x + w / 2, cy = y + H / 2, R = Math.max(20, Math.min(w / 2 - boxW / 2 - 6, H / 2 - 12));
    nodes.forEach((nd, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / nodes.length;
      centers[i] = [cx + Math.cos(ang) * R, cy + Math.sin(ang) * R];
    });
  } else {
    boxW = boxW || clamp((w - 12) / nodes.length - 8, 28, 78);
    nodes.forEach((nd, i) => {
      const cx = nodes.length === 1 ? x + w / 2 : x + 6 + boxW / 2 + (i / (nodes.length - 1)) * (w - 12 - boxW);
      centers[i] = [cx, y + H / 2];
    });
  }
  const lines = [];
  const anchor = (ci, cj) => {
    const dx = cj[0] - ci[0], dy = cj[1] - ci[1];
    const sx = dx === 0 ? Infinity : (boxW / 2) / Math.abs(dx), sy = dy === 0 ? Infinity : (boxH / 2) / Math.abs(dy);
    const t = Math.min(sx, sy) || 0;
    return [ci[0] + dx * t, ci[1] + dy * t];
  };
  edges.forEach((e) => {
    const a = idx.get(e.from), c = idx.get(e.to);
    if (a === undefined || c === undefined) return;
    const ca = centers[a], cc = centers[c];
    const p1 = anchor(ca, cc), p2 = anchor(cc, ca);
    const col = e.color || "#64748b";
    if (layout === "tree" && !explicit && Math.abs(ca[1] - cc[1]) > 4) {
      const my = (p1[1] + p2[1]) / 2;
      lines.push(line.path(`M ${r1(p1[0])} ${r1(p1[1])} L ${r1(p1[0])} ${r1(my)} L ${r1(p2[0])} ${r1(my)} L ${r1(p2[0])} ${r1(p2[1])}`, { stroke: col, sw: 1.1, arrow: b.directed === false ? null : "end" }));
    } else {
      lines.push(arrowPath(p1[0], p1[1], p2[0], p2[1], col, 1.15, e.dash || null));
    }
    if (e.label) lines.push(line.text((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 - 3, e.label, { size: 6.4, color: T.muted, align: "middle" }));
  });
  nodes.forEach((nd, i) => {
    const NT = nd.tone ? TONES[nd.tone] : T;
    const [cx, cy] = centers[i];
    const fs = clamp((boxW - 8) / Math.max(4, tw(nd.label || nd.id, 1, true)), 6.0, 7.6);
    const nf = nd.fill || mix(NT.fill, "#ffffff", 0.35);
    lines.push(line.rect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, { fill: nf, stroke: nd.stroke || NT.line, sw: 1.05, rx: 5, label: nd.label || nd.id, ls: fs, lc: readableOn(nf, INK).color, weight: "bold" }));
  });
  return { h: H, lines };
}

function renderCard(b, x, y, w, T) {
  const pad = 9;
  const titleLines = b.title ? wrapText(b.title, w - pad * 2 - (b.badge ? 22 : 0), 9.0, true) : [];
  const bodyLines = [];
  const textW = w - pad * 2;
  if (b.text) wrapText(b.text, textW, 8.2).forEach((l) => bodyLines.push({ t: l, bullet: false }));
  (b.bullets || []).forEach((bt) => wrapText(bt, textW - 9, 8.2).forEach((l, i) => bodyLines.push({ t: l, bullet: i === 0 })));
  const titleH = titleLines.length ? titleLines.length * 11 + 3 : 0;
  const bodyH = bodyLines.length * 10.6 + (titleH ? 2 : 0);
  const h = pad * 2 + titleH + bodyH;
  const lines = [line.rect(x, y, w, h, { fill: T.fill, stroke: T.line, sw: 1.05, rx: 7 })];
  if (b.badge) {
    const badge = readablePair(T.line, "#ffffff");
    lines.push(line.circle(x + 14, y + 14, 7.5, { fill: badge.background, stroke: badge.background, sw: 1 }));
    lines.push(line.text(x + 14, y + 17, b.badge, { size: 7.8, color: badge.foreground, align: "middle", weight: "bold" }));
  }
  let cy = y + pad + 7;
  titleLines.forEach((l) => { lines.push(line.text(x + pad + (b.badge ? 20 : 0), cy, l, { size: 9.0, color: readableOn(T.fill, T.deep).color, weight: "bold" })); cy += 11; });
  if (titleH) cy += 5;
  bodyLines.forEach(({ t, bullet }) => {
    if (bullet) lines.push(line.text(x + pad, cy, "•", { size: 8.4, color: readableOn(T.fill, T.line).color, weight: "bold" }));
    lines.push(line.text(x + pad + (bullet ? 8 : 0), cy, t, { size: 8.2, color: BODY }));
    cy += 10.6;
  });
  return { h, lines };
}

function renderDivider(b, x, y, w, T) {
  const lines = [];
  if (b.label) {
    const lw = tw(b.label, 7.4, true) + 10;
    const cx = b.align === "left" ? x + lw / 2 : x + w / 2;
    lines.push(line.path(`M ${r1(x)} ${r1(y + 6)} L ${r1(cx - lw / 2 - 4)} ${r1(y + 6)}`, { stroke: RULE, sw: 0.8, dash: "3,3" }));
    lines.push(line.path(`M ${r1(cx + lw / 2 + 4)} ${r1(y + 6)} L ${r1(x + w)} ${r1(y + 6)}`, { stroke: RULE, sw: 0.8, dash: "3,3" }));
    lines.push(line.text(cx, y + 9, b.label, { size: 7.4, color: T.muted, align: "middle", weight: "bold" }));
  } else lines.push(line.path(`M ${r1(x)} ${r1(y + 6)} L ${r1(x + w)} ${r1(y + 6)}`, { stroke: RULE, sw: 0.8, dash: "3,3" }));
  return { h: 13, lines };
}

const BLOCKS = {
  tokens: renderTokens,
  tensor: renderTensor,
  heatmap: renderHeatmap,
  bars: renderBars,
  curve: renderCurve,
  chain: renderChain,
  merge: renderMerge,
  layers: renderLayers,
  vec: renderVec,
  db: renderDb,
  formula: renderFormula,
  graph: renderGraph,
  card: renderCard,
  divider: renderDivider,
  spacer: (b) => ({ h: num(b.h, 6), lines: [] }),
};
const MICRO_TYPES = new Set(["tokens", "tensor", "heatmap", "bars", "curve", "chain", "merge", "layers", "vec", "db", "formula", "graph"]);

function renderBlock(b, x, y, w, tone, env) {
  const base = TONES[b.tone || tone] || TONES[tone] || TONES.blue;
  const T = { ...base, muted: env?.muted || readableOn(base.fill, MUTED).color };
  const lines = [];
  const titleLines = b.title ? wrapText(b.title, w - 2, 9.4, true) : [];
  titleLines.forEach((l, i) => lines.push(line.text(x + 1, y + 10 + i * 10.8, l, { size: 9.4, color: readableOn(env?.panelFill ?? base.fill, T.deep).color, weight: "bold" })));
  let cy = y + titleLines.length * 10.8 + (titleLines.length ? 4 : 0);
  const fn = BLOCKS[b.type];
  if (!fn) throw new Error(`Unknown mechanism block type: ${b.type}`);
  const res = fn(b, x, cy, w, T, env);
  lines.push(...res.lines);
  cy += res.h;
  const noteLines = b.note ? wrapText(b.note, w - 2, 8.0) : [];
  noteLines.forEach((l, i) => lines.push(line.text(x + 1, cy + 11 + i * 10, l, { size: 8.0, color: T.muted })));
  cy += noteLines.length * 10 + (noteLines.length ? 4 : 0);
  return { h: cy - y, lines };
}

function renderBlocks(blocks, x, y, w, tone, env, gap) {
  const lines = [];
  let cy = y;
  (blocks || []).forEach((b, i) => {
    if (b.type === "row") {
      const subs = b.blocks || [];
      const subGap = num(b.gap, 8);
      const weights = b.weights || subs.map(() => 1);
      const sumW = weights.reduce((a, c) => a + c, 0) || 1;
      const totalW = w - subGap * (subs.length - 1);
      let cx = x, rowH = 0;
      subs.forEach((sb, k) => {
        const cw = totalW * (weights[k] / sumW);
        const r = renderBlock(sb, cx, cy, cw, tone, env);
        lines.push(...r.lines);
        rowH = Math.max(rowH, r.h);
        cx += cw + subGap;
      });
      cy += rowH + (i < blocks.length - 1 ? gap : 0);
    } else {
      const r = renderBlock(b, x, cy, w, tone, env);
      lines.push(...r.lines);
      cy += r.h + (i < blocks.length - 1 ? gap : 0);
    }
  });
  return { h: cy - y, lines };
}

function iconLine(name, cx, cy, size, color) { return line.icon(name, cx, cy, size, color); }

// ===================== Top-level compile =====================

export function compileMechanism(spec) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw new Error("Mechanism spec must be a JSON object");
  if (spec.version !== 1) throw new Error("Mechanism spec requires version: 1");
  if (!Array.isArray(spec.panels) || !spec.panels.length) throw new Error("Mechanism spec requires a non-empty panels[] array");
  if (spec.panels.length > 8) throw new Error("Too many panels (max 8)");
  const W = clamp(Math.round(num(spec.canvas?.width, 1200)), 640, 2400);
  const margin = num(spec.margin, 22);
  const title = spec.title ? String(spec.title) : "";
  const subtitle = spec.subtitle ? String(spec.subtitle) : "";
  const headerBottom = title && subtitle ? 64 : title ? 50 : subtitle ? 34 : 16;
  // Panels in a mechanism figure form a flow: when the spec omits links, connect consecutive panels.
  const links = Array.isArray(spec.links) && spec.links.length > 0
    ? spec.links
    : spec.panels.length >= 2
      ? spec.panels.slice(1).map((p, i) => ({ from: spec.panels[i].id || `p${i + 1}`, to: p.id || `p${i + 2}`, y: 0.5, ty: 0.5, auto: true }))
      : [];
  const hasLinks = links.length > 0;
  const gap = num(spec.panelGap, hasLinks ? 34 : 16);
  const n = spec.panels.length;

  // Panel boxes: widths proportional to flex, heights measured from content.
  const innerW = W - margin * 2 - gap * (n - 1);
  const flexSum = spec.panels.reduce((a, p) => a + num(p.flex, 1), 0) || 1;
  const boxes = [];
  let xCursor = margin;
  spec.panels.forEach((p, i) => {
    const pw = p.w !== undefined ? num(p.w) : i === n - 1 ? W - margin - xCursor : Math.round((innerW * num(p.flex, 1)) / flexSum);
    boxes.push({ x: xCursor, y: headerBottom, w: pw, h: 0 });
    xCursor += pw + gap;
  });
  const padX = num(spec.padX, 12), padBottom = num(spec.padBottom, 11);
  const blockGap = num(spec.blockGap, 8);
  const rendered = [];
  spec.panels.forEach((p, i) => {
    const box = boxes[i];
    const tone = p.tone || TONE_ORDER[i % TONE_ORDER.length];
    if (!TONES[tone]) throw new Error(`Unknown panel tone: ${tone}`);
    const T = { ...TONES[tone] };
    for (const k of ["fill", "line", "deep", "tint", "mid"]) if (p[k]) T[k] = String(p[k]);
    T.muted = readableOn(T.fill, MUTED).color;
    const badgePair = readablePair(T.line, "#ffffff");
    T.badgeFill = badgePair.background;
    T.badgeInk = badgePair.foreground;
    const bx = box.x + padX, bw = box.w - padX * 2;
    const headLines = [];
    const badge = p.badge || String(i + 1);
    headLines.push(line.circle(box.x + 18, box.y + 18, 9.5, { fill: T.badgeFill, stroke: T.badgeFill, sw: 1 }));
    headLines.push(line.text(box.x + 18, box.y + 21.5, badge, { size: 9.4, color: T.badgeInk, align: "middle", weight: "bold" }));
    const tLines = wrapText(p.title || `Panel ${i + 1}`, bw - 32, 10.8, true);
    tLines.slice(0, 2).forEach((l, k) => headLines.push(line.text(bx + 32, box.y + 21.5 + k * 12.5, l, { size: 10.8, color: readableOn(T.fill, T.deep).color, weight: "bold" })));
    let headH = 28 + Math.max(0, tLines.slice(0, 2).length - 1) * 12.5;
    if (p.subtitle) {
      const sLines = wrapText(p.subtitle, bw, 8.2).slice(0, 2);
      sLines.forEach((l, k) => headLines.push(line.text(bx, box.y + headH + 9 + k * 10, l, { size: 8.2, color: readableOn(T.fill, "#475569").color })));
      headH += 6 + sLines.length * 10;
    }
    headH += 5;
    const contentTop = box.y + headH;
    if (!Array.isArray(p.blocks) || p.blocks.length > 60) throw new Error(`Panel ${p.id || i + 1} requires blocks[] (max 60)`);
    const res = renderBlocks(p.blocks, bx, contentTop, bw, tone, { panelId: p.id || "p" + (i + 1), muted: T.muted, panelFill: T.fill }, blockGap);
    box.h = p.h !== undefined ? num(p.h) : headH + res.h + padBottom;
    rendered.push({ tone, T, headLines, contentLines: res.lines, contentTop });
  });
  const panelH = spec.panelHeight !== undefined ? num(spec.panelHeight) : Math.max(...boxes.map((b) => b.h));
  boxes.forEach((b) => { b.h = panelH; });

  // Assemble: backgrounds first, then headers/content, then links, legend, footer.
  const bgLines = [];
  boxes.forEach((b, i) => {
    const { T } = rendered[i];
    bgLines.push(line.rect(b.x, b.y, b.w, b.h, { fill: T.fill, stroke: T.line, sw: 1.15, rx: 12 }));
  });
  const contentLines = [];
  rendered.forEach((r) => contentLines.push(...r.headLines, ...r.contentLines));

  // Cross-panel links
  const linkLines = [];
  const byId = new Map(spec.panels.map((p, i) => [p.id || "p" + (i + 1), i]));
  links.forEach((lk) => {
    const ai = byId.get(lk.from), bi = byId.get(lk.to);
    if (ai === undefined || bi === undefined) throw new Error(`Unknown link panel: ${lk.from} -> ${lk.to}`);
    const A = boxes[ai], B = boxes[bi];
    const fy = clamp(num(lk.y, 0.5), 0.08, 0.92), ty = clamp(num(lk.ty, fy), 0.08, 0.92);
    const forward = B.x >= A.x;
    const sx = forward ? A.x + A.w : A.x, ex = forward ? B.x : B.x + B.w;
    const sy = A.y + A.h * fy, ey = B.y + B.h * ty;
    const mx = (sx + ex) / 2;
    const col = lk.color || rendered[ai].T.deep;
    linkLines.push(line.path(`M ${r1(sx)} ${r1(sy)} L ${r1(mx)} ${r1(sy)} L ${r1(mx)} ${r1(ey)} L ${r1(ex)} ${r1(ey)}`, { stroke: col, sw: num(lk.sw, 1.7), arrow: "end", dash: lk.dash || null }));
    if (lk.label) {
      const lw = tw(lk.label, 7.8, true) + 8;
      const ly = (sy + ey) / 2;
      linkLines.push(line.rect(mx - lw / 2, ly - 7.5, lw, 14, { fill: "#ffffff", stroke: col, sw: 0.7, rx: 4 }));
      linkLines.push(line.text(mx, ly + 2.6, lk.label, { size: 7.8, color: col, align: "middle", weight: "bold" }));
    }
  });

  // Legend + footer
  const legendLines = [];
  let legendH = 0;
  if (Array.isArray(spec.legend) && spec.legend.length) {
    const items = spec.legend.map((lg) => ({ ...lg, color: lg.color || (TONES[lg.tone]?.line) || MUTED }));
    const rows = [];
    let cur = [], curW = 0;
    items.forEach((it) => {
      const iw = 12 + tw(it.label, 8.0) + 14;
      if (cur.length && curW + iw > W - margin * 2) { rows.push(cur); cur = []; curW = 0; }
      cur.push({ ...it, w: iw }); curW += iw;
    });
    if (cur.length) rows.push(cur);
    rows.forEach((row, ri) => {
      const total = row.reduce((a, it) => a + it.w, 0);
      let lx = (W - total) / 2;
      const ly = headerBottom + panelH + 14 + ri * 15;
      row.forEach((it) => {
        legendLines.push(line.rect(lx, ly, 9, 9, { fill: it.color, stroke: mix(it.color, "#000000", 0.25), sw: 0.6, rx: 2 }));
        legendLines.push(line.text(lx + 13, ly + 8, it.label, { size: 8.0, color: BODY }));
        lx += it.w;
      });
    });
    legendH = rows.length * 15 + 4;
  }
  let footerH = 0;
  const footerLines = [];
  if (spec.footer) {
    const fl = wrapText(spec.footer, W - margin * 2, 7.8).slice(0, 2);
    fl.forEach((l, i) => footerLines.push(line.text(W / 2, headerBottom + panelH + 16 + legendH + i * 10, l, { size: 7.8, color: MUTED, align: "middle" })));
    footerH = fl.length * 10 + 2;
  }
  const H = Math.round(headerBottom + panelH + legendH + footerH + 14);

  const stats = {};
  const countBlocks = (blocks) => (blocks || []).forEach((b) => {
    if (b.type === "row") countBlocks(b.blocks);
    else stats[b.type] = (stats[b.type] || 0) + 1;
  });
  spec.panels.forEach((p) => countBlocks(p.blocks));
  const micro = Object.entries(stats).reduce((a, [k, v]) => a + (MICRO_TYPES.has(k) ? v : 0), 0);
  const out = [];
  out.push("# Generated by Semagram mechanism compiler v1 — edit freely or change the spec.");
  out.push(`# mechanism-stats: ${JSON.stringify({ micro, blocks: stats })}`);
  out.push(`canvas w=${W} h=${H} bg=${spec.canvas?.background || "#ffffff"} font=arial`);
  if (title) out.push(line.text(W / 2, 27, title, { size: 16, color: INK, align: "middle", weight: "bold" }));
  if (subtitle) out.push(line.text(W / 2, title ? 45 : 24, subtitle, { size: 9.6, color: MUTED, align: "middle" }));
  out.push(...bgLines, ...contentLines, ...linkLines, ...legendLines, ...footerLines);

  return { dsl: out.join("\n") + "\n", width: W, height: H, panels: boxes.map((b) => ({ ...b })), stats, micro };
}

export { TONES, MICRO_TYPES };
