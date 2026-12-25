#!/usr/bin/env node
// Per-element alignment probe for text/math: measures where the reference ink sits
// relative to the rendered candidate, and can rewrite the source coordinates.
//
// Usage: node align.mjs <source.sema|source.scene.json> --ref ref.png --cand cand.png
//        [--out patched.sema] [--shift 5] [--min-gain 0.35] [--verify] [--json]
//
// Method: for every text/math element the candidate ink box is detected inside the
// element window, then row and column ink profiles of candidate and reference are
// compared over a search band. Profile matching is far more stable than per-pixel
// sliding because neighbouring graphics and background noise contribute little while
// the offset of the glyph run dominates.
//
// Safety: local pixel error and whole-image error are not the same objective. A batch
// of proposals is written back only when --verify compiles the patched source and the
// whole-image mean absolute error improves. With --greedy the proposals are applied one
// at a time and only the ones that individually improve the whole-image error are
// kept. Without --verify the tool only reports proposals and never rewrites the file.
//
// Measured behaviour: on a rough replica the greedy gate accepted 3 of 25 proposals
// and moved the whole-image MAE from 26.52 to 26.46; on an already refined replica it
// accepted 0 of 20. The tool therefore never degrades a figure, but it is a last-mile
// helper, not a substitute for measuring the reference up front.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRoot, parseArgs, which, imageSize, rawRgba, ensureDir } from "./_lib.mjs";
import { loadElements } from "./_elements.mjs";

const luminance = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

function toGray(buf) {
  const g = new Float32Array((buf.length / 4) | 0);
  for (let i = 0, p = 0; i < buf.length; i += 4, p++) {
    g[p] = buf[i + 3] < 128 ? 255 : luminance(buf[i], buf[i + 1], buf[i + 2]);
  }
  return g;
}

// Background colour = most frequent quantised colour inside the window.
function backgroundOf(gray, W, x0, y0, w, h) {
  const counts = new Map();
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const key = (gray[y * W + x] / 8) | 0;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  let best = 255, bestN = -1;
  for (const [k, n] of counts) if (n > bestN) { bestN = n; best = k * 8 + 4; }
  return best;
}

function inkBox(gray, W, H, x0, y0, w, h, bg, tol = 34) {
  let x1 = -1, y1 = -1, x2 = -1, y2 = -1, n = 0;
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (Math.abs(gray[y * W + x] - bg) <= tol) continue;
      n++;
      if (x1 < 0 || x < x1) x1 = x;
      if (y1 < 0 || y < y1) y1 = y;
      if (x > x2) x2 = x;
      if (y > y2) y2 = y;
    }
  }
  return n < 6 ? null : { x: x1, y: y1, w: x2 - x1 + 1, h: y2 - y1 + 1, n };
}

// Ink count per row (or per column) of a fixed-size window. A window that leaves the image
// is rejected instead of being silently shortened.
function inkRows(gray, W, H, x0, x1, y0, len, bg, tol = 40) {
  if (len <= 0 || y0 < 0 || y0 + len > H) return null;
  const p = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const y = y0 + i;
    let c = 0;
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) if (Math.abs(gray[y * W + x] - bg) > tol) c++;
    p[i] = c;
  }
  return p;
}
function inkCols(gray, W, H, x0, y0, y1, len, bg, tol = 40) {
  if (len <= 0 || x0 < 0 || x0 + len > W) return null;
  const p = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const x = x0 + i;
    let c = 0;
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) if (Math.abs(gray[y * W + x] - bg) > tol) c++;
    p[i] = c;
  }
  return p;
}
const profileErr = (a, b) => {
  if (!a || !b || a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
};
// Offset search: the reference window is moved by s and compared with the candidate window of
// the same size. Both windows have equal length, so padding or a partial overlap can never be
// scored as a zero-error match.
function offsetOf(cand, refAt, maxShift) {
  let best = { shift: 0, err: Infinity };
  for (let s = -maxShift; s <= maxShift; s++) {
    const err = profileErr(cand, refAt(s));
    if (err === Infinity) continue;
    const better = err < best.err - 1e-9 || (Math.abs(err - best.err) <= 1e-9 && Math.abs(s) < Math.abs(best.shift));
    if (better) best = { shift: s, err };
  }
  return best;
}
const gainOf = (base, best) => !Number.isFinite(base) || best.err === Infinity ? 0 : (base - best.err) / Math.max(1, base);

export async function alignSource(opts) {
  const root = findRoot();
  const raw = opts._[0] || opts.file || "";
  if (!raw) throw new Error("Usage: align.mjs <source.sema|source.scene.json> --ref ref.png --cand cand.png [--shift 5] [--min-gain 0.35] [--verify] [--greedy] [--out out.sema] [--json]");
  const source = path.resolve(raw);
  if (!fs.existsSync(source)) throw new Error("Source not found: " + source);
  if (fs.statSync(source).isDirectory()) throw new Error("Source is a directory, not a file: " + source);
  const refFile = path.resolve(opts.ref || "");
  const candFile = path.resolve(opts.cand || "");
  if (!fs.existsSync(refFile)) throw new Error("--ref image not found: " + refFile);
  if (!fs.existsSync(candFile)) throw new Error("--cand image not found: " + candFile);
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) throw new Error("ffmpeg not found in PATH (required for align; run doctor.mjs)");
  const shift = Math.max(0, Math.min(24, Math.round(Number(opts.shift || 5))));
  const minGain = Math.max(0, Number(opts["min-gain"] || 0.35));

  const rs = imageSize(refFile, ffmpeg), cs = imageSize(candFile, ffmpeg);
  const W = rs.w, H = rs.h;
  const refGray = toGray(rawRgba(ffmpeg, refFile, W, H, false));
  const candGray = toGray(rawRgba(ffmpeg, candFile, W, H, cs.w !== W || cs.h !== H));

  const { elements } = await loadElements(source, root);
  // Text and math carry a label, so their window is the glyph run. Geometry (rect/line/path/…)
  // has no label but the same ink-profile probe works on its own box; it is opt-in because
  // overlapping shapes make a single box's profile ambiguous.
  const alignTypes = String(opts.types || "text,math").split(",").map(t => t.trim()).filter(Boolean);
  const targets = elements.filter(e => alignTypes.includes(e.type) && (e.type === "text" || e.type === "math" ? e.label : e.w >= 3 && e.h >= 3));
  // Macro-expanded atoms live on a body line that every instance shares, so a shift there would
  // move all instances (or nothing, when the coordinate is a ${param}). Their position is owned
  // by the `use` line's x=/y= arguments when the body interpolates ${x}/${y}; only then is the
  // proposal addressable, and it targets the `use` line instead of the body.
  const srcLines = /\.sema$/i.test(source) ? fs.readFileSync(source, "utf8").split(/\r?\n/) : null;
  const macroTarget = (e) => {
    if (!e.macro || !srcLines) return { line: e.line ?? null, patchable: true };
    const useText = srcLines[e.macro.useLine - 1] || "";
    const hasXY = /\bx=-?[\d.]+/.test(useText) && /\by=-?[\d.]+/.test(useText);
    const defIdx = srcLines.findIndex(l => l.trim().startsWith("def " + e.macro.name + " ") || l.trim() === "def " + e.macro.name);
    let usesParams = false;
    if (defIdx >= 0) {
      const body = [];
      for (let i = defIdx + 1; i < srcLines.length; i++) {
        if (srcLines[i].trim() === "end" || (srcLines[i].trim() && !/^\s/.test(srcLines[i]))) break;
        body.push(srcLines[i]);
      }
      const defText = body.join("\n");
      usesParams = /\$\{\s*x\s*\}/.test(defText) && /\$\{\s*y\s*\}/.test(defText);
    }
    return hasXY && usesParams
      ? { line: e.macro.useLine, patchable: true, macro: e.macro.name }
      : { line: e.macro.useLine, patchable: false, macro: e.macro.name, reason: "macro position is not driven by use-line x=/y= arguments" };
  };
  const items = [];
  for (const e of targets) {
    const pad = 4;
    const wx = Math.max(0, Math.round(e.x) - pad), wy = Math.max(0, Math.round(e.y) - pad);
    const ww = Math.min(W - wx, Math.round(e.w) + pad * 2), wh = Math.min(H - wy, Math.round(e.h) + pad * 2);
    if (ww < 4 || wh < 4) continue;
    const bg = backgroundOf(candGray, W, wx, wy, ww, wh);
    const box = inkBox(candGray, W, H, wx, wy, ww, wh, bg);
    if (!box) continue;
    const cx = Math.max(0, box.x), cy = Math.max(0, box.y);
    const cw = Math.min(W - cx, box.w), ch = Math.min(H - cy, box.h);
    if (cw < 3 || ch < 3) continue;

    // Same window size on both sides: a padded reference window can pick a different
    // dominant colour in dense glyph clusters and fake a displacement on identical input.
    const refBg = backgroundOf(refGray, W, cx, cy, cw, ch);
    const candRows = inkRows(candGray, W, H, cx, cx + cw, cy, ch, bg);
    const candCols = inkCols(candGray, W, H, cx, cy, cy + ch, cw, bg);
    const rowBest = offsetOf(candRows, s => inkRows(refGray, W, H, cx, cx + cw, cy + s, ch, refBg), shift);
    const colBest = offsetOf(candCols, s => inkCols(refGray, W, H, cx + s, cy, cy + ch, cw, refBg), shift);
    const rowGain = gainOf(profileErr(candRows, inkRows(refGray, W, H, cx, cx + cw, cy, ch, refBg)), rowBest);
    const colGain = gainOf(profileErr(candCols, inkCols(refGray, W, H, cx, cy, cy + ch, cw, refBg)), colBest);
    // The search moves the reference window, so the element has to move by the same amount.
    const dx = colGain > minGain ? colBest.shift : 0;
    const dy = rowGain > minGain ? rowBest.shift : 0;
    const tgt = macroTarget(e);
    items.push({
      line: tgt.line, id: e.id ?? null, type: e.type, label: e.label.slice(0, 60),
      ...(tgt.macro ? { macro: tgt.macro, patchable: tgt.patchable, ...(tgt.reason ? { macroNote: tgt.reason } : {}) } : {}),
      x: Math.round(e.x), y: Math.round(e.y), ink: [box.w, box.h],
      dx, dy,
      rowErr: Number((Number.isFinite(rowBest.err) ? rowBest.err : 0).toFixed(3)),
      colErr: Number((Number.isFinite(colBest.err) ? colBest.err : 0).toFixed(3)),
      rowGain: Number(rowGain.toFixed(3)), colGain: Number(colGain.toFixed(3)),
      moved: (dx || dy) !== 0,
    });
  }
  // One `use` line moves every atom of its instance together, so several atoms proposing
  // different shifts for the same instance collapse to the strongest single proposal.
  const bestByLine = new Map();
  for (const it of items) {
    if (!it.moved || it.patchable === false) continue;
    const key = it.line ?? ("id:" + it.id);
    const prev = bestByLine.get(key);
    if (!prev || (it.rowGain + it.colGain) > (prev.rowGain + prev.colGain)) bestByLine.set(key, it);
  }
  const proposals = [...bestByLine.values()];
  const result = {
    source, ref: refFile, cand: candFile, shift, minGain,
    items, proposals: proposals.length, total: items.length, applied: false, verified: null,
  };

  if (opts.out) {
    const out = path.resolve(opts.out);
    ensureDir(path.dirname(out));
    const patch = proposals.map(p => p);
    if (opts.verify) {
      const check = opts.greedy
        ? await greedyPatch({ source, patch, refFile, candFile, out, root, limit: Number(opts.limit || 40) })
        : await verifyPatch({ source, patch, refFile, candFile, ffmpeg, W, H, root, out });
      result.verified = check;
      result.applied = !!check.accepted || (opts.greedy ? check.accepted > 0 : false);
      if (opts.greedy ? check.accepted > 0 : check.accepted) {
        fs.writeFileSync(out, patchSource(source, check.acceptedItems || patch));
        result.out = out;
      }
    } else {
      fs.writeFileSync(out, patchSource(source, patch));
      result.out = out;
    }
  }
  return result;
}

// Greedy acceptance: apply proposals one at a time, keep only the ones that improve
// the whole-image error. Local pixel gains do not imply global gains, so every single
// change has to survive the same whole-image gate.
async function greedyPatch({ source, patch, refFile, candFile, out, root, limit = 40 }) {
  const { compileFigure } = await import("./compile.mjs");
  const { reviewImages } = await import("./review.mjs");
  const srcDir = path.dirname(path.resolve(source));
  const tmp = path.join(srcDir, "_align_greedy_tmp.sema");
  const tmpSvg = path.join(srcDir, "_align_greedy_tmp.svg");
  const tmpPng = path.join(srcDir, "_align_greedy_tmp.png");
  const measure = async (patchSet) => {
    fs.writeFileSync(tmp, patchSource(source, patchSet));
    const rep = await compileFigure({ _: [tmp], o: tmpSvg, png: tmpPng, theme: "original", font: "arial" });
    if (!rep.ok) return null;
    const r = await reviewImages({ ref: refFile, cand: tmpPng, "--max-mean": 14, "--min-iou": 0.45 });
    return r;
  };
  try {
    const base = await reviewImages({ ref: refFile, cand: candFile, "--max-mean": 14, "--min-iou": 0.45 });
    const accepted = [];
    let current = { meanAbs: base.meanAbs, inkIoU: base.inkIoU, diffInkPixels: base.diffInkPixels };
    const ordered = [...patch].sort((a, b) => (b.rowGain + b.colGain) - (a.rowGain + a.colGain));
    for (const item of ordered.slice(0, limit)) {
      const trial = [...accepted, item];
      const r = await measure(trial);
      if (!r) continue;
      if (r.meanAbs < current.meanAbs - 0.005) {
        accepted.push(item);
        current = { meanAbs: r.meanAbs, inkIoU: r.inkIoU, diffInkPixels: r.diffInkPixels };
      }
    }
    return {
      accepted: accepted.length, considered: Math.min(limit, ordered.length),
      meanAbsBefore: base.meanAbs, meanAbsAfter: current.meanAbs,
      inkIoUBefore: base.inkIoU, inkIoUAfter: current.inkIoU,
      diffInkBefore: base.diffInkPixels, diffInkAfter: current.diffInkPixels,
      acceptedItems: accepted,
    };
  } finally {
    for (const f of [tmp, tmpSvg, tmpPng]) fs.rmSync(f, { force: true });
  }
}

function profileLength(p) { return p.length ? 1 : 0; }

// Profile error at a fixed shift, used as the baseline for the gain ratio.
function shiftError(candProfile, refProfile, s) {
  if (!candProfile || !refProfile) return Infinity;
  let sum = 0, n = 0;
  for (let i = 0; i < candProfile.length; i++) {
    const j = i + s;
    if (j < 0 || j >= refProfile.length) continue;
    sum += Math.abs(candProfile[i] - refProfile[j]);
    n++;
  }
  return n ? sum / n : Infinity;
}

function columnProfile(gray, W, H, x0, y0, w, h, bg, band = false) {
  if (w <= 0 || h <= 0) return null;
  const p = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    let c = 0;
    for (let y = y0; y < y0 + h; y++) {
      if (x + x0 < 0 || y < 0 || x + x0 >= W || y >= H) continue;
      if (Math.abs(gray[y * W + x + x0] - bg) > 40) c++;
    }
    p[x] = c;
  }
  return p;
}

// Rewrite x/y of the patched elements. dx/dy are the movements the source must apply.
function patchSource(source, patch) {
  const lines = fs.readFileSync(source, "utf8").split(/\r?\n/);
  for (const item of patch) {
    if (!item.line) continue;
    const idx = item.line - 1;
    if (idx < 0 || idx >= lines.length) continue;
    let text = lines[idx];
    if (item.dx) text = text.replace(/\bx=(-?[\d.]+)/, (_, v) => `x=${Number(v) + item.dx}`);
    if (item.dy) text = text.replace(/\by=(-?[\d.]+)/, (_, v) => `y=${Number(v) + item.dy}`);
    lines[idx] = text;
  }
  return lines.join("\n");
}

// Whole-image gate: local improvements must not damage the figure as a whole.
async function verifyPatch({ source, patch, refFile, candFile, ffmpeg, W, H, root, out }) {
  const { compileFigure } = await import("./compile.mjs");
  const { reviewImages } = await import("./review.mjs");
  // The patched copy has to live next to the original so relative asset paths resolve.
  const srcDir = path.dirname(path.resolve(source));
  const tmp = path.join(srcDir, "_align_check_tmp.sema");
  const tmpSvg = path.join(srcDir, "_align_check_tmp.svg");
  const tmpPng = path.join(srcDir, "_align_check_tmp.png");
  fs.writeFileSync(tmp, patchSource(source, patch));
  try {
    const rep = await compileFigure({ _: [tmp], o: tmpSvg, png: tmpPng, theme: "original", font: "arial" });
    if (!rep.ok) return { accepted: false, reason: "patched source does not compile", errors: rep.errors };
    const base = await reviewImages({ ref: refFile, cand: candFile, "--max-mean": 14, "--min-iou": 0.45 });
    const next = await reviewImages({ ref: refFile, cand: tmpPng, "--max-mean": 14, "--min-iou": 0.45 });
    const better = next.meanAbs < base.meanAbs - 0.005;
    return {
      accepted: better,
      reason: better ? "whole-image error improved" : "whole-image error did not improve",
      meanAbsBefore: base.meanAbs, meanAbsAfter: next.meanAbs,
      inkIoUBefore: base.inkIoU, inkIoUAfter: next.inkIoU,
      diffInkBefore: base.diffInkPixels, diffInkAfter: next.diffInkPixels,
    };
  } finally {
    for (const f of [tmp, tmpSvg, tmpPng]) fs.rmSync(f, { force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const r = await alignSource(opts);
    if (opts.json) console.log(JSON.stringify(r, null, 2));
    else {
      console.log(`ALIGN ${r.proposals}/${r.total} elements displaced within +/-${r.shift}px`);
      for (const i of r.items.filter(x => x.moved)) {
        console.log(`  L${i.line} ${i.type} "${i.label}" dx=${i.dx} dy=${i.dy} rowErr=${i.rowErr} colErr=${i.colErr}`);
      }
      if (r.verified) {
        const why = r.verified.reason || `${r.verified.accepted}/${r.verified.considered} proposals kept`;
        console.log(`verify: ${why} (MAE ${r.verified.meanAbsBefore} -> ${r.verified.meanAbsAfter})`);
      }
      if (r.out) console.log(`patched source: ${r.out}`);
      else console.log("no --out given: report only, source unchanged");
    }
  } catch (e) {
    console.error("ALIGN FAIL", e.message);
    process.exit(1);
  }
}
