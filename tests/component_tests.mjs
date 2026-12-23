// Component registry regression: extraction normalises geometry, parameters and ports are
// declared, and every shipped component survives extreme scales, a long label, PNG and PPTX.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extract, testComponent } from "../bin/component.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-component-"));
try {
  // 1) extraction: geometry normalised to the component origin, parameters and ports declared
  const { component, file } = extract({
    _: ["extract", path.join(root, "examples", "autolayout_demo.sema")],
    name: "test-stage", select: "ids=al_enc", dir,
    param: ['label=al_enc:"Semantic + Mem"', "fill=al_enc:#dcfce7"],
    port: ["in=0,27", "out=136,27"],
  });
  assert.equal(component.kind, "semagram-component/1");
  assert.deepEqual(component.bounds, { w: 136, h: 54 });
  assert.equal(component.params.label.attr, "label");
  assert.equal(component.params.label.default, "Semantic + Mem");
  assert.equal(component.params.fill.default, "#dcfce7");
  assert.deepEqual(component.ports, { in: { x: 0, y: 27 }, out: { x: 136, y: 27 } });
  assert.equal(component.editBoundary.length, 1);
  assert.match(component.source, /\bx=0\b/);
  assert.ok(fs.existsSync(file));

  // A standalone label keeps its ascenders: y is a baseline, so normalising the box to the origin
  // pushes the baseline down by one em instead of leaving the glyphs above the canvas.
  const labelFile = path.join(dir, "label.sema");
  fs.writeFileSync(labelFile, "canvas w=200 h=100" + String.fromCharCode(10) + 'text id=t x=20 y=40 size=16 text="Hg"' + String.fromCharCode(10), "utf8");
  const label = extract({ _: ["extract", labelFile], name: "label-only", select: "ids=t", dir });
  assert.ok(label.component.bounds.h >= 16, "the box is an em tall, not a fraction of it");
  assert.match(label.component.source, / x=0 y=16 size=16 /, "the baseline sits one em below the component origin");

  // An image atom must travel with its component: a relative reference resolves beside the source
  // figure, but the registry file is compiled from elsewhere, so the bytes are embedded instead.
  const assetDir = path.join(dir, "assets");
  fs.mkdirSync(assetDir, { recursive: true });
  const png = path.join(assetDir, "dot.png");
  fs.writeFileSync(png, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
  const withImage = path.join(dir, "image.sema");
  fs.writeFileSync(withImage, "canvas w=200 h=120" + String.fromCharCode(10) + "asset name=dot x=20 y=20 w=40 h=40 src=\"assets/dot.png\"" + String.fromCharCode(10), "utf8");
  const imageComponent = extract({ _: ["extract", withImage], name: "dot", select: "bbox=10,10,80,80", dir: path.join(dir, "registry") });
  assert.match(imageComponent.component.source, /src="data:image\/png;base64,/, "the image is embedded, not referenced");
  const compileAgain = extract({ _: ["extract", withImage], name: "dot2", select: "bbox=10,10,80,80", dir: path.join(dir, "registry2") });
  assert.ok(compileAgain.component.source.includes("base64"), "a second registry path gets the same bytes");
  const missing = path.join(dir, "missing.sema");
  fs.writeFileSync(missing, "canvas w=200 h=120" + String.fromCharCode(10) + "asset name=ghost x=20 y=20 w=40 h=40 src=\"assets/ghost.png\"" + String.fromCharCode(10), "utf8");
  assert.throws(() => extract({ _: ["extract", missing], name: "ghost", select: "bbox=10,10,80,80", dir }), /missing asset/);

  // 2) every instance compiles, renders and exports; edge cases are reported, not hidden
  const report = testComponent(component);
  assert.equal(report.pass, true, JSON.stringify(report.cases.filter(c => !c.pass)));
  assert.deepEqual(report.cases.map(c => c.name), ["default", "min-scale", "max-scale", "long-label"]);
  assert.equal(report.portsInside, true);
  for (const c of report.cases) {
    assert.equal(c.insideCanvas, true, `${c.name} stays inside its canvas`);
    assert.equal(c.errors.length, 0);
    if (c.png && !c.png.skipped) assert.deepEqual({ w: c.png.w, h: c.png.h }, c.canvas, `${c.name} raster matches its canvas`);
  }
  assert.ok(report.cases[0].pptx.shapes >= 1, "native PPTX export carries shapes");
  assert.equal(report.cases[3].overflow.length, 1, "an over-long label is reported as overflow");
  assert.equal(report.cases[1].overflow.length, 1, "text does not scale down with the geometry");

  // 3) shipped components stay verified
  const regDir = path.join(root, "registry", "components");
  for (const name of fs.readdirSync(regDir).filter(f => f.endsWith(".json"))) {
    const shipped = JSON.parse(fs.readFileSync(path.join(regDir, name), "utf8"));
    const r = testComponent(shipped);
    assert.equal(r.pass, true, `${name}: ${JSON.stringify(r.cases.filter(c => !c.pass))}`);
  }

  // 4) unusable selections and unnormalisable geometry are refused
  const arc = path.join(dir, "arc.sema");
  fs.writeFileSync(arc, 'canvas w=200 h=100\npath id=arc d="M 0 0 a 5 4 0 0 1 10 0" stroke=#000\n', "utf8");
  assert.throws(() => extract({ _: ["extract", arc], name: "arc", select: "ids=arc", dir }), /arc commands cannot be normalised/);
  // Relative and single-axis path commands carry displacements, so translating alternating operands
  // would redraw the shape instead of moving it: they are refused like arcs.
  const rel = path.join(dir, "rel.sema");
  fs.writeFileSync(rel, 'canvas w=200 h=100\npath id=rel d="M 10 10 l 20 0 l 0 20 Z" stroke=#000\n', "utf8");
  assert.throws(() => extract({ _: ["extract", rel], name: "rel", select: "ids=rel", dir }), /commands cannot be normalised/);
  // Absolute curves are all coordinate pairs, so the alternating translation is exact for them and
  // they stay extractable: only relative and single-axis forms are refused.
  const curve = path.join(dir, "curve.sema");
  fs.writeFileSync(curve, "canvas w=200 h=100" + String.fromCharCode(10) + 'path id=cu d="M 10 10 C 20 10 30 20 40 30 Q 50 40 60 50 T 70 60 Z" stroke=#000' + String.fromCharCode(10), "utf8");
  const curved = extract({ _: ["extract", curve], name: "curve", select: "ids=cu", dir });
  assert.match(curved.component.source, /C 10 0 20 10 30 20/, "absolute control points move with the origin");
  const hv = path.join(dir, "hv.sema");
  fs.writeFileSync(hv, 'canvas w=200 h=100\npath id=hv d="M 10 10 H 40 V 40 Z" stroke=#000\n', "utf8");
  assert.throws(() => extract({ _: ["extract", hv], name: "hv", select: "ids=hv", dir }), /commands cannot be normalised/);
  assert.throws(() => extract({ _: ["extract", arc], name: "none", select: "ids=ghost", dir }), /unknown ids/);
  assert.throws(() => extract({ _: ["extract", arc], name: "g", select: "group=Nope", dir }), /no atoms in group/);
  assert.throws(() => extract({ _: ["extract", arc], name: "x", dir }), /needs --select/);
  assert.throws(() => extract({ _: ["extract", arc], name: "x", select: "ids=arc" , param: ["label=ghost:Hi"], dir }), /no atom with id ghost|arc commands/);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log("component registry OK: extraction, parameters, ports, scales, long labels, PNG+PPTX");
