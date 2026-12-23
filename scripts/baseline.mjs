#!/usr/bin/env node
// Freeze and re-check a replica baseline: original identity, palette, inventory, native-size gate.
// A baseline is evidence, not a claim: every number comes from a render of the current source.
// Usage: node scripts/baseline.mjs freeze --input <src> --ref <image> --out <baseline.json> [--font arial] [--theme original]
//        node scripts/baseline.mjs check --baseline <baseline.json> [--allow-source-change] [--json]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseArgs, which, imageSize, rawRgba, ensureDir } from "../skills/semagram-figure/scripts/_lib.mjs";
import { compileFigure } from "../skills/semagram-figure/scripts/compile.mjs";
import { reviewImages } from "../skills/semagram-figure/scripts/review.mjs";
import { itemBox } from "../bin/compose.mjs";
import { loadEngine } from "../bin/semagram.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sha = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const round = (v, n = 2) => Number(Number(v).toFixed(n));
const GATE = { maxMean: 14, minIoU: 0.45 };
// Metrics move a little with font fallbacks and engine touch-ups; these bounds only catch regressions.
const DRIFT = { meanAbs: 0.25, inkIoU: 0.01, tileMean: 1.0, diffInk: 0.1 };

function engineFingerprint() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  return { version: pkg.version, html: sha(path.join(root, "semagram.html")) };
}

function walkScene(nodes, counts) {
  for (const n of nodes || []) {
    counts[n.type] = (counts[n.type] || 0) + 1;
    if (n.children) walkScene(n.children, counts);
  }
}

// What the figure is made of, in edit terms: native text, formulas, pictures, groups.
function inventory(input) {
  const counts = {};
  if (/\.json$/i.test(input)) {
    const scene = JSON.parse(fs.readFileSync(input, "utf8"));
    walkScene(scene.nodes, counts);
    return { format: "scene", counts, edges: scene.edges?.length || 0, formulas: 0, pictures: counts.image || 0, groups: counts.group || 0, ids: 0 };
  }
  const engine = loadEngine(), code = fs.readFileSync(input, "utf8");
  const doc = engine.compile(code).doc;
  const exprs = [];
  let overlapping = 0;
  const boxes = [];
  for (const it of doc.items) {
    counts[it.type] = (counts[it.type] || 0) + 1;
    if (it.type === "math") exprs.push(String(it.attrs?.expr || ""));
    const box = itemBox(it);
    if (box?.every(Number.isFinite)) boxes.push(box);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) overlapping++;
  }
  return {
    format: "semagram", counts, edges: doc.edges?.length || 0,
    formulas: exprs.length, formulaDigest: createHash("sha256").update(exprs.sort().join("\n")).digest("hex"),
    pictures: (counts.asset || 0) + (counts.photo || 0),
    groups: doc.items.filter(it => it.attrs?.pptx_group).length,
    ids: doc.items.filter(it => it.id).length,
    overlappingBoxes: overlapping,
    nativeObjects: doc.items.length + (doc.edges?.length || 0),
  };
}

// Dominant reference colours: the palette is part of the frozen baseline, not a re-read guess.
function palette(ref) {
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) return null;
  const size = imageSize(ref, ffmpeg), buf = rawRgba(ffmpeg, ref, size.w, size.h, false);
  const counts = new Map();
  let ink = 0;
  for (let i = 0; i < size.w * size.h; i++) {
    const o = i * 4, alpha = buf[o + 3];
    const r = alpha < 128 ? 255 : buf[o], g = alpha < 128 ? 255 : buf[o + 1], b = alpha < 128 ? 255 : buf[o + 2];
    if (0.299 * r + 0.587 * g + 0.114 * b < 215) ink++;
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const total = size.w * size.h;
  const colors = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([key, n]) => {
    const hex = v => v.toString(16).padStart(2, "0");
    return { color: `#${hex((key >> 10) << 3)}${hex(((key >> 5) & 31) << 3)}${hex((key & 31) << 3)}`, share: round(n / total, 4) };
  });
  return { size: { w: size.w, h: size.h }, inkShare: round(ink / total, 4), colors };
}

async function measure({ input, ref, font, theme }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-baseline-"));
  try {
    const svg = path.join(dir, "candidate.svg"), png = path.join(dir, "candidate.png");
    const comp = await compileFigure({ input, o: svg, png, font, theme });
    if (!comp.ok) throw new Error("compile failed: " + comp.errors.join("; "));
    const review = await reviewImages({ ref, cand: png });
    return { comp, review };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function freeze(opts) {
  const input = path.resolve(opts.input || ""), ref = path.resolve(opts.ref || ""), out = path.resolve(opts.out || "");
  if (!opts.input || !opts.ref || !opts.out) throw new Error("freeze needs --input, --ref and --out");
  for (const f of [input, ref]) if (!fs.existsSync(f)) throw new Error("missing file: " + f);
  const font = opts.font || "arial", theme = opts.theme || "original";
  const { comp, review } = await measure({ input, ref, font, theme });
  const assets = [...fs.readFileSync(input, "utf8").matchAll(/\bsrc="([^"]+)"/g)].map(m => m[1])
    .filter(s => !s.startsWith("data:") && !/^https?:/.test(s))
    .map(s => ({ src: s, sha256: fs.existsSync(path.resolve(path.dirname(input), s)) ? sha(path.resolve(path.dirname(input), s)) : null }));
  const base = {
    kind: "semagram-replica-baseline/1",
    createdAt: new Date().toISOString(),
    input: path.relative(path.dirname(out), input).replace(/\\/g, "/"),
    reference: path.relative(path.dirname(out), ref).replace(/\\/g, "/"),
    font, theme,
    engine: engineFingerprint(),
    digests: { input: sha(input), reference: sha(ref), assets },
    canvas: { w: review.width, h: review.height },
    nativeSize: !review.candidateScaled,
    palette: palette(ref),
    inventory: inventory(input),
    gate: { maxMean: GATE.maxMean, minIoU: GATE.minIoU, pass: review.pass },
    metrics: {
      meanAbs: review.meanAbs, inkIoU: review.inkIoU, diffInkPixels: review.diffInkPixels,
      tiles: review.tiles.map((t, i) => ({ tile: i, mean: round(t.mean), mismatch: t.mismatch })),
      hotspots: review.hotspots.slice(0, 6),
    },
    limitations: "Pixel and inventory evidence only; scientific meaning, formula equivalence and cross-platform Office rendering still need human review.",
  };
  ensureDir(path.dirname(out));
  fs.writeFileSync(out, JSON.stringify(base, null, 1));
  console.log(`froze ${out} meanAbs=${base.metrics.meanAbs} inkIoU=${base.metrics.inkIoU} gate=${review.pass ? "pass" : "fail"} nativeSize=${base.nativeSize}`);
  if (!review.pass) process.exitCode = 1;
  return base;
}

function compare(base, cur, { allowSourceChange }) {
  const problems = [], changes = [];
  const before = base.metrics, after = cur.review;
  if (cur.refDigest !== base.digests.reference) problems.push("reference image changed; identity of the original is locked in the baseline");
  if (cur.inputDigest !== base.digests.input) (allowSourceChange ? changes : problems).push("source digest changed" + (allowSourceChange ? " (accepted by --allow-source-change)" : ""));
  if (!cur.nativeSize) problems.push(`candidate is not at original size ${base.canvas.w}x${base.canvas.h}`);
  if (base.gate.pass && !after.pass) problems.push(`gate regressed: meanAbs ${before.meanAbs}->${after.meanAbs} (<=${base.gate.maxMean}), inkIoU ${before.inkIoU}->${after.inkIoU} (>=${base.gate.minIoU})`);
  if (after.meanAbs > before.meanAbs + DRIFT.meanAbs) problems.push(`meanAbs ${before.meanAbs} -> ${after.meanAbs} exceeds +${DRIFT.meanAbs}`);
  if (after.inkIoU < before.inkIoU - DRIFT.inkIoU) problems.push(`inkIoU ${before.inkIoU} -> ${after.inkIoU} below -${DRIFT.inkIoU}`);
  if (after.diffInkPixels > before.diffInkPixels * (1 + DRIFT.diffInk)) problems.push(`diff ink ${before.diffInkPixels} -> ${after.diffInkPixels} (+${Math.round(DRIFT.diffInk * 100)}%)`);
  after.tiles.forEach((t, i) => {
    const p = before.tiles[i];
    if (p && t.mean > p.mean + DRIFT.tileMean) problems.push(`tile ${i} mean ${p.mean} -> ${round(t.mean)} exceeds +${DRIFT.tileMean}`);
  });
  const inv = cur.inventory, was = base.inventory;
  if (inv.formulas < was.formulas) problems.push(`formulas ${was.formulas} -> ${inv.formulas} (content loss)`);
  else if (inv.formulas > was.formulas) changes.push(`formulas ${was.formulas} -> ${inv.formulas}`);
  if (inv.pictures < was.pictures) problems.push(`pictures ${was.pictures} -> ${inv.pictures} (content loss)`);
  if (inv.edges < was.edges) problems.push(`edges ${was.edges} -> ${inv.edges} (content loss)`);
  if (!problems.length && was.formulaDigest && inv.formulaDigest !== was.formulaDigest) changes.push("formula expressions changed");
  if (cur.engine.html !== base.engine.html) changes.push(`engine ${base.engine.version}@${base.engine.html.slice(0, 8)} -> ${cur.engine.version}@${cur.engine.html.slice(0, 8)}`);
  return { pass: problems.length === 0, problems, changes };
}

async function check(opts) {
  if (!opts.baseline) throw new Error("check needs --baseline <baseline.json>");
  const file = path.resolve(opts.baseline), dir = path.dirname(file);
  const base = JSON.parse(fs.readFileSync(file, "utf8"));
  const input = path.resolve(dir, base.input), ref = path.resolve(dir, base.reference);
  for (const f of [input, ref]) if (!fs.existsSync(f)) throw new Error("baseline references a missing file: " + f);
  const { review } = await measure({ input, ref, font: base.font, theme: base.theme });
  const cur = {
    review, nativeSize: !review.candidateScaled,
    inputDigest: sha(input), refDigest: sha(ref), inventory: inventory(input), engine: engineFingerprint(),
  };
  const result = compare(base, cur, { allowSourceChange: !!opts["allow-source-change"] });
  const report = {
    baseline: file, input, pass: result.pass, problems: result.problems, changes: result.changes,
    metrics: { meanAbs: review.meanAbs, inkIoU: review.inkIoU, diffInkPixels: review.diffInkPixels, gate: review.pass },
    baselineMetrics: { meanAbs: base.metrics.meanAbs, inkIoU: base.metrics.inkIoU, diffInkPixels: base.metrics.diffInkPixels },
    inventory: cur.inventory,
  };
  if (opts.json) console.log(JSON.stringify(report));
  else {
    console.log(`${result.pass ? "PASS" : "FAIL"} ${path.relative(root, file)}  meanAbs ${base.metrics.meanAbs}->${review.meanAbs} inkIoU ${base.metrics.inkIoU}->${review.inkIoU}`);
    for (const c of result.changes) console.log("  change: " + c);
    for (const p of result.problems) console.log("  problem: " + p);
  }
  if (!result.pass) process.exitCode = 1;
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    if (opts._[0] === "freeze") await freeze(opts);
    else if (opts._[0] === "check") await check(opts);
    else throw new Error("usage: baseline.mjs freeze --input <src> --ref <image> --out <baseline.json> | check --baseline <baseline.json> [--allow-source-change] [--json]");
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
