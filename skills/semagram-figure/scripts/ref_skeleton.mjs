#!/usr/bin/env node
// Shared reference-skeleton helpers (Round 36): load the Venue Atlas layout skeletons, fit a
// reference's panel geometry to the content's panel count, and normalize panel boxes for
// comparison. Used by bin/refgen.mjs (reference-driven generation) and by
// skills/semagram-figure/scripts/style-audit.mjs (referencePlan / referenceFit gates).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const SKILL_DIR = path.resolve(here, "..");
export const CATALOG_PATH = path.join(SKILL_DIR, "references", "venue-catalog.json");
export const SKELETON_PATH = path.join(SKILL_DIR, "references", "venue-skeletons.json");

export function loadSkeletons() {
  const raw = JSON.parse(fs.readFileSync(SKELETON_PATH, "utf8"));
  const map = new Map();
  for (const s of raw.skeletons || []) map.set(s.id, s);
  return { map, list: raw.skeletons || [] };
}

export const TONE_HEX = {
  orange: ["#fff6df", "#fdecc8", "#b45309"],
  yellow: ["#fff6df", "#fdf0c4", "#b45309"],
  blue: ["#eaf4ff", "#dbeafe", "#1d4ed8"],
  green: ["#e9f8ee", "#c9f0da", "#0f766e"],
  rose: ["#fdeef2", "#fbd5dd", "#be123c"],
  purple: ["#f2eefc", "#e4dcfb", "#6d28d9"],
  cyan: ["#e6f7f7", "#c8f0f0", "#0f766e"],
};

export function hex2rgb(h) {
  const m = /^#([0-9a-f]{6})$/i.exec(h || "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const lumOf = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
export const chromaOf = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
export const isNearWhite = (h) => { const c = hex2rgb(h); return c ? lumOf(c) > 0.955 && chromaOf(c) < 0.06 : false; };

export function toneOf(hex) {
  const c = hex2rgb(hex);
  if (!c) return null;
  const [r, g, b] = c.map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.04) return null;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 20 || h >= 340) return "rose";
  if (h < 45) return "orange";
  if (h < 70) return "yellow";
  if (h < 165) return "green";
  if (h < 200) return "cyan";
  if (h < 260) return "blue";
  if (h < 300) return "purple";
  return "rose";
}

function deoverlap(panels) {
  const ps = panels.map((p) => ({ ...p })).sort((a, b) => a.x - b.x);
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i], b = ps[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 0.01 && oy > 0.2) {
        const cut = (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2;
        if (a.x < b.x) { a.w = Math.max(0.12, cut - a.x); b.x = cut; b.w = Math.max(0.12, b.x + b.w - cut); }
        else { b.w = Math.max(0.12, cut - b.x); a.x = cut; a.w = Math.max(0.12, a.x + a.w - cut); }
      }
    }
  }
  return ps;
}

export function gridPanels(cols, rows) {
  const gx = 0.035, gy = 0.05;
  const w = (1 - gx * (cols + 1)) / cols;
  const h = (1 - gy * (rows + 1)) / rows;
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: gx + c * (w + gx), y: gy + r * (h + gy), w, h });
  return out;
}

// True when the extracted panels tile a clean grid (every column x and row y holds exactly one panel).
export function isCleanGrid(panels) {
  if (panels.length < 2) return false;
  const tol = 0.06;
  const cluster = (vals) => {
    const out = [];
    for (const v of vals.sort((a, b) => a - b)) {
      const last = out[out.length - 1];
      if (last !== undefined && Math.abs(v - last) <= tol) continue;
      out.push(v);
    }
    return out;
  };
  const xs = cluster(panels.map((p) => p.x)), ys = cluster(panels.map((p) => p.y));
  return xs.length * ys.length === panels.length;
}

export function fitPanels(contentCount, skeleton) {
  let ref = (skeleton.panels || []).filter((p) => p.w >= 0.08 && p.h >= 0.08);
  if (!ref.length) {
    const cols = Math.max(1, Math.min(3, Number(skeleton.columns) || 1));
    const rows = Math.max(1, Math.ceil(contentCount / cols));
    ref = gridPanels(cols, rows);
  } else {
    ref = deoverlap(ref).sort((a, b) => a.y - b.y || a.x - b.x);
  }
  while (ref.length > contentCount && ref.length > 1) {
    let best = 0, bestCost = Infinity;
    for (let i = 0; i < ref.length - 1; i++) {
      const a = ref[i], b = ref[i + 1];
      const gap = Math.hypot((a.x + a.w / 2) - (b.x + b.w / 2), (a.y + a.h / 2) - (b.y + b.h / 2));
      if (gap < bestCost) { bestCost = gap; best = i; }
    }
    const a = ref[best], b = ref[best + 1];
    const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y);
    const x1 = Math.max(a.x + a.w, b.x + b.w), y1 = Math.max(a.y + a.h, b.y + b.h);
    ref.splice(best, 2, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }
  while (ref.length < contentCount) {
    let bi = 0, bestA = -1;
    for (let i = 0; i < ref.length; i++) {
      const p = ref[i];
      if (p.w * p.h > bestA && p.w > 0.18 && p.h > 0.18) { bestA = p.w * p.h; bi = i; }
    }
    const p = ref[bi];
    if (p.w >= p.h) {
      const half = p.w / 2;
      ref.splice(bi, 1, { ...p, w: half - 0.01 }, { ...p, x: p.x + half + 0.01, w: half - 0.01 });
    } else {
      const half = p.h / 2;
      ref.splice(bi, 1, { ...p, h: half - 0.01 }, { ...p, y: p.y + half + 0.01, h: half - 0.01 });
    }
  }
  return ref.sort((a, b) => a.y - b.y || a.x - b.x);
}

// Normalize a panel list to its own bounding box so layouts can be compared independent of margins.
export function normalizePanels(panels) {
  if (!panels || !panels.length) return [];
  const x0 = Math.min(...panels.map((p) => p.x)), y0 = Math.min(...panels.map((p) => p.y));
  const x1 = Math.max(...panels.map((p) => p.x + p.w)), y1 = Math.max(...panels.map((p) => p.y + p.h));
  const w = Math.max(1e-6, x1 - x0), h = Math.max(1e-6, y1 - y0);
  return panels.map((p) => ({ x: (p.x - x0) / w, y: (p.y - y0) / h, w: p.w / w, h: p.h / h }));
}

export function panelIoU(a, b) {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  const uni = a.w * a.h + b.w * b.h - inter;
  return uni > 0 ? inter / uni : 0;
}

// Mean IoU between two normalized panel lists, matching each emitted panel to its best reference cell.
export function layoutIoU(emitted, reference) {
  if (!emitted.length || !reference.length) return 0;
  let sum = 0;
  for (const e of emitted) {
    let best = 0;
    for (const r of reference) best = Math.max(best, panelIoU(e, r));
    sum += best;
  }
  return Number((sum / emitted.length).toFixed(3));
}
