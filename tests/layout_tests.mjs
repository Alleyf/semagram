// Layout discipline: the palette/hierarchy/alignment metrics, and the generators that satisfy them
// by construction (type scale, CVD-safe tones, 4px grid, grouped repeats).
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseColor, isChromatic, hueFamily, simulateCvd, deltaE } from "../src/core/contrast.mjs";
import { analyzeGeometry } from "../src/core/geometry.mjs";
import { compileMechanism } from "../src/core/mechanism.mjs";
import { compileDesign } from "../src/core/design.mjs";
import { compileScene } from "../src/core/scene.mjs";
import { loadEngine } from "../bin/semagram.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-layout-"));
const geometry = (file) => {
  const r = spawnSync(process.execPath, [path.join(root, "bin", "geometry.mjs"), file, "--json"], { cwd: root, encoding: "utf8", timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
const shape = (id, box, extra = {}) => ({ id, type: "rect", kind: "shape", box, fill: "#ffffff", stroke: "#111827", alpha: 1, ...extra });
const text = (id, box, extra = {}) => ({ id, type: "text", kind: "text", box, fill: "#111827", fontSize: 12, fontWeight: "normal", ...extra });
const base = { canvas: { width: 400, height: 200 } };

try {
  // 1) chroma: slate inks and paper tints are neutral, accents are chromatic
  assert.equal(isChromatic(parseColor("#334155")), false, "slate body ink is neutral");
  assert.equal(isChromatic(parseColor("#64748b")), false, "slate muted ink is neutral");
  assert.equal(isChromatic(parseColor("#eff6ff")), false, "paper tint is neutral");
  assert.equal(isChromatic(parseColor("#dbeafe")), false, "blue tint is neutral");
  assert.equal(isChromatic(parseColor("#2563eb")), true);
  assert.equal(isChromatic(parseColor("#16a34a")), true);
  assert.equal(isChromatic(parseColor("#6b21a8")), true);

  // 2) hue families: shades of one hue share a family
  assert.equal(hueFamily(parseColor("#2563eb")), "blue");
  assert.equal(hueFamily(parseColor("#1e3a8a")), "blue");
  assert.equal(hueFamily(parseColor("#6b21a8")), "purple");
  assert.equal(hueFamily(parseColor("#f59e0b")), "orange");
  assert.equal(hueFamily(parseColor("#16a34a")), "green");
  assert.equal(hueFamily(parseColor("#dc2626")), "red");
  assert.equal(hueFamily(parseColor("#0891b2")), "cyan");
  assert.equal(hueFamily(parseColor("#808080")), null, "a pure grey has no hue");

  // 3) palette counts hue families, not hex values
  const oneHue = analyzeGeometry({ ...base, atoms: [
    shape("a", [10, 10, 110, 60], { fill: "#eff6ff", stroke: "#2563eb" }),
    shape("b", [130, 10, 230, 60], { fill: "#dbeafe", stroke: "#1e3a8a" }),
  ] });
  assert.equal(oneHue.palette.hues, 1);
  assert.equal(oneHue.palette.chromatic, 2, "two chromatic hexes in one family");
  assert.equal(oneHue.advisories.palette, true);
  const twoHues = analyzeGeometry({ ...base, atoms: [
    shape("a", [10, 10, 110, 60], { fill: "#eff6ff", stroke: "#2563eb" }),
    shape("b", [130, 10, 230, 60], { fill: "#faf5ff", stroke: "#6b21a8" }),
  ] });
  assert.equal(twoHues.palette.hues, 2);

  // 4) colour-blind safety compares hue families: shades of one hue are exempt, distinct hues are not
  const shades = analyzeGeometry({ ...base, atoms: [
    shape("a", [10, 10, 110, 60], { fill: "#16a34a", stroke: "#16a34a" }),
    shape("b", [130, 10, 230, 60], { fill: "#2fb460", stroke: "#2fb460" }),
  ] });
  assert.equal(shades.colorblind.deuteranopia.length, 0, "two greens are one semantic colour");
  const collapse = analyzeGeometry({ ...base, atoms: [
    shape("a", [10, 10, 110, 60], { fill: "#2563eb", stroke: "#2563eb" }),
    shape("b", [130, 10, 230, 60], { fill: "#7c3aed", stroke: "#7c3aed" }),
  ] });
  assert.equal(collapse.colorblind.deuteranopia.length, 1, "blue and violet collapse under deuteranopia");
  assert.equal(collapse.advisories.colorblind, false);
  const safe = analyzeGeometry({ ...base, atoms: [
    shape("a", [10, 10, 110, 60], { fill: "#2563eb", stroke: "#2563eb" }),
    shape("b", [130, 10, 230, 60], { fill: "#6b21a8", stroke: "#6b21a8" }),
  ] });
  assert.equal(safe.colorblind.deuteranopia.length, 0, "the deeper purple stays distinct from blue");
  assert.equal(safe.advisories.colorblind, true);

  // 5) alignment measures shape edges; text boxes sized by font metrics are left out
  const aligned = analyzeGeometry({ ...base, atoms: [
    shape("a", [20, 20, 120, 60]), shape("b", [20, 80, 120, 120]),
    text("t", [27.3, 31.7, 91.9, 47.1]),
  ] });
  assert.equal(aligned.alignment.withinTolerance, 1);
  assert.equal(aligned.advisories.alignment, true);
  const offGrid = analyzeGeometry({ ...base, atoms: [shape("a", [21, 21, 121, 61])] });
  assert.equal(offGrid.alignment.withinTolerance, 0);

  // 6) mechanism generator: one type scale, 4px grid, CVD-safe tones, grouped repeats
  const spec = {
    version: 1,
    title: "Layout probe",
    panels: [
      { id: "a", title: "Synthesis", tone: "blue", blocks: [
        { type: "tokens", items: ["alpha", "beta", "gamma", "delta", "epsilon", "zeta"], note: "six chips wrap into rows" },
        { type: "heatmap", rows: 3, cols: 4, showValues: true, rowLabels: ["r1", "r2", "r3"], colLabels: ["c1", "c2", "c3", "c4"] },
      ] },
      { id: "b", title: "Planning", tone: "purple", blocks: [
        { type: "chain", items: [{ label: "observe", sub: "state" }, { label: "reflect", sub: "memory" }, { label: "act", sub: "policy" }] },
        { type: "merge", inputs: [{ label: "prior", sub: "task" }, { label: "evidence", sub: "state" }], out: { label: "action", sub: "next" } },
        { type: "bars", categories: ["a", "b", "c"], series: [{ name: "ours", values: [0.8, 0.6, 0.9] }, { name: "base", values: [0.5, 0.4, 0.6] }] },
      ] },
      { id: "c", title: "Verification", tone: "green", blocks: [
        { type: "curve", series: [{ name: "ours", values: [0.2, 0.4, 0.6, 0.8, 0.9] }, { name: "base", values: [0.1, 0.2, 0.3, 0.4, 0.5] }], xLabels: ["0", "50", "100"], marker: { series: 0, index: 4, label: "+26%" } },
        { type: "layers", items: [{ label: "layer one", tag: "L1", sub: "note" }, { label: "layer two", tag: "L2", sub: "note" }] },
        { type: "graph", nodes: ["a", "b", "c"], edges: [["a", "b"], ["b", "c"]] },
      ] },
    ],
    legend: [{ tone: "blue", label: "ours" }, { tone: "purple", label: "prior" }],
    footer: "generated by the layout probe",
  };
  const mech = compileMechanism(spec);
  const mechFile = path.join(dir, "probe.sema");
  fs.writeFileSync(mechFile, mech.dsl, "utf8");
  const report = geometry(mechFile);
  assert.equal(report.pass, true, "generated mechanism passes the hard checks");
  assert.equal(report.hierarchy.monotone, true, `type scale must be monotone: ${report.hierarchy.sizes.join(",")}`);
  assert.ok(report.hierarchy.distinct <= 6, "at most six type sizes");
  assert.ok(report.alignment.withinTolerance >= 0.5, `shape edges snap to the grid: ${report.alignment.withinTolerance}`);
  assert.ok(report.palette.hues <= 8, `palette stays within eight hue families: ${report.palette.hues}`);
  assert.equal(report.colorblind.protanopia.length + report.colorblind.deuteranopia.length, 0, "tone accents stay distinct under CVD");
  assert.equal(report.clean, true, `generated mechanism is clean: ${JSON.stringify(report.advisories)}`);
  assert.ok(/pptx_group="Rep_rect_/.test(mech.dsl), "repeated shapes are tagged as one editable group");

  // 7) the tone accents themselves are pairwise distinguishable under protanopia and deuteranopia
  const accents = ["#2563eb", "#f59e0b", "#16a34a", "#6b21a8", "#dc2626", "#ea580c", "#0891b2", "#475569"];
  for (let i = 0; i < accents.length; i++) {
    for (let j = i + 1; j < accents.length; j++) {
      for (const kind of ["protanopia", "deuteranopia"]) {
        const d = deltaE(simulateCvd(parseColor(accents[i]), kind), simulateCvd(parseColor(accents[j]), kind));
        assert.ok(d >= 10, `${accents[i]} vs ${accents[j]} under ${kind}: ΔE ${d.toFixed(1)}`);
      }
    }
  }

  // 8) design generator: grid-snapped modules, clean advisories
  const plan = JSON.parse(fs.readFileSync(path.join(root, "examples", "relation_induction.plan.json"), "utf8"));
  const scene = compileDesign(plan);
  const designFile = path.join(dir, "design.scene.json");
  fs.writeFileSync(designFile, JSON.stringify(scene), "utf8");
  const designGeo = geometry(designFile);
  assert.equal(designGeo.pass, true);
  assert.equal(designGeo.hierarchy.monotone, true);
  assert.equal(designGeo.alignment.withinTolerance, 1, "design modules snap to the 4px grid");
  assert.ok(designGeo.palette.hues <= 8);
  assert.equal(designGeo.clean, true, `generated design is clean: ${JSON.stringify(designGeo.advisories)}`);

  // 9) the committed geometry report reflects the discipline: generated examples are clean
  const committed = JSON.parse(fs.readFileSync(path.join(root, "docs", "validation", "geometry", "report.json"), "utf8"));
  for (const name of ["dual_memory_agent.sema", "wkm_mechanism.sema", "relation_induction.scene.json"]) {
    const c = committed.cases.find(x => x.input.endsWith(name));
    assert.equal(c.clean, true, `${name} must be clean in the committed report`);
  }
  console.log("layout OK: hue families, CVD-safe tones, type scale, 4px grid and grouped repeats");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
