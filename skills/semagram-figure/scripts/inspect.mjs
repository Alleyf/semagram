#!/usr/bin/env node
// Compact source map for Scene JSON / .sema DSL: list elements with geometry instead of reading whole files.
// Never prints math `outline` paths (which are 15-30 KB per formula).
// Usage: node inspect.mjs <file.sema|file.scene.json> [--type text,math] [--id substr] [--grep text]
//        [--near x,y[,r]] [--limit 80] [--json]
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRoot, parseArgs } from "./_lib.mjs";
import { loadElements } from "./_elements.mjs";

const r1 = v => Math.round(v * 10) / 10;

export async function inspectSource(opts) {
  const file = opts._[0] || opts.file || "";
  if (!file) throw new Error("Usage: inspect.mjs <file.sema|file.scene.json> [--type ...] [--id ...] [--grep ...] [--near x,y]");
  const root = findRoot();
  const src = await loadElements(file, root);
  let list = src.elements;
  const total = list.length;
  if (opts.type) {
    const types = new Set(String(opts.type).split(",").map(s => s.trim()).filter(Boolean));
    list = list.filter(e => types.has(e.type));
  }
  if (opts.id) { const q = String(opts.id).toLowerCase(); list = list.filter(e => (e.id || "").toLowerCase().includes(q)); }
  if (opts.grep) { const q = String(opts.grep).toLowerCase(); list = list.filter(e => (e.label || "").toLowerCase().includes(q)); }
  let near = null;
  if (opts.near) {
    const [x, y, r] = String(opts.near).split(",").map(Number);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("--near expects x,y[,radius]");
    near = { x, y, r: Number.isFinite(r) ? r : 28 };
    const dist = e => {
      const dx = Math.max(e.x - x, 0, x - (e.x + e.w));
      const dy = Math.max(e.y - y, 0, y - (e.y + e.h));
      return Math.hypot(dx, dy);
    };
    list = list.map(e => ({ e, d: dist(e) })).filter(o => o.d <= near.r).sort((a, b) => a.d - b.d || a.e.w * a.e.h - b.e.w * b.e.h).map(o => ({ ...o.e, dist: r1(o.d) }));
  }
  const limit = Math.max(1, Math.round(Number(opts.limit || 80)));
  const shown = list.slice(0, limit);
  const counts = {};
  for (const e of src.elements) counts[e.type] = (counts[e.type] || 0) + 1;
  return {
    file: path.resolve(file), kind: src.kind, canvas: src.canvas, total,
    types: counts, matched: list.length, shown: shown.length,
    elements: shown.map(e => ({ id: e.id, type: e.type, line: e.line, x: r1(e.x), y: r1(e.y), w: r1(e.w), h: r1(e.h), size: e.size, label: e.label, ...(e.dist !== undefined ? { dist: e.dist } : {}) })),
  };
}

function formatInspect(rep) {
  const types = Object.entries(rep.types).map(([k, v]) => `${k}:${v}`).join(" ");
  const lines = [`${rep.kind} ${path.basename(rep.file)} canvas=${rep.canvas.w}x${rep.canvas.h} elements=${rep.total} (${types})`];
  for (const e of rep.elements) {
    const loc = e.line ? `L${e.line}` : (e.id || "~");
    const id = e.id && e.line ? `#${e.id}` : "";
    const size = e.size ? ` ${e.size}px` : "";
    const dist = e.dist !== undefined ? ` d=${e.dist}` : "";
    const label = e.label ? ` "${e.label.slice(0, 52)}"` : "";
    lines.push(`${loc}${id}  ${e.type}  ${e.x},${e.y}  ${e.w}x${e.h}${size}${dist}${label}`);
  }
  if (rep.matched > rep.shown) lines.push(`... ${rep.matched - rep.shown} more matched (use --limit or narrower filters)`);
  return lines.join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const rep = await inspectSource(opts);
    console.log(opts.json ? JSON.stringify(rep) : formatInspect(rep));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
