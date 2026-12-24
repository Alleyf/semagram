// Composition and routing: bus trunks, edge-label avoidance, and the design compiler's dynamic
// sizing, main/branch weights and panel/cluster grouping.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compileScene } from "../src/core/scene.mjs";
import { compileDesign } from "../src/core/design.mjs";
import { verifyDesignContract } from "../src/core/patch.mjs";
import { geometryOf } from "../bin/geometry.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-routing-"));
const measure = (file, scene) => {
  const target = path.join(dir, file);
  fs.writeFileSync(target, JSON.stringify(scene), "utf8");
  return geometryOf(target);
};
const em = (s, size) => Array.from(s).reduce((sum, c) => sum + size * (/^[ilI.,:;'!| ]$/.test(c) ? .34 : /^[MW@%]$/.test(c) ? 1 : /^[A-Z]$/.test(c) ? .78 : /^[a-z0-9]$/.test(c) ? .62 : 1.05), 0);
const rect = (id, x, y, w = 80, h = 40) => ({ type: "rect", id, x, y, width: w, height: h, obstacle: true, style: { fill: "#E7F0FA", stroke: "#7599BF" } });

try {
  // 1) bus routing: edges in one bus share a single trunk between the two sides
  const columns = [rect("s1", 40, 60), rect("s2", 40, 140), rect("s3", 40, 220), rect("t1", 420, 100), rect("t2", 420, 180), rect("t3", 420, 260)];
  const busEdges = [1, 2, 3].map(i => ({ id: "b" + i, from: { node: "s" + i, port: "right" }, to: { node: "t" + i, port: "left" }, route: "bus", bus: "trunk", label: "flow " + i }));
  const bus = compileScene({ version: 1, canvas: { width: 600, height: 400 }, nodes: columns, edges: busEdges }, { audit: true, vectorOnly: true });
  assert.equal(bus.diagnostics.length, 0);
  const trunkX = bus.edges[0].points[2][0];
  assert.ok(bus.edges.every(e => e.points.some(p => p[0] === trunkX)), "every bus edge runs on the shared trunk");
  assert.ok(bus.edges.every(e => e.points.some(p => p[0] === trunkX && p[1] === e.points[0][1]) && e.points.some(p => p[0] === trunkX && p[1] === e.points.at(-1)[1])), "the trunk is vertical between the two rows");
  assert.ok(bus.edges.every(e => e.label.x < trunkX), "labels sit on the branch, not on the shared trunk");
  // a blocked trunk falls back to independent obstacle-avoiding routes instead of failing
  const blocked = compileScene({ version: 1, canvas: { width: 600, height: 400 }, nodes: [...columns, rect("wall", 250, 40, 40, 300)], edges: busEdges }, { audit: true, vectorOnly: true });
  assert.equal(blocked.diagnostics.length, 0);
  assert.ok(blocked.edges.every(e => !e.points.some(p => p[0] === trunkX)), "a blocked trunk is not used");
  assert.ok(blocked.edges.every(e => e.points.every(p => p[0] < 250 || p[0] > 290 || p[1] < 40 || p[1] > 340)), "fallback routes avoid the wall");
  assert.ok(compileScene({ version: 1, canvas: { width: 600, height: 400 }, nodes: columns, edges: [{ id: "x", from: { node: "s1", port: "right" }, to: { node: "t1", port: "left" }, route: "bus" }] }).diagnostics.some(d => d.code === "ROUTE" && /bus id/.test(d.message)));
  assert.ok(compileScene({ version: 1, canvas: { width: 600, height: 400 }, nodes: columns, edges: [{ id: "x", from: { node: "s1", port: "right" }, to: { node: "t1", port: "left" }, route: "bus", bus: "bad id" }] }).diagnostics.some(d => d.code === "ROUTE"));

  // 2) edge labels: the midpoint stays the default, and only moves when it would cover text
  const clear = compileScene({ version: 1, canvas: { width: 600, height: 300 }, nodes: [rect("a", 40, 120), rect("b", 420, 120)], edges: [{ id: "e1", from: { node: "a", port: "right" }, to: { node: "b", port: "left" }, route: "straight", label: "edge label" }] }, { audit: true, vectorOnly: true });
  assert.equal(clear.edges[0].label.x, 270, "a clear midpoint is kept");
  const covered = compileScene({ version: 1, canvas: { width: 600, height: 300 }, nodes: [rect("a", 40, 120), rect("b", 420, 120), { type: "text", id: "note", x: 270, y: 130, text: "blocked spot", style: { fontSize: 14, align: "middle" } }], edges: [{ id: "e1", from: { node: "a", port: "right" }, to: { node: "b", port: "left" }, route: "straight", label: "edge label" }] }, { audit: true, vectorOnly: true });
  assert.notEqual(covered.edges[0].label.x, 270, "a label slides off covered text");
  const geo = measure("label.scene.json", { version: 1, canvas: { width: 600, height: 300 }, nodes: [rect("a", 40, 120), rect("b", 420, 120), { type: "text", id: "note", x: 270, y: 130, text: "blocked spot", style: { fontSize: 14, align: "middle" } }], edges: [{ id: "e1", from: { node: "a", port: "right" }, to: { node: "b", port: "left" }, route: "straight", label: "edge label" }] });
  assert.equal(geo.labels.occluded, 0, "the moved label is not occluded");
  // two labels that would land on the same spot do not stack on each other
  const pairScene = { version: 1, canvas: { width: 600, height: 400 }, nodes: [rect("a", 40, 120), rect("b", 420, 120), rect("c", 230, 20), rect("d", 230, 220)], edges: [{ id: "e1", from: { node: "a", port: "right" }, to: { node: "b", port: "left" }, route: "straight", label: "horizontal flow" }, { id: "e2", from: { node: "c", port: "bottom" }, to: { node: "d", port: "top" }, route: "straight", label: "vertical flow" }] };
  const pair = compileScene(pairScene, { audit: true, vectorOnly: true });
  assert.equal(pair.edges[0].label.x, 270, "the first label keeps the shared midpoint");
  assert.notEqual(pair.edges[1].label.y, pair.edges[0].label.y, "the second label slides off the first");
  assert.equal(measure("pair.scene.json", pairScene).labels.occluded, 0, "no label occludes another");
  const hinted = compileScene({ version: 1, canvas: { width: 600, height: 300 }, nodes: [rect("a", 40, 120), rect("b", 420, 120)], edges: [{ id: "e1", from: { node: "a", port: "right" }, to: { node: "b", port: "left" }, route: "straight", label: "near target", labelPosition: 0.9 }] }, { audit: true, vectorOnly: true });
  assert.ok(hinted.edges[0].label.x > 380, "labelPosition places the label along the route");
  assert.ok(compileScene({ version: 1, canvas: { width: 600, height: 300 }, nodes: [rect("a", 40, 120), rect("b", 420, 120)], edges: [{ id: "e1", from: { node: "a", port: "right" }, to: { node: "b", port: "left" }, label: "x", labelPosition: 2 }] }).diagnostics.some(d => d.code === "ROUTE" && /label position/.test(d.message)));

  // 3) design compiler: column width follows the longest label, within the canvas budget
  const plan = JSON.parse(fs.readFileSync(path.join(root, "examples", "relation_induction.plan.json"), "utf8"));
  const scene = compileDesign(plan);
  assert.deepEqual(compileDesign(plan), scene, "design compilation is deterministic");
  assert.deepEqual(verifyDesignContract(scene), { modules: 6, flows: 5 });
  const widths = scene.nodes.filter(n => n.id?.startsWith("m_")).map(n => n.width);
  assert.ok(widths.every(w => w >= 140 && w <= 200 && w % 4 === 0), `columns stay on the grid: ${widths}`);
  assert.ok(new Set(widths).size > 1, "columns are sized by their content, not one fixed width");
  const shortPlan = { version: 1, modules: [{ id: "a", label: "In", role: "input" }, { id: "b", label: "Out", role: "output" }], flows: [{ from: "a", to: "b" }] };
  assert.ok(compileDesign(shortPlan).nodes.filter(n => n.id?.startsWith("m_")).every(n => n.width === 140), "short labels get the minimum column");
  const longPlan = structuredClone(shortPlan); longPlan.modules[0].label = "A considerably longer module label that has to wrap";
  const longScene = compileDesign(longPlan);
  assert.equal(longScene.nodes.find(n => n.id === "m_a").width, 200, "long labels widen the column up to the cap");
  assert.equal(longScene.nodes.find(n => n.id === "m_b").width, 140, "a short label keeps its own column narrow");
  assert.equal(measure("design.scene.json", scene).clean, true, "the generated design is clean");

  // 4) main/branch weights: the longest input-to-output chain is the main line
  const flows = scene.edges.map(e => e.style.strokeWidth);
  assert.deepEqual(flows, [2, 1.25, 2, 1.25, 2], "main path is heavier than branches");
  const weighted = structuredClone(plan); weighted.flows[1].weight = "main"; weighted.flows[0].weight = 3;
  assert.deepEqual(compileDesign(weighted).edges.map(e => e.style.strokeWidth), [3, 2, 2, 1.25, 2], "explicit weights override the derived stroke");
  const badWeight = structuredClone(plan); badWeight.flows[0].weight = 9;
  assert.throws(() => compileDesign(badWeight), /flow weight/i);

  // 5) panels and clusters: background containers around contiguous members, two levels deep
  const grouped = {
    version: 1, title: "Panel and cluster grouping",
    modules: [
      { id: "in1", label: "Input signal", role: "input", panel: "Front end", cluster: "Sensing" },
      { id: "in2", label: "Reference frame", role: "input", panel: "Front end", cluster: "Sensing" },
      { id: "enc", label: "Encoder", role: "method", panel: "Front end", cluster: "Sensing" },
      { id: "core", label: "Fusion core", role: "method", panel: "Model", cluster: "Backbone" },
      { id: "head", label: "Prediction head", role: "method", panel: "Model", cluster: "Backbone" },
      { id: "out", label: "Output", role: "output", panel: "Model" },
    ],
    flows: [{ from: "in1", to: "enc" }, { from: "in2", to: "enc" }, { from: "enc", to: "core" }, { from: "core", to: "head" }, { from: "head", to: "out" }],
  };
  const panelScene = compileDesign(grouped);
  assert.deepEqual(verifyDesignContract(panelScene), { modules: 6, flows: 5 });
  const ids = panelScene.nodes.map(n => n.id);
  assert.deepEqual(ids.slice(0, 5), ["design_title", "panel_1", "panel_2", "cluster_3", "cluster_4"], "containers are drawn behind the modules");
  const panel1 = panelScene.nodes.find(n => n.id === "panel_1"), cluster3 = panelScene.nodes.find(n => n.id === "cluster_3");
  assert.equal(panel1.children[1].text, "Front end");
  assert.ok(cluster3.x >= panel1.x && cluster3.y >= panel1.y && cluster3.x + cluster3.width <= panel1.x + panel1.width && cluster3.y + cluster3.height <= panel1.y + panel1.height, "a cluster sits inside its panel");
  assert.ok(panelScene.nodes.filter(n => n.id?.startsWith("m_")).every(n => n.y >= 48 + 48), "the title band leaves room for the panel header");
  const panelGeo = measure("panel.scene.json", panelScene);
  assert.equal(panelGeo.pass, true);
  assert.equal(panelGeo.clean, true, `grouped design is clean: ${JSON.stringify(panelGeo.advisories)}`);
  const split = structuredClone(grouped); split.modules[2].panel = "Model"; split.modules[2].cluster = "Backbone"; split.modules[3].panel = "Front end"; delete split.modules[3].cluster;
  assert.throws(() => compileDesign(split), /contiguous/i);
  const orphan = structuredClone(grouped); orphan.modules[0].cluster = "Sensing"; delete orphan.modules[0].panel;
  assert.throws(() => compileDesign(orphan), /Cluster requires a panel/);
  const twoPanels = structuredClone(grouped); twoPanels.modules[3].cluster = "Sensing";
  assert.throws(() => compileDesign(twoPanels), /multiple panels/);
  const longName = structuredClone(grouped); for (const m of longName.modules) if (m.panel === "Front end") m.panel = "A panel name that cannot fit above two narrow modules";
  assert.throws(() => compileDesign(longName), /too long/i);

  // 6) three or more forward flows between the same layers share a bus; 80 modules never overflow
  const mods = [], chain = [];
  for (let l = 0; l < 8; l++) for (let k = 0; k < 10; k++) {
    const id = "m" + l + "_" + k;
    mods.push({ id, label: "Stage " + l + " unit " + k + " with a moderately long descriptive label", detail: "detail text for unit " + k, role: l === 0 ? "input" : l === 7 ? "output" : "method" });
    if (l > 0) chain.push({ from: "m" + (l - 1) + "_" + k, to: id });
  }
  const big = compileDesign({ version: 1, title: "Eighty modules", modules: mods, flows: chain });
  assert.equal(big.nodes.filter(n => n.id?.startsWith("m_")).length, 80);
  assert.equal(big.edges.filter(e => e.route === "bus").length, 70, "dense layer pairs share a bus");
  let overflow = 0;
  for (const n of big.nodes) {
    if (!n.id?.startsWith("m_")) continue;
    for (const [child, size] of [[n.children[1], 13], [n.children[2], 11]]) {
      if (!child) continue;
      for (const line of child.text.split("\n")) if (em(line, size) > n.width - 20 + 0.01) overflow++;
    }
  }
  assert.equal(overflow, 0, "no label line overflows its module");
  const bigGeo = measure("big.scene.json", big);
  assert.equal(bigGeo.pass, true);
  assert.equal(bigGeo.crossings.count, 0, "bus trunks keep dense layer pairs crossing-free");
  assert.equal(bigGeo.overlap.count, 0);
  assert.equal(bigGeo.labels.occluded, 0);
  console.log("routing OK: bus trunks, edge-label avoidance, dynamic columns, main/branch weights and panel/cluster grouping");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
