#!/usr/bin/env node
// Reference-image geometry probe: palette, blocks/frames/lines, text-line boxes and optional ink density.
// Replaces ad-hoc ffmpeg/PIL measuring snippets: one call gives compact, deterministic geometry.
// Usage: node probe.mjs ref.png [--json] [--max 40] [--min-area 48] [--palette 8]
//        [--focus x,y,w,h] [--density] [--grid 16]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { which, parseArgs, imageSize, rawRgba } from "./_lib.mjs";

const hex = (r, g, b) => "#" + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const isBg = (r, g, b) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum >= 242 && mx - mn <= 10;
};

export function probeImage(opts) {
  const raw = opts._[0] || opts.file || "";
  const file = path.resolve(raw);
  if (!raw || !fs.existsSync(file)) throw new Error("Reference image not found: " + (raw || "(missing)"));
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) throw new Error("ffmpeg not found in PATH (required for probe; run doctor.mjs)");
  const full = imageSize(file, ffmpeg);
  let fx = 0, fy = 0, W = full.w, H = full.h;
  if (opts.focus) {
    const [x, y, w, h] = String(opts.focus).split(",").map(Number);
    if ([x, y, w, h].some(v => !Number.isFinite(v)) || w < 2 || h < 2) throw new Error("--focus expects x,y,w,h");
    fx = Math.max(0, Math.round(x)); fy = Math.max(0, Math.round(y));
    W = Math.min(Math.round(w), full.w - fx); H = Math.min(Math.round(h), full.h - fy);
    if (W < 2 || H < 2) throw new Error("--focus region is outside the image");
  }
  const buf = rawRgba(ffmpeg, file, full.w, full.h, false);
  const maxOut = Math.max(4, Math.round(Number(opts.max || 40)));
  const minArea = Math.max(4, Math.round(Number(opts["min-area"] || 48)));
  const paletteMax = Math.max(2, Math.round(Number(opts.palette || 8)));

  const ink = new Uint8Array(W * H);
  const dark = new Uint8Array(W * H);
  const palette = new Map();
  let inkCount = 0;
  for (let y = 0; y < H; y++) {
    const sy = (fy + y) * full.w + fx;
    for (let x = 0; x < W; x++) {
      const i = (sy + x) * 4;
      const a = buf[i + 3];
      const r = a < 128 ? 255 : buf[i], g = a < 128 ? 255 : buf[i + 1], b = a < 128 ? 255 : buf[i + 2];
      if (!isBg(r, g, b)) { ink[y * W + x] = 1; inkCount++; }
      if (a >= 128 && 0.299 * r + 0.587 * g + 0.114 * b < 150) dark[y * W + x] = 1;
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      let p = palette.get(key);
      if (!p) { p = { n: 0, r: 0, g: 0, b: 0, x0: x, y0: y, x1: x, y1: y }; palette.set(key, p); }
      p.n++; p.r += r; p.g += g; p.b += b;
      if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x;
      if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y;
    }
  }
  const total = W * H;
  const pal = [...palette.values()].sort((a, b) => b.n - a.n);
  const bgEntry = pal.find(p => isBg(p.r / p.n, p.g / p.n, p.b / p.n));
  const bg = bgEntry ? hex(bgEntry.r / bgEntry.n, bgEntry.g / bgEntry.n, bgEntry.b / bgEntry.n) : "#ffffff";
  const paletteOut = pal.filter(p => p.n / total >= 0.002).slice(0, paletteMax).map(p => ({
    color: hex(p.r / p.n, p.g / p.n, p.b / p.n),
    share: Number((p.n / total).toFixed(4)),
    bbox: [p.x0 + fx, p.y0 + fy, p.x1 - p.x0 + 1, p.y1 - p.y0 + 1],
  }));

  // Connected components (4-neighbour) over non-background pixels.
  const seen = new Uint8Array(W * H);
  const stack = new Int32Array(W * H);
  const comps = [];
  for (let start = 0; start < total; start++) {
    if (!ink[start] || seen[start]) continue;
    let sp = 0; stack[sp++] = start; seen[start] = 1;
    let x0 = W, y0 = H, x1 = -1, y1 = -1, area = 0, sr = 0, sg = 0, sb = 0;
    while (sp) {
      const idx = stack[--sp];
      const x = idx % W, y = (idx - x) / W;
      const i = ((fy + y) * full.w + fx + x) * 4;
      sr += buf[i]; sg += buf[i + 1]; sb += buf[i + 2];
      area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && ink[idx - 1] && !seen[idx - 1]) { seen[idx - 1] = 1; stack[sp++] = idx - 1; }
      if (x < W - 1 && ink[idx + 1] && !seen[idx + 1]) { seen[idx + 1] = 1; stack[sp++] = idx + 1; }
      if (y > 0 && ink[idx - W] && !seen[idx - W]) { seen[idx - W] = 1; stack[sp++] = idx - W; }
      if (y < H - 1 && ink[idx + W] && !seen[idx + W]) { seen[idx + W] = 1; stack[sp++] = idx + W; }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const fillRatio = area / (bw * bh);
    const color = hex(sr / area, sg / area, sb / area);
    comps.push({ x: x0 + fx, y: y0 + fy, w: bw, h: bh, area, fillRatio, color });
  }

  const blocks = [], glyphs = [];
  for (const c of comps) {
    const thin = Math.min(c.w, c.h) <= 3 && Math.max(c.w, c.h) >= 16;
    if (thin) { if (c.area >= minArea) blocks.push({ kind: "line", ...c }); continue; }
    if (c.h <= 36 && c.w <= 420 && c.area <= 900 && c.fillRatio <= 0.82) { glyphs.push(c); continue; }
    if (c.w >= 36 && c.h >= 24 && c.fillRatio < 0.28) { blocks.push({ kind: "frame", ...c }); continue; }
    if (c.fillRatio >= 0.5 && c.w >= 4 && c.h >= 4) { blocks.push({ kind: "block", ...c }); continue; }
    if (c.area >= minArea) blocks.push({ kind: "other", ...c });
  }
  blocks.sort((a, b) => b.area - a.area);

  // Text drawn on coloured fills merges with the fill component above; recover glyphs from dark pixels inside big blocks.
  const bigBoxes = comps.filter(c => c.area > 400 && (c.w >= 30 || c.h >= 30));
  if (bigBoxes.length) {
    const dSeen = new Uint8Array(W * H);
    const dStack = new Int32Array(W * H);
    for (let start = 0; start < total; start++) {
      if (!dark[start] || dSeen[start]) continue;
      let sp = 0; dStack[sp++] = start; dSeen[start] = 1;
      let x0 = W, y0 = H, x1 = -1, y1 = -1, area = 0;
      while (sp) {
        const idx = dStack[--sp];
        const x = idx % W, y = (idx - x) / W;
        area++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && dark[idx - 1] && !dSeen[idx - 1]) { dSeen[idx - 1] = 1; dStack[sp++] = idx - 1; }
        if (x < W - 1 && dark[idx + 1] && !dSeen[idx + 1]) { dSeen[idx + 1] = 1; dStack[sp++] = idx + 1; }
        if (y > 0 && dark[idx - W] && !dSeen[idx - W]) { dSeen[idx - W] = 1; dStack[sp++] = idx - W; }
        if (y < H - 1 && dark[idx + W] && !dSeen[idx + W]) { dSeen[idx + W] = 1; dStack[sp++] = idx + W; }
      }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      if (bh > 48 || bw > 420 || area > 900 || area / (bw * bh) > 0.82) continue;
      const cx = x0 + fx + bw / 2, cy = y0 + fy + bh / 2;
      if (!bigBoxes.some(b => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h)) continue;
      glyphs.push({ x: x0 + fx, y: y0 + fy, w: bw, h: bh, area, fillRatio: area / (bw * bh), color: "#000000" });
    }
  }

  // Cluster glyph components into rows, then split each row on large horizontal gaps.
  const rows = [];
  for (const g of glyphs.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2) || a.x - b.x)) {
    const gcy = g.y + g.h / 2;
    let best = null, bestDy = Infinity;
    for (const r of rows) {
      const rh = r.y1 - r.y0 + 1;
      const vOverlap = Math.min(r.y1, g.y + g.h - 1) - Math.max(r.y0, g.y);
      if (vOverlap > 0.5 * Math.min(rh, g.h)) {
        const dy = Math.abs(gcy - r.cy);
        if (dy < bestDy) { bestDy = dy; best = r; }
      }
    }
    if (best) {
      best.glyphs.push(g);
      best.x0 = Math.min(best.x0, g.x); best.x1 = Math.max(best.x1, g.x + g.w - 1);
      best.y0 = Math.min(best.y0, g.y); best.y1 = Math.max(best.y1, g.y + g.h - 1);
      best.cy = (best.y0 + best.y1) / 2;
    } else {
      rows.push({ glyphs: [g], x0: g.x, x1: g.x + g.w - 1, y0: g.y, y1: g.y + g.h - 1, cy: gcy });
    }
  }
  const lines = [];
  for (const r of rows) {
    const rh = r.y1 - r.y0 + 1;
    const gs = r.glyphs.sort((a, b) => a.x - b.x);
    let cur = null;
    for (const g of gs) {
      const gap = cur ? g.x - cur.x1 - 1 : Infinity;
      if (!cur || gap > Math.max(10, 1.4 * rh)) {
        if (cur) lines.push(cur);
        cur = { x0: g.x, x1: g.x + g.w - 1, y0: g.y, y1: g.y + g.h - 1, n: 1 };
      } else {
        cur.x1 = Math.max(cur.x1, g.x + g.w - 1);
        cur.y0 = Math.min(cur.y0, g.y); cur.y1 = Math.max(cur.y1, g.y + g.h - 1);
        cur.n++;
      }
    }
    if (cur) lines.push(cur);
  }
  const textLines = lines.filter(l => l.n >= 2).map(l => {
    const w = l.x1 - l.x0 + 1, h = l.y1 - l.y0 + 1;
    return { x: l.x0, y: l.y0, w, h, sizeHint: Math.round((h / 0.82) * 2) / 2, glyphs: l.n };
  }).sort((a, b) => a.y - b.y || a.x - b.x).slice(0, maxOut);

  const out = {
    file, width: full.w, height: full.h,
    focus: fx || fy || W !== full.w || H !== full.h ? [fx, fy, W, H] : null,
    inkRatio: Number((inkCount / total).toFixed(4)), bg,
    palette: paletteOut,
    blocks: blocks.slice(0, maxOut).map(({ kind, x, y, w, h, color, area }) => ({ kind, x, y, w, h, color, area })),
    textLines,
  };
  if (opts.density) {
    const cell = Math.max(4, Math.round(Number(opts.grid || 16)));
    const rows = [];
    for (let y = 0; y < H; y += cell) {
      let row = "";
      for (let x = 0; x < W; x += cell) {
        let n = 0, c = 0;
        for (let yy = y; yy < Math.min(H, y + cell); yy++) for (let xx = x; xx < Math.min(W, x + cell); xx++) { c++; if (ink[yy * W + xx]) n++; }
        row += Math.min(9, Math.round((n / c) * 9));
      }
      rows.push(row);
    }
    out.density = { cell, rows };
  }
  return out;
}

function formatProbe(rep) {
  const pct = v => (v * 100).toFixed(1) + "%";
  const head = `${path.basename(rep.file)} ${rep.width}x${rep.height} ink=${pct(rep.inkRatio)} bg=${rep.bg} palette=${rep.palette.length} blocks=${rep.blocks.length} text=${rep.textLines.length}${rep.focus ? ` focus=${rep.focus.join(",")}` : ""}`;
  const pal = rep.palette.map(p => `${p.color} ${pct(p.share)}${p.bbox[2] * p.bbox[3] < rep.width * rep.height * 0.98 ? ` @${p.bbox[0]},${p.bbox[1]} ${p.bbox[2]}x${p.bbox[3]}` : ""}`).join(" | ");
  const blocks = rep.blocks.map(b => `  ${b.kind.padEnd(5)} ${b.x},${b.y} ${b.w}x${b.h} ${b.color} a=${b.area}`).join("\n");
  const text = rep.textLines.map((t, i) => `  #${i + 1} ${t.x},${t.y} ${t.w}x${t.h} ~${t.sizeHint}pt (${t.glyphs}g)`).join("\n");
  let out = `${head}\npalette: ${pal}\nblocks:\n${blocks || "  (none)"}\ntext:\n${text || "  (none)"}`;
  if (rep.density) out += `\ndensity (cell=${rep.density.cell}px, 0-9 ink):\n${rep.density.rows.join("\n")}`;
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const rep = probeImage(opts);
    console.log(opts.json ? JSON.stringify(rep) : formatProbe(rep));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
