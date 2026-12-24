#!/usr/bin/env node
// Engine regression gate: compare the PR engine against the base-branch engine on the same
// runner, across replica fidelity, reference-free structure, efficiency and capability.
// Hard regressions always block; small quality/efficiency regressions inside the soft caps
// may be accepted as tradeoffs when the other dimension improves substantially.
//
// Usage:
//   node scripts/regression_gate.mjs --base origin/main --head . [--out output/regression-gate]
//   node scripts/regression_gate.mjs --base HEAD~1 --cases A01,HD05 --modules replica
//   node scripts/regression_gate.mjs --base origin/main --head . --no-tradeoffs
//   node scripts/regression_gate.mjs --freeze docs/validation/regression/baseline.json
//   node scripts/regression_gate.mjs --baseline docs/validation/regression/baseline.json
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs, which, chromePath, rawRgba, imageSize } from "../skills/semagram-figure/scripts/_lib.mjs";
import { fitPair } from "../skills/semagram-figure/scripts/review.mjs";
import { loadEngine } from "../bin/semagram.mjs";
import { auditPptx } from "../skills/semagram-figure/scripts/pptx-audit.mjs";
import { python as pythonBin } from "./runtime.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opts = parseArgs(process.argv.slice(2));
const headDir = path.resolve(opts.head || root);
const outDir = path.resolve(opts.out || path.join(root, "output", "regression-gate"));
const freezeFile = typeof opts.freeze === "string" ? path.resolve(opts.freeze) : null;
const baselineFile = typeof opts.baseline === "string" ? path.resolve(opts.baseline) : null;
const freeze = !!freezeFile;
const modules = new Set(String(opts.modules || "replica,efficiency,structure").split(",").map(s => s.trim()).filter(Boolean));
const runs = Math.max(1, Number(opts.runs || 5));
const pptxRuns = Math.max(1, Number(opts["pptx-runs"] || 3));
const refsMode = String(opts.refs || "auto");
const caseFilter = opts.cases ? String(opts.cases).split(",").map(s => s.trim()).filter(Boolean) : null;
const keep = !!opts.keep;
const noBuild = !!opts["no-build"];
const noBaselineGuard = !!opts["no-baseline-guard"];
const noTradeoffs = !!opts["no-tradeoffs"];
const baselineGuardPath = "docs/validation/regression/baseline.json";

const DEFAULT_TOLERANCES = {
  replica: {
    aggMeanAbs: 0.05,
    aggInkIoU: 0.002,
    aggSsim: 0.001,
    aggMae: 0.0005,
    aggFgIoU: 0.002,
    caseMeanAbs: 0.25,
    caseInkIoU: 0.01,
    caseSsim: 0.005,
    caseMae: 0.002,
    caseFgIoU: 0.01,
    diffInkRel: 0.10,
    diffInkAbs: 50,
    tileMean: 1.0,
    soft: {
      aggMeanAbs: 0.5,
      aggMeanAbsRel: 0.02,
      aggInkIoU: 0.02,
      aggSsim: 0.01,
      aggMae: 0.002,
      aggFgIoU: 0.02,
      caseMeanAbs: 0.5,
      caseInkIoU: 0.03,
      caseSsim: 0.02,
      caseMae: 0.004,
      caseFgIoU: 0.03,
      diffInkRel: 0.20,
      diffInkAbs: 100,
      tileMean: 2.0,
    },
  },
  efficiency: {
    compileRel: 0.15,
    compileAbsMs: 2,
    caseCompileRel: 0.25,
    caseCompileAbsMs: 2,
    pptxRel: 0.15,
    pptxAbsMs: 5,
    casePptxRel: 0.25,
    casePptxAbsMs: 5,
    svgBytesRel: 0.05,
    pptxBytesRel: 0.05,
    nodesRel: 0.10,
    edgesRel: 0.10,
    shapesLossRel: 0.10,
    soft: {
      compileRel: 0.30,
      compileAbsMs: 5,
      caseCompileRel: 0.40,
      caseCompileAbsMs: 5,
      pptxRel: 0.30,
      pptxAbsMs: 10,
      casePptxRel: 0.40,
      casePptxAbsMs: 10,
      svgBytesRel: 0.10,
      pptxBytesRel: 0.10,
      nodesRel: 0.20,
      edgesRel: 0.20,
    },
  },
  tradeoff: {
    enabled: true,
    speedImprovement: 0.20,
    sizeImprovement: 0.10,
    qualityImprovementMeanAbs: 0.5,
    qualityImprovementMeanAbsRel: 0.03,
    qualityImprovementInkIoU: 0.02,
    qualityImprovementSsim: 0.01,
    qualityImprovementGatePass: 1,
  },
  structure: {
    auditBytesRel: 0.05,
    formatSsimDrop: 0.002,
    formatMaeRise: 0.002,
    formatTextDropRel: 0.05,
    formatDrawingDropRel: 0.05,
    editInsideDrop: 0.01,
    editChangedRel: 0.10,
    editChangedAbs: 1,
  },
};

const tolerances = structuredClone(DEFAULT_TOLERANCES);
if (typeof opts.tolerances === "string") {
  const override = JSON.parse(fs.readFileSync(path.resolve(opts.tolerances), "utf8"));
  for (const group of Object.keys(override)) {
    if (!tolerances[group]) tolerances[group] = {};
    Object.assign(tolerances[group], override[group]);
  }
}
if (noTradeoffs) tolerances.tradeoff.enabled = false;

const round = (v, n = 4) => (Number.isFinite(v) ? Number(Number(v).toFixed(n)) : v);
const mean = arr => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
const median = arr => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const sha256 = buf => crypto.createHash("sha256").update(buf).digest("hex");
const rel = (p, base = root) => path.relative(base, p).split(String.fromCharCode(92)).join("/");
const ensureDir = dir => { fs.mkdirSync(dir, { recursive: true }); return dir; };
const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));
const writeJson = (file, data) => { ensureDir(path.dirname(file)); fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8"); };
const writeText = (file, text) => { ensureDir(path.dirname(file)); fs.writeFileSync(file, text, "utf8"); };

function run(cmd, args, options = {}) {
  const r = spawnSync(cmd, args, {
    cwd: options.cwd || root,
    encoding: "utf8",
    timeout: options.timeout || 300000,
    maxBuffer: options.maxBuffer || 64 * 1024 * 1024,
    env: { ...process.env, ...(options.env || {}) },
    windowsHide: true,
  });
  return { status: r.status, stdout: r.stdout || "", stderr: r.stderr || "", error: r.error ? String(r.error.message || r.error) : null };
}

function engineDigest(dir) {
  const h = crypto.createHash("sha256");
  const files = [];
  for (const folder of ["src/core", "bin"]) {
    const abs = path.join(dir, folder);
    if (!fs.existsSync(abs)) continue;
    for (const name of fs.readdirSync(abs).sort()) {
      const p = path.join(abs, name);
      if (fs.statSync(p).isFile() && /\.(mjs|js|json)$/.test(name)) files.push(p);
    }
  }
  for (const p of files) {
    if (!fs.existsSync(p)) continue;
    h.update(rel(p, dir)).update("\0").update(fs.readFileSync(p)).update("\0");
  }
  return h.digest("hex");
}

function environmentInfo() {
  const firstLine = (cmd, args) => {
    if (!cmd) return null;
    const r = run(cmd, args, { timeout: 15000 });
    const text = (r.stdout || r.stderr || "").trim();
    return text ? text.split(/\r?\n/)[0].slice(0, 160) : null;
  };
  const chrome = chromePath();
  const ffmpeg = which("ffmpeg");
  const inkscape = which("inkscape") || (process.platform === "win32" ? "inkscape" : null);
  return {
    platform: process.platform,
    arch: process.arch,
    node: process.version,
    chrome: firstLine(chrome, ["--version"]),
    ffmpeg: firstLine(ffmpeg, ["-version"]),
    inkscape: firstLine(inkscape, ["--version"]),
    python: firstLine(pythonBin, ["--version"]),
  };
}

function environmentKey(env) {
  return [env.platform, env.arch, env.node, env.chrome, env.ffmpeg, env.inkscape, env.python].join("|");
}

function buildRoot(dir, label) {
  if (noBuild) return;
  const r = run(process.execPath, [path.join(dir, "scripts", "build.mjs")], { cwd: dir, timeout: 120000 });
  if (r.status !== 0) throw new Error(`build failed for ${label}: ${(r.stderr || r.stdout || "").slice(-800)}`);
}

function resolveBase(baseArg) {
  if (!baseArg) throw new Error("--base is required unless --freeze or --baseline is used");
  const asDir = path.resolve(baseArg);
  if (fs.existsSync(path.join(asDir, "package.json")) && fs.existsSync(path.join(asDir, "bin", "semagram.mjs"))) {
    buildRoot(asDir, "base directory");
    return { dir: asDir, ref: rel(asDir), commit: gitCommit(asDir), cleanup: () => {} };
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-gate-base-"));
  const wt = path.join(tmp, "base");
  const add = run("git", ["worktree", "add", "--detach", wt, baseArg], { cwd: root, timeout: 120000 });
  if (add.status !== 0) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw new Error(`cannot create base worktree for ${baseArg}: ${(add.stderr || add.stdout || "").slice(-800)}`);
  }
  try {
    buildRoot(wt, `base ${baseArg}`);
  } catch (e) {
    if (!keep) {
      run("git", ["worktree", "remove", "--force", wt], { cwd: root });
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    throw e;
  }
  return {
    dir: wt, ref: baseArg, commit: gitCommit(wt),
    cleanup: () => {
      if (keep) return;
      run("git", ["worktree", "remove", "--force", wt], { cwd: root });
      fs.rmSync(tmp, { recursive: true, force: true });
    },
  };
}

function gitCommit(dir) {
  const r = run("git", ["rev-parse", "--short", "HEAD"], { cwd: dir, timeout: 15000 });
  return r.status === 0 ? r.stdout.trim() : null;
}

// ---------------------------------------------------------------------------
// Replica fidelity: render benchmark candidates with both engines and compare
// against the same reference image (full-res original when present, otherwise
// the committed gallery thumbnail). A/B on one runner cancels environment drift.
// ---------------------------------------------------------------------------

function ssimChannel(a, b, W, H, win = 7) {
  const C1 = 0.01 * 0.01, C2 = 0.03 * 0.03;
  const stride = W + 1;
  const ia = new Float64Array(stride * (H + 1));
  const ib = new Float64Array(stride * (H + 1));
  const ia2 = new Float64Array(stride * (H + 1));
  const ib2 = new Float64Array(stride * (H + 1));
  const iab = new Float64Array(stride * (H + 1));
  for (let y = 0; y < H; y++) {
    let ra = 0, rb = 0, ra2 = 0, rb2 = 0, rab = 0;
    for (let x = 0; x < W; x++) {
      const p = y * W + x, va = a[p], vb = b[p];
      ra += va; rb += vb; ra2 += va * va; rb2 += vb * vb; rab += va * vb;
      const q = (y + 1) * stride + (x + 1);
      ia[q] = ia[q - stride] + ra;
      ib[q] = ib[q - stride] + rb;
      ia2[q] = ia2[q - stride] + ra2;
      ib2[q] = ib2[q - stride] + rb2;
      iab[q] = iab[q - stride] + rab;
    }
  }
  const n = win * win;
  let sum = 0, count = 0;
  for (let y = 0; y <= H - win; y++) {
    for (let x = 0; x <= W - win; x++) {
      const q00 = y * stride + x, q01 = y * stride + x + win;
      const q10 = (y + win) * stride + x, q11 = (y + win) * stride + x + win;
      const sa = ia[q11] - ia[q01] - ia[q10] + ia[q00];
      const sb = ib[q11] - ib[q01] - ib[q10] + ib[q00];
      const sa2 = ia2[q11] - ia2[q01] - ia2[q10] + ia2[q00];
      const sb2 = ib2[q11] - ib2[q01] - ib2[q10] + ib2[q00];
      const sab = iab[q11] - iab[q01] - iab[q10] + iab[q00];
      const ma = sa / n, mb = sb / n;
      const va = sa2 / n - ma * ma, vb = sb2 / n - mb * mb, cov = sab / n - ma * mb;
      const num = (2 * ma * mb + C1) * (2 * cov + C2);
      const den = (ma * ma + mb * mb + C1) * (va + vb + C2);
      sum += num / den;
      count++;
    }
  }
  return count ? sum / count : 1;
}

export function computePixelMetrics(A, B, W, H) {
  let sumAbs = 0, inkRef = 0, inkCand = 0, inkInter = 0, diffInk = 0;
  let fgRef = 0, fgCand = 0, fgInter = 0;
  const tiles = Array.from({ length: 12 }, () => ({ sum: 0, n: 0, mismatch: 0 }));
  const chA = [new Float32Array(W * H), new Float32Array(W * H), new Float32Array(W * H)];
  const chB = [new Float32Array(W * H), new Float32Array(W * H), new Float32Array(W * H)];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const ar = A[i + 3] < 128 ? 255 : A[i], ag = A[i + 3] < 128 ? 255 : A[i + 1], ab = A[i + 3] < 128 ? 255 : A[i + 2];
      const br = B[i + 3] < 128 ? 255 : B[i], bg = B[i + 3] < 128 ? 255 : B[i + 1], bb = B[i + 3] < 128 ? 255 : B[i + 2];
      const d = (Math.abs(ar - br) + Math.abs(ag - bg) + Math.abs(ab - bb)) / 3;
      sumAbs += d;
      const la = 0.299 * ar + 0.587 * ag + 0.114 * ab;
      const lb = 0.299 * br + 0.587 * bg + 0.114 * bb;
      const ia = la < 215, ib = lb < 215;
      const tile = tiles[Math.floor(y * 3 / H) * 4 + Math.floor(x * 4 / W)];
      tile.sum += d; tile.n++;
      if (ia !== ib) tile.mismatch++;
      if (ia) inkRef++;
      if (ib) inkCand++;
      if (ia && ib) inkInter++;
      if (ia !== ib) diffInk++;
      const fa = Math.min(ar, ag, ab) < 0.92 * 255, fb = Math.min(br, bg, bb) < 0.92 * 255;
      if (fa) fgRef++;
      if (fb) fgCand++;
      if (fa && fb) fgInter++;
      const p = y * W + x;
      chA[0][p] = ar / 255; chA[1][p] = ag / 255; chA[2][p] = ab / 255;
      chB[0][p] = br / 255; chB[1][p] = bg / 255; chB[2][p] = bb / 255;
    }
  }
  const meanAbs = sumAbs / (W * H);
  const union = inkRef + inkCand - inkInter;
  const inkIoU = union ? inkInter / union : 1;
  const fgUnion = fgRef + fgCand - fgInter;
  const foregroundIoU = fgUnion ? fgInter / fgUnion : 1;
  const ssim = (ssimChannel(chA[0], chB[0], W, H) + ssimChannel(chA[1], chB[1], W, H) + ssimChannel(chA[2], chB[2], W, H)) / 3;
  const worstTileMean = Math.max(...tiles.map(t => t.sum / Math.max(1, t.n)));
  return {
    meanAbs: round(meanAbs, 4),
    inkIoU: round(inkIoU, 5),
    ssim: round(ssim, 6),
    mae: round(meanAbs / 255, 6),
    foregroundIoU: round(foregroundIoU, 5),
    diffInkPixels: diffInk,
    worstTileMean: round(worstTileMean, 3),
    gate: meanAbs <= 14 && inkIoU >= 0.45,
  };
}

function svgSize(svgText) {
  const head = svgText.slice(0, 2000);
  const attr = /<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/.exec(head);
  if (attr) return { w: Math.max(1, Math.round(Number(attr[1]))), h: Math.max(1, Math.round(Number(attr[2]))) };
  const box = /viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"/.exec(head);
  if (box) return { w: Math.max(1, Math.round(Number(box[1]))), h: Math.max(1, Math.round(Number(box[2]))) };
  return { w: 1200, h: 800 };
}

function compileCandidate(armDir, candidateFile, outSvg) {
  ensureDir(path.dirname(outSvg));
  const r = run(process.execPath, [path.join(armDir, "bin", "scene.mjs"), candidateFile, "-o", outSvg], { cwd: armDir, timeout: 180000 });
  if (r.status !== 0 || !fs.existsSync(outSvg)) {
    return { error: (r.stderr || r.stdout || "scene compile failed").trim().split(/\r?\n/).slice(-2).join(" ").slice(0, 240) };
  }
  const text = fs.readFileSync(outSvg, "utf8");
  return { svg: outSvg, text, bytes: Buffer.byteLength(text), size: svgSize(text) };
}

function renderSvg(chrome, svg, png, size) {
  ensureDir(path.dirname(png));
  fs.rmSync(png, { force: true });
  const r = run(chrome, [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    "--force-device-scale-factor=1", `--window-size=${size.w},${size.h}`,
    `--screenshot=${png}`, pathToFileURL(svg).href,
  ], { timeout: 120000 });
  if (r.status !== 0 || !fs.existsSync(png)) return { error: `Chrome render failed: ${(r.stderr || r.stdout || "").slice(0, 200)}` };
  return { png };
}

function referenceFor(id, headRoot, baseRoot, mode) {
  const originalsDir = path.join(headRoot, "benchmark", "originals");
  const manifestFile = path.join(originalsDir, "manifest.json");
  let original = null;
  if (mode !== "thumbnails" && fs.existsSync(manifestFile)) {
    try {
      const entry = (readJson(manifestFile).cases || []).find(c => c.id === id);
      if (entry?.image_file) {
        const p = path.join(originalsDir, entry.image_file);
        if (fs.existsSync(p)) original = p;
      }
    } catch {}
  }
  if (original) return { kind: "original", path: original };
  if (mode === "originals") return null;
  for (const base of [headRoot, baseRoot]) {
    if (!base) continue;
    const p = path.join(base, "docs", "gallery", `${id}.webp`);
    if (fs.existsSync(p)) return { kind: "thumbnail", path: p };
  }
  return null;
}

function candidateIds(dir) {
  const d = path.join(dir, "benchmark", "candidates");
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(f => f.endsWith(".scene.json")).map(f => f.replace(/\.scene\.json$/, "")).sort();
}

function measureReplica({ baseDir, headRoot, workDir, chrome, ffmpeg }) {
  const headOnly = !baseDir;
  const baseIds = baseDir ? candidateIds(baseDir) : [];
  const headIds = candidateIds(headRoot);
  let ids = [...new Set([...baseIds, ...headIds])].sort();
  if (caseFilter) ids = ids.filter(id => caseFilter.includes(id));
  const rows = [];
  const skipped = [];
  for (const id of ids) {
    const baseCand = baseDir ? path.join(baseDir, "benchmark", "candidates", `${id}.scene.json`) : null;
    const headCand = path.join(headRoot, "benchmark", "candidates", `${id}.scene.json`);
    const hasBase = !!baseCand && fs.existsSync(baseCand);
    const hasHead = fs.existsSync(headCand);
    if (!hasHead) {
      if (hasBase) rows.push({ id, error: "candidate removed in head" });
      else skipped.push({ id, reason: "no candidate" });
      continue;
    }
    const ref = referenceFor(id, headRoot, baseDir, refsMode);
    if (!ref) { skipped.push({ id, reason: "no reference image" }); continue; }
    const refDigest = sha256(fs.readFileSync(ref.path));
    let baseRefDigest = null;
    if (baseDir && hasBase) {
      const baseRef = referenceFor(id, baseDir, baseDir, ref.kind === "original" ? "originals" : "thumbnails");
      if (baseRef && baseRef.kind === ref.kind) baseRefDigest = sha256(fs.readFileSync(baseRef.path));
    }
    const baseBytes = hasBase ? fs.readFileSync(baseCand) : null;
    const headBytes = fs.readFileSync(headCand);
    const candidateChanged = !!baseBytes && !baseBytes.equals(headBytes);
    const row = {
      id,
      reference: { kind: ref.kind, path: rel(ref.path, headRoot), sha256: refDigest },
      referenceChanged: !!baseRefDigest && baseRefDigest !== refDigest,
      candidateChanged,
      identicalSvg: false,
    };
    if (headOnly || !hasBase) {
      // Freeze/baseline mode or a new candidate: measure head only.
      const svg = path.join(workDir, "head", `${id}.svg`);
      const png = path.join(workDir, "head", `${id}.png`);
      const comp = compileCandidate(headRoot, headCand, svg);
      if (comp.error) { row.error = comp.error; rows.push(row); continue; }
      const shot = renderSvg(chrome, svg, png, comp.size);
      if (shot.error) { row.error = shot.error; rows.push(row); continue; }
      try {
        const pair = fitPair({ refFile: ref.path, candFile: png });
        const metrics = computePixelMetrics(pair.A, pair.B, pair.W, pair.H);
        row.B = metrics;
        if (headOnly) { row.A = metrics; row.identicalSvg = true; }
        else row.added = true;
      } catch (e) { row.error = String(e.message || e); }
      rows.push(row);
      continue;
    }
    // Base arm: base candidate with base engine.
    const baseSvg = path.join(workDir, "base", `${id}.svg`);
    const basePng = path.join(workDir, "base", `${id}.png`);
    const baseComp = compileCandidate(baseDir, baseCand, baseSvg);
    if (baseComp.error) {
      row.baseError = baseComp.error;
      const headSvg = path.join(workDir, "head", `${id}.svg`);
      const headComp = compileCandidate(headRoot, headCand, headSvg);
      if (headComp.error) row.error = headComp.error;
      else row.note = "base failed; head compiles";
      rows.push(row);
      continue;
    }
    // Head arm: head candidate with head engine.
    const headSvg = path.join(workDir, "head", `${id}.svg`);
    const headPng = path.join(workDir, "head", `${id}.png`);
    const headComp = compileCandidate(headRoot, headCand, headSvg);
    if (headComp.error) { row.error = headComp.error; rows.push(row); continue; }
    const identical = !candidateChanged && baseComp.text === headComp.text;
    row.identicalSvg = identical;
    try {
      if (identical) {
        const shot = renderSvg(chrome, headSvg, headPng, headComp.size);
        if (shot.error) { row.error = shot.error; rows.push(row); continue; }
        const pair = fitPair({ refFile: ref.path, candFile: headPng });
        const metrics = computePixelMetrics(pair.A, pair.B, pair.W, pair.H);
        row.A = metrics;
        row.B = metrics;
      } else {
        const baseShot = renderSvg(chrome, baseSvg, basePng, baseComp.size);
        if (baseShot.error) { row.baseError = baseShot.error; rows.push(row); continue; }
        const headShot = renderSvg(chrome, headSvg, headPng, headComp.size);
        if (headShot.error) { row.error = headShot.error; rows.push(row); continue; }
        const pairA = fitPair({ refFile: ref.path, candFile: basePng });
        row.A = computePixelMetrics(pairA.A, pairA.B, pairA.W, pairA.H);
        const pairB = fitPair({ refFile: ref.path, candFile: headPng });
        row.B = computePixelMetrics(pairB.A, pairB.B, pairB.W, pairB.H);
        if (candidateChanged) {
          const engineSvg = path.join(workDir, "head-engine-only", `${id}.svg`);
          const enginePng = path.join(workDir, "head-engine-only", `${id}.png`);
          const engineComp = compileCandidate(headRoot, baseCand, engineSvg);
          if (!engineComp.error) {
            const engineShot = renderSvg(chrome, engineSvg, enginePng, engineComp.size);
            if (!engineShot.error) {
              const pairE = fitPair({ refFile: ref.path, candFile: enginePng });
              row.engineOnly = computePixelMetrics(pairE.A, pairE.B, pairE.W, pairE.H);
            }
          }
        }
      }
      if (row.A && row.B) {
        row.delta = {
          meanAbs: round(row.B.meanAbs - row.A.meanAbs, 4),
          inkIoU: round(row.B.inkIoU - row.A.inkIoU, 5),
          ssim: round(row.B.ssim - row.A.ssim, 6),
          mae: round(row.B.mae - row.A.mae, 6),
          foregroundIoU: round(row.B.foregroundIoU - row.A.foregroundIoU, 5),
          diffInkPixels: row.B.diffInkPixels - row.A.diffInkPixels,
          worstTileMean: round(row.B.worstTileMean - row.A.worstTileMean, 3),
        };
      }
    } catch (e) {
      row.error = String(e.message || e);
    }
    rows.push(row);
  }
  const measured = rows.filter(r => r.A && r.B);
  const summary = {
    cases: rows.length,
    measured: measured.length,
    skipped: skipped.length,
    added: rows.filter(r => r.added).length,
    errors: rows.filter(r => r.error).length,
    meanAbs: { A: round(mean(measured.map(r => r.A.meanAbs)), 4), B: round(mean(measured.map(r => r.B.meanAbs)), 4) },
    inkIoU: { A: round(mean(measured.map(r => r.A.inkIoU)), 5), B: round(mean(measured.map(r => r.B.inkIoU)), 5) },
    ssim: { A: round(mean(measured.map(r => r.A.ssim)), 6), B: round(mean(measured.map(r => r.B.ssim)), 6) },
    mae: { A: round(mean(measured.map(r => r.A.mae)), 6), B: round(mean(measured.map(r => r.B.mae)), 6) },
    foregroundIoU: { A: round(mean(measured.map(r => r.A.foregroundIoU)), 5), B: round(mean(measured.map(r => r.B.foregroundIoU)), 5) },
    gatePass: { A: measured.filter(r => r.A.gate).length, B: measured.filter(r => r.B.gate).length },
    improved: measured.filter(r => r.delta && r.delta.meanAbs < -0.01).length,
    regressed: measured.filter(r => r.delta && r.delta.meanAbs > 0.01).length,
    identicalSvg: measured.filter(r => r.identicalSvg).length,
  };
  return { rows, skipped, summary };
}

export function compareReplica(baseCases, headCases, tol = tolerances.replica, prefix = "") {
  const findings = [];
  const warnings = [];
  const soft = tol.soft || DEFAULT_TOLERANCES.replica.soft;
  const add = (message, finding = {}) => findings.push({ kind: "replica", hard: false, message, ...finding });
  const baseMap = new Map(baseCases.map(c => [c.id, c]));
  const headMap = new Map(headCases.map(c => [c.id, c]));
  for (const [id, a] of baseMap) {
    const b = headMap.get(id);
    if (!b) { add(`${prefix}replica ${id}: missing in head`, { code: "missing", caseId: id, hard: true }); continue; }
    if (b.error) { add(`${prefix}replica ${id}: head failed: ${b.error}`, { code: "failed", caseId: id, hard: true }); continue; }
    if (!a || !b) continue;
    if (a.gate && !b.gate) add(`${prefix}replica ${id}: gate pass lost (meanAbs ${a.meanAbs} -> ${b.meanAbs}, inkIoU ${a.inkIoU} -> ${b.inkIoU})`, { code: "gate", caseId: id, hard: true });
    const meanAbsDelta = b.meanAbs - a.meanAbs;
    if (meanAbsDelta > tol.caseMeanAbs) add(`${prefix}replica ${id}: meanAbs ${a.meanAbs} -> ${b.meanAbs} (+${round(meanAbsDelta, 4)} > ${tol.caseMeanAbs})`, { code: "meanAbs", caseId: id, metric: "meanAbs", base: a.meanAbs, head: b.meanAbs, delta: round(meanAbsDelta, 4), hard: meanAbsDelta > soft.caseMeanAbs });
    const inkDelta = b.inkIoU - a.inkIoU;
    if (inkDelta < -tol.caseInkIoU) add(`${prefix}replica ${id}: inkIoU ${a.inkIoU} -> ${b.inkIoU} (${round(inkDelta, 5)} < -${tol.caseInkIoU})`, { code: "inkIoU", caseId: id, metric: "inkIoU", base: a.inkIoU, head: b.inkIoU, delta: round(inkDelta, 5), hard: inkDelta < -soft.caseInkIoU });
    const ssimDelta = b.ssim - a.ssim;
    if (ssimDelta < -tol.caseSsim) add(`${prefix}replica ${id}: SSIM ${a.ssim} -> ${b.ssim} (${round(ssimDelta, 6)} < -${tol.caseSsim})`, { code: "ssim", caseId: id, metric: "ssim", base: a.ssim, head: b.ssim, delta: round(ssimDelta, 6), hard: ssimDelta < -soft.caseSsim });
    const maeDelta = b.mae - a.mae;
    if (maeDelta > tol.caseMae) add(`${prefix}replica ${id}: MAE ${a.mae} -> ${b.mae} (+${round(maeDelta, 6)} > ${tol.caseMae})`, { code: "mae", caseId: id, metric: "mae", base: a.mae, head: b.mae, delta: round(maeDelta, 6), hard: maeDelta > soft.caseMae });
    const fgDelta = b.foregroundIoU - a.foregroundIoU;
    if (fgDelta < -tol.caseFgIoU) add(`${prefix}replica ${id}: foreground IoU ${a.foregroundIoU} -> ${b.foregroundIoU} (${round(fgDelta, 5)} < -${tol.caseFgIoU})`, { code: "foregroundIoU", caseId: id, metric: "foregroundIoU", base: a.foregroundIoU, head: b.foregroundIoU, delta: round(fgDelta, 5), hard: fgDelta < -soft.caseFgIoU });
    if (b.diffInkPixels > a.diffInkPixels * (1 + tol.diffInkRel) + tol.diffInkAbs) add(`${prefix}replica ${id}: diff ink ${a.diffInkPixels} -> ${b.diffInkPixels} (+${Math.round(tol.diffInkRel * 100)}%)`, { code: "diffInk", caseId: id, metric: "diffInkPixels", base: a.diffInkPixels, head: b.diffInkPixels, delta: b.diffInkPixels - a.diffInkPixels, hard: b.diffInkPixels > a.diffInkPixels * (1 + soft.diffInkRel) + soft.diffInkAbs });
    const tileDelta = b.worstTileMean - a.worstTileMean;
    if (tileDelta > tol.tileMean) add(`${prefix}replica ${id}: worst tile mean ${a.worstTileMean} -> ${b.worstTileMean} (+${round(tileDelta, 3)} > ${tol.tileMean})`, { code: "worstTile", caseId: id, metric: "worstTileMean", base: a.worstTileMean, head: b.worstTileMean, delta: round(tileDelta, 3), hard: tileDelta > soft.tileMean });
  }
  for (const id of headMap.keys()) if (!baseMap.has(id)) warnings.push(`${prefix}replica ${id}: new case (not in base)`);
  const agg = (key) => {
    const av = mean([...baseMap.values()].map(c => c[key]).filter(Number.isFinite));
    const bv = mean([...headMap.values()].map(c => c[key]).filter(Number.isFinite));
    return { A: round(av, 6), B: round(bv, 6), delta: round(bv - av, 6) };
  };
  const aggMeanAbs = agg("meanAbs"), aggInkIoU = agg("inkIoU"), aggSsim = agg("ssim"), aggMae = agg("mae"), aggFg = agg("foregroundIoU");
  const aggMeanAbsSoft = Math.max(soft.aggMeanAbs, soft.aggMeanAbsRel * Math.abs(aggMeanAbs.A));
  if (aggMeanAbs.delta > tol.aggMeanAbs) add(`${prefix}replica aggregate: meanAbs ${aggMeanAbs.A} -> ${aggMeanAbs.B} (+${aggMeanAbs.delta} > ${tol.aggMeanAbs})`, { code: "aggMeanAbs", metric: "meanAbs", base: aggMeanAbs.A, head: aggMeanAbs.B, delta: aggMeanAbs.delta, hard: aggMeanAbs.delta > aggMeanAbsSoft });
  if (aggInkIoU.delta < -tol.aggInkIoU) add(`${prefix}replica aggregate: inkIoU ${aggInkIoU.A} -> ${aggInkIoU.B} (${aggInkIoU.delta} < -${tol.aggInkIoU})`, { code: "aggInkIoU", metric: "inkIoU", base: aggInkIoU.A, head: aggInkIoU.B, delta: aggInkIoU.delta, hard: aggInkIoU.delta < -soft.aggInkIoU });
  if (aggSsim.delta < -tol.aggSsim) add(`${prefix}replica aggregate: SSIM ${aggSsim.A} -> ${aggSsim.B} (${aggSsim.delta} < -${tol.aggSsim})`, { code: "aggSsim", metric: "ssim", base: aggSsim.A, head: aggSsim.B, delta: aggSsim.delta, hard: aggSsim.delta < -soft.aggSsim });
  if (aggMae.delta > tol.aggMae) add(`${prefix}replica aggregate: MAE ${aggMae.A} -> ${aggMae.B} (+${aggMae.delta} > ${tol.aggMae})`, { code: "aggMae", metric: "mae", base: aggMae.A, head: aggMae.B, delta: aggMae.delta, hard: aggMae.delta > soft.aggMae });
  if (aggFg.delta < -tol.aggFgIoU) add(`${prefix}replica aggregate: foreground IoU ${aggFg.A} -> ${aggFg.B} (${aggFg.delta} < -${tol.aggFgIoU})`, { code: "aggForegroundIoU", metric: "foregroundIoU", base: aggFg.A, head: aggFg.B, delta: aggFg.delta, hard: aggFg.delta < -soft.aggFgIoU });
  const basePass = [...baseMap.values()].filter(c => c.gate).length;
  const headPass = [...headMap.values()].filter(c => c.gate).length;
  if (headPass < basePass) add(`${prefix}replica aggregate: gate pass ${basePass} -> ${headPass}`, { code: "gatePass", metric: "gatePass", base: basePass, head: headPass, delta: headPass - basePass, hard: true });
  if (headMap.size < baseMap.size) add(`${prefix}replica aggregate: measured cases ${baseMap.size} -> ${headMap.size}`, { code: "measuredCases", metric: "measuredCases", base: baseMap.size, head: headMap.size, delta: headMap.size - baseMap.size, hard: true });
  let improved = 0, regressed = 0;
  for (const [id, b] of headMap) {
    const a = baseMap.get(id);
    if (!a) continue;
    if (b.meanAbs < a.meanAbs - 0.01) improved++;
    if (b.meanAbs > a.meanAbs + 0.01) regressed++;
  }
  return {
    blockers: findings.map(f => f.message), warnings, findings,
    summary: {
      cases: baseMap.size,
      measured: headMap.size,
      meanAbs: aggMeanAbs, inkIoU: aggInkIoU, ssim: aggSsim, mae: aggMae, foregroundIoU: aggFg,
      gatePass: { A: basePass, B: headPass },
      improved, regressed,
    },
  };
}

// Candidate files changed in the PR are reported in their own section. The engine-only arm
// (base candidate + head engine) is the engine verdict; the end-to-end arm (head candidate +
// head engine) documents what the candidate change did to fidelity. It never blocks by itself:
// a candidate that fails to compile/render or is removed still blocks through the engine-only
// arm, and the PR description must justify the change.
export function candidateChangeReport(changed, tol = tolerances.replica) {
  const e2e = compareReplica(
    changed.map(r => ({ id: r.id, ...r.A })),
    changed.map(r => ({ id: r.id, ...r.B })),
    tol,
    "end-to-end: ",
  );
  return {
    cases: changed.length,
    rows: changed.map(r => ({ id: r.id, base: r.A, head: r.B, delta: r.delta })),
    findings: e2e.findings.map(f => f.message),
  };
}

// ---------------------------------------------------------------------------
// Efficiency: compile time, native PPTX export time, output bytes and object counts.
// Base and head are measured interleaved in the same process to cancel CPU drift.
// ---------------------------------------------------------------------------

function timeMs(fn) {
  const t0 = process.hrtime.bigint();
  const out = fn();
  return { ms: Number(process.hrtime.bigint() - t0) / 1e6, out };
}

async function timeMsAsync(fn) {
  const t0 = process.hrtime.bigint();
  const out = await fn();
  return { ms: Number(process.hrtime.bigint() - t0) / 1e6, out };
}

function listExamples(dir) {
  const d = path.join(dir, "examples");
  if (!fs.existsSync(d)) return { dsl: [], scene: [] };
  const files = fs.readdirSync(d).filter(f => fs.statSync(path.join(d, f)).isFile()).sort();
  return {
    dsl: files.filter(f => f.endsWith(".sema")),
    scene: files.filter(f => f.endsWith(".scene.json")),
  };
}

async function measureEfficiency({ baseDir, headRoot, workDir }) {
  const materialDir = baseDir || headRoot;
  const { dsl, scene } = listExamples(materialDir);
  const baseEngine = baseDir ? loadEngine(path.join(baseDir, "semagram.html")) : null;
  const headEngine = loadEngine(path.join(headRoot, "semagram.html"));
  const baseScene = baseDir ? await import(pathToFileURL(path.join(baseDir, "src", "core", "scene.mjs")).href) : null;
  const headScene = await import(pathToFileURL(path.join(headRoot, "src", "core", "scene.mjs")).href);
  const rows = [];
  const pptxOpts = { theme: "original", font: "arial" };
  const pptxDir = ensureDir(path.join(workDir, "pptx"));
  const measurePptx = async (engine, src, tag) => {
    const res = await engine.exportNativePptx(src, pptxOpts);
    const buf = Buffer.from(await res.bytes.arrayBuffer());
    const file = path.join(pptxDir, `${tag}.pptx`);
    fs.writeFileSync(file, buf);
    const audit = auditPptx({ file, font: "arial" });
    return { bytes: buf.length, shapes: audit.shapes, equations: audit.equations, pictures: audit.pictures, issues: audit.problems.length, valid: audit.valid };
  };
  for (const file of dsl) {
    const src = fs.readFileSync(path.join(materialDir, "examples", file), "utf8");
    const id = file.replace(/\.sema$/, "");
    const row = { id, kind: "dsl" };
    try {
      if (baseEngine) baseEngine.compile(src);
      headEngine.compile(src);
      const baseTimes = [], headTimes = [];
      let baseOut = null, headOut = null;
      for (let i = 0; i < runs; i++) {
        if (i % 2 === 0) {
          const a = timeMs(() => baseEngine ? baseEngine.compile(src) : headEngine.compile(src));
          const b = timeMs(() => headEngine.compile(src));
          if (baseEngine) { baseTimes.push(a.ms); baseOut = a.out; } else { baseOut = a.out; }
          headTimes.push(b.ms); headOut = b.out;
        } else {
          const b = timeMs(() => headEngine.compile(src));
          const a = timeMs(() => baseEngine ? baseEngine.compile(src) : headEngine.compile(src));
          headTimes.push(b.ms); headOut = b.out;
          if (baseEngine) { baseTimes.push(a.ms); baseOut = a.out; } else { baseOut = a.out; }
        }
      }
      const metrics = out => ({
        compileMs: round(median(baseTimes), 3),
        svgBytes: Buffer.byteLength(out.svg),
        nodes: out.doc.items.length,
        edges: out.doc.edges?.length || 0,
        errors: out.errors.length,
        lintWarnings: out.lintWarnings?.length || 0,
      });
      row.A = metrics(baseOut);
      row.B = metrics(headOut);
      if (baseEngine) row.A.compileMs = round(median(baseTimes), 3);
      row.B.compileMs = round(median(headTimes), 3);
      // Native PPTX export timing + audit.
      try {
        if (baseEngine) await measurePptx(baseEngine, src, `${id}-base-warm`);
        await measurePptx(headEngine, src, `${id}-head-warm`);
        const basePptxTimes = [], headPptxTimes = [];
        let basePptx = null, headPptx = null;
        for (let i = 0; i < pptxRuns; i++) {
          if (i % 2 === 0) {
            if (baseEngine) { const a = await timeMsAsync(() => measurePptx(baseEngine, src, `${id}-base-${i}`)); basePptxTimes.push(a.ms); basePptx = a.out; }
            const b = await timeMsAsync(() => measurePptx(headEngine, src, `${id}-head-${i}`)); headPptxTimes.push(b.ms); headPptx = b.out;
          } else {
            const b = await timeMsAsync(() => measurePptx(headEngine, src, `${id}-head-${i}`)); headPptxTimes.push(b.ms); headPptx = b.out;
            if (baseEngine) { const a = await timeMsAsync(() => measurePptx(baseEngine, src, `${id}-base-${i}`)); basePptxTimes.push(a.ms); basePptx = a.out; }
          }
        }
        if (baseEngine) row.A = { ...row.A, pptxMs: round(median(basePptxTimes), 3), pptxBytes: basePptx.bytes, pptxShapes: basePptx.shapes, pptxEquations: basePptx.equations, pptxPictures: basePptx.pictures, pptxIssues: basePptx.issues, pptxValid: basePptx.valid };
        row.B = { ...row.B, pptxMs: round(median(headPptxTimes), 3), pptxBytes: headPptx.bytes, pptxShapes: headPptx.shapes, pptxEquations: headPptx.equations, pptxPictures: headPptx.pictures, pptxIssues: headPptx.issues, pptxValid: headPptx.valid };
        if (!baseEngine) row.A = { ...row.B };
      } catch (e) {
        row.pptxError = String(e.message || e).slice(0, 240);
      }
    } catch (e) {
      row.error = String(e.message || e).slice(0, 240);
    }
    rows.push(row);
  }
  for (const file of scene) {
    const raw = fs.readFileSync(path.join(materialDir, "examples", file), "utf8");
    const id = file.replace(/\.scene\.json$/, "");
    const row = { id, kind: "scene" };
    try {
      const baseObj = baseDir ? JSON.parse(raw) : null;
      const headObj = JSON.parse(raw);
      if (baseScene) baseScene.compileScene(structuredClone(baseObj), { audit: false });
      headScene.compileScene(structuredClone(headObj), { audit: false });
      const baseTimes = [], headTimes = [];
      let baseOut = null, headOut = null;
      for (let i = 0; i < runs; i++) {
        if (i % 2 === 0) {
          const a = timeMs(() => baseScene ? baseScene.compileScene(structuredClone(baseObj), { audit: false }) : headScene.compileScene(structuredClone(headObj), { audit: false }));
          const b = timeMs(() => headScene.compileScene(structuredClone(headObj), { audit: false }));
          if (baseScene) { baseTimes.push(a.ms); baseOut = a.out; } else { baseOut = a.out; }
          headTimes.push(b.ms); headOut = b.out;
        } else {
          const b = timeMs(() => headScene.compileScene(structuredClone(headObj), { audit: false }));
          const a = timeMs(() => baseScene ? baseScene.compileScene(structuredClone(baseObj), { audit: false }) : headScene.compileScene(structuredClone(headObj), { audit: false }));
          headTimes.push(b.ms); headOut = b.out;
          if (baseScene) { baseTimes.push(a.ms); baseOut = a.out; } else { baseOut = a.out; }
        }
      }
      const metrics = (out, ms) => ({
        compileMs: round(ms, 3),
        svgBytes: Buffer.byteLength(out.svg),
        nodes: out.counts?.nodes || 0,
        edges: out.counts?.edges || 0,
        images: out.counts?.images || 0,
        errors: (out.diagnostics || []).filter(d => d.severity === "error").length,
        lintWarnings: (out.diagnostics || []).filter(d => d.severity !== "error").length,
      });
      row.A = metrics(baseOut, baseScene ? median(baseTimes) : median(headTimes));
      row.B = metrics(headOut, median(headTimes));
    } catch (e) {
      row.error = String(e.message || e).slice(0, 240);
    }
    rows.push(row);
  }
  const sum = (side, key) => rows.reduce((s, r) => s + (r[side]?.[key] || 0), 0);
  const summary = {
    cases: rows.length,
    compileMs: { A: round(sum("A", "compileMs"), 3), B: round(sum("B", "compileMs"), 3) },
    svgBytes: { A: sum("A", "svgBytes"), B: sum("B", "svgBytes") },
    nodes: { A: sum("A", "nodes"), B: sum("B", "nodes") },
    edges: { A: sum("A", "edges"), B: sum("B", "edges") },
    errors: { A: sum("A", "errors"), B: sum("B", "errors") },
    lintWarnings: { A: sum("A", "lintWarnings"), B: sum("B", "lintWarnings") },
    pptxMs: { A: round(sum("A", "pptxMs"), 3), B: round(sum("B", "pptxMs"), 3) },
    pptxBytes: { A: sum("A", "pptxBytes"), B: sum("B", "pptxBytes") },
    pptxShapes: { A: sum("A", "pptxShapes"), B: sum("B", "pptxShapes") },
    pptxEquations: { A: sum("A", "pptxEquations"), B: sum("B", "pptxEquations") },
    pptxPictures: { A: sum("A", "pptxPictures"), B: sum("B", "pptxPictures") },
    pptxIssues: { A: sum("A", "pptxIssues"), B: sum("B", "pptxIssues") },
    pptxValid: { A: sum("A", "pptxValid"), B: sum("B", "pptxValid") },
  };
  return { rows, summary };
}

export function compareEfficiency(baseRows, headRows, baseAgg, headAgg, tol = tolerances.efficiency, { skipTiming = false, prefix = "" } = {}) {
  const findings = [];
  const warnings = [];
  const soft = tol.soft || DEFAULT_TOLERANCES.efficiency.soft;
  const add = (message, finding = {}) => findings.push({ kind: "efficiency", hard: false, message, ...finding });
  const baseMap = new Map(baseRows.map(r => [r.id, r]));
  const headMap = new Map(headRows.map(r => [r.id, r]));
  for (const [id, a] of baseMap) {
    const b = headMap.get(id);
    if (!b) { add(`${prefix}efficiency ${id}: missing in head`, { code: "missing", caseId: id, hard: true }); continue; }
    if (b.error) { add(`${prefix}efficiency ${id}: head failed: ${b.error}`, { code: "failed", caseId: id, hard: true }); continue; }
    if (a.error) { warnings.push(`${prefix}efficiency ${id}: base failed; head compiles`); continue; }
    if (!skipTiming && a.compileMs > 0 && b.compileMs > a.compileMs * (1 + tol.caseCompileRel) + tol.caseCompileAbsMs) {
      add(`${prefix}efficiency ${id}: compile ${a.compileMs}ms -> ${b.compileMs}ms`, { code: "compileMs", caseId: id, metric: "compileMs", base: a.compileMs, head: b.compileMs, delta: round(b.compileMs - a.compileMs, 3), hard: b.compileMs > a.compileMs * (1 + soft.caseCompileRel) + soft.caseCompileAbsMs });
    }
    if (a.svgBytes > 0 && b.svgBytes > a.svgBytes * (1 + tol.svgBytesRel)) add(`${prefix}efficiency ${id}: SVG bytes ${a.svgBytes} -> ${b.svgBytes}`, { code: "svgBytes", caseId: id, metric: "svgBytes", base: a.svgBytes, head: b.svgBytes, delta: b.svgBytes - a.svgBytes, hard: b.svgBytes > a.svgBytes * (1 + soft.svgBytesRel) });
    if (b.errors > a.errors) add(`${prefix}efficiency ${id}: compile errors ${a.errors} -> ${b.errors}`, { code: "errors", caseId: id, metric: "errors", base: a.errors, head: b.errors, delta: b.errors - a.errors, hard: true });
    if (b.lintWarnings > a.lintWarnings) add(`${prefix}efficiency ${id}: lint warnings ${a.lintWarnings} -> ${b.lintWarnings}`, { code: "lintWarnings", caseId: id, metric: "lintWarnings", base: a.lintWarnings, head: b.lintWarnings, delta: b.lintWarnings - a.lintWarnings, hard: true });
    if (a.pptxMs !== undefined && b.pptxMs !== undefined) {
      if (!skipTiming && a.pptxMs > 0 && b.pptxMs > a.pptxMs * (1 + tol.casePptxRel) + tol.casePptxAbsMs) add(`${prefix}efficiency ${id}: PPTX export ${a.pptxMs}ms -> ${b.pptxMs}ms`, { code: "pptxMs", caseId: id, metric: "pptxMs", base: a.pptxMs, head: b.pptxMs, delta: round(b.pptxMs - a.pptxMs, 3), hard: b.pptxMs > a.pptxMs * (1 + soft.casePptxRel) + soft.casePptxAbsMs });
      if (a.pptxBytes > 0 && b.pptxBytes > a.pptxBytes * (1 + tol.pptxBytesRel)) add(`${prefix}efficiency ${id}: PPTX bytes ${a.pptxBytes} -> ${b.pptxBytes}`, { code: "pptxBytes", caseId: id, metric: "pptxBytes", base: a.pptxBytes, head: b.pptxBytes, delta: b.pptxBytes - a.pptxBytes, hard: b.pptxBytes > a.pptxBytes * (1 + soft.pptxBytesRel) });
      if (b.pptxIssues > a.pptxIssues) add(`${prefix}efficiency ${id}: PPTX issues ${a.pptxIssues} -> ${b.pptxIssues}`, { code: "pptxIssues", caseId: id, metric: "pptxIssues", base: a.pptxIssues, head: b.pptxIssues, delta: b.pptxIssues - a.pptxIssues, hard: true });
      if (a.pptxValid && !b.pptxValid) add(`${prefix}efficiency ${id}: PPTX validity lost`, { code: "pptxValid", caseId: id, metric: "pptxValid", base: a.pptxValid, head: b.pptxValid, hard: true });
      if (b.pptxEquations < a.pptxEquations) add(`${prefix}efficiency ${id}: PPTX equations ${a.pptxEquations} -> ${b.pptxEquations}`, { code: "pptxEquations", caseId: id, metric: "pptxEquations", base: a.pptxEquations, head: b.pptxEquations, delta: b.pptxEquations - a.pptxEquations, hard: true });
      if (b.pptxPictures > a.pptxPictures) add(`${prefix}efficiency ${id}: PPTX pictures ${a.pptxPictures} -> ${b.pptxPictures}`, { code: "pptxPictures", caseId: id, metric: "pptxPictures", base: a.pptxPictures, head: b.pptxPictures, delta: b.pptxPictures - a.pptxPictures, hard: true });
      if (a.pptxShapes > 0 && b.pptxShapes < a.pptxShapes * (1 - tol.shapesLossRel)) add(`${prefix}efficiency ${id}: PPTX shapes ${a.pptxShapes} -> ${b.pptxShapes}`, { code: "pptxShapes", caseId: id, metric: "pptxShapes", base: a.pptxShapes, head: b.pptxShapes, delta: b.pptxShapes - a.pptxShapes, hard: true });
    }
  }
  for (const id of headMap.keys()) if (!baseMap.has(id)) warnings.push(`${prefix}efficiency ${id}: new case (not in base)`);
  const check = (key, label, relTol, absTol = 0, softRel = relTol, softAbs = absTol) => {
    const a = baseAgg[key] ?? 0, b = headAgg[key] ?? 0;
    if (b > a * (1 + relTol) + absTol) add(`${prefix}efficiency aggregate: ${label} ${a} -> ${b} (+${round((b - a) / Math.max(1, a) * 100, 1)}%)`, { code: `agg_${key}`, metric: key, base: a, head: b, delta: b - a, hard: b > a * (1 + softRel) + softAbs });
  };
  if (!skipTiming) {
    check("compileMs", "compile time", tol.compileRel, tol.compileAbsMs, soft.compileRel, soft.compileAbsMs);
    check("pptxMs", "PPTX export time", tol.pptxRel, tol.pptxAbsMs, soft.pptxRel, soft.pptxAbsMs);
  }
  check("svgBytes", "SVG bytes", tol.svgBytesRel, 0, soft.svgBytesRel);
  check("pptxBytes", "PPTX bytes", tol.pptxBytesRel, 0, soft.pptxBytesRel);
  check("nodes", "nodes", tol.nodesRel, 0, soft.nodesRel);
  check("edges", "edges", tol.edgesRel, 0, soft.edgesRel);
  if ((headAgg.errors ?? 0) > (baseAgg.errors ?? 0)) add(`${prefix}efficiency aggregate: compile errors ${baseAgg.errors ?? 0} -> ${headAgg.errors ?? 0}`, { code: "agg_errors", metric: "errors", base: baseAgg.errors ?? 0, head: headAgg.errors ?? 0, delta: (headAgg.errors ?? 0) - (baseAgg.errors ?? 0), hard: true });
  if ((headAgg.lintWarnings ?? 0) > (baseAgg.lintWarnings ?? 0)) add(`${prefix}efficiency aggregate: lint warnings ${baseAgg.lintWarnings ?? 0} -> ${headAgg.lintWarnings ?? 0}`, { code: "agg_lintWarnings", metric: "lintWarnings", base: baseAgg.lintWarnings ?? 0, head: headAgg.lintWarnings ?? 0, delta: (headAgg.lintWarnings ?? 0) - (baseAgg.lintWarnings ?? 0), hard: true });
  if ((headAgg.pptxIssues ?? 0) > (baseAgg.pptxIssues ?? 0)) add(`${prefix}efficiency aggregate: PPTX issues ${baseAgg.pptxIssues ?? 0} -> ${headAgg.pptxIssues ?? 0}`, { code: "agg_pptxIssues", metric: "pptxIssues", base: baseAgg.pptxIssues ?? 0, head: headAgg.pptxIssues ?? 0, delta: (headAgg.pptxIssues ?? 0) - (baseAgg.pptxIssues ?? 0), hard: true });
  if ((headAgg.pptxValid ?? 0) < (baseAgg.pptxValid ?? 0)) add(`${prefix}efficiency aggregate: PPTX valid ${baseAgg.pptxValid ?? 0} -> ${headAgg.pptxValid ?? 0}`, { code: "agg_pptxValid", metric: "pptxValid", base: baseAgg.pptxValid ?? 0, head: headAgg.pptxValid ?? 0, delta: (headAgg.pptxValid ?? 0) - (baseAgg.pptxValid ?? 0), hard: true });
  if ((headAgg.pptxEquations ?? 0) < (baseAgg.pptxEquations ?? 0)) add(`${prefix}efficiency aggregate: PPTX equations ${baseAgg.pptxEquations ?? 0} -> ${headAgg.pptxEquations ?? 0}`, { code: "agg_pptxEquations", metric: "pptxEquations", base: baseAgg.pptxEquations ?? 0, head: headAgg.pptxEquations ?? 0, delta: (headAgg.pptxEquations ?? 0) - (baseAgg.pptxEquations ?? 0), hard: true });
  if ((headAgg.pptxPictures ?? 0) > (baseAgg.pptxPictures ?? 0)) add(`${prefix}efficiency aggregate: PPTX pictures ${baseAgg.pptxPictures ?? 0} -> ${headAgg.pptxPictures ?? 0}`, { code: "agg_pptxPictures", metric: "pptxPictures", base: baseAgg.pptxPictures ?? 0, head: headAgg.pptxPictures ?? 0, delta: (headAgg.pptxPictures ?? 0) - (baseAgg.pptxPictures ?? 0), hard: true });
  if ((baseAgg.pptxShapes ?? 0) > 0 && (headAgg.pptxShapes ?? 0) < baseAgg.pptxShapes * (1 - tol.shapesLossRel)) add(`${prefix}efficiency aggregate: PPTX shapes ${baseAgg.pptxShapes} -> ${headAgg.pptxShapes}`, { code: "agg_pptxShapes", metric: "pptxShapes", base: baseAgg.pptxShapes, head: headAgg.pptxShapes, delta: (headAgg.pptxShapes ?? 0) - baseAgg.pptxShapes, hard: true });
  return { blockers: findings.map(f => f.message), warnings, findings };
}

// ---------------------------------------------------------------------------
// Tradeoffs: a small quality regression inside the soft cap may be accepted
// when efficiency improves substantially (and vice versa). Hard findings and
// structural/capability regressions are never compensated.
// ---------------------------------------------------------------------------

export function applyTradeoffs(findings, metrics, tol = tolerances) {
  const cfg = tol.tradeoff || DEFAULT_TOLERANCES.tradeoff;
  const hard = findings.filter(f => f.hard || (f.kind !== "replica" && f.kind !== "efficiency"));
  const softReplica = findings.filter(f => !f.hard && f.kind === "replica");
  const softEfficiency = findings.filter(f => !f.hard && f.kind === "efficiency");
  const blockers = hard.map(f => f.message);
  const tradeoffs = [];
  const num = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
  const rep = metrics?.replica?.summary || {};
  const eff = metrics?.efficiency?.summary || {};
  const baseCompile = num(eff.compileMs?.A), headCompile = num(eff.compileMs?.B);
  const basePptx = num(eff.pptxMs?.A), headPptx = num(eff.pptxMs?.B);
  const baseSvg = num(eff.svgBytes?.A), headSvg = num(eff.svgBytes?.B);
  const basePptxBytes = num(eff.pptxBytes?.A), headPptxBytes = num(eff.pptxBytes?.B);
  const compileReduction = baseCompile > 0 ? (baseCompile - headCompile) / baseCompile : 0;
  const pptxReduction = basePptx > 0 ? (basePptx - headPptx) / basePptx : 0;
  const svgReduction = baseSvg > 0 ? (baseSvg - headSvg) / baseSvg : 0;
  const pptxBytesReduction = basePptxBytes > 0 ? (basePptxBytes - headPptxBytes) / basePptxBytes : 0;
  const speedImprovement = Math.max(compileReduction, pptxReduction);
  const sizeImprovement = Math.max(svgReduction, pptxBytesReduction);
  const baseMeanAbs = num(rep.meanAbs?.A), headMeanAbs = num(rep.meanAbs?.B);
  const baseInk = num(rep.inkIoU?.A), headInk = num(rep.inkIoU?.B);
  const baseSsim = num(rep.ssim?.A), headSsim = num(rep.ssim?.B);
  const basePass = num(rep.gatePass?.A), headPass = num(rep.gatePass?.B);
  const meanAbsImprovement = baseMeanAbs - headMeanAbs;
  const inkIoUImprovement = headInk - baseInk;
  const ssimImprovement = headSsim - baseSsim;
  const gatePassImprovement = headPass - basePass;
  const qualityImproved = meanAbsImprovement >= cfg.qualityImprovementMeanAbs
    || (baseMeanAbs > 0 && meanAbsImprovement / baseMeanAbs >= cfg.qualityImprovementMeanAbsRel)
    || inkIoUImprovement >= cfg.qualityImprovementInkIoU
    || ssimImprovement >= cfg.qualityImprovementSsim
    || gatePassImprovement >= cfg.qualityImprovementGatePass;
  const efficiencyCompensates = speedImprovement >= cfg.speedImprovement || sizeImprovement >= cfg.sizeImprovement;
  const enabled = cfg.enabled !== false;
  if (softReplica.length) {
    if (enabled && efficiencyCompensates) {
      for (const f of softReplica) tradeoffs.push({ ...f, compensation: { speedImprovement: round(speedImprovement, 4), sizeImprovement: round(sizeImprovement, 4) } });
    } else {
      for (const f of softReplica) blockers.push(f.message);
    }
  }
  if (softEfficiency.length) {
    if (enabled && qualityImproved) {
      for (const f of softEfficiency) tradeoffs.push({ ...f, compensation: { meanAbsImprovement: round(meanAbsImprovement, 4), inkIoUImprovement: round(inkIoUImprovement, 5), ssimImprovement: round(ssimImprovement, 6), gatePassImprovement } });
    } else {
      for (const f of softEfficiency) blockers.push(f.message);
    }
  }
  return {
    blockers: [...new Set(blockers)],
    tradeoffs,
    compensation: {
      enabled,
      speedImprovement: round(speedImprovement, 4),
      sizeImprovement: round(sizeImprovement, 4),
      compileReduction: round(compileReduction, 4),
      pptxReduction: round(pptxReduction, 4),
      svgReduction: round(svgReduction, 4),
      pptxBytesReduction: round(pptxBytesReduction, 4),
      meanAbsImprovement: round(meanAbsImprovement, 4),
      inkIoUImprovement: round(inkIoUImprovement, 5),
      ssimImprovement: round(ssimImprovement, 6),
      gatePassImprovement,
      efficiencyCompensates,
      qualityImproved,
    },
  };
}

// ---------------------------------------------------------------------------
// Structure: reference-free quality reports (geometry, layers, gallery audit,
// PPTX structure, format parity, edit stability, frozen baseline check).
// ---------------------------------------------------------------------------

function runGeometry(dir, out) {
  ensureDir(out);
  const r = run(process.execPath, [path.join(dir, "bin", "geometry.mjs"), "--all", "--out", out], { cwd: dir, timeout: 300000 });
  const file = path.join(out, "report.json");
  if (!fs.existsSync(file)) return { error: `geometry report missing (exit ${r.status}): ${(r.stderr || r.stdout || "").trim().slice(-400)}` };
  const rep = readJson(file);
  const measured = rep.cases.filter(c => !c.error);
  const advisoryKeys = ["crossings", "whitespace", "alignment", "hierarchy", "palette", "colorblind"];
  const advisoryFailures = Object.fromEntries(advisoryKeys.map(k => [k, measured.filter(c => c.advisories?.[k] === false).length]));
  return {
    measured: rep.measured,
    pass: rep.pass,
    clean: rep.clean,
    totals: rep.totals,
    advisoryFailures,
    failures: rep.failures,
    cases: measured.map(c => ({
      input: c.input, pass: c.pass, clean: c.clean,
      overlap: c.overlap?.count || 0, crossings: c.crossings?.count || 0,
      occludedLabels: c.labels?.occluded || 0, contrastViolations: c.contrast?.violations?.length || 0,
      advisories: c.advisories || {},
    })),
  };
}

function runLayers(dir, out) {
  ensureDir(out);
  const r = run(process.execPath, [path.join(dir, "bin", "layers.mjs"), "--all", "--out", out], { cwd: dir, timeout: 300000 });
  const file = path.join(out, "report.json");
  if (!fs.existsSync(file)) return { error: `layers report missing (exit ${r.status}): ${(r.stderr || r.stdout || "").trim().slice(-400)}` };
  const rep = readJson(file);
  return {
    examples: rep.examples,
    pass: rep.pass,
    failures: rep.failures,
    cases: rep.cases.map(c => ({ input: c.input, pass: c.pass, total: c.total, checks: c.checks })),
  };
}

function runAudit(dir, out) {
  ensureDir(out);
  const r = run(process.execPath, [path.join(dir, "scripts", "audit_gallery.mjs"), out], { cwd: dir, timeout: 300000 });
  const file = path.join(out, "audit.json");
  if (!fs.existsSync(file)) return { error: `audit report missing (exit ${r.status}): ${(r.stderr || r.stdout || "").trim().slice(-400)}` };
  const rep = readJson(file);
  const rows = rep.rows.map(r => ({ file: r.file, detail: r.detail, status: r.status, images: r.images, bytes: r.bytes }));
  return {
    summary: rep.summary,
    totalBytes: rows.reduce((s, r) => s + r.bytes, 0),
    rows,
  };
}

async function runPptxDsl(dir, out) {
  ensureDir(out);
  const engine = loadEngine(path.join(dir, "semagram.html"));
  const { dsl } = listExamples(dir);
  const cases = [];
  for (const file of dsl) {
    const id = file.replace(/\.sema$/, "");
    const row = { id };
    try {
      const src = fs.readFileSync(path.join(dir, "examples", file), "utf8");
      const res = await engine.exportNativePptx(src, { theme: "original", font: "arial" });
      const buf = Buffer.from(await res.bytes.arrayBuffer());
      const pptx = path.join(out, `${id}.pptx`);
      fs.writeFileSync(pptx, buf);
      const audit = auditPptx({ file: pptx, font: "arial" });
      row.valid = audit.valid;
      row.problems = audit.problems.length;
      row.equations = audit.equations;
      row.pictures = audit.pictures;
      row.shapes = audit.shapes;
      row.bytes = buf.length;
    } catch (e) {
      row.error = String(e.message || e).slice(0, 240);
    }
    cases.push(row);
  }
  const ok = cases.filter(c => !c.error);
  return {
    examples: cases.length,
    valid: ok.filter(c => c.valid).length,
    problems: ok.reduce((s, c) => s + c.problems, 0),
    equations: ok.reduce((s, c) => s + c.equations, 0),
    pictures: ok.reduce((s, c) => s + c.pictures, 0),
    shapes: ok.reduce((s, c) => s + c.shapes, 0),
    bytes: ok.reduce((s, c) => s + c.bytes, 0),
    cases,
  };
}

function pythonHasDeps() {
  const r = run(pythonBin, ["-c", "import fitz, skimage, pptx, fontTools, PIL, numpy"], { timeout: 30000 });
  return r.status === 0;
}

function runPptxScene(dir, out) {
  ensureDir(out);
  const { scene } = listExamples(dir);
  const cases = [];
  for (const file of scene) {
    const id = file.replace(/\.scene\.json$/, "");
    const row = { id };
    try {
      const src = path.join(dir, "examples", file);
      const pptx = path.join(out, `${id}.pptx`);
      fs.rmSync(pptx, { force: true });
      const t0 = process.hrtime.bigint();
      const r = run(process.execPath, [path.join(dir, "bin", "scene.mjs"), src, "-o", pptx], { cwd: dir, timeout: 120000 });
      row.ms = round(Number(process.hrtime.bigint() - t0) / 1e6, 3);
      if (r.status !== 0 || !fs.existsSync(pptx)) { row.error = (r.stderr || r.stdout || "scene PPTX export failed").trim().split(/\r?\n/).slice(-1)[0].slice(0, 200); cases.push(row); continue; }
      const audit = auditPptx({ file: pptx, font: "arial" });
      row.valid = audit.valid;
      row.problems = audit.problems.length;
      row.equations = audit.equations;
      row.pictures = audit.pictures;
      row.shapes = audit.shapes;
      row.bytes = fs.statSync(pptx).size;
    } catch (e) {
      row.error = String(e.message || e).slice(0, 240);
    }
    cases.push(row);
  }
  const ok = cases.filter(c => !c.error);
  return {
    examples: cases.length,
    valid: ok.filter(c => c.valid).length,
    problems: ok.reduce((s, c) => s + c.problems, 0),
    equations: ok.reduce((s, c) => s + c.equations, 0),
    pictures: ok.reduce((s, c) => s + c.pictures, 0),
    shapes: ok.reduce((s, c) => s + c.shapes, 0),
    bytes: ok.reduce((s, c) => s + c.bytes, 0),
    ms: round(ok.reduce((s, c) => s + c.ms, 0), 3),
    cases,
  };
}

function runFormatParity(dir, out) {
  ensureDir(out);
  const r = run(pythonBin, [path.join(dir, "scripts", "verify_formats.py"), "--out", out], { cwd: dir, timeout: 300000 });
  const scenes = ["scene_research_method.scene", "zrllm_reference_reconstruction.scene"];
  const cases = [];
  for (const scene of scenes) {
    const file = path.join(out, scene, "report.json");
    if (!fs.existsSync(file)) { cases.push({ scene, error: `report missing (exit ${r.status}): ${(r.stderr || r.stdout || "").trim().slice(-300)}` }); continue; }
    const rep = readJson(file);
    cases.push({
      scene, sceneFile: rep.scene, pass: rep.pass, ssim: rep.ssim, mae: rep.mae,
      pdf_image_objects: rep.pdf_image_objects, pdf_drawing_objects: rep.pdf_drawing_objects,
      pdf_extractable_text_chars: rep.pdf_extractable_text_chars,
    });
  }
  const ok = cases.filter(c => !c.error);
  return {
    scenes: cases.length,
    pass: ok.filter(c => c.pass).length,
    cases,
    exitCode: r.status,
    error: r.status !== 0 && !ok.length ? (r.stderr || r.stdout || "format parity failed").slice(-400) : undefined,
  };
}

function runEditStability(dir) {
  const r = run(process.execPath, [path.join(dir, "scripts", "edit_stability.mjs"), "examples/land_replica/land_replica.sema", "--json"], { cwd: dir, timeout: 180000 });
  let rep = null;
  try { rep = JSON.parse(r.stdout); } catch {}
  if (!rep) return { error: (r.stderr || r.stdout || "edit stability report missing").slice(-400) };
  return {
    pass: rep.pass,
    structurePass: rep.structure?.pass,
    edits: (rep.edits || []).map(e => ({
      kind: e.kind, pass: e.pass, changedItems: e.changedItems, totalItems: e.totalItems,
      untouchedIdentical: e.untouchedIdentical, renderedDiffPixels: e.renderedDiffPixels,
      diffInsideRegion: e.diffInsideRegion,
    })),
  };
}

function runBaselineCheck(dir) {
  const baseline = path.join(dir, "docs", "validation", "baselines", "zrllm_reference_reconstruction.json");
  if (!fs.existsSync(baseline)) return { error: "frozen baseline missing" };
  const r = run(process.execPath, [path.join(dir, "scripts", "baseline.mjs"), "check", "--baseline", baseline, "--json"], { cwd: dir, timeout: 120000 });
  let rep = null;
  try { rep = JSON.parse(r.stdout); } catch {}
  if (!rep) return { error: (r.stderr || r.stdout || "baseline check report missing").slice(-400) };
  return {
    pass: rep.pass,
    problems: rep.problems || [],
    changes: rep.changes || [],
    metrics: rep.metrics,
    baselineMetrics: rep.baselineMetrics,
  };
}

async function measureStructure({ baseDir, headRoot, workDir }) {
  const result = { base: null, head: null };
  const measureOne = async (dir, tag) => {
    const out = ensureDir(path.join(workDir, "structure", tag));
    const geometry = runGeometry(dir, path.join(out, "geometry"));
    const layers = runLayers(dir, path.join(out, "layers"));
    const audit = runAudit(dir, path.join(out, "audit"));
    const pptxDsl = await runPptxDsl(dir, path.join(out, "pptx-dsl"));
    const hasPy = pythonHasDeps();
    const pptxScene = hasPy ? runPptxScene(dir, path.join(out, "pptx-scene")) : { skipped: "python deps missing" };
    const formatParity = hasPy ? runFormatParity(dir, path.join(out, "format-parity")) : { skipped: "python deps missing" };
    const editStability = runEditStability(dir);
    const baselineCheck = runBaselineCheck(dir);
    return { geometry, layers, audit, pptxDsl, pptxScene, formatParity, editStability, baselineCheck };
  };
  result.head = await measureOne(headRoot, "head");
  if (baseDir) result.base = await measureOne(baseDir, "base");
  return result;
}

export function compareStructure(base, head, tol = tolerances.structure, prefix = "") {
  const blockers = [];
  const warnings = [];
  if (!base || !head) return { blockers, warnings };
  // Geometry
  if (!base.geometry || !head.geometry || base.geometry.error || head.geometry.error) {
    if (head.geometry?.error) blockers.push(`${prefix}geometry: head report failed: ${head.geometry.error}`);
    else if (!head.geometry) blockers.push(`${prefix}geometry: head report missing`);
    else blockers.push(`${prefix}geometry: base report failed: ${base.geometry?.error || "missing"}`);
  } else {
    const a = base.geometry, b = head.geometry;
    if (b.measured < a.measured) blockers.push(`${prefix}geometry: measured ${a.measured} -> ${b.measured}`);
    if (b.pass < a.pass) blockers.push(`${prefix}geometry: pass ${a.pass} -> ${b.pass}`);
    if (b.clean < a.clean) blockers.push(`${prefix}geometry: clean ${a.clean} -> ${b.clean}`);
    for (const key of ["overlaps", "crossings", "occludedLabels", "contrastViolations"]) {
      if ((b.totals?.[key] || 0) > (a.totals?.[key] || 0)) blockers.push(`${prefix}geometry: ${key} ${a.totals?.[key] || 0} -> ${b.totals?.[key] || 0}`);
    }
    const bMap = new Map((b.cases || []).map(c => [c.input, c]));
    // Advisory counts only compare the cases the base already measured: a new example may carry
    // its own advisories, while an existing case going from pass to fail is still a regression.
    const baseInputs = new Set((a.cases || []).map(c => c.input));
    for (const key of Object.keys(a.advisoryFailures || {})) {
      const before = a.advisoryFailures[key] || 0;
      const after = (b.cases || []).filter(c => baseInputs.has(c.input) && c.advisories?.[key] === false).length;
      if (after > before) blockers.push(`${prefix}geometry: advisory ${key} failures ${before} -> ${after}`);
    }
    for (const ca of a.cases || []) {
      const cb = bMap.get(ca.input);
      if (!cb) { blockers.push(`${prefix}geometry: case ${ca.input} missing in head`); continue; }
      if (ca.pass && !cb.pass) blockers.push(`${prefix}geometry: ${ca.input} pass lost`);
      if (cb.overlap > ca.overlap) blockers.push(`${prefix}geometry: ${ca.input} overlap ${ca.overlap} -> ${cb.overlap}`);
      if (cb.crossings > ca.crossings) blockers.push(`${prefix}geometry: ${ca.input} crossings ${ca.crossings} -> ${cb.crossings}`);
      if (cb.occludedLabels > ca.occludedLabels) blockers.push(`${prefix}geometry: ${ca.input} occluded labels ${ca.occludedLabels} -> ${cb.occludedLabels}`);
      if (cb.contrastViolations > ca.contrastViolations) blockers.push(`${prefix}geometry: ${ca.input} contrast violations ${ca.contrastViolations} -> ${cb.contrastViolations}`);
      for (const key of Object.keys(ca.advisories || {})) {
        if (ca.advisories[key] === true && cb.advisories?.[key] === false) blockers.push(`${prefix}geometry: ${ca.input} advisory ${key} regressed`);
      }
    }
  }
  // Layers
  if (!base.layers || !head.layers || base.layers.error || head.layers.error) {
    if (head.layers?.error) blockers.push(`${prefix}layers: head report failed: ${head.layers.error}`);
    else if (!head.layers) blockers.push(`${prefix}layers: head report missing`);
    else blockers.push(`${prefix}layers: base report failed: ${base.layers?.error || "missing"}`);
  } else {
    if (head.layers.pass < base.layers.pass) blockers.push(`${prefix}layers: pass ${base.layers.pass} -> ${head.layers.pass}`);
    if ((head.layers.failures || []).length > (base.layers.failures || []).length) blockers.push(`${prefix}layers: failures ${(base.layers.failures || []).length} -> ${(head.layers.failures || []).length}`);
    const bMap = new Map((head.layers.cases || []).map(c => [c.input, c]));
    for (const ca of base.layers.cases || []) {
      const cb = bMap.get(ca.input);
      if (!cb) { blockers.push(`${prefix}layers: case ${ca.input} missing in head`); continue; }
      if (ca.pass && !cb.pass) blockers.push(`${prefix}layers: ${ca.input} pass lost`);
    }
  }
  // Gallery audit
  if (!base.audit || !head.audit || base.audit.error || head.audit.error) {
    if (head.audit?.error) blockers.push(`${prefix}audit: head report failed: ${head.audit.error}`);
    else if (!head.audit) blockers.push(`${prefix}audit: head report missing`);
    else blockers.push(`${prefix}audit: base report failed: ${base.audit?.error || "missing"}`);
  } else {
    const a = base.audit.summary, b = head.audit.summary;
    if (b.errors > a.errors) blockers.push(`${prefix}audit: errors ${a.errors} -> ${b.errors}`);
    if (b.errors > 0) blockers.push(`${prefix}audit: head has ${b.errors} compile errors`);
    if (b.warnings > a.warnings) blockers.push(`${prefix}audit: warnings ${a.warnings} -> ${b.warnings}`);
    if (b.ok < a.ok) blockers.push(`${prefix}audit: ok ${a.ok} -> ${b.ok}`);
    if (b.hybridRenders > a.hybridRenders) blockers.push(`${prefix}audit: hybrid renders ${a.hybridRenders} -> ${b.hybridRenders}`);
    if (head.audit.totalBytes > base.audit.totalBytes * (1 + tol.auditBytesRel)) blockers.push(`${prefix}audit: total bytes ${base.audit.totalBytes} -> ${head.audit.totalBytes}`);
    const rank = { ok: 0, warning: 1, error: 2 };
    const bMap = new Map((head.audit.rows || []).map(r => [`${r.file}:${r.detail}`, r]));
    for (const ra of base.audit.rows || []) {
      const rb = bMap.get(`${ra.file}:${ra.detail}`);
      if (!rb) { blockers.push(`${prefix}audit: ${ra.file} ${ra.detail} missing in head`); continue; }
      if ((rank[rb.status] || 0) > (rank[ra.status] || 0)) blockers.push(`${prefix}audit: ${ra.file} ${ra.detail} ${ra.status} -> ${rb.status}`);
    }
  }
  // PPTX (DSL)
  const comparePptx = (label, a, b) => {
    if (a?.error || b?.error) {
      if (b?.error) blockers.push(`${prefix}${label}: head failed: ${b.error}`);
      else warnings.push(`${prefix}${label}: base failed`);
      return;
    }
    if (a?.skipped || b?.skipped) {
      if (a?.skipped && b?.skipped) return;
      if (a?.skipped && !b?.skipped) { warnings.push(`${prefix}${label}: base skipped, head measured`); return; }
      blockers.push(`${prefix}${label}: head skipped (${b?.skipped || "missing"})`);
      return;
    }
    if (b.valid < a.valid) blockers.push(`${prefix}${label}: valid ${a.valid} -> ${b.valid}`);
    if (b.problems > a.problems) blockers.push(`${prefix}${label}: problems ${a.problems} -> ${b.problems}`);
    if (b.equations < a.equations) blockers.push(`${prefix}${label}: equations ${a.equations} -> ${b.equations}`);
    if (b.pictures > a.pictures) blockers.push(`${prefix}${label}: pictures ${a.pictures} -> ${b.pictures}`);
    if (a.shapes > 0 && b.shapes < a.shapes * (1 - tolerances.efficiency.shapesLossRel)) blockers.push(`${prefix}${label}: shapes ${a.shapes} -> ${b.shapes}`);
    const bMap = new Map((b.cases || []).map(c => [c.id, c]));
    for (const ca of a.cases || []) {
      const cb = bMap.get(ca.id);
      if (!cb) { blockers.push(`${prefix}${label}: case ${ca.id} missing in head`); continue; }
      if (ca.error && !cb.error) continue;
      if (!ca.error && cb.error) { blockers.push(`${prefix}${label}: ${ca.id} failed: ${cb.error}`); continue; }
      if (ca.error && cb.error) continue;
      if (ca.valid && !cb.valid) blockers.push(`${prefix}${label}: ${ca.id} validity lost`);
      if (cb.problems > ca.problems) blockers.push(`${prefix}${label}: ${ca.id} problems ${ca.problems} -> ${cb.problems}`);
      if (cb.equations < ca.equations) blockers.push(`${prefix}${label}: ${ca.id} equations ${ca.equations} -> ${cb.equations}`);
      if (cb.pictures > ca.pictures) blockers.push(`${prefix}${label}: ${ca.id} pictures ${ca.pictures} -> ${cb.pictures}`);
    }
  };
  comparePptx("pptx-dsl", base.pptxDsl, head.pptxDsl);
  comparePptx("pptx-scene", base.pptxScene, head.pptxScene);
  // Format parity
  if (base.formatParity?.skipped || head.formatParity?.skipped) {
    if (base.formatParity?.skipped && head.formatParity?.skipped) { /* both skipped */ }
    else if (base.formatParity?.skipped && !head.formatParity?.skipped) warnings.push(`${prefix}format parity: base skipped, head measured`);
    else blockers.push(`${prefix}format parity: head skipped (${head.formatParity?.skipped || "missing"})`);
  } else if (base.formatParity?.error || head.formatParity?.error) {
    if (head.formatParity?.error) blockers.push(`${prefix}format parity: head failed: ${head.formatParity.error}`);
    else blockers.push(`${prefix}format parity: base failed: ${base.formatParity?.error || "missing"}`);
  } else {
    if (head.formatParity.pass < base.formatParity.pass) blockers.push(`${prefix}format parity: pass ${base.formatParity.pass} -> ${head.formatParity.pass}`);
    const bMap = new Map((head.formatParity.cases || []).map(c => [c.scene, c]));
    for (const ca of base.formatParity.cases || []) {
      const cb = bMap.get(ca.scene);
      if (!cb) { blockers.push(`${prefix}format parity: ${ca.scene} missing in head`); continue; }
      if (ca.error || cb.error) { if (!ca.error && cb.error) blockers.push(`${prefix}format parity: ${ca.scene} failed: ${cb.error}`); continue; }
      if (ca.pass && !cb.pass) blockers.push(`${prefix}format parity: ${ca.scene} pass lost`);
      if (cb.ssim < ca.ssim - tol.formatSsimDrop) blockers.push(`${prefix}format parity: ${ca.scene} SSIM ${ca.ssim} -> ${cb.ssim}`);
      if (cb.mae > ca.mae + tol.formatMaeRise) blockers.push(`${prefix}format parity: ${ca.scene} MAE ${ca.mae} -> ${cb.mae}`);
      if (cb.pdf_image_objects > ca.pdf_image_objects) blockers.push(`${prefix}format parity: ${ca.scene} PDF image objects ${ca.pdf_image_objects} -> ${cb.pdf_image_objects}`);
      if (ca.pdf_extractable_text_chars > 0 && cb.pdf_extractable_text_chars < ca.pdf_extractable_text_chars * (1 - tol.formatTextDropRel)) blockers.push(`${prefix}format parity: ${ca.scene} extractable text ${ca.pdf_extractable_text_chars} -> ${cb.pdf_extractable_text_chars}`);
      if (ca.pdf_drawing_objects > 0 && cb.pdf_drawing_objects < ca.pdf_drawing_objects * (1 - tol.formatDrawingDropRel)) blockers.push(`${prefix}format parity: ${ca.scene} drawing objects ${ca.pdf_drawing_objects} -> ${cb.pdf_drawing_objects}`);
    }
  }
  // Edit stability
  if (base.editStability?.error || head.editStability?.error) {
    if (head.editStability?.error) blockers.push(`${prefix}edit stability: head failed: ${head.editStability.error}`);
    else blockers.push(`${prefix}edit stability: base failed: ${base.editStability?.error || "missing"}`);
  } else {
    if (base.editStability.pass && !head.editStability.pass) blockers.push(`${prefix}edit stability: pass lost`);
    if (base.editStability.structurePass && !head.editStability.structurePass) blockers.push(`${prefix}edit stability: structure pass lost`);
    const bMap = new Map((head.editStability.edits || []).map(e => [e.kind, e]));
    for (const ea of base.editStability.edits || []) {
      const eb = bMap.get(ea.kind);
      if (!eb) { blockers.push(`${prefix}edit stability: edit ${ea.kind} missing in head`); continue; }
      if (ea.pass && !eb.pass) blockers.push(`${prefix}edit stability: ${ea.kind} pass lost`);
      if (ea.untouchedIdentical && !eb.untouchedIdentical) blockers.push(`${prefix}edit stability: ${ea.kind} untouched items changed`);
      if (eb.diffInsideRegion < ea.diffInsideRegion - tol.editInsideDrop) blockers.push(`${prefix}edit stability: ${ea.kind} diff inside region ${ea.diffInsideRegion} -> ${eb.diffInsideRegion}`);
      if (eb.changedItems > ea.changedItems * (1 + tol.editChangedRel) + tol.editChangedAbs) blockers.push(`${prefix}edit stability: ${ea.kind} changed items ${ea.changedItems} -> ${eb.changedItems}`);
    }
  }
  // Frozen baseline check
  if (base.baselineCheck?.error || head.baselineCheck?.error) {
    if (head.baselineCheck?.error) blockers.push(`${prefix}baseline check: head failed: ${head.baselineCheck.error}`);
    else blockers.push(`${prefix}baseline check: base failed: ${base.baselineCheck?.error || "missing"}`);
  } else {
    if (!head.baselineCheck.pass) blockers.push(`${prefix}baseline check: head failed (${(head.baselineCheck.problems || []).join("; ") || "unknown"})`);
  }
  return { blockers, warnings };
}

function capabilitySummary(structure, replica) {
  const s = structure?.head || structure;
  return {
    replicaMeasured: replica?.summary?.measured ?? 0,
    geometryPass: s?.geometry?.pass ?? 0,
    geometryClean: s?.geometry?.clean ?? 0,
    layersPass: s?.layers?.pass ?? 0,
    auditOk: s?.audit?.summary?.ok ?? 0,
    auditErrors: s?.audit?.summary?.errors ?? 0,
    pptxValid: (s?.pptxDsl?.valid ?? 0) + (s?.pptxScene?.valid ?? 0),
    pptxEquations: (s?.pptxDsl?.equations ?? 0) + (s?.pptxScene?.equations ?? 0),
    formatParityPass: s?.formatParity?.pass ?? 0,
    editStabilityPass: s?.editStability?.pass ? 1 : 0,
    baselineCheckPass: s?.baselineCheck?.pass ? 1 : 0,
  };
}

export function compareCapability(base, head, prefix = "") {
  const blockers = [];
  for (const key of Object.keys(base)) {
    if (key === "auditErrors") continue;
    if ((head[key] ?? 0) < (base[key] ?? 0)) blockers.push(`${prefix}capability: ${key} ${base[key]} -> ${head[key]}`);
  }
  if ((head.auditErrors ?? 0) > (base.auditErrors ?? 0)) blockers.push(`${prefix}capability: auditErrors ${base.auditErrors} -> ${head.auditErrors}`);
  return { blockers };
}

// ---------------------------------------------------------------------------
// Baseline guard: a committed baseline may only improve, never be lowered.
// ---------------------------------------------------------------------------

function baselineCases(baseline) {
  return (baseline?.metrics?.replica?.cases || []).map(c => ({ id: c.id, ...c.metrics }));
}

export function checkBaselineGuard({ baseDir, headRoot, baseEngineDigest, headEngineDigest, env }) {
  const blockers = [], warnings = [];
  const baseFile = baseDir ? path.join(baseDir, baselineGuardPath) : null;
  const headFile = path.join(headRoot, baselineGuardPath);
  const baseExists = !!baseFile && fs.existsSync(baseFile);
  const headExists = fs.existsSync(headFile);
  if (!baseExists && !headExists) return { blockers, warnings, checked: false };
  if (baseExists && !headExists) { blockers.push(`baseline: ${baselineGuardPath} deleted`); return { blockers, warnings, checked: true }; }
  let headBase;
  try { headBase = readJson(headFile); } catch (e) { blockers.push(`baseline: head baseline unreadable: ${e.message}`); return { blockers, warnings, checked: true }; }
  if (headBase.kind !== "semagram-regression-baseline/1") blockers.push("baseline: head baseline has unexpected kind");
  const headChanged = !baseExists || sha256(fs.readFileSync(headFile)) !== sha256(fs.readFileSync(baseFile));
  if (!headChanged) return { blockers, warnings, checked: true, changed: false };
  if (headBase.engineDigest !== headEngineDigest) blockers.push(`baseline: engineDigest ${String(headBase.engineDigest).slice(0, 12)} does not match head build ${headEngineDigest.slice(0, 12)}`);
  if (!baseExists) return { blockers, warnings, checked: true, changed: true };
  let baseBase;
  try { baseBase = readJson(baseFile); } catch (e) { warnings.push(`baseline: base baseline unreadable: ${e.message}`); return { blockers, warnings, checked: true, changed: true }; }
  if (baseBase.engineDigest !== baseEngineDigest) {
    warnings.push("baseline: base baseline engineDigest is stale; metric comparison skipped");
    return { blockers, warnings, checked: true, changed: true };
  }
  if (environmentKey(baseBase.environment || {}) !== environmentKey(headBase.environment || {})) {
    warnings.push("baseline: environment changed; metric comparison skipped (A/B gate is authoritative)");
    return { blockers, warnings, checked: true };
  }
  const baseCases = baselineCases(baseBase), headCases = baselineCases(headBase);
  const baseRefMap = new Map((baseBase.metrics?.replica?.cases || []).map(c => [c.id, c.reference?.sha256]));
  for (const c of headBase.metrics?.replica?.cases || []) {
    const prev = baseRefMap.get(c.id);
    if (prev && c.reference?.sha256 && prev !== c.reference.sha256) blockers.push(`baseline: replica ${c.id}: reference image changed`);
  }
  const r = compareReplica(baseCases, headCases, tolerances.replica, "baseline: ");
  warnings.push(...r.warnings);
  const flatAgg = (summary, side) => Object.fromEntries(Object.entries(summary || {}).map(([k, v]) => [k, v?.[side] ?? 0]));
  const e = compareEfficiency(
    baseBase.metrics?.efficiency?.cases || [], headBase.metrics?.efficiency?.cases || [],
    flatAgg(baseBase.metrics?.efficiency?.summary, "A"), flatAgg(headBase.metrics?.efficiency?.summary, "B"),
    tolerances.efficiency, { skipTiming: true, prefix: "baseline: " },
  );
  warnings.push(...e.warnings);
  const s = compareStructure(baseBase.metrics?.structure, headBase.metrics?.structure, tolerances.structure, "baseline: ");
  warnings.push(...s.warnings);
  const findings = [...r.findings, ...e.findings];
  for (const msg of s.blockers) findings.push({ kind: "structure", hard: true, message: msg });
  if (baseBase.metrics?.capability && headBase.metrics?.capability) {
    for (const msg of compareCapability(baseBase.metrics.capability, headBase.metrics.capability, "baseline: ").blockers) {
      findings.push({ kind: "capability", hard: true, message: msg });
    }
  }
  const baseRep = baseBase.metrics?.replica?.summary || {};
  const headRep = headBase.metrics?.replica?.summary || {};
  const baseEff = baseBase.metrics?.efficiency?.summary || {};
  const headEff = headBase.metrics?.efficiency?.summary || {};
  const pair = (baseObj, headObj, key) => ({
    A: baseObj?.[key]?.A ?? baseObj?.[key]?.B ?? 0,
    B: headObj?.[key]?.B ?? headObj?.[key]?.A ?? 0,
  });
  const metrics = {
    replica: { summary: {
      meanAbs: pair(baseRep, headRep, "meanAbs"),
      inkIoU: pair(baseRep, headRep, "inkIoU"),
      ssim: pair(baseRep, headRep, "ssim"),
      gatePass: pair(baseRep, headRep, "gatePass"),
    } },
    efficiency: { summary: {
      compileMs: pair(baseEff, headEff, "compileMs"),
      pptxMs: pair(baseEff, headEff, "pptxMs"),
      svgBytes: pair(baseEff, headEff, "svgBytes"),
      pptxBytes: pair(baseEff, headEff, "pptxBytes"),
    } },
  };
  const tr = applyTradeoffs(findings, metrics, tolerances);
  blockers.push(...tr.blockers);
  return { blockers, warnings, tradeoffs: tr.tradeoffs, checked: true };
}

// ---------------------------------------------------------------------------
// Report rendering
// ---------------------------------------------------------------------------

function fmtDelta(v, digits = 4) {
  if (v === undefined || v === null || !Number.isFinite(v)) return "—";
  const s = Number(v).toFixed(digits);
  return v > 0 ? `+${s}` : s;
}

function renderMarkdown(report) {
  const lines = [];
  const accepted = report.tradeoffs?.length || 0;
  const verdict = report.summary.pass ? (accepted ? `PASS (with ${accepted} accepted tradeoff${accepted === 1 ? "" : "s"})` : "PASS") : "FAIL";
  lines.push(`## Engine regression gate — ${verdict}`);
  lines.push("");
  lines.push(`- Base: \`${report.base.ref}\` @ \`${report.base.commit || "?"}\` (engine \`${report.base.engineDigest.slice(0, 12)}\`)`);
  lines.push(`- Head: \`${report.head.ref}\` @ \`${report.head.commit || "?"}\` (engine \`${report.head.engineDigest.slice(0, 12)}\`)`);
  lines.push(`- Environment: ${report.environment.platform}/${report.environment.arch}, node ${report.environment.node}, chrome ${report.environment.chrome || "?"}, ffmpeg ${report.environment.ffmpeg || "?"}`);
  lines.push(`- Mode: ${report.mode}`);
  lines.push("");
  if (report.blockers.length) {
    lines.push(`### Blockers (${report.blockers.length})`);
    for (const b of report.blockers) lines.push(`- ${b}`);
    lines.push("");
  }
  if (report.tradeoffs?.length) {
    lines.push(`### Accepted tradeoffs (${report.tradeoffs.length})`);
    for (const t of report.tradeoffs) {
      const c = t.compensation || {};
      const parts = [];
      if (c.speedImprovement !== undefined) parts.push(`speed +${round(c.speedImprovement * 100, 1)}%`);
      if (c.sizeImprovement !== undefined) parts.push(`size +${round(c.sizeImprovement * 100, 1)}%`);
      if (c.meanAbsImprovement !== undefined) parts.push(`meanAbs -${c.meanAbsImprovement}`);
      if (c.inkIoUImprovement !== undefined) parts.push(`inkIoU +${c.inkIoUImprovement}`);
      if (c.ssimImprovement !== undefined) parts.push(`SSIM +${c.ssimImprovement}`);
      if (c.gatePassImprovement !== undefined) parts.push(`gate pass +${c.gatePassImprovement}`);
      lines.push(`- ${t.message}${parts.length ? ` — compensated by ${parts.join(", ")}` : ""}`);
    }
    lines.push("");
  }
  if (report.warnings.length) {
    lines.push(`### Warnings (${report.warnings.length})`);
    for (const w of report.warnings.slice(0, 20)) lines.push(`- ${w}`);
    if (report.warnings.length > 20) lines.push(`- … ${report.warnings.length - 20} more`);
    lines.push("");
  }
  const rep = report.metrics.replica;
  if (rep) {
    lines.push(`### Quality — replica fidelity (${rep.summary.measured}/${rep.summary.cases} cases, ${rep.summary.identicalSvg} byte-identical SVG)`);
    lines.push("");
    lines.push("| Metric | Base | Head | Δ | Tolerance |");
    lines.push("| --- | ---: | ---: | ---: | --- |");
    const s = rep.summary;
    lines.push(`| meanAbs | ${s.meanAbs.A} | ${s.meanAbs.B} | ${fmtDelta(s.meanAbs.B - s.meanAbs.A)} | +${tolerances.replica.aggMeanAbs} |`);
    lines.push(`| inkIoU | ${s.inkIoU.A} | ${s.inkIoU.B} | ${fmtDelta(s.inkIoU.B - s.inkIoU.A, 5)} | -${tolerances.replica.aggInkIoU} |`);
    lines.push(`| SSIM | ${s.ssim.A} | ${s.ssim.B} | ${fmtDelta(s.ssim.B - s.ssim.A, 6)} | -${tolerances.replica.aggSsim} |`);
    lines.push(`| MAE | ${s.mae.A} | ${s.mae.B} | ${fmtDelta(s.mae.B - s.mae.A, 6)} | +${tolerances.replica.aggMae} |`);
    lines.push(`| foreground IoU | ${s.foregroundIoU.A} | ${s.foregroundIoU.B} | ${fmtDelta(s.foregroundIoU.B - s.foregroundIoU.A, 5)} | -${tolerances.replica.aggFgIoU} |`);
    lines.push(`| gate pass | ${s.gatePass.A} | ${s.gatePass.B} | ${fmtDelta(s.gatePass.B - s.gatePass.A, 0)} | ≥ 0 |`);
    lines.push(`| improved / regressed | — | ${s.improved} / ${s.regressed} | — | — |`);
    lines.push("");
    const regressed = rep.rows.filter(r => r.A && r.B && r.delta && (r.delta.meanAbs > 0.01 || r.delta.inkIoU < -0.001 || (r.A.gate && !r.B.gate)));
    if (regressed.length) {
      lines.push("| Case | meanAbs | inkIoU | SSIM | Gate |");
      lines.push("| --- | ---: | ---: | ---: | --- |");
      for (const r of regressed.slice(0, 30)) lines.push(`| ${r.id} | ${r.A.meanAbs} → ${r.B.meanAbs} (${fmtDelta(r.delta.meanAbs)}) | ${r.A.inkIoU} → ${r.B.inkIoU} (${fmtDelta(r.delta.inkIoU, 5)}) | ${r.A.ssim} → ${r.B.ssim} (${fmtDelta(r.delta.ssim, 6)}) | ${r.A.gate ? "pass" : "fail"} → ${r.B.gate ? "pass" : "fail"} |`);
      lines.push("");
    }
  }
  const cc = rep?.candidateChanges;
  if (cc?.cases) {
    lines.push(`### Candidate changes (${cc.cases}) — reported, not blocking`);
    lines.push("");
    lines.push("Candidate files changed in this PR. The engine-only arm above is the engine verdict; justify candidate changes in the PR description.");
    lines.push("");
    lines.push("| Case | meanAbs | inkIoU | SSIM | Gate |");
    lines.push("| --- | ---: | ---: | ---: | --- |");
    for (const r of cc.rows) lines.push(`| ${r.id} | ${r.base.meanAbs} → ${r.head.meanAbs} (${fmtDelta(r.delta.meanAbs)}) | ${r.base.inkIoU} → ${r.head.inkIoU} (${fmtDelta(r.delta.inkIoU, 5)}) | ${r.base.ssim} → ${r.head.ssim} (${fmtDelta(r.delta.ssim, 6)}) | ${r.base.gate ? "pass" : "fail"} → ${r.head.gate ? "pass" : "fail"} |`);
    lines.push("");
    for (const f of cc.findings) lines.push(`- ${f}`);
    if (cc.findings.length) lines.push("");
  }
  const eff = report.metrics.efficiency;
  if (eff) {
    lines.push("### Efficiency");
    lines.push("");
    lines.push("| Metric | Base | Head | Δ |");
    lines.push("| --- | ---: | ---: | ---: |");
    const s = eff.summary;
    for (const [key, label] of [["compileMs", "compile ms"], ["pptxMs", "PPTX export ms"], ["svgBytes", "SVG bytes"], ["pptxBytes", "PPTX bytes"], ["nodes", "nodes"], ["edges", "edges"], ["lintWarnings", "lint warnings"]]) {
      lines.push(`| ${label} | ${s[key]?.A ?? "—"} | ${s[key]?.B ?? "—"} | ${fmtDelta((s[key]?.B ?? 0) - (s[key]?.A ?? 0), 2)} |`);
    }
    lines.push("");
  }
  const st = report.metrics.structure;
  if (st) {
    const h = st.head || st;
    lines.push("### Quality — structure");
    lines.push("");
    lines.push("| Check | Result |");
    lines.push("| --- | --- |");
    lines.push(`| geometry | ${h.geometry?.pass ?? "?"}/${h.geometry?.measured ?? "?"} pass, ${h.geometry?.clean ?? "?"} clean; overlaps ${h.geometry?.totals?.overlaps ?? "?"}, crossings ${h.geometry?.totals?.crossings ?? "?"}, occluded labels ${h.geometry?.totals?.occludedLabels ?? "?"}, contrast ${h.geometry?.totals?.contrastViolations ?? "?"} |`);
    lines.push(`| layers | ${h.layers?.pass ?? "?"}/${h.layers?.examples ?? "?"} pass |`);
    lines.push(`| gallery audit | ${h.audit?.summary?.ok ?? "?"} ok, ${h.audit?.summary?.warnings ?? "?"} warnings, ${h.audit?.summary?.errors ?? "?"} errors, ${h.audit?.summary?.hybridRenders ?? "?"} hybrid |`);
    lines.push(`| PPTX (DSL) | ${h.pptxDsl?.valid ?? "?"}/${h.pptxDsl?.examples ?? "?"} valid, ${h.pptxDsl?.equations ?? "?"} equations, ${h.pptxDsl?.pictures ?? "?"} pictures |`);
    lines.push(`| PPTX (Scene) | ${h.pptxScene?.skipped ? "skipped: " + h.pptxScene.skipped : `${h.pptxScene?.valid ?? "?"}/${h.pptxScene?.examples ?? "?"} valid, ${h.pptxScene?.equations ?? "?"} equations, ${h.pptxScene?.pictures ?? "?"} pictures`} |`);
    lines.push(`| format parity | ${h.formatParity?.skipped ? "skipped: " + h.formatParity.skipped : `${h.formatParity?.pass ?? "?"}/${h.formatParity?.scenes ?? "?"} pass`} |`);
    lines.push(`| edit stability | ${h.editStability?.error ? "error: " + h.editStability.error : h.editStability?.pass ? "pass" : "fail"} |`);
    lines.push(`| frozen baseline | ${h.baselineCheck?.error ? "error: " + h.baselineCheck.error : h.baselineCheck?.pass ? "pass" : "fail"} |`);
    lines.push("");
  }
  const cap = report.metrics.capability;
  if (cap) {
    lines.push("### Capability");
    lines.push("");
    lines.push("| Metric | Base | Head |");
    lines.push("| --- | ---: | ---: |");
    for (const key of Object.keys(cap.head)) lines.push(`| ${key} | ${cap.base?.[key] ?? "—"} | ${cap.head[key]} |`);
    lines.push("");
  }
  lines.push(`Report: \`${report.artifacts.reportJson}\``);
  return lines.join("\n") + "\n";
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  ensureDir(outDir);
  const env = environmentInfo();
  const chrome = chromePath();
  const ffmpeg = which("ffmpeg");
  const report = {
    kind: "semagram-regression-gate/1",
    generatedAt: new Date().toISOString(),
    mode: freeze ? "freeze" : baselineFile ? "baseline" : "ab",
    base: null,
    head: { ref: opts.head || ".", commit: gitCommit(headDir), engineDigest: null },
    environment: env,
    tolerances,
    metrics: {},
    blockers: [],
    warnings: [],
    tradeoffs: [],
    compensation: null,
    summary: { pass: false },
    artifacts: {},
  };
  let baseInfo = null;
  let baselineData = null;
  try {
    if (baselineFile) {
      baselineData = readJson(baselineFile);
      report.mode = "baseline";
      report.base = { ref: baselineFile, commit: baselineData.createdAt || null, engineDigest: baselineData.engineDigest || "" };
    } else if (!freeze) {
      baseInfo = resolveBase(typeof opts.base === "string" ? opts.base : "origin/main");
      report.base = { ref: baseInfo.ref, commit: baseInfo.commit, engineDigest: engineDigest(baseInfo.dir) };
    }
    buildRoot(headDir, "head");
    report.head.engineDigest = engineDigest(headDir);
    if (freeze) report.base = { ref: "freeze", commit: report.head.commit, engineDigest: report.head.engineDigest };
    if (baselineFile && !report.base.engineDigest) report.base.engineDigest = baselineData?.engineDigest || "";

    const baseDir = baseInfo?.dir || null;
    const workDir = ensureDir(path.join(outDir, "work"));
    const flatAgg = (summary, side) => Object.fromEntries(Object.entries(summary || {}).map(([k, v]) => [k, v?.[side] ?? 0]));
    const findings = [];
    let guard = null;

    // Replica
    if (modules.has("replica")) {
      if (!chrome) throw new Error("Chrome/Edge not found; set CHROME_PATH");
      if (!ffmpeg) throw new Error("ffmpeg not found in PATH");
      const measured = measureReplica({ baseDir, headRoot: headDir, workDir, chrome, ffmpeg });
      report.metrics.replica = { rows: measured.rows, skipped: measured.skipped, summary: measured.summary };
      if (measured.summary.measured === 0) findings.push({ kind: "meta", hard: true, message: "replica: no cases measured (missing references or candidates)" });
      for (const row of measured.rows) {
        if (row.referenceChanged) findings.push({ kind: "meta", hard: true, message: `replica ${row.id}: reference image changed` });
        if (row.candidateChanged && row.A && !row.engineOnly && !row.error) findings.push({ kind: "meta", hard: true, message: `replica ${row.id}: engine-only arm failed` });
      }
      if (freeze) {
        report.metrics.replica.cases = measured.rows.filter(r => r.B).map(r => ({ id: r.id, reference: r.reference, metrics: r.B }));
      } else if (baselineData) {
        const baseCases = baselineCases(baselineData);
        const headCases = measured.rows.filter(r => r.B).map(r => ({ id: r.id, ...r.B }));
        const cmp = compareReplica(baseCases, headCases, tolerances.replica);
        findings.push(...cmp.findings);
        report.warnings.push(...cmp.warnings);
        report.metrics.replica.comparison = cmp.summary;
        report.metrics.replica.summary = { ...measured.summary, ...cmp.summary, skipped: measured.summary.skipped, added: measured.summary.added, errors: measured.summary.errors, identicalSvg: measured.summary.identicalSvg };
        const baseMap = new Map(baseCases.map(c => [c.id, c]));
        report.metrics.replica.rows = measured.rows.map(r => {
          const a = baseMap.get(r.id);
          if (!a || !r.B) return r;
          return {
            ...r, A: a,
            delta: {
              meanAbs: round(r.B.meanAbs - a.meanAbs, 4), inkIoU: round(r.B.inkIoU - a.inkIoU, 5),
              ssim: round(r.B.ssim - a.ssim, 6), mae: round(r.B.mae - a.mae, 6),
              foregroundIoU: round(r.B.foregroundIoU - a.foregroundIoU, 5),
              diffInkPixels: r.B.diffInkPixels - a.diffInkPixels,
              worstTileMean: round(r.B.worstTileMean - a.worstTileMean, 3),
            },
          };
        });
      } else {
        const baseCases = measured.rows.filter(r => r.A).map(r => ({ id: r.id, ...r.A }));
        const engineHeadCases = measured.rows.filter(r => r.A && (r.engineOnly || r.B)).map(r => ({ id: r.id, ...(r.engineOnly || r.B) }));
        const cmp = compareReplica(baseCases, engineHeadCases, tolerances.replica);
        findings.push(...cmp.findings);
        report.warnings.push(...cmp.warnings);
        report.metrics.replica.comparison = cmp.summary;
        report.metrics.replica.summary = { ...measured.summary, ...cmp.summary, skipped: measured.summary.skipped, added: measured.summary.added, errors: measured.summary.errors, identicalSvg: measured.summary.identicalSvg };
        const changed = measured.rows.filter(r => r.candidateChanged && r.A && r.B);
        if (changed.length) {
          const cc = candidateChangeReport(changed, tolerances.replica);
          report.metrics.replica.candidateChanges = cc;
          for (const msg of cc.findings) report.warnings.push(`candidate change: ${msg}`);
        }
      }
    }

    // Efficiency
    if (modules.has("efficiency")) {
      const measured = await measureEfficiency({ baseDir, headRoot: headDir, workDir });
      report.metrics.efficiency = { rows: measured.rows, summary: measured.summary };
      if (measured.rows.length === 0) findings.push({ kind: "meta", hard: true, message: "efficiency: no cases measured" });
      if (!freeze && !baselineData) {
        const baseRows = measured.rows.filter(r => r.A).map(r => ({ id: r.id, ...r.A }));
        const headRows = measured.rows.filter(r => r.B).map(r => ({ id: r.id, ...r.B }));
        const cmp = compareEfficiency(baseRows, headRows, flatAgg(measured.summary, "A"), flatAgg(measured.summary, "B"), tolerances.efficiency);
        findings.push(...cmp.findings);
        report.warnings.push(...cmp.warnings);
        report.metrics.efficiency.comparison = { blockers: cmp.blockers.length };
      } else if (baselineData) {
        const baseRows = baselineData.metrics?.efficiency?.cases || [];
        const headRows = measured.rows.filter(r => r.B).map(r => ({ id: r.id, ...r.B }));
        const baseAgg = flatAgg(baselineData.metrics?.efficiency?.summary, "A");
        const headAgg = flatAgg(measured.summary, "B");
        const cmp = compareEfficiency(baseRows, headRows, baseAgg, headAgg, tolerances.efficiency, { skipTiming: true });
        findings.push(...cmp.findings);
        report.warnings.push(...cmp.warnings);
        const display = {};
        for (const key of Object.keys(measured.summary)) display[key] = { A: baseAgg[key] ?? 0, B: headAgg[key] ?? 0 };
        report.metrics.efficiency.summary = display;
      }
    }

    // Structure
    if (modules.has("structure")) {
      const measured = await measureStructure({ baseDir, headRoot: headDir, workDir });
      report.metrics.structure = measured;
      if (!measured.head?.geometry?.measured) findings.push({ kind: "meta", hard: true, message: "structure: no geometry cases measured" });
      if (!freeze && !baselineData) {
        const cmp = compareStructure(measured.base, measured.head, tolerances.structure);
        for (const msg of cmp.blockers) findings.push({ kind: "structure", hard: true, message: msg });
        report.warnings.push(...cmp.warnings);
      } else if (baselineData) {
        const cmp = compareStructure(baselineData.metrics?.structure, measured.head, tolerances.structure);
        for (const msg of cmp.blockers) findings.push({ kind: "structure", hard: true, message: msg });
        report.warnings.push(...cmp.warnings);
        report.metrics.structure = { base: baselineData.metrics?.structure || null, head: measured.head };
      }
    }

    // Capability rollup
    if (report.metrics.structure) {
      const headCap = capabilitySummary(report.metrics.structure, report.metrics.replica);
      let baseCap = null;
      if (baselineData) baseCap = baselineData.metrics?.capability || null;
      else if (report.metrics.structure.base) {
        const baseReplica = report.metrics.replica ? { summary: { measured: report.metrics.replica.rows.filter(r => r.A).length } } : null;
        baseCap = capabilitySummary(report.metrics.structure.base, baseReplica);
      }
      report.metrics.capability = { base: baseCap, head: headCap };
      if (baseCap && !freeze) {
        const cmp = compareCapability(baseCap, headCap);
        for (const msg of cmp.blockers) findings.push({ kind: "capability", hard: true, message: msg });
      }
    }

    // Baseline guard
    if (!freeze && !baselineData && !noBaselineGuard && baseDir) {
      guard = checkBaselineGuard({
        baseDir, headRoot: headDir,
        baseEngineDigest: report.base.engineDigest, headEngineDigest: report.head.engineDigest, env,
      });
      report.baselineGuard = guard;
      report.warnings.push(...guard.warnings);
    }

    const tradeoffResult = applyTradeoffs(findings, report.metrics, tolerances);
    report.blockers = [...new Set([...tradeoffResult.blockers, ...(guard?.blockers || [])])];
    report.warnings = [...new Set(report.warnings)];
    report.tradeoffs = [...new Map([...tradeoffResult.tradeoffs, ...(guard?.tradeoffs || [])].map(t => [t.message, t])).values()];
    report.compensation = tradeoffResult.compensation;
    report.summary = {
      pass: report.blockers.length === 0,
      blockers: report.blockers.length,
      warnings: report.warnings.length,
      tradeoffs: report.tradeoffs.length,
    };
    report.artifacts = {
      reportJson: path.join(outDir, "report.json"),
      reportMarkdown: path.join(outDir, "report.md"),
    };
    writeJson(report.artifacts.reportJson, report);
    const md = renderMarkdown(report);
    writeText(report.artifacts.reportMarkdown, md);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n", "utf8");

    if (freezeFile) {
      const baseline = {
        kind: "semagram-regression-baseline/1",
        createdAt: new Date().toISOString(),
        engineDigest: report.head.engineDigest,
        environment: env,
        metrics: {
          replica: { summary: report.metrics.replica?.summary, cases: report.metrics.replica?.cases || [] },
          efficiency: { summary: report.metrics.efficiency?.summary, cases: report.metrics.efficiency?.rows?.filter(r => r.B).map(r => ({ id: r.id, kind: r.kind, ...r.B })) || [] },
          structure: report.metrics.structure?.head || null,
          capability: report.metrics.capability?.head || null,
        },
      };
      writeJson(freezeFile, baseline);
      console.log(`Froze baseline ${freezeFile} (engine ${baseline.engineDigest.slice(0, 12)})`);
      console.log(JSON.stringify(report.metrics.capability?.head || {}, null, 2));
      return 0;
    }

    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(`regression gate: ${report.summary.pass ? "PASS" : "FAIL"}  blockers=${report.blockers.length} warnings=${report.warnings.length} tradeoffs=${report.tradeoffs.length}`);
      for (const b of report.blockers) console.log("  BLOCK " + b);
      for (const t of report.tradeoffs) console.log("  tradeoff " + t.message);
      for (const w of report.warnings.slice(0, 10)) console.log("  warn  " + w);
      console.log(`report: ${report.artifacts.reportMarkdown}`);
    }
    return report.summary.pass ? 0 : 1;
  } catch (e) {
    console.error("regression gate error: " + (e.message || e));
    if (opts.json) console.log(JSON.stringify({ ...report, error: String(e.message || e) }, null, 2));
    return 2;
  } finally {
    if (baseInfo) baseInfo.cleanup();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(code => { process.exitCode = code; }).catch(e => { console.error(e); process.exitCode = 2; });
}
