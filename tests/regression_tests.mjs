// Regression gate logic: metric comparison, tolerances, fail-closed behaviour.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  computePixelMetrics,
  compareReplica,
  candidateChangeReport,
  compareEfficiency,
  compareStructure,
  compareCapability,
  checkBaselineGuard,
  applyTradeoffs,
} from "../scripts/regression_gate.mjs";
import { chromePath, which } from "../skills/semagram-figure/scripts/_lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// 1) Pixel metrics on synthetic frames.
{
  const W = 32, H = 32;
  const blank = () => Buffer.alloc(W * H * 4, 255);
  const drawRect = (buf, x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * W + x) * 4;
      buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 255;
    }
  };
  const a = blank(); drawRect(a, 8, 8, 20, 20);
  const same = Buffer.from(a);
  const shifted = blank(); drawRect(shifted, 10, 8, 22, 20);
  const mSame = computePixelMetrics(a, same, W, H);
  assert.equal(mSame.meanAbs, 0);
  assert.equal(mSame.inkIoU, 1);
  assert.equal(mSame.ssim, 1);
  assert.equal(mSame.mae, 0);
  assert.equal(mSame.foregroundIoU, 1);
  assert.equal(mSame.diffInkPixels, 0);
  assert.equal(mSame.gate, true);
  const mShift = computePixelMetrics(a, shifted, W, H);
  assert.ok(mShift.meanAbs > 0, "shifted frame must have non-zero error");
  assert.ok(mShift.ssim < 1, "shifted frame must have lower SSIM");
  assert.ok(mShift.inkIoU < 1, "shifted frame must have lower ink IoU");
  assert.ok(mShift.diffInkPixels > 0, "shifted frame must count differing ink");
}

// 2) Replica comparison: improvement, tolerance, gate loss, missing case.
{
  const base = { id: "A", meanAbs: 8, inkIoU: 0.9, ssim: 0.9, mae: 0.03, foregroundIoU: 0.95, diffInkPixels: 100, worstTileMean: 10, gate: true };
  const head = { ...base };
  assert.equal(compareReplica([base], [head]).blockers.length, 0);
  const improved = compareReplica([base], [{ ...base, meanAbs: 7.5, inkIoU: 0.92, ssim: 0.92, mae: 0.028 }]);
  assert.equal(improved.blockers.length, 0);
  assert.equal(improved.summary.improved, 1);
  const within = compareReplica([base], [{ ...base, meanAbs: 8.02 }]);
  assert.equal(within.blockers.length, 0, "small drift inside tolerance must pass");
  const caseRegression = compareReplica(
    [base, { ...base, id: "B" }],
    [{ ...base, meanAbs: 8.3 }, { ...base, id: "B", meanAbs: 7.7 }],
  );
  assert.ok(caseRegression.blockers.some(b => b.includes("replica A: meanAbs")), "per-case regression must block");
  const gateLost = compareReplica([base], [{ ...base, gate: false }]);
  assert.ok(gateLost.blockers.some(b => b.includes("gate pass lost")), "losing a gate pass must block");
  const missing = compareReplica([base], []);
  assert.ok(missing.blockers.some(b => b.includes("missing in head")), "missing case must block");
  const aggregate = compareReplica([base], [{ ...base, meanAbs: 8.1 }]);
  assert.ok(aggregate.blockers.some(b => b.includes("aggregate: meanAbs")), "aggregate regression must block");
}

// 3) Efficiency comparison: timing, bytes, PPTX structure.
{
  const row = {
    id: "x", compileMs: 10, svgBytes: 1000, nodes: 10, edges: 2, errors: 0, lintWarnings: 0,
    pptxMs: 20, pptxBytes: 5000, pptxShapes: 10, pptxEquations: 2, pptxPictures: 0, pptxIssues: 0, pptxValid: true,
  };
  const agg = {
    compileMs: 10, pptxMs: 20, svgBytes: 1000, pptxBytes: 5000, nodes: 10, edges: 2,
    errors: 0, lintWarnings: 0, pptxIssues: 0, pptxValid: 1, pptxEquations: 2, pptxPictures: 0, pptxShapes: 10,
  };
  assert.equal(compareEfficiency([row], [row], agg, agg).blockers.length, 0);
  const slow = compareEfficiency([row], [{ ...row, compileMs: 15 }], agg, { ...agg, compileMs: 15 });
  assert.ok(slow.blockers.some(b => b.includes("compile time")), "compile time regression must block");
  const slightlySlow = compareEfficiency([row], [{ ...row, compileMs: 10.5 }], agg, { ...agg, compileMs: 10.5 });
  assert.equal(slightlySlow.blockers.length, 0, "compile noise inside tolerance must pass");
  const bigger = compareEfficiency([row], [{ ...row, svgBytes: 1100 }], agg, { ...agg, svgBytes: 1100 });
  assert.ok(bigger.blockers.some(b => b.includes("SVG bytes")), "SVG byte growth must block");
  const slightlyBigger = compareEfficiency([row], [{ ...row, svgBytes: 1020 }], agg, { ...agg, svgBytes: 1020 });
  assert.equal(slightlyBigger.blockers.length, 0, "small byte growth inside tolerance must pass");
  const lostEquation = compareEfficiency([row], [{ ...row, pptxEquations: 1 }], agg, { ...agg, pptxEquations: 1 });
  assert.ok(lostEquation.blockers.some(b => b.includes("PPTX equations")), "lost native equation must block");
  const raster = compareEfficiency([row], [{ ...row, pptxPictures: 1 }], agg, { ...agg, pptxPictures: 1 });
  assert.ok(raster.blockers.some(b => b.includes("PPTX pictures")), "new raster picture must block");
  const invalid = compareEfficiency([row], [{ ...row, pptxValid: false }], agg, { ...agg, pptxValid: 0 });
  assert.ok(invalid.blockers.some(b => b.includes("PPTX validity lost")), "lost PPTX validity must block");
  const errors = compareEfficiency([row], [{ ...row, errors: 1 }], agg, { ...agg, errors: 1 });
  assert.ok(errors.blockers.some(b => b.includes("compile errors")), "new compile error must block");
}

// 3b) Tradeoffs: small quality loss may be compensated by large efficiency gain (and vice versa),
// but hard findings and regressions beyond the soft caps always block.
{
  const baseCase = { id: "A", meanAbs: 8, inkIoU: 0.9, ssim: 0.9, mae: 0.03, foregroundIoU: 0.95, diffInkPixels: 100, worstTileMean: 10, gate: true };
  const effRow = (overrides = {}) => ({
    id: "x", compileMs: 100, svgBytes: 1000, nodes: 10, edges: 2, errors: 0, lintWarnings: 0,
    pptxMs: 200, pptxBytes: 5000, pptxShapes: 10, pptxEquations: 2, pptxPictures: 0, pptxIssues: 0, pptxValid: true,
    ...overrides,
  });
  const effAgg = (overrides = {}) => ({
    compileMs: 100, pptxMs: 200, svgBytes: 1000, pptxBytes: 5000, nodes: 10, edges: 2,
    errors: 0, lintWarnings: 0, pptxIssues: 0, pptxValid: 1, pptxEquations: 2, pptxPictures: 0, pptxShapes: 10,
    ...overrides,
  });
  const metrics = (repSummary, effSummary) => ({
    replica: { summary: repSummary },
    efficiency: { summary: effSummary },
  });
  const effSummary = (overrides = {}) => ({
    compileMs: { A: 100, B: 100 }, pptxMs: { A: 200, B: 200 },
    svgBytes: { A: 1000, B: 1000 }, pptxBytes: { A: 5000, B: 5000 },
    ...overrides,
  });

  // Soft quality regression (+0.3 meanAbs) + 30% faster compile/PPTX export -> accepted.
  const softRep = compareReplica([baseCase], [{ ...baseCase, meanAbs: 8.3 }]);
  assert.ok(softRep.findings.length > 0 && softRep.findings.every(f => !f.hard), "soft quality regression must be marked soft");
  const fastEff = compareEfficiency([effRow()], [effRow({ compileMs: 70, pptxMs: 140 })], effAgg(), effAgg({ compileMs: 70, pptxMs: 140 }));
  assert.equal(fastEff.findings.length, 0, "faster efficiency must not produce findings");
  const fastMetrics = metrics(softRep.summary, effSummary({ compileMs: { A: 100, B: 70 }, pptxMs: { A: 200, B: 140 } }));
  const accepted = applyTradeoffs([...softRep.findings, ...fastEff.findings], fastMetrics);
  assert.equal(accepted.blockers.length, 0, "soft quality loss with large speed gain must pass");
  assert.ok(accepted.tradeoffs.length > 0, "accepted tradeoff must be reported");
  assert.ok(accepted.tradeoffs.every(t => t.compensation.speedImprovement >= 0.2), "tradeoff must record compensation");

  // Same soft quality regression without enough speed/size gain -> blocked.
  const slowEff = compareEfficiency([effRow()], [effRow({ compileMs: 90, pptxMs: 180 })], effAgg(), effAgg({ compileMs: 90, pptxMs: 180 }));
  const slowMetrics = metrics(softRep.summary, effSummary({ compileMs: { A: 100, B: 90 }, pptxMs: { A: 200, B: 180 } }));
  const rejected = applyTradeoffs([...softRep.findings, ...slowEff.findings], slowMetrics);
  assert.ok(rejected.blockers.length > 0, "soft quality loss without compensation must block");
  assert.equal(rejected.tradeoffs.length, 0);

  // Size reduction (>=10%) also compensates a soft quality loss.
  const smallerMetrics = metrics(softRep.summary, effSummary({ svgBytes: { A: 1000, B: 850 } }));
  const smaller = applyTradeoffs(softRep.findings, smallerMetrics);
  assert.equal(smaller.blockers.length, 0, "10%+ size reduction must compensate soft quality loss");
  assert.ok(smaller.tradeoffs.length > 0);

  // Strict mode disables tradeoffs.
  const strict = applyTradeoffs(softRep.findings, fastMetrics, { tradeoff: { enabled: false } });
  assert.ok(strict.blockers.length > 0, "--no-tradeoffs must block soft regressions");
  assert.equal(strict.tradeoffs.length, 0);

  // Quality regression beyond the soft cap blocks even with a huge speed gain.
  const hardRep = compareReplica([baseCase], [{ ...baseCase, meanAbs: 8.7 }]);
  assert.ok(hardRep.findings.some(f => f.hard), "regression beyond soft cap must be hard");
  const hugeSpeed = metrics(hardRep.summary, effSummary({ compileMs: { A: 100, B: 40 }, pptxMs: { A: 200, B: 80 } }));
  const hardRejected = applyTradeoffs(hardRep.findings, hugeSpeed);
  assert.ok(hardRejected.blockers.length > 0, "hard quality regression must block despite speed gain");
  assert.equal(hardRejected.tradeoffs.length, 0);

  // Losing a gate pass is always hard, even with a huge speed gain.
  const gateLost = compareReplica([baseCase], [{ ...baseCase, gate: false }]);
  const gateRejected = applyTradeoffs(gateLost.findings, hugeSpeed);
  assert.ok(gateRejected.blockers.some(b => b.includes("gate pass lost")), "gate pass loss must never be traded away");

  // Soft efficiency regression + quality improvement -> accepted.
  const improvedRep = compareReplica([{ ...baseCase, meanAbs: 8.5 }], [{ ...baseCase, meanAbs: 7.8 }]);
  assert.equal(improvedRep.findings.length, 0, "quality improvement must not produce findings");
  const slowerEff = compareEfficiency([effRow()], [effRow({ compileMs: 125 })], effAgg(), effAgg({ compileMs: 125 }));
  assert.ok(slowerEff.findings.length > 0 && slowerEff.findings.every(f => !f.hard), "25% slowdown must be soft");
  const slowerMetrics = metrics(improvedRep.summary, effSummary({ compileMs: { A: 100, B: 125 } }));
  const qualityCompensated = applyTradeoffs(slowerEff.findings, slowerMetrics);
  assert.equal(qualityCompensated.blockers.length, 0, "quality improvement must compensate a soft efficiency loss");
  assert.ok(qualityCompensated.tradeoffs.length > 0);

  // Efficiency regression beyond the soft cap blocks even with a quality gain.
  const verySlowEff = compareEfficiency([effRow()], [effRow({ compileMs: 150 })], effAgg(), effAgg({ compileMs: 150 }));
  assert.ok(verySlowEff.findings.some(f => f.hard), "50% slowdown must be hard");
  const verySlowMetrics = metrics(improvedRep.summary, effSummary({ compileMs: { A: 100, B: 150 } }));
  const verySlowRejected = applyTradeoffs(verySlowEff.findings, verySlowMetrics);
  assert.ok(verySlowRejected.blockers.length > 0, "hard efficiency regression must block despite quality gain");

  // Structural findings are never compensated.
  const structural = applyTradeoffs([{ kind: "structure", hard: true, message: "structure: overlap" }], fastMetrics);
  assert.ok(structural.blockers.some(b => b.includes("overlap")), "structural regression must never be traded away");
  assert.equal(structural.tradeoffs.length, 0);
}

// 3b) Candidate changes are reported in their own section and never block by themselves.
{
  const base = { id: "C01", meanAbs: 8, inkIoU: 0.9, ssim: 0.9, mae: 0.03, foregroundIoU: 0.95, diffInkPixels: 100, worstTileMean: 10, gate: true };
  const head = { ...base, meanAbs: 12.8, inkIoU: 0.59, ssim: 0.72, mae: 0.05, foregroundIoU: 0.67, diffInkPixels: 11000, worstTileMean: 17 };
  const cc = candidateChangeReport([{ id: "C01", A: base, B: head, delta: { meanAbs: 4.8, inkIoU: -0.31, ssim: -0.18 } }]);
  assert.equal(cc.cases, 1);
  assert.equal(cc.rows[0].id, "C01");
  assert.equal(cc.rows[0].delta.meanAbs, 4.8);
  assert.ok(cc.findings.some(f => f.includes("end-to-end: replica C01: meanAbs")), "candidate change must be reported");
  assert.ok(!("blockers" in cc), "candidate changes carry no blockers");
  const none = candidateChangeReport([]);
  assert.equal(none.cases, 0);
  assert.equal(none.findings.length, 0);
}

// 4) Structure comparison: geometry, layers, audit, PPTX, format parity, edit stability, baseline.
{
  const fixture = () => ({
    geometry: {
      measured: 2, pass: 2, clean: 1,
      totals: { overlaps: 0, crossings: 0, occludedLabels: 0, contrastViolations: 0 },
      advisoryFailures: { crossings: 0, whitespace: 0, alignment: 1, hierarchy: 1, palette: 0, colorblind: 0 },
      failures: [],
      cases: [
        { input: "a.sema", pass: true, clean: true, overlap: 0, crossings: 0, occludedLabels: 0, contrastViolations: 0, advisories: { alignment: true, hierarchy: true } },
        { input: "b.sema", pass: true, clean: false, overlap: 0, crossings: 0, occludedLabels: 0, contrastViolations: 0, advisories: { alignment: false, hierarchy: false } },
      ],
    },
    layers: { examples: 2, pass: 2, failures: [], cases: [{ input: "a.sema", pass: true, total: 10, checks: {} }, { input: "b.sema", pass: true, total: 10, checks: {} }] },
    audit: {
      summary: { examples: 2, renders: 8, ok: 6, warnings: 2, errors: 0, hybridRenders: 0 },
      totalBytes: 2000,
      rows: [{ file: "a.sema", detail: "low", status: "ok", images: 0, bytes: 1000 }, { file: "b.sema", detail: "low", status: "warning", images: 0, bytes: 1000 }],
    },
    pptxDsl: { examples: 2, valid: 2, problems: 0, equations: 3, pictures: 0, shapes: 20, bytes: 9000, cases: [{ id: "a", valid: true, problems: 0, equations: 2, pictures: 0, shapes: 10, bytes: 4500 }, { id: "b", valid: true, problems: 0, equations: 1, pictures: 0, shapes: 10, bytes: 4500 }] },
    pptxScene: { examples: 1, valid: 1, problems: 0, equations: 1, pictures: 0, shapes: 5, bytes: 3000, cases: [{ id: "s", valid: true, problems: 0, equations: 1, pictures: 0, shapes: 5, bytes: 3000 }] },
    formatParity: { scenes: 1, pass: 1, cases: [{ scene: "s", pass: true, ssim: 0.99, mae: 0.005, pdf_image_objects: 0, pdf_drawing_objects: 50, pdf_extractable_text_chars: 400 }] },
    editStability: { pass: true, structurePass: true, edits: [{ kind: "formula", pass: true, changedItems: 1, totalItems: 100, untouchedIdentical: true, renderedDiffPixels: 20, diffInsideRegion: 1 }] },
    baselineCheck: { pass: true, problems: [], changes: [], metrics: { meanAbs: 12.8, inkIoU: 0.76 }, baselineMetrics: { meanAbs: 12.8, inkIoU: 0.76 } },
  });
  const base = fixture();
  assert.equal(compareStructure(base, fixture()).blockers.length, 0);
  const overlap = fixture(); overlap.geometry.totals.overlaps = 1; overlap.geometry.cases[0].overlap = 1;
  assert.ok(compareStructure(base, overlap).blockers.some(b => b.includes("overlap")), "new overlap must block");
  const advisory = fixture(); advisory.geometry.cases[0].advisories.alignment = false;
  assert.ok(compareStructure(base, advisory).blockers.some(b => b.includes("advisory alignment")), "advisory regression must block");
  const added = fixture();
  added.geometry.measured = 3; added.geometry.pass = 3;
  added.geometry.cases.push({ input: "c.scene.json", pass: true, clean: false, overlap: 0, crossings: 0, occludedLabels: 0, contrastViolations: 0, advisories: { alignment: false, hierarchy: false, colorblind: false } });
  added.geometry.advisoryFailures = { crossings: 0, whitespace: 0, alignment: 2, hierarchy: 2, palette: 0, colorblind: 1 };
  assert.equal(compareStructure(base, added).blockers.length, 0, "a new example's own advisories must not block");
  const layer = fixture(); layer.layers.pass = 1; layer.layers.cases[0].pass = false;
  assert.ok(compareStructure(base, layer).blockers.some(b => b.includes("layers: pass")), "layer pass loss must block");
  const audit = fixture(); audit.audit.summary.warnings = 3; audit.audit.rows[0].status = "warning";
  assert.ok(compareStructure(base, audit).blockers.some(b => b.includes("audit: warnings")), "audit warning growth must block");
  const pptx = fixture(); pptx.pptxDsl.equations = 2; pptx.pptxDsl.cases[0].equations = 1;
  assert.ok(compareStructure(base, pptx).blockers.some(b => b.includes("pptx-dsl: equations")), "PPTX equation loss must block");
  const parity = fixture(); parity.formatParity.cases[0].ssim = 0.98;
  assert.ok(compareStructure(base, parity).blockers.some(b => b.includes("format parity: s SSIM")), "format parity SSIM drop must block");
  const edit = fixture(); edit.editStability.pass = false; edit.editStability.edits[0].pass = false;
  assert.ok(compareStructure(base, edit).blockers.some(b => b.includes("edit stability: pass lost")), "edit stability loss must block");
  const frozen = fixture(); frozen.baselineCheck.pass = false; frozen.baselineCheck.problems = ["meanAbs drift"];
  assert.ok(compareStructure(base, frozen).blockers.some(b => b.includes("baseline check: head failed")), "frozen baseline failure must block");
}

// 5) Capability rollup.
{
  const base = { replicaMeasured: 44, geometryPass: 47, auditErrors: 0, pptxValid: 45 };
  assert.equal(compareCapability(base, { ...base }).blockers.length, 0);
  assert.ok(compareCapability(base, { ...base, geometryPass: 46 }).blockers.some(b => b.includes("geometryPass")), "capability count loss must block");
  assert.ok(compareCapability(base, { ...base, auditErrors: 1 }).blockers.some(b => b.includes("auditErrors")), "audit error growth must block");
}

// 5b) Baseline guard: unchanged passes, modified must match the engine and may only improve.
{
  const ENV = { platform: "test", arch: "x64", node: "v20", chrome: "c", ffmpeg: "f", inkscape: "i", python: "p" };
  const structure = () => ({
    geometry: { measured: 1, pass: 1, clean: 1, totals: { overlaps: 0, crossings: 0, occludedLabels: 0, contrastViolations: 0 }, advisoryFailures: {}, failures: [], cases: [{ input: "a", pass: true, clean: true, overlap: 0, crossings: 0, occludedLabels: 0, contrastViolations: 0, advisories: {} }] },
    layers: { examples: 1, pass: 1, failures: [], cases: [{ input: "a", pass: true, total: 1, checks: {} }] },
    audit: { summary: { examples: 1, renders: 1, ok: 1, warnings: 0, errors: 0, hybridRenders: 0 }, totalBytes: 100, rows: [{ file: "a", detail: "low", status: "ok", images: 0, bytes: 100 }] },
    pptxDsl: { examples: 1, valid: 1, problems: 0, equations: 1, pictures: 0, shapes: 1, bytes: 100, cases: [{ id: "a", valid: true, problems: 0, equations: 1, pictures: 0, shapes: 1, bytes: 100 }] },
    pptxScene: { skipped: "test" },
    formatParity: { skipped: "test" },
    editStability: { pass: true, structurePass: true, edits: [] },
    baselineCheck: { pass: true, problems: [], changes: [], metrics: {}, baselineMetrics: {} },
  });
  const baseline = (engineDigest, meanAbs) => ({
    kind: "semagram-regression-baseline/1",
    engineDigest,
    environment: ENV,
    metrics: {
      replica: { summary: {}, cases: [{ id: "A", reference: { sha256: "ref" }, metrics: { meanAbs, inkIoU: 0.9, ssim: 0.9, mae: 0.03, foregroundIoU: 0.95, diffInkPixels: 100, worstTileMean: 10, gate: true } }] },
      efficiency: {
        summary: { compileMs: { A: 10, B: 10 }, pptxMs: { A: 20, B: 20 }, svgBytes: { A: 1000, B: 1000 }, pptxBytes: { A: 5000, B: 5000 }, nodes: { A: 10, B: 10 }, edges: { A: 2, B: 2 }, errors: { A: 0, B: 0 }, lintWarnings: { A: 0, B: 0 }, pptxIssues: { A: 0, B: 0 }, pptxValid: { A: 1, B: 1 }, pptxEquations: { A: 2, B: 2 }, pptxPictures: { A: 0, B: 0 }, pptxShapes: { A: 10, B: 10 } },
        cases: [{ id: "x", compileMs: 10, svgBytes: 1000, nodes: 10, edges: 2, errors: 0, lintWarnings: 0, pptxMs: 20, pptxBytes: 5000, pptxShapes: 10, pptxEquations: 2, pptxPictures: 0, pptxIssues: 0, pptxValid: true }],
      },
      structure: structure(),
      capability: { replicaMeasured: 1, geometryPass: 1, auditErrors: 0, pptxValid: 1 },
    },
  });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-baseline-guard-"));
  const baseDir = path.join(tmp, "base"), headDir = path.join(tmp, "head");
  const rel = "docs/validation/regression/baseline.json";
  const write = (dir, data) => {
    const file = path.join(dir, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
  };
  write(baseDir, baseline("old", 8));
  write(headDir, baseline("old", 8));
  const unchanged = checkBaselineGuard({ baseDir, headRoot: headDir, baseEngineDigest: "old", headEngineDigest: "new", env: ENV });
  assert.equal(unchanged.blockers.length, 0, "unchanged baseline must not block a stale engine digest");
  write(headDir, baseline("wrong", 8));
  const wrongDigest = checkBaselineGuard({ baseDir, headRoot: headDir, baseEngineDigest: "old", headEngineDigest: "new", env: ENV });
  assert.ok(wrongDigest.blockers.some(b => b.includes("engineDigest")), "modified baseline must match the head engine");
  write(headDir, baseline("new", 8.3));
  const worse = checkBaselineGuard({ baseDir, headRoot: headDir, baseEngineDigest: "old", headEngineDigest: "new", env: ENV });
  assert.ok(worse.blockers.some(b => b.includes("baseline: replica A: meanAbs")), "baseline may not be lowered");
  const faster = baseline("new", 8.3);
  faster.metrics.efficiency.summary.compileMs = { A: 5, B: 5 };
  write(headDir, faster);
  const traded = checkBaselineGuard({ baseDir, headRoot: headDir, baseEngineDigest: "old", headEngineDigest: "new", env: ENV });
  assert.equal(traded.blockers.length, 0, "soft baseline regression with large speed gain must be accepted as tradeoff");
  assert.ok((traded.tradeoffs || []).length > 0, "baseline guard must report accepted tradeoff");
  write(headDir, baseline("new", 7.5));
  const better = checkBaselineGuard({ baseDir, headRoot: headDir, baseEngineDigest: "old", headEngineDigest: "new", env: ENV });
  assert.equal(better.blockers.length, 0, "improved baseline must pass");
  fs.rmSync(path.join(headDir, rel));
  const deleted = checkBaselineGuard({ baseDir, headRoot: headDir, baseEngineDigest: "old", headEngineDigest: "new", env: ENV });
  assert.ok(deleted.blockers.some(b => b.includes("deleted")), "deleting the baseline must block");
  fs.rmSync(tmp, { recursive: true, force: true });
}

// 6) CLI smoke test on one benchmark case (needs Chrome + ffmpeg).
{
  const chrome = chromePath();
  const ffmpeg = which("ffmpeg");
  if (!chrome || !ffmpeg) {
    console.log("skip regression gate CLI smoke (Chrome or ffmpeg not found)");
  } else {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-gate-test-"));
    const r = spawnSync(process.execPath, [
      path.join(root, "scripts", "regression_gate.mjs"),
      "--base", "HEAD", "--head", ".", "--cases", "A01", "--modules", "replica",
      "--out", out, "--json",
    ], { cwd: root, encoding: "utf8", timeout: 180000, maxBuffer: 32 * 1024 * 1024 });
    assert.equal(r.status, 0, `gate smoke failed: ${(r.stderr || r.stdout || "").slice(-1200)}`);
    const report = JSON.parse(r.stdout);
    assert.equal(report.summary.pass, true);
    assert.equal(report.metrics.replica.summary.measured, 1);
    assert.ok(fs.existsSync(path.join(out, "report.json")));
    assert.ok(fs.existsSync(path.join(out, "report.md")));
    fs.rmSync(out, { recursive: true, force: true });
  }
}

console.log("regression gate tests passed");
