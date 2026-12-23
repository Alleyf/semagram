// Task-manifest regression: a plan is rejected before drawing when it cannot be executed,
// and the accepted land manifest composes back to the single-file source byte for byte.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compose, inspectPlan, itemBox, paintOrder, regionOf } from "../bin/compose.mjs";
import { loadEngine } from "../bin/semagram.mjs";
import { inlineAssets } from "../skills/semagram-figure/scripts/compile.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "examples", "land_replica");
const plan = () => JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const mutate = fn => { const p = plan(); fn(p); return p; };
const rejects = async (p, re) => await assert.rejects(compose(p, { jobs: 1, planDir: dir }), re);

// 1) the accepted manifest is complete: every task declares inputs, output, region, ports, layer, budget, gate
{
  const p = plan();
  assert.equal(p.version, 2);
  assert.ok(p.tasks.length >= 10);
  const report = inspectPlan(p, dir);
  assert.deepEqual(report.manifest.problems, []);
  assert.ok(report.manifest.warnings.length <= 1, "overlap warnings are summarised, not enumerated");
  for (const t of p.tasks) {
    for (const key of ["inputs", "outputs", "region", "ports", "layer", "budget", "accept"]) assert.ok(key in t, `${t.id} declares ${key}`);
    assert.ok(t.outputs.length && t.region.length === 4 && Number.isInteger(t.layer));
  }
  const outs = new Set(p.tasks.map(t => t.outputs[0]));
  assert.equal(outs.size, p.tasks.length, "output paths are single-owner");
  // Declared regions must match measured geometry, so a stale plan cannot pass silently.
  for (const t of p.tasks) assert.deepEqual(t.region, report.measured.get(t.id).region, `${t.id} region is calibrated`);
}

// 2) composition reproduces the single-file replica: same SVG, same item order
{
  const p = plan();
  const composed = await compose(p, { jobs: 1, planDir: dir });
  const engine = loadEngine();
  const single = engine.compile(inlineAssets(fs.readFileSync(path.join(dir, "land_replica.sema"), "utf8"), dir, root));
  assert.equal(composed.svg, single.svg);
  assert.equal(engine.compile(composed.source).doc.items.length, single.doc.items.length);
  const parallel = await compose(plan(), { jobs: 2, planDir: dir });
  assert.equal(parallel.svg, composed.svg, "worker composition is byte-identical to in-process");
}

// 3) text boxes enclose the baseline instead of starting on it, and layers decide paint order
{
  const tb = itemBox({ type: "text", attrs: { x: 100, y: 200, size: 20, text: "Hg" } });
  assert.equal(tb[1], 180, "one em of ascent sits above the baseline");
  assert.ok(tb[3] > 200, "the descender stays inside the box");
  const one = itemBox({ type: "text", attrs: { x: 0, y: 100, size: 10, text: "a" } });
  const two = itemBox({ type: "text", attrs: { x: 0, y: 100, size: 10, text: "a" + String.fromCharCode(10) + "b" } });
  assert.ok(two[3] - two[1] > one[3] - one[1], "extra lines grow the box");
  const order = paintOrder([{ id: "front", layer: 3 }, { id: "back", layer: 0 }, { id: "mid", layer: 1 }, { id: "mid2", layer: 1 }]);
  assert.deepEqual(order.map(x => x.id), ["back", "mid", "mid2", "front"], "lower layers paint first and ties keep plan order");
}

// 3) a plan that cannot be executed is rejected before any fragment is drawn
{
  const cases = [
    [mutate(p => { p.tasks[0].region = [0, 0, 80, 40]; }), /escapes declared region/],
    [mutate(p => { p.tasks[1].outputs = p.tasks[0].outputs.slice(); }), /already owned/],
    [mutate(p => { p.tasks[2].outputs = [p.output]; }), /already owned by plan.output/],
    [mutate(p => { delete p.tasks[0].ports; }), /ports must be an array/],
    [mutate(p => { p.tasks[0].ports = [{ name: "out", x: 9999, y: 0 }]; }), /port outside declared region/],
    [mutate(p => { p.tasks[0].accept = { maxMean: 30, minIoU: 0.2 }; }), /accept.maxMean must be <= 14/],
    [mutate(p => { p.tasks[0].accept = { maxMean: 10, minIoU: 0.2 }; }), /accept.minIoU must be >= 0.45/],
    [mutate(p => { p.tasks[0].budget = { rounds: 0, timeoutMs: 100, retries: 9 }; }), /budget.rounds must be 1..8/],
    [mutate(p => { p.tasks[0].layer = 1.5; }), /layer must be an integer/],
    [mutate(p => { p.edges = ["edge left_prompts.out -> right_tail"]; }), /has no port out/],
    [mutate(p => { p.tasks[0].dependsOn = ["ghost"]; }), /missing dependency/],
    [mutate(p => { p.tasks[0].dependsOn = ["left_prompts"]; }), /cycle at/],
    [mutate(p => { p.tasks.push({ ...p.tasks[0] }); }), /duplicate task/],
    [mutate(p => { p.tasks[0].inputs = [{ path: "assets/x.png", sha256: "nope" }]; }), /sha256 must be 64 hex/],
    [mutate(p => { p.version = 1; }), null],
  ];
  for (const [p, re] of cases) {
    if (re) await rejects(p, re);
  }
}

// 3b) a declared port edge reaches the compiler as atom endpoints instead of a dangling name
{
  const ports = {
    version: 2,
    canvas: "canvas w=320 h=120",
    tasks: [
      { id: "left", source: "rect id=left_box x=20 y=20 w=60 h=40 fill=#eef2ff stroke=#334155", outputs: ["left.sema"], inputs: [{ path: "left.sema", sha256: "0".repeat(64) }], region: [10, 10, 100, 80], ports: [{ name: "out", x: 80, y: 40 }], layer: 0, budget: { rounds: 1, timeoutMs: 5000, retries: 0 }, accept: { maxMean: 10, minIoU: 0.6 }, dependsOn: [] },
      { id: "right", source: "rect id=right_box x=220 y=20 w=60 h=40 fill=#eef2ff stroke=#334155", outputs: ["right.sema"], inputs: [{ path: "right.sema", sha256: "1".repeat(64) }], region: [210, 10, 100, 80], ports: [{ name: "in", x: 220, y: 40 }], layer: 1, budget: { rounds: 1, timeoutMs: 5000, retries: 0 }, accept: { maxMean: 10, minIoU: 0.6 }, dependsOn: [] },
    ],
    edges: ['edge left.out -> right.in label="flow" route=straight arrow=end'],
  };
  const composed = await compose(ports, { jobs: 1 });
  assert.match(composed.source, /edge left_box -> right_box/, "the port edge names the atoms that carry it");
  assert.match(composed.source, /label="flow" route=straight arrow=end/, "the edge keeps its own attributes");
  assert.ok(composed.svg.startsWith("<svg"));
  assert.equal((composed.lint || []).filter(s => /悬空连线/.test(s)).length, 0, "no dangling endpoint is reported");
}

// 4) legacy plans without a manifest keep working, and geometry helpers stay pure
{
  const legacy = { canvas: "canvas w=420 h=300", tasks: [{ id: "a", source: "rect id=A x=10 y=20 w=50 h=40" }, { id: "b", dependsOn: ["a"], source: "circle cx=200 cy=200 r=20" }] };
  const r = await compose(legacy, { jobs: 1 });
  assert.equal(r.manifest, null);
  assert.ok(r.svg.startsWith("<svg"));
  const engine = loadEngine();
  const doc = engine.compile(legacy.canvas + "\n" + legacy.tasks[1].source).doc;
  assert.deepEqual(regionOf(doc), [180, 180, 40, 40]);
  // y is a baseline, so the box starts one em above it rather than on it.
  assert.deepEqual(itemBox({ type: "text", attrs: { x: "10", y: "20", size: "10", text: "ab" } }).slice(0, 2), [10, 10]);
}
console.log("task manifest OK: land plan validates, composes identically, and rejects unusable plans");
