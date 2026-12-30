// Iteration-loop regression: one hypothesis per round, whole-image gate, rollback on regression.
// Needs Chrome (render) and ffmpeg (pixel review); skipped with a note when either is missing.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const S = path.join(root, "skills", "semagram-figure", "scripts");
const { which, chromePath } = await import(pathToFileURL(path.join(S, "_lib.mjs")).href);
const { applyEdit, decide, iterate } = await import(pathToFileURL(path.join(S, "iterate.mjs")).href);
const { compileFigure } = await import(pathToFileURL(path.join(S, "compile.mjs")).href);
const { reviewImages } = await import(pathToFileURL(path.join(S, "review.mjs")).href);

// 1) pure edit + gate logic
{
  const dsl = 'canvas w=420 h=200\ntext id=l1 x=40 y=60 size=20 text="Alpha"\nrect id="cell_3" x=10 y=10 w=20 h=20 fill=#fff';
  assert.match(applyEdit(dsl, { ops: [{ op: "shift", id: "l1", dx: -6 }] }).text, /id=l1 x=34 y=60/);
  assert.match(applyEdit(dsl, { ops: [{ op: "shift", id: "cell_3", dy: 5 }] }).text, /y=15 w=20/);
  assert.match(applyEdit(dsl, { ops: [{ op: "set", id: "l1", attr: "size", value: 18 }] }).text, /size=18/);
  assert.match(applyEdit(dsl, { ops: [{ op: "replace", id: "l1", from: "Alpha", to: "Beta" }] }).text, /text="Beta"/);
  assert.throws(() => applyEdit(dsl, { ops: [{ op: "shift", id: "ghost", dx: 1 }] }), /no source line/);
  assert.throws(() => applyEdit(dsl, { ops: [{ op: "set", id: "l1", attr: "weight", value: "bold" }] }), /has no weight/);
  const scene = { nodes: [{ id: "n1", type: "text", x: 10, y: 20, text: "A" }] };
  assert.equal(applyEdit("{}", { ops: [{ op: "shift", id: "n1", dx: 4, dy: -2 }] }, scene).scene.nodes[0].x, 14);
  assert.equal(applyEdit("{}", { ops: [{ op: "replace", id: "n1", from: "A", to: "B" }] }, scene).scene.nodes[0].text, "B");
  // Tracking is a style value the loop can set on every label at once.
  const tracked = applyEdit("{}", { ops: [{ op: "set", id: "n1", attr: "style.letterSpacing", value: -0.12 }] }, scene).scene.nodes[0];
  assert.equal(tracked.style.letterSpacing, -0.12);
  assert.equal(scene.nodes[0].style, undefined, "the input scene is not mutated");
  // Missing content: the loop can propose drawing an absent object, not only nudge existing ones.
  const inserted = applyEdit(dsl, { ops: [{ op: "insert", id: "l1", text: 'text id=l9 x=40 y=100 size=12 text="Beta"' }] }).text.split("\n");
  assert.equal(inserted[2], 'text id=l9 x=40 y=100 size=12 text="Beta"');
  assert.match(applyEdit(dsl, { ops: [{ op: "insert", id: "l1", before: true, text: "line x1=0 y1=0 x2=9 y2=9" }] }).text, /^canvas w=420 h=200\nline x1=0/);
  assert.throws(() => applyEdit(dsl, { ops: [{ op: "insert", id: "l1", text: "   " }] }), /one non-empty source line/);
  // Removal: a drawable line or scene node can be dropped, but structural lines are refused.
  const removed = applyEdit(dsl, { ops: [{ op: "remove", id: "cell_3" }] }).text.split("\n");
  assert.equal(removed.length, 2);
  assert.equal(removed[1], 'text id=l1 x=40 y=60 size=20 text="Alpha"');
  assert.throws(() => applyEdit(dsl, { ops: [{ op: "remove", line: 1 }] }), /structural and cannot be removed/);
  assert.throws(() => applyEdit('canvas w=10 h=10\nrow x=0 y=0\nrect x=0 y=0 w=5 h=5\nend', { ops: [{ op: "remove", line: 2 }] }), /structural and cannot be removed/);
  assert.throws(() => applyEdit(dsl, { ops: [{ op: "remove", id: "ghost" }] }), /no source line/);
  assert.equal(applyEdit("{}", { ops: [{ op: "remove", id: "n1" }] }, scene).scene.nodes.length, 0);
  assert.throws(() => applyEdit("{}", { ops: [{ op: "remove", id: "ghost" }] }, scene), /no scene node with id="ghost"/);
  // Removing a group takes its subtree and any connector that pointed into it.
  const wired = { nodes: [
    { id: "g", type: "group", x: 0, y: 0, width: 10, height: 10, children: [{ id: "leaf", type: "text", x: 0, y: 0, text: "x" }] },
    { id: "keep", type: "rect", x: 20, y: 0, width: 10, height: 10 }
  ], edges: [
    { id: "e1", from: { node: "g.leaf" }, to: { node: "keep" } },
    { id: "e2", from: { node: "keep" }, to: { node: "keep" } }
  ] };
  const cut = applyEdit("{}", { ops: [{ op: "remove", id: "g" }] }, wired).scene;
  assert.deepEqual(cut.nodes.map(n => n.id), ["keep"]);
  assert.deepEqual(cut.edges.map(e => e.id), ["e2"]);
  const edgeCut = applyEdit("{}", { ops: [{ op: "remove", id: "e2" }] }, wired).scene;
  assert.deepEqual(edgeCut.edges.map(e => e.id), ["e1"]);
  assert.equal(edgeCut.nodes.length, 2);
  const childCut = applyEdit("{}", { ops: [{ op: "remove", id: "g.leaf" }] }, wired).scene;
  assert.equal(childCut.nodes[0].children.length, 0);
  assert.deepEqual(childCut.edges.map(e => e.id), ["e2"]);
  const grown = applyEdit("{}", { ops: [{ op: "add", value: { id: "n2", type: "text", x: 4, y: 5, text: "补上的标签" }, index: 0 }] }, scene).scene;
  assert.equal(grown.nodes[0].id, "n2"); assert.equal(grown.nodes[1].id, "n1");
  const grouped = applyEdit("{}", { ops: [{ op: "add", parent: "n1", value: { id: "c1", type: "text", x: 0, y: 0, text: "c" } }] }, { nodes: [{ id: "n1", type: "group", x: 0, y: 0, width: 40, height: 40, children: [] }] }).scene;
  assert.equal(grouped.nodes[0].children[0].id, "c1");
  assert.throws(() => applyEdit("{}", { ops: [{ op: "add", value: { id: "n1", type: "text", x: 1, y: 1 } }] }, scene), /already has an id/);
  assert.throws(() => applyEdit("{}", { ops: [{ op: "add", value: { id: "n3", type: "text", x: 1, y: 1 }, index: 9 }] }, scene), /index out of range/);
  assert.throws(() => applyEdit("{}", { ops: [{ op: "add", value: { id: "n3", type: "text", x: 1, y: 1 }, parent: "ghost" }] }, scene), /no group with id/);
  // Child ids are group-qualified: the same bare id may exist in another group, but not in the same one.
  const twoGroups = { nodes: [
    { id: "a", type: "group", x: 0, y: 0, width: 10, height: 10, children: [{ id: "label", type: "text", x: 0, y: 0, text: "one" }] },
    { id: "b", type: "group", x: 20, y: 0, width: 10, height: 10, children: [] }
  ] };
  const sibling = applyEdit("{}", { ops: [{ op: "add", parent: "b", value: { id: "label", type: "text", x: 1, y: 1, text: "two" } }] }, twoGroups).scene;
  assert.equal(sibling.nodes[1].children[0].id, "label");
  assert.equal(sibling.nodes[0].children[0].text, "one");
  assert.throws(() => applyEdit("{}", { ops: [{ op: "add", parent: "a", value: { id: "label", type: "text", x: 1, y: 1 } }] }, twoGroups), /already has an id="a.label"/);
  // A dotted parent must resolve end to end instead of falling back to an ancestor.
  const nested = { nodes: [{ id: "outer", type: "group", x: 0, y: 0, width: 10, height: 10, children: [{ id: "inner", type: "group", x: 0, y: 0, width: 10, height: 10, children: [] }] }] };
  assert.equal(applyEdit("{}", { ops: [{ op: "add", parent: "outer.inner", value: { id: "leaf", type: "text", x: 0, y: 0, text: "x" } }] }, nested).scene.nodes[0].children[0].children[0].id, "leaf");
  assert.throws(() => applyEdit("{}", { ops: [{ op: "add", parent: "outer.missing", value: { id: "leaf2", type: "text", x: 0, y: 0 } }] }, nested), /no group with id="outer.missing"/);
  assert.throws(() => applyEdit("{}", { ops: [{ op: "shift", id: "outer.missing", dx: 1 }] }, nested), /no scene node with id="outer.missing"/);

  const tiles = n => Array.from({ length: 12 }, () => ({ mean: n }));
  const base = { meanAbs: 10, inkIoU: 0.7, diffInkPixels: 100, tiles: tiles(10) };
  assert.equal(decide(base, { ...base, meanAbs: 9.5 }).accept, true);
  assert.equal(decide(base, { ...base, meanAbs: 10.002 }).reason, "no whole-image gain");
  assert.equal(decide(base, { ...base, meanAbs: 9.5, inkIoU: 0.68 }).reason, "ink overlap dropped");
  assert.equal(decide(base, { ...base, meanAbs: 9.5, diffInkPixels: 120 }).reason, "diff ink grew");
  const local = { ...base, meanAbs: 9.5, tiles: tiles(10) }; local.tiles[4] = { mean: 11 };
  assert.match(decide(base, local).reason, /tile 4 regressed/);

  // A wide win may give back a quarter of its gain locally, never more.
  const soft = { ...base, meanAbs: 8, tiles: tiles(10) }; soft.tiles[4] = { mean: 10.3 };
  assert.equal(decide(base, soft).accept, true, "a 1.5-point win tolerates a 0.3-point tile cost");
  soft.tiles[4] = { mean: 10.9 };
  assert.match(decide(base, soft).reason, /tile 4 regressed/);

  // Palette edits judge tone, so ink proxies are skipped — but the gain bar is higher.
  const palette = { ...base, meanAbs: 9.5, inkIoU: 0.69, diffInkPixels: 900 };
  assert.equal(decide(base, palette, 0.05, "palette").accept, true, "tone wins may cost a little ink overlap, not much");
  assert.equal(decide(base, { ...palette, inkIoU: 0.6 }, 0.05, "palette").reason, "ink overlap dropped", "a palette change may not trade away structure");
  assert.equal(decide(base, { ...palette, meanAbs: 9.98 }, 0.05, "palette").reason, "no whole-image gain");
  assert.equal(decide(base, { ...palette, meanAbs: 9.98 }, 0.005, "geometry").reason, "ink overlap dropped",
    "geometry edits still need the ink proxies a colour change is allowed to skip");
}

// 1b) --design without --ref: warning-driven local refinement (no Chrome/ffmpeg needed)
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-design-"));
  const rows = ["canvas w=400 h=300 bg=#ffffff font=arial"];
  for (let i = 0; i < 9; i++) rows.push(`text x=${13 + i * 0.7} y=${20 + i * 14} size=${8 + i} text="t${i}"`);
  for (let i = 0; i < 9; i++) rows.push(`rect x=${13 + i * 0.6} y=${150 + i * 16} w=41 h=12 rx=${(i % 7) + 1} fill=#dbeafe stroke=#1e293b sw=${0.8 + (i % 7) * 0.3}`);
  rows.push('text x=380 y=240 size=12 text="a long label that runs off the right edge"');
  const file = path.join(dir, "messy.sema");
  fs.writeFileSync(file, rows.join("\n") + "\n", "utf8");
  const rep = await iterate({ _: [file], input: file, design: true, write: true, rounds: 40, outdir: path.join(dir, "out") });
  assert.equal(rep.mode, "design");
  assert.equal(rep.ref, null);
  assert.ok(rep.rounds.length > 0 && rep.accepted > 0, JSON.stringify(rep.rounds.map(r => r.reason)));
  assert.ok(rep.final.score < rep.baseline.score, `design score must drop (${rep.baseline.score} -> ${rep.final.score})`);
  assert.equal(fs.readFileSync(file, "utf8"), fs.readFileSync(rep.final.source, "utf8"), "--write must replace the input with the refined source");
  assert.ok(!/超出画布/.test(rep.final.lint.join(" | ")), "overflow lint must be fixed: " + rep.final.lint.join(" | "));
  assert.ok(rep.final.style.typeSizes <= 7, `typeSizes must drop to <=7 (got ${rep.final.style.typeSizes})`);
  assert.ok(rep.final.style.strokeWidths <= 6, `strokeWidths must drop to <=6 (got ${rep.final.style.strokeWidths})`);
  assert.ok(rep.final.style.radii <= 5, `radii must drop to <=5 (got ${rep.final.style.radii})`);
  assert.ok(rep.final.style.nearAlign <= 12, `nearAlign must drop to <=12 (got ${rep.final.style.nearAlign})`);
  const comp = await compileFigure({ _: [file], o: path.join(dir, "refined.svg") });
  assert.equal(comp.ok, true, comp.errors.join("; "));
  fs.rmSync(dir, { recursive: true, force: true });
}

// 2) loop on a controlled replica
if (!which("ffmpeg") || !chromePath()) console.log("skip iterate loop test (ffmpeg and Chrome required)");
else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-iterate-"));
  const clean = 'canvas w=420 h=200 bg=#ffffff font=arial\ntext id=l1 x=40 y=60 size=20 text="Alpha"\ntext id=l2 x=220 y=60 size=20 text="Beta"\nrect id=box x=40 y=90 w=120 h=60 fill=#cfe3ff stroke=#1f3a5f sw=2\n';
  const degraded = clean.replace("x=40 y=60", "x=50 y=60");
  fs.writeFileSync(path.join(dir, "clean.sema"), clean, "utf8");
  fs.writeFileSync(path.join(dir, "cand.sema"), degraded, "utf8");
  const comp = await compileFigure({ _: [path.join(dir, "clean.sema")], o: path.join(dir, "ref.svg"), png: path.join(dir, "ref.png") });
  assert.equal(comp.ok, true, comp.errors.join("; "));
  const ref = path.join(dir, "ref.png");

  const edits = path.join(dir, "edits.json");
  fs.writeFileSync(edits, JSON.stringify({ version: 1, edits: [
    { reason: "Alpha ink is offset", hypothesis: "restoring x aligns the glyph run", ops: [{ op: "shift", id: "l1", dx: -10 }] },
    { reason: "probe", hypothesis: "moving Beta right reduces error", ops: [{ op: "shift", id: "l2", dx: 6 }] },
  ] }), "utf8");
  const rep = await iterate({ _: [path.join(dir, "cand.sema")], input: path.join(dir, "cand.sema"), ref, edits, outdir: path.join(dir, "out") });
  assert.deepEqual(rep.rounds.map(r => r.decision), ["accept", "reject"]);
  assert.equal(rep.accepted, 1);
  assert.equal(rep.stoppedBy, "edits-exhausted");
  assert.ok(rep.final.metrics.meanAbs < rep.baseline.metrics.meanAbs);
  assert.equal(fs.readFileSync(rep.final.source, "utf8"), clean, "accepted rounds reproduce the clean source");
  assert.equal(rep.final.residualHotspots.length, 0, "no residual hotspots once the figure matches");
  assert.ok(rep.rounds[1].delta > 0, "the rejected round records its measured cost");

  // measurement-based proposals: same loop driven by align.mjs
  const rep2 = await iterate({ _: [path.join(dir, "cand.sema")], input: path.join(dir, "cand.sema"), ref, propose: "align", "align-shift": 12, outdir: path.join(dir, "out-align") });
  assert.equal(rep2.rounds.every(r => r.decision === "accept"), true, JSON.stringify(rep2.rounds.map(r => r.reason)));
  assert.equal(rep2.final.metrics.meanAbs, 0, "alignment proposals recover the reference exactly");

  // palette proposals are measured from the reference render, and judged as colour decisions
  const scene = fill => ({ version: 1, canvas: { width: 420, height: 200, background: "#ffffff" }, gradients: [],
    nodes: [{ type: "rect", id: "panel", x: 40, y: 60, width: 240, height: 100, style: { fill, stroke: "none" } }] });
  const refScene = path.join(dir, "ref.scene.json"), candScene = path.join(dir, "cand.scene.json");
  fs.writeFileSync(refScene, JSON.stringify(scene("#cfe3ff")), "utf8");
  fs.writeFileSync(candScene, JSON.stringify(scene("#e8e8e8")), "utf8");
  const refComp = await compileFigure({ _: [refScene], o: path.join(dir, "scale.svg"), png: path.join(dir, "scale.png") });
  assert.equal(refComp.ok, true, refComp.errors.join("; "));
  const rep4 = await iterate({ _: [candScene], input: candScene, ref: path.join(dir, "scale.png"), propose: "palette", rounds: 4, "allow-scaled": true, outdir: path.join(dir, "out-palette") });
  assert.ok(rep4.rounds.length > 0, "palette proposals are produced for a wrongly filled shape");
  assert.equal(rep4.rounds[0].edit.source, "palette");
  assert.equal(rep4.rounds[0].decision, "accept", rep4.rounds[0].reason);
  assert.ok(rep4.final.metrics.meanAbs < rep4.baseline.metrics.meanAbs);
  const hex = /"fill": "(#[0-9a-f]{6})"/i.exec(fs.readFileSync(rep4.final.source, "utf8"))[1];
  const near = (a, b) => [0, 2, 4].every(o => Math.abs(parseInt(a.slice(o + 1, o + 3), 16) - parseInt(b.slice(o + 1, o + 3), 16)) <= 16);
  assert.ok(near(hex, "#cfe3ff"), `sampled fill ${hex} lands on the reference tone`);

  // content registration: an original with its own white margin must be compared content to content
  const padded = path.join(dir, "ref-padded.png");
  const padRun = spawnSync(which("ffmpeg"), ["-y", "-v", "error", "-i", ref, "-vf", "pad=iw+80:ih+80:40:40:color=white", "-frames:v", "1", padded], { encoding: "utf8" });
  assert.equal(padRun.status, 0, "ffmpeg pad for the margin case");
  const registered = await reviewImages({ ref: padded, cand: path.join(dir, "ref.png") });
  assert.ok(registered.candidateFit?.ink, "a margined original is registered on its ink extent");
  assert.ok(registered.meanAbs < 2, `registered comparison ignores the margin, got ${registered.meanAbs}`);
  const stretched = await reviewImages({ ref: padded, cand: path.join(dir, "ref.png"), "no-ink-fit": true });
  assert.ok(stretched.meanAbs > registered.meanAbs + 2, `without content registration the same pair looks worse (${stretched.meanAbs} vs ${registered.meanAbs})`);
  assert.ok(stretched.inkIoU < registered.inkIoU - 0.3, "frame-only registration destroys ink overlap on a margined original");

  // registration works in both directions: a candidate with tighter margins must be enlarged and
  // cropped into the reference frame, not refused because pad alone cannot shrink a frame
  const tight = path.join(dir, "cand-tight.png");
  // Same canvas, but the drawing only fills 80% of it: the shape travels with content registration.
  const tightRun = spawnSync(which("ffmpeg"), ["-y", "-v", "error", "-i", ref, "-vf",
    "scale=iw*0.8:ih*0.8,pad=420:200:42:20:color=white", "-frames:v", "1", tight], { encoding: "utf8" });
  assert.equal(tightRun.status, 0, "ffmpeg shrink for the enlargement case");
  const enlarged = await reviewImages({ ref, cand: tight });
  assert.ok(enlarged.candidateFit?.ink && !enlarged.candidateFit.ink.skipped,
    `an enlarging registration is performed, not refused: ${JSON.stringify(enlarged.candidateFit?.ink)}`);
  assert.ok(enlarged.candidateFit.ink.sx > 1, "the transform scales the candidate up");
  assert.ok(enlarged.meanAbs < 12, `content matches after enlargement, got ${enlarged.meanAbs}`);

  // density: --scale renders the same vector content at a higher pixel ratio
  const hi = await compileFigure({ _: [path.join(dir, "clean.sema")], o: path.join(dir, "hi.svg"), png: path.join(dir, "hi.png"), scale: 2 });
  assert.equal(hi.ok, true, hi.errors.join("; "));
  const lo = await compileFigure({ _: [path.join(dir, "clean.sema")], o: path.join(dir, "lo.svg"), png: path.join(dir, "lo.png") });
  assert.ok(hi.pngSize.w >= lo.pngSize.w * 2 - 2, `--scale 2 doubles the raster (${hi.pngSize.w} vs ${lo.pngSize.w})`);

  // removal proposals: content the reference does not have is proposed for deletion
  const extra = clean.replace("rect id=box", 'text id=ghost x=300 y=150 size=20 text="Ghost"\nrect id=box');
  fs.writeFileSync(path.join(dir, "extra.sema"), extra, "utf8");
  const rep5 = await iterate({ _: [path.join(dir, "extra.sema")], input: path.join(dir, "extra.sema"), ref, propose: "remove", rounds: 4, outdir: path.join(dir, "out-remove") });
  assert.ok(rep5.rounds.length > 0, "remove proposals are produced for extra content");
  assert.equal(rep5.rounds[0].edit.source, "remove");
  assert.equal(rep5.rounds[0].decision, "accept", rep5.rounds[0].reason);
  assert.equal(fs.readFileSync(rep5.final.source, "utf8"), clean, "the extra element is removed and the clean source restored");

  // missing-content proposals: reference ink the candidate never drew becomes an add proposal
  const missing = clean.replace(/rect id=box[^\n]*\n/, "");
  fs.writeFileSync(path.join(dir, "missing.sema"), missing, "utf8");
  const rep6 = await iterate({ _: [path.join(dir, "missing.sema")], input: path.join(dir, "missing.sema"), ref, propose: "add", rounds: 4, outdir: path.join(dir, "out-add") });
  assert.ok(rep6.rounds.length > 0, "add proposals are produced for missing content");
  assert.equal(rep6.rounds[0].edit.source, "add");
  assert.equal(rep6.rounds[0].decision, "accept", rep6.rounds[0].reason);
  assert.ok(rep6.final.metrics.meanAbs < rep6.baseline.metrics.meanAbs);
  assert.ok(rep6.final.metrics.residual && typeof rep6.final.metrics.residual.missingInk === "number", "review reports a residual decomposition");

  // round budget stops the loop and reports what is left
  const rep3 = await iterate({ _: [path.join(dir, "cand.sema")], input: path.join(dir, "cand.sema"), ref, edits, rounds: 1, outdir: path.join(dir, "out-budget") });
  assert.equal(rep3.stoppedBy, "round-budget");
  assert.equal(rep3.rounds.length, 1);

  // the input file is untouched unless --write is passed
  assert.equal(fs.readFileSync(path.join(dir, "cand.sema"), "utf8"), degraded);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log("iterate loop OK: gate, rollback, alignment proposals, budgets");
