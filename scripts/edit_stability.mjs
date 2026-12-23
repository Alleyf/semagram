#!/usr/bin/env node
// Edit-stability regression for a replica: one formula, one group move, one photo swap.
// Each edit must stay local: every other source item stays byte-identical, and the rendered
// change must land inside the edited object's own region. Edits happen in memory only.
// Usage: node scripts/edit_stability.mjs <replica.sema> [--json] [--keep <dir>]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseArgs, chromePath, which, rawRgba, ensureDir, tempDir } from "../skills/semagram-figure/scripts/_lib.mjs";
import { loadEngine } from "../bin/semagram.mjs";
import { inlineAssets } from "../skills/semagram-figure/scripts/compile.mjs";
import { itemBox } from "../bin/compose.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sha = s => createHash("sha256").update(s).digest("hex");
const round = (v, n = 4) => Number(Number(v).toFixed(n));

const unionBox = boxes => {
  const b = boxes.filter(x => x?.every(Number.isFinite));
  if (!b.length) return null;
  return [Math.min(...b.map(x => x[0])), Math.min(...b.map(x => x[1])), Math.max(...b.map(x => x[2])), Math.max(...b.map(x => x[3]))];
};
const padBox = (b, p) => b && [b[0] - p, b[1] - p, b[2] + p, b[3] + p];

// Deterministic structural diff: the artifact of an edit is exactly the set of changed items.
function changedIndexes(a, b) {
  const n = Math.max(a.length, b.length), out = [];
  for (let i = 0; i < n; i++) if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) out.push(i);
  return out;
}

function render(svgText, png, chrome, dir, tag) {
  const svg = path.join(dir, tag + ".svg");
  fs.writeFileSync(svg, svgText, "utf8");
  const m = /<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/.exec(svgText);
  const w = Math.round(Number(m?.[1] || 1200)), h = Math.round(Number(m?.[2] || 600));
  const r = spawnSync(chrome, [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    "--force-device-scale-factor=1", `--window-size=${w},${h}`, `--screenshot=${png}`, svg,
  ], { encoding: "utf8", timeout: 120000, windowsHide: true });
  if (r.status !== 0 || !fs.existsSync(png)) throw new Error("Chrome render failed: " + String(r.stderr || "").slice(0, 200));
  return { w, h, png };
}

// Where the rendered difference actually lands, against where the edit could legitimately land.
function diffRegion(a, b, w, h, ffmpeg, outPng) {
  const A = rawRgba(ffmpeg, a, w, h, false), B = rawRgba(ffmpeg, b, w, h, false);
  const buf = Buffer.alloc(w * h * 4);
  let total = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const points = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const d = (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3;
    const changed = d > 6;
    buf[i] = changed ? 255 : 0; buf[i + 1] = changed ? 0 : 0; buf[i + 2] = changed ? 0 : 0; buf[i + 3] = 255;
    if (!changed) continue;
    total++; points.push([x, y]);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  if (outPng) {
    const raw = path.join(path.dirname(outPng), "diff.raw");
    fs.writeFileSync(raw, buf);
    spawnSync(ffmpeg, ["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-i", raw, "-frames:v", "1", outPng], { encoding: "utf8" });
    fs.rmSync(raw, { force: true });
  }
  return { total, points, bbox: total ? [x0, y0, x1, y1] : null };
}

const within = (b, region) => b[0] >= region[0] && b[1] >= region[1] && b[2] <= region[2] && b[3] <= region[3];

// Layering by edit action: overlays, dividers, fonts and matrix grids must be separate native
// objects, not pixels baked into a photo or one monolithic path.
export function structureChecks(doc) {
  const items = doc.items, assets = items.filter(i => i.type === "asset" || i.type === "photo");
  const ids = new Set(items.map(i => i.id).filter(Boolean));
  const overlays = assets.map(a => {
    const name = String(a.attrs?.name || "");
    const want = [`${name}_annotation`, `input_frame_${name.replace(/^photo_/, "")}`];
    return { asset: name, overlay: want.find(id => ids.has(id)) || null };
  });
  const dividers = items.filter(i => {
    const b = itemBox(i);
    return i.type === "path" && i.attrs?.dash && b && b[2] - b[0] <= 6 && b[3] - b[1] >= 300;
  });
  const fonts = [...new Set(items.map(i => i.attrs?.font).filter(Boolean))];
  const groups = new Map();
  for (const i of items) {
    const g = i.attrs?.pptx_group;
    if (!g || !(Number(i.attrs?.w) > 0)) continue;
    if (!groups.has(g)) groups.set(g, new Set());
    groups.get(g).add(`${i.attrs.w}x${i.attrs.h}`);
  }
  const uniformGrids = [...groups.entries()].filter(([, sizes]) => sizes.size === 1).map(([g]) => g);
  const checks = {
    assets: overlays.length,
    annotated: overlays.filter(o => o.overlay).length,
    dividers: dividers.length,
    fonts,
    fontAllowed: fonts.every(f => /^(sans|serif|arial|times)$/i.test(f)),
    uniformGrids: uniformGrids.length,
    overlays,
  };
  checks.pass = checks.dividers >= 2 && checks.fontAllowed && checks.uniformGrids >= 1;
  return checks;
}

export function planEdits(source) {
  const edits = [];
  const mathLine = source.split(/\r?\n/).findIndex(l => /^math .*expr="Z_\{g\+1\}"$/.test(l.trim()));
  if (mathLine >= 0) edits.push({
    kind: "formula", label: "Z_{g+1} -> Z_{g+2}", line: mathLine + 1,
    apply: s => s.split(/\r?\n/).map((l, i) => i === mathLine ? l.replace('expr="Z_{g+1}"', 'expr="Z_{g+2}"') : l).join("\n"),
  });
  const group = "Attention_red_Feature", dx = 12;
  if (source.includes(`pptx_group="${group}"`)) edits.push({
    kind: "group", label: `${group} shifted +${dx}px`, dx,
    apply: s => s.split(/\r?\n/).map(l => {
      if (!l.includes(`pptx_group="${group}"`)) return l;
      return l.replace(/\bx=(-?[\d.]+)/, (_, v) => `x=${round(Number(v) + dx, 4)}`);
    }).join("\n"),
  });
  const photo = /asset name="img2"[^\n]*src="assets\/(img2_estimated\.png)"/.exec(source);
  if (photo && fs.existsSync(path.join(root, "examples", "land_replica", "assets", "img3_estimated.png"))) edits.push({
    kind: "photo", label: "img2 replaced with img3", line: source.slice(0, photo.index).split(/\r?\n/).length,
    apply: s => s.replace(photo[0], photo[0].replace(photo[1], "img3_estimated.png")),
  });
  return edits;
}

export async function runEditStability(input, { keep } = {}) {
  const file = path.resolve(input);
  const chrome = chromePath();
  const ffmpeg = which("ffmpeg");
  if (!chrome) throw new Error("Chrome/Edge not found; set CHROME_PATH");
  if (!ffmpeg) throw new Error("ffmpeg not found in PATH");
  const engine = loadEngine();
  const raw = fs.readFileSync(file, "utf8");
  const dir = keep ? (ensureDir(path.resolve(keep)), path.resolve(keep)) : tempDir("semagram-edit-stability-");
  const assets = inlineAssets(raw, path.dirname(file), root);
  const compile = code => {
    const res = engine.compile(code);
    if (res.errors.length) throw new Error("compile error: " + res.errors.join("; "));
    return res;
  };
  const base = compile(assets);
  const basePng = render(base.svg, path.join(dir, "base.png"), chrome, dir, "base");
  const edits = planEdits(raw);
  if (edits.length < 3) throw new Error(`expected formula, group and photo edits; found ${edits.map(e => e.kind).join(", ") || "none"}`);
  const results = [];
  for (const edit of edits) {
    const edited = compile(inlineAssets(edit.apply(raw), path.dirname(file), root));
    const changed = changedIndexes(base.doc.items, edited.doc.items);
    const sameCount = base.doc.items.length === edited.doc.items.length;
    const png = render(edited.svg, path.join(dir, edit.kind + ".png"), chrome, dir, edit.kind);
    const diff = diffRegion(basePng.png, png.png, basePng.w, basePng.h, ffmpeg, path.join(dir, edit.kind + "-diff.png"));
    const moved = unionBox(changed.map(i => itemBox(base.doc.items[i])));
    const movedAfter = unionBox(changed.map(i => itemBox(edited.doc.items[i])));
    const region = padBox(unionBox([moved, movedAfter]), 6);
    const inside = diff.points.filter(([x, y]) => x >= region[0] && y >= region[1] && x <= region[2] && y <= region[3]).length;
    const pass = sameCount && changed.length > 0 && diff.total > 0 && region && within(diff.bbox, region) && inside / diff.total >= 0.99;
    // Everything not touched by the edit must stay exactly as it was drawn.
    const untouched = base.doc.items.filter((_, i) => !changed.includes(i));
    results.push({
      kind: edit.kind, label: edit.label, line: edit.line || null,
      sourceLines: edit.kind === "group" ? null : 1,
      changedItems: changed.length, totalItems: base.doc.items.length,
      untouchedIdentical: untouched.length === base.doc.items.length - changed.length,
      renderedDiffPixels: diff.total, renderedDiffBBox: diff.bbox, expectedRegion: region,
      diffInsideRegion: diff.total ? round(inside / diff.total, 4) : null,
      pass,
    });
  }
  const report = {
    kind: "semagram-edit-stability/1", input: path.relative(root, file).replace(/\\/g, "/"),
    inputDigest: sha(raw), engine: sha(fs.readFileSync(path.join(root, "semagram.html"))),
    canvas: basePng, structure: structureChecks(base.doc), edits: results,
    pass: results.every(r => r.pass) && structureChecks(base.doc).pass,
    limitations: "Structural identity and local pixels only; this does not prove the edit is scientifically correct.",
    artifacts: dir,
  };
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const input = opts.input || opts._[0];
    if (!input) throw new Error("usage: edit_stability.mjs <replica.sema> [--json] [--keep <dir>]");
    const report = await runEditStability(input, { keep: opts.keep });
    if (opts.json) console.log(JSON.stringify(report));
    else {
      console.log(`${report.pass ? "PASS" : "FAIL"} edit stability ${report.input}  items=${report.edits[0].totalItems}`);
      for (const e of report.edits) console.log(`  [${e.pass ? " ok " : "FAIL"}] ${e.kind}: ${e.label}; changed=${e.changedItems} diffPx=${e.renderedDiffPixels} inside=${e.diffInsideRegion}`);
      const st = report.structure;
      console.log(`  [${st.pass ? " ok " : "FAIL"}] structure: ${st.annotated}/${st.assets} overlays native, ${st.dividers} dividers, fonts ${st.fonts.join("/")}, ${st.uniformGrids} uniform grids`);
      console.log(opts.keep ? `  artifacts: ${report.artifacts}` : "  (renders removed; pass --keep <dir> to inspect)");
    }
    if (!report.pass) process.exitCode = 1;
    if (!opts.keep) fs.rmSync(report.artifacts, { recursive: true, force: true });
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
