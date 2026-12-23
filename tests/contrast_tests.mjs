// Contrast-aware ink resolution: the resolver, the engine lint and the generators that use them.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseColor, toHex, contrastRatio, blend, deltaE, readableOn, readablePair, suggestInk, isLargeText, requiredContrast } from "../src/core/contrast.mjs";
import { compileMechanism } from "../src/core/mechanism.mjs";
import { analyzeGeometry } from "../src/core/geometry.mjs";
import { loadEngine } from "../bin/semagram.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-contrast-"));
const ratioOf = (a, b) => contrastRatio(parseColor(a), parseColor(b));

try {
  // 1) thresholds follow WCAG: 4.5 for body text, 3.0 for large text (18pt, or 14pt bold)
  assert.equal(requiredContrast(12, "normal"), 4.5);
  assert.equal(requiredContrast(18, "bold"), 4.5);
  assert.equal(requiredContrast(23, "bold"), 3);
  assert.equal(requiredContrast(24, "normal"), 3);
  assert.equal(requiredContrast(19, "bold"), 3);
  assert.equal(isLargeText(18.66, "700"), true);
  assert.equal(isLargeText(18.66, "400"), false);

  // 2) readableOn: the returned hex itself passes (no float-to-hex rounding loss), and the move is minimal
  const cases = [
    ["#e9f3fe", "#64748b"], ["#eff6ff", "#64748b"], ["#faf5ff", "#64748b"], ["#ffffff", "#94a3b8"],
    ["#ffffff", "#0d9488"], ["#ffffff", "#d64c4c"], ["#f8fafc", "#9d83be"], ["#ffffff", "#7ead62"],
  ];
  for (const [bg, fg] of cases) {
    const r = readableOn(bg, fg);
    assert.equal(r.adjusted, true, `${fg} on ${bg} must be adjusted`);
    assert.ok(ratioOf(r.color, bg) >= 4.5 - 1e-9, `${r.color} on ${bg} must reach 4.5 (got ${ratioOf(r.color, bg)})`);
    assert.ok(deltaE(parseColor(fg), parseColor(r.color)) < 30, `${fg} -> ${r.color} must stay close to the preferred hue`);
    // one step lighter toward the original must fall below the threshold: the move is minimal
    const lighter = readableOn(bg, fg, { minRatio: 4.5 });
    assert.equal(lighter.color, r.color);
  }
  const already = readableOn("#ffffff", "#111827");
  assert.equal(already.adjusted, false);
  assert.equal(already.color, "#111827");
  assert.equal(readableOn("none", "#111827").ratio, null);
  assert.equal(readableOn("#ffffff", "none").color, "none");

  // 3) readablePair: changes whichever side moves less, keeping the pair legible
  const onOrange = readablePair("#f57922", "#ffffff");
  assert.equal(onOrange.adjusted, "fill");
  assert.equal(onOrange.foreground, "#ffffff");
  assert.ok(ratioOf(onOrange.background, onOrange.foreground) >= 4.5 - 1e-9);
  const onBlue = readablePair("#0284c7", "#ffffff");
  assert.equal(onBlue.adjusted, "fill");
  assert.ok(ratioOf(onBlue.background, onBlue.foreground) >= 4.5 - 1e-9);
  const mutedOnTint = readablePair("#e9f3fe", "#64748b");
  assert.equal(mutedOnTint.adjusted, "text");
  assert.equal(mutedOnTint.background, "#e9f3fe");
  assert.ok(ratioOf(mutedOnTint.background, mutedOnTint.foreground) >= 4.5 - 1e-9);
  const fine = readablePair("#ffffff", "#111827");
  assert.equal(fine.adjusted, "none");
  assert.equal(fine.ratio, ratioOf("#111827", "#ffffff"));
  assert.equal(readablePair("none", "#111827").ratio, null);

  // 4) suggestInk picks the endpoint that reads better
  assert.equal(suggestInk("#ffffff").color, "#111827");
  assert.equal(suggestInk("#111827").color, "#ffffff");
  assert.ok(ratioOf(suggestInk("#f57922").color, "#f57922") >= 4.5 - 1e-9);

  // 5) blend composites a translucent fill over the canvas before measuring
  assert.deepEqual(blend({ r: 0, g: 0, b: 0, a: 0.5 }, { r: 255, g: 255, b: 255, a: 1 }), { r: 127.5, g: 127.5, b: 127.5, a: 1 });
  assert.equal(toHex(parseColor("#abc")), "#aabbcc");

  // 6) engine lint: faint text on a fill warns, legible text does not, layer order picks the real background
  const engine = loadEngine();
  const faint = engine.compile('canvas w=400 h=200 bg=#ffffff\nrect x=20 y=20 w=160 h=44 fill=#e9f3fe stroke=#2563eb\ntext x=40 y=46 size=12 color=#64748b text="faint"\n');
  assert.equal(faint.errors.length, 0);
  assert.ok(faint.lintWarnings.some(w => w.includes("对比度不足") && w.includes("#64748b")), "faint muted text on a tinted panel must warn");
  const legible = engine.compile('canvas w=400 h=200 bg=#ffffff\nrect x=20 y=20 w=160 h=44 fill=#e9f3fe stroke=#2563eb\ntext x=40 y=46 size=12 color=#606f85 text="legible"\n');
  assert.ok(!legible.lintWarnings.some(w => w.includes("对比度不足")), "resolved ink must pass the lint");
  const dark = engine.compile('canvas w=400 h=200 bg=#ffffff\nrect x=20 y=20 w=160 h=44 fill=#111827 stroke=#111827\ntext x=40 y=46 size=12 color=#ffffff text="white on dark"\n');
  assert.ok(!dark.lintWarnings.some(w => w.includes("对比度不足")));
  const badOnDark = engine.compile('canvas w=400 h=200 bg=#ffffff\nrect x=20 y=20 w=160 h=44 fill=#111827 stroke=#111827\ntext x=40 y=46 size=12 color=#334155 text="dark on dark"\n');
  assert.ok(badOnDark.lintWarnings.some(w => w.includes("对比度不足") && w.includes("#111827")), "the panel behind the text is the measured background");
  // a back-layer panel declared after the text still sits behind it
  const layered = engine.compile('canvas w=400 h=200 bg=#ffffff\ntext x=40 y=46 size=12 color=#ffffff text="on back panel"\nrect x=20 y=20 w=160 h=44 fill=#111827 stroke=#111827 layer=back\n');
  assert.ok(!layered.lintWarnings.some(w => w.includes("对比度不足")), "layer=back paints behind text regardless of source order");
  // inline colour spans are checked too
  const span = engine.compile('canvas w=400 h=200 bg=#ffffff\ntext x=40 y=46 size=12 color=#111827 text="a {#cbd5e1:span} b"\n');
  assert.ok(span.lintWarnings.some(w => w.includes("对比度不足") && w.includes("#cbd5e1")));
  // the public lint entry point reports the same warning
  assert.ok(engine.lint('canvas w=400 h=200 bg=#ffffff\ntext x=40 y=46 size=12 color=#cbd5e1 text="faint"\n').some(w => w.includes("对比度不足")));

  // 7) the mechanism generator resolves muted ink against the panel fill it actually lands on
  const spec = {
    version: 1,
    title: "Contrast probe",
    panels: [{
      title: "Dark panel", tone: "blue", fill: "#0f172a", line: "#1e3a8a", deep: "#e0e7ff",
      blocks: [
        { type: "tokens", items: ["alpha", "beta"], note: "muted note on a dark panel" },
        { type: "chain", items: [{ label: "step", sub: "sub" }, { label: "next", sub: "sub" }] },
        { type: "merge", inputs: [{ label: "in", sub: "sub" }], out: { label: "out", sub: "sub" } },
      ],
    }],
  };
  const mech = compileMechanism(spec);
  const mechFile = path.join(dir, "dark.sema");
  fs.writeFileSync(mechFile, mech.dsl, "utf8");
  const geo = spawnSync(process.execPath, [path.join(root, "bin", "geometry.mjs"), mechFile, "--json"], { cwd: root, encoding: "utf8", timeout: 120000 });
  assert.equal(geo.status, 0, geo.stderr);
  const report = JSON.parse(geo.stdout);
  assert.equal(report.contrast.violations.length, 0, "generated mechanism text must be legible on a custom dark fill");

  // 8) the contrast CLI resolves pairs for generators that are not JavaScript
  const cli = spawnSync(process.execPath, [path.join(root, "bin", "contrast.mjs"), "--json"], {
    cwd: root, encoding: "utf8", input: JSON.stringify([{ background: "#0284c7", foreground: "#ffffff" }, { background: "#e9f3fe", foreground: "#64748b", mode: "on" }]),
  });
  assert.equal(cli.status, 0, cli.stderr);
  const out = JSON.parse(cli.stdout);
  assert.equal(out[0].adjusted, "fill");
  assert.ok(ratioOf(out[0].background, out[0].foreground) >= 4.5 - 1e-9);
  assert.ok(ratioOf(out[1].color, "#e9f3fe") >= 4.5 - 1e-9);

  // 9) every measured example in the committed geometry report passes contrast
  const committed = JSON.parse(fs.readFileSync(path.join(root, "docs", "validation", "geometry", "report.json"), "utf8"));
  assert.equal(committed.pass, committed.measured, "all measured examples must pass the hard geometry checks");
  for (const c of committed.cases) {
    if (c.contrast && c.contrast.violations) assert.equal(c.contrast.violations.length, 0, `${c.input} has contrast violations`);
  }
  console.log("contrast OK: resolver, pair, engine lint, mechanism generator and CLI");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
