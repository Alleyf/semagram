// Tooling regression: inspect source map, probe geometry, review hotspot mapping.
// Keeps AI-facing outputs compact (token budget) and deterministic.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const S = path.join(root, "skills", "semagram-figure", "scripts");
const run = (script, args) => spawnSync(process.execPath, [path.join(S, script), ...args], { cwd: root, encoding: "utf8", timeout: 60000 });
const has = c => spawnSync(process.platform === "win32" ? "where" : "which", [c], { encoding: "utf8" }).status === 0;

// 1) inspect scene: compact, never prints outline payloads
const ins = run("inspect.mjs", ["examples/math.prepared.scene.json", "--json"]);
assert.equal(ins.status, 0, ins.stderr);
const rep = JSON.parse(ins.stdout);
assert.equal(rep.kind, "scene");
assert.equal(rep.canvas.w, 600);
assert.equal(rep.total, 4);
assert.ok(ins.stdout.length < 2500, "inspect JSON must stay compact (no outline)");
assert.ok(!/outline/.test(ins.stdout));
assert.equal(rep.elements.find(e => e.id === "heading").type, "text");

// 2) inspect DSL: line numbers + filters + near query
const ins2 = run("inspect.mjs", ["examples/fame_training_framework.sema", "--type", "math,text", "--grep", "Support"]);
assert.equal(ins2.status, 0, ins2.stderr);
const rows = ins2.stdout.trim().split(/\r?\n/);
assert.ok(rows[0].includes("semagram"));
assert.ok(rows.slice(1).every(l => /^L\d+/.test(l)), "DSL rows must carry line numbers");
assert.ok(rows.some(l => l.includes("Support set")));
const near = run("inspect.mjs", ["examples/fame_training_framework.sema", "--near", "100,110", "--limit", "4", "--json"]);
assert.equal(near.status, 0, near.stderr);
const nr = JSON.parse(near.stdout);
assert.ok(nr.elements.length > 0 && nr.elements.every(e => e.dist <= 28));

// 2b) inspect width estimation: px + installed font metrics, not a pt*1.25 guess
{
  const { textWidth } = await import(pathToFileURL(path.join(S, "_elements.mjs")).href);
  const { systemWidth, metricStatus } = await import(pathToFileURL(path.join(root, "bin", "font-metrics.mjs")).href);
  const sample = "Layer-Wise Concept Tokens";
  const fallback = (ch, f) => (Number((/([\d.]+)px/.exec(f) || [])[1]) || 12) * 0.55;
  assert.equal(textWidth(sample, 9.97, false, "Calibri"), systemWidth(sample, "9.97px Calibri", fallback), "inspect text width must match bin/font-metrics");
  systemWidth("iiii", "10px Arial", () => 5.5);
  if (Object.values(metricStatus()).some(v => v === "hmtx")) {
    assert.ok(textWidth("iiii", 10, false, "Arial") < textWidth("WWWW", 10, false, "Arial"), "width estimation must use proportional glyph advances");
  }
  if (process.platform === "win32") {
    const w = textWidth(sample, 9.97, false, "Calibri");
    assert.ok(w > 95 && w < 125, `Calibri 9.97px width should be ~108px, got ${w}`);
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-inspect-"));
  const f = path.join(tmp, "w.sema");
  fs.writeFileSync(f, `canvas w=400 h=120 bg=#ffffff font=calibri\ntext x=20 y=40 size=10 text="${sample}"\n`);
  const r = run("inspect.mjs", [f, "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const el = JSON.parse(r.stdout).elements.find(e => e.type === "text");
  assert.ok(Math.abs(el.w - textWidth(sample, 10, false, "Calibri")) < 0.2, "inspect element width must use the same px metrics");
  const txt = run("inspect.mjs", [f]);
  assert.ok(txt.stdout.includes(" 10px"), "inspect must report text size in px, not pt");
  fs.rmSync(tmp, { recursive: true, force: true });
}

// 3) probe geometry (needs ffmpeg)
if (has("ffmpeg")) {
  const ref = path.join(root, "docs", "assets", "zrllm_paper_ref.png");
  if (fs.existsSync(ref)) {
    const p = run("probe.mjs", [ref, "--json"]);
    assert.equal(p.status, 0, p.stderr);
    const g = JSON.parse(p.stdout);
    assert.equal(g.width, 1131);
    assert.equal(g.height, 376);
    assert.ok(g.palette.length >= 2 && g.blocks.length > 0 && g.textLines.length > 0);
    assert.ok(p.stdout.length < 6000, "probe JSON must stay compact");
    const t = run("probe.mjs", [ref, "--focus", "0,0,300,120"]);
    assert.equal(t.status, 0, t.stderr);
    assert.ok(/focus=0,0,300,120/.test(t.stdout));
  }
} else console.log("skip probe test (ffmpeg not found)");

// 4) hotspot -> element mapping (pure function)
const { mapHotspots } = await import(pathToFileURL(path.join(S, "review.mjs")).href);
const mapped = mapHotspots([{ x: 16, y: 16, diffPx: 50 }], [
  { id: "bg", type: "rect", x: 0, y: 0, w: 200, h: 200, label: "" },
  { id: "label_1", type: "text", x: 10, y: 10, w: 40, h: 20, label: "Query" },
], 16);
assert.equal(mapped[0].near[0].id, "label_1");
assert.equal(mapped[0].near[0].dist, 0);
assert.ok(mapped[0].near.length <= 2);

// 4b) paper/idea brief + automatic top-venue reference picker (offline atlas)
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-brief-"));
  const ideaFile = path.join(tmp, "idea.txt");
  fs.writeFileSync(ideaFile, "Dual-Memory World Model for Long-Horizon LLM Agents\nWe propose a dual-memory framework for LLM agent planning with global task memory and episodic state memory.", "utf8");
  const pb = run("paper_brief.mjs", ["--file", ideaFile, "--out", path.join(tmp, "brief.json"), "--json"]);
  assert.equal(pb.status, 0, pb.stderr);
  const brief = JSON.parse(pb.stdout);
  assert.equal(brief.kind, "idea");
  assert.ok(brief.keywords.includes("agent") && brief.keywords.includes("memory"), JSON.stringify(brief.keywords));
  assert.ok(brief.recommendedPatterns.includes("framework"));
  assert.ok(pb.stdout.length < 6000, "brief JSON must stay compact");
  const rp = run("refpick.mjs", ["--brief", path.join(tmp, "brief.json"), "--k", "3", "--json"]);
  assert.equal(rp.status, 0, rp.stderr);
  const picks = JSON.parse(rp.stdout).picks;
  assert.equal(picks.length, 3);
  assert.equal(picks[0].pattern, "framework");
  assert.ok(picks.some(p => (p.id === "F01" || p.id === "HD06") && p.venue && p.pattern === "framework"));
  assert.ok(picks[0].preview && fs.existsSync(picks[0].preview), "bundled atlas preview must exist");
  assert.ok(picks[0].designGuide.length > 10 && picks[0].matched.length > 0);
  // mechanism outline fields stay present and compact
  assert.ok(brief.mechanism && Array.isArray(brief.mechanism.contributions) && Array.isArray(brief.mechanism.sections));
  assert.ok(Array.isArray(brief.mechanism.equations) && Array.isArray(brief.mechanism.results));

  // reference image -> structured design guide (layout skeleton / tones / palette)
  if (has("ffmpeg")) {
    const ref = path.join(root, "docs", "assets", "zrllm_paper_ref.png");
    if (fs.existsSync(ref)) {
      const rg = run("ref_guide.mjs", ["--ref", ref, "--brief", path.join(tmp, "brief.json"), "--json"]);
      assert.equal(rg.status, 0, rg.stderr);
      const guide = JSON.parse(rg.stdout);
      assert.equal(guide.size.w, 1131);
      assert.ok(guide.layout.columns >= 1 && Array.isArray(guide.layout.panels));
      assert.ok(Array.isArray(guide.tones) && guide.tones.length >= 1, JSON.stringify(guide.tones));
      assert.ok(guide.palette.length >= 2 && guide.borrow.length > 0 && guide.avoid.length > 0);
      assert.ok(rg.stdout.length < 6000, "ref guide JSON must stay compact");
    }
  } else console.log("skip ref_guide test (ffmpeg not found)");

  // mechanism spec -> .sema compiler + detail audit
  const ms = run("mechanism.mjs", []);
  assert.equal(ms.status, 1, "mechanism CLI must require -o output");
  const mechOut = path.join(tmp, "wkm.sema");
  const mc = spawnSync(process.execPath, [path.join(root, "bin", "mechanism.mjs"), path.join(root, "examples", "wkm_mechanism.spec.json"), "-o", mechOut, "--json"], { cwd: root, encoding: "utf8" });
  assert.equal(mc.status, 0, mc.stderr);
  const meta = JSON.parse(mc.stdout);
  assert.ok(meta.micro >= 12 && meta.panels === 3 && meta.width >= 1200, JSON.stringify(meta));
  const dslText = fs.readFileSync(mechOut, "utf8");
  assert.match(dslText, /^# mechanism-stats: /m);
  assert.match(dslText, /^icon name=db /m);
  assert.match(dslText, /^op /m);
  assert.match(dslText, /^math /m);
  assert.ok(!/^card /m.test(dslText), "micro-visual blocks must not compile to text cards");
  const fa = run("figure-audit.mjs", [mechOut, "--json"]);
  assert.equal(fa.status, 0, fa.stderr);
  const faRep = JSON.parse(fa.stdout);
  assert.equal(faRep.pass, true);
  assert.ok(faRep.rich >= 12 && faRep.microTypes >= 6 && faRep.ratio === 1);
  // negative: card-only spec must be rejected as text-box heavy
  const badSpec = path.join(tmp, "cards.spec.json");
  fs.writeFileSync(badSpec, JSON.stringify({ version: 1, panels: [{ id: "p", title: "T", blocks: [
    { type: "card", title: "A", text: "only text" }, { type: "card", title: "B", text: "only text" },
  ] }] }), "utf8");
  const bad = run("figure-audit.mjs", [badSpec, "--json"]);
  assert.equal(bad.status, 1);
  assert.equal(JSON.parse(bad.stdout).pass, false);
  // panels without explicit links get auto flow links between consecutive panels
  const autoSpec = path.join(tmp, "auto.spec.json");
  fs.writeFileSync(autoSpec, JSON.stringify({ version: 1, panels: [
    { id: "a", title: "A", blocks: [
      { type: "tokens", items: ["5056", "C05A"] },
      { type: "heatmap", rows: 3, cols: 4 },
      { type: "bars", categories: ["KitNET", "DT", "IF"], series: [{ name: "ER", values: [0.4, 0.5, 0.6] }] },
    ] },
    { id: "b", title: "B", blocks: [
      { type: "curve", series: [{ name: "loss", values: [0.9, 0.6, 0.4, 0.3] }] },
      { type: "graph", nodes: ["z0", "zt"], edges: [["z0", "zt"]] },
      { type: "formula", expr: "q(z_t | z_{t-1})" },
    ] },
  ] }), "utf8");
  const autoOut = path.join(tmp, "auto.sema");
  const ac = spawnSync(process.execPath, [path.join(root, "bin", "mechanism.mjs"), autoSpec, "-o", autoOut, "--json"], { cwd: root, encoding: "utf8" });
  assert.equal(ac.status, 0, ac.stderr);
  const autoDsl = fs.readFileSync(autoOut, "utf8");
  assert.match(autoDsl, /^path /m, "panels without links must get an auto flow link");
  const autoAudit = run("figure-audit.mjs", [autoOut, "--json"]);
  assert.equal(autoAudit.status, 0, autoAudit.stderr + autoAudit.stdout);
  fs.rmSync(tmp, { recursive: true, force: true });
}

// 5) verify fast mode must never look like a delivery-ready pass
const fastOpen = run("verify.mjs", ["examples/fame_training_framework.sema", "--fast", "--open"]);
assert.equal(fastOpen.status, 1);
assert.match(fastOpen.stderr, /cannot be combined with --open/);
if (has("ffmpeg")) {
  const { chromePath } = await import(pathToFileURL(path.join(S, "_lib.mjs")).href);
  if (chromePath()) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-fast-"));
    const fv = run("verify.mjs", ["examples/fame_training_framework.sema", "--outdir", tmp, "--fast", "--strict"]);
    assert.equal(fv.status, 0, fv.stderr + fv.stdout);
    assert.match(fv.stdout, /\[FAST: PPTX audit skipped/);
    const fr = JSON.parse(fs.readFileSync(path.join(tmp, "report.json"), "utf8"));
    assert.equal(fr.mode, "fast");
    assert.equal(fr.deliveryReady, false);
    assert.ok(fr.steps.some(s => s.name === "pptx-audit" && s.ok === null && /--fast/.test(s.detail)));
    assert.ok(fr.steps.some(s => s.name === "geometry" && typeof s.ok === "boolean" && /overlap=/.test(s.detail)), "verify reports the L1 geometry step");
    // --design: reference-guided design keeps pixel review advisory, so --strict does not fail on replica thresholds;
    // the mechanism-detail audit must pass for generated figures.
    const dv = run("verify.mjs", ["examples/wkm_mechanism.sema", "--ref", "skills/semagram-figure/references/atlas/F01.webp", "--outdir", tmp, "--fast", "--design", "--strict"]);
    assert.equal(dv.status, 0, dv.stderr);
    const dr = JSON.parse(fs.readFileSync(path.join(tmp, "report.json"), "utf8"));
    assert.equal(dr.reviewMode, "design");
    assert.ok(dr.steps.some(s => s.name === "review(design)" && s.ok === null && /advisory/.test(s.detail)));
    assert.ok(dr.steps.some(s => s.name === "detail-audit" && s.ok === true && /micro=/.test(s.detail)));
    assert.ok(dr.detailAudit && dr.detailAudit.pass === true);
    // text-box-heavy figure fails the detail gate under --design --strict
    const bv = run("verify.mjs", ["examples/wkm_agent_planning.sema", "--outdir", tmp, "--fast", "--design", "--strict"]);
    assert.equal(bv.status, 1);
    const br = JSON.parse(fs.readFileSync(path.join(tmp, "report.json"), "utf8"));
    assert.ok(br.steps.some(s => s.name === "detail-audit" && s.ok === false));
    assert.equal(br.detailAudit.pass, false);
    // complexity gate: a dense heatmap rasterises to one <image>; a gapped grid of 1600 rects is over the limit
    const dense = path.join(tmp, "dense.sema");
    const vals = Array.from({ length: 40 * 40 }, (_, i) => (i % 7) / 6).join(",");
    fs.writeFileSync(dense, `canvas w=200 h=200 bg=#ffffff\nheatmap x=10 y=10 w=120 h=120 cols=40 rows=40 gap=0 rx=0 pad=0 values="${vals}"\n`);
    const denseSvg = path.join(tmp, "dense.svg");
    const dc = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), dense, "-o", denseSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
    assert.equal(dc.status, 0, dc.stderr);
    const denseText = fs.readFileSync(denseSvg, "utf8");
    assert.equal((denseText.match(/<rect data-prim="heatmap"/g) || []).length, 0, "a dense heatmap must not emit one rect per cell");
    assert.equal((denseText.match(/<image data-prim="heatmap"/g) || []).length, 1, "a dense heatmap must emit one raster image");
    const sparse = path.join(tmp, "sparse.sema");
    fs.writeFileSync(sparse, `canvas w=200 h=200 bg=#ffffff\nheatmap x=10 y=10 w=120 h=120 cols=4 rows=3 gap=1 rx=0 pad=0\n`);
    const sparseSvg = path.join(tmp, "sparse.svg");
    spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), sparse, "-o", sparseSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
    assert.equal((fs.readFileSync(sparseSvg, "utf8").match(/<rect data-prim="heatmap"/g) || []).length, 12, "a sparse heatmap keeps one editable rect per cell");
    const gapped = path.join(tmp, "gapped.sema");
    fs.writeFileSync(gapped, `canvas w=200 h=200 bg=#ffffff\nheatmap x=10 y=10 w=120 h=120 cols=40 rows=40 gap=1 rx=0 pad=0\n`);
    const cv = run("verify.mjs", [gapped, "--outdir", path.join(tmp, "cx"), "--fast", "--design", "--strict", "--no-detail", "--no-style"]);
    assert.equal(cv.status, 1, "1600 rects must fail the complexity gate");
    const cr = JSON.parse(fs.readFileSync(path.join(tmp, "cx", "report.json"), "utf8"));
    assert.equal(cr.complexity.ok, false);
    assert.ok(cr.complexity.primitives >= 1600);
    fs.rmSync(tmp, { recursive: true, force: true });
  } else console.log("skip verify fast-mode test (Chrome not found)");
} else console.log("skip verify fast-mode test (ffmpeg not found)");

import { compare } from "../skills/semagram-figure/scripts/rsi.mjs";
{
  const a = {compile:{ok:true},pptxAudit:{valid:true,equations:2,pictures:1},review:{ref:'independent',meanAbs:16,inkIoU:.6,diffInkPixels:50,tiles:Array.from({length:12},()=>({mean:16,mismatch:4}))}};
  const b = structuredClone(a);
  assert.equal(compare(a,b),'keep-baseline');
  b.review.meanAbs=13;
  assert.equal(compare(a,b),'iterate-below-threshold');
  b.review.pass=true;
  assert.equal(compare(a,b),'review-improvement');
  b.review.tiles[3].mismatch++;
  assert.equal(compare(a,b),'reject-local');
  b.review.inkIoU=.5;
  assert.equal(compare(a,b),'reject-global');
  b.pptxAudit.pictures++;
  assert.equal(compare(a,b),'inspect-editability');
}
// 6) frozen replica baseline and edit-stability regression (needs Chrome + ffmpeg)
const { chromePath } = await import(pathToFileURL(path.join(S, "_lib.mjs")).href);
if (has("ffmpeg") && chromePath()) {
  const baselineScript = path.join(root, "scripts", "baseline.mjs");
  const baseRun = args => spawnSync(process.execPath, [baselineScript, ...args], { cwd: root, encoding: "utf8", timeout: 120000 });
  const baselineFile = path.join(root, "docs", "validation", "baselines", "zrllm_reference_reconstruction.json");
  if (fs.existsSync(baselineFile)) {
    const bc = baseRun(["check", "--baseline", baselineFile, "--json"]);
    assert.equal(bc.status, 0, bc.stderr + bc.stdout);
    const br = JSON.parse(bc.stdout);
    assert.equal(br.pass, true);
    assert.equal(br.problems.length, 0);
    // a rewritten source is refused unless the drift is explicitly accepted
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-baseline-"));
    fs.copyFileSync(path.join(root, "docs", "validation", "zrllm_reference_reconstruction", "reference.png"), path.join(tmp, "ref.png"));
    const scene = JSON.parse(fs.readFileSync(path.join(root, "examples", "zrllm_reference_reconstruction.scene.json"), "utf8"));
    fs.writeFileSync(path.join(tmp, "src.json"), JSON.stringify(scene), "utf8");
    const local = JSON.parse(fs.readFileSync(baselineFile, "utf8"));
    local.input = "src.json"; local.reference = "ref.png";
    local.digests.input = "0".repeat(64);
    fs.writeFileSync(path.join(tmp, "base.json"), JSON.stringify(local), "utf8");
    const refused = baseRun(["check", "--baseline", path.join(tmp, "base.json")]);
    assert.equal(refused.status, 1);
    assert.match(refused.stdout, /source digest changed/);
    const accepted = baseRun(["check", "--baseline", path.join(tmp, "base.json"), "--allow-source-change", "--json"]);
    assert.equal(accepted.status, 0, accepted.stderr);
    assert.ok(JSON.parse(accepted.stdout).changes.some(c => /source digest changed/.test(c)));
    fs.rmSync(tmp, { recursive: true, force: true });
  } else console.log("skip baseline test (baseline not frozen)");
  const { runEditStability } = await import(pathToFileURL(path.join(root, "scripts", "edit_stability.mjs")).href);
  const es = await runEditStability(path.join(root, "examples", "land_replica", "land_replica.sema"));
  assert.equal(es.pass, true, JSON.stringify(es.edits.filter(e => !e.pass)));
  assert.deepEqual(es.edits.map(e => e.kind), ["formula", "group", "photo"]);
  for (const e of es.edits) {
    assert.equal(e.untouchedIdentical, true);
    assert.ok(e.diffInsideRegion >= 0.99, `${e.kind} edit leaked outside its region`);
  }
  assert.equal(es.edits[0].changedItems, 1);
  assert.equal(es.edits[1].changedItems, 64);
  assert.equal(es.structure.pass, true);
  fs.rmSync(es.artifacts, { recursive: true, force: true });
} else console.log("skip baseline/edit-stability tests (ffmpeg and Chrome required)");
// 7) mixed (raster) Scene candidates are evaluable only in raster mode; delivery stays vector-only
{
  const mixed = path.join(root, "benchmark", "candidates", "HD02.scene.json");
  if (fs.existsSync(mixed)) {
    const vector = run("compile.mjs", [mixed, "-o", path.join(os.tmpdir(), "semagram-mixed.svg")]);
    assert.notEqual(vector.status, 0, "a Scene with image nodes must be refused in vector-only mode");
    const raster = run("compile.mjs", [mixed, "-o", path.join(os.tmpdir(), "semagram-mixed.svg"), "--raster"]);
    assert.equal(raster.status, 0, raster.stderr);
    assert.match(raster.stdout, /OK scene/);
  } else console.log("skip mixed-scene test (benchmark candidate missing)");
}
// 8) style audit: typographic scale, stroke/radius consistency and near-miss alignment
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-style-"));
  const sema = path.join(tmp, "noisy.sema");
  const rows = [];
  for (let i = 0; i < 9; i++) rows.push(`text x=${10 + i * 0.7} y=${20 + i * 14} size=${8 + i} text="t${i}"`);
  for (let i = 0; i < 12; i++) rows.push(`rect x=${12 + i * 0.6} y=${140 + i * 20} w=40 h=12 rx=${(i % 7) + 1} fill=#dbeafe stroke=#1e293b sw=${0.8 + (i % 7) * 0.3}`);
  fs.writeFileSync(sema, `canvas w=300 h=320 bg=#ffffff\n` + rows.join("\n"));
  const svgOut = path.join(tmp, "noisy.svg");
  const comp = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), sema, "-o", svgOut], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(comp.status, 0, comp.stderr);
  const res = auditStyle(sema, svgOut);
  assert.ok(res.typeSizes > 7, `expected >7 distinct type sizes, got ${res.typeSizes}`);
  assert.ok(res.warnings.some((w) => w.startsWith("typeSizes=")), "style audit must flag too many type sizes");
  assert.ok(res.warnings.some((w) => w.startsWith("strokeWidths=")), "style audit must flag too many stroke widths");
  assert.ok(res.warnings.some((w) => w.startsWith("radii=")), "style audit must flag too many radii");
  assert.ok(res.nearAlign > 12 && res.warnings.some((w) => w.startsWith("nearAlign=")), `style audit must flag near-miss alignment (got ${res.nearAlign})`);
  const clean = path.join(tmp, "clean.sema");
  fs.writeFileSync(clean, `canvas w=300 h=120 bg=#ffffff\ntext x=20 y=30 size=14 text="Title"\ntext x=20 y=60 size=11 text="body"\nrect x=20 y=70 w=120 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=1.2\nrect x=160 y=70 w=120 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=1.2`);
  const ok = auditStyle(clean);
  assert.ok(!ok.warnings.some((w) => /^(typeSizes|strokeWidths|radii|nearAlign)=/.test(w)), `clean figure must not trip the scale checks: ${ok.warnings.join(" | ")}`);
  // canvas snap=4 rounds the compiled geometry, so the near-miss check must round the same way
  const snapped = path.join(tmp, "snapped.sema");
  fs.writeFileSync(snapped, `canvas w=300 h=120 bg=#ffffff snap=4\n` + Array.from({ length: 10 }, (_, i) => `rect x=${13 + i * 0.7} y=${20 + i * 9} w=40 h=12 rx=4 fill=#dbeafe stroke=#1e293b sw=1.2`).join("\n"));
  const snapRes = auditStyle(snapped);
  assert.ok(snapRes.nearAlign <= 2, `snap=4 must not report near-miss alignment (got ${snapRes.nearAlign})`);
  // icon internals carry their own 24x24 stroke widths and must not inflate the figure's count
  const iconSema = path.join(tmp, "icon.sema");
  fs.writeFileSync(iconSema, `canvas w=200 h=100 bg=#ffffff
icon kind=cpu x=20 y=20 size=24
icon kind=cloud x=60 y=20 size=24
rect x=20 y=60 w=80 h=20 rx=4 fill=#dbeafe stroke=#1e293b sw=1.2`);
  const iconSvg = path.join(tmp, "icon.svg");
  const iconComp = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), iconSema, "-o", iconSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(iconComp.status, 0, iconComp.stderr);
  const iconRes = auditStyle(iconSema, iconSvg);
  assert.equal(iconRes.strokeWidths, 1, `icon internals must not count as figure stroke widths (got ${iconRes.strokeWidths})`);
  // dedicated db/gpu/server/lock/clock icons wrap their shapes in data-prim="icon"; their internal
  // stroke widths and radii must not inflate the figure's scale
  const specialIconSema = path.join(tmp, "special_icons.sema");
  fs.writeFileSync(specialIconSema, `canvas w=400 h=160 bg=#ffffff
icon kind=db x=20 y=20 size=40 color=#2563eb style=duotone
icon kind=gpu x=80 y=20 size=40 color=#2563eb style=duotone
icon kind=server x=140 y=20 size=40 color=#2563eb style=duotone
icon kind=lock x=200 y=20 size=40 color=#2563eb style=duotone
icon kind=clock x=260 y=20 size=40 color=#2563eb style=duotone
rect x=20 y=100 w=80 h=20 rx=4 fill=#dbeafe stroke=#1e293b sw=1.2`);
  const specialIconSvg = path.join(tmp, "special_icons.svg");
  const specialIconComp = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), specialIconSema, "-o", specialIconSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(specialIconComp.status, 0, specialIconComp.stderr);
  const specialIconRes = auditStyle(specialIconSema, specialIconSvg);
  assert.equal(specialIconRes.strokeWidths, 1, `special icon internals must not count as figure stroke widths (got ${specialIconRes.strokeWidths})`);
  assert.equal(specialIconRes.radii, 1, `special icon internals must not count as figure radii (got ${specialIconRes.radii})`);
  // formula internals (scripts, fractions, limits, roots) must not inflate the type scale
  const mathSema = path.join(tmp, "math.sema");
  fs.writeFileSync(mathSema, `canvas w=320 h=160 bg=#ffffff
text x=20 y=30 size=14 text="Title"
text x=20 y=60 size=11 text="body"
math x=20 y=100 size=16 expr="\\sum_{k=1}^{3} \\frac{x_k^2}{\\sqrt{y_k}}"
math x=20 y=140 size=12 expr="a_i + b^2"`);
  const mathSvg = path.join(tmp, "math.svg");
  const mathComp = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), mathSema, "-o", mathSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(mathComp.status, 0, mathComp.stderr);
  const mathRes = auditStyle(mathSema, mathSvg);
  assert.equal(mathRes.typeSizes, 4, `math internals must not add type sizes (got ${mathRes.typeSizes})`);
  // standalone .sema runs auto-compile a temporary SVG so SVG-level checks still run
  const autoRes = auditStyle(sema);
  assert.equal(autoRes.svgChecks, true, "standalone .sema must auto-compile for SVG-level checks");
  assert.ok(autoRes.typeSizes > 7 && autoRes.warnings.some((w) => w.startsWith("typeSizes=")), "standalone .sema must report SVG-level type sizes");
  const cliAuto = run("style-audit.mjs", [sema, "--json"]);
  assert.equal(cliAuto.status, 0, cliAuto.stderr);
  const cliAutoRep = JSON.parse(cliAuto.stdout);
  assert.equal(cliAutoRep.svgChecks, true, "style-audit CLI with only .sema must run SVG-level checks");
  assert.ok(cliAutoRep.typeSizes > 7);
  // #475569 is the STYLE_GUIDE weak-text token, not a gray annotation; #94a3b8 still counts as gray
  const graySema = path.join(tmp, "gray.sema");
  fs.writeFileSync(graySema, `canvas w=800 h=200 bg=#ffffff
text x=20 y=30 size=12 color=#475569 text="tick 1"
text x=20 y=50 size=12 color=#475569 text="tick 2"
text x=20 y=70 size=12 color=#475569 text="tick 3"
text x=20 y=90 size=12 color=#475569 text="tick 4"
text x=20 y=110 size=12 color=#475569 text="tick 5"
text x=20 y=130 size=12 color=#475569 text="tick 6"
text x=20 y=150 size=12 color=#111827 text="ink"
text x=20 y=170 size=12 color=#94a3b8 text="gray"`);
  const graySvg = path.join(tmp, "gray.svg");
  const grayComp = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), graySema, "-o", graySvg], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(grayComp.status, 0, grayComp.stderr);
  const grayRes = auditStyle(graySema, graySvg);
  assert.equal(grayRes.grayTextPct, 13, `#475569 must be excluded from gray text (got ${grayRes.grayTextPct}%)`);
  assert.ok(!grayRes.warnings.some((w) => w.startsWith("grayText=")));
  // median text threshold: single-column 760–900px uses 1.15%W, double-column 1100–1400px uses 1.0%W
  const wideSema = path.join(tmp, "wide.sema");
  fs.writeFileSync(wideSema, `canvas w=1200 h=200 bg=#ffffff\ntext x=20 y=40 size=12 text="wide body"\n`);
  const wideSvg = path.join(tmp, "wide.svg");
  spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), wideSema, "-o", wideSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
  const wideRes = auditStyle(wideSema, wideSvg);
  assert.equal(wideRes.medianTextThreshold, 1, "double-column canvas must use the 1.0% threshold");
  assert.equal(wideRes.medianTextPctW, 1);
  assert.ok(!wideRes.warnings.some((w) => w.startsWith("type=1:")), `12px on a 1200px canvas is 1.0%W and must pass: ${wideRes.warnings.join(" | ")}`);
  const wideSmall = path.join(tmp, "wide_small.sema");
  fs.writeFileSync(wideSmall, `canvas w=1200 h=200 bg=#ffffff\ntext x=20 y=40 size=11 text="wide small"\n`);
  const wideSmallSvg = path.join(tmp, "wide_small.svg");
  spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), wideSmall, "-o", wideSmallSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
  const wideSmallRes = auditStyle(wideSmall, wideSmallSvg);
  assert.ok(wideSmallRes.warnings.some((w) => w.startsWith("type=1:")), "11px on a 1200px canvas is below 1.0%W");
  const narrowSema = path.join(tmp, "narrow.sema");
  fs.writeFileSync(narrowSema, `canvas w=800 h=200 bg=#ffffff\ntext x=20 y=40 size=9 text="narrow small"\n`);
  const narrowSvg = path.join(tmp, "narrow.svg");
  spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), narrowSema, "-o", narrowSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
  const narrowRes = auditStyle(narrowSema, narrowSvg);
  assert.equal(narrowRes.medianTextThreshold, 1.15, "single-column canvas must use the 1.15% threshold");
  assert.ok(narrowRes.warnings.some((w) => w.startsWith("type=1:")), "9px on an 800px canvas is below 1.15%W");
  // generated Method Figures (canvas figure=method|data) hold to the 1.5%W median text floor
  const genSema = path.join(tmp, "gen_scale.sema");
  fs.writeFileSync(genSema, `canvas w=1000 h=300 bg=#ffffff figure=method\ntext x=20 y=40 size=14.5 text="a"\ntext x=20 y=80 size=14.5 text="b"\ntext x=20 y=120 size=14.5 text="c"\n`);
  const genRes = auditStyle(genSema);
  assert.equal(genRes.minTextScale, 1.5, "canvas figure=method must use the 1.5%W text floor");
  assert.ok(genRes.warnings.some((w) => w.startsWith("textScale=")), "1.45%W median text must warn on a generated Method Figure");
  const plainSema = path.join(tmp, "plain_scale.sema");
  fs.writeFileSync(plainSema, `canvas w=1000 h=300 bg=#ffffff\ntext x=20 y=40 size=14.5 text="a"\ntext x=20 y=80 size=14.5 text="b"\ntext x=20 y=120 size=14.5 text="c"\n`);
  const plainRes = auditStyle(plainSema);
  assert.equal(plainRes.minTextScale, 1.4, "plain canvases keep the 1.4%W text floor");
  assert.ok(!plainRes.warnings.some((w) => w.startsWith("textScale=")), "1.45%W median text passes the 1.4%W floor");
  // dots legend: new legend words or a text within 24px of a dot count as a legend
  const dotRows = Array.from({ length: 6 }, (_, i) => `circle cx=${40 + i * 30} cy=40 r=5 fill=#1d4ed8 stroke=#1e293b`);
  const dotsSema = path.join(tmp, "dots.sema");
  fs.writeFileSync(dotsSema, `canvas w=300 h=120 bg=#ffffff\n` + dotRows.join("\n"));
  const dotsRes = auditStyle(dotsSema);
  assert.ok(dotsRes.warnings.some((w) => w.startsWith("dots=")), "dots without legend must warn");
  const dotsNear = path.join(tmp, "dots_near.sema");
  fs.writeFileSync(dotsNear, `canvas w=300 h=120 bg=#ffffff\n` + dotRows.join("\n") + `\ntext x=44 y=44 size=10 text="Ours"`);
  const dotsNearRes = auditStyle(dotsNear);
  assert.ok(!dotsNearRes.warnings.some((w) => w.startsWith("dots=")), "a text within 24px of a dot counts as a legend");
  const dotsWord = path.join(tmp, "dots_word.sema");
  fs.writeFileSync(dotsWord, `canvas w=300 h=120 bg=#ffffff\n` + dotRows.join("\n") + `\ntext x=220 y=100 size=10 text="Dataset"`);
  const dotsWordRes = auditStyle(dotsWord);
  assert.ok(!dotsWordRes.warnings.some((w) => w.startsWith("dots=")), "dataset/method/baseline/ours/model legend words must count");
  // stroke-width stats skip stroke="none" and internal atom widths (vec/curve/bars); tokens sw is author-level
  const swSema = path.join(tmp, "sw.sema");
  fs.writeFileSync(swSema, `canvas w=420 h=320 bg=#ffffff
rect x=20 y=20 w=80 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=1.2
rect x=120 y=20 w=80 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=1.8
rect x=220 y=20 w=80 h=30 rx=4 fill=#dbeafe stroke="none" sw=3.0
vec x=20 y=80 n=4 cw=12 ch=12 fill=#dbeafe stroke=#1e293b
curve x=20 y=120 w=160 h=100 values="1,2,3" stroke=#1d4ed8
bars x=220 y=120 w=140 h=100 values="3,5,2"
tokens x=20 y=260 items="a,b" w=30 h=20 gap=4 fill=#dbeafe stroke=#1e293b sw=1.4`);
  const swSvg = path.join(tmp, "sw.svg");
  const swComp = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), swSema, "-o", swSvg], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(swComp.status, 0, swComp.stderr);
  const swRes = auditStyle(swSema, swSvg);
  assert.equal(swRes.strokeWidths, 3, `only author stroke widths (1.2, 1.8, tokens 1.4) count; got ${swRes.strokeWidths}`);
  // dashboard-smell checks: header bars, identical white card grid, missing flow arrows, saturated hues
  const dashSema = path.join(tmp, "dashboard.sema");
  fs.writeFileSync(dashSema, `canvas w=900 h=600 bg=#ffffff
panel x=20 y=20 w=260 h=180 fill=#eaf4ff stroke=#1e293b sw=1.5 rx=14 title="A" title_style=bar
panel x=300 y=20 w=260 h=180 fill=#e9f8ee stroke=#1e293b sw=1.5 rx=14 title="B" title_style=bar
panel x=580 y=20 w=260 h=180 fill=#fff6df stroke=#1e293b sw=1.5 rx=14 title="C" title_style=bar
rect x=20 y=240 w=260 h=30 fill=#1d4ed8
rect x=20 y=300 w=120 h=80 rx=10 fill=#ffffff stroke=#1e293b
rect x=160 y=300 w=120 h=80 rx=10 fill=#ffffff stroke=#1e293b
rect x=300 y=300 w=120 h=80 rx=10 fill=#ffffff stroke=#1e293b
rect x=440 y=300 w=120 h=80 rx=10 fill=#ffffff stroke=#1e293b
rect x=580 y=300 w=120 h=80 rx=10 fill=#ffffff stroke=#1e293b`);
  const dashRes = auditStyle(dashSema);
  assert.ok(dashRes.headerBars >= 4 && dashRes.warnings.some((w) => w.startsWith("headerBars=")), `dashboard header bars must warn (got ${dashRes.headerBars})`);
  assert.equal(dashRes.cardGrid, 5, `five identical white cards must be counted (got ${dashRes.cardGrid})`);
  assert.ok(dashRes.warnings.some((w) => w.startsWith("cardGrid=")), "identical white card grid must warn");
  assert.equal(dashRes.flowArrows, 0, "no arrows must count as zero flow arrows");
  assert.ok(dashRes.warnings.some((w) => w.startsWith("flowArrows=")), "missing flow arrows must warn");
  const paperSema = path.join(tmp, "paper.sema");
  fs.writeFileSync(paperSema, `canvas w=900 h=420 bg=#ffffff
panel x=20 y=20 w=300 h=160 fill=#eaf4ff stroke=#1e293b sw=1.5 rx=14 title="Input" title_style=text accent=#1d4ed8
panel x=560 y=20 w=320 h=160 fill=#e9f8ee stroke=#1e293b sw=1.5 rx=14 title="Output" title_style=line
line x1=330 y1=100 x2=550 y2=100 arrow=end label="encode"
path d="M 550 140 Q 440 180 330 140" arrow=end label="feedback"
rect x=20 y=240 w=180 h=90 rx=10 fill=#ffffff stroke=#1e293b
rect x=240 y=240 w=260 h=70 rx=10 fill=#ffffff stroke=#1e293b`);
  const paperRes = auditStyle(paperSema);
  assert.equal(paperRes.headerBars, 0, `title_style=text/line must not count as header bars (got ${paperRes.headerBars})`);
  assert.ok(paperRes.cardGrid < 5, "non-identical cards must not trip cardGrid");
  assert.equal(paperRes.flowArrows, 2, `two cross-panel arrows must count (got ${paperRes.flowArrows})`);
  assert.ok(!paperRes.warnings.some((w) => /^(headerBars|cardGrid|flowArrows)=/.test(w)), `paper-style figure must not trip dashboard checks: ${paperRes.warnings.join(" | ")}`);
  const hueSema = path.join(tmp, "hues.sema");
  fs.writeFileSync(hueSema, `canvas w=600 h=200 bg=#ffffff
` + ["#dc2626", "#ea580c", "#16a34a", "#1d4ed8", "#7c3aed"].flatMap((c, i) => [
    `rect x=${20 + i * 110} y=20 w=80 h=40 rx=4 fill=${c} stroke=#1e293b`,
    `rect x=${20 + i * 110} y=80 w=80 h=40 rx=4 fill=${c} stroke=#1e293b`,
  ]).join("\n"));
  const hueRes = auditStyle(hueSema);
  assert.ok(hueRes.saturatedHues > 4, `five saturated hue families must be counted (got ${hueRes.saturatedHues})`);
  assert.ok(hueRes.warnings.some((w) => w.startsWith("hues=")), "more than four saturated hue families must warn");
  // paper-figure style checks (round 12 hard rules): white cards, dashed zones, step badges,
  // examples/illustrations, generic icons, placeholder tokens, shadow/radius discipline, pixel shares
  const paperStyle = path.join(tmp, "paper_style.sema");
  fs.writeFileSync(paperStyle, `canvas w=900 h=420 bg=#ffffff
panel x=20 y=20 w=300 h=180 fill=#eaf4ff stroke=#1e293b sw=1.5 rx=14 title="Input" title_style=text accent=#1d4ed8
panel x=560 y=20 w=320 h=180 fill=#e9f8ee stroke=#1e293b sw=1.5 rx=14 title="Output" title_style=line
line x1=330 y1=100 x2=550 y2=100 arrow=end label="encode"
path d="M 550 140 Q 440 180 330 140" arrow=end label="feedback"
line x1=450 y1=20 x2=450 y2=200 dash="3,3" stroke=#475569 sw=1.2
illustration kind=step_badge x=30 y=30 size=26 n=1
illustration kind=step_badge x=570 y=30 size=26 n=2
illustration kind=file_stack x=60 y=90 size=64 n=3
chip_row x=200 y=100 items="5056,C05A" w=44 h=22 gap=6
rect x=20 y=240 w=180 h=90 rx=10 fill=#ffffff stroke=#1e293b
rect x=240 y=240 w=260 h=70 rx=10 fill=#ffffff stroke=#1e293b`);
  const paperStyleRes = auditStyle(paperStyle);
  assert.equal(paperStyleRes.whiteCards, 2, `two white data cards must be counted (got ${paperStyleRes.whiteCards})`);
  assert.ok(paperStyleRes.dashedZones >= 1, "dashed separator must be counted");
  assert.equal(paperStyleRes.stepBadges, 2, `two step badges must be counted (got ${paperStyleRes.stepBadges})`);
  assert.ok(paperStyleRes.customIllustrations >= 3, "illustrations must be counted");
  assert.equal(paperStyleRes.placeholderTokens, 0, "real tokens must not count as placeholders");
  assert.ok(!paperStyleRes.warnings.some((w) => /^(whiteCards|dashedZones|stepBadges|artifacts|genericIcons|placeholderTokens|shadowDensity|rxUniformity|pastelArea|satArea)=/.test(w)), `paper-style figure must not trip the round 12 checks: ${paperStyleRes.warnings.join(" | ")}`);
  const dashSmell = path.join(tmp, "dash_smell.sema");
  fs.writeFileSync(dashSmell, `canvas w=900 h=420 bg=#ffffff
panel x=20 y=20 w=300 h=180 fill=#eaf4ff stroke=#1e293b sw=1.5 rx=14 title="A" title_style=text
panel x=560 y=20 w=320 h=180 fill=#e9f8ee stroke=#1e293b sw=1.5 rx=14 title="B" title_style=text
rect x=20 y=240 w=120 h=80 rx=10 fill=#ffffff stroke=#1e293b
rect x=160 y=240 w=120 h=80 rx=10 fill=#ffffff stroke=#1e293b
rect x=300 y=240 w=120 h=80 rx=10 fill=#ffffff stroke=#1e293b
icon kind=graph x=40 y=60 size=32
icon kind=target x=90 y=60 size=32
icon kind=sync x=140 y=60 size=32
icon kind=gear x=190 y=60 size=32
text x=40 y=340 size=12 text="n1"
text x=90 y=340 size=12 text="m2"
rect x=400 y=240 w=120 h=80 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=540 y=240 w=120 h=80 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=680 y=240 w=120 h=80 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=20 y=360 w=120 h=40 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=160 y=360 w=120 h=40 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=300 y=360 w=120 h=40 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=440 y=360 w=120 h=40 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=580 y=360 w=120 h=40 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=720 y=360 w=120 h=40 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=20 y=20 w=60 h=20 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=100 y=20 w=60 h=20 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=180 y=20 w=60 h=20 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=260 y=20 w=60 h=20 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=340 y=20 w=60 h=20 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1
rect x=420 y=20 w=60 h=20 rx=10 fill=#1d4ed8 stroke=#1e293b shadow=1`);
  const dashSmellRes = auditStyle(dashSmell);
  assert.ok(dashSmellRes.whiteCards > 2 && dashSmellRes.warnings.some((w) => w.startsWith("whiteCards=")), "more than two white cards must warn");
  assert.equal(dashSmellRes.dashedZones, 0, "no dashed lines must count as zero");
  assert.ok(dashSmellRes.warnings.some((w) => w.startsWith("dashedZones=")), "missing dashed separator must warn");
  assert.ok(dashSmellRes.warnings.some((w) => w.startsWith("stepBadges=")), "missing step badges must warn");
  assert.ok(dashSmellRes.warnings.some((w) => w.startsWith("artifacts=")), "missing example/illustration/3D must warn");
  assert.ok(dashSmellRes.genericIcons > 0.7 && dashSmellRes.warnings.some((w) => w.startsWith("genericIcons=")), "generic-icon-heavy figure must warn");
  assert.equal(dashSmellRes.placeholderTokens, 2, `n1/m2 placeholders must be counted (got ${dashSmellRes.placeholderTokens})`);
  assert.ok(dashSmellRes.warnings.some((w) => w.startsWith("placeholderTokens=")), "placeholder tokens must warn");
  assert.ok(dashSmellRes.shadowDensity > 12 && dashSmellRes.warnings.some((w) => w.startsWith("shadowDensity=")), "too many shadows must warn");
  assert.ok(dashSmellRes.rxUniformity > 0.8 && dashSmellRes.warnings.some((w) => w.startsWith("rxUniformity=")), "uniform radii must warn");
  assert.ok(dashSmellRes.satArea > 0.1 && dashSmellRes.warnings.some((w) => w.startsWith("satArea=")), "large high-saturation area must warn");
  // round 13 paper-figure checks: no in-figure title/subtitle/venue badge, flat panels, no icon tiles,
  // larger text, real artifacts and real data labels
  const slideSmell = path.join(tmp, "slide_smell.sema");
  fs.writeFileSync(slideSmell, `canvas w=900 h=420 bg=#ffffff
text x=20 y=30 size=26 weight=bold text="A Slide Title"
text x=20 y=52 size=12 text="A subtitle sentence that explains the figure"
text x=800 y=30 size=11 text="NeurIPS 2024"
panel x=20 y=70 w=300 h=180 fill=#eaf4ff stroke=#1e293b sw=1.5 rx=16 title="A" title_style=text shadow=1
panel x=340 y=70 w=300 h=180 fill=#e9f8ee stroke=#1e293b sw=1.5 rx=16 title="B" title_style=text shadow=1
icon kind=graph x=40 y=120 size=32 style=duotone
icon kind=target x=90 y=120 size=32 style=filled
text x=40 y=200 size=10 text="Dataset 1"
text x=120 y=200 size=10 text="Baseline A"
text x=200 y=200 size=10 text="d1"
text x=40 y=230 size=10 text="small label"
text x=120 y=230 size=10 text="another small label"
text x=200 y=230 size=10 text="third small label"`);
  const slideRes = auditStyle(slideSmell);
  assert.ok(slideRes.figureTitle >= 1 && slideRes.warnings.some((w) => w.startsWith("figureTitle=")), "in-figure title must warn");
  assert.ok(slideRes.subtitle >= 1 && slideRes.warnings.some((w) => w.startsWith("subtitle=")), "in-figure subtitle must warn");
  assert.ok(slideRes.venueBadge >= 1 && slideRes.warnings.some((w) => w.startsWith("venueBadge=")), "venue badge must warn");
  assert.ok(slideRes.panelShadow >= 2 && slideRes.warnings.some((w) => w.startsWith("panelShadow=")), "panel shadows must warn");
  assert.equal(slideRes.panelRxUniform, 1);
  assert.ok(slideRes.warnings.some((w) => w.startsWith("panelRxUniform=")), "uniform panel rx must warn");
  assert.equal(slideRes.iconTiles, 2);
  assert.ok(slideRes.warnings.some((w) => w.startsWith("iconTiles=")), "icon tiles must warn");
  assert.ok(slideRes.genericLabels >= 3 && slideRes.warnings.some((w) => w.startsWith("genericLabels=")), "generic labels must warn");
  assert.ok(slideRes.textScale < 1.4 && slideRes.warnings.some((w) => w.startsWith("textScale=")), "small median text must warn");
  assert.ok(slideRes.mediaArtifacts < 2 && slideRes.warnings.some((w) => w.startsWith("mediaArtifacts=")), "missing real artifacts must warn");
  const paper13 = path.join(tmp, "paper13.sema");
  fs.writeFileSync(paper13, `canvas w=900 h=420 bg=#ffffff
panel style=paper x=20 y=20 w=420 h=200 fill=#eaf4ff title="Training" title_style=text accent=#1d4ed8
code x=36 y=60 w=388 h=140 title="train.py" size=12 lines="def train(model, x):\\n    logits = model(x)\\n    return logits"
table x=460 y=20 w=400 cols="Method,CIC-IDS,UNSW-NB15" rows="Ours|78.4|75.2;KitNET|72.6|69.8" size=13
illustration kind=molecule x=40 y=260 size=96
illustration kind=pcap_stack x=160 y=260 size=96
bars x=300 y=250 w=200 h=120 values="3,5,2" labels="A,B,C" label_size=13
text x=540 y=280 size=18 weight=bold text="Ours"
text x=540 y=320 size=18 text="KitNET"`);
  const p13 = auditStyle(paper13);
  assert.ok(!p13.warnings.some((w) => /^(figureTitle|subtitle|venueBadge|panelShadow|panelRxUniform|iconTiles|genericLabels|textScale|mediaArtifacts)=/.test(w)), `paper-style figure must not trip round 13 checks: ${p13.warnings.join(" | ")}`);
  // round 13b: script leaks, pseudo-LaTeX in text, disclaimer annotations, flat aspect ratio, equal panels
  const leak = path.join(tmp, "leak.sema");
  fs.writeFileSync(leak, `canvas w=1600 h=400 bg=#ffffff
panel x=20 y=20 w=300 h=200 fill=#eaf4ff stroke=none title="A" title_style=text
panel x=340 y=20 w=300 h=200 fill=#e9f8ee stroke=none title="B" title_style=text
text x=40 y=80 size=14 text="function sub() { [native code] }"
text x=40 y=110 size=14 text="R_{seen} and a_{i,k}"
text x=40 y=140 size=14 text="数值为示意分数"
text x=40 y=170 size=14 text="Ours"
text x=40 y=200 size=14 text="KitNET"`);
  const leakRes = auditStyle(leak);
  assert.equal(leakRes.nativeCode, 1, "native code leak must be counted");
  assert.ok(leakRes.warnings.some((w) => w.startsWith("nativeCode=")), "native code leak must warn");
  assert.equal(leakRes.pseudoMath, 1, "pseudo-LaTeX text must be counted");
  assert.ok(leakRes.warnings.some((w) => w.startsWith("pseudoMath=")), "pseudo-LaTeX text must warn");
  assert.equal(leakRes.disclaimers, 1, "disclaimer annotation must be counted");
  assert.ok(leakRes.warnings.some((w) => w.startsWith("disclaimers=")), "disclaimer annotation must warn");
  assert.ok(leakRes.aspectRatio > 2.4 && leakRes.warnings.some((w) => w.startsWith("aspectRatio=")), "flat canvas must warn");
  assert.equal(leakRes.equalPanels, 1, "equal-width panels must be counted");
  assert.ok(leakRes.warnings.some((w) => w.startsWith("equalPanels=")), "equal-width panels must warn");
  // round 13c / 41: the renderer folds unknown math commands to their upright name, so a compiled
  // formula never leaks a backslash; any backslash that still reaches SVG text (e.g. a raw LaTeX
  // string parked in a text item) is counted and warned.
  const mathLeak = path.join(tmp, "mathleak.sema");
  fs.writeFileSync(mathLeak, `canvas w=600 h=200 bg=#ffffff
math x=20 y=60 size=18 expr="a_{t+1} = \\\\argmax_{\\\\alpha}[\\\\gamma p_{\\\\mathrm{agent}}] \\\\, x"
math x=20 y=120 size=18 expr="\\\\unknowncmd{x}"
text x=20 y=170 size=14 text="\\\\frac{a}{b} typed as plain text"`);
  const mathLeakRes = auditStyle(mathLeak);
  assert.equal(mathLeakRes.mathLeak, 1, "a raw backslash in SVG text must be counted (unknown math commands no longer leak)");
  assert.ok(mathLeakRes.warnings.some((w) => w.startsWith("mathLeak=")), "math leak must warn");
  const mathClean = path.join(tmp, "mathclean.sema");
  fs.writeFileSync(mathClean, `canvas w=600 h=200 bg=#ffffff
math x=20 y=60 size=18 expr="a_{t+1} = \\\\argmax_{\\\\alpha}[\\\\gamma p_{\\\\mathrm{agent}}] \\\\, x"
math x=20 y=120 size=18 expr="\\\\sum_{t} \\\\| z_0 - f_\\\\theta(z_t, t) \\\\|^2"`);
  const mathCleanRes = auditStyle(mathClean);
  assert.equal(mathCleanRes.mathLeak, 0, `supported math commands must not leak: ${mathCleanRes.warnings.join(" | ")}`);
  // round 14: Method Figure, not a technical poster — no code/tables/loss curves in method figures,
  // no cartoon illustrations, no wall-to-wall coloured panels, no overflow, no duplicate chips.
  const poster = path.join(tmp, "poster.sema");
  fs.writeFileSync(poster, `canvas w=1000 h=600 bg=#ffffff
panel style=paper x=20 y=20 w=960 h=560 fill=#eaf4ff title="Pipeline" title_style=text
code x=40 y=80 w=300 h=120 title="train.py" size=12 lines="def train(x):\\n    return x"
table x=40 y=220 w=300 cols="Method,Acc" rows="Ours|78.4;Base|72.6" size=13
curve x=40 y=340 w=300 h=120 values="1,2,3"
illustration kind=photo_frame x=400 y=80 size=96
illustration kind=robot x=400 y=320 size=96
chip_row x=400 y=220 items="revise,revise,accept" w=88 h=32 gap=8
chip_row x=400 y=280 items="revise,revise,accept" w=88 h=32 gap=8
text x=860 y=80 size=18 text="A title past the edge"
math x=400 y=360 size=18 expr="r_t\\\\geq\\\\tau\\\\Rightarrow accept"`);
  const posterRes = auditStyle(poster);
  assert.equal(posterRes.figureKind, "method");
  assert.equal(posterRes.codeBlocks, 1, "code block must be counted");
  assert.ok(posterRes.warnings.some((w) => w.startsWith("codeBlocks=")), "code block in a method figure must warn");
  assert.equal(posterRes.resultTables, 1, "result table must be counted");
  assert.ok(posterRes.warnings.some((w) => w.startsWith("resultTables=")), "result table in a method figure must warn");
  assert.equal(posterRes.lossCurves, 1, "loss curve must be counted");
  assert.ok(posterRes.warnings.some((w) => w.startsWith("lossCurves=")), "loss curve in a method figure must warn");
  assert.equal(posterRes.cartoonIcons, 1, "a fake photo frame must be counted as a cartoon icon, while a line-drawn robot is not (round 43)");
  assert.ok(posterRes.warnings.some((w) => w.startsWith("cartoonIcons=")), "cartoon illustration must warn");
  assert.ok(posterRes.panelArea > 0.35 && posterRes.warnings.some((w) => w.startsWith("panelArea=")), "wall-to-wall panel fill must warn");
  assert.ok(posterRes.overflow >= 1 && posterRes.warnings.some((w) => w.startsWith("overflow=")), "text past the panel edge must warn");
  assert.equal(posterRes.dupContent, 1, "duplicate chip_row must be counted");
  assert.ok(posterRes.warnings.some((w) => w.startsWith("dupContent=")), "duplicate chip_row must warn");
  // round 21: duplicate formulas and tables that repeat chart values also count as duplicate content
  const dupMathSema = path.join(tmp, "dup_math.sema");
  fs.writeFileSync(dupMathSema, `canvas w=600 h=300 bg=#ffffff figure=method
math x=40 y=60 size=18 expr="q(z_t \\mid z_{t-1})"
math x=40 y=120 size=18 expr="q(z_t \\mid z_{t-1})"
math x=40 y=180 size=16 expr="d = 256"
math x=300 y=180 size=16 expr="d = 256"`);
  const dupMathRes = auditStyle(dupMathSema);
  assert.equal(dupMathRes.dupMath, 1, `duplicate formula must be counted once (got ${dupMathRes.dupMath})`);
  assert.equal(dupMathRes.dupContent, 1, "duplicate formula must count as duplicate content");
  assert.ok(dupMathRes.warnings.some((w) => w.startsWith("dupContent=") && w.includes("公式重复")), "duplicate formula must warn");
  const dupTableSema = path.join(tmp, "dup_table.sema");
  fs.writeFileSync(dupTableSema, `canvas w=800 h=400 bg=#ffffff figure=data
bars x=40 y=40 w=240 h=160 values="10,20,30" labels="A,B,C"
table x=340 y=40 w=300 cols="Method,Acc" rows="A|10;B|20;C|30" size=13`);
  const dupTableRes = auditStyle(dupTableSema);
  assert.equal(dupTableRes.dupTable, 1, `table repeating chart values must be counted (got ${dupTableRes.dupTable})`);
  assert.ok(dupTableRes.warnings.some((w) => w.startsWith("dupContent=") && w.includes("表格数值与图表重复")), "table repeating chart values must warn");
  const summaryTableSema = path.join(tmp, "summary_table.sema");
  fs.writeFileSync(summaryTableSema, `canvas w=800 h=400 bg=#ffffff figure=data
bars x=40 y=40 w=240 h=160 values="10,20,30" labels="A,B,C"
table x=340 y=40 w=300 cols="Method,Mean,Rank" rows="A|20|1;B|15|2;C|12|3" size=13`);
  const summaryTableRes = auditStyle(summaryTableSema);
  assert.equal(summaryTableRes.dupTable, 0, "a derived summary table (mean/rank) must not count as duplicate content");
  // round 22: internal primitive text scale + label fit (labels inside composite atoms)
  const smallInternalSema = path.join(tmp, "small_internal.sema");
  fs.writeFileSync(smallInternalSema, `canvas w=1200 h=400 bg=#ffffff figure=method
bars x=40 y=40 w=240 h=160 values="10,20,30" labels="A,B,C" label_size=9
heatmap x=340 y=40 w=200 h=120 cols=4 rows=3 values="0.1,0.5,0.9,0.2;0.3,0.7,0.2,0.4;0.5,0.1,0.6,0.8" label_size=9 xlabels="a,b,c,d"`);
  const smallInternalRes = auditStyle(smallInternalSema);
  assert.ok(smallInternalRes.internalTextScale < 1.0, `9px internal labels on a 1200px canvas are below 1.0%W (got ${smallInternalRes.internalTextScale})`);
  assert.ok(smallInternalRes.warnings.some((w) => w.startsWith("internalTextScale=")), "tiny internal labels must warn");
  const bigInternalSema = path.join(tmp, "big_internal.sema");
  fs.writeFileSync(bigInternalSema, `canvas w=1200 h=400 bg=#ffffff figure=method
bars x=40 y=40 w=240 h=160 values="10,20,30" labels="A,B,C" label_size=14
heatmap x=340 y=40 w=200 h=120 cols=4 rows=3 values="0.1,0.5,0.9,0.2;0.3,0.7,0.2,0.4;0.5,0.1,0.6,0.8" label_size=14 xlabels="a,b,c,d"`);
  const bigInternalRes = auditStyle(bigInternalSema);
  assert.ok(bigInternalRes.internalTextScale >= 1.0, `14px internal labels on a 1200px canvas pass 1.0%W (got ${bigInternalRes.internalTextScale})`);
  assert.ok(!bigInternalRes.warnings.some((w) => w.startsWith("internalTextScale=")), "readable internal labels must not warn");
  const fitSema = path.join(tmp, "label_fit.sema");
  fs.writeFileSync(fitSema, `canvas w=900 h=400 bg=#ffffff figure=data
grouped_bars x=40 y=40 w=300 h=200 groups="CIC-IDS2017,UNSW-NB15,CIC-DDoS2019" series="S1:70,80,90;S2:60,75,85" label_size=15
heatmap x=400 y=40 w=160 h=120 cols=4 rows=3 values="0.1,0.5,0.9,0.2;0.3,0.7,0.2,0.4;0.5,0.1,0.6,0.8" label_size=15 xlabels="DiffuPac,KitNET,DT,IF"
table x=40 y=260 w=200 cols="Method,Acc" rows="DiffuPac|94.2;KitNET|87.7" size=15
chip_row x=400 y=260 items="[CLS],[MASK],C05A" w=40 h=22 size=15`);
  const fitRes = auditStyle(fitSema);
  assert.ok(fitRes.labelFit >= 3, `oversized internal labels must be counted (got ${fitRes.labelFit})`);
  assert.ok(fitRes.warnings.some((w) => w.startsWith("labelFit=")), "oversized internal labels must warn");
  const fitOkSema = path.join(tmp, "label_fit_ok.sema");
  fs.writeFileSync(fitOkSema, `canvas w=900 h=400 bg=#ffffff figure=data
grouped_bars x=40 y=40 w=300 h=200 groups="A,B,C" series="S1:70,80,90;S2:60,75,85" label_size=11
heatmap x=400 y=40 w=160 h=120 cols=4 rows=3 values="0.1,0.5,0.9,0.2;0.3,0.7,0.2,0.4;0.5,0.1,0.6,0.8" label_size=11 xlabels="a,b,c,d"
table x=40 y=260 w=200 cols="Method,Acc" rows="A|94.2;B|87.7" size=11
chip_row x=400 y=260 items="a,b,c" w=40 h=22 size=11`);
  const fitOkRes = auditStyle(fitOkSema);
  assert.equal(fitOkRes.labelFit, 0, `labels that fit their slots must not warn (got ${fitOkRes.labelFit})`);
  // round 23: data-figure genre (subplot grid, no chart-chaining arrows), panel slack / internal
  // holes, and core-module visual weighting for staged architecture figures.
  const chainSema = path.join(tmp, "data_chain.sema");
  fs.writeFileSync(chainSema, `canvas w=1000 h=500 bg=#ffffff figure=data
panel style=paper x=20 y=20 w=300 h=300 fill=#f1f5f9
panel style=paper x=350 y=20 w=300 h=300 fill=#f1f5f9
panel style=paper x=680 y=20 w=300 h=300 fill=#f1f5f9
bars x=40 y=60 w=260 h=220 values="10,20,30" labels="A,B,C" label_size=14
heatmap x=370 y=60 w=260 h=220 cols=3 rows=3 values="0.1,0.5,0.9,0.2,0.3,0.7,0.2,0.4,0.5" label_size=14
curve x=700 y=60 w=260 h=220 values="1,2,3,4" label_size=14
line x1=320 y1=170 x2=348 y2=170 stroke=#334155 sw=1.2 arrow=end arrow_size=5 arrow_units=px
line x1=650 y1=170 x2=678 y2=170 stroke=#334155 sw=1.2 arrow=end arrow_size=5 arrow_units=px`);
  const chainRes = auditStyle(chainSema);
  assert.equal(chainRes.dataFigureArrows, 2, `chart-to-chart arrows in a data figure must be counted (got ${chainRes.dataFigureArrows})`);
  assert.ok(chainRes.warnings.some((w) => w.startsWith("dataFigureArrows=")), "chart-chaining arrows in a data figure must warn");
  assert.equal(chainRes.equalPanels, 1, "equal subplot panels are still measured");
  assert.ok(!chainRes.warnings.some((w) => w.startsWith("equalPanels=")), "equal-width subplots are correct in a data figure");
  assert.ok(!chainRes.warnings.some((w) => w.startsWith("flowArrows=")), "data figures are exempt from the flow-arrow floor");
  const methodPanelsSema = path.join(tmp, "method_panels.sema");
  fs.writeFileSync(methodPanelsSema, `canvas w=1000 h=500 bg=#ffffff figure=method
panel style=paper x=20 y=20 w=300 h=300 fill=#f1f5f9
panel style=paper x=350 y=20 w=300 h=300 fill=#f1f5f9`);
  const methodPanelsRes = auditStyle(methodPanelsSema);
  assert.ok(methodPanelsRes.warnings.some((w) => w.startsWith("equalPanels=")), "equal-width stage panels in a method figure must still warn");
  const subplotSema = path.join(tmp, "subplot_labels.sema");
  fs.writeFileSync(subplotSema, `canvas w=1000 h=500 bg=#ffffff figure=data
panel style=paper x=20 y=20 w=300 h=300 fill=#f1f5f9
panel style=paper x=350 y=20 w=300 h=300 fill=#f1f5f9
text x=40 y=50 size=20 weight=700 color=#111827 text="(a) Accuracy"
text x=370 y=50 size=20 weight=700 color=#111827 text="(b) Gain"`);
  const subplotRes = auditStyle(subplotSema);
  assert.equal(subplotRes.subplotLabels, 2, `(a)/(b) subplot labels must be counted (got ${subplotRes.subplotLabels})`);
  assert.equal(subplotRes.stepBadges, 2, "subplot labels count as panel badges");
  assert.ok(!subplotRes.warnings.some((w) => w.startsWith("stepBadges=")), "subplot labels satisfy the badge floor");
  const slackSema = path.join(tmp, "panel_slack.sema");
  fs.writeFileSync(slackSema, `canvas w=1000 h=500 bg=#ffffff figure=method
panel style=paper x=20 y=20 w=600 h=300 fill=#f1f5f9
text x=40 y=60 size=18 color=#111827 text="Title"
bars x=40 y=80 w=200 h=180 values="10,20,30" labels="A,B,C" label_size=14`);
  const slackRes = auditStyle(slackSema);
  assert.ok(slackRes.panelSlack >= 1, `a panel whose content stops at 40% width must be flagged (got ${slackRes.panelSlack})`);
  assert.ok(slackRes.warnings.some((w) => w.startsWith("panelSlack=")), "dead whitespace inside a panel must warn");
  const holeSema = path.join(tmp, "zone_hole.sema");
  fs.writeFileSync(holeSema, `canvas w=1000 h=500 bg=#ffffff figure=method
zone x=20 y=20 w=900 h=200 fill=none stroke=#94a3b8 sw=0.8 dash="3,3"
bars x=40 y=60 w=200 h=120 values="10,20,30" labels="A,B,C" label_size=14
text x=700 y=120 size=18 color=#111827 text="far right"`);
  const holeRes = auditStyle(holeSema);
  assert.ok(holeRes.emptyGap >= 1, `a wide hole between two clusters in one container must be flagged (got ${holeRes.emptyGap})`);
  assert.ok(holeRes.warnings.some((w) => w.startsWith("emptyGap=")), "internal container holes must warn");
  const flatSema = path.join(tmp, "core_flat.sema");
  fs.writeFileSync(flatSema, `canvas w=1000 h=500 bg=#ffffff figure=method
panel style=paper x=20 y=60 w=300 h=300 fill=#eaf4ff
panel style=paper x=350 y=60 w=300 h=300 fill=#fff6df
text x=36 y=44 size=20 weight=700 color=#111827 text="Stage one"
text x=366 y=44 size=20 weight=700 color=#111827 text="Stage two"
bars x=40 y=100 w=240 h=200 values="10,20,30" labels="A,B,C" label_size=14
curve x=370 y=100 w=240 h=200 values="1,2,3" label_size=14`);
  const flatRes = auditStyle(flatSema);
  assert.equal(flatRes.coreWeight, 0, "uniform stage headers must read as flat");
  assert.ok(flatRes.warnings.some((w) => w.startsWith("coreWeight=")), "flat stage hierarchy must warn");
  const weightedSema = path.join(tmp, "core_weighted.sema");
  fs.writeFileSync(weightedSema, `canvas w=1000 h=500 bg=#ffffff figure=method
panel style=paper x=20 y=60 w=300 h=300 fill=#eaf4ff
panel style=paper x=350 y=60 w=300 h=300 fill=#fff6df
text x=36 y=44 size=20 weight=700 color=#111827 text="Stage one"
text x=366 y=44 size=26 weight=700 color=#111827 text="Stage two"
bars x=40 y=100 w=240 h=200 values="10,20,30" labels="A,B,C" label_size=14
curve x=370 y=100 w=240 h=200 values="1,2,3" label_size=14`);
  const weightedRes = auditStyle(weightedSema);
  assert.equal(weightedRes.coreWeight, 1, "a larger core stage header must count as weighting");
  assert.ok(!weightedRes.warnings.some((w) => w.startsWith("coreWeight=")), "weighted stage hierarchy must not warn");
  // round 24: chip inner padding (paddingX >= max(0.25*size, 6px)) and container symmetry
  const padSema = path.join(tmp, "chip_pad.sema");
  fs.writeFileSync(padSema, `canvas w=1000 h=400 bg=#ffffff figure=method
chip_row x=40 y=40 items="The,cat" w=32 h=28 gap=4 size=15`);
  const padRes = auditStyle(padSema);
  assert.ok(padRes.chipPadding >= 1, `a chip whose text nearly touches its border must be counted (got ${padRes.chipPadding})`);
  assert.ok(padRes.warnings.some((w) => w.startsWith("chipPadding=")), "cramped chip padding must warn");
  const padOkSema = path.join(tmp, "chip_pad_ok.sema");
  fs.writeFileSync(padOkSema, `canvas w=1000 h=400 bg=#ffffff figure=method
chip_row x=40 y=40 items="The,cat" w=40 h=28 gap=4 size=15`);
  const padOkRes = auditStyle(padOkSema);
  assert.equal(padOkRes.chipPadding, 0, `a chip with >= 6px padding must not warn (got ${padOkRes.chipPadding})`);
  const symSema = path.join(tmp, "chip_sym.sema");
  fs.writeFileSync(symSema, `canvas w=1000 h=400 bg=#ffffff figure=method
panel style=paper x=20 y=20 w=300 h=120 fill=#f1f5f9
chip_row x=28 y=60 items="aa,bb" w=60 h=28 gap=4 size=15`);
  const symRes = auditStyle(symSema);
  assert.ok(symRes.chipSymmetry >= 1, `a chip row hugging one side of its card must be counted (got ${symRes.chipSymmetry})`);
  assert.ok(symRes.warnings.some((w) => w.startsWith("chipSymmetry=")), "asymmetric chip row margins must warn");
  const symOkSema = path.join(tmp, "chip_sym_ok.sema");
  fs.writeFileSync(symOkSema, `canvas w=1000 h=400 bg=#ffffff figure=method
panel style=paper x=20 y=20 w=300 h=120 fill=#f1f5f9
chip_row x=108 y=60 items="aa,bb" w=60 h=28 gap=4 size=15`);
  const symOkRes = auditStyle(symOkSema);
  assert.equal(symOkRes.chipSymmetry, 0, `a centred chip row must not warn (got ${symOkRes.chipSymmetry})`);
  // round 25: web-card accents (left accent stripe, title underline) are banned; code diff rows stay exempt
  const stripeSema = path.join(tmp, "webcard_stripe.sema");
  fs.writeFileSync(stripeSema, `canvas w=1000 h=400 bg=#ffffff figure=method
panel style=paper x=20 y=20 w=300 h=200 fill=#eaf4ff stroke=#334155 sw=0.8
rect x=20 y=20 w=4 h=200 rx=0 fill=#b45309 stroke=none`);
  const stripeRes = auditStyle(stripeSema);
  assert.ok(stripeRes.noWebCardAccent >= 1, `a left accent stripe on a panel must be counted (got ${stripeRes.noWebCardAccent})`);
  assert.ok(stripeRes.warnings.some((w) => w.startsWith("noWebCardAccent=")), "a left accent stripe must warn");
  const diffSema = path.join(tmp, "webcard_diff.sema");
  fs.writeFileSync(diffSema, `canvas w=1000 h=400 bg=#ffffff figure=method
rect x=20 y=20 w=300 h=200 rx=4 fill=#ffffff stroke=#475569 sw=0.8
rect x=28 y=40 w=4 h=20 rx=0 fill=#9f1239 stroke=none semantic=diff_marker`);
  const diffRes = auditStyle(diffSema);
  assert.equal(diffRes.noWebCardAccent, 0, `a rect marked semantic=diff_marker must stay exempt (got ${diffRes.noWebCardAccent})`);
  const underlineSema = path.join(tmp, "webcard_underline.sema");
  fs.writeFileSync(underlineSema, `canvas w=1000 h=400 bg=#ffffff figure=method
text x=40 y=40 size=26 weight=700 color=#b45309 text="Rerank"
rect x=40 y=48 w=80 h=4 rx=0 fill=#b45309 stroke=none`);
  const underlineRes = auditStyle(underlineSema);
  assert.ok(underlineRes.noWebCardAccent >= 1, `a thick bar under a bold title must be counted (got ${underlineRes.noWebCardAccent})`);
  const cleanSema = path.join(tmp, "webcard_clean.sema");
  fs.writeFileSync(cleanSema, `canvas w=1000 h=400 bg=#ffffff figure=method
panel style=paper x=20 y=20 w=300 h=200 fill=#eaf4ff stroke=#334155 sw=0.8
text x=40 y=40 size=26 weight=700 color=#b45309 text="Rerank"
circle cx=36 cy=52 r=5 fill=#b45309 stroke=none`);
  const cleanRes = auditStyle(cleanSema);
  assert.equal(cleanRes.noWebCardAccent, 0, `tinted panel + thin border + dot must not warn (got ${cleanRes.noWebCardAccent})`);
  // round 26: five-step type scale (12/16/20/24/28), three-step stroke scale (0.8/1.2/1.6) and
  // academic font stacks; math scripts and icon internals are derived and must not inflate either.
  const scaleBad = path.join(tmp, "scale_bad.sema");
  fs.writeFileSync(scaleBad, `canvas w=900 h=400 bg=#ffffff figure=method
text x=20 y=30 size=13 text="a"
text x=20 y=60 size=15 text="b"
text x=20 y=90 size=17 text="c"
text x=20 y=120 size=19 text="d"
text x=20 y=150 size=21 text="e"
text x=20 y=180 size=23 text="f"
rect x=20 y=200 w=80 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=0.9
rect x=120 y=200 w=80 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=1.1
rect x=220 y=200 w=80 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=1.3
rect x=320 y=200 w=80 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=1.5
text x=20 y=280 size=16 font="Comic Sans MS" text="comic"`);
  const scaleBadRes = auditStyle(scaleBad);
  assert.ok(scaleBadRes.typeLevels > 5, `six off-scale sizes must count as >5 levels (got ${scaleBadRes.typeLevels})`);
  assert.ok(scaleBadRes.warnings.some((w) => w.startsWith("typeLevels=")), "too many type levels must warn");
  assert.ok(scaleBadRes.strokeLevels > 3, `four stroke widths must count as >3 levels (got ${scaleBadRes.strokeLevels})`);
  assert.ok(scaleBadRes.warnings.some((w) => w.startsWith("strokeLevels=")), "too many stroke levels must warn");
  assert.ok(scaleBadRes.fontStack >= 1, `a non-academic face must be counted (got ${scaleBadRes.fontStack})`);
  assert.ok(scaleBadRes.warnings.some((w) => w.startsWith("fontStack=")), "a non-academic font stack must warn");
  const scaleOff = path.join(tmp, "scale_off.sema");
  fs.writeFileSync(scaleOff, `canvas w=900 h=400 bg=#ffffff figure=method
text x=20 y=30 size=14 text="a"
text x=20 y=60 size=18 text="b"
rect x=20 y=100 w=80 h=30 rx=4 fill=#dbeafe stroke=#1e293b sw=1.0`);
  const scaleOffRes = auditStyle(scaleOff);
  assert.equal(scaleOffRes.typeOffScale, 2, `14/18 are off the 12/16/20/24/28 scale (got ${scaleOffRes.typeOffScale})`);
  assert.ok(scaleOffRes.warnings.some((w) => w.startsWith("typeOffScale=")), "off-scale type sizes must warn");
  assert.equal(scaleOffRes.strokeOffScale, 1, `1.0 is off the 0.8/1.2/1.6 stroke scale (got ${scaleOffRes.strokeOffScale})`);
  assert.ok(scaleOffRes.warnings.some((w) => w.startsWith("strokeOffScale=")), "off-scale stroke widths must warn");
  const scaleOk = path.join(tmp, "scale_ok.sema");
  fs.writeFileSync(scaleOk, `canvas w=900 h=400 bg=#ffffff figure=method
text x=20 y=30 size=28 weight=700 text="Title"
text x=20 y=70 size=20 text="body"
text x=20 y=100 size=16 text="note"
text x=20 y=130 size=12 text="micro"
rect x=20 y=160 w=120 h=40 rx=4 fill=#dbeafe stroke=#1e293b sw=0.8
rect x=160 y=160 w=120 h=40 rx=4 fill=#dbeafe stroke=#1e293b sw=1.2
math x=20 y=240 size=20 expr="\\sum_{k=1}^{3} \\frac{x_k^2}{y_k}"
icon kind=cpu x=20 y=280 size=24`);
  const scaleOkRes = auditStyle(scaleOk);
  assert.equal(scaleOkRes.typeOffScale, 0, `on-scale sizes must not warn (got ${scaleOkRes.typeOffScale})`);
  assert.equal(scaleOkRes.strokeOffScale, 0, `on-scale strokes must not warn (got ${scaleOkRes.strokeOffScale})`);
  assert.equal(scaleOkRes.strokeLevels, 2, `math/icon internals must not add stroke levels (got ${scaleOkRes.strokeLevels})`);
  assert.equal(scaleOkRes.fontStack, 0, `academic stacks must not warn (got ${scaleOkRes.fontStack})`);
  assert.ok(!scaleOkRes.warnings.some((w) => /^(typeLevels|typeOffScale|strokeLevels|strokeOffScale|fontStack)=/.test(w)), `on-scale figure must not trip the scale checks: ${scaleOkRes.warnings.join(" | ")}`);
  // round 27: export hygiene (unused <defs>, float tails) and the bitmap whitelist
  const hygieneSvg = path.join(tmp, "hygiene.svg");
  fs.writeFileSync(hygieneSvg, `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><defs><filter id="f_unused"><feGaussianBlur stdDeviation="2"/></filter><marker id="m_unused" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6"><path d="M 0 2 L 9 5 L 0 8 z" fill="#111827"/></marker></defs><rect x="20" y="20" width="80" height="40" fill="#dbeafe" stroke="#1e293b" stroke-width="0.8"/><text x="20" y="100" font-size="15.600000000000001" fill="#111827">t</text></svg>`);
  const hygieneSema = path.join(tmp, "hygiene.sema");
  fs.writeFileSync(hygieneSema, `canvas w=400 h=200 bg=#ffffff\ntext x=20 y=100 size=16 text="t"`);
  const hygieneRes = auditStyle(hygieneSema, hygieneSvg);
  assert.ok(hygieneRes.defsUnused >= 2, `unused filters/markers must be counted (got ${hygieneRes.defsUnused})`);
  assert.ok(hygieneRes.warnings.some((w) => w.startsWith("defsUnused=")), "unused <defs> entries must warn");
  assert.ok(hygieneRes.floatNoise >= 1, `a float tail in font-size must be counted (got ${hygieneRes.floatNoise})`);
  assert.ok(hygieneRes.warnings.some((w) => w.startsWith("floatNoise=")), "float tails must warn");
  assert.equal(scaleOkRes.defsUnused, 0, `engine output must not ship unused <defs> (got ${scaleOkRes.defsUnused})`);
  assert.equal(scaleOkRes.floatNoise, 0, `engine output must not ship float tails (got ${scaleOkRes.floatNoise})`);
  const png160 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAAB4CAIAAAD6wG44AAAAz0lEQVR42u3RQQ0AAAgDsflXxhsR6MDH0uQUXDN7Ki4WABZgARZgARZgAQYswAIswAIswAIMWIAFWIAFWIAFWIABC7AAC7AAC7AAAxZgARZgARZgAQYswAIswAIswAIswIAFWIAFWIAFWIABC7AAC7AAC7AAA3YBsAALsAALsAALMGABFmABFmABFmDAAizAAizAAizAAgxYgAVYgAVYgAUYsAALsAALsAALMGABFmABFmABFmABBizAAizAAizAAgxYgAVYgAVYgAUYsAvNPej4ivZ8wr4qAAAAAElFTkSuQmCC";
  const bmpBad = path.join(tmp, "bmp_bad.sema");
  fs.writeFileSync(bmpBad, `canvas w=600 h=400 bg=#ffffff figure=method\nasset x=40 y=40 w=120 h=90 src="${png160}"`);
  const bmpBadRes = auditStyle(bmpBad);
  assert.ok(bmpBadRes.bitmapUnmarked >= 1, `an unmarked <image> must be counted (got ${bmpBadRes.bitmapUnmarked})`);
  assert.ok(bmpBadRes.warnings.some((w) => w.startsWith("bitmapWhitelist=")), "an unmarked bitmap must warn");
  const bmpOk = path.join(tmp, "bmp_ok.sema");
  const png160Sha = crypto.createHash("sha256").update(Buffer.from(png160.split(",")[1], "base64")).digest("hex");
  const bmpManifest = path.join(tmp, "manifest.json");
  fs.writeFileSync(bmpManifest, JSON.stringify({ version: 1, entries: [{ id: "fixture", semantic: "asset_thumbnail", provider: "imagegen", query_or_prompt: "fixture", source_url: null, seed: 0, license: "generated", width: 160, height: 120, sha256: png160Sha, is_synthetic: false }] }));
  const prevManifest = process.env.SEMAGRAM_ASSET_MANIFEST;
  process.env.SEMAGRAM_ASSET_MANIFEST = bmpManifest;
  fs.writeFileSync(bmpOk, `canvas w=600 h=400 bg=#ffffff figure=method\nrect x=40 y=40 w=120 h=90 rx=4 fill=#ffffff stroke=#475569 sw=0.8\nasset x=40 y=40 w=120 h=90 src="${png160}" semantic=asset_thumbnail`);
  const bmpOkRes = auditStyle(bmpOk);
  assert.equal(bmpOkRes.bitmapWhitelist, 0, `a framed, marked, non-upscaled, provenanced thumbnail must pass (got ${bmpOkRes.bitmapWhitelist})`);
  const bmpUp = path.join(tmp, "bmp_up.sema");
  fs.writeFileSync(bmpUp, `canvas w=600 h=400 bg=#ffffff figure=method\nrect x=40 y=40 w=320 h=240 rx=4 fill=#ffffff stroke=#475569 sw=0.8\nasset x=40 y=40 w=320 h=240 src="${png160}" semantic=asset_thumbnail`);
  const bmpUpRes = auditStyle(bmpUp);
  assert.ok(bmpUpRes.bitmapLowRes >= 1, `an upscaled thumbnail must be counted (got ${bmpUpRes.bitmapLowRes})`);
  if (prevManifest === undefined) delete process.env.SEMAGRAM_ASSET_MANIFEST; else process.env.SEMAGRAM_ASSET_MANIFEST = prevManifest;
  // round 28: zoom_callout (magnified inset) + status_badge (status pill) primitives
  const zoomOk = path.join(tmp, "zoom_ok.sema");
  fs.writeFileSync(zoomOk, `canvas w=900 h=480 bg=#ffffff figure=method
rect x=60 y=90 w=120 h=60 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2
zoom_callout x=60 y=90 w=120 h=60 tx=440 ty=60 tw=300 th=220 label="Zoom x4" stroke=#1d4ed8 sw=1.2
status_badge x=44 y=200 text="Frozen" status=frozen size=16
status_badge x=180 y=200 text="Ours" status=ours size=16`);
  const zoomOkRes = auditStyle(zoomOk);
  assert.equal(zoomOkRes.zoomCallouts, 1, `zoom_callout must be counted (got ${zoomOkRes.zoomCallouts})`);
  assert.equal(zoomOkRes.zoomCalloutViolations, 0, `a magnified, non-overlapping callout must pass (got ${zoomOkRes.zoomCalloutViolations})`);
  assert.equal(zoomOkRes.statusBadges, 2, `status badges must be counted (got ${zoomOkRes.statusBadges})`);
  assert.equal(zoomOkRes.statusBadgeViolations, 0, `short on-scale badges must pass (got ${zoomOkRes.statusBadgeViolations})`);
  const zoomBad = path.join(tmp, "zoom_bad.sema");
  fs.writeFileSync(zoomBad, `canvas w=900 h=480 bg=#ffffff figure=method
zoom_callout x=60 y=90 w=120 h=60 tx=240 ty=90 tw=120 th=60 label="Zoom"
status_badge x=44 y=300 text="This badge label is far too long to be a micro label" status=ok size=16`);
  const zoomBadRes = auditStyle(zoomBad);
  assert.ok(zoomBadRes.zoomCalloutViolations >= 1, `a 1.0x callout must be flagged (got ${zoomBadRes.zoomCalloutViolations})`);
  assert.ok(zoomBadRes.warnings.some((w) => w.startsWith("zoomCallout=")), "a non-magnifying callout must warn");
  assert.ok(zoomBadRes.statusBadgeViolations >= 1, `a 52-char badge must be flagged (got ${zoomBadRes.statusBadgeViolations})`);
  assert.ok(zoomBadRes.warnings.some((w) => w.startsWith("statusBadge=")), "an overlong badge must warn");
  const { loadEngine: loadEngine28 } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const engine28 = loadEngine28();
  const zoomSnapSvg = engine28.compile(`canvas w=900 h=480 bg=#ffffff figure=method
zoom_callout x=60 y=90 w=120 h=60 tx=440 ty=60 tw=300 th=220 label="Zoom" label_size=11
status_badge x=44 y=200 text="Frozen" status=frozen size=13`, { theme: "original" }).svg;
  assert.ok(/<g data-prim="zoom_callout">/.test(zoomSnapSvg), "zoom_callout must emit a data-prim group");
  assert.ok(/<g data-prim="status_badge">/.test(zoomSnapSvg), "status_badge must emit a data-prim group");
  assert.ok(/font-size="12"/.test(zoomSnapSvg), "off-scale micro-label sizes must snap to the type scale");
  assert.ok(!/font-size="11"/.test(zoomSnapSvg) && !/font-size="13"/.test(zoomSnapSvg), "snapped sizes must not keep 11/13");
  assert.equal(posterRes.tightSymbols, 1, "tight relation symbols must be counted");
  assert.ok(posterRes.warnings.some((w) => w.startsWith("tightSymbols=")), "tight relation symbols must warn");
  const dataFig = path.join(tmp, "datafig.sema");
  fs.writeFileSync(dataFig, `canvas w=1000 h=600 bg=#ffffff figure=data
panel style=paper x=20 y=20 w=460 h=260 fill=#eaf4ff title="Ablation" title_style=text
table x=40 y=80 w=400 cols="Method,Acc" rows="Ours|78.4;Base|72.6" size=13
curve x=520 y=40 w=400 h=200 values="1,2,3"`);
  const dataRes = auditStyle(dataFig);
  assert.equal(dataRes.figureKind, "data");
  assert.ok(!dataRes.warnings.some((w) => /^(codeBlocks|resultTables|lossCurves)=/.test(w)), `data figure must be exempt from method-figure content checks: ${dataRes.warnings.join(" | ")}`);
  fs.rmSync(tmp, { recursive: true, force: true });
}
// 8b) detail-audit: data atoms count as micro-visuals; pure data figures use lower thresholds
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-detail-"));
  const pure = path.join(tmp, "pure_data.sema");
  fs.writeFileSync(pure, `canvas w=600 h=240 bg=#ffffff
bars x=20 y=20 w=160 h=120 values="3,5,2"
curve x=200 y=20 w=160 h=120 values="1,2,3"
heatmap x=380 y=20 w=160 h=120 cols=4 rows=3 gap=1 rx=2 pad=0`);
  const pureRun = run("figure-audit.mjs", [pure, "--json"]);
  assert.equal(pureRun.status, 0, pureRun.stderr + pureRun.stdout);
  const pureRep = JSON.parse(pureRun.stdout);
  assert.equal(pureRep.pass, true);
  assert.equal(pureRep.pureData, true);
  assert.equal(pureRep.thresholds.minRich, 3);
  assert.equal(pureRep.thresholds.minTypes, 2);
  assert.equal(pureRep.rich, 3);
  assert.equal(pureRep.microTypes, 3);
  const polyBars = path.join(tmp, "poly_bars.sema");
  fs.writeFileSync(polyBars, `canvas w=600 h=240 bg=#ffffff
poly role=bars pts="20,140 40,140 40,60 20,60" fill=#1d4ed8 stroke=#1e293b
poly role=bars pts="60,140 80,140 80,40 60,40" fill=#1d4ed8 stroke=#1e293b
poly role=bars pts="100,140 120,140 120,80 100,80" fill=#1d4ed8 stroke=#1e293b
curve x=200 y=20 w=160 h=120 values="1,2,3"`);
  const polyRun = run("figure-audit.mjs", [polyBars, "--json"]);
  assert.equal(polyRun.status, 0, polyRun.stderr + polyRun.stdout);
  const polyRep = JSON.parse(polyRun.stdout);
  assert.equal(polyRep.pass, true);
  assert.equal(polyRep.blocks.bars, 3, "poly role=bars must count as bars");
  assert.equal(polyRep.rich, 4);
  const heavy = path.join(tmp, "text_heavy.sema");
  fs.writeFileSync(heavy, `canvas w=600 h=240 bg=#ffffff
bars x=20 y=20 w=160 h=120 values="3,5,2"
curve x=200 y=20 w=160 h=120 values="1,2,3"
heatmap x=380 y=20 w=160 h=120 cols=4 rows=3 gap=1 rx=2 pad=0
rect x=20 y=160 w=100 h=30 rx=4 fill=#dbeafe stroke=#1e293b label="A"
rect x=140 y=160 w=100 h=30 rx=4 fill=#dbeafe stroke=#1e293b label="B"
rect x=260 y=160 w=100 h=30 rx=4 fill=#dbeafe stroke=#1e293b label="C"`);
  const heavyRun = run("figure-audit.mjs", [heavy, "--json"]);
  assert.equal(heavyRun.status, 1);
  const heavyRep = JSON.parse(heavyRun.stdout);
  assert.equal(heavyRep.pass, false, "text-box stacking must not get the pure-data threshold");
  assert.equal(heavyRep.pureData, false);
  const wkm = run("figure-audit.mjs", ["examples/wkm_agent_planning.sema", "--json"]);
  assert.equal(wkm.status, 1);
  assert.equal(JSON.parse(wkm.stdout).pass, false, "the text-box-heavy counterexample must keep failing");
  // the old loophole: 3 panels + 6 icons + 2 math used to count as mechanism micro-visuals
  const loophole = path.join(tmp, "loophole.sema");
  fs.writeFileSync(loophole, `canvas w=600 h=240 bg=#ffffff\n` + [
    `panel x=20 y=20 w=160 h=80 fill=#eaf4ff stroke=#1e293b rx=12 title="A"`,
    `panel x=200 y=20 w=160 h=80 fill=#eaf4ff stroke=#1e293b rx=12 title="B"`,
    `panel x=380 y=20 w=160 h=80 fill=#eaf4ff stroke=#1e293b rx=12 title="C"`,
    `icon kind=graph x=30 y=120 size=32`, `icon kind=target x=80 y=120 size=32`, `icon kind=sync x=130 y=120 size=32`,
    `icon kind=gear x=180 y=120 size=32`, `icon kind=lock x=230 y=120 size=32`, `icon kind=cpu x=280 y=120 size=32`,
    `math x=30 y=200 size=14 expr="a+b"`, `math x=120 y=200 size=14 expr="c+d"`,
  ].join("\n"));
  const loopRun = run("figure-audit.mjs", [loophole, "--json"]);
  assert.equal(loopRun.status, 1, "panels + icons + math must not pass as mechanism micro-visuals");
  const loopRep = JSON.parse(loopRun.stdout);
  assert.equal(loopRep.rich, 0, `panel/icon/math must not count as micro-visuals (got rich=${loopRep.rich})`);
  assert.ok(loopRep.containers === 3 && loopRep.labels === 8, `containers/labels must be counted separately (got ${loopRep.containers}/${loopRep.labels})`);
  // concrete artifacts: illustration + real tokens + data pass; a figure without any asset/illustration/3D fails
  const concrete = path.join(tmp, "concrete.sema");
  fs.writeFileSync(concrete, `canvas w=600 h=240 bg=#ffffff
illustration kind=file_stack x=20 y=20 size=64 n=3
chip_row x=120 y=30 items="5056,C05A" w=44 h=22 gap=6
heatmap x=20 y=110 w=120 h=80 cols=4 rows=3 gap=1 rx=2 pad=0
curve x=160 y=110 w=120 h=80 values="1,2,3"
bars x=300 y=110 w=120 h=80 values="3,5,2"
math x=440 y=130 size=16 expr="q(z_t|z_{t-1})"`);
  const concRun = run("figure-audit.mjs", [concrete, "--json"]);
  assert.equal(concRun.status, 0, concRun.stderr + concRun.stdout);
  const concRep = JSON.parse(concRun.stdout);
  assert.equal(concRep.pass, true);
  assert.ok(concRep.concreteCats.includes("illustration") && concRep.concreteCats.includes("data") && concRep.concreteCats.includes("tokens"), JSON.stringify(concRep.concreteCats));
  const noTexture = path.join(tmp, "no_texture.sema");
  fs.writeFileSync(noTexture, `canvas w=600 h=240 bg=#ffffff
heatmap x=20 y=20 w=120 h=80 cols=4 rows=3 gap=1 rx=2 pad=0
curve x=160 y=20 w=120 h=80 values="1,2,3"
bars x=300 y=20 w=120 h=80 values="3,5,2"
math x=440 y=40 size=16 expr="a+b"
tokens x=20 y=130 items="a,b,c" w=30 h=20 gap=4
vec x=160 y=130 n=4 cw=12 ch=12
dot_row x=300 y=130 n=4 r=5 gap=12
chip_row x=420 y=130 items="x,y" w=30 h=18 gap=4`);
  const ntRun = run("figure-audit.mjs", [noTexture, "--json"]);
  assert.equal(ntRun.status, 1, "a figure without asset/illustration/3D must fail the texture rule");
  assert.ok(JSON.parse(ntRun.stdout).detail.includes("no example/illustration/3D artifact"));
  fs.rmSync(tmp, { recursive: true, force: true });
}
// 9) review SSIM matches the gate definition (identical frames = 1, a shifted frame < 1)
{
  const { ssimOf } = await import(pathToFileURL(path.join(S, "review.mjs")).href);
  const W = 40, H = 30;
  const mk = (shift) => {
    const b = Buffer.alloc(W * H * 4, 255);
    for (let y = 6; y < 24; y++) for (let x = 8; x < 30; x++) {
      const i = (y * W + x + shift) * 4;
      b[i] = 30; b[i + 1] = 41; b[i + 2] = 59; b[i + 3] = 255;
    }
    return b;
  };
  const a = mk(0);
  const same = ssimOf(a, a, W, H);
  assert.equal(Number(same.ssim.toFixed(4)), 1, "identical frames must score SSIM 1");
  assert.equal(same.tiles.length, 12, "SSIM must be reported per 3x4 tile");
  assert.ok(same.tiles.every(v => v === null || Number(v.toFixed(4)) === 1), "identical tiles must score 1");
  const shifted = ssimOf(a, mk(2), W, H).ssim;
  assert.ok(shifted > 0.5 && shifted < 0.98, `a 2px shift must lower SSIM (got ${shifted.toFixed(3)})`);
  const flat = Buffer.alloc(W * H * 4, 255);
  assert.ok(ssimOf(a, flat, W, H).ssim < 0.5, "a blank frame must score low against content");
}
// 10) fitting atoms (text maxw/wrap, math maxw) and the QA gate defect classes
{
  const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const { qaOf } = await import(pathToFileURL(path.join(root, "scripts", "qa_gate.mjs")).href);
  const engine = loadEngine();
  const fitSvg = engine.compile(`canvas w=400 h=200 bg=#ffffff
text x=20 y=40 size=20 text="A very long label here" maxw=60
text x=20 y=90 size=12 text="one two three four five six" wrap=50
math x=20 y=140 size=20 expr="a+b+c+d+e+f+g+h+i+j" maxw=40
`, { theme: "original" }).svg;
  const fitText = /<text[^>]*font-size="([\d.]+)"[^>]*>A very long label here<\/text>/.exec(fitSvg);
  assert.ok(fitText && Number(fitText[1]) < 20 && Number(fitText[1]) > 1, "text maxw= must shrink the font to fit the given width");
  const wrapBlock = /<text[^>]*>((?:<tspan[^>]*>[^<]*<\/tspan>)+)<\/text>/.exec(fitSvg);
  assert.ok(wrapBlock, "text wrap= must emit one tspan per wrapped line");
  const lines = [...wrapBlock[1].matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map((m) => m[1]);
  assert.equal(lines.join(" "), "one two three four five six", "wrapping must keep every word");
  assert.ok(lines.length >= 3, `wrap=50 must break the label into several lines (got ${lines.length})`);
  const mathSize = /data-prim="math" data-size="([\d.]+)"/.exec(fitSvg);
  assert.ok(mathSize && Number(mathSize[1]) < 20, "math maxw= must shrink the formula to fit the given width");

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-qa-"));
  const write = (name, body) => { const f = path.join(tmp, name); fs.writeFileSync(f, body); return f; };
  const clean = qaOf(write("clean.sema", `canvas w=400 h=200 bg=#ffffff
rect x=20 y=20 w=160 h=80 fill=#eef2f7 stroke=#334155 sw=1
text x=40 y=50 size=12 color=#111111 text="Encoder"
rect x=220 y=20 w=160 h=80 fill=#eef2f7 stroke=#334155 sw=1
text x=240 y=50 size=12 color=#111111 text="Decoder"
line x1=180 y1=60 x2=220 y2=60 stroke=#334155 sw=1.5 arrow=end
`), { engine });
  assert.equal(clean.pass, true, `a clean figure must pass the QA gate: ${JSON.stringify(clean.counts)}`);
  assert.equal(clean.counts.primitives, 4, "QA gate must count editable atoms (shapes + text)");

  const overflow = qaOf(write("overflow.sema", `canvas w=400 h=200 bg=#ffffff
rect x=20 y=20 w=120 h=60 fill=#eef2f7 stroke=#334155 sw=1
text x=30 y=50 size=12 color=#111111 text="Label that runs past the edge"
`), { engine });
  assert.ok(overflow.counts.overflow >= 1, "text running past its container must be reported as overflow");
  assert.equal(overflow.pass, false);

  const overlap = qaOf(write("overlap.sema", `canvas w=400 h=200 bg=#ffffff
text x=100 y=100 size=14 color=#111111 text="First label"
text x=104 y=101 size=14 color=#111111 text="Second label"
`), { engine });
  assert.ok(overlap.counts.textOverlap >= 1, "two overlapping labels must be reported");

  const cross = qaOf(write("cross.sema", `canvas w=400 h=200 bg=#ffffff
text x=100 y=100 size=12 color=#111111 text="Label"
line x1=80 y1=96 x2=160 y2=96 stroke=#334155 sw=1.5
`), { engine });
  assert.ok(cross.counts.textLineCross >= 1, "a stroke through a label must be reported");
  const halo = qaOf(write("halo.sema", `canvas w=400 h=200 bg=#ffffff
text x=100 y=100 size=12 color=#111111 halo=#ffffff halo_width=2 text="Label"
line x1=80 y1=96 x2=160 y2=96 stroke=#334155 sw=1.5
`), { engine });
  assert.equal(halo.counts.textLineCross, 0, "a halo masks the stroke behind the label");

  const through = qaOf(write("through.sema", `canvas w=400 h=200 bg=#ffffff
circle cx=200 cy=100 r=8 fill=#f59e0b stroke=#334155 sw=1
line x1=150 y1=100 x2=250 y2=100 stroke=#334155 sw=1.5 arrow=end
`), { engine });
  assert.ok(through.counts.arrowThroughNode >= 1, "a stroke crossing a non-endpoint shape must be reported");

  const residue = qaOf(write("residue.sema", `canvas w=400 h=200 bg=#ffffff
text x=40 y=60 size=12 color=#111111 text="\\angle"
text x=40 y=100 size=12 color=#111111 text="[native code]"
`), { engine });
  assert.ok(residue.counts.codeResidue >= 2, "literal backslash and [native code] must be reported as residue");
  fs.rmSync(tmp, { recursive: true, force: true });
}
// 11) connector routing: route=ortho detours around obstacles; overlay/backdrop/occlusion rules
{
  const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const { qaOf } = await import(pathToFileURL(path.join(root, "scripts", "qa_gate.mjs")).href);
  const engine = loadEngine();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-route-"));
  const write = (name, body) => { const f = path.join(tmp, name); fs.writeFileSync(f, body); return f; };
  const routed = engine.compile(`canvas w=400 h=200 bg=#ffffff
rect x=180 y=80 w=40 h=40 fill=#f59e0b stroke=#334155 sw=1
line x1=40 y1=100 x2=360 y2=100 stroke=#334155 sw=1.5 route=ortho
`, { theme: "original" }).svg;
  const d = [...routed.matchAll(/<path d="(M 40[^"]+)"/g)].map((m) => m[1])[0];
  assert.ok(d, "line route=ortho must compile to a routed path");
  const pts = d.match(/-?\d+(?:\.\d+)?/g).map(Number).reduce((acc, v, i, arr) => (i % 2 ? acc : [...acc, [v, arr[i + 1]]]), []);
  assert.ok(pts.length >= 3, `route=ortho must detour around the obstacle (got ${pts.length} points)`);
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    assert.ok(Math.abs(x1 - x2) < 0.2 || Math.abs(y1 - y2) < 0.2, "routed segments must be orthogonal");
    const crosses = Math.abs(y1 - y2) < 0.2
      ? y1 > 80 && y1 < 120 && Math.max(x1, x2) > 180 && Math.min(x1, x2) < 220
      : x1 > 180 && x1 < 220 && Math.max(y1, y2) > 80 && Math.min(y1, y2) < 120;
    assert.ok(!crosses, "routed path must not cross the obstacle interior");
  }
  const overlay = qaOf(write("overlay.sema", `canvas w=400 h=200 bg=#ffffff
rect x=180 y=80 w=40 h=40 fill=#f59e0b stroke=#334155 sw=1
line x1=40 y1=100 x2=360 y2=100 stroke=#334155 sw=1.5 overlay=1
`), { engine });
  assert.equal(overlay.counts.arrowThroughNode, 0, "overlay=1 strokes are intentional overlays, not connectors through a node");
  const plain = qaOf(write("plain.sema", `canvas w=400 h=200 bg=#ffffff
rect x=180 y=80 w=40 h=40 fill=#f59e0b stroke=#334155 sw=1
line x1=40 y1=100 x2=360 y2=100 stroke=#334155 sw=1.5
`), { engine });
  assert.ok(plain.counts.arrowThroughNode >= 1, "a connector drawn over a node must be reported");
  const occluded = qaOf(write("occluded.sema", `canvas w=400 h=200 bg=#ffffff
line x1=40 y1=100 x2=360 y2=100 stroke=#334155 sw=1.5
rect x=180 y=80 w=40 h=40 fill=#f59e0b stroke=#334155 sw=1
`), { engine });
  assert.equal(occluded.counts.arrowThroughNode, 0, "a stroke hidden behind a later opaque shape is not a visible crossing");
  const backdrop = qaOf(write("backdrop.sema", `canvas w=400 h=200 bg=#ffffff
circle cx=200 cy=100 r=40 fill=#e0f2fe stroke=none backdrop=1
line x1=40 y1=100 x2=360 y2=100 stroke=#334155 sw=1.5
`), { engine });
  assert.equal(backdrop.counts.arrowThroughNode, 0, "backdrop=1 shapes are background fills, not nodes");
  fs.rmSync(tmp, { recursive: true, force: true });
}
// round 18: --tokens <json|profile> overrides primitive defaults from the CLI
{
  const tokDir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-tokens-"));
  const tokSema = path.join(tokDir, "t.sema");
  fs.writeFileSync(tokSema, "canvas w=300 h=200 bg=#ffffff\nrect x=20 y=20 w=80 h=40\n");
  const tokJson = path.join(tokDir, "tokens.json");
  fs.writeFileSync(tokJson, JSON.stringify({ "rect.stroke": "#be123c", "rect.sw": 2 }));
  const tokOut = path.join(tokDir, "t.svg");
  const tokRun = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), tokSema, "-o", tokOut, "--tokens", tokJson], { cwd: root, encoding: "utf8" });
  assert.equal(tokRun.status, 0, tokRun.stderr);
  assert.ok(fs.readFileSync(tokOut, "utf8").includes('stroke="#be123c" stroke-width="2"'), "--tokens json must override primitive defaults");
  const profOut = path.join(tokDir, "p.svg");
  const profRun = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), tokSema, "-o", profOut, "--tokens", "topconf"], { cwd: root, encoding: "utf8" });
  assert.equal(profRun.status, 0, profRun.stderr);
  assert.ok(fs.readFileSync(profOut, "utf8").includes('stroke="#cbd5e1" stroke-width="0.8"'), "--tokens topconf must apply the topconf profile");
  fs.rmSync(tokDir, { recursive: true, force: true });
}
// round 29: three-route asset backfill layer + provenance gate
{
  const png160 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAAB4CAIAAAD6wG44AAAAz0lEQVR42u3RQQ0AAAgDsflXxhsR6MDH0uQUXDN7Ki4WABZgARZgARZgAQYswAIswAIswAIMWIAFWIAFWIAFWIABC7AAC7AAC7AAAxZgARZgARZgAQYswAIswAIswAIswIAFWIAFWIAFWIABC7AAC7AAC7AAA3YBsAALsAALsAALMGABFmABFmABFmDAAizAAizAAizAAgxYgAVYgAVYgAUYsAALsAALsAALMGABFmABFmABFmABBizAAizAAizAAgxYgAVYgAVYgAUYsAvNPej4ivZ8wr4qAAAAAElFTkSuQmCC";
  const png160Sha = crypto.createHash("sha256").update(Buffer.from(png160.split(",")[1], "base64")).digest("hex");
  const ab = await import(pathToFileURL(path.join(root, "bin", "asset-backfill.mjs")).href);
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  // route classification
  assert.equal(ab.classifySlot({ semantic: "photo_sample", prompt: "a clean render" }, "a").provider, "imagegen");
  assert.equal(ab.classifySlot({ semantic: "teaser_sample", prompt: "a clean render" }, "a").outputSemantic, "asset_thumbnail");
  assert.equal(ab.classifySlot({ semantic: "data_bitmap", kind: "spectrogram" }, "b").provider, "python");
  assert.equal(ab.classifySlot({ semantic: "data_bitmap", kind: "spectrogram" }, "b").outputSemantic, "asset_data");
  assert.equal(ab.classifySlot({ semantic: "logo", query: "simpleicons:pytorch" }, "c").provider, "registry");
  assert.equal(ab.classifySlot({ semantic: "icon", query: "iconify:lucide:database" }, "c").outputSemantic, "asset_logo");
  assert.throws(() => ab.classifySlot({ semantic: "asset_thumbnail" }, "d"), /route semantic/);
  assert.throws(() => ab.classifySlot({ semantic: "data_bitmap", kind: "nope" }, "e"), /not supported/);
  // external SVG sanitization: strip script / handlers / external refs, prefix ids, recolor
  const dirty = `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><script>alert(1)</script><defs><linearGradient id="g1"><stop offset="0" stop-color="currentColor"/></linearGradient></defs><g onload="evil()" fill="currentColor"><rect id="r1" width="10" height="10" fill="url(#g1)"/><use href="#r1"/><image href="https://evil.example/x.png"/><a href="javascript:alert(1)"><text>t</text></a></g></svg>`;
  const clean = ab.sanitizeSvg(dirty, { prefix: "p9", recolor: "#1d4ed8" });
  assert.ok(!/<script/i.test(clean) && !/onload/i.test(clean) && !/javascript:/i.test(clean) && !/https:\/\/evil/i.test(clean), "sanitizeSvg must strip scripts, handlers and external refs");
  assert.ok(!/<image/i.test(clean), "sanitizeSvg must drop nested <image>");
  assert.ok(clean.includes('width="24" height="24"'), "sanitizeSvg must normalize width/height from viewBox");
  assert.ok(clean.includes('id="p9_g1"') && clean.includes('url(#p9_g1)') && clean.includes('href="#p9_r1"'), "sanitizeSvg must prefix internal ids and references");
  assert.ok(!/currentColor/.test(clean) && clean.includes('fill="#1d4ed8"'), "sanitizeSvg must recolor currentColor/fills");
  // registry rasterization: a sanitized SVG icon becomes a PNG at the requested size (skipped without a rasterizer)
  const raster = ab.rasterizeSvg(clean, { width: 96, height: 96 });
  if (raster) {
    assert.equal(raster.width, 96);
    assert.equal(raster.height, 96);
    assert.equal(ab.naturalSizeOfBuffer(raster.buffer, "image/png").w, 96);
  }
  // python provider: deterministic 2x PNG + manifest entry
  const abDir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-ab-"));
  const abCache = path.join(abDir, "cache");
  const abManifest = path.join(abCache, "manifest.json");
  const pySema = path.join(abDir, "py.sema");
  fs.writeFileSync(pySema, `canvas w=400 h=300 bg=#ffffff figure=method\nasset id=nm x=20 y=20 w=80 h=60 semantic=data_bitmap kind=noise_map seed=7 colors="#0f172a,#1d4ed8,#93c5fd,#f8fafc"\n`);
  const pyRes = await ab.backfillSema(pySema, { online: true, cacheDir: abCache, manifestFile: abManifest });
  assert.equal(pyRes.ok, true, JSON.stringify(pyRes.misses));
  const pyEntry = ab.readManifest(abManifest).entries.find((e) => e.id === "nm");
  assert.ok(pyEntry && pyEntry.provider === "python" && pyEntry.is_synthetic === true && pyEntry.license === "generated" && pyEntry.source_url === null, "python provider manifest entry must be complete");
  assert.equal(pyEntry.width, 160); assert.equal(pyEntry.height, 120);
  assert.ok(fs.readFileSync(pySema, "utf8").includes(`src="${pyEntry.file}"`), "backfill must patch src into the .sema");
  const pySema2 = path.join(abDir, "py2.sema");
  fs.writeFileSync(pySema2, fs.readFileSync(pySema, "utf8").replace(/ src="[^"]*"/, ""));
  const pyRes2 = await ab.backfillSema(pySema2, { online: true, cacheDir: abCache, manifestFile: abManifest });
  assert.equal(pyRes2.ok, true);
  assert.equal(ab.readManifest(abManifest).entries.find((e) => e.id === "nm").sha256, pyEntry.sha256, "python provider must be deterministic for a fixed seed");
  // offline cache hit never fetches; offline miss is an explicit error
  const pySema3 = path.join(abDir, "py3.sema");
  fs.writeFileSync(pySema3, fs.readFileSync(pySema, "utf8").replace(/ src="[^"]*"/, ""));
  const pyOffline = await ab.backfillSema(pySema3, { online: false, cacheDir: abCache, manifestFile: abManifest });
  assert.equal(pyOffline.ok, true, "offline backfill must hit the cache");
  const missSema = path.join(abDir, "miss.sema");
  fs.writeFileSync(missSema, `canvas w=400 h=300 bg=#ffffff figure=method\nasset id=missing_slot x=20 y=20 w=80 h=60 semantic=data_bitmap kind=waveform seed=1\n`);
  const missRes = await ab.backfillSema(missSema, { online: false, cacheDir: abCache, manifestFile: abManifest });
  assert.equal(missRes.ok, false);
  assert.ok(/cache miss/.test(missRes.misses[0].message) && /--online/.test(missRes.misses[0].message), "offline cache miss must tell the user to run backfill --online");
  // imagegen provider: prompt suffix, fixed seed, 2x check, cache reuse
  const stub = path.join(abDir, "stub.mjs");
  fs.writeFileSync(stub, `import fs from "node:fs";\nfs.writeFileSync(process.env.SEMAGRAM_IMAGEGEN_OUT, Buffer.from(process.env.STUB_PNG_B64, "base64"));\nfs.appendFileSync(process.env.STUB_LOG, JSON.stringify({ prompt: process.env.SEMAGRAM_IMAGEGEN_PROMPT, seed: process.env.SEMAGRAM_IMAGEGEN_SEED }) + "\\n");\n`);
  const stubLog = path.join(abDir, "stub.log");
  const igSema = path.join(abDir, "ig.sema");
  fs.writeFileSync(igSema, `canvas w=400 h=300 bg=#ffffff figure=method\nasset id=teaser x=20 y=20 w=60 h=40 semantic=teaser_sample prompt="a clean 3D render of a robot arm" seed=11\n`);
  const prevCmd = process.env.SEMAGRAM_IMAGEGEN_CMD, prevB64 = process.env.STUB_PNG_B64, prevLog = process.env.STUB_LOG;
  process.env.SEMAGRAM_IMAGEGEN_CMD = `"${process.execPath}" "${stub}"`;
  process.env.STUB_PNG_B64 = png160.split(",")[1];
  process.env.STUB_LOG = stubLog;
  const igRes = await ab.backfillSema(igSema, { online: true, cacheDir: abCache, manifestFile: abManifest });
  assert.equal(igRes.ok, true, JSON.stringify(igRes.misses));
  const igEntry = ab.readManifest(abManifest).entries.find((e) => e.id === "teaser");
  assert.ok(igEntry && igEntry.provider === "imagegen" && igEntry.is_synthetic === true && igEntry.seed === 11, "imagegen manifest entry must record seed and synthetic flag");
  assert.ok(/no text/.test(igEntry.query_or_prompt) && /no labels/.test(igEntry.query_or_prompt) && /clean academic figure style/.test(igEntry.query_or_prompt), "imagegen prompt must force no text / no labels / clean academic figure style");
  const logLines = fs.readFileSync(stubLog, "utf8").trim().split(/\r?\n/);
  assert.equal(logLines.length, 1);
  assert.equal(JSON.parse(logLines[0]).seed, "11");
  const igSema2 = path.join(abDir, "ig2.sema");
  fs.writeFileSync(igSema2, fs.readFileSync(igSema, "utf8").replace(/ src="[^"]*"/, ""));
  const igOffline = await ab.backfillSema(igSema2, { online: false, cacheDir: abCache, manifestFile: abManifest });
  assert.equal(igOffline.ok, true, "imagegen cache must be reused offline");
  assert.equal(fs.readFileSync(stubLog, "utf8").trim().split(/\r?\n/).length, 1, "offline backfill must not invoke the imagegen provider");
  if (prevCmd === undefined) delete process.env.SEMAGRAM_IMAGEGEN_CMD; else process.env.SEMAGRAM_IMAGEGEN_CMD = prevCmd;
  if (prevB64 === undefined) delete process.env.STUB_PNG_B64; else process.env.STUB_PNG_B64 = prevB64;
  if (prevLog === undefined) delete process.env.STUB_LOG; else process.env.STUB_LOG = prevLog;
  // registry provider: offline hit from a seeded sanitized SVG entry
  const regSvg = ab.sanitizeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 5h18v14H3z" fill="currentColor"/></svg>`, { prefix: "a12345678", recolor: "#1d4ed8" });
  const regBuf = Buffer.from(regSvg, "utf8");
  const regSha = ab.sha256Hex(regBuf);
  fs.writeFileSync(path.join(abCache, `${regSha}.svg`), regBuf);
  const regManifest = ab.readManifest(abManifest);
  regManifest.entries.push({ id: "db_icon", semantic: "icon", provider: "registry", query_or_prompt: "iconify:lucide:database", source_url: "https://api.iconify.design/lucide/database.svg", seed: null, license: "ISC", width: 24, height: 24, sha256: regSha, is_synthetic: false, file: path.join(abCache, `${regSha}.svg`), mime: "image/svg+xml" });
  ab.writeManifest(regManifest, abManifest);
  const regSema = path.join(abDir, "reg.sema");
  fs.writeFileSync(regSema, `canvas w=400 h=300 bg=#ffffff figure=method\nasset id=db_icon x=20 y=20 w=24 h=24 semantic=icon query="iconify:lucide:database"\n`);
  const regRes = await ab.backfillSema(regSema, { online: false, cacheDir: abCache, manifestFile: abManifest });
  assert.equal(regRes.ok, true, JSON.stringify(regRes.misses));
  assert.ok(fs.readFileSync(regSema, "utf8").includes(`${regSha}.svg`), "registry slot must resolve to the cached sanitized SVG");
  // manifest verification catches tampering
  assert.equal(ab.verifyManifest({ cacheDir: abCache, manifestFile: abManifest }).ok, true);
  fs.appendFileSync(path.join(abCache, `${regSha}.svg`), "<!-- tampered -->");
  const tampered = ab.verifyManifest({ cacheDir: abCache, manifestFile: abManifest });
  assert.equal(tampered.ok, false);
  assert.ok(tampered.errors.some((e) => /sha256 mismatch/.test(e)), "verifyManifest must detect a tampered cache file");
  // engine maps slot semantics to output data-semantic
  const engOut = path.join(abDir, "eng.svg");
  const engSema = path.join(abDir, "eng.sema");
  fs.writeFileSync(engSema, `canvas w=400 h=300 bg=#ffffff figure=method\nasset x=20 y=20 w=60 h=40 src="${png160}" semantic=data_bitmap\n`);
  const engRun = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), engSema, "-o", engOut], { cwd: root, encoding: "utf8" });
  assert.equal(engRun.status, 0, engRun.stderr);
  assert.ok(fs.readFileSync(engOut, "utf8").includes('data-semantic="asset_data"'), "engine must map data_bitmap -> asset_data");
  // style-audit provenance gate: unprovenanced / semantic mismatch / synthetic unlabeled
  const provManifest = path.join(abDir, "prov.json");
  const provSema = path.join(abDir, "prov.sema");
  const provBase = `canvas w=600 h=400 bg=#ffffff figure=method\nrect x=40 y=40 w=120 h=90 rx=4 fill=#ffffff stroke=#475569 sw=0.8\nasset x=40 y=40 w=120 h=90 src="${png160}" semantic=photo_sample\n`;
  fs.writeFileSync(provManifest, JSON.stringify({ version: 1, entries: [{ id: "p", semantic: "photo_sample", provider: "imagegen", query_or_prompt: "x", source_url: null, seed: 1, license: "generated", width: 160, height: 120, sha256: png160Sha, is_synthetic: true }] }));
  const prevM2 = process.env.SEMAGRAM_ASSET_MANIFEST;
  process.env.SEMAGRAM_ASSET_MANIFEST = provManifest;
  fs.writeFileSync(provSema, provBase + `text x=40 y=160 size=12 text="synthetic sample"\n`);
  const provOk = auditStyle(provSema);
  assert.equal(provOk.bitmapWhitelist, 0, `a provenanced, labeled synthetic asset must pass (got ${provOk.bitmapWhitelist}: ${provOk.warnings.join(" | ")})`);
  fs.writeFileSync(provSema, provBase);
  const provUnlabeled = auditStyle(provSema);
  assert.ok(provUnlabeled.bitmapSyntheticUnlabeled >= 1, "a synthetic asset without a synthetic/placeholder label must be counted");
  fs.writeFileSync(provManifest, JSON.stringify({ version: 1, entries: [{ id: "p", semantic: "data_bitmap", provider: "python", query_or_prompt: "x", source_url: null, seed: 1, license: "generated", width: 160, height: 120, sha256: png160Sha, is_synthetic: false }] }));
  fs.writeFileSync(provSema, provBase);
  const provMismatch = auditStyle(provSema);
  assert.ok(provMismatch.bitmapSemanticMismatch >= 1, "a manifest semantic that maps to a different data-semantic must be counted");
  process.env.SEMAGRAM_ASSET_MANIFEST = path.join(abDir, "no-such-manifest.json");
  fs.writeFileSync(provSema, provBase);
  const provMissing = auditStyle(provSema);
  assert.ok(provMissing.bitmapUnprovenanced >= 1, "an image without a manifest entry must be counted");
  if (prevM2 === undefined) delete process.env.SEMAGRAM_ASSET_MANIFEST; else process.env.SEMAGRAM_ASSET_MANIFEST = prevM2;
  fs.rmSync(abDir, { recursive: true, force: true });
}
// round 30: topology planner + anti-template gates
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const tp = await import(pathToFileURL(path.join(root, "bin", "topology-plan.mjs")).href);
  assert.equal(tp.TOPOLOGIES.length, 7, "topology planner must expose 6 method archetypes + subplot-grid");
  for (const id of ["dual-line-dataflow", "branch-converge", "running-example", "closed-loop", "zoom-multiscale", "timeline", "subplot-grid"]) {
    assert.ok(tp.TOPOLOGIES.some((t) => t.id === id), `missing topology archetype ${id}`);
  }
  const td = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-topo-"));
  const write = (name, body) => { const p = path.join(td, name); fs.writeFileSync(p, body); return p; };
  const base = `canvas w=800 h=500 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\n`;
  const noDecl = write("nodecl.sema", base + `rect x=40 y=40 w=120 h=60 rx=6 fill=#eaf2fd stroke=#1e293b sw=1.2\ntext x=56 y=76 size=20 text="A"\n`);
  assert.ok(auditStyle(noDecl).warnings.some((w) => /^topologyPlan=missing/.test(w)), "a generated figure without a topology header must be flagged");
  const badDecl = write("baddecl.sema", "# topology: three-col — 随便写一个理由凑够字数\n" + base + `rect x=40 y=40 w=120 h=60 rx=6 fill=#eaf2fd stroke=#1e293b sw=1.2\ntext x=56 y=76 size=20 text="A"\n`);
  assert.ok(auditStyle(badDecl).warnings.some((w) => /^topologyPlan=three-col/.test(w)), "an unknown topology archetype must be flagged");
  const shortReason = write("short.sema", "# topology: closed-loop — 闭环\n" + base + `rect x=40 y=40 w=120 h=60 rx=6 fill=#eaf2fd stroke=#1e293b sw=1.2\ntext x=56 y=76 size=20 text="A"\n`);
  assert.ok(auditStyle(shortReason).warnings.some((w) => /^topologyPlan=reason/.test(w)), "a topology declaration without a real reason must be flagged");
  const unfit = write("unfit.sema", "# topology: closed-loop — 声明闭环但布局里没有回边\n" + base + `rect x=40 y=40 w=120 h=60 rx=6 fill=#eaf2fd stroke=#1e293b sw=1.2\ntext x=56 y=76 size=20 text="A"\nline x1=160 y1=70 x2=240 y2=70 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\n`);
  const unfitRes = auditStyle(unfit);
  assert.equal(unfitRes.topologyFit, 0, "closed-loop without a backward arrow must fail the fit check");
  assert.ok(unfitRes.warnings.some((w) => /^topologyFit=0/.test(w)));
  const fit = write("fit.sema", "# topology: closed-loop — 观察结果沿外轨回到 agent 起点\n" + base + `rect x=40 y=40 w=120 h=60 rx=6 fill=#eaf2fd stroke=#1e293b sw=1.2\ntext x=56 y=76 size=20 text="A"\nline x1=160 y1=70 x2=240 y2=70 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\npath d="M 240 110 L 240 150 L 40 150 L 40 110" fill=none stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\n`);
  const fitRes = auditStyle(fit);
  assert.equal(fitRes.topologyFit, 1, "closed-loop with a backward path must pass the fit check");
  assert.ok(!fitRes.warnings.some((w) => /^topology/.test(w)));
  assert.equal((await tp.checkTopology(fit)).ok, true, "topology-plan check must accept a declared + realised topology");
  assert.equal((await tp.checkTopology(unfit)).ok, false, "topology-plan check must reject an unrealised topology");
  const threeCol = write("threecol.sema", "# topology: dual-line-dataflow — 声明双线但实际是三栏模板\n" + `canvas w=1200 h=760 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\n` +
    `illustration kind=step_badge n=1 x=24 y=24 size=28 r=10 color=#1d4ed8\nillustration kind=step_badge n=2 x=420 y=24 size=28 r=10 color=#1d4ed8\nillustration kind=step_badge n=3 x=816 y=24 size=28 r=10 color=#1d4ed8\n` +
    `panel style=paper x=24 y=80 w=360 h=260 fill=#eaf2fd\npanel style=paper x=420 y=80 w=360 h=260 fill=#fff6df\npanel style=paper x=816 y=80 w=360 h=260 fill=#eefaf8\n` +
    `line x1=24 y1=360 x2=1176 y2=360 stroke=#94a3b8 sw=0.8 dash="3,3"\n` +
    `math x=24 y=420 size=16 expr="L = a + b + c + d"\nmath x=24 y=460 size=16 expr="q = x + y + z + w"\ntokens x=24 y=500 items="a,b,c" w=40 h=24 gap=4 rx=4 fill=#ffffff stroke=#1e293b sw=0.8 size=16\nstatus_badge x=24 y=560 text="single GPU" status=neutral size=16\n`);
  const threeColRes = auditStyle(threeCol);
  assert.equal(threeColRes.templateThreeCol, 1, "3 same-row panels + header badges + full-width dashed divider + bottom miscellany must trip templateThreeCol");
  assert.ok(threeColRes.warnings.some((w) => /^templateThreeCol=1/.test(w)));
  const dotNum = write("dotnum.sema", "# topology: running-example — 编号点阵测试用例\n" + base + `dot_row x=40 y=60 n=4 r=5 gap=16 colors="#cbd5e1,#1d4ed8" labels="1,2,3,4" label_size=16\n`);
  assert.equal(auditStyle(dotNum).decorativeDotRow, 1, "a 1..n numbered dot_row is decorative");
  const dotReal = write("dotreal.sema", "# topology: running-example — 真实标签点阵测试用例\n" + base + `dot_row x=40 y=60 n=3 r=5 gap=16 colors="#cbd5e1,#1d4ed8" labels="Adapter,Prompt,LoRA" label_size=16\n`);
  assert.equal(auditStyle(dotReal).decorativeDotRow, 0, "a dot_row with real labels is not decorative");
  const dotPanel = write("dotpanel.sema", "# topology: running-example — 面板内无标签点阵测试用例\n" + base + `panel style=paper x=20 y=20 w=400 h=200 fill=#eaf2fd\ndot_row x=60 y=80 n=6 r=5 gap=14 colors="#cbd5e1,#1d4ed8"\n`);
  assert.equal(auditStyle(dotPanel).decorativeDotRow, 0, "an unlabelled dot_row inside a panel is a token row, not decoration");
  const slabYellow = write("slabyellow.sema", "# topology: running-example — 黄色 3D 块测试用例\n" + base + `slab x=40 y=60 w=56 h=60 n=4 cap=10 tilt=0.24 colors="#fde68a,#fcd34d,#fbbf24,#f59e0b" stroke=#1e293b sw=0.8\n`);
  assert.equal(auditStyle(slabYellow).genericSlab, 1, "a yellow slab floating outside panels with no wire is generic");
  const slabBlue = write("slabblue.sema", "# topology: running-example — 蓝色 3D 块测试用例\n" + base + `slab x=40 y=60 w=56 h=60 n=4 cap=10 tilt=0.24 colors="#dbeafe,#bfdbfe,#93c5fd,#60a5fa" stroke=#1e293b sw=0.8\n`);
  assert.equal(auditStyle(slabBlue).genericSlab, 0, "a non-yellow slab is not the generic amber stack");
  const badgeGen = write("badgegen.sema", "# topology: running-example — 通用徽章测试用例\n" + base + `status_badge x=40 y=60 text="single GPU" status=neutral size=16\nstatus_badge x=200 y=60 text="15 tasks" status=neutral size=16\nstatus_badge x=360 y=60 text="frozen" status=frozen size=16\n`);
  assert.equal(auditStyle(badgeGen).genericBadge, 2, "single GPU / 15 tasks are generic capability badges; frozen is a module state");
  const orphan = write("orphan.sema", "# topology: running-example — 底部孤立公式测试用例\n" + `canvas w=800 h=600 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\npanel style=paper x=24 y=24 w=360 h=200 fill=#eaf2fd\npanel style=paper x=416 y=24 w=360 h=200 fill=#fff6df\nmath x=24 y=300 size=16 expr="L = a + b + c + d"\nmath x=24 y=340 size=16 expr="q = x + y + z + w"\nmath x=24 y=380 size=16 expr="p = m + n + o + r"\n`);
  assert.equal(auditStyle(orphan).orphanFormula, 3, "3 flat formulas stacked below the panels must be counted as orphan formulas");
  const inPanel = write("inpanel.sema", "# topology: running-example — 面板内公式测试用例\n" + `canvas w=800 h=600 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\npanel style=paper x=24 y=24 w=360 h=400 fill=#eaf2fd\nmath x=40 y=300 size=16 expr="L = a + b + c + d"\nmath x=40 y=340 size=16 expr="q = x + y + z + w"\nmath x=40 y=380 size=16 expr="p = m + n + o + r"\n`);
  assert.equal(auditStyle(inPanel).orphanFormula, 0, "formulas inside a panel are attached to the module, not orphaned");
  fs.rmSync(td, { recursive: true, force: true });
  for (const f of ["architecture_transformer", "paper_diffupac", "pipeline_rag", "training_pipeline_3d", "conceptual_compare", "radial_taxonomy", "taxonomy_tree", "ablation_bars", "agent_loop", "paper_wkm"]) {
    const res = auditStyle(path.join(root, "docs", "validation", "generation", `${f}.sema`));
    assert.equal(res.warnings.length, 0, `${f}.sema must stay clean under round 30 gates: ${res.warnings.join(" | ")}`);
    assert.ok(res.topology && res.topology !== "none", `${f}.sema must declare a topology archetype`);
    assert.equal(res.topologyFit, 1, `${f}.sema must realise its declared topology`);
  }
}
// round 31: planner evidence checklist + provenance gates
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const tp = await import(pathToFileURL(path.join(root, "bin", "topology-plan.mjs")).href);
  const td = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-evidence-"));
  const write = (name, body) => { const p = path.join(td, name); fs.writeFileSync(p, body); return p; };
  const topo = `# topology: running-example — 证据清单测试用例的拓扑声明\n`;
  const base = `canvas w=800 h=500 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\n`;
  const body = `text x=40 y=60 size=20 text="Planner"\ntext x=40 y=100 size=20 text="Memory"\ntext x=40 y=140 size=20 text="Critic"\ntext x=40 y=180 size=20 text="csvkit #412"\ntext x=40 y=220 size=20 text="0.42"\n`;
  const noEv = write("noev.sema", topo + base + body);
  assert.ok(auditStyle(noEv).warnings.some((w) => /^evidencePlan=missing/.test(w)), "a generated figure without an evidence header must be flagged");
  const okEv = write("okev.sema", `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412; illustrative=0.42\n` + topo + base + body);
  const okRes = auditStyle(okEv);
  assert.ok(!okRes.warnings.some((w) => /^(evidencePlan|evidenceCoverage|numberProvenance|illustrativeUnlabeled|abbrUnexplained)=/.test(w)), `a grounded evidence header must pass: ${okRes.warnings.join(" | ")}`);
  assert.equal(okRes.evidenceCoverage, 0);
  assert.equal(okRes.illustrativeUnlabeled, 0);
  assert.equal((await tp.checkEvidence(okEv)).ok, true, "topology-plan evidence must accept a grounded declaration");
  assert.equal((await tp.checkEvidence(noEv)).ok, false, "topology-plan evidence must reject a missing declaration");
  const parsed = tp.parseEvidence(fs.readFileSync(okEv, "utf8"));
  assert.deepEqual(parsed.modules, ["Planner", "Memory", "Critic"]);
  assert.deepEqual(parsed.examples, ["csvkit #412"]);
  assert.deepEqual(parsed.illustrative, ["0.42"]);
  const fewMod = write("fewmod.sema", `# evidence: modules=Planner|Memory; examples=csvkit #412\n` + topo + base + body);
  assert.ok(auditStyle(fewMod).warnings.some((w) => /^evidencePlan=modules/.test(w)), "fewer than 3 declared modules must be flagged");
  const noEx = write("noex.sema", `# evidence: modules=Planner|Memory|Critic\n` + topo + base + body);
  assert.ok(auditStyle(noEx).warnings.some((w) => /^evidencePlan=examples/.test(w)), "a declaration without examples/numbers/illustrative must be flagged");
  const missCov = write("misscov.sema", `# evidence: modules=Planner|Memory|Critic|Router; examples=csvkit #412\n` + topo + base + body);
  const missRes = auditStyle(missCov);
  assert.equal(missRes.evidenceCoverage, 1, "a declared module missing from the figure must be counted");
  assert.ok(missRes.warnings.some((w) => /^evidenceCoverage=1/.test(w)));
  const omitted = write("omitted.sema", `# evidence: modules=Planner|Memory|Critic|~Router; examples=csvkit #412\n` + topo + base + body);
  assert.equal(auditStyle(omitted).evidenceCoverage, 0, "a ~-prefixed module is declared as deliberately omitted");
  const barsBody = body + `bars x=40 y=260 w=200 h=100 values="0.5,0.3,0.2" labels="a,b,c"\n`;
  const noProv = write("noprov.sema", `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412\n` + topo + base + barsBody);
  const noProvRes = auditStyle(noProv);
  assert.equal(noProvRes.numberProvenance, 0, "numeric data atoms without numbers=/illustrative= must fail numberProvenance");
  assert.ok(noProvRes.warnings.some((w) => /^numberProvenance=0/.test(w)));
  const prov = write("prov.sema", `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412; illustrative=0.42\n` + topo + base + barsBody);
  assert.equal(auditStyle(prov).numberProvenance, 1, "illustrative= satisfies numberProvenance");
  const illMiss = write("illmiss.sema", `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412; illustrative=0.99\n` + topo + base + barsBody);
  const illRes = auditStyle(illMiss);
  assert.equal(illRes.illustrativeUnlabeled, 1, "a declared illustrative item missing from the figure must be flagged");
  assert.ok(illRes.warnings.some((w) => /^illustrativeUnlabeled=1/.test(w)));
  const abbrPanel = `panel style=paper x=20 y=20 w=420 h=220 fill=#eaf2fd\n`;
  const abbrBad = write("abbrbad.sema", `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412\n` + topo + base + abbrPanel + `text x=40 y=60 size=20 text="XQZ + QWE"\ntext x=40 y=100 size=20 text="ASDF/ZXCV"\n`);
  const abbrBadRes = auditStyle(abbrBad);
  assert.equal(abbrBadRes.abbrUnexplained, 4, "4 unexplained all-caps abbreviations in one panel must trip abbrUnexplained");
  assert.ok(abbrBadRes.warnings.some((w) => /^abbrUnexplained=4/.test(w)));
  const abbrGood = write("abbrgood.sema", `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412\n` + topo + base + abbrPanel + `text x=40 y=60 size=20 text="XQZ (Xylophone Query Zone)"\ntext x=40 y=100 size=20 text="QWE (Query Weight Engine)"\ntext x=40 y=140 size=20 text="ASDF (Adaptive Sparse Data Flow)"\ntext x=40 y=180 size=20 text="ZXCV (Zero-Copy Vector)"\n`);
  assert.equal(auditStyle(abbrGood).abbrUnexplained, 0, "in-figure expansions must clear abbrUnexplained");
  const abbrDecl = write("abbrdecl.sema", `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412; abbr=XQZ=Xylophone Query Zone|QWE=Query Weight Engine|ASDF=Adaptive Sparse Data Flow|ZXCV=Zero-Copy Vector\n` + topo + base + abbrPanel + `text x=40 y=60 size=20 text="XQZ + QWE"\ntext x=40 y=100 size=20 text="ASDF/ZXCV"\ntext x=40 y=140 size=16 text="Xylophone Query Zone · Query Weight Engine · Adaptive Sparse Data Flow · Zero-Copy Vector"\n`);
  assert.equal(auditStyle(abbrDecl).abbrUnexplained, 0, "abbr= declarations whose expansions appear in the figure must clear abbrUnexplained");
  fs.rmSync(td, { recursive: true, force: true });
  for (const f of ["architecture_transformer", "paper_diffupac", "pipeline_rag", "training_pipeline_3d", "conceptual_compare", "radial_taxonomy", "taxonomy_tree", "ablation_bars", "agent_loop", "paper_wkm"]) {
    const file = path.join(root, "docs", "validation", "generation", `${f}.sema`);
    const res = auditStyle(file);
    assert.equal(res.warnings.length, 0, `${f}.sema must stay clean under round 31 evidence gates: ${res.warnings.join(" | ")}`);
    assert.ok(res.evidence && res.evidence.modules >= 3, `${f}.sema must declare >=3 evidence modules`);
    assert.equal(res.evidenceCoverage, 0, `${f}.sema evidence items must all appear in the figure`);
    assert.equal(res.abbrUnexplained, 0, `${f}.sema must not cluster unexplained abbreviations`);
    assert.equal((await tp.checkEvidence(file)).ok, true, `${f}.sema must pass topology-plan evidence`);
  }
}
// round 32: template-adjacent layout blind spots — unwired data panels + disconnected panel rows
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const td = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-layout-"));
  const write = (name, body) => { const p = path.join(td, name); fs.writeFileSync(p, body); return p; };
  const topo = `# topology: dual-line-dataflow — 布局门禁测试用例的拓扑声明\n`;
  const ev = `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412; illustrative=0.42\n`;
  const base = `canvas w=800 h=500 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\n`;
  const zoneBars = `zone x=20 y=20 w=400 h=300 fill=#f8fafc stroke=#cbd5e1 sw=0.8\nbars x=40 y=60 w=200 h=100 values="0.5,0.3,0.2" labels="a,b,c"\ntext x=40 y=340 size=20 text="Planner"\ntext x=40 y=370 size=20 text="Memory"\ntext x=40 y=400 size=20 text="Critic"\ntext x=40 y=430 size=20 text="csvkit #412"\ntext x=40 y=460 size=20 text="0.42"\n`;
  const unwired = write("unwired.sema", ev + topo + base + zoneBars);
  const unwiredRes = auditStyle(unwired);
  assert.equal(unwiredRes.unwiredDataPanel, 1, "a zone holding bars with no wire crossing it must trip unwiredDataPanel");
  assert.ok(unwiredRes.warnings.some((w) => /^unwiredDataPanel=1/.test(w)));
  const wired = write("wired.sema", ev + topo + base + zoneBars + `line x1=380 y1=170 x2=520 y2=170 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\n`);
  assert.equal(auditStyle(wired).unwiredDataPanel, 0, "a wire crossing the zone boundary must clear unwiredDataPanel");
  const dataFig = write("datafig.sema", `# topology: subplot-grid — 数据图布局门禁测试用例\n` + `canvas w=800 h=500 bg=#ffffff font=arial rect_rx=0 snap=4 figure=data\n` + zoneBars);
  assert.equal(auditStyle(dataFig).unwiredDataPanel, 0, "figure=data has no flow arrows, so unwiredDataPanel must not apply");
  const twoRows = `panel style=paper x=20 y=20 w=180 h=140 fill=#eaf2fd\npanel style=paper x=220 y=20 w=180 h=140 fill=#fff6df\npanel style=paper x=20 y=260 w=180 h=140 fill=#eefaf8\npanel style=paper x=220 y=260 w=180 h=140 fill=#fef2f2\ntext x=40 y=60 size=20 text="Planner"\ntext x=40 y=300 size=20 text="Memory"\ntext x=40 y=340 size=20 text="Critic"\ntext x=40 y=380 size=20 text="csvkit #412"\ntext x=40 y=420 size=20 text="0.42"\n`;
  const disconn = write("disconn.sema", ev + topo + base + twoRows);
  const disconnRes = auditStyle(disconn);
  assert.equal(disconnRes.disconnectedRows, 1, "two rows of panels with no wire between rows must trip disconnectedRows");
  assert.ok(disconnRes.warnings.some((w) => /^disconnectedRows=1/.test(w)));
  const bridged = write("bridged.sema", ev + topo + base + twoRows + `line x1=110 y1=160 x2=110 y2=260 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\n`);
  assert.equal(auditStyle(bridged).disconnectedRows, 0, "a wire spanning the two rows must clear disconnectedRows");
  const oneRow = write("onerow.sema", ev + topo + base + `panel style=paper x=20 y=20 w=180 h=140 fill=#eaf2fd\npanel style=paper x=220 y=20 w=180 h=140 fill=#fff6df\ntext x=40 y=60 size=20 text="Planner"\ntext x=40 y=100 size=20 text="Memory"\ntext x=40 y=140 size=20 text="Critic"\ntext x=40 y=180 size=20 text="csvkit #412"\ntext x=40 y=220 size=20 text="0.42"\n`);
  assert.equal(auditStyle(oneRow).disconnectedRows, 0, "a single row of panels is not a disconnected-rows layout");
  fs.rmSync(td, { recursive: true, force: true });
  for (const f of ["architecture_transformer", "paper_diffupac", "pipeline_rag", "training_pipeline_3d", "conceptual_compare", "radial_taxonomy", "taxonomy_tree", "ablation_bars", "agent_loop", "paper_wkm"]) {
    const res = auditStyle(path.join(root, "docs", "validation", "generation", `${f}.sema`));
    assert.equal(res.unwiredDataPanel, 0, `${f}.sema must not have unwired data panels`);
    assert.equal(res.disconnectedRows, 0, `${f}.sema must not have disconnected panel rows`);
  }
}
// round 33: formula overload — formula walls and formulas outnumbering connectors
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const td = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-formula-"));
  const write = (name, body) => { const p = path.join(td, name); fs.writeFileSync(p, body); return p; };
  const topo = `# topology: dual-line-dataflow — 公式门禁测试用例的拓扑声明\n`;
  const ev = `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412; illustrative=0.42\n`;
  const base = `canvas w=800 h=500 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\n`;
  const labels = `text x=40 y=460 size=20 text="Planner"\ntext x=140 y=460 size=20 text="Memory"\ntext x=240 y=460 size=20 text="Critic"\ntext x=340 y=460 size=20 text="csvkit #412"\ntext x=440 y=460 size=20 text="0.42"\n`;
  const wall = write("wall.sema", ev + topo + base + `math x=40 y=60 size=16 expr="a = b + c"\nmath x=40 y=100 size=16 expr="d = e + f"\nmath x=40 y=140 size=16 expr="g = h + i"\nmath x=40 y=180 size=16 expr="j = k + l"\n` + labels);
  const wallRes = auditStyle(wall);
  assert.equal(wallRes.formulaWall, 4, "4 math atoms stacked vertically must trip formulaWall");
  assert.ok(wallRes.warnings.some((w) => /^formulaWall=4/.test(w)));
  const three = write("three.sema", ev + topo + base + `math x=40 y=60 size=16 expr="a = b + c"\nmath x=40 y=100 size=16 expr="d = e + f"\nmath x=40 y=140 size=16 expr="g = h + i"\n` + labels);
  assert.equal(auditStyle(three).formulaWall, 0, "3 stacked math atoms stay below the formulaWall threshold");
  const spread = write("spread.sema", ev + topo + base + `math x=40 y=60 size=16 expr="a = b + c"\nmath x=200 y=60 size=16 expr="d = e + f"\nmath x=360 y=60 size=16 expr="g = h + i"\nmath x=520 y=60 size=16 expr="j = k + l"\n` + labels);
  assert.equal(auditStyle(spread).formulaWall, 0, "math atoms spread horizontally are not a formula wall");
  const overload = write("overload.sema", ev + topo + base + `math x=40 y=60 size=16 expr="a = b + c"\nmath x=160 y=60 size=16 expr="d = e + f"\nmath x=280 y=60 size=16 expr="g = h + i"\nmath x=400 y=60 size=16 expr="j = k + l"\nmath x=520 y=60 size=16 expr="m = n + o"\nmath x=640 y=60 size=16 expr="p = q + r"\nmath x=40 y=140 size=16 expr="s = t + u"\nline x1=40 y1=200 x2=120 y2=200 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\nline x1=140 y1=200 x2=220 y2=200 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\n` + labels);
  const overloadRes = auditStyle(overload);
  assert.equal(overloadRes.formulaOverload, 7, "7 math atoms with only 2 connectors must trip formulaOverload");
  assert.ok(overloadRes.warnings.some((w) => /^formulaOverload=7/.test(w)));
  const wired = write("wired.sema", ev + topo + base + `math x=40 y=60 size=16 expr="a = b + c"\nmath x=160 y=60 size=16 expr="d = e + f"\nmath x=280 y=60 size=16 expr="g = h + i"\nmath x=400 y=60 size=16 expr="j = k + l"\nmath x=520 y=60 size=16 expr="m = n + o"\nmath x=640 y=60 size=16 expr="p = q + r"\nmath x=40 y=140 size=16 expr="s = t + u"\n` + Array.from({ length: 8 }, (_, i) => `line x1=${40 + i * 80} y1=200 x2=${100 + i * 80} y2=200 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\n`).join("") + labels);
  assert.equal(auditStyle(wired).formulaOverload, 0, "7 math atoms with 8 connectors are not overloaded");
  const dataFig = write("datafig.sema", `# topology: subplot-grid — 数据图公式门禁测试用例\n` + `canvas w=800 h=500 bg=#ffffff font=arial rect_rx=0 snap=4 figure=data\n` + `math x=40 y=60 size=16 expr="a = b + c"\nmath x=160 y=60 size=16 expr="d = e + f"\nmath x=280 y=60 size=16 expr="g = h + i"\nmath x=400 y=60 size=16 expr="j = k + l"\nmath x=520 y=60 size=16 expr="m = n + o"\nmath x=640 y=60 size=16 expr="p = q + r"\nmath x=40 y=140 size=16 expr="s = t + u"\n`);
  assert.equal(auditStyle(dataFig).formulaOverload, 0, "figure=data is exempt from formulaOverload");
  fs.rmSync(td, { recursive: true, force: true });
  for (const f of ["architecture_transformer", "paper_diffupac", "pipeline_rag", "training_pipeline_3d", "conceptual_compare", "radial_taxonomy", "taxonomy_tree", "ablation_bars", "agent_loop", "paper_wkm"]) {
    const res = auditStyle(path.join(root, "docs", "validation", "generation", `${f}.sema`));
    assert.equal(res.formulaWall, 0, `${f}.sema must not have a formula wall`);
    assert.equal(res.formulaOverload, 0, `${f}.sema must not be formula-overloaded`);
  }
}
// round 34: figure-type-aware style profiles — the declared type must be visible in the layout,
// formula gates are scoped to architecture/pipeline, and data/comparison/concept figures must not
// be forced into the nested-module + zoom architecture style.
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const td = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-figtype-"));
  const write = (name, body) => { const p = path.join(td, name); fs.writeFileSync(p, body); return p; };
  const topo = `# topology: dual-line-dataflow — 图类型门禁测试用例的拓扑声明\n`;
  const ev = `# evidence: modules=Planner|Memory|Critic; examples=csvkit #412; illustrative=0.42\n`;
  const base = `canvas w=800 h=500 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\n`;
  const labels = `text x=40 y=460 size=20 text="Planner"\ntext x=140 y=460 size=20 text="Memory"\ntext x=240 y=460 size=20 text="Critic"\ntext x=340 y=460 size=20 text="csvkit #412"\ntext x=440 y=460 size=20 text="0.42"\n`;
  const noType = write("notype.sema", ev + topo + base + labels);
  assert.ok(auditStyle(noType).warnings.some((w) => /^figureTypePlan=missing/.test(w)), "missing # figure-type must warn");
  const badType = write("badtype.sema", ev + topo + `# figure-type: diagram\n` + base + labels);
  assert.ok(auditStyle(badType).warnings.some((w) => /^figureTypePlan=diagram/.test(w)), "unknown figure type must warn");
  const arch = write("arch.sema", ev + topo + `# figure-type: architecture\n` + base + `panel x=40 y=40 w=320 h=240 fill=#eef2f7 stroke=#1e293b sw=1.2 rx=8\nrect x=60 y=80 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\nline x1=260 y1=110 x2=340 y2=110 stroke=#1e293b sw=1.2 arrow=end arrow_size=5 arrow_units=px\nline x1=260 y1=150 x2=340 y2=150 stroke=#1e293b sw=1.2 arrow=end arrow_size=5 arrow_units=px\n` + labels);
  assert.equal(auditStyle(arch).figureTypeFit, 1, "architecture with a nested container + connectors fits");
  const archFlat = write("archflat.sema", ev + topo + `# figure-type: architecture\n` + base + `rect x=60 y=80 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\nline x1=260 y1=110 x2=340 y2=110 stroke=#1e293b sw=1.2 arrow=end arrow_size=5 arrow_units=px\nline x1=260 y1=150 x2=340 y2=150 stroke=#1e293b sw=1.2 arrow=end arrow_size=5 arrow_units=px\n` + labels);
  assert.equal(auditStyle(archFlat).figureTypeFit, 0, "architecture without nested containers must fail figureTypeFit");
  const dataFit = write("datafit.sema", ev + topo + `# figure-type: data\n` + base + `bars x=40 y=60 w=200 h=120 values="1,2,3"\nheatmap x=300 y=60 w=120 h=120 cols=3 rows=3 values="1,0,0,0,1,0,0,0,1"\n` + labels);
  assert.equal(auditStyle(dataFit).figureTypeFit, 1, "data with >=2 data atoms fits");
  const dataFlat = write("dataflat.sema", ev + topo + `# figure-type: data\n` + base + labels);
  assert.equal(auditStyle(dataFlat).figureTypeFit, 0, "data without data atoms must fail figureTypeFit");
  const cmpFit = write("cmpfit.sema", ev + topo + `# figure-type: comparison\n` + base + `rect x=40 y=60 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\nrect x=280 y=60 w=200 h=100 rx=6 fill=#dcfce7 stroke=#1e293b sw=1.2\n` + labels);
  assert.equal(auditStyle(cmpFit).figureTypeFit, 1, "comparison with row-aligned containers fits");
  const cmpFlat = write("cmpflat.sema", ev + topo + `# figure-type: comparison\n` + base + `rect x=40 y=60 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\nrect x=300 y=260 w=200 h=100 rx=6 fill=#dcfce7 stroke=#1e293b sw=1.2\n` + labels);
  assert.equal(auditStyle(cmpFlat).figureTypeFit, 0, "comparison without aligned containers must fail figureTypeFit");
  const exFit = write("exfit.sema", ev + topo + `# figure-type: running-example\n` + base + `text x=40 y=60 size=20 text="csvkit #412"\ntext x=40 y=300 size=20 text="csvkit #412"\n` + labels);
  assert.equal(auditStyle(exFit).figureTypeFit, 1, "running-example with the same example spanning >=18%H fits");
  const exFlat = write("exflat.sema", ev + topo + `# figure-type: running-example\n` + base + labels);
  assert.equal(auditStyle(exFlat).figureTypeFit, 0, "running-example without a spanning example must fail figureTypeFit");
  const conceptFit = write("conceptfit.sema", ev + topo + `# figure-type: concept\n` + base + `illustration kind=molecule x=40 y=60 size=64\n` + labels);
  assert.equal(auditStyle(conceptFit).figureTypeFit, 1, "concept with an illustration + text fits");
  const conceptFlat = write("conceptflat.sema", ev + topo + `# figure-type: concept\n` + base + labels);
  assert.equal(auditStyle(conceptFlat).figureTypeFit, 0, "concept without a visual metaphor must fail figureTypeFit");
  const nestedZoom = `panel x=40 y=40 w=320 h=240 fill=#eef2f7 stroke=#1e293b sw=1.2 rx=8\nrect x=60 y=80 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\nrect x=60 y=190 w=200 h=60 rx=6 fill=#dcfce7 stroke=#1e293b sw=1.2\nzoom_callout x=60 y=80 w=200 h=100 tx=400 ty=40 tw=320 th=240 stroke=#1e293b sw=1.2 rx=8 fill=#eef2f7\n`;
  const cmpMismatch = write("cmpmismatch.sema", ev + topo + `# figure-type: comparison\n` + base + nestedZoom + labels);
  const cmpMisRes = auditStyle(cmpMismatch);
  assert.equal(cmpMisRes.styleTypeMismatch, 1, "comparison figure forced into nested modules + zoom must trip styleTypeMismatch");
  assert.ok(cmpMisRes.warnings.some((w) => /^styleTypeMismatch=1/.test(w)));
  const archMismatch = write("archmismatch.sema", ev + topo + `# figure-type: architecture\n` + base + nestedZoom + labels);
  assert.equal(auditStyle(archMismatch).styleTypeMismatch, 0, "architecture figure with nested modules + zoom is fine");
  const sevenMath = `math x=40 y=60 size=16 expr="a = b + c"\nmath x=160 y=60 size=16 expr="d = e + f"\nmath x=280 y=60 size=16 expr="g = h + i"\nmath x=400 y=60 size=16 expr="j = k + l"\nmath x=520 y=60 size=16 expr="m = n + o"\nmath x=640 y=60 size=16 expr="p = q + r"\nmath x=40 y=140 size=16 expr="s = t + u"\nline x1=40 y1=200 x2=120 y2=200 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\nline x1=140 y1=200 x2=220 y2=200 stroke=#334155 sw=1.2 arrow=end arrow_size=6 arrow_units=px\n`;
  const archOver = write("archover.sema", ev + topo + `# figure-type: architecture\n` + base + sevenMath + labels);
  assert.equal(auditStyle(archOver).formulaOverload, 7, "architecture with 7 math + 2 connectors is formula-overloaded");
  const cmpOver = write("cmpover.sema", ev + topo + `# figure-type: comparison\n` + base + sevenMath + labels);
  assert.equal(auditStyle(cmpOver).formulaOverload, 0, "comparison figures are outside the architecture formula scope");
  const exOver = write("exover.sema", ev + topo + `# figure-type: running-example\n` + base + sevenMath + labels);
  assert.equal(auditStyle(exOver).formulaOverload, 0, "running-example figures are outside the architecture formula scope");
  fs.rmSync(td, { recursive: true, force: true });
  for (const f of ["architecture_transformer", "paper_diffupac", "pipeline_rag", "training_pipeline_3d", "conceptual_compare", "radial_taxonomy", "taxonomy_tree", "ablation_bars", "agent_loop", "paper_wkm"]) {
    const res = auditStyle(path.join(root, "docs", "validation", "generation", `${f}.sema`));
    assert.equal(res.figureTypeFit, 1, `${f}.sema must declare a figure type visible in its layout`);
    assert.equal(res.styleTypeMismatch, 0, `${f}.sema must not force an architecture style onto another figure type`);
    assert.equal(res.formulaWall, 0, `${f}.sema must not have a formula wall`);
    assert.equal(res.formulaOverload, 0, `${f}.sema must not be formula-overloaded`);
  }
}
// round 35: hollow model modules, floating panels and unlabeled matrices — a composite neural
// network block must show its internal architecture, every top-level panel must be wired into the
// data flow, and a large matrix illustration must carry row/column labels.
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const td = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-hollow-"));
  const write = (name, body) => { const p = path.join(td, name); fs.writeFileSync(p, body); return p; };
  const head = `# figure-type: architecture\n# topology: dual-line-dataflow — 模型模块内部架构门禁测试用例\n# evidence: modules=Transformer|Encoder|Decoder; examples=csvkit #412; illustrative=0.42\n`;
  const base = `canvas w=800 h=500 bg=#ffffff font=arial rect_rx=0 snap=4 figure=method\n`;
  const labels = `text x=40 y=460 size=20 text="Transformer"\ntext x=140 y=460 size=20 text="Encoder"\ntext x=240 y=460 size=20 text="Decoder"\ntext x=340 y=460 size=20 text="csvkit #412"\ntext x=440 y=460 size=20 text="0.42"\n`;
  const hollow = write("hollow.sema", head + base + `rect x=40 y=40 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\ntext x=60 y=80 size=20 text="Transformer"\n` + labels);
  assert.equal(auditStyle(hollow).hollowModule, 1, "a Transformer block drawn as a single text box must be flagged as hollow");
  const nested = write("nested.sema", head + base + `rect x=40 y=40 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\ntext x=60 y=68 size=20 text="Transformer"\nrect x=60 y=80 w=160 h=50 rx=4 fill=#ffffff stroke=#1e293b sw=1.2\ntext x=70 y=110 size=16 text="Self-Attention"\n` + labels);
  assert.equal(auditStyle(nested).hollowModule, 0, "a Transformer block with a nested sub-module is not hollow");
  const withIllus = write("illus.sema", head + base + `rect x=40 y=40 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\ntext x=60 y=80 size=20 text="Encoder"\nillustration kind=matrix x=60 y=70 size=40\n` + labels);
  assert.equal(auditStyle(withIllus).hollowModule, 0, "an Encoder block with an illustration inside is not hollow");
  const leaf = write("leaf.sema", head + base + `rect x=40 y=40 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\ntext x=60 y=80 size=20 text="MLP"\n` + labels);
  assert.equal(auditStyle(leaf).hollowModule, 0, "leaf operations (MLP) are allowed to be simple blocks");
  const nonArch = write("nonarch.sema", head + base + `rect x=40 y=40 w=200 h=100 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\ntext x=60 y=80 size=20 text="Policy Gradient"\n` + labels);
  assert.equal(auditStyle(nonArch).hollowModule, 0, "objective blocks (Policy Gradient) are not model modules");
  const tiny = write("tiny.sema", head + base + `rect x=40 y=40 w=60 h=40 rx=6 fill=#dbeafe stroke=#1e293b sw=1.2\ntext x=48 y=64 size=16 text="Encoder"\n` + labels);
  assert.equal(auditStyle(tiny).hollowModule, 0, "small blocks below 1.2% canvas are not checked");
  const wired = write("wired.sema", head + base + `panel x=40 y=40 w=300 h=200 fill=#eef2f7 stroke=#1e293b sw=1.2 rx=8\npanel x=420 y=40 w=300 h=200 fill=#eef2f7 stroke=#1e293b sw=1.2 rx=8\nline x1=340 y1=140 x2=420 y2=140 stroke=#1e293b sw=1.2 arrow=end arrow_size=5 arrow_units=px\n` + labels);
  assert.equal(auditStyle(wired).floatingPanel, 0, "panels wired by a connector are not floating");
  const unwired = write("unwired.sema", head + base + `panel x=40 y=40 w=300 h=200 fill=#eef2f7 stroke=#1e293b sw=1.2 rx=8\npanel x=420 y=40 w=300 h=200 fill=#eef2f7 stroke=#1e293b sw=1.2 rx=8\n` + labels);
  assert.equal(auditStyle(unwired).floatingPanel, 2, "top-level panels with no connector are floating");
  const halfWired = write("halfwired.sema", head + base + `panel x=40 y=40 w=300 h=200 fill=#eef2f7 stroke=#1e293b sw=1.2 rx=8\npanel x=420 y=40 w=300 h=200 fill=#eef2f7 stroke=#1e293b sw=1.2 rx=8\nline x1=10 y1=140 x2=40 y2=140 stroke=#1e293b sw=1.2 arrow=end arrow_size=5 arrow_units=px\n` + labels);
  assert.equal(auditStyle(halfWired).floatingPanel, 1, "only the panel with no connector is floating");
  const bareMatrix = write("matrix.sema", head + base + `illustration kind=matrix n=3 x=60 y=60 size=96\n` + labels);
  assert.equal(auditStyle(bareMatrix).unlabeledMatrix, 1, "a large matrix with no row/column labels must be flagged");
  const leftLabel = write("matrixleft.sema", head + base + `illustration kind=matrix n=3 x=60 y=60 size=96\ntext x=10 y=100 size=16 text="18"\n` + labels);
  assert.equal(auditStyle(leftLabel).unlabeledMatrix, 0, "a matrix with a row label at its left edge is labeled");
  const belowLabel = write("matrixbelow.sema", head + base + `illustration kind=matrix n=3 x=60 y=60 size=96\ntext x=60 y=170 size=16 text="18"\n` + labels);
  assert.equal(auditStyle(belowLabel).unlabeledMatrix, 0, "a matrix with a column label below it is labeled");
  const smallMatrix = write("matrixsmall.sema", head + base + `illustration kind=matrix n=3 x=60 y=60 size=48\n` + labels);
  assert.equal(auditStyle(smallMatrix).unlabeledMatrix, 0, "small matrix icons below 80px are not checked");
  fs.rmSync(td, { recursive: true, force: true });
  for (const f of ["architecture_transformer", "paper_diffupac", "pipeline_rag", "training_pipeline_3d", "conceptual_compare", "radial_taxonomy", "taxonomy_tree", "ablation_bars", "agent_loop", "paper_wkm"]) {
    const res = auditStyle(path.join(root, "docs", "validation", "generation", `${f}.sema`));
    assert.equal(res.hollowModule, 0, `${f}.sema must not draw a model module as a hollow text box`);
    assert.equal(res.floatingPanel, 0, `${f}.sema must not have a floating top-level panel`);
    assert.equal(res.unlabeledMatrix, 0, `${f}.sema must not have an unlabeled large matrix`);
  }
}
// round 36: reference-driven generation — given the content, retrieve a similar-type top-conference
// reference from the Venue Atlas, follow its layout skeleton, and verify the claim with the
// referencePlan / referenceFit gates (missing declaration, unknown id, short reason, wrong skeleton).
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const { fitPanels, normalizePanels, layoutIoU, loadSkeletons } = await import(pathToFileURL(path.join(S, "ref_skeleton.mjs")).href);
  const td = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-refgen-"));
  const content = {
    figureType: "architecture",
    emphasis: 1,
    title: "Medusa: multiple decoding heads on a frozen LLM backbone",
    topology: "branch-converge — 冻结 LLM Backbone 扇出多个 Medusa Heads 并行预测多步 token，候选树汇聚后由 Typical Acceptance 接受最长前缀",
    keywords: ["LLM inference", "multiple decoding heads", "speculative decoding", "tree attention", "transformer backbone"],
    modules: ["LLM Backbone", "Medusa Heads", "Candidate Tree", "Typical Acceptance"],
    examples: ["Vicuna 7B"],
    numbers: ["5 heads", "2.2×", "2.8×"],
    illustrative: ["tree attention mask"],
    abbr: { LLM: "Large Language Model" },
    panels: [
      { title: "LLM Backbone", kind: "modules", items: [{ title: "Transformer Blocks", sub: ["Self-Attn", "MLP", "Norm"] }, { title: "Hidden State" }, { title: "Original LM Head", sub: ["Linear", "Softmax"] }], extra: ["Vicuna 7B backbone"] },
      { title: "Medusa Heads", kind: "modules", items: [{ title: "Medusa Head k", sub: ["Linear W1", "SiLU", "Linear W2"] }, { title: "Residual Add" }, { title: "5 Heads Parallel" }], extra: ["Predict t+1 to t+5 per step"] },
      { title: "Candidate Tree", kind: "heatmap", cols: 4, rows: 4, xlabels: "t+1,t+2,t+3,t+4", ylabels: "t+1,t+2,t+3,t+4", values: "1,0,0,0;1,1,0,0;1,0,1,0;1,0,0,1", extra: ["tree attention mask", "K+1 tokens verified"] },
      { title: "Typical Acceptance", kind: "bars", values: "2.2,2.3,2.8", labels: "Medusa-1,Medusa-2,Medusa-2+", extra: ["Medusa-1 2.2× · Medusa-2 2.3-2.8×"] },
    ],
  };
  const contentPath = path.join(td, "content.json");
  fs.writeFileSync(contentPath, JSON.stringify(content), "utf8");
  const outPath = path.join(td, "gen.sema");
  const rg = spawnSync(process.execPath, [path.join(root, "bin", "refgen.mjs"), "--content", contentPath, "--type", "architecture", "--out", outPath], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(rg.status, 0, rg.stderr);
  const sema = fs.readFileSync(outPath, "utf8");
  assert.match(sema, /^# reference: [A-Z][A-Z0-9]+ — .{8,}/m, "refgen must declare the retrieved reference id and reason");
  assert.match(sema, /^# figure-type: architecture$/m);
  assert.match(sema, /^# topology: branch-converge/m);
  assert.match(sema, /^# evidence: modules=LLM Backbone\|Medusa Heads/m);
  const res = auditStyle(outPath);
  assert.deepEqual(res.warnings, [], "refgen output must be style-clean: " + res.warnings.join(" | "));
  assert.equal(res.referencePlan, 1, "refgen output must declare a real reference");
  assert.equal(res.referenceFit, 1, "refgen output must follow the reference skeleton");
  assert.ok(res.referenceIoU >= 0.8, "refgen panels must follow the fitted reference grid (IoU " + res.referenceIoU + ")");
  assert.equal(res.figureTypeFit, 1);
  assert.equal(res.topologyFit, 1);
  assert.equal(res.hollowModule, 0);
  assert.equal(res.floatingPanel, 0);
  assert.ok(res.mediaArtifacts >= 2, "reference skeleton must carry >=2 data artifacts");

  // the skeleton fitter keeps the panel count and never leaves the canvas
  const { map } = loadSkeletons();
  for (const id of ["HD03", "P01", "A02", "S01", "T02"]) {
    for (const n of [2, 3, 4, 5]) {
      const fitted = normalizePanels(fitPanels(n, map.get(id)));
      assert.equal(fitted.length, n, "fitPanels must yield exactly the content panel count");
      for (const p of fitted) assert.ok(p.x >= -0.02 && p.x + p.w <= 1.02 && p.y >= -0.02 && p.y + p.h <= 1.02, "fitted panels stay inside the canvas");
    }
  }
  assert.equal(layoutIoU(normalizePanels(fitPanels(4, map.get("HD03"))), normalizePanels(fitPanels(4, map.get("HD03")))), 1);

  // gate: missing declaration, unknown id, short reason, wrong skeleton, explicit legacy
  const head = "# figure-type: architecture\n# topology: dual-line-dataflow — 参考图门禁测试用例\n# evidence: modules=Encoder|Decoder|Attention; examples=csvkit #412\n";
  const body = "canvas w=800 h=500 bg=#ffffff font=arial snap=4 figure=method\n";
  const shapes = 'rect x=40 y=40 w=300 h=200 rx=4 fill=#dbeafe stroke=#cbd5e1 sw=1.2\nrect x=420 y=40 w=300 h=200 rx=4 fill=#e9f8ee stroke=#cbd5e1 sw=1.2\nline x1=340 y1=140 x2=420 y2=140 stroke=#334155 sw=1.2 arrow=end arrow_size=5 arrow_units=px\ntext x=60 y=90 size=20 text="Encoder"\ntext x=440 y=90 size=20 text="Decoder"\ntext x=60 y=300 size=20 text="csvkit #412"\n';
  const write = (name, bodyText) => { const p = path.join(td, name); fs.writeFileSync(p, bodyText); return p; };
  const missing = auditStyle(write("missing.sema", head + body + shapes));
  assert.equal(missing.referencePlan, 0, "a generated figure without a reference declaration must be flagged");
  assert.ok(missing.warnings.some((w) => /referencePlan=missing/.test(w)));
  const legacy = auditStyle(write("legacy.sema", head + "# reference: legacy — 早于参考图流程的历史图\n" + body + shapes));
  assert.equal(legacy.referencePlan, "legacy", "an explicit legacy declaration opts out of the reference gate");
  assert.ok(!legacy.warnings.some((w) => /referencePlan|referenceFit/.test(w)));
  const unknown = auditStyle(write("unknown.sema", head + "# reference: ZZZ99 — 这张参考图并不在图集里\n" + body + shapes));
  assert.equal(unknown.referencePlan, 0, "an unknown reference id must be rejected");
  assert.ok(unknown.warnings.some((w) => /referencePlan=ZZZ99/.test(w)));
  const shortWhy = auditStyle(write("short.sema", head + "# reference: HD03 — 好看\n" + body + shapes));
  assert.equal(shortWhy.referencePlan, 0, "a too-short reason must be rejected");
  const wrong = auditStyle(write("wrong.sema", head + "# reference: S01 — 2.57 宽高比的 teaser 参考图，与本图 1.6 的架构网格不符\n" + body + shapes));
  assert.equal(wrong.referencePlan, 1);
  assert.equal(wrong.referenceFit, 0, "declaring a reference whose skeleton is not followed must fail referenceFit");
  assert.ok(wrong.warnings.some((w) => /referenceFit=0/.test(w)));
  fs.rmSync(td, { recursive: true, force: true });
  for (const f of ["architecture_transformer", "paper_diffupac", "pipeline_rag", "training_pipeline_3d", "conceptual_compare", "radial_taxonomy", "taxonomy_tree", "ablation_bars", "agent_loop", "paper_wkm"]) {
    const r = auditStyle(path.join(root, "docs", "validation", "generation", f + ".sema"));
    assert.ok(r.referencePlan === 1 || r.referencePlan === "legacy", f + ".sema must declare a reference or an explicit legacy marker");
    assert.ok(!r.warnings.some((w) => /referencePlan|referenceFit/.test(w)), f + ".sema must not carry reference warnings");
  }
}
// round 37: engine primitive fidelity — the comparison against originals and references found
// primitives whose geometry or style could not express a top-conference figure at all:
// brace spans (x1/x2 or y1/y2 + label), a legend primitive, square token glyphs, heatmap cell
// gaps/strokes, render_grid image tiles (not cartoon icons) and larger topconf arrowheads.
{
  const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const engine = loadEngine();
  const compile = (src) => engine.compile(src, engine.themes.original);

  const braceSrc = `canvas w=600 h=320 bg=#ffffff figure=method
brace id=bh x1=80 x2=280 y=120 depth=14 side=top label="77 + 77 tokens" label_size=16
brace id=bv x=460 y1=60 y2=240 depth=14 side=right label="4096 channel" label_size=16
brace id=bl x=60 y=40 w=80 h=16 dir=up stroke=#1f2937 sw=1.5`;
  const br = compile(braceSrc);
  assert.equal(br.errors.length, 0, br.stderr || br.errors.join("; "));
  const brFrag = (id) => { const i = br.svg.indexOf(`id="node_${id}"`); return i < 0 ? "" : br.svg.slice(i, br.svg.indexOf("</g>", i)); };
  assert.ok(brFrag("bh").includes("M 80.00 120.00 C 80.00 113.00"), "horizontal brace must start at x1 on the given y: " + brFrag("bh").slice(0, 160));
  assert.ok(brFrag("bh").includes("280.00 120.00"), "horizontal brace must end at x2");
  assert.ok(brFrag("bh").includes(">77 + 77 tokens<"), "horizontal brace label must render");
  assert.ok(brFrag("bv").includes("M 460.00 60.00 C 467.00 60.00"), "vertical brace must start at y1 on the given x");
  assert.ok(brFrag("bv").includes("460.00 240.00"), "vertical brace must end at y2");
  assert.ok(brFrag("bv").includes(">4096 channel<"), "vertical brace label must render");
  assert.ok(brFrag("bl").includes("M 60 40 Q 60 29.6 80 29.6"), "legacy brace dir=up geometry must stay byte-stable");

  const legendSrc = `canvas w=600 h=200 bg=#ffffff figure=method
legend id=lr x=40 y=40 items="frozen,trainable,adapter" colors="#c9f0da,#fde68a,#dbeafe" size=16 swatch=18 gap=8 item_gap=22
legend id=lc x=40 y=100 dir=col shape=line items="loss,schedule" colors="#0f766e,#d97706" size=16 swatch=16`;
  const lg = compile(legendSrc);
  assert.equal(lg.errors.length, 0, lg.errors.join("; "));
  const lgFrag = (id) => { const i = lg.svg.indexOf(`id="node_${id}"`); return i < 0 ? "" : lg.svg.slice(i, lg.svg.indexOf("</g>", i)); };
  assert.equal((lgFrag("lr").match(/<rect /g) || []).length, 3, "legend row must draw one swatch per item");
  assert.ok(lgFrag("lr").includes(">frozen<") && lgFrag("lr").includes(">adapter<"), "legend row must label each swatch");
  assert.ok(lgFrag("lr").indexOf(">trainable<") > lgFrag("lr").indexOf(">frozen<"), "legend row must keep item order");
  assert.equal((lgFrag("lc").match(/<line /g) || []).length, 2, "legend shape=line must draw a line sample per item");
  assert.ok(lgFrag("lc").includes(">loss<") && lgFrag("lc").includes(">schedule<"), "legend column must label each sample");

  const glyphSrc = `canvas w=600 h=200 bg=#ffffff figure=method
tokens id=tk x=40 y=40 items="img,click,img" w=80 h=36 gap=8 size=16 colors="#dbeafe"
heatmap id=hm x=40 y=100 w=120 h=80 cols=4 rows=3 values="1,2,3,4;2,3,4,5;3,4,5,6" vmin=1 vmax=6 colors="#eff6ff,#60a5fa,#1d4ed8" cell_labels=1 cell_stroke=#ffffff cell_sw=1
op id=ox cx=300 cy=60 r=16 sym="x" fill=#fecdd3 stroke=#111827 sw=1.2 size=16
illustration id=rg kind=render_grid n=3 x=380 y=40 size=110`;
  const gl = compile(glyphSrc);
  assert.equal(gl.errors.length, 0, gl.errors.join("; "));
  const glFrag = (id) => { const i = gl.svg.indexOf(`id="node_${id}"`); return i < 0 ? "" : gl.svg.slice(i, gl.svg.indexOf("</g>", i)); };
  assert.ok(/<rect [^>]*rx="2"[^>]*stroke="#111827" stroke-width="1.1"/.test(glFrag("tk")), "topconf tokens must draw square glyph cells with an ink outline");
  assert.equal((glFrag("tk").match(/rx="4"/g) || []).length, 0, "topconf tokens must not fall back to the legacy rounded pill radius");
  const hmCells = glFrag("hm").match(/data-prim="heatmap"/g) || [];
  assert.equal(hmCells.length, 12, "heatmap must keep one rect per cell");
  assert.ok(/width="28.0"/.test(glFrag("hm")) && /stroke="#ffffff" stroke-width="1"/.test(glFrag("hm")), "topconf heatmap must leave a 2px cell gap and honour cell_stroke");
  assert.equal((glFrag("hm").match(/<text /g) || []).length, 12, "heatmap cell_labels=1 must print every value");
  assert.ok(glFrag("ox").includes(">×<"), "op sym=x must normalise to the multiplication sign");
  assert.equal((glFrag("rg").match(/data-tile="1"/g) || []).length, 9, "render_grid n=3 must draw nine image tiles");
  assert.ok(!glFrag("rg").includes('rx="1.1"'), "render_grid must not draw the old rounded cartoon icons");

  const tokRx = compile(`canvas w=300 h=120 bg=#ffffff\nstyle tokens.rx=0\ntokens id=t x=20 y=20 items="a,b" w=40 h=24 gap=6`);
  assert.ok(/<rect [^>]*rx="0"[^>]*fill="#e0f2fe"/.test(tokRx.svg), "tokens.rx token must control the token corner radius");

  const arrows = compile(`canvas w=300 h=120 bg=#ffffff figure=method\nline id=l x1=20 y1=60 x2=200 y2=60 arrow=end`);
  assert.ok(arrows.svg.includes('markerWidth="9"') && arrows.svg.includes('marker-end="url(#arr_334155_9)"'), "topconf arrowheads must use the larger size 9");
  const legacyArrows = compile(`canvas w=300 h=120 bg=#ffffff\nline id=l x1=20 y1=60 x2=200 y2=60 arrow=end`);
  assert.ok(legacyArrows.svg.includes('markerWidth="6"') && legacyArrows.svg.includes('marker-end="url(#arr_111827)"'), "legacy arrowheads must stay at size 6");
}
// round 38: media richness — bundled brand logos, tiled surface patterns, framed/captioned
// bitmaps, the ui_window illustration, the expanded icon set and the icon data-prim marker.
{
  const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const engine = loadEngine();
  const compile = (src) => engine.compile(src, engine.themes.original);
  const nodeFrag = (svg, id) => {
    const i = svg.indexOf(`id="node_${id}"`);
    if (i < 0) return "";
    const start = svg.lastIndexOf("<g", i);
    let depth = 0;
    const re = /<\/?g\b/g;
    re.lastIndex = start;
    let m;
    while ((m = re.exec(svg))) {
      if (m[0] === "<g") depth++;
      else if (--depth === 0) return svg.slice(start, m.index + 4);
    }
    return "";
  };

  const logoSrc = `canvas w=600 h=260 bg=#ffffff figure=method
logo id=lg_mono name=pytorch x=40 y=40 size=48
logo id=lg_tile name=python x=120 y=40 size=48 style=tile
logo id=lg_lab name=arxiv x=200 y=40 size=40 style=filled color=#ffffff tile_fill=#b31b1b label="arXiv" label_size=16`;
  const lg = compile(logoSrc);
  assert.equal(lg.errors.length, 0, lg.errors.join("; "));
  const mono = nodeFrag(lg.svg, "lg_mono");
  assert.ok(mono.includes('data-prim="logo"') && mono.includes('data-brand="pytorch"'), "logo must carry data-prim/data-brand markers");
  assert.ok(mono.includes('fill="#EE4C2C"'), "logo style=mono must paint the bundled brand colour");
  assert.ok(!mono.includes("<rect "), "logo style=mono must not draw a tile");
  const tile = nodeFrag(lg.svg, "lg_tile");
  assert.ok(tile.includes('fill="#3776AB"') && tile.includes('rx="10.6"'), "logo style=tile must draw a rounded brand-colour tile (rx = 0.22*size)");
  assert.ok(tile.includes('fill="#ffffff"'), "logo style=tile must draw a white mark on the tile");
  const lab = nodeFrag(lg.svg, "lg_lab");
  assert.ok(lab.includes('fill="#b31b1b"') && lab.includes(">arXiv<"), "logo style=filled must honour tile_fill= and render label=");
  const badLogo = compile("canvas w=200 h=100 bg=#ffffff\nlogo name=nope x=10 y=10 size=32");
  assert.ok(badLogo.errors.some((e) => /unknown logo nope/.test(e)), "unknown logo must be a compile error, not a silent fallback");
  const lgPptx = engine.exportNativePptx(logoSrc, engine.themes.original);
  assert.equal((lgPptx.issues || []).length, 0, "logo must export native PPTX shapes: " + JSON.stringify((lgPptx.issues || []).slice(0, 2)));
  const lgTrace = new Map(lgPptx.trace.map((r) => [r.id, r]));
  assert.ok(lgTrace.get("lg_mono").shapeIds.length >= 1, "logo must export at least one native shape");

  const patSrc = `canvas w=600 h=320 bg=#ffffff figure=method
rect id=pr x=40 y=40 w=120 h=70 rx=8 fill=#eff6ff stroke=#2563eb pattern=hatch pattern_color=#2563eb
panel id=pp x=200 y=40 w=140 h=80 fill=#fef3c7 stroke=#b45309 pattern=dots
zone id=pz x=380 y=40 w=160 h=80 fill=#ecfdf5 stroke=#059669 pattern=cross
poly id=py pts="40,260 160,160 260,260" fill=#fde68a stroke=#b45309 pattern=hatch45
rect id=pn x=300 y=160 w=120 h=70 fill=#f1f5f9 stroke=#475569 pattern=unknown`;
  const pr = compile(patSrc);
  assert.equal(pr.errors.length, 0, pr.errors.join("; "));
  const patIds = [...pr.svg.matchAll(/<pattern id="(pt_\d+)"/g)].map((m) => m[1]);
  assert.equal(new Set(patIds).size, 4, "four distinct pattern kinds must emit four <pattern> defs (tidySvg must keep them)");
  for (const id of patIds) assert.ok(pr.svg.includes(`fill="url(#${id})"`), `pattern def ${id} must be referenced by an overlay`);
  assert.ok((pr.svg.match(/data-prim="pattern"/g) || []).length >= 8, "pattern overlays and their tile shapes must be marked data-prim=pattern");
  assert.ok(!nodeFrag(pr.svg, "pn").includes("url(#pt_"), "an unknown pattern name must draw no overlay");
  const patPptx = engine.exportNativePptx(patSrc, engine.themes.original);
  assert.equal((patPptx.issues || []).length, 0, "pattern fills must still export PPTX without issues: " + JSON.stringify((patPptx.issues || []).slice(0, 2)));
  const patTrace = new Map(patPptx.trace.map((r) => [r.id, r]));
  assert.ok(patTrace.get("pr").approximations.includes("pattern"), "pattern fill must be recorded as a PPTX approximation");

  const PNG1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const assetSrc = `canvas w=420 h=220 bg=#ffffff figure=method
asset id=as1 x=40 y=40 w=120 h=90 semantic=photo_sample frame=1 rx=8 caption="sample" caption_size=16 src="${PNG1}"
photo id=ph1 x=220 y=40 w=120 h=90 clip=round frame=1 caption="shot" caption_size=16 src="${PNG1}"`;
  const as = compile(assetSrc);
  assert.equal(as.errors.length, 0, as.errors.join("; "));
  const asF = nodeFrag(as.svg, "as1");
  assert.ok(asF.includes('data-prim="asset_frame"'), "asset frame=1 must stroke a border around the bitmap");
  assert.ok(asF.includes('rx="8"') && asF.includes("<clipPath"), "asset frame=1 must clip to rounded corners using rx=");
  assert.ok(asF.includes(">sample<"), "asset caption= must render below the bitmap");
  const phF = nodeFrag(as.svg, "ph1");
  assert.ok(phF.includes('data-prim="photo_frame"') && phF.includes("<clipPath") && phF.includes(">shot<"), "photo must support clip=round, frame=1 and caption=");

  const uiSrc = `canvas w=420 h=220 bg=#ffffff figure=method
illustration id=ui kind=ui_window x=30 y=30 size=120
icon id=i1 kind=globe x=200 y=30 size=28
icon id=i3 kind=rocket x=280 y=30 size=28`;
  const ui = compile(uiSrc);
  assert.equal(ui.errors.length, 0, ui.errors.join("; "));
  const uiF = nodeFrag(ui.svg, "ui");
  assert.ok(uiF.includes('data-kind="ui_window"') && (uiF.match(/<rect /g) || []).length >= 8, "ui_window must draw window chrome, sidebar and content cards");
  assert.ok(uiF.includes("<polygon"), "ui_window must draw the pointer arrow");
  const i1 = nodeFrag(ui.svg, "i1");
  assert.ok(i1.includes('data-prim="icon"') && i1.includes("M3 12h18"), "new globe icon must render as a marked icon group");
  assert.ok((nodeFrag(ui.svg, "i3").match(/<path |<circle |<line |<rect |<polygon /g) || []).length >= 3, "rocket icon must draw several shapes");
  const uiPptx = engine.exportNativePptx(uiSrc, engine.themes.original);
  assert.equal((uiPptx.issues || []).length, 0, "ui_window and the expanded icons must export native PPTX shapes: " + JSON.stringify((uiPptx.issues || []).slice(0, 2)));

  const anchorSrc = `canvas w=300 h=200 bg=#ffffff
logo id=lg name=pytorch x=20 y=30 size=40
rect id=rx x=lg.r y=40 w=40 h=20 fill=#eff6ff stroke=#2563eb sw=1.2`;
  const an = compile(anchorSrc);
  assert.equal(an.errors.length, 0, an.errors.join("; "));
  assert.ok(/<rect[^>]*x="60"/.test(an.svg), "logo must expose its bbox to anchor references (lg.r = 60)");
  const { itemBox } = await import(pathToFileURL(path.join(root, "bin", "compose.mjs")).href);
  assert.deepEqual(itemBox({ type: "logo", attrs: { x: "10", y: "20", size: "32" } }), [10, 20, 42, 52], "compose must measure a logo box as size x size");
}
// round 39: media placed by meaning — icon-key legends, ui_window click target (focus/cursor),
// square legend swatches and on-scale legend strokes.
{
  const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const engine = loadEngine();
  const compile = (src) => engine.compile(src, engine.themes.original);

  const iconLegendSrc = `canvas w=600 h=200 bg=#ffffff figure=method
legend id=li x=40 y=40 items="frozen encoder,trainable block" icons="snowflake,flame" shape=icon colors="#15803d,#dc2626" size=18 swatch=22 gap=8 item_gap=24
legend id=ls x=40 y=100 items="text token,padding" colors="#d9f2d0,#e5e7eb" size=16 swatch=14 gap=6`;
  const il = compile(iconLegendSrc);
  assert.equal(il.errors.length, 0, il.errors.join("; "));
  const frag = (svg, id) => {
    const i = svg.indexOf(`id="node_${id}"`);
    if (i < 0) return "";
    const start = svg.lastIndexOf("<g", i);
    let depth = 0;
    const re = /<\/?g\b/g;
    re.lastIndex = start;
    let m;
    while ((m = re.exec(svg))) { if (m[0] === "<g") depth++; else if (--depth === 0) return svg.slice(start, m.index + 4); }
    return "";
  };
  const li = frag(il.svg, "li");
  assert.equal((li.match(/data-prim="icon"/g) || []).length, 2, "legend shape=icon must draw one marked icon per item");
  assert.ok(li.includes('stroke="#15803d"') && li.includes('stroke="#dc2626"'), "legend shape=icon must tint each icon with its colours entry");
  assert.ok(li.includes(">frozen encoder<") && li.includes(">trainable block<"), "legend shape=icon must keep item labels");
  const ls = frag(il.svg, "ls");
  assert.ok(/rx="0(?:.0+)?"/.test(ls), "legend swatches must default to square corners (no stray radius kind)");
  assert.ok(ls.includes('stroke-width="1.2"'), "topconf legend.sw must sit on the 0.8/1.2/1.6 stroke scale");
  const lsLegacy = compile(`canvas w=400 h=120 bg=#ffffff
legend id=ls x=20 y=20 items="a,b" colors="#d9f2d0,#e5e7eb" size=16 swatch=14`);
  assert.ok(frag(lsLegacy.svg, "ls").includes('stroke-width="0.8"'), "legacy legend.sw default must be 0.8 (on-scale)");
  const lsRx = compile(`canvas w=400 h=120 bg=#ffffff figure=method
legend id=ls x=20 y=20 items="a" colors="#d9f2d0" size=16 swatch=14 rx=4`);
  assert.ok(/rx="4(?:.0+)?"/.test(frag(lsRx.svg, "ls")), "legend rx= must opt back into rounded swatches");

  const uiSrc = `canvas w=600 h=260 bg=#ffffff figure=method
illustration id=u1 kind=ui_window x=30 y=30 size=160 focus="0.40,0.03,0.93,0.18" cursor="0.70,0.11"
illustration id=u2 kind=ui_window x=220 y=30 size=160 focus="0.32,0.86,0.56,0.98"
illustration id=u3 kind=ui_window x=410 y=30 size=160`;
  const ui = compile(uiSrc);
  assert.equal(ui.errors.length, 0, ui.errors.join("; "));
  const u1 = frag(ui.svg, "u1");
  assert.ok(u1.includes('stroke="#dc2626"') && u1.includes('fill-opacity="0.16"'), "ui_window focus= must draw the highlighted target box");
  assert.equal((u1.match(/<polygon /g) || []).length, 1, "ui_window cursor= must replace the default pointer with the given position");
  const u2 = frag(ui.svg, "u2");
  assert.ok(u2.includes('stroke="#dc2626"') && (u2.match(/<polygon /g) || []).length, "ui_window focus box and default pointer must both render when cursor= is omitted");
  const u3 = frag(ui.svg, "u3");
  assert.ok(!u3.includes('stroke="#dc2626"'), "ui_window without focus= must not draw a target box");
  assert.ok(u1.indexOf('fill="#dc2626" fill-opacity="0.16"') < u1.indexOf("<polygon "), "the focus box must sit under the pointer");
  const uiPptx = engine.exportNativePptx(uiSrc, engine.themes.original);
  assert.equal((uiPptx.issues || []).length, 0, "ui_window focus/cursor must still export native PPTX shapes: " + JSON.stringify((uiPptx.issues || []).slice(0, 2)));
}
// round 40: icon hierarchy — inline icons anchored to their text label (ref=) and the icon-level audit
{
  const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const engine = loadEngine();
  const compile = (src) => engine.compile(src, engine.themes.original);
  const src = `canvas w=600 h=220 bg=#ffffff font=arial figure=method
text id=ttl x=120 y=60 size=24 weight=700 text="Header label"
icon kind=snowflake ref=ttl pos=left gap=8 color=#15803d
text id=row x=60 y=120 size=16 text="row label"
icon kind=tick ref=row pos=right gap=6 color=#15803d
text id=mid x=300 y=180 size=20 align=middle text="Centred"
icon kind=flame ref=mid pos=left gap=4 size=20 dx=2 dy=1 color=#dc2626`;
  const c = compile(src);
  assert.equal(c.errors.length, 0, c.errors.join("; "));
  const iconsOf = (svg) => [...svg.matchAll(/data-prim="icon" transform="translate\(([-\d.]+), ([-\d.]+)\) scale\(([\d.]+)\)"/g)].map((m) => ({ x: +m[1], y: +m[2], sz: +m[3] * 24 }));
  const ic = iconsOf(c.svg);
  assert.equal(ic.length, 3, "three ref-anchored icons must render");
  assert.ok(Math.abs(ic[0].sz - 24) < 0.05, `ref icon must inherit the label's font size (got ${ic[0].sz})`);
  assert.ok(Math.abs(ic[0].x - (120 - 8 - 24)) < 0.05, `pos=left must place the icon one gap before the text run (got ${ic[0].x})`);
  assert.ok(Math.abs(ic[0].y - (60 - 24 * 0.35 - 12)) < 0.05, `ref icon must centre on the label's line box (got ${ic[0].y})`);
  assert.ok(Math.abs(ic[1].sz - 16) < 0.05, `row icon must follow the 16px label (got ${ic[1].sz})`);
  assert.ok(Math.abs(ic[1].y - (120 - 16 * 0.35 - 8)) < 0.05, `row icon must centre on the 16px line box (got ${ic[1].y})`);
  assert.ok(ic[1].x > 120 && ic[1].x < 150, `pos=right must place the icon after the text run (got ${ic[1].x})`);
  assert.ok(Math.abs(ic[2].sz - 20) < 0.05, `explicit size= must override the inherited label size (got ${ic[2].sz})`);
  assert.ok(Math.abs(ic[2].y - (180 - 20 * 0.35 - 10 + 1)) < 0.05, `dy= must fine-tune the vertical position (got ${ic[2].y})`);
  assert.ok(ic[2].x < 300 - 20, "a centred label must anchor the icon against its resolved left edge");
  const icGap = iconsOf(compile(src.replace("ref=row pos=right gap=6", "ref=row pos=right gap=20")).svg);
  assert.ok(Math.abs((icGap[1].x - ic[1].x) - 14) < 0.05, "gap= must shift the icon by exactly the gap delta");
  const icScale = iconsOf(compile(src.replace("ref=ttl pos=left gap=8", "ref=ttl pos=left gap=8 icon_scale=0.5")).svg);
  assert.ok(Math.abs(icScale[0].sz - 12) < 0.05, `icon_scale= must scale the inherited label size (got ${icScale[0].sz})`);
  const bad = compile(`canvas w=200 h=100 bg=#ffffff
rect id=r1 x=10 y=10 w=40 h=20 fill=#dbeafe
icon kind=tick ref=r1 x=10 y=60 size=16`);
  assert.ok(bad.errors.some((e) => /icon ref=r1 must point at a text item/.test(e)), "icon ref= must reject non-text targets: " + bad.errors.join("; "));
  const miss = compile(`canvas w=200 h=100 bg=#ffffff
text id=t1 x=20 y=40 size=16 text="a"
icon kind=tick ref=nope x=10 y=60 size=16`);
  assert.ok(miss.errors.some((e) => /icon ref=nope must point at a text item/.test(e)), "an unknown ref must be reported, not silently drawn at the origin");
  const refPptx = engine.exportNativePptx(src, engine.themes.original);
  assert.equal((refPptx.issues || []).length, 0, "ref-anchored icons must export native PPTX shapes: " + JSON.stringify((refPptx.issues || []).slice(0, 2)));

  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-icons-"));
  const good = path.join(tmp, "good.sema");
  fs.writeFileSync(good, `canvas w=400 h=200 bg=#ffffff figure=method
text id=t1 x=40 y=40 size=20 weight=700 text="Header"
icon kind=snowflake ref=t1 pos=left gap=8
text id=t2 x=40 y=90 size=16 text="row"
icon kind=tick ref=t2 pos=right gap=8
illustration kind=step_badge n=1 x=20 y=120 size=24 color=#1d4ed8`);
  const goodRes = auditStyle(good);
  assert.equal(goodRes.iconRefCount, 2, `audit must count ref-anchored icons (got ${goodRes.iconRefCount})`);
  assert.equal(goodRes.iconScaleViolations, 0, "inherited icon sizes must pass the 0.75–1.35 scale band");
  assert.deepEqual(goodRes.iconSizes, [16, 20, 24], `audit must resolve inherited icon sizes plus step badges (got ${goodRes.iconSizes.join("/")})`);
  assert.equal(goodRes.iconLevels, 3, "three icon levels must stay within the hierarchy budget");
  assert.ok(!goodRes.warnings.some((w) => /^icon(Levels|Scale)=/.test(w)), "a clean icon hierarchy must not warn: " + goodRes.warnings.join(" | "));
  assert.equal(goodRes.mediaGlyphs, 2, `two inline icons must register as media glyphs (got ${goodRes.mediaGlyphs})`);
  assert.ok(goodRes.warnings.some((w) => w.startsWith("mediaGlyphs=")), "a figure with fewer than three media glyphs must be flagged");
  const offScale = path.join(tmp, "offscale.sema");
  fs.writeFileSync(offScale, `canvas w=400 h=200 bg=#ffffff figure=method
text id=t1 x=40 y=40 size=16 text="row"
icon kind=tick ref=t1 pos=right gap=8 size=30`);
  const offRes = auditStyle(offScale);
  assert.equal(offRes.iconScaleViolations, 1, "an icon nearly double its label size must be flagged");
  assert.ok(offRes.warnings.some((w) => w.startsWith("iconScale=")), "style audit must warn on icon/label scale mismatch");
  const tooMany = path.join(tmp, "levels.sema");
  fs.writeFileSync(tooMany, `canvas w=500 h=220 bg=#ffffff figure=method
icon kind=cpu x=20 y=20 size=14
icon kind=cloud x=60 y=20 size=18
icon kind=tick x=100 y=20 size=22
icon kind=cross x=140 y=20 size=28`);
  const manyRes = auditStyle(tooMany);
  assert.equal(manyRes.iconLevels, 4, "four explicit icon sizes must register as four levels");
  assert.ok(manyRes.warnings.some((w) => w.startsWith("iconLevels=")), "style audit must flag more than three icon sizes");

  // round 43: media tier — standalone glyphs (media=1) inherit 1.8x the label size and are audited
  // by mediaScale instead of the inline level budget
  const mediaOk = path.join(tmp, "media.sema");
  fs.writeFileSync(mediaOk, `canvas w=600 h=260 bg=#ffffff figure=method
text id=t1 x=40 y=40 size=20 weight=700 text="Header"
icon kind=snowflake ref=t1 pos=left gap=8
text id=t2 x=40 y=90 size=16 text="row"
icon kind=tick ref=t2 pos=right gap=8
icon kind=file_text ref=t1 pos=right gap=8 media=1
icon kind=database media=1 x=40 y=130 size=36
icon kind=clock media=1 x=90 y=130 size=36
illustration kind=step_badge n=1 x=20 y=200 size=24 color=#1d4ed8`);
  const mediaRes = auditStyle(mediaOk);
  assert.equal(mediaRes.iconScaleViolations, 0, "media=1 must default to 1.8x the label size, inside the 1.4–2.6 band");
  assert.equal(mediaRes.mediaIconCount, 3, `audit must count media=1 icons separately (got ${mediaRes.mediaIconCount})`);
  assert.equal(mediaRes.mediaGlyphs, 5, `media glyphs must include inline and media icons (got ${mediaRes.mediaGlyphs})`);
  assert.deepEqual(mediaRes.iconSizes, [16, 20, 24], `media glyphs must stay out of the inline level budget (got ${mediaRes.iconSizes.join("/")})`);
  assert.equal(mediaRes.iconLevels, 3, "three inline levels must stay within budget next to media glyphs");
  assert.equal(mediaRes.mediaScale, 1.8, `mediaScale must compare the median media glyph with the median label (got ${mediaRes.mediaScale})`);
  assert.ok(!mediaRes.warnings.some((w) => /^(icon(Levels|Scale)|media(Glyphs|Scale))=/.test(w)), "a clean media tier must not warn: " + mediaRes.warnings.join(" | "));
  const mediaSmall = path.join(tmp, "mediasmall.sema");
  fs.writeFileSync(mediaSmall, `canvas w=400 h=200 bg=#ffffff figure=method
text id=t1 x=40 y=40 size=16 text="row"
icon kind=tick ref=t1 pos=right gap=8 media=1 size=20
icon kind=file_text media=1 x=40 y=100 size=20
icon kind=clock media=1 x=90 y=100 size=20`);
  const smallRes = auditStyle(mediaSmall);
  assert.equal(smallRes.iconScaleViolations, 1, "a media=1 icon at 1.25x its label must be flagged");
  assert.ok(smallRes.warnings.some((w) => w.startsWith("iconScale=")), "style audit must warn on a media glyph below the 1.4x floor");
  assert.ok(smallRes.warnings.some((w) => w.startsWith("mediaScale=")), "style audit must warn when the media tier is smaller than 1.4x the labels");
  const legacyMedia = path.join(tmp, "legacy.sema");
  fs.writeFileSync(legacyMedia, `# reference: legacy
canvas w=400 h=200 bg=#ffffff
text id=t1 x=40 y=40 size=16 text="row"
icon kind=tick ref=t1 pos=right gap=8`);
  assert.ok(!auditStyle(legacyMedia).warnings.some((w) => w.startsWith("mediaGlyphs=")), "legacy figures must not be forced into the media tier");

  // round 44: the media tier is held to the paper band (1.8x floor since round 45), a figure with
  // glyphs but no sized media tier is flagged, and a glyph painted over by a later opaque card is caught
  const floor16 = path.join(tmp, "floor16.sema");
  fs.writeFileSync(floor16, `canvas w=500 h=240 bg=#ffffff figure=method
text id=t1 x=40 y=40 size=20 text="row label"
icon kind=file_text media=1 x=40 y=100 size=28
icon kind=chat_lines media=1 x=90 y=100 size=28
icon kind=doc_bars media=1 x=140 y=100 size=28
icon kind=clock media=1 cx=200 cy=100 size=28`);
  const floorRes = auditStyle(floor16);
  assert.equal(floorRes.mediaScale, 1.4, `a 28px media tier over 20px labels is 1.4x (got ${floorRes.mediaScale})`);
  assert.ok(floorRes.warnings.some((w) => w.startsWith("mediaScale=")), "a media tier at 1.4x must be flagged against the 1.8x floor");
  const threeOnly = path.join(tmp, "threeonly.sema");
  fs.writeFileSync(threeOnly, `canvas w=400 h=200 bg=#ffffff figure=method
text id=t1 x=40 y=40 size=16 text="row"
icon kind=tick ref=t1 pos=right gap=8
icon kind=cross media=1 x=40 y=100 size=32
icon kind=file_text media=1 x=90 y=100 size=32`);
  assert.ok(auditStyle(threeOnly).warnings.some((w) => w.startsWith("mediaGlyphs=3")), "three media glyphs must be flagged against the 4-glyph floor");
  const inlineOnly = path.join(tmp, "inlineonly.sema");
  fs.writeFileSync(inlineOnly, `canvas w=500 h=200 bg=#ffffff figure=method
text id=t1 x=40 y=40 size=20 text="a"
icon kind=snowflake ref=t1 pos=left gap=8
icon kind=flame ref=t1 pos=right gap=8
text id=t2 x=40 y=100 size=16 text="b"
icon kind=tick ref=t2 pos=right gap=8
icon kind=cross ref=t2 pos=right gap=8`);
  const inlineRes = auditStyle(inlineOnly);
  assert.equal(inlineRes.mediaGlyphs, 4, "inline icons still count as media glyphs");
  assert.equal(inlineRes.mediaScale, 0, "no sized media glyph means mediaScale stays 0");
  assert.ok(inlineRes.warnings.some((w) => w.startsWith("mediaScale=0")), "a figure with only inline icons must be told it has no media tier");
  const covered = path.join(tmp, "covered.sema");
  fs.writeFileSync(covered, `canvas w=400 h=200 bg=#ffffff figure=method
icon kind=clock media=1 cx=120 cy=60 size=32 color=#047857
rect x=60 y=30 w=180 h=120 rx=6 fill=#e9f8ee stroke=#047857 sw=1.2
text x=70 y=170 size=16 text="label"`);
  const coveredRes = auditStyle(covered);
  assert.equal(coveredRes.occludedMedia, 1, "a media glyph declared before its opaque card is painted over");
  assert.ok(coveredRes.warnings.some((w) => w.startsWith("occludedMedia=1")), "style audit must flag a media glyph hidden under a later card");
  const uncovered = path.join(tmp, "uncovered.sema");
  fs.writeFileSync(uncovered, `canvas w=400 h=200 bg=#ffffff figure=method
rect x=60 y=30 w=180 h=120 rx=6 fill=#e9f8ee stroke=#047857 sw=1.2
icon kind=clock media=1 cx=120 cy=60 size=32 color=#047857
text x=70 y=170 size=16 text="label"`);
  assert.equal(auditStyle(uncovered).occludedMedia, 0, "declaring the glyph after its card keeps it visible");

  // round 45: connector quality — topconf wires are 1.6px with rounded elbows and a wider head,
  // legacy stays byte-stable, the audit measures stroke/head/colour, and a ref-anchored glyph can
  // also be caught behind a later card
  {
    const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
    const engine = loadEngine();
    const compile = (src) => engine.compile(src, engine.themes.original);
    const top = compile(`canvas w=400 h=200 bg=#ffffff figure=method
line id=l1 x1=20 y1=40 x2=200 y2=40 arrow=end
path id=p1 d="M 40 120 L 160 120 L 160 170 L 260 170" stroke=#334155 arrow=end`);
    assert.equal(top.errors.length, 0, top.errors.join("; "));
    const topLine = (/<line [^>]*data-prim="line"[^>]*>/.exec(top.svg) || [""])[0];
    assert.ok(topLine.includes('stroke-width="1.6"'), "topconf lines must default to the 1.6px emphasis stroke");
    assert.ok(topLine.includes('marker-end="url(#arr_334155_9)"'), "topconf keeps the size-9 marker");
    const topPath = (/<path [^>]*data-prim="path"[^>]*>/.exec(top.svg) || [""])[0];
    assert.ok(topPath.includes(" Q 160 120 160 126 ") && topPath.includes(" Q 160 170 166 170 "), "topconf orthogonal paths round their elbows with quadratic fillets: " + topPath);
    assert.ok(topPath.includes('stroke-linejoin="round"'), "topconf paths join with round corners");
    assert.ok(/<marker id="arr_334155_9"[^>]*><path d="M 0 0\.80 L 9 5 L 0 9\.20 z"/.test(top.svg), "topconf arrowheads widen to the 4.2 half-width band");
    const legacy = compile(`canvas w=400 h=200 bg=#ffffff
line id=l1 x1=20 y1=40 x2=200 y2=40 arrow=end
path id=p1 d="M 40 120 L 160 120 L 160 170 L 260 170" stroke=#111827 arrow=end`);
    const legacyPath = (/<path [^>]*data-prim="path"[^>]*>/.exec(legacy.svg) || [""])[0];
    assert.ok(legacyPath.includes('d="M 40 120 L 160 120 L 160 170 L 260 170"') && !legacyPath.includes(" Q "), "legacy paths keep sharp elbows (byte-stable replicas)");
    assert.ok(legacyPath.includes('stroke-width="1.4"') && !legacyPath.includes("stroke-linejoin"), "legacy connectors keep their 1.4px stroke and default join");
    assert.ok(legacy.svg.includes('M 0 1.40 L 9 5 L 0 8.60 z'), "legacy arrowheads keep the narrow 3.6 half-width");

    const thin = path.join(tmp, "thinline.sema");
    fs.writeFileSync(thin, `canvas w=500 h=220 bg=#ffffff figure=method
# topology: dual-line-dataflow — 两阶段数据流
# evidence: modules=A|B; examples=x
# figure-type: architecture
# reference: HD03 — 参考图 HD03 两栏骨架
rect x=40 y=40 w=120 h=60 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
rect x=260 y=40 w=120 h=60 rx=6 fill=#e9f8ee stroke=#cbd5e1 sw=0.8
line x1=160 y1=70 x2=260 y2=70 stroke=#334155 sw=1.2 arrow=end arrow_size=5 arrow_units=px
line x1=320 y1=70 x2=420 y2=70 stroke=#334155 sw=1.2 arrow=end arrow_size=5 arrow_units=px
line x1=40 y1=160 x2=140 y2=160 stroke=#334155 sw=1.2 arrow=end arrow_size=5 arrow_units=px`);
    const thinRes = auditStyle(thin);
    assert.equal(thinRes.connStroke, 1.2, `audit must read the median arrow stroke (got ${thinRes.connStroke})`);
    assert.equal(thinRes.arrowHead, 5, `audit must resolve px-pinned heads (got ${thinRes.arrowHead})`);
    assert.ok(thinRes.warnings.some((w) => w.startsWith("connStroke=")), "hairline connectors must be flagged: " + thinRes.warnings.join(" | "));
    assert.ok(thinRes.warnings.some((w) => w.startsWith("arrowHead=")), "needle arrowheads must be flagged: " + thinRes.warnings.join(" | "));

    const bold = path.join(tmp, "boldline.sema");
    fs.writeFileSync(bold, `canvas w=500 h=220 bg=#ffffff figure=method
rect x=40 y=40 w=120 h=60 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
rect x=260 y=40 w=120 h=60 rx=6 fill=#e9f8ee stroke=#cbd5e1 sw=0.8
line x1=160 y1=70 x2=260 y2=70 stroke=#334155 sw=1.6 arrow=end
path d="M 320 70 L 420 70 L 420 140" stroke=#334155 sw=1.6 arrow=end`);
    const boldRes = auditStyle(bold);
    assert.equal(boldRes.connStroke, 1.6, `topconf stroke reads 1.6px (got ${boldRes.connStroke})`);
    assert.equal(boldRes.arrowHead, 13, `stroke-scaled head 0.9*9*1.6 = 13px (got ${boldRes.arrowHead})`);
    assert.ok(!boldRes.warnings.some((w) => /^(connStroke|arrowHead)=/.test(w)), "1.6px wires with a 13px head must pass: " + boldRes.warnings.join(" | "));

    const refCovered = path.join(tmp, "refcovered.sema");
    fs.writeFileSync(refCovered, `canvas w=420 h=220 bg=#ffffff figure=method
text id=t1 x=40 y=60 size=20 text="Header"
icon kind=clock ref=t1 pos=right gap=8 media=1 color=#047857
rect x=20 y=20 w=300 h=80 rx=6 fill=#e9f8ee stroke=#047857 sw=0.8
text x=40 y=170 size=16 text="tail"`);
    assert.equal(auditStyle(refCovered).occludedMedia, 1, "a ref-anchored glyph painted over by a later card must be caught");
    const refVisible = path.join(tmp, "refvisible.sema");
    fs.writeFileSync(refVisible, `canvas w=420 h=220 bg=#ffffff figure=method
rect x=20 y=20 w=300 h=80 rx=6 fill=#e9f8ee stroke=#047857 sw=0.8
text id=t1 x=40 y=60 size=20 text="Header"
icon kind=clock ref=t1 pos=right gap=8 media=1 color=#047857
text x=40 y=170 size=16 text="tail"`);
    assert.equal(auditStyle(refVisible).occludedMedia, 0, "a ref-anchored glyph drawn after its card stays visible");

    const glyphOnText = path.join(tmp, "glyphontext.sema");
    fs.writeFileSync(glyphOnText, `canvas w=420 h=220 bg=#ffffff figure=method
rect x=20 y=20 w=240 h=110 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
icon kind=code x=28 y=28 size=40 media=1 color=#1d4ed8
text x=76 y=44 size=20 weight=700 text="Mined worlds"
text x=32 y=58 size=20 text="3,183 repos"
text x=32 y=80 size=16 text="tail"`);
    const glyphRes = auditStyle(glyphOnText);
    assert.equal(glyphRes.iconTextOverlap, 1, `a glyph sitting on the first characters of a label must be counted (got ${glyphRes.iconTextOverlap})`);
    assert.ok(glyphRes.warnings.some((w) => w.startsWith("iconTextOverlap=1")), "icon-over-text must be flagged: " + glyphRes.warnings.join(" | "));
    const glyphClear = path.join(tmp, "glyphclear.sema");
    fs.writeFileSync(glyphClear, `canvas w=420 h=220 bg=#ffffff figure=method
rect x=20 y=20 w=240 h=110 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
icon kind=code x=28 y=20 size=40 media=1 color=#1d4ed8
text x=76 y=40 size=20 weight=700 text="Mined worlds"
text x=32 y=94 size=20 text="3,183 repos"
text x=32 y=116 size=16 text="tail"`);
    const glyphClearRes = auditStyle(glyphClear);
    assert.equal(glyphClearRes.iconTextOverlap, 0, `a glyph on the title row with body lines below it is clean (got ${glyphClearRes.iconTextOverlap})`);
    assert.ok(!glyphClearRes.warnings.some((w) => w.startsWith("iconTextOverlap=")), "clear icon/text separation must pass: " + glyphClearRes.warnings.join(" | "));

    const rp = spawnSync(process.execPath, [path.join(S, "refpick.mjs"), "--text", "Speculative decoding with multiple decoding heads on a frozen LLM backbone and a candidate tree", "--pattern", "architecture", "--k", "4", "--json"], { cwd: root, encoding: "utf8", timeout: 60000 });
    assert.equal(rp.status, 0, rp.stderr);
    const rpicks = JSON.parse(rp.stdout).picks;
    assert.equal(rpicks.length, 4);
    assert.ok(rpicks.every((x) => x.pattern === "architecture"), "an explicit --pattern must filter out other figure patterns: " + rpicks.map((x) => x.id + ":" + x.pattern).join(","));
    const sigs = rpicks.map((x) => x.skeleton ? `${x.pattern}|c${x.skeleton.columns}|p${x.skeleton.panels}|t${(x.skeleton.tones || [])[0] || "-"}` : x.id);
    assert.equal(new Set(sigs).size, sigs.length, "the candidate list must not repeat one skeleton: " + sigs.join(","));
  }

  // round 46: narrative skeleton — timeline archetype, closed-loop long-range return edge, KPI chips
  {
    const closedLocal = path.join(tmp, "closedlocal.sema");
    fs.writeFileSync(closedLocal, `canvas w=1000 h=600 bg=#ffffff figure=method
# topology: closed-loop — 迭代优化闭环（只有模块间小回箭头）
# evidence: modules=A|B|C; examples=x; numbers=1|2
rect x=40 y=40 w=200 h=100 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
rect x=400 y=40 w=200 h=100 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
rect x=760 y=40 w=200 h=100 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
line x1=240 y1=90 x2=400 y2=90 stroke=#334155 sw=1.6 arrow=end
line x1=600 y1=90 x2=760 y2=90 stroke=#334155 sw=1.6 arrow=end
line x1=480 y1=140 x2=480 y2=220 stroke=#334155 sw=1.6 arrow=end
line x1=480 y1=220 x2=430 y2=220 stroke=#334155 sw=1.6 arrow=end
line x1=430 y1=220 x2=430 y2=150 stroke=#334155 sw=1.6 arrow=end`);
    const localRes = auditStyle(closedLocal);
    assert.equal(localRes.topologyFit, 0, "a closed-loop with only a short local back arrow must fail topologyFit");
    assert.ok(localRes.warnings.some((w) => w.startsWith("topologyFit=0")), "short back arrows must be flagged: " + localRes.warnings.join(" | "));
    const closedLong = path.join(tmp, "closedlong.sema");
    fs.writeFileSync(closedLong, `canvas w=1000 h=600 bg=#ffffff figure=method
# topology: closed-loop — 迭代优化闭环（长程回边）
# evidence: modules=A|B|C; examples=x; numbers=1|2
rect x=40 y=40 w=200 h=100 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
rect x=400 y=40 w=200 h=100 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
rect x=760 y=40 w=200 h=100 rx=6 fill=#eaf4ff stroke=#cbd5e1 sw=0.8
line x1=240 y1=90 x2=400 y2=90 stroke=#334155 sw=1.6 arrow=end
line x1=600 y1=90 x2=760 y2=90 stroke=#334155 sw=1.6 arrow=end
path d="M 860 140 L 860 320 L 40 320 L 40 140" stroke=#334155 sw=1.6 arrow=end`);
    assert.equal(auditStyle(closedLong).topologyFit, 1, "a long return edge closes the loop");

    const laneSema = (rows) => `canvas w=1000 h=600 bg=#ffffff figure=method
# topology: timeline — 双泳道时间轴（并发与等待重叠）
# evidence: modules=A|B; examples=x; numbers=1
${rows}`;
    const twoLanes = path.join(tmp, "twolanes.sema");
    fs.writeFileSync(twoLanes, laneSema(`line x1=60 y1=150 x2=280 y2=150 stroke=#334155 sw=1.6 arrow=end
line x1=320 y1=150 x2=560 y2=150 stroke=#334155 sw=1.6 arrow=end
line x1=60 y1=300 x2=280 y2=300 stroke=#334155 sw=1.6 arrow=end
line x1=320 y1=300 x2=560 y2=300 stroke=#334155 sw=1.6 arrow=end`));
    const twoRes = auditStyle(twoLanes);
    assert.equal(twoRes.topologyFit, 1, "two lanes with three phases realise the timeline archetype: " + twoRes.warnings.join(" | "));
    assert.ok(!twoRes.warnings.some((w) => w.startsWith("topologyPlan=")), "timeline must be a known archetype: " + twoRes.warnings.join(" | "));
    const oneLane = path.join(tmp, "onelane.sema");
    fs.writeFileSync(oneLane, laneSema(`line x1=60 y1=150 x2=280 y2=150 stroke=#334155 sw=1.6 arrow=end
line x1=320 y1=150 x2=560 y2=150 stroke=#334155 sw=1.6 arrow=end
line x1=600 y1=150 x2=820 y2=150 stroke=#334155 sw=1.6 arrow=end`));
    const oneRes = auditStyle(oneLane);
    assert.equal(oneRes.topologyFit, 0, "a single row of arrows is not a timeline");
    assert.ok(oneRes.warnings.some((w) => w.startsWith("topologyFit=0")), "single-lane timeline must be flagged: " + oneRes.warnings.join(" | "));

    const chipBody = `rect x=60 y=300 w=100 h=60 rx=4 fill=#e6f7f1 stroke=#0f766e sw=0.8
text x=68 y=328 size=24 weight=700 color=#0f766e text="23.3×"
text x=68 y=348 size=16 color=#475569 text="fewer ALU"
rect x=170 y=300 w=110 h=60 rx=4 fill=#e6f7f1 stroke=#0f766e sw=0.8
text x=178 y=328 size=24 weight=700 color=#0f766e text="76.74 dB"
text x=178 y=348 size=16 color=#475569 text="mean PSNR"
rect x=290 y=300 w=100 h=60 rx=4 fill=#e6f7f1 stroke=#0f766e sw=0.8
text x=298 y=328 size=24 weight=700 color=#0f766e text="100%"
text x=298 y=348 size=16 color=#475569 text="pole-safe"`;
    const chipsMethod = path.join(tmp, "chipsmethod.sema");
    fs.writeFileSync(chipsMethod, `canvas w=1000 h=600 bg=#ffffff figure=method
# topology: dual-line-dataflow — 测试用双线数据流
# evidence: modules=A|B; examples=x; numbers=23.3×|76.74 dB|100%
line x1=60 y1=100 x2=300 y2=100 stroke=#334155 sw=1.6 arrow=end
line x1=60 y1=180 x2=300 y2=180 stroke=#334155 sw=1.6 arrow=end
${chipBody}`);
    const chipRes = auditStyle(chipsMethod);
    assert.equal(chipRes.kpiChips, 1, `a row of three metric chips must be counted (got ${chipRes.kpiChips})`);
    assert.ok(chipRes.warnings.some((w) => w.startsWith("kpiChips=1")), "KPI chips in a method figure must be flagged: " + chipRes.warnings.join(" | "));
    const chipsData = path.join(tmp, "chipsdata.sema");
    fs.writeFileSync(chipsData, `canvas w=1000 h=600 bg=#ffffff figure=data
# topology: subplot-grid — 数据子图网格
${chipBody}`);
    const dataRes = auditStyle(chipsData);
    assert.equal(dataRes.kpiChips, 1, "data figures still report the count");
    assert.ok(!dataRes.warnings.some((w) => w.startsWith("kpiChips=")), "data figures may show metric cards: " + dataRes.warnings.join(" | "));
  }

  // round 47: scene-example library (scenepick) + scene bitmap tier in style-audit
  {
    const sp = spawnSync(process.execPath, [path.join(root, "bin", "scenepick.mjs"), "list", "--json"], { cwd: root, encoding: "utf8", timeout: 60000 });
    assert.equal(sp.status, 0, sp.stderr);
    const lib = JSON.parse(sp.stdout);
    assert.ok(lib.count >= 12, `the scene library must ship a real seed set (got ${lib.count})`);
    assert.ok(lib.scenes.every((x) => x.license && x.source_url && x.sha256 && x.credit), "every scene entry must carry license, source url, sha256 and a credit line");
    const sq = spawnSync(process.execPath, [path.join(root, "bin", "scenepick.mjs"), "search", "--query", "kitchen interior", "--k", "3", "--json"], { cwd: root, encoding: "utf8", timeout: 60000 });
    assert.equal(sq.status, 0, sq.stderr);
    const hits = JSON.parse(sq.stdout).hits;
    assert.ok(hits.length >= 1 && hits[0].score > 0, "scenepick search must rank the kitchen scene first: " + JSON.stringify(hits.map((h) => h.id)));
    assert.ok(/kitchen/.test(hits[0].id), `the top hit for "kitchen interior" must be a kitchen (got ${hits[0].id})`);
    const mv = spawnSync(process.execPath, [path.join(root, "bin", "asset-backfill.mjs"), "verify"], { cwd: root, encoding: "utf8", timeout: 60000 });
    assert.equal(mv.status, 0, "asset manifest must verify: " + mv.stdout + mv.stderr);

    const kitchen = lib.scenes.find((x) => x.id === "scene_kitchen_modern");
    assert.ok(kitchen, "the seed library must include scene_kitchen_modern");
    const sceneSema = (w, h, credit) => `canvas w=600 h=400 bg=#ffffff figure=method
# topology: branch-converge — 测试用分支汇聚（场景示例位图）
# evidence: modules=A|B; examples=x; numbers=1
asset x=40 y=60 w=${w} h=${h} semantic=photo_sample src="${kitchen.file}" frame=1 frame_sw=0.8 rx=2 fit=cover clip=round
text x=40 y=240 size=16 text="Input photograph"${credit ? `
text x=40 y=270 size=16 text="${credit}"` : ""}`;
    const big = path.join(tmp, "scenebig.sema");
    fs.writeFileSync(big, sceneSema(160, 104, "Photo: Shixart1985 / CC BY 2.0"));
    const bigRes = auditStyle(big);
    assert.equal(bigRes.sceneGlyphs, 1, `a photo_sample asset counts as a scene glyph (got ${bigRes.sceneGlyphs})`);
    assert.equal(bigRes.sceneSmall, 0, "a 160x104 scene photo is above the 64px floor");
    assert.ok(bigRes.sceneArea >= 0.006, `a 160x104 photo covers >=0.6% of a 600x400 canvas (got ${bigRes.sceneArea})`);
    assert.ok(!bigRes.warnings.some((w) => /^(sceneSmall|sceneArea|bitmapWhitelist)=/.test(w)), "a framed, credited CC BY scene photo must pass: " + bigRes.warnings.join(" | "));
    const small = path.join(tmp, "scenesmall.sema");
    fs.writeFileSync(small, sceneSema(48, 32, "Photo: Shixart1985 / CC BY 2.0"));
    const smallRes = auditStyle(small);
    assert.equal(smallRes.sceneSmall, 1, "a 48x32 scene photo is below the 64px floor");
    assert.ok(smallRes.warnings.some((w) => w.startsWith("sceneSmall=1")), "tiny scene photos must be flagged: " + smallRes.warnings.join(" | "));
    const noCredit = path.join(tmp, "scenenocredit.sema");
    fs.writeFileSync(noCredit, sceneSema(160, 104, ""));
    const noCreditRes = auditStyle(noCredit);
    assert.equal(noCreditRes.bitmapCreditMissing, 1, "a CC BY scene photo without attribution must be counted");
    assert.ok(noCreditRes.warnings.some((w) => w.startsWith("bitmapWhitelist=")), "missing attribution must fail the bitmap whitelist: " + noCreditRes.warnings.join(" | "));
  }

  // round 48: semantic relevance of icons / illustrations / example photos
  {
    const sem = await import(pathToFileURL(path.join(S, "_semantics.mjs")).href);
    assert.ok(sem.keywordHit("database", "Persistent state"), "database must match its canonical label");
    assert.ok(!sem.keywordHit("flask", "Persistent state"), "a flask must not match a memory label");
    assert.ok(sem.keywordHit("database", "KV cache overwrite in place"), "database vocabulary must cover cache / ring wording");
    assert.ok(!sem.keywordHit("snowflake", "Gradient update"), "a snowflake must not match a training label");
    assert.ok(sem.keywordHit("refresh", "Flow re-entry at σ"), "hyphenated keywords must match their words");
    assert.ok(sem.keywordHit("lightning", "few-step sampling"), "compound keywords must match as adjacent words");
    assert.ok(!sem.keywordHit("snowflake", "Learning rate"), "a snowflake must not match an optimisation label");
    assert.ok(!sem.keywordHit("flask", "KV cache"), "chemistry glyphs must not match systems labels");

    const glyphSema = (iconKind, label, header = "") => `canvas w=600 h=400 bg=#ffffff figure=method
# topology: branch-converge — 语义检查用单卡片
# evidence: modules=A|B; examples=x; numbers=1
${header}rect x=40 y=40 w=300 h=120 rx=4 fill=#ffffff stroke=#cbd5e1 sw=0.8
icon kind=${iconKind} x=56 y=64 size=36 color=#1d4ed8
text x=104 y=88 size=20 text="${label}"`;
    const mismatch = path.join(tmp, "sembad.sema");
    fs.writeFileSync(mismatch, glyphSema("flask", "Persistent state"));
    const badRes = auditStyle(mismatch);
    assert.equal(badRes.iconSemantic, 1, `a flask beside "Persistent state" must be a semantic mismatch (got ${badRes.iconSemantic})`);
    assert.ok(badRes.warnings.some((w) => w.startsWith("iconSemantic=1")), "semantic mismatch must warn: " + badRes.warnings.join(" | "));
    const matched = path.join(tmp, "sembok.sema");
    fs.writeFileSync(matched, glyphSema("database", "Persistent state"));
    const okRes = auditStyle(matched);
    assert.equal(okRes.iconSemantic, 0, `database beside "Persistent state" must pass (got ${okRes.iconSemantic})`);
    assert.ok(!okRes.warnings.some((w) => w.startsWith("iconSemantic=")), "matching glyph must stay quiet: " + okRes.warnings.join(" | "));
    const cjk = path.join(tmp, "semcjk.sema");
    fs.writeFileSync(cjk, glyphSema("flask", "持久化状态"));
    const cjkRes = auditStyle(cjk);
    assert.equal(cjkRes.iconSemanticSkippedCJK, 1, "a Chinese-only label is skipped instead of guessed");
    assert.equal(cjkRes.iconSemantic, 0, "skipped glyphs are not mismatches");
    const roleOk = path.join(tmp, "semroleok.sema");
    fs.writeFileSync(roleOk, glyphSema("snowflake", "ECAPA-TDNN", `# evidence: frozen backbone\n`));
    assert.equal(auditStyle(roleOk).iconSemantic, 0, "a snowflake beside a frozen backbone must pass through the figure vocabulary");
    const roleBad = path.join(tmp, "semrolebad.sema");
    fs.writeFileSync(roleBad, glyphSema("snowflake", "Learning rate"));
    assert.equal(auditStyle(roleBad).iconSemantic, 1, "a snowflake with no frozen/static vocabulary anywhere must be flagged");
    const illusBad = path.join(tmp, "semillusbad.sema");
    fs.writeFileSync(illusBad, glyphSema("molecule", "KV cache").replace("icon kind=molecule", "illustration kind=molecule"));
    assert.equal(auditStyle(illusBad).iconSemantic, 1, "a molecule illustration beside a KV cache must be flagged");

    const manifestRaw = JSON.parse(fs.readFileSync(path.join(root, "assets", "cache", "manifest.json"), "utf8"));
    const kitchenEntry = (Array.isArray(manifestRaw) ? manifestRaw : manifestRaw.entries || []).find((e) => e.id === "scene_kitchen_modern");
    assert.ok(kitchenEntry && kitchenEntry.sha256, "the manifest must keep the kitchen scene entry with its sha256");
    const kitchenFile = kitchenEntry.file || `assets/cache/${kitchenEntry.sha256}.jpg`;
    const sceneSema2 = (caption) => `canvas w=600 h=400 bg=#ffffff figure=method
# topology: branch-converge — 场景位图语义检查
# evidence: modules=A|B; examples=x; numbers=1
asset x=40 y=60 w=160 h=104 semantic=photo_sample src="${kitchenFile}" frame=1 frame_sw=0.8 rx=2 fit=cover clip=round
text x=40 y=200 size=16 text="${caption}"`;
    const sceneOk = path.join(tmp, "sceneok.sema");
    fs.writeFileSync(sceneOk, sceneSema2("Kitchen scene: masked color"));
    const sOk = auditStyle(sceneOk);
    assert.equal(sOk.sceneSemanticChecked, 1, "the kitchen photo is checked against its manifest tags");
    assert.equal(sOk.sceneSemantic, 0, "a kitchen photo beside a kitchen caption must pass");
    const sceneBad = path.join(tmp, "scenebad.sema");
    fs.writeFileSync(sceneBad, sceneSema2("masked color"));
    const sBad = auditStyle(sceneBad);
    assert.equal(sBad.sceneSemantic, 1, "a kitchen photo in a figure that never names the scene must be flagged");
    assert.ok(sBad.warnings.some((w) => w.startsWith("sceneSemantic=1")), "scene mismatch must warn: " + sBad.warnings.join(" | "));

    for (const [name, expectIcon, expectScene] of [["r44_instantwam", 0, 0], ["r45_codewm", 0, 0], ["r46_genfusion", 0, 0], ["r46_panoexchange", 0, 0]]) {
      const res = auditStyle(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
      assert.equal(res.iconSemantic, expectIcon, `${name} must have no semantic icon mismatch (got ${res.iconSemantic})`);
      assert.equal(res.sceneSemantic, expectScene, `${name} scene photos must match the figure text (got ${res.sceneSemantic})`);
      assert.ok(!res.warnings.some((w) => /^(iconSemantic|sceneSemantic)=/.test(w)), `${name} must stay semantically clean: ${res.warnings.join(" | ")}`);
    }
  }

  // round 49: broad scene library + self-expanding ensure / grow loop (RSI)
  {
    const sp = await import(pathToFileURL(path.join(root, "bin", "scenepick.mjs")).href);
    const ab = await import(pathToFileURL(path.join(root, "bin", "asset-backfill.mjs")).href);
    const repoManifest = path.join(root, "assets", "cache", "manifest.json");
    const cli = (args, env = {}) => spawnSync(process.execPath, [path.join(root, "bin", "scenepick.mjs"), ...args], { cwd: root, encoding: "utf8", timeout: 60000, env: { ...process.env, ...env } });

    const stOut = cli(["stats", "--json"]);
    assert.equal(stOut.status, 0, stOut.stderr);
    const st = JSON.parse(stOut.stdout);
    assert.ok(st.total >= 60, `the scene library must be broad (got ${st.total})`);
    assert.ok(st.slots >= 60, `the taxonomy must name the scenes papers draw (got ${st.slots})`);
    assert.ok(st.coverage >= 0.8, `the library must cover most taxonomy slots (got ${st.coverage})`);
    for (const cat of ["home", "work", "science", "industry", "urban", "nature", "retail", "robotics", "panorama"]) {
      assert.ok(st.byCategory[cat] && st.byCategory[cat].covered >= 1, `${cat} must have at least one sedimented scene`);
    }
    assert.ok(Array.isArray(st.gaps), "stats must list the remaining gaps");
    const repoEntries = JSON.parse(fs.readFileSync(repoManifest, "utf8")).entries.filter((e) => e.semantic === "photo_sample");
    assert.ok(repoEntries.length >= 60, `manifest must ship the expanded scene library (got ${repoEntries.length})`);
    for (const e of repoEntries) {
      assert.ok(Array.isArray(e.tags) && e.tags.length >= 1, `${e.id} must carry searchable tags`);
      assert.ok(e.license && e.sha256 && e.source_url, `${e.id} must carry license, sha256 and source url`);
      assert.ok(!/^cc[ -]by(-sa)?[ -]?\d.*(nc|nd)/i.test(e.license), `${e.id} must not use a non-commercial license`);
    }

    // ensure answers a covered query from the library without touching the network or the repo log
    const rsiCache = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-scene-rsi-"));
    const hitOut = cli(["ensure", "--query", "kitchen interior", "--offline", "--json", "--manifest", repoManifest, "--cache-dir", rsiCache]);
    assert.equal(hitOut.status, 0, hitOut.stderr);
    const hitJson = JSON.parse(hitOut.stdout);
    assert.equal(hitJson.source, "library", "a covered query must be served from the library");
    assert.equal(hitJson.fit.coverage, 1, "a library hit must cover the query tightly");
    assert.ok(/kitchen/.test(hitJson.entry.id), `the kitchen hit must be a kitchen (got ${hitJson.entry.id})`);
    const gapOut = cli(["ensure", "--query", "zzqx nonexistent scene", "--offline", "--json", "--manifest", repoManifest, "--cache-dir", rsiCache]);
    assert.equal(gapOut.status, 2, "an uncovered query with --offline must report a gap");
    assert.equal(JSON.parse(gapOut.stdout).gap, true);

    // matching units: strict stem coverage, never prefix luck
    assert.equal(sp.titleCoverage("Greenhouse interior with tomato plants", "greenhouse interior plants"), 1, "a covering title scores 1");
    assert.equal(sp.titleCoverage("Random office desk", "greenhouse interior plants"), 0, "an unrelated title scores 0");
    assert.equal(sp.semanticFit({ tags: ["kitchen", "indoor"], title: "Kitchen.jpg" }, "kitchen interior").coverage, 1, "interior is a stopword: kitchen alone covers it");
    assert.equal(sp.semanticFit({ tags: ["indoor", "room"], title: "Some room.jpg" }, "kitchen interior").coverage, 0, "a generic room must not cover a kitchen query");
    assert.ok(sp.semanticFit({ tags: ["robot", "arm"], title: "Robot arm handles an assay plate.jpg" }, "robotic hand").coverage < 1, "prefix luck (hand/handles) must not count as coverage");
    assert.ok(sp.contentTokens("kitchen interior").includes("kitchen") && !sp.contentTokens("kitchen interior").includes("interior"), "generic scene words are stopwords");
    assert.ok(sp.tagsForQuery("greenhouse interior plants").includes("greenhouse"), "a query inherits its taxonomy tags");

    // RSI loop with a stubbed Commons: miss -> fetch -> sediment -> next call is a library hit
    const rsiLoopCache = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-scene-loop-"));
    const rsiManifest = path.join(rsiLoopCache, "manifest.json");
    fs.writeFileSync(rsiManifest, JSON.stringify({ version: 1, entries: [] }, null, 1));
    const kitchenEntry = repoEntries.find((e) => e.id === "scene_kitchen_modern");
    const imgBuf = fs.readFileSync(path.join(root, "assets", "cache", `${kitchenEntry.sha256}.${kitchenEntry.source_format || "jpg"}`));
    const realFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async (url) => {
      if (!String(url).startsWith("http://stub.local/")) throw new Error(`unexpected network call in test: ${url}`);
      return { ok: true, arrayBuffer: async () => imgBuf };
    };
    try {
      const stubCommons = async () => {
        calls++;
        return [{ title: "File:Greenhouse interior with tomato plants.jpg", thumburl: "http://stub.local/greenhouse.jpg", page_url: "https://commons.wikimedia.org/wiki/File:Greenhouse_interior_with_tomato_plants.jpg", license: "CC BY-SA 4.0", author: "Test Author", width: 640, height: 427, titleFit: 1 }];
      };
      const first = await sp.ensureScene("greenhouse interior plants", { cacheDir: rsiLoopCache, manifestFile: rsiManifest, fetchCommons: stubCommons });
      assert.equal(first.source, "fetched", "an uncovered query must go online and sediment the result");
      assert.equal(calls, 1, "the stub Commons must be asked once");
      assert.ok(first.entry.tags.includes("greenhouse") && first.entry.tags.includes("plants"), `sedimented entry must carry query + taxonomy tags (got ${JSON.stringify(first.entry.tags)})`);
      assert.equal(first.entry.acquired_by, "scenepick-ensure", "the acquisition must be attributed");
      assert.equal(first.entry.acquired_for, "greenhouse interior plants");
      assert.equal(first.entry.width, kitchenEntry.width, "manifest width must be read back from the downloaded bytes");
      assert.equal(first.entry.height, kitchenEntry.height, "manifest height must be read back from the downloaded bytes");
      assert.ok(fs.existsSync(path.join(rsiLoopCache, `${first.entry.sha256}.jpg`)), "the photo must land in the cache");
      assert.equal(ab.verifyManifest({ cacheDir: rsiLoopCache, manifestFile: rsiManifest }).ok, true, "a sedimented entry must verify");
      const second = await sp.ensureScene("greenhouse interior plants", { cacheDir: rsiLoopCache, manifestFile: rsiManifest, fetchCommons: stubCommons });
      assert.equal(second.source, "library", "the same query must hit the library after sedimentation");
      assert.equal(calls, 1, "a library hit must not call the network again");
      const log = fs.readFileSync(path.join(rsiLoopCache, "scenepick_log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
      assert.deepEqual(log.map((l) => l.action), ["fetched", "hit"], "ensure must log the fetch and the later hit");
      const dry = await sp.growScenes({ cacheDir: rsiLoopCache, manifestFile: rsiManifest, dryRun: true, queries: ["a b", "c d", "e f"], max: 3 });
      assert.equal(dry.attempted, 3, "grow --dry-run must plan the queries without fetching");
      assert.ok(dry.results.every((r) => r.source === "dry-run"), "dry-run must not touch the manifest");
    } finally {
      globalThis.fetch = realFetch;
    }
  }

  // round 50: a glyph is judged by the label it sits beside, not by its card's whole vocabulary
  {
    const semIcon = (body) => `canvas w=760 h=320 bg=#ffffff figure=method
# topology: branch-converge — 语义上下文检查
# evidence: modules=A|B; examples=x; numbers=1
rect x=24 y=24 w=712 h=220 rx=4 fill=#ffffff stroke=#cbd5e1 sw=0.8
${body}`;
    const far = path.join(tmp, "semfar.sema");
    fs.writeFileSync(far, semIcon(`icon kind=flask x=48 y=60 size=36 color=#1d4ed8
text x=96 y=84 size=20 text="Persistent state"
text x=470 y=84 size=20 text="chemistry experiment log"`));
    const farRes = auditStyle(far);
    assert.equal(farRes.iconSemantic, 1, `a card's far-away vocabulary must not excuse a flask beside "Persistent state" (got ${farRes.iconSemantic})`);
    const near = path.join(tmp, "semnear.sema");
    fs.writeFileSync(near, semIcon(`icon kind=flask x=48 y=60 size=36 color=#1d4ed8
text x=96 y=84 size=20 text="chemistry experiment log"`));
    assert.equal(auditStyle(near).iconSemantic, 0, "a flask beside its own label must pass");
    const corner = path.join(tmp, "semcorner.sema");
    fs.writeFileSync(corner, semIcon(`icon kind=cpu x=640 y=40 size=36 color=#1d4ed8
text x=48 y=84 size=20 text="Mixed-projection transformer"`));
    assert.equal(auditStyle(corner).iconSemantic, 0, `a corner glyph may read the card it titles (got ${auditStyle(corner).iconSemantic})`);
    const loose = path.join(tmp, "semloose.sema");
    fs.writeFileSync(loose, `canvas w=760 h=320 bg=#ffffff figure=method
# topology: branch-converge — 孤立图元检查
# evidence: modules=A|B; examples=x; numbers=1
rect x=24 y=24 w=712 h=220 rx=4 fill=#ffffff stroke=#cbd5e1 sw=0.8
icon kind=cube x=48 y=60 size=36 color=#1d4ed8`);
    const looseRes = auditStyle(loose);
    assert.equal(looseRes.iconSemantic, 1, "an unlabelled icon inside an empty card must be flagged");
    assert.ok(looseRes.warnings.some((w) => w.includes("孤立装饰图元")), "unlabelled glyphs must be named as decoration: " + looseRes.warnings.join(" | "));
    const farAnchor = path.join(tmp, "semfaranchor.sema");
    fs.writeFileSync(farAnchor, `canvas w=760 h=320 bg=#ffffff figure=method
# topology: branch-converge — 远端锚点检查
# evidence: modules=A|B; examples=x; numbers=1
text id=tt x=40 y=260 size=20 text="chemistry experiment"
icon kind=flask ref=tt pos=right gap=400 size=36 color=#1d4ed8`);
    const faRes = auditStyle(farAnchor);
    assert.equal(faRes.iconAnchorGap, 1, `a 400px ref= gap must be reported (got ${faRes.iconAnchorGap})`);
    assert.ok(faRes.warnings.some((w) => w.startsWith("iconAnchorGap=1")), "far anchors must warn: " + faRes.warnings.join(" | "));
    assert.equal(faRes.iconSemantic, 1, "a far anchor must not rescue the glyph's semantics");
    for (const name of ["r50_surgduo", "r50_codedrive", "r50_lookback"]) {
      const res = auditStyle(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
      assert.equal(res.iconSemantic, 0, `${name} must have no icon semantic mismatch (got ${res.iconSemantic}: ${res.warnings.join(" | ")})`);
      assert.equal(res.iconAnchorGap, 0, `${name} must keep every ref= anchor local (got ${res.iconAnchorGap})`);
      assert.equal(res.sceneSemantic, 0, `${name} scene photos must match the figure text`);
      assert.ok(!res.warnings.some((w) => /^(iconSemantic|iconAnchorGap|sceneSemantic)=/.test(w)), `${name} must stay semantically clean: ${res.warnings.join(" | ")}`);
    }
  }

  // round 50: online scene acquisition rejects specimen / pathology photos that merely cover the query words
  {
    const sp = await import(pathToFileURL(path.join(root, "bin", "scenepick.mjs")).href);
    assert.equal(sp.isRejectedSceneTitle("File:Gross pathology of minimally invasive colorectal surgery of tubulovillous adenoma.jpg"), true, "a gross pathology specimen is not a surgery scene");
    assert.equal(sp.isRejectedSceneTitle("File:Oral surgery operating room.jpg"), false, "an operating-room photo must stay eligible");
    assert.equal(sp.isRejectedSceneCategory("Category:Histology of the stomach"), true, "histology categories are not scenes");
    assert.equal(sp.isRejectedSceneCategory("Category:Operating rooms"), false, "operating-room categories stay eligible");
    const pathologyTitle = "File:Gross pathology of minimally invasive colorectal surgery of tubulovillous adenoma.jpg";
    const filtered = await sp.fetchCommonsScenes("minimally invasive surgery", { titles: [pathologyTitle] });
    assert.deepEqual(filtered, [], "fetchCommonsScenes must drop a rejected title before asking Commons");
    const manifestRaw = JSON.parse(fs.readFileSync(path.join(root, "assets", "cache", "manifest.json"), "utf8"));
    const entries = (Array.isArray(manifestRaw) ? manifestRaw : manifestRaw.entries || []);
    assert.ok(!entries.some((e) => /pathology|specimen|histolog/i.test(String(e.id || "") + " " + String(e.title || ""))), "the shipped scene library must not carry a specimen photo");
    for (const e of entries.filter((x) => x.semantic === "photo_sample" && x.provider === "wikimedia-commons")) {
      assert.equal(sp.isRejectedSceneTitle(e.title || ""), false, `${e.id} must not match the rejection list`);
    }
  }

  // round 51: an anchored icon is judged by its own label only, and metaphor words no longer excuse a mismatch
  {
    const semIcon = (body, evidence = "modules=A|B; examples=x; numbers=1") => `canvas w=760 h=320 bg=#ffffff figure=method
# topology: branch-converge — 图元隐喻词检查
# evidence: ${evidence}
rect x=24 y=24 w=712 h=220 rx=4 fill=#ffffff stroke=#cbd5e1 sw=0.8
${body}`;
    const write = (name, src) => { const f = path.join(tmp, name); fs.writeFileSync(f, src); return auditStyle(f); };
    const fused = write("sem51fused.sema", semIcon(`text id=t1 x=48 y=84 size=20 text="fused clean-KV writes"
icon kind=merge ref=t1 pos=right gap=8 size=36 color=#0f766e`));
    assert.equal(fused.iconSemantic, 1, `merge must not stand for kernel fusion via the word \"fused\" (got ${fused.iconSemantic})`);
    const sched = write("sem51sched.sema", semIcon(`text id=t2 x=48 y=84 size=20 text="Many schedules, one token sequence"
icon kind=sliders ref=t2 pos=right gap=8 size=36 color=#1d4ed8`));
    assert.equal(sched.iconSemantic, 1, `sliders must not stand for \"schedules\" (got ${sched.iconSemantic})`);
    const drafter = write("sem51drafter.sema", semIcon(`text id=t3 x=48 y=84 size=20 text="Drafter: up to 3 tokens"
icon kind=lightning ref=t3 pos=right gap=8 size=36 color=#b45309`));
    assert.equal(drafter.iconSemantic, 1, `lightning must not stand for the drafter model (got ${drafter.iconSemantic})`);
    const anchoredBadge = write("sem51anchor.sema", semIcon(`legend x=40 y=250 items="fast" colors="#b45309" size=16
text id=t4 x=48 y=84 size=20 text="Drafter: up to 3 tokens"
icon kind=lightning ref=t4 pos=right gap=8 size=36 color=#b45309`, "modules=A|B; examples=x; numbers=1; fast speedup"));
    assert.equal(anchoredBadge.iconSemantic, 1, "an anchored icon must not borrow legend / evidence words for its label");
    const concat = write("sem51concat.sema", semIcon(`text id=t5 x=48 y=84 size=20 text="Concat branches"
icon kind=merge ref=t5 pos=right gap=8 size=36 color=#0f766e`));
    assert.equal(concat.iconSemantic, 0, "merge beside a literal concat label must pass");
    const kernel = write("sem51kernel.sema", semIcon(`text id=t6 x=48 y=84 size=20 text="Fused Triton kernel"
icon kind=chip ref=t6 pos=right gap=8 size=36 color=#b45309`));
    assert.equal(kernel.iconSemantic, 0, "chip beside a fused kernel label must pass");
    const spec = write("sem51spec.sema", semIcon(`text id=t7 x=48 y=84 size=20 text="Speculative Early Inference"
icon kind=lightning ref=t7 pos=right gap=8 size=36 color=#0f766e`));
    assert.equal(spec.iconSemantic, 0, "lightning beside a speculative/early label must pass");
    const badge = write("sem51badge.sema", semIcon(`rect x=40 y=60 w=300 h=60 rx=4 fill=#ffffff stroke=#cbd5e1 sw=0.8 label="Fast decoder"
icon kind=lightning x=280 y=72 size=36 color=#b45309`));
    assert.equal(badge.iconSemantic, 0, "a free-floating role badge may still read its card label");
    for (const name of ["r44_bifocal", "r50_surgduo", "r51_cdspec", "r51_invarkv", "r51_duplexloop"]) {
      const res = auditStyle(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
      assert.equal(res.iconSemantic, 0, `${name} must have no icon semantic mismatch (got ${res.iconSemantic}: ${res.warnings.join(" | ")})`);
      assert.equal(res.iconAnchorGap, 0, `${name} must keep every ref= anchor local (got ${res.iconAnchorGap})`);
    }
  }

  // round 51: the merge glyph is a left-to-right convergence with an arrowhead, not the ambiguous two-arc Y
  {
    const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
    const engine = loadEngine();
    const res = engine.compile(`canvas w=160 h=120 bg=#ffffff font=arial
icon kind=merge x=40 y=40 size=48 color=#0f766e`, engine.themes.original);
    assert.equal(res.errors.length, 0, res.errors.join("; "));
    const prim = /<g[^>]*data-prim="icon"[\s\S]*?<\/g>/.exec(res.svg);
    assert.ok(prim, "icon kind=merge must emit an icon primitive");
    assert.ok(/M3\.5 5\.5h4\.2/.test(prim[0]) && /M17\.2 9\.2L20\.5 12/.test(prim[0]), "merge must draw two inputs converging into one arrow: " + prim[0].slice(0, 240));
    assert.ok(!/M4 4\.5c0 5 8 5 8 10/.test(prim[0]), "the old two-arc Y glyph (read as DNA / sprout / X-Y) must be gone");
  }

  // round 52: a method figure whose media tier is only generic icons has no illustration configured where the paper has a concrete object
  {
    const sem52 = (body) => `canvas w=760 h=320 bg=#ffffff figure=method
# topology: branch-converge — 插图配置检查
# evidence: modules=A|B; examples=x; numbers=1
rect x=24 y=24 w=712 h=220 rx=4 fill=#ffffff stroke=#cbd5e1 sw=0.8
${body}`;
    const write52 = (name, src) => { const f = path.join(tmp, name); fs.writeFileSync(f, src); return auditStyle(f); };
    const iconsOnly = write52("paper52icons.sema", sem52(`text id=t1 x=48 y=84 size=20 text="KV cache"
icon kind=database ref=t1 pos=right gap=8 size=36 color=#0f766e
text id=t2 x=48 y=140 size=20 text="Storage gate"
icon kind=filter ref=t2 pos=right gap=8 size=36 color=#1d4ed8
text id=t3 x=48 y=196 size=20 text="Fast decoder"
icon kind=lightning ref=t3 pos=right gap=8 size=36 color=#b45309`));
    assert.equal(iconsOnly.paperGlyphs, 0, `three generic icons and no illustration must count paperGlyphs=0 (got ${iconsOnly.paperGlyphs})`);
    assert.ok(iconsOnly.warnings.some((w) => w.startsWith("paperGlyphs=0")), "a figure with only generic icons must be told to configure an illustration: " + iconsOnly.warnings.join(" | "));
    const withIll = write52("paper52illus.sema", sem52(`text id=t1 x=48 y=84 size=20 text="KV cache"
icon kind=database ref=t1 pos=right gap=8 size=36 color=#0f766e
text id=t2 x=48 y=140 size=20 text="Storage gate"
icon kind=filter ref=t2 pos=right gap=8 size=36 color=#1d4ed8
text id=t3 x=48 y=196 size=20 text="Fast decoder"
icon kind=lightning ref=t3 pos=right gap=8 size=36 color=#b45309
illustration kind=stack_cards x=150 y=72 size=36 color=#0f766e accent=#b45309 fill=#e6f7f7`));
    assert.equal(withIll.paperGlyphs, 1, `a matching illustration beside its label must count paperGlyphs=1 (got ${withIll.paperGlyphs})`);
    assert.ok(!withIll.warnings.some((w) => w.startsWith("paperGlyphs=")), "an illustration configured beside its label clears the paperGlyphs warning: " + withIll.warnings.join(" | "));
    assert.equal(withIll.iconSemantic, 0, `the illustration must match its label (got ${withIll.iconSemantic})`);
    for (const name of ["r41_memgist", "r51_cdspec", "r51_invarkv", "r51_duplexloop"]) {
      const res = auditStyle(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
      assert.ok(res.paperGlyphs >= 1, `${name} must configure at least one paper-specific illustration / asset (got ${res.paperGlyphs})`);
      assert.ok(!res.warnings.some((w) => w.startsWith("paperGlyphs=")), `${name} must not warn about missing illustrations: ${res.warnings.join(" | ")}`);
      assert.equal(res.iconSemantic, 0, `${name} illustrations must match the label they sit beside (got ${res.iconSemantic})`);
    }
    const rg = await import(pathToFileURL(path.join(root, "bin", "refgen.mjs")).href);
    assert.equal(rg.paperIllustrationFor({ title: "KV Cache" }), "stack_cards", "a cache panel must get a stack_cards illustration");
    assert.equal(rg.paperIllustrationFor({ title: "Candidate Tree" }), "network", "a candidate-tree panel must get a network illustration");
    assert.equal(rg.paperIllustrationFor({ title: "Audio Stream" }), "waveform", "an audio panel must get a waveform illustration");
    assert.equal(rg.paperIllustrationFor({ title: "LLM Backbone" }), null, "a plain model panel keeps its icon (no illustration rule matches its title)");
  }

  // round 53: a glyph vocabulary must not borrow words from a neighbouring mechanism, and borrowed metaphors are rejected
  {
    const sem53 = await import(pathToFileURL(path.join(S, "_semantics.mjs")).href);
    const tables = { ICON: sem53.ICON_SEMANTICS, ILLUSTRATION: sem53.ILLUSTRATION_SEMANTICS, ROLE: sem53.ROLE_SEMANTICS };
    for (const [name, tbl] of Object.entries(tables)) {
      for (const [kind, words] of Object.entries(tbl)) {
        const seen = new Set();
        for (const w of words) {
          assert.ok(typeof w === "string" && w.length > 0 && w === w.trim().toLowerCase(), `${name}.${kind} has a dirty keyword ${JSON.stringify(w)}`);
          assert.ok(!seen.has(w), `${name}.${kind} repeats the keyword "${w}"`);
          seen.add(w);
        }
      }
    }
    const rejected = [
      ["flask", "Physics Simulator", sem53.ILLUSTRATION_SEMANTICS],
      ["gear", "Shared Flow", sem53.ILLUSTRATION_SEMANTICS],
      ["database", "Guided Retrieval", sem53.ILLUSTRATION_SEMANTICS],
      ["magnifier", "Query Activation and Propagation", sem53.ILLUSTRATION_SEMANTICS],
      ["waveform", "Frozen expert", sem53.ILLUSTRATION_SEMANTICS],
      ["matrix", "Gated delta rule", sem53.ILLUSTRATION_SEMANTICS],
      ["flask", "Physics Simulator", sem53.ICON_SEMANTICS],
      ["database", "Guided Retrieval", sem53.ICON_SEMANTICS],
      ["camera", "Query anchors", sem53.ICON_SEMANTICS],
      ["droplet", "Prior scheduler", sem53.ICON_SEMANTICS],
      ["layers", "Posterior rule", sem53.ICON_SEMANTICS],
      ["compass", "Stage step", sem53.ICON_SEMANTICS],
      ["scroll", "Question form", sem53.ICON_SEMANTICS],
      ["gavel", "Question format", sem53.ICON_SEMANTICS],
      ["molecule", "Question step", sem53.ICON_SEMANTICS],
      ["eye", "Query tokens", sem53.ROLE_SEMANTICS],
      ["sparkles", "Decode diffusion", sem53.ROLE_SEMANTICS],
      ["tag", "Answer format", sem53.ROLE_SEMANTICS],
      ["checklist", "Answer steps", sem53.ROLE_SEMANTICS],
      ["chat", "Question format", sem53.ROLE_SEMANTICS],
    ];
    for (const [kind, label, tbl] of rejected) {
      assert.equal(sem53.keywordHit(kind, label, tbl), false, `${kind} must not stand for "${label}"`);
    }
    const kept = [
      ["gear", "EAPO Optimization", sem53.ILLUSTRATION_SEMANTICS],
      ["gear", "Policy optimization step", sem53.ILLUSTRATION_SEMANTICS],
      ["database", "KV cache · capacity T", sem53.ILLUSTRATION_SEMANTICS],
      ["stack_cards", "Hybrid Memory Bank", sem53.ILLUSTRATION_SEMANTICS],
      ["render_grid", "Relit views", sem53.ILLUSTRATION_SEMANTICS],
      ["magnifier", "Guided Retrieval", sem53.ILLUSTRATION_SEMANTICS],
      ["magnifier", "Evidence search", sem53.ILLUSTRATION_SEMANTICS],
      ["magnifier", "Retrieval sufficiency", sem53.ILLUSTRATION_SEMANTICS],
      ["flask", "Chemistry lab", sem53.ILLUSTRATION_SEMANTICS],
      ["database", "KV cache", sem53.ICON_SEMANTICS],
      ["layers", "Posterior layers", sem53.ICON_SEMANTICS],
      ["eye", "Gaze target", sem53.ROLE_SEMANTICS],
      ["chat", "Dialogue turn", sem53.ROLE_SEMANTICS],
    ];
    for (const [kind, label, tbl] of kept) {
      assert.equal(sem53.keywordHit(kind, label, tbl), true, `${kind} must still match "${label}"`);
    }
    for (const name of ["r53_dualsim", "r53_gairagent", "r53_lgmem"]) {
      const res = auditStyle(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
      assert.ok(res.paperGlyphs >= 1, `${name} must configure at least one paper-specific illustration / asset (got ${res.paperGlyphs})`);
      assert.equal(res.iconSemantic, 0, `${name} glyphs must match the label they sit beside (got ${res.iconSemantic})`);
      assert.equal(res.warnings.length, 0, `${name} must audit clean: ${res.warnings.join(" | ")}`);
    }
  }

  // round 54: an arrow whose tip stops short of the module it points at is a dangling connector
  {
    const { qaOf } = await import(pathToFileURL(path.join(root, "scripts", "qa_gate.mjs")).href);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-gap-"));
    const write = (name, body) => { const f = path.join(tmp, name); fs.writeFileSync(f, body); return f; };
    const gapFigure = (gap, header) => write(`gap${gap}${header.includes("legacy") ? "-legacy" : ""}.sema`, `canvas w=400 h=200 bg=#ffffff font=arial snap=4 figure=method
${header}rect x=20 y=20 w=120 h=60 rx=2 fill=#eaf4ff stroke=#94a3b8 sw=0.8
text x=32 y=54 size=20 color=#111827 text="Encoder"
rect x=260 y=20 w=120 h=60 rx=2 fill=#eaf4ff stroke=#94a3b8 sw=0.8
text x=272 y=54 size=20 color=#111827 text="Decoder"
line x1=140 y1=50 x2=${260 - gap} y2=50 arrow=end stroke=#334155 sw=1.6
`);
    const dangling = qaOf(gapFigure(20, ""));
    assert.equal(dangling.counts.arrowGap, 1, `an arrow that stops 20px short of its module must be reported (got ${dangling.counts.arrowGap})`);
    assert.equal(dangling.pass, false, "an arrow that stops short of its module must fail the gate");
    assert.equal(dangling.details.arrowGap[0].gap, 20, "the reported gap is the distance to the target border");
    const landed = qaOf(gapFigure(0, ""));
    assert.equal(landed.counts.arrowGap, 0, "an arrow that lands on the module border is clean");
    assert.equal(landed.pass, true, "the landed arrow passes the gate");
    const legacyRef = qaOf(gapFigure(20, "# reference: legacy\n"));
    assert.equal(legacyRef.counts.arrowGap, 0, "an explicit `# reference: legacy` figure keeps its grandfathered wiring");
    const noFigure = write("no-figure.sema", fs.readFileSync(gapFigure(20, ""), "utf8").replace(" figure=method", ""));
    assert.equal(qaOf(noFigure).counts.arrowGap, 0, "a figure without `figure=` stays exempt from the wiring gate");
    for (const name of ["r50_lookback", "r51_duplexloop", "r53_lgmem", "r54_blockfit", "r54_gguflash", "r54_tidewam"]) {
      const res = qaOf(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
      assert.equal(res.counts.arrowGap, 0, `${name} must wire every arrow to a module (got ${JSON.stringify(res.details.arrowGap)})`);
      assert.equal(res.pass, true, `${name} must pass the QA gate: ${JSON.stringify(res.details)}`);
    }
  }

  // round 55: a panel/zone frame is not a module — an endpoint that lands only on a container frame is
  // measured against the nearest module-level element (leaf card, glyph, label, wire) instead.
  {
    const { qaOf } = await import(pathToFileURL(path.join(root, "scripts", "qa_gate.mjs")).href);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-frame-"));
    const write = (name, body) => { const f = path.join(tmp, name); fs.writeFileSync(f, body); return f; };
    // A panel frame with a card inside: the stub stops on the panel border 40px short of the card.
    const frameStub = write("frame-stub.sema", `canvas w=520 h=260 bg=#ffffff font=arial snap=4 figure=method
rect x=120 y=20 w=360 h=220 rx=4 fill=#f5f9ff stroke=#94a3b8 sw=1.2
rect x=160 y=100 w=280 h=80 rx=4 fill=#ffffff stroke=#94a3b8 sw=0.8
text x=176 y=148 size=20 color=#111827 text="Module card"
line x1=20 y1=140 x2=120 y2=140 arrow=end stroke=#334155 sw=1.6
`);
    const stub = qaOf(frameStub);
    assert.equal(stub.counts.arrowGap, 1, `an arrow that lands on the panel frame 40px short of the card must be reported (got ${stub.counts.arrowGap})`);
    assert.equal(stub.details.arrowGap[0].via, "frame", "the hit must be reported as a frame landing");
    assert.equal(stub.pass, false, "a panel-frame stub must fail the gate");
    // The same arrow landing on the card border is clean.
    const cardLand = write("card-land.sema", fs.readFileSync(frameStub, "utf8").replace("line x1=20 y1=140 x2=120 y2=140", "line x1=20 y1=140 x2=156 y2=140"));
    const card = qaOf(cardLand);
    assert.equal(card.counts.arrowGap, 0, "an arrow that lands on the module border is clean");
    assert.equal(card.pass, true, "the module landing passes the gate");
    // Legacy figures stay exempt, exactly like style-audit's modern gates.
    const legacyFrame = write("frame-legacy.sema", "# reference: legacy\n" + fs.readFileSync(frameStub, "utf8"));
    assert.equal(qaOf(legacyFrame).counts.arrowGap, 0, "an explicit `# reference: legacy` figure keeps its grandfathered wiring");
    // Round 55 figures and the historical challenge figures must all stay clean.
    for (const name of ["r55_decodlm", "r55_paperglass", "r55_vac"]) {
      const res = qaOf(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
      assert.equal(res.counts.arrowGap, 0, `${name} must land every arrow on a module (got ${JSON.stringify(res.details.arrowGap)})`);
      assert.equal(res.pass, true, `${name} must pass the QA gate: ${JSON.stringify(res.details)}`);
    }
    for (const name of ["r36_medusa", "r39_medusa", "r40_medusa", "r41_versa", "r46_genfusion", "r50_lookback", "r51_cdspec", "r51_duplexloop", "r54_blockfit", "r54_gguflash", "r54_tidewam"]) {
      const res = qaOf(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
      assert.equal(res.counts.arrowGap, 0, `${name} must not point at a panel frame (got ${JSON.stringify(res.details.arrowGap)})`);
    }
  }
}
// round 56: placeholder glyphs — an icon hanging off a panel heading, and a flat colour strip standing in
// for a rendered map, are decoration rather than mechanism; style-audit must count both.
{
  const { auditStyle } = await import(pathToFileURL(path.join(S, "style-audit.mjs")).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-placeholder-"));
  const write = (name, src) => { const f = path.join(tmp, name); fs.writeFileSync(f, src); return auditStyle(f); };
  const sem56 = (body) => `canvas w=760 h=460 bg=#ffffff figure=method
# topology: branch-converge — 占位图元检查
# evidence: modules=A|B; examples=x; numbers=1
rect x=24 y=24 w=712 h=380 rx=4 fill=#ffffff stroke=#cbd5e1 sw=0.8
${body}`;
  const titled = write("r56title.sema", sem56(`text id=t1 x=48 y=70 size=22 weight=700 text="Policy network"
icon kind=target ref=t1 pos=right gap=8 size=28 color=#1d4ed8`));
  assert.equal(titled.titleIcons, 1, `an icon anchored to a panel heading must count titleIcons=1 (got ${titled.titleIcons})`);
  assert.equal(titled.placeholderGlyphs, 1, `the heading icon must count placeholderGlyphs=1 (got ${titled.placeholderGlyphs})`);
  assert.ok(titled.warnings.some((w) => w.startsWith("placeholderGlyphs=1")), "a heading icon must raise the placeholderGlyphs warning: " + titled.warnings.join(" | "));
  const badge = write("r56badge.sema", sem56(`text id=t2 x=48 y=70 size=22 weight=700 text="Frozen encoder"
icon kind=snowflake ref=t2 pos=right gap=8 size=28 color=#0f766e`));
  assert.equal(badge.titleIcons, 0, `a snowflake badge on a Frozen heading is a role badge, not decoration (got ${badge.titleIcons})`);
  assert.equal(badge.placeholderGlyphs, 0, `a role badge must not count placeholderGlyphs (got ${badge.placeholderGlyphs})`);
  const cardIcon = write("r56card.sema", sem56(`text id=t3 x=48 y=70 size=22 weight=700 text="Policy network"
rect x=48 y=110 w=300 h=90 rx=4 fill=#f8fafc stroke=#cbd5e1 sw=0.8
text id=t4 x=64 y=164 size=20 text="Target frame"
icon kind=target ref=t4 pos=right gap=8 size=28 color=#1d4ed8`));
  assert.equal(cardIcon.titleIcons, 0, `an icon anchored to a card label inside the panel is not a heading icon (got ${cardIcon.titleIcons})`);
  const strip = write("r56strip.sema", sem56(`vec x=60 y=100 w=110 h=24 n=5 dir=h colors="#1d4ed8,#60a5fa,#f97316,#facc15,#16a34a"
text x=60 y=142 size=16 text="color"`));
  assert.equal(strip.placeholderStrips, 1, `a multi-colour vec strip sitting above a bare "color" label is a placeholder map (got ${strip.placeholderStrips})`);
  assert.equal(strip.placeholderGlyphs, 1, `the strip must count placeholderGlyphs=1 (got ${strip.placeholderGlyphs})`);
  assert.ok(strip.warnings.some((w) => w.startsWith("placeholderGlyphs=1")), "a placeholder strip must raise the placeholderGlyphs warning: " + strip.warnings.join(" | "));
  const named = write("r56strip2.sema", sem56(`vec x=60 y=100 w=110 h=24 n=5 dir=h colors="#1d4ed8,#60a5fa,#f97316,#facc15,#16a34a"
text x=60 y=142 size=16 text="RGB texture"`));
  assert.equal(named.placeholderStrips, 0, `a strip above a specific label is not standing in for a rendered map (got ${named.placeholderStrips})`);
  const flat = write("r56strip3.sema", sem56(`vec x=60 y=100 w=110 h=24 n=5 dir=h colors="#1d4ed8,#60a5fa"
text x=60 y=142 size=16 text="color"`));
  assert.equal(flat.placeholderStrips, 0, `a two-colour strip is a gradient, not a stand-in map (got ${flat.placeholderStrips})`);
  for (const name of ["r56_purge", "r56_worldrw", "r56_tandem"]) {
    const res = auditStyle(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
    assert.equal(res.placeholderGlyphs, 0, `${name} must carry no placeholder glyph (got ${res.placeholderGlyphs}: ${res.warnings.join(" | ")})`);
    assert.equal(res.warnings.length, 0, `${name} must pass style-audit clean: ${res.warnings.join(" | ")}`);
  }
  for (const name of ["r45_echocua", "r46_panoexchange", "r55_decodlm", "r55_paperglass", "r55_vac"]) {
    const res = auditStyle(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
    assert.equal(res.placeholderGlyphs, 0, `${name} must carry no placeholder glyph (got ${res.placeholderGlyphs}: ${res.warnings.join(" | ")})`);
    assert.ok(!res.warnings.some((w) => w.startsWith("placeholderGlyphs=")), `${name} must not warn about placeholder glyphs: ${res.warnings.join(" | ")}`);
  }
}

// round 43: expanded icon + illustration library and the media tier (media=1, new glyphs)
{
  const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const engine = loadEngine();
  const compile = (src) => engine.compile(src, engine.themes.original);
  const newIcons = ["file_text", "chat_lines", "doc_bars", "stop_octagon", "hand"];
  for (const k of newIcons) {
    const res = compile(`canvas w=240 h=120 bg=#ffffff font=arial
icon kind=${k} x=40 y=40 size=32 color=#1e293b`);
    assert.equal(res.errors.length, 0, `icon kind=${k} must compile: ${res.errors.join("; ")}`);
    const iconPrim = /<g[^>]*data-prim="icon"[\s\S]*?<\/g>/.exec(res.svg);
    assert.ok(iconPrim, `icon kind=${k} must emit an icon primitive`);
    const shapes = (iconPrim[0].match(/<(path|line|polyline|polygon|rect|circle|ellipse)\b/g) || []).length;
    assert.ok(shapes >= 1, `icon kind=${k} must draw real glyph geometry (got ${shapes} shapes)`);
  }
  const unknown = compile(`canvas w=240 h=120 bg=#ffffff
icon kind=nope_not_real x=40 y=40 size=24`);
  assert.ok(unknown.errors.length > 0 || /data-prim="icon"/.test(unknown.svg), "an unknown icon kind must not silently vanish");
  for (const k of ["agent_doc", "doc_row"]) {
    const res = compile(`canvas w=360 h=220 bg=#ffffff font=arial
illustration kind=${k} x=40 y=40 size=120 color=#1d4ed8 accent=#f97316 fill=#eff6ff`);
    assert.equal(res.errors.length, 0, `illustration kind=${k} must compile: ${res.errors.join("; ")}`);
    assert.ok(/data-prim="illustration"/.test(res.svg), `illustration kind=${k} must emit an illustration primitive`);
    assert.ok(!/<g[^>]*data-prim="illustration"[^>]*>[\s\S]*<g\b/.test(res.svg.replace(/<g[^>]*data-prim="illustration"[^>]*>/, "")), `illustration kind=${k} must not nest a <g> (style-audit strips a single wrapper)`);
  }
  const mediaDefault = compile(`canvas w=320 h=160 bg=#ffffff font=arial figure=method
text id=t1 x=60 y=80 size=16 text="label"
icon kind=file_text ref=t1 pos=right gap=8 media=1 color=#1d4ed8`);
  assert.equal(mediaDefault.errors.length, 0, mediaDefault.errors.join("; "));
  const m = /data-prim="icon" transform="translate\(([-\d.]+), ([-\d.]+)\) scale\(([\d.]+)\)"/.exec(mediaDefault.svg);
  assert.ok(m, "media=1 ref icon must render");
  assert.ok(Math.abs(Number(m[3]) * 24 - 16 * 1.8) < 0.05, `media=1 without size= must default to 1.8x the label size (got ${Number(m[3]) * 24})`);
  const mediaExplicit = compile(`canvas w=320 h=160 bg=#ffffff font=arial figure=method
text id=t1 x=60 y=80 size=16 text="label"
icon kind=file_text ref=t1 pos=right gap=8 media=1 size=28 color=#1d4ed8`);
  const me = /data-prim="icon" transform="translate\(([-\d.]+), ([-\d.]+)\) scale\(([\d.]+)\)"/.exec(mediaExplicit.svg);
  assert.ok(Math.abs(Number(me[3]) * 24 - 28) < 0.05, `an explicit size= must win over the media default (got ${Number(me[3]) * 24})`);
  const mediaPptx = engine.exportNativePptx(mediaDefault.src || `canvas w=320 h=160 bg=#ffffff font=arial figure=method
text id=t1 x=60 y=80 size=16 text="label"
icon kind=file_text ref=t1 pos=right gap=8 media=1 color=#1d4ed8`, engine.themes.original);
  assert.equal((mediaPptx.issues || []).length, 0, "media=1 icons must export native PPTX shapes: " + JSON.stringify((mediaPptx.issues || []).slice(0, 2)));
}
// round 41: math LaTeX coverage — common paper commands render, unknown commands never leak a backslash
{
  const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
  const engine = loadEngine();
  const compile = (src) => engine.compile(src, engine.themes.original);
  const mathSvg = (expr) => compile(`canvas w=520 h=120 bg=#ffffff font=math
math x=20 y=70 size=18 expr="${expr.replace(/"/g, '\\"')}"`).svg;
  const textOf = (svg) => [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join("")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
  // every construct below must compile cleanly and leave no literal backslash in the SVG text
  const exprs = [
    "\\underbrace{x_1, x_2}_{\\text{history}}", "\\overbrace{a+b}^{k}", "\\overset{\\text{def}}{=}",
    "\\underset{a}{b}", "\\stackrel{L}{=}", "\\xrightarrow{\\text{encode}}", "\\xleftarrow{f}",
    "\\begin{aligned} a &= b \\\\ c &= d \\end{aligned}", "\\begin{cases} a & x>0 \\\\ b & x\\le 0 \\end{cases}",
    "\\prod_{i=1}^{n} x_i", "\\sum_{i=1}^{n} x_i", "\\prod x", "\\bigcup_{i} A_i", "\\coprod_{i}",
    "\\lVert x \\rVert_2^2", "\\lfloor n/2 \\rfloor + \\lceil n/2 \\rceil", "\\tfrac{1}{2} + \\dfrac{1}{2}",
    "\\big( x \\big) \\Big[ y \\Big]", "\\dot{x} + \\ddot{x} + \\check{x} + \\breve{x}", "\\overline{x} + \\underline{x} + \\widehat{x} + \\widetilde{x}",
    "\\textcolor{red}{a} + \\textcolor{#2563eb}{b}", "\\boldsymbol{\\theta}", "\\triangleq \\coloneqq \\setminus \\therefore",
    "50\\% \\_ \\# \\&", "a\\ b", "\\quad x", "\\displaystyle \\sum_i x_i", "\\sum\\limits_{i=1}^n x_i",
    "\\log p + \\arg\\max_i f_i", "\\neqi + \\partialv_i", "\\unknowncmd{x}",
  ];
  for (const e of exprs) {
    const t = textOf(mathSvg(e));
    assert.ok(!/\\[A-Za-z%#&_,;!]/.test(t), `math must not leak a literal backslash for ${e} (got "${t}")`);
  }
  const under = mathSvg("\\underbrace{x_1, x_2}_{\\text{history}}");
  assert.ok(textOf(under).includes("history"), "underbrace label must render");
  assert.ok(/<path d="M [-\d.]+ [-\d.]+ Q /.test(under), "underbrace must draw its brace path");
  assert.ok(/<path d="M [-\d.]+ [-\d.]+ Q /.test(mathSvg("\\begin{cases} a & x>0 \\\\ b & x\\le 0 \\end{cases}")), "cases must draw the left brace");
  assert.equal(textOf(mathSvg("\\begin{aligned} a &= b \\\\ c &= d \\end{aligned}")).replace(/\s/g, ""), "a=bc=d", "aligned must lay out both rows");
  const xarrow = mathSvg("\\xrightarrow{\\text{encode}}");
  assert.ok(/<line [^>]*stroke=/.test(xarrow) && textOf(xarrow).includes("encode"), "xrightarrow must draw the shaft and its label");
  assert.ok(textOf(mathSvg("\\prod_{i=1}^{n} x_i")).startsWith("∏") && textOf(mathSvg("\\prod x")).includes("∏"), "prod must render the product glyph");
  assert.ok(textOf(mathSvg("\\lVert x \\rVert_2^2")).startsWith("‖"), "lVert/rVert must render the norm bars");
  assert.ok(textOf(mathSvg("\\lfloor n/2 \\rfloor")).startsWith("⌊"), "lfloor/rfloor must render");
  const over = textOf(mathSvg("\\overset{\\text{def}}{=}"));
  assert.ok(over.includes("def") && over.includes("="), "overset must stack its label over the base");
  const colored = mathSvg("\\textcolor{red}{a}");
  assert.ok(textOf(colored).includes("a") && colored.includes('fill="#dc2626"'), "textcolor must recolour the group");
  assert.ok(/<circle /.test(mathSvg("\\dot{x}")), "dot must draw a dot");
  assert.equal((mathSvg("\\ddot{x}").match(/<circle /g) || []).length, 2, "ddot must draw two dots");
  assert.ok(/<line [^>]*stroke=/.test(mathSvg("\\overline{x}")), "overline must draw its bar");
  const tfrac = mathSvg("\\tfrac{1}{2}");
  assert.ok(textOf(tfrac).replace(/\s/g, "") === "12" && /<line [^>]*stroke=/.test(tfrac), "tfrac/dfrac must render as a fraction");
  assert.ok(!/big/i.test(textOf(mathSvg("\\big( x \\big) \\Big[ y \\Big]"))), "sizing commands must be dropped, not rendered as text");
  const punct = textOf(mathSvg("50\\% \\_ \\# \\&"));
  assert.ok(punct.includes("%") && punct.includes("_"), "escaped punctuation must keep its glyph");
  const typo = textOf(mathSvg("\\neqi + \\partialv_i"));
  assert.ok(typo.includes("≠") && typo.includes("∂"), "legacy prefix typos (\\neqi, \\partialv) must keep their symbol");
  assert.ok(textOf(mathSvg("\\unknowncmd{x}")).includes("unknowncmd"), "an unknown command falls back to its upright name");
  const omml = (e) => engine.mathToOmml(e, { sz: 14 });
  assert.ok(omml("\\tfrac{a}{b}").includes("<m:f>"), "mathToOmml must fold tfrac/dfrac onto m:f");
  assert.ok(omml("\\underbrace{a+b}_{n}").includes("<m:groupChr>"), "mathToOmml must emit m:groupChr for underbrace");
  assert.ok(omml("\\overset{a}{b}").includes("<m:limUpp>"), "mathToOmml must emit m:limUpp for overset");
  assert.ok(omml("\\dot{x}").includes("<m:acc>"), "mathToOmml must emit m:acc for dot");
  assert.ok(omml("\\begin{aligned} a &= b \\\\ c &= d \\end{aligned}").includes("<m:eqArr>"), "mathToOmml must emit m:eqArr for aligned");
  assert.ok(omml("\\xrightarrow{f}").includes("<m:sSup>"), "mathToOmml must export labeled arrows as sSup");
  const showSrc = `canvas w=520 h=200 bg=#ffffff font=math snap=4 figure=method
math x=24 y=48 size=18 expr="\\underbrace{x_1, x_2}_{\\text{history}} \\xrightarrow{\\text{compress}} m_1, m_2"
math x=24 y=104 size=18 expr="\\begin{aligned} \\mathcal{L} &= \\mathcal{L}_{LM} + \\lambda \\mathcal{L}_{mem} \\\\ \\mathcal{L}_{mem} &= \\sum_{i=1}^{N} \\lVert \\hat{m}_i - m_i \\rVert_2^2 \\end{aligned}"
math x=24 y=164 size=18 expr="\\prod_{k=1}^{K} p(\\pi_k \\mid \\mathcal{D}), \\quad \\overset{\\text{def}}{=} \\tfrac{1}{2} \\theta"`;
  const show = compile(showSrc);
  assert.equal(show.errors.length, 0, show.errors.join("; "));
  const showPptx = engine.exportNativePptx(showSrc, engine.themes.original);
  assert.equal((showPptx.issues || []).length, 0, "math showcase must export native PPTX: " + JSON.stringify((showPptx.issues || []).slice(0, 2)));
}
// 42) layout measurement modes: the frozen ruler stays the default, strict layout measures real
// font advances and samples SVG arcs, so tight labels that the table misses are reported.
{
  const { estimateTextWidth } = await import("../bin/semagram.mjs");
  const { samplePath } = await import("../bin/geometry.mjs");
  const { systemWidth } = await import("../bin/font-metrics.mjs");
  const font = "20px Arial", text = "Interaction history";
  const frozen = estimateTextWidth(text, font);
  delete process.env.SEMAGRAM_STRICT_LAYOUT;
  const table = estimateTextWidth(text, font);
  assert.equal(frozen, table, "default layout must keep the frozen width table");
  process.env.SEMAGRAM_STRICT_LAYOUT = "1";
  const strict = estimateTextWidth(text, font);
  const installed = systemWidth(text, font, () => 0);
  if (installed > 0) {
    assert.ok(Math.abs(strict - installed) < 0.01, "strict layout must measure with the installed font");
    assert.ok(strict >= table - 0.01, "the frozen table must not over-measure Arial");
  } else {
    assert.equal(strict, table, "without a font file strict layout falls back to the table");
  }
  delete process.env.SEMAGRAM_STRICT_LAYOUT;
  const chord = samplePath("M 10 0 A 10 10 0 0 1 20 10");
  assert.equal(chord.length, 2, "frozen layout keeps the arc chord");
  process.env.SEMAGRAM_STRICT_LAYOUT = "1";
  const arc = samplePath("M 10 0 A 10 10 0 0 1 20 10");
  assert.ok(arc.length > 6, "strict layout samples the arc curve");
  assert.ok(arc.every(([x, y]) => Math.abs(Math.hypot(x - 10, y - 10) - 10) < 0.05), "sampled arc points sit on the circle");
  delete process.env.SEMAGRAM_STRICT_LAYOUT;
  const gate = (env) => spawnSync(process.execPath, [path.join(root, "scripts", "qa_gate.mjs"), "benchmark/candidates/F02_hand.sema"], { cwd: root, encoding: "utf8", timeout: 60000, env: { ...process.env, ...env } });
  const frozenGate = gate({ SEMAGRAM_STRICT_LAYOUT: "" });
  assert.equal(frozenGate.status, 0, "F02 passes the frozen gate: " + frozenGate.stdout);
  const strictGate = gate({ SEMAGRAM_STRICT_LAYOUT: "1" });
  if (installed > 0) {
    assert.notEqual(strictGate.status, 0, "strict layout must flag F02's tight labels");
    assert.ok(/overflow=1/.test(strictGate.stdout) && /textOverlap=1/.test(strictGate.stdout), "strict gate reports the overflow and overlap: " + strictGate.stdout);
  } else {
    assert.notEqual(strictGate.status, 0, "strict layout still samples arcs without a font file");
    assert.ok(/textLineCross=1/.test(strictGate.stdout), "arc sampling flags F02's label on the rounded corner: " + strictGate.stdout);
  }
}
// 8) fast rasteriser: renders the same SVG to a valid PNG when installed, and reports absence
//    instead of throwing so callers can fall back to a browser
{
  const { rasterPng, hasFastRaster } = await import(pathToFileURL(path.join(root, "scripts", "raster.mjs")).href);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20" viewBox="0 0 40 20"><rect width="40" height="20" fill="#ffffff"/><rect x="10" y="5" width="20" height="10" fill="#ff0000"/></svg>';
  const png = await rasterPng(svg, { width: 40, height: 20, supersample: 2 });
  if (await hasFastRaster()) {
    assert.ok(png && png.length > 50, "fast raster returned no bytes");
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], "not a PNG");
    assert.equal(png.readUInt32BE(16), 40);
    assert.equal(png.readUInt32BE(20), 20);
  } else assert.equal(png, null, "missing rasteriser must report null, not throw");
}
// round 57: the declared data flow has to be drawn — `# flow: A -> B -> C` names the method's module
// chain and qa_gate checks that every declared edge is carried by a wire from A to B.
{
  const { qaOf } = await import(pathToFileURL(path.join(root, "scripts", "qa_gate.mjs")).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-flow-"));
  const write = (name, body) => { const f = path.join(tmp, name); fs.writeFileSync(f, body); return f; };
  const boxes = `rect x=20 y=30 w=120 h=60 rx=2 fill=#eaf4ff stroke=#94a3b8 sw=0.8
text x=32 y=66 size=20 color=#111827 text="Alpha"
rect x=300 y=30 w=120 h=60 rx=2 fill=#eaf4ff stroke=#94a3b8 sw=0.8
text x=312 y=66 size=20 color=#111827 text="Beta"
rect x=300 y=120 w=120 h=60 rx=2 fill=#eaf4ff stroke=#94a3b8 sw=0.8
text x=312 y=156 size=20 color=#111827 text="Gamma"`;
  const wireAB = `line x1=140 y1=60 x2=300 y2=60 arrow=end stroke=#334155 sw=1.6`;
  const wireBG = `line x1=360 y1=90 x2=360 y2=120 arrow=end stroke=#334155 sw=1.6`;
  const flowFig = (name, flow, wires, pre = "") => write(name, `canvas w=460 h=210 bg=#ffffff font=arial snap=4 figure=method
${pre}${flow ? `# flow: ${flow}\n` : ""}${boxes}
${wires}
`);
  const drawn = qaOf(flowFig("flow-ok.sema", "Alpha -> Beta", wireAB));
  assert.equal(drawn.counts.flowMissing, 0, `a declared edge carried by a wire is clean (got ${JSON.stringify(drawn.details.flowMissing)})`);
  assert.equal(drawn.pass, true, "a fully wired flow declaration passes the gate");
  const undrawn = qaOf(flowFig("flow-missing.sema", "Alpha -> Beta", ""));
  assert.equal(undrawn.counts.flowMissing, 1, `a declared edge with no wire must be reported (got ${undrawn.counts.flowMissing})`);
  assert.equal(undrawn.details.flowMissing[0].edge, "Alpha -> Beta", "the reported item names the missing edge");
  assert.equal(undrawn.pass, false, "an undrawn declared edge must fail the gate");
  const wrongTarget = qaOf(flowFig("flow-wrong.sema", "Alpha -> Beta", `line x1=140 y1=60 x2=140 y2=120 arrow=end stroke=#334155 sw=1.6`));
  assert.equal(wrongTarget.counts.flowMissing, 1, `a wire that runs from Alpha to the wrong module does not carry Alpha -> Beta (got ${wrongTarget.counts.flowMissing})`);
  assert.equal(wrongTarget.pass, false, "a wire landing on the wrong module must fail the gate");
  const undeclared = qaOf(flowFig("flow-none.sema", "", ""));
  assert.equal(undeclared.counts.flowMissing, 0, "a figure without `# flow:` keeps the old contract");
  assert.equal(undeclared.pass, true, "a figure without `# flow:` is exempt from the flow gate");
  const unknown = qaOf(flowFig("flow-unknown.sema", "Alpha -> Delta", wireAB));
  assert.equal(unknown.counts.flowMissing, 1, `an edge naming a module with no label must be reported (got ${unknown.counts.flowMissing})`);
  assert.ok(/no label/.test(unknown.details.flowMissing[0].why), "the report says which endpoint has no label: " + JSON.stringify(unknown.details.flowMissing));
  const chainOk = qaOf(flowFig("flow-chain.sema", "Alpha -> Beta -> Gamma", `${wireAB}\n${wireBG}`));
  assert.equal(chainOk.counts.flowMissing, 0, `a two-hop chain drawn by two wires is clean (got ${JSON.stringify(chainOk.details.flowMissing)})`);
  assert.equal(chainOk.pass, true, "a fully drawn chain passes the gate");
  const chainHalf = qaOf(flowFig("flow-chain-half.sema", "Alpha -> Beta -> Gamma", wireAB));
  assert.equal(chainHalf.counts.flowMissing, 1, `a chain with its second hop missing reports one edge (got ${chainHalf.counts.flowMissing})`);
  assert.equal(chainHalf.details.flowMissing[0].edge, "Beta -> Gamma", "the missing hop is the second edge");
  const legacy = qaOf(flowFig("flow-legacy.sema", "Alpha -> Beta", "", "# reference: legacy\n"));
  assert.equal(legacy.counts.flowMissing, 0, "an explicit `# reference: legacy` figure stays exempt from the flow gate");
  for (const name of ["r57_dchord", "r57_supermem", "r57_twinrecon"]) {
    const res = qaOf(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
    assert.equal(res.counts.flowMissing, 0, `${name} must draw every declared data-flow edge (got ${JSON.stringify(res.details.flowMissing)})`);
    assert.equal(res.pass, true, `${name} must pass the QA gate: ${JSON.stringify(res.details)}`);
  }
  for (const name of ["r56_purge", "r55_decodlm", "r50_lookback", "r41_versa"]) {
    const res = qaOf(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
    assert.equal(res.counts.flowMissing, 0, `${name} declares no flow edges and stays exempt (got ${JSON.stringify(res.details.flowMissing)})`);
    assert.equal(res.pass, true, `${name} must keep passing the QA gate: ${JSON.stringify(res.details)}`);
  }
}
// round 58: `# flow:` closure — a module declared in `# evidence: modules=` that never joins the
// flow, a module-scale card that no wire touches, and a results/benchmark chart wired in as a
// method's downstream are audited under the same declared-flow contract.
{
  const { qaOf } = await import(pathToFileURL(path.join(root, "scripts", "qa_gate.mjs")).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-flow58-"));
  const write = (name, body) => { const f = path.join(tmp, name); fs.writeFileSync(f, body); return f; };
  const card = (id, x, y, label, { w = 160, h = 100, size = 20, fill = "#eaf4ff" } = {}) => `rect id=${id} x=${x} y=${y} w=${w} h=${h} rx=6 fill=${fill} stroke=#94a3b8 sw=1.2
text x=${x + 12} y=${y + 34} size=${size} weight=700 color=#111827 text="${label}"`;
  const wire = (x1, y1, x2, y2) => `line x1=${x1} y1=${y1} x2=${x2} y2=${y2} arrow=end stroke=#334155 sw=1.6`;
  const flow58 = (name, { flow, evidence, body }) => write(name, `canvas w=800 h=600 bg=#ffffff font=arial snap=4 figure=method
${flow ? `# flow: ${flow}\n` : ""}${evidence ? `# evidence: ${evidence}\n` : ""}${body}
`);
  const alpha = card("c_a", 40, 40, "Alpha");
  const beta = card("c_b", 320, 40, "Beta");
  const wireAB = wire(200, 90, 320, 90);
  const clean = qaOf(flow58("flow58-ok.sema", { flow: "Alpha -> Beta", evidence: "modules=Alpha|Beta", body: `${alpha}\n${beta}\n${wireAB}` }));
  assert.equal(clean.counts.flowUncovered, 0, `declared modules that are wired are covered (got ${JSON.stringify(clean.details.flowUncovered)})`);
  assert.equal(clean.counts.flowOrphan, 0, `wired module cards are not orphans (got ${JSON.stringify(clean.details.flowOrphan)})`);
  assert.equal(clean.counts.flowLeak, 0, "a method-only figure carries no results leak");
  assert.equal(clean.pass, true, "a closed, wired flow passes the gate");

  const stray = qaOf(flow58("flow58-uncovered.sema", { flow: "Alpha -> Beta", evidence: "modules=Alpha|Beta|Gamma", body: `${alpha}\n${beta}\n${wireAB}\n${card("c_g", 320, 240, "Gamma", { size: 16 })}` }));
  assert.equal(stray.counts.flowUncovered, 1, `a declared module with no flow edge and no wire is reported (got ${stray.counts.flowUncovered})`);
  assert.equal(stray.details.flowUncovered[0].module, "Gamma", "the report names the uncovered module");
  assert.equal(stray.counts.flowOrphan, 0, "a small-label card is not a module-scale orphan");
  assert.equal(stray.pass, false, "an uncovered declared module must fail the gate");
  const strayWired = qaOf(flow58("flow58-uncovered-wired.sema", { flow: "Alpha -> Beta", evidence: "modules=Alpha|Beta|Gamma", body: `${alpha}\n${beta}\n${wireAB}\n${card("c_g", 320, 240, "Gamma", { size: 16 })}\n${wire(400, 140, 400, 240)}` }));
  assert.equal(strayWired.counts.flowUncovered, 0, `a declared module carried by a wire is covered even when the flow declaration omits it (got ${JSON.stringify(strayWired.details.flowUncovered)})`);
  assert.equal(strayWired.pass, true, "a wire-covered module passes the gate");
  const noEvidence = qaOf(flow58("flow58-no-evidence.sema", { flow: "Alpha -> Beta", body: `${alpha}\n${beta}\n${wireAB}\n${card("c_g", 320, 240, "Gamma", { size: 16 })}` }));
  assert.equal(noEvidence.counts.flowUncovered, 0, "without `# evidence: modules=` there is no module list to audit");

  const orphan = qaOf(flow58("flow58-orphan.sema", { flow: "Alpha -> Beta", body: `${alpha}\n${beta}\n${wireAB}\n${card("c_g", 320, 240, "Gamma")}` }));
  assert.equal(orphan.counts.flowOrphan, 1, `a module-scale card with no wire is an orphan (got ${orphan.counts.flowOrphan})`);
  assert.equal(orphan.details.flowOrphan[0].card, "Gamma", "the report names the orphan card");
  assert.equal(orphan.pass, false, "an orphan module card must fail the gate");
  const orphanWired = qaOf(flow58("flow58-orphan-wired.sema", { flow: "Alpha -> Beta", body: `${alpha}\n${beta}\n${wireAB}\n${card("c_g", 320, 240, "Gamma")}\n${wire(400, 140, 400, 240)}` }));
  assert.equal(orphanWired.counts.flowOrphan, 0, `a wired module card is not an orphan (got ${JSON.stringify(orphanWired.details.flowOrphan)})`);
  assert.equal(orphanWired.pass, true, "a wired card passes the gate");
  const panelBody = `rect x=24 y=24 w=752 h=552 rx=4 fill=#f5f9ff stroke=#cbd5e1 sw=1.2`;
  const panelIdle = qaOf(flow58("flow58-panel-idle.sema", { flow: "Alpha -> Beta", body: `${panelBody}\n${alpha}\n${beta}\n${wireAB}\n${card("c_g", 320, 300, "Gamma")}` }));
  assert.equal(panelIdle.counts.flowOrphan, 1, `a card in a stage panel that neither carries a wire nor joins the flow is an orphan (got ${JSON.stringify(panelIdle.details.flowOrphan)})`);
  const subCardBody = `${alpha}\n${beta}\n${wireAB}\nrect x=320 y=240 w=180 h=140 rx=6 fill=#eaf4ff stroke=#94a3b8 sw=1.2\ntext x=332 y=272 size=20 weight=700 color=#111827 text="Beta Stage"\nrect x=336 y=282 w=150 h=70 rx=4 fill=#f1f7ff stroke=#cbd5e1 sw=0.8\ntext x=348 y=320 size=20 weight=700 color=#111827 text="Inner Widget"`;
  const subCard = qaOf(flow58("flow58-subcard.sema", { flow: "Alpha -> Beta", body: subCardBody }));
  assert.equal(subCard.counts.flowOrphan, 0, `a sub-card of a declared module belongs to that module (got ${JSON.stringify(subCard.details.flowOrphan)})`);
  assert.equal(subCard.pass, true, "a sub-card of a declared module passes the gate");

  const barsBlock = (caption) => `rect id=c_res x=480 y=300 w=240 h=200 rx=6 fill=#ffffff stroke=#94a3b8 sw=0.8
text x=500 y=336 size=20 weight=700 color=#111827 text="${caption}"
bars x=500 y=360 w=200 h=120 values="0.9,0.4,0.2" labels="A,B,C"`;
  const leakBody = `${alpha}\n${beta}\n${wireAB}\n${barsBlock("Key Results")}\npath d="M 400 140 L 400 250 L 600 250 L 600 300" arrow=end stroke=#334155 sw=1.6`;
  const leak = qaOf(flow58("flow58-leak.sema", { flow: "Alpha -> Beta", body: leakBody }));
  assert.equal(leak.counts.flowLeak, 1, `an arrow feeding a results chart from the method is a leak (got ${leak.counts.flowLeak})`);
  assert.equal(leak.details.flowLeak[0].glyph, "bars", "the report names the data glyph");
  assert.equal(leak.pass, false, "a results leak must fail the gate");
  const neutral = qaOf(flow58("flow58-neutral.sema", { flow: "Alpha -> Beta", body: `${alpha}\n${beta}\n${wireAB}\n${barsBlock("Role Posterior")}\npath d="M 400 140 L 400 250 L 600 250 L 600 300" arrow=end stroke=#334155 sw=1.6` }));
  assert.equal(neutral.counts.flowLeak, 0, `a neutral data panel is not a results leak (got ${JSON.stringify(neutral.details.flowLeak)})`);
  assert.equal(neutral.pass, true, "a neutral data panel passes the gate");
  const exempt = qaOf(flow58("flow58-exempt.sema", { body: `${alpha}\n${beta}\n${wireAB}\n${barsBlock("Key Results")}\npath d="M 400 140 L 400 250 L 600 250 L 600 300" arrow=end stroke=#334155 sw=1.6\n${card("c_g", 320, 240, "Gamma")}` }));
  assert.equal(exempt.counts.flowUncovered + exempt.counts.flowOrphan + exempt.counts.flowLeak, 0, "a figure without `# flow:` stays exempt from the closure gate");
  assert.equal(exempt.pass, true, "a figure without `# flow:` keeps the old contract");

  for (const name of ["r58_omniplex", "r58_flowtether", "r58_tcal", "r57_dchord", "r57_supermem", "r57_twinrecon"]) {
    const res = qaOf(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
    assert.equal(res.counts.flowUncovered + res.counts.flowOrphan + res.counts.flowLeak, 0, `${name} must close its declared flow with no orphan card or results leak: ${JSON.stringify({ u: res.details.flowUncovered, o: res.details.flowOrphan, l: res.details.flowLeak })}`);
    assert.equal(res.pass, true, `${name} must pass the QA gate: ${JSON.stringify(res.details)}`);
  }
  for (const name of ["r56_purge", "r55_decodlm", "r50_lookback", "r41_versa"]) {
    const res = qaOf(path.join(root, "docs", "validation", "challenge", `${name}.sema`));
    assert.equal(res.counts.flowUncovered + res.counts.flowOrphan + res.counts.flowLeak, 0, `${name} stays exempt from the flow closure gate`);
    assert.equal(res.pass, true, `${name} must keep passing the QA gate: ${JSON.stringify(res.details)}`);
  }
}
// round 57 (asset tier): high-resolution crops of a paper's original figure are sedimented into the
// asset library (`provider: paper-crop`) with full provenance, so later figures reuse them on demand.
{
  const ab = await import(pathToFileURL(path.join(root, "bin", "asset-backfill.mjs")).href);
  const sp = await import(pathToFileURL(path.join(root, "bin", "scenepick.mjs")).href);
  const manifest = ab.readManifest(path.join(root, "assets", "cache", "manifest.json"));
  const crops = manifest.entries.filter((e) => e.provider === "paper-crop");
  assert.ok(crops.length >= 9, `the library must ship the round 57 crops (got ${crops.length})`);
  for (const e of crops) {
    assert.equal(e.is_crop, true, `${e.id} must be flagged is_crop`);
    assert.equal(e.is_synthetic, false, `${e.id} is a crop of the paper's own figure, not a synthetic render`);
    assert.ok(e.license && e.credit && e.tags && e.tags.length >= 1, `${e.id} must carry license, credit and tags`);
    assert.ok(/arxiv\.org\/abs\/\d{4}\.\d{4,5}/.test(String(e.source_url)), `${e.id} must point at the paper: ${e.source_url}`);
    const c = e.crop || {};
    assert.ok(Array.isArray(c.box) && c.box.length === 4 && c.box.every((v) => Number.isInteger(v) && v >= 0), `${e.id} must record the crop box as [x,y,w,h]`);
    assert.ok(c.box[2] === e.width && c.box[3] === e.height, `${e.id} crop box size must equal the stored image size (no resampling)`);
    assert.ok(/^[0-9a-f]{64}$/.test(String(c.source_sha256)), `${e.id} must record the source figure sha256`);
    assert.ok(c.source_width >= c.box[0] + c.box[2] && c.source_height >= c.box[1] + c.box[3], `${e.id} crop box must sit inside the source figure`);
    assert.ok(!(c.scale > 1), `${e.id} crop must never be upscaled (scale ${c.scale})`);
    const file = path.join(root, e.file);
    assert.ok(fs.existsSync(file), `${e.id} cache file must exist: ${e.file}`);
    const buf = fs.readFileSync(file);
    assert.equal(ab.sha256Hex(buf), e.sha256, `${e.id} sha256 must match the stored file`);
    const nat = ab.naturalSizeOfBuffer(buf, "image/png");
    assert.ok(nat && nat.w === e.width && nat.h === e.height, `${e.id} image size must match the manifest (${nat && nat.w}x${nat && nat.h} vs ${e.width}x${e.height})`);
  }
  // the photo crops are scene-library candidates (searchable on demand), the icon crops are not photos
  const ids = new Set(crops.map((e) => e.id));
  for (const id of ["r57_twin_inputs", "r57_twin_pointmaps", "r57_twin_fused", "r57_supermem_mod_text", "r57_supermem_mod_image", "r57_supermem_mod_audio", "r57_supermem_mod_video", "r57_supermem_frozen_llm", "r57_dchord_dse"]) {
    assert.ok(ids.has(id), `missing round 57 crop ${id}`);
  }
  const hits = sp.searchScenes(manifest, "multi-view object views", 3);
  assert.equal(hits[0] && hits[0].id, "r57_twin_inputs", `a query for multi-view object views must surface the cropped input views (got ${hits.map((h) => h.id).join(", ")})`);
  assert.equal(hits[0].fit.coverage, 1, "the crop's tags must cover the query tightly");
  const listed = sp.sceneEntries(manifest).map((e) => e.id);
  assert.ok(listed.includes("r57_twin_inputs") && !listed.includes("r57_supermem_mod_text"), "photo crops belong to the scene library, icon crops do not");
  // the crop tool ships with the repo
  assert.ok(fs.existsSync(path.join(root, "scripts", "asset_crop.py")), "scripts/asset_crop.py must ship with the repo");
}
console.log("tooling tests OK");
