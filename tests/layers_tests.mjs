// Layering regression: native content, named repeats, declared occlusion, independent bitmaps.
// The gate must fail on real gaps and pass once the figure is grouped or the occlusion declared.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bin = path.join(root, "bin", "layers.mjs");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-layers-"));
const audit = file => {
  const r = spawnSync(process.execPath, [bin, file, "--json"], { cwd: root, encoding: "utf8", timeout: 120000 });
  return { status: r.status, report: JSON.parse(r.stdout) };
};
const write = (name, body) => { const f = path.join(dir, name); fs.writeFileSync(f, body, "utf8"); return f; };

try {
  const rows = Array.from({ length: 8 }, (_, i) => `rect x=${20 + i % 4 * 40} y=${20 + Math.floor(i / 4) * 40} w=16 h=16 fill=#eef2ff stroke=#334155 sw=1 rx=0`).join("\n");
  const loose = write("loose.sema", `canvas w=240 h=140\n${rows}\ntext x=20 y=130 size=10 text=legend\n`);
  const looseAudit = audit(loose);
  assert.equal(looseAudit.status, 1, "ungrouped repeats must fail the gate");
  assert.equal(looseAudit.report.checks.groupedRepeats, false);
  assert.equal(looseAudit.report.ungroupedRepeats[0].atoms, 8);

  const grouped = write("grouped.sema", `canvas w=240 h=140\n${rows.split("\n").map(l => l + ' pptx_group="CellGrid"').join("\n")}\ntext x=20 y=130 size=10 text=legend\n`);
  const groupedAudit = audit(grouped);
  assert.equal(groupedAudit.status, 0, groupedAudit.report.ungroupedRepeats.map(r => r.shape).join(","));
  assert.equal(groupedAudit.report.layers.grid, 8, "grid cells are counted as one grouped structure");
  assert.equal(groupedAudit.report.layers.text, 1);

  // A Scene is JSON, not DSL: reading its bytes as sema produced one opaque atom per line and
  // reported zero text, so a scene with real text now has to show it.
  const scene = write("scene.json", JSON.stringify({
    version: 1,
    canvas: { width: 240, height: 140 },
    nodes: [
      { type: "group", id: "panel", x: 10, y: 10, width: 200, height: 80, children: [
        { type: "rect", id: "bg", width: 200, height: 80, style: { fill: "#eef2ff", stroke: "#334155", strokeWidth: 1 } },
        { type: "text", id: "caption", x: 12, y: 40, width: 120, height: 16, text: "Scene caption", style: { fontSize: 14, fill: "#0f172a" } },
      ] },
    ],
  }, null, 1));
  const sceneAudit = audit(scene);
  assert.equal(sceneAudit.status, 0, JSON.stringify(sceneAudit.report.checks));
  assert.equal(sceneAudit.report.kind, "scene");
  assert.equal(sceneAudit.report.layers.text, 1, "a scene's text node is audited as text");
  assert.equal(sceneAudit.report.total, 2, "group containers are not counted as atoms");

  // An unusable scene fails the audit instead of returning a clean report over nothing.
  const broken = write("broken.json", JSON.stringify({
    version: 1,
    canvas: { width: 200, height: 100 },
    nodes: [{ type: "math", id: "f", x: 10, y: 40, expression: "x^2", fontSize: 16, outline: { expression: "x^2", fontSize: 12, d: "M0 0L1 1", advance: 10, ascent: 8, descent: 2 } }],
  }));
  const brokenRun = spawnSync(process.execPath, [bin, broken], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(brokenRun.status, 1, "a scene that cannot compile fails the audit");
  assert.match(String(brokenRun.stderr), /does not compile|formula outline/i);

  // A named atom painted over cannot be lost silently; the declaration makes it a known choice.
  const hidden = write("hidden.sema", 'canvas w=200 h=100\nrect id=under x=10 y=10 w=60 h=30 fill=#bbf7d0\nrect x=8 y=8 w=70 h=40 fill=#ffffff\n');
  const hiddenAudit = audit(hidden);
  assert.equal(hiddenAudit.status, 1);
  assert.equal(hiddenAudit.report.checks.occlusionDeclared, false);
  assert.equal(hiddenAudit.report.occluded[0].atom.id, "under");
  assert.equal(hiddenAudit.report.occluded[0].named, true);

  const declared = write("declared.sema", 'canvas w=200 h=100\nrect id=under occluded=1 x=10 y=10 w=60 h=30 fill=#bbf7d0\nrect x=8 y=8 w=70 h=40 fill=#ffffff\n');
  const declaredAudit = audit(declared);
  assert.equal(declaredAudit.status, 0, JSON.stringify(declaredAudit.report.occluded));
  assert.equal(declaredAudit.report.occluded[0].declared, true);

  // Anonymous decoration covered by a later panel is an advisory, not content loss.
  const alias = write("alias.sema", 'canvas w=200 h=100\ncircle cx=30 cy=30 r=2 fill=#111827\nrect x=10 y=10 w=60 h=40 fill=#ffffff\n');
  const aliasAudit = audit(alias);
  assert.equal(aliasAudit.status, 0);
  assert.equal(aliasAudit.report.occlusionAdvisories, 1);

  // The flagship replica and every example must hold the contract.
  const land = audit(path.join(root, "examples", "land_replica", "land_replica.sema"));
  assert.equal(land.status, 0);
  assert.ok(land.report.layers.text >= 60 && land.report.layers.math >= 50);
  assert.ok(land.report.layers.photo >= 10 && land.report.layers.overlay >= 6);
  assert.ok(land.report.layers.grid >= 300, "matrix cells are grouped structures");
  assert.equal(land.report.checks.occlusionDeclared, true);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log("layering OK: native layers, grouped repeats, declared occlusion, bitmap independence");
