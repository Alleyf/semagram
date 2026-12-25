// L1 geometry regression: the computed layout checks must pass good figures and fail real defects.
// Pure analysis is tested directly; the CLI is exercised on a DSL fixture and a Scene fixture.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { analyzeGeometry, contrastRatio, parseColor, simulateCvd, deltaE, segmentIntersection, polygonIntersectionArea } from "../src/core/geometry.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bin = path.join(root, "bin", "geometry.mjs");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-geometry-"));
const run = args => {
  const r = spawnSync(process.execPath, [bin, ...args], { cwd: root, encoding: "utf8", timeout: 120000 });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
};
const write = (name, body) => { const f = path.join(dir, name); fs.writeFileSync(f, body, "utf8"); return f; };

const shape = (id, box, extra = {}) => ({ id, type: "rect", kind: "shape", box, fill: "#ffffff", stroke: "#111827", alpha: 1, ...extra });
const text = (id, box, extra = {}) => ({ id, type: "text", kind: "text", box, fill: "#111827", fontSize: 12, fontWeight: "normal", ...extra });
const base = { canvas: { width: 400, height: 200 } };

try {
  // 1) colour maths: WCAG contrast and colour-blind simulation
  assert.equal(contrastRatio(parseColor("#000000"), parseColor("#ffffff")), 21);
  assert.ok(Math.abs(contrastRatio(parseColor("#94a3b8"), parseColor("#ffffff")) - 2.56) < 0.02);
  assert.equal(parseColor("none"), null);
  assert.equal(parseColor("url(#g)"), null);
  assert.deepEqual(parseColor("#abc"), { r: 0xaa, g: 0xbb, b: 0xcc, a: 1 });
  // red and green differ for trichromats but not under deuteranopia
  const red = parseColor("#d92027"), green = parseColor("#1a9641");
  assert.ok(deltaE(red, green) > 40);
  assert.ok(deltaE(simulateCvd(red, "deuteranopia"), simulateCvd(green, "deuteranopia")) < 25);
  assert.ok(deltaE(simulateCvd(parseColor("#2563eb"), "deuteranopia"), simulateCvd(parseColor("#f59e0b"), "deuteranopia")) > 25);

  // 2) segments and convex polygons
  assert.deepEqual(segmentIntersection([0, 0], [10, 10], [0, 10], [10, 0]), [5, 5]);
  assert.equal(segmentIntersection([0, 0], [1, 0], [2, 0], [3, 0]), null);
  // two faces of a slab share an edge but not area
  assert.equal(polygonIntersectionArea([[0, 9], [12, 0], [86, 0], [74, 9]], [[74, 9], [86, 0], [86, 46], [74, 55]]), 0);

  // 3) overlaps: real collision flagged; containment, stack and translucency are layering
  const collide = analyzeGeometry({ ...base, atoms: [shape("a", [10, 10, 110, 60]), shape("b", [60, 30, 160, 90])] });
  assert.equal(collide.overlap.count, 1);
  assert.equal(collide.pass, false);
  assert.equal(collide.overlap.pairs[0].area, 1500, "overlap diagnostics must report the measured area");
  assert.equal(collide.overlap.pairs[0].fraction, 0.3, "overlap diagnostics must report the measured fraction");
  const contained = analyzeGeometry({ ...base, atoms: [shape("panel", [0, 0, 400, 200]), shape("card", [20, 20, 120, 70])] });
  assert.equal(contained.overlap.count, 0);
  const stacked = analyzeGeometry({ ...base, atoms: [shape("s1", [10, 10, 90, 60]), shape("s2", [15, 15, 95, 65]), shape("s3", [20, 20, 100, 70])] });
  assert.equal(stacked.overlap.count, 0);
  const overlay = analyzeGeometry({ ...base, atoms: [shape("a", [10, 10, 110, 60], { alpha: 0.6 }), shape("b", [60, 30, 160, 90])] });
  assert.equal(overlay.overlap.count, 0);
  // a badge without text on a card is layering; a labelled card inside another labelled card collides
  const badge = analyzeGeometry({ ...base, atoms: [shape("card", [10, 10, 110, 60]), shape("badge", [90, 2, 110, 22])] });
  assert.equal(badge.overlap.count, 0);

  // 4) edge crossings
  const cross = analyzeGeometry({ ...base, atoms: [], edges: [{ id: "a", points: [[0, 0], [100, 100]] }, { id: "b", points: [[0, 100], [100, 0]] }] });
  assert.equal(cross.crossings.count, 1);
  assert.deepEqual(cross.crossings.pairs[0].at, [50, 50]);
  const apart = analyzeGeometry({ ...base, atoms: [], edges: [{ id: "a", points: [[0, 0], [100, 0]] }, { id: "b", points: [[0, 50], [100, 50]] }] });
  assert.equal(apart.crossings.count, 0);

  // 5) edge label occlusion: over text or another label fails; over a panel is readable
  const label = (text, box) => ({ text, box });
  const labelOverText = analyzeGeometry({ ...base, atoms: [text("t", [40, 40, 120, 56])], edges: [{ id: "e", points: [[0, 48], [200, 48]], label: label("x", [50, 40, 90, 56]) }] });
  assert.equal(labelOverText.labels.occluded, 1);
  assert.equal(labelOverText.pass, false);
  const labelOverPanel = analyzeGeometry({ ...base, atoms: [shape("panel", [0, 0, 200, 100])], edges: [{ id: "e", points: [[0, 48], [200, 48]], label: label("x", [50, 40, 90, 56]) }] });
  assert.equal(labelOverPanel.labels.occluded, 0);
  const labelPair = analyzeGeometry({ ...base, atoms: [], edges: [{ id: "e1", points: [[0, 0], [100, 0]], label: label("a", [30, 10, 70, 26]) }, { id: "e2", points: [[0, 100], [100, 100]], label: label("b", [35, 15, 75, 31]) }] });
  assert.equal(labelPair.labels.occluded, 2);

  // 6) contrast: normal and large text thresholds; background is the topmost shape behind the text
  const faint = analyzeGeometry({ ...base, atoms: [text("t", [10, 10, 90, 26], { fill: "#94a3b8" })] });
  assert.equal(faint.contrast.violations.length, 1);
  assert.equal(faint.pass, false);
  const large = analyzeGeometry({ ...base, atoms: [text("t", [10, 10, 190, 46], { fill: "#94a3b8", fontSize: 23, fontWeight: "bold" })] });
  assert.equal(large.contrast.violations.length, 1); // 2.56 still below the 3.0 large-text floor
  const okLarge = analyzeGeometry({ ...base, atoms: [text("t", [10, 10, 190, 46], { fill: "#767676", fontSize: 23, fontWeight: "bold" })] });
  assert.equal(okLarge.contrast.violations.length, 0);
  const onPanel = analyzeGeometry({ ...base, atoms: [shape("panel", [0, 0, 200, 100], { fill: "#111827" }), text("t", [10, 10, 90, 26], { fill: "#ffffff" })] });
  assert.equal(onPanel.contrast.violations.length, 0);
  // a math run's box is estimated from its LaTeX source and can overhang the panel that holds it
  const wideMath = analyzeGeometry({ ...base, atoms: [shape("panel", [40, 0, 160, 100], { fill: "#1d4ed8" }), { ...text("m", [0, 10, 200, 30], { fill: "#ffffff" }), kind: "math", type: "math" }] });
  assert.equal(wideMath.contrast.violations.length, 0);
  const offPanel = analyzeGeometry({ ...base, atoms: [shape("panel", [0, 0, 60, 100], { fill: "#1d4ed8" }), { ...text("m", [70, 10, 200, 30], { fill: "#ffffff" }), kind: "math", type: "math" }] });
  assert.equal(offPanel.contrast.violations.length, 1);
  const transparent = analyzeGeometry({ ...base, background: "none", atoms: [text("t", [10, 10, 90, 26], { fill: "#ffffff" })] });
  assert.equal(transparent.contrast.skipped, "transparent canvas");
  assert.equal(transparent.contrast.violations.length, 0);
  // gradient fills are measured at their midpoint instead of falling back to the white canvas
  const gradDark = analyzeGeometry({ ...base, atoms: [shape("g", [0, 0, 200, 100], { fill: "#1d4ed8->#1e3a8a" }), text("t", [10, 10, 90, 26], { fill: "#ffffff" })] });
  assert.equal(gradDark.contrast.violations.length, 0, "white text on a dark gradient must pass");
  const gradLight = analyzeGeometry({ ...base, atoms: [shape("g", [0, 0, 200, 100], { fill: "#ffffff->#fef3c7" }), text("t", [10, 10, 90, 26], { fill: "#ffffff" })] });
  assert.equal(gradLight.contrast.violations.length, 1, "white text on a light gradient must fail");
  // rot=-90 text is measured at its anchor, not the unrotated estimate box
  const rotated = analyzeGeometry({ ...base, atoms: [
    shape("panel", [60, 40, 140, 160], { fill: "#1d4ed8" }),
    { ...text("r", [136, 88, 186, 103], { fill: "#ffffff" }), anchor: [136, 100], rot: -90 },
  ] });
  assert.equal(rotated.contrast.violations.length, 0, "rotated text on a panel must be read against the panel at its anchor");
  assert.equal(rotated.alignment.withinTolerance, 1, "rotated text alignment must use its anchor");

  // 7) hierarchy, whitespace, palette and colour-blind checks
  const scale = analyzeGeometry({ ...base, atoms: [text("t", [10, 10, 90, 34], { fontSize: 24 }), text("b", [10, 60, 90, 76], { fontSize: 12 })] });
  assert.equal(scale.hierarchy.monotone, true);
  const flat = analyzeGeometry({ ...base, atoms: [text("t", [10, 10, 90, 34], { fontSize: 12 }), text("b", [10, 60, 90, 76], { fontSize: 11.5 })] });
  assert.equal(flat.hierarchy.monotone, false);
  const filled = analyzeGeometry({ ...base, atoms: [shape("a", [0, 0, 200, 100], { fill: "#eef2ff" })] });
  assert.ok(Math.abs(filled.whitespace.coverage - 0.25) < 0.01);
  const palette = analyzeGeometry({ ...base, atoms: [shape("a", [0, 0, 50, 50], { fill: "#f87171", stroke: "#4ade80" })] });
  assert.equal(palette.palette.chromatic, 2);
  const ink = analyzeGeometry({ ...base, atoms: [shape("a", [0, 0, 50, 50], { fill: "#f87171", stroke: "#1e293b" }), shape("b", [60, 0, 110, 50], { fill: "#334155" })] });
  assert.equal(ink.palette.chromatic, 1, "near-black ink strokes must not count as palette accents");
  const pastelText = analyzeGeometry({ ...base, atoms: [
    shape("panel", [0, 0, 200, 100], { fill: "#ffedd5" }),
    text("label", [10, 10, 90, 26], { fill: "#1d4ed8" }),
    { ...text("m", [10, 40, 90, 56], { fill: "#dc2626" }), kind: "math", type: "math" },
    shape("accent", [220, 0, 260, 40], { fill: "#f87171" }),
  ] });
  assert.equal(pastelText.palette.chromatic, 1, "text/math fills and pastel fills must not count as chromatic");
  assert.equal(palette.colorblind.deuteranopia.length, 1);
  assert.equal(palette.advisories.colorblind, false);
  assert.equal(palette.pass, true, "palette and colour-blind checks are advisory, not fatal");

  // 7b) alignment uses layout anchors for circles and text, not estimated box edges
  const anchored = analyzeGeometry({ ...base, atoms: [
    { id: "c1", type: "circle", kind: "shape", box: [97, 97, 103, 103], anchor: [100, 100], fill: "#1d4ed8", stroke: "#111827", alpha: 1 },
    { id: "c2", type: "circle", kind: "shape", box: [97, 145, 103, 151], anchor: [100, 148], fill: "#1d4ed8", stroke: "#111827", alpha: 1 },
    { id: "t1", type: "text", kind: "text", box: [10, 10, 47, 26], anchor: [20, 20], fill: "#111827", fontSize: 12, fontWeight: "normal" },
    { id: "t2", type: "text", kind: "text", box: [10, 60, 47, 76], anchor: [20, 60], fill: "#111827", fontSize: 12, fontWeight: "normal" },
  ] });
  assert.equal(anchored.alignment.withinTolerance, 1, "circle/text anchors on the 4px grid must hit 100%");
  assert.ok(anchored.alignment.sharedEdgeFraction >= 0.5, `anchors sharing x/y lines must count as shared (got ${anchored.alignment.sharedEdgeFraction})`);

  // 8) CLI end to end: clean DSL passes, defects fail, --check exits non-zero
  const clean = write("clean.sema", 'canvas w=400 h=200 bg=#ffffff\nrect x=20 y=20 w=120 h=44 rx=6 fill=#eef2ff stroke=#334155\nrect x=220 y=20 w=120 h=44 rx=6 fill=#eef2ff stroke=#334155\ntext x=40 y=40 size=12 color=#1e293b text="Alpha"\ntext x=240 y=40 size=12 color=#1e293b text="Beta"\n');
  const cleanRun = run([clean, "--json"]);
  assert.equal(cleanRun.status, 0);
  const cleanReport = JSON.parse(cleanRun.stdout);
  assert.equal(cleanReport.kind, "semagram-geometry/1");
  assert.equal(cleanReport.pass, true);
  assert.equal(cleanReport.counts.edges, 0);
  assert.equal(cleanReport.overlap.count, 0);

  const broken = write("broken.sema", 'canvas w=400 h=200 bg=#ffffff\nrect id="a" x=20 y=20 w=120 h=44 rx=6 fill=#eef2ff stroke=#334155\ntext x=40 y=40 size=12 color=#1e293b text="Alpha"\nrect id="b" x=80 y=30 w=120 h=44 rx=6 fill=#fef2f2 stroke=#334155\ntext x=100 y=50 size=12 color=#1e293b text="Beta"\ntext x=240 y=150 size=10 color=#cbd5e1 text="faint"\n');
  const brokenRun = run([broken, "--json", "--check"]);
  assert.equal(brokenRun.status, 1);
  const brokenReport = JSON.parse(brokenRun.stdout);
  assert.equal(brokenReport.overlap.count, 1);
  assert.ok(brokenReport.contrast.violations.length >= 1);
  assert.equal(brokenReport.checks.overlap, false);
  assert.equal(brokenReport.pass, false);
  const allow = run([broken]);
  assert.equal(allow.status, 0, "report-only mode exits zero without --check");

  // 8b) tokens expand into one chip + one text atom per item, so overlap/contrast/alignment cover them
  const tokensFile = write("tokens.sema", 'canvas w=400 h=160 bg=#ffffff\ntokens x=40 y=40 items="[CLS],the,cat,[SEP]" w=40 h=24 gap=4 colors="#dbeafe,#ccfbf1" stroke=#1e293b sw=1.2 size=10.5 color=#111827\n');
  const tokensRun = run([tokensFile, "--json"]);
  assert.equal(tokensRun.status, 0, tokensRun.stderr);
  const tokensReport = JSON.parse(tokensRun.stdout);
  assert.equal(tokensReport.counts.atoms, 8, "4 token chips + 4 token labels");
  assert.equal(tokensReport.counts.text, 4, "token labels must be checked as text");
  assert.equal(tokensReport.contrast.checked, 4, "token labels must be checked for contrast");
  assert.equal(tokensReport.overlap.count, 0);
  assert.equal(tokensReport.alignment.withinTolerance, 1, "token chips and anchors sit on the 4px grid");
  const tokensLow = write("tokens_low.sema", 'canvas w=400 h=160 bg=#ffffff\ntokens x=40 y=40 items="a,b" w=40 h=24 gap=4 fill=#dbeafe stroke=#1e293b sw=1.2 size=10.5 color=#cbd5e1\n');
  const tokensLowRun = run([tokensLow, "--json"]);
  assert.equal(tokensLowRun.status, 0, tokensLowRun.stderr);
  const tokensLowReport = JSON.parse(tokensLowRun.stdout);
  assert.ok(tokensLowReport.contrast.violations.length >= 2, "low-contrast token labels must be reported");

  // 8c) CLI alignment: circle cx/cy and text x/y anchors on the grid pass even when the circle radius is 3
  const anchorFile = write("anchor.sema", 'canvas w=400 h=200 bg=#ffffff\ncircle cx=100 cy=100 r=3 fill=#1d4ed8 stroke=#111827\ntext x=20 y=20 size=12 color=#111827 text="A"\n');
  const anchorRun = run([anchorFile, "--json"]);
  assert.equal(anchorRun.status, 0, anchorRun.stderr);
  const anchorReport = JSON.parse(anchorRun.stdout);
  assert.equal(anchorReport.alignment.withinTolerance, 1, "circle cx/cy and text x/y anchors on the grid must pass alignment");

  // 8d) CLI: rotated text uses its anchor for contrast/alignment; gradient fills resolve their midpoint
  const rotFile = write("rot.sema", 'canvas w=400 h=200 bg=#ffffff\nrect id=p x=60 y=40 w=80 h=120 fill=#1d4ed8 stroke=#111827\ntext id=r x=136 y=100 size=12 color=#ffffff rot=-90 text="Rotated label"\nrect id=g x=220 y=40 w=120 h=80 fill=#1d4ed8->#1e3a8a stroke=#111827\ntext id=gt x=240 y=72 size=12 color=#ffffff text="Gradient"\n');
  const rotRun = run([rotFile, "--json"]);
  assert.equal(rotRun.status, 0, rotRun.stderr);
  const rotReport = JSON.parse(rotRun.stdout);
  assert.equal(rotReport.contrast.violations.length, 0, "rotated text and gradient fills must resolve their background");
  assert.equal(rotReport.alignment.withinTolerance, 1, "rotated text must align by its anchor");

  // 8e) CLI: tokens item_colors= colours each chip and feeds the palette check
  const tokensItem = write("tokens_item.sema", 'canvas w=400 h=160 bg=#ffffff\ntokens x=40 y=40 items="a,b,c" w=40 h=24 gap=4 item_colors="#f87171,#4ade80,#60a5fa" stroke=#1e293b sw=1.2 size=10.5 color=#111827\n');
  const tokensItemRun = run([tokensItem, "--json"]);
  assert.equal(tokensItemRun.status, 0, tokensItemRun.stderr);
  const tokensItemReport = JSON.parse(tokensItemRun.stdout);
  assert.equal(tokensItemReport.counts.atoms, 6, "3 token chips + 3 token labels");
  assert.equal(tokensItemReport.palette.chromatic, 3, "tokens item_colors= must feed three chromatic chip colours");

  // 9) CLI on a Scene figure: the audit path is the same one layers uses
  const sceneFile = write("scene.scene.json", JSON.stringify({
    version: 1, canvas: { width: 400, height: 200, background: "#ffffff" },
    nodes: [
      { type: "rect", id: "a", x: 20, y: 20, width: 120, height: 44, radius: 6, style: { fill: "#eef2ff", stroke: "#334155" } },
      { type: "text", id: "la", x: 40, y: 46, text: "Alpha", style: { fontSize: 12, fill: "#1e293b" } },
      { type: "rect", id: "b", x: 80, y: 30, width: 120, height: 44, radius: 6, style: { fill: "#fef2f2", stroke: "#334155" } },
      { type: "text", id: "lb", x: 100, y: 56, text: "Beta", style: { fontSize: 12, fill: "#1e293b" } },
    ],
    edges: [{ id: "e1", from: { node: "a" }, to: { node: "b" }, route: "straight" }],
  }));
  const sceneRun = run([sceneFile, "--json"]);
  assert.equal(sceneRun.status, 0);
  const sceneReport = JSON.parse(sceneRun.stdout);
  assert.equal(sceneReport.overlap.count, 1);
  assert.equal(sceneReport.counts.edges, 1);
  assert.equal(sceneReport.pass, false);

  // 10) the committed report is reproducible: run --all into a temp dir and compare shape
  const outDir = path.join(dir, "all");
  const all = run(["--all", "--out", outDir]);
  assert.equal(all.status, 0);
  const report = JSON.parse(fs.readFileSync(path.join(outDir, "report.json"), "utf8"));
  assert.equal(report.kind, "semagram-geometry/1");
  assert.ok(report.examples >= 40);
  assert.ok(report.measured >= 40);
  assert.equal(report.cases.length, report.examples);
  const logo = report.cases.find(c => c.input === "examples/semagram_logo.sema");
  assert.equal(logo.pass, true, "the brand lockup passes the hard checks");
  assert.equal(logo.contrast.skipped, "transparent canvas");
  assert.ok(report.failures.every(f => Array.isArray(f.failed) && f.failed.length));
  console.log("geometry report OK: overlap/crossing/label/contrast/hierarchy/palette/colour-blind checks and CLI");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
