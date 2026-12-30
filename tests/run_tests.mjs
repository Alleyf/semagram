import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { loadEngine } from "../bin/semagram.mjs";

const Semagram = loadEngine();
// package.json is the single source of truth for the version; the build injects it into the engine.
const pkgVersion = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
assert.equal(Semagram.version, pkgVersion, `Engine version must match package.json (${pkgVersion})`);

// 1. Strict closing audit across ALL built-in presets
for (const [name, dsl] of Object.entries(Semagram.presets)) {
  const ir = Semagram.parse(dsl);
  const res = Semagram.compile(dsl, Semagram.themes.original);
  const lint = Semagram.lint(dsl);
  const svg = res.svg || "";

  assert.equal(res.errors.length, 0, `${name} compile errors: ${res.errors.join("; ")}`);
  assert.equal(lint.length, 0, `${name} lint warnings: ${lint.join("; ")}`);
  assert.ok(!/\bNaN\b/.test(svg), `${name} emitted NaN`);
  assert.ok(!/\bundefined\b/.test(svg), `${name} emitted undefined`);
  assert.ok(!/<text[^>]*>[^<]*\\n[^<]*<\/text>/.test(svg), `${name} emitted literal \\n`);

  // Formula integrity audit: NO raw LaTeX commands & NO interleaved symbol corruption (like ‖S‖u‖b‖)
  assert.ok(!/\\(sigma|tau|lambda|hat|le|ge|odot|cdot|subseteq|frac|sum)\b/.test(svg), `${name} has unrendered LaTeX command`);
  assert.ok(!/‖[A-Za-z]‖/.test(svg), `${name} has corrupted interleaved ‖ symbol!`);
  assert.ok(!/[‖]{2,}/.test(svg), `${name} has repeated ‖ symbol!`);

  // Canvas bounds check on primitive <rect> elements (ignoring defs/clip paths)
  const rectRe = /<rect\b[^>]*x="(-?[\d.]+)"[^>]*y="(-?[\d.]+)"[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"/g;
  let rm;
  while ((rm = rectRe.exec(svg)) !== null) {
    const rx = Number(rm[1]), ry = Number(rm[2]), rw = Number(rm[3]), rh = Number(rm[4]);
    assert.ok(rx >= -2 && ry >= -2 && rx + rw <= ir.canvas.w + 4 && ry + rh <= ir.canvas.h + 4,
      `${name} rect out of canvas bounds: (${rx},${ry},${rw}x${rh}) vs ${ir.canvas.w}x${ir.canvas.h}`);
  }

  if (name === "tsne_case") {
    assert.equal((svg.match(/<tspan[^>]*>Make<\/tspan>/g) || []).length, 3, "Expected 3 Make tspans");
    assert.equal((svg.match(/<tspan[^>]*>statement<\/tspan>/g) || []).length, 3, "Expected 3 statement tspans");
  }
}

// 2. Unit test normalizeMathSymbols / math rendering directly
const mathTest = Semagram.compile(
  `canvas w=300 h=80 bg=#fff\nmath x=150 y=40 size=14 align=middle expr="Subject: t_j \\le t, \\hat{z}_e = ||z_e + P z_e||_2"`,
  Semagram.themes.original
);
assert.equal(mathTest.errors.length, 0);
assert.ok(!/‖[A-Za-z]‖/.test(mathTest.svg), "Math unit test must NOT interleave ‖!");
assert.ok(mathTest.svg.includes("Subject:") && mathTest.svg.includes("≤") &&
  /<path d="M [^"]+ L [^"]+ L [^"]+" fill="none" stroke="#111827" stroke-width="[^"]+" stroke-linecap="round" stroke-linejoin="round"\/>/.test(mathTest.svg) && !mathTest.svg.includes("ˆ"),
  "Math unit test must render Subject:, ≤, and a stroked circumflex accent (not a font glyph)!");

// 3. Real data binding on scatter
Semagram.registerData("demo_pts", [[0, 0, 0], [5, 5, 1], [10, 10, 0], [2, 8, 1]]);
const dataDsl = `canvas w=240 h=200 bg=#ffffff\nscatter id=s1 x=20 y=20 w=200 h=160 data=demo_pts r=2.5`;
const dataRes = Semagram.compile(dataDsl, Semagram.themes.original);
assert.equal(dataRes.errors.length, 0);
assert.equal((dataRes.svg.match(/<circle\b/g) || []).length, 4, "Bound scatter must render exact 4 data points");
assert.equal(Semagram.lint(dataDsl).length, 0);

// 4. Lint catches duplicate IDs and missing dataset references
const badDsl = `canvas w=300 h=200 bg=#ffffff\nrect id=dup x=10 y=10 w=40 h=40\nrect id=dup x=60 y=10 w=40 h=40\nscatter id=s2 x=120 y=10 w=80 h=80 data=no_such_data`;
const badLint = Semagram.lint(badDsl);
assert.ok(badLint.some(w => w.includes("重复 ID")), "Expected duplicate ID warning");
assert.ok(badLint.some(w => w.includes("未找到数据集")), "Expected missing dataset warning");

// 5. All themes compile cleanly
for (const tName of Object.keys(Semagram.themes)) {
  const r = Semagram.compile(Semagram.presets.mer_tkgr, Semagram.themes[tName]);
  assert.equal(r.errors.length, 0, `Theme ${tName} failed`);
}


// 6. v7.0 native editable PPTX check
const pptxOut = Semagram.exportNativePptx(Semagram.presets.mer_tkgr, Semagram.themes.original);
assert.ok(pptxOut && pptxOut.shapeCount >= 40, `Expected >=40 editable PPTX shapes, got ${pptxOut?.shapeCount}`);
// 7. v7.0 radar & row/col auto-layout check
const autoSvg = Semagram.compile(Semagram.presets.autolayout_demo, Semagram.themes.original).svg;
assert.ok(autoSvg.includes("MRR") && autoSvg.includes("H@1") && autoSvg.includes("<polygon"), "Radar chart missing");
assert.ok(autoSvg.includes("Raw Events") && autoSvg.includes("Rankings"), "Auto-layout row nodes missing");


// 8. v7.1 sqrt & extended Greek math test
const extMath = Semagram.compile(`canvas w=320 h=80 bg=#fff\nmath x=160 y=44 size=14 align=middle expr="\alpha + \\sqrt{x_i} \\approx \\theta"`, Semagram.themes.original);
assert.ok(extMath.svg.includes("θ") && extMath.svg.includes("≈") && extMath.svg.includes("<path"), "Extended math sqrt/Greek failed");
// 9. v7.1 label-to-label overlap lint check
const ovLint = Semagram.lint(`canvas w=300 h=100 bg=#fff\ntext x=100 y=40 text="HelloWorld"\ntext x=104 y=42 text="OverlapText"`);
assert.ok(ovLint.some(w => w.includes("文字可能重叠")), "Expected overlap warning");

// 10. wave primitive: arbitrary phase window (t0/t1), absolute amplitude, frameless mode, PPTX parity
const waveDsl = `canvas w=240 h=120 bg=#ffffff
wave id=w1 x=20 y=20 w=70 h=39 rx=8 pad=11 cycles=3 amp_px=9 color=#4a752f wave_sw=1.8
wave id=w2 x=110 y=20 w=70 h=39 rx=8 pad=11 cycles=1 t0=0.25 t1=0.75 amp_px=9 frame=0 color=#4a752f`;
const waveRes = Semagram.compile(waveDsl, Semagram.themes.original);
assert.equal(waveRes.errors.length, 0, `wave compile errors: ${waveRes.errors.join("; ")}`);
assert.equal((waveRes.svg.match(/<rect[^>]*rx="8"/g) || []).length, 1, "frame=0 wave must not emit its bounding box");
const wavePaths = [...waveRes.svg.matchAll(/<path d="(M [^"]+)" fill="none" stroke="#4a752f"/g)].map(m => m[1]);
assert.equal(wavePaths.length, 2, "expected two wave curves");
const waveY = d => d.replace("M ", "").split(" L ").map(p => Number(p.split(" ")[1]));
const ys1 = waveY(wavePaths[0]);
assert.ok(Math.abs(Math.min(...ys1) - 30.5) < 0.2 && Math.abs(Math.max(...ys1) - 48.5) < 0.2, "amp_px must set an absolute 9px amplitude around cy=39.5");
const ys2 = waveY(wavePaths[1]);
assert.ok(Math.abs(ys2[0] - 30.5) < 0.2 && Math.abs(ys2[ys2.length - 1] - 48.5) < 0.2, "t0/t1 window must trim the curve from peak to trough");
const wavePptx = Semagram.exportNativePptx(waveDsl, Semagram.themes.original);
assert.equal(wavePptx && wavePptx.shapeCount, 3, `framed wave = box + curve, frameless wave = curve only (got ${wavePptx?.shapeCount})`);

// 11. stack layout: dir fixes the diagonal sign, front=first draws the first child on top
const stackDsl = `canvas w=200 h=120 bg=#ffffff
stack x=20 y=80 dx=6 dy=4.5 dir=up-right front=first
  rect id=c1 w=35 h=18 rx=4 fill=#4a752f
  rect id=c2 w=35 h=18 rx=4 fill=#4a752f
  rect id=c3 w=35 h=18 rx=4 fill=#4a752f
end`;
const stItems = Semagram.parse(stackDsl).items.filter(i => i.type === "rect");
const stackPos = items => JSON.stringify(items.map(i => [i.id, Number(i.attrs.x), Number(i.attrs.y)]));
assert.equal(stackPos(stItems), JSON.stringify([["c3", 32, 71], ["c2", 26, 75.5], ["c1", 20, 80]]),
  "dir=up-right + front=first must place children along (+dx,-dy) and emit the first child last");
const stackDefault = `canvas w=200 h=120 bg=#ffffff
stack x=20 y=80 dx=6 dy=4.5
  rect id=d1 w=35 h=18
  rect id=d2 w=35 h=18
end`;
const stDef = Semagram.parse(stackDefault).items.filter(i => i.type === "rect");
assert.equal(stackPos(stDef), JSON.stringify([["d1", 20, 80], ["d2", 26, 84.5]]),
  "default stack (down-right, front=last) must stay backward compatible");

// 12. fonts: Arial (default) / Times New Roman via canvas font=times, Chinese falls back to SimSun
const fontDsl = `canvas w=260 h=90 bg=#ffffff\ntext x=12 y=28 size=13 font=sans text="Encoder 编码"\nmath x=12 y=62 size=13 expr="R_{N1}"`;
const fontSvg = Semagram.compile(fontDsl, Semagram.themes.original).svg;
assert.ok(fontSvg.includes("Arial") && fontSvg.includes("SimSun") && fontSvg.includes("Times New Roman"), "SVG must use Arial/Times New Roman with SimSun fallback");
const timesSvg = Semagram.compile(`canvas w=260 h=90 bg=#ffffff font=times\ntext x=12 y=28 size=13 text="Encoder"\ntext x=12 y=52 size=13 font=sans text="Encoder"`, Semagram.themes.original).svg;
assert.ok(timesSvg.includes("Times New Roman") && /font-family="Arial[^"]*"[^>]*>Encoder/.test(timesSvg), "canvas font=times sets the default face while a per-element font=sans overrides it");

// 13. native PPTX: complete OOXML package, declared fonts, and OMML equations (never plain text)
const ommlSub = Semagram.mathToOmml("R_{N1}", { sz: 13, color: "111827", bold: true });
assert.ok(ommlSub.includes("<m:sSub>") && ommlSub.includes(">R</m:t>") && ommlSub.includes(">N1</m:t>"), "mathToOmml must emit m:sSub for R_{N1}");
assert.ok(Semagram.mathToOmml("\\frac{a}{b}", {}).includes("<m:f>"), "mathToOmml must emit m:f for \\frac");
assert.ok(Semagram.mathToOmml("\\sum_{i}^{n} x_i", {}).includes("<m:nary>"), "mathToOmml must emit m:nary for \\sum");
const ommlScript = Semagram.mathToOmml("\\mathcal{L}_{x} + \\langle a, b \\rangle", { sz: 12 });
assert.ok(ommlScript.includes('<m:scr m:val="script"/>') && ommlScript.includes("<m:sSub>") && ommlScript.includes("⟨") && ommlScript.includes("⟩"), "mathToOmml must handle \\mathcal and angle brackets");
assert.ok(Semagram.mathToOmml("\\mathbb{R}^d", {}).includes('<m:scr m:val="double-struck"/>'), "mathToOmml must handle \\mathbb");

const pptxDsl = `canvas w=300 h=140 bg=#ffffff font=arial
rect id=b1 x=10 y=10 w=110 h=40 rx=6 fill=#dbeafe stroke=#1e3a8a label="Encoder"
text id=t1 x=10 y=80 size=13 font=sans text="Encoder 编码"
math id=m1 x=150 y=80 size=14 align=middle expr="R_{N1} + \\frac{a}{b}"`;
function readZip(file) {
  const buf = fs.readFileSync(file);
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  const count = buf.readUInt16LE(eocd + 10), cd = buf.readUInt32LE(eocd + 16), files = new Map();
  let p = cd;
  for (let k = 0; k < count; k++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), elen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32), lho = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nlen).toString("utf8");
    const lnlen = buf.readUInt16LE(lho + 26), lelen = buf.readUInt16LE(lho + 28), start = lho + 30 + lnlen + lelen;
    const comp = buf.subarray(start, start + csize);
    files.set(name, method === 0 ? Buffer.from(comp) : zlib.inflateRawSync(comp));
    p += 46 + nlen + elen + clen;
  }
  return files;
}
const tmpPptx = path.join(os.tmpdir(), `semagram-test-${process.pid}-${Date.now()}.pptx`);
const pkgOut = Semagram.exportNativePptx(pptxDsl, { theme: "original", font: "arial" });
fs.writeFileSync(tmpPptx, Buffer.from(await pkgOut.bytes.arrayBuffer()));
const zip = readZip(tmpPptx);
for (const part of ["[Content_Types].xml", "ppt/presentation.xml", "ppt/slides/slide1.xml", "ppt/slides/_rels/slide1.xml.rels", "ppt/slideMasters/slideMaster1.xml", "ppt/slideLayouts/slideLayout1.xml", "ppt/theme/theme1.xml"]) {
  assert.ok(zip.has(part), `PPTX package missing required part: ${part}`);
}
const slideXml = zip.get("ppt/slides/slide1.xml").toString("utf8");
const themeXml = zip.get("ppt/theme/theme1.xml").toString("utf8");
assert.ok(slideXml.includes('xmlns:a14="http://schemas.microsoft.com/office/drawing/2010/main"') && slideXml.includes('xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"'), "slide must declare a14/m namespaces for OMML");
assert.equal((slideXml.match(/<a14:m>/g) || []).length, 1, "one math item must become exactly one native OMML equation");
assert.ok(slideXml.includes('<m:oMath>') && slideXml.includes("<m:sSub>") && slideXml.includes("<m:f>"), "math item must export as OMML sub/frac structure");
assert.ok(!/<a:t>R_\{N1\}/.test(slideXml), "math must not be flattened into plain text");
assert.ok(slideXml.includes('typeface="Arial"') && slideXml.includes('typeface="宋体"') && slideXml.includes('typeface="Cambria Math"'), "PPTX must declare Arial / 宋体 / Cambria Math");
assert.ok(themeXml.includes('typeface="Arial"') && themeXml.includes('typeface="宋体"'), "theme must declare Arial + 宋体");
assert.ok(/wrap="none"/.test(slideXml), "PPTX text boxes must disable wrapping to avoid broken labels");
const timesOut = Semagram.exportNativePptx(pptxDsl, { theme: "original", font: "times" });
const tmpTimes = tmpPptx.replace(/\.pptx$/, "-times.pptx");
fs.writeFileSync(tmpTimes, Buffer.from(await timesOut.bytes.arrayBuffer()));
const timesSlide = readZip(tmpTimes).get("ppt/slides/slide1.xml").toString("utf8");
assert.ok(timesSlide.includes('typeface="Times New Roman"') && !timesSlide.includes('typeface="Arial"'), "font=times must emit Times New Roman for latin text");
assert.equal(timesOut.fonts.latin, "Times New Roman");
fs.rmSync(tmpPptx, { force: true }); fs.rmSync(tmpTimes, { force: true });

// 13. base primitives and attributes added for hand-drawn replication
const primDsl = `canvas w=320 h=200 bg=#ffffff font=times
line id=ln x1=10 y1=20 x2=90 y2=20 stroke=#1f2937 sw=2 dash="6,3" dashoffset=2 arrow=end arrow_size=10
path id=pa d="M 10 40 L 90 40" stroke=#dc2626 sw=2 arrow=end arrow_size=8
rect id=rc x=10 y=60 w=80 h=30 rx=0 fill=#ffffff stroke=#1f2937 sw=1 dash="5,3" dashoffset=1.5
ellipse id=el cx=150 cy=80 rx=20 ry=12 fill=#93c5fd solid=1 opacity=0.8 stroke=#1f2937 sw=1
text id=tx x=10 y=120 size=14 font=sans letter_spacing=1.5 text="Tracking"
text id=ty x=10 y=150 size=14 font=sans text="Sans override"
brace id=br x=120 y=140 w=80 h=16 dir=up stroke=#1f2937 sw=1.5
icon id=ic kind=tools x=240 y=20 size=24 color=#1f2937 accent=#dc2626
icon id=ic2 kind=search x=270 y=20 size=24 color=#1f2937
icon id=ic3 kind=pin x=240 y=60 size=24 color=#1f2937
def badge x=0 y=0 w=20 h=10 fill=#fde68a
  rect id=box x=\${x} y=\${y} w=\${w} h=\${h} rx=0 fill=\${fill} stroke=none
end
use badge id=b1 x=200 y=150`;
const primRes = Semagram.compile(primDsl, Semagram.themes.original);
assert.equal(primRes.errors.length, 0, `primitive compile errors: ${primRes.errors.join("; ")}`);
const psvg = primRes.svg;
assert.ok(/<line x1="10" y1="20" x2="90" y2="20" stroke="#1f2937" stroke-width="2" stroke-dasharray="6,3" stroke-dashoffset="2" marker-end="url\(#arr_1f2937_10\)"/.test(psvg), "line primitive must emit a native <line> with dash offset and sized arrowhead");
assert.ok(psvg.includes('markerWidth="10"') && psvg.includes('markerWidth="8"'), "arrow_size must size the marker independently of stroke width");
assert.ok(/<rect x="10" y="60" width="80" height="30" rx="0"[^>]*stroke-dashoffset="1.5"/.test(psvg), "rect must carry dashoffset");
assert.ok(/<ellipse cx="150" cy="80" rx="20" ry="12" fill="#93c5fd" fill-opacity="0.8"/.test(psvg), "ellipse solid=1 must render a solid fill instead of a radial gradient");
assert.ok(/letter-spacing="1.5"/.test(psvg), "text letter_spacing must reach the SVG");
assert.ok(/font-family="Arial[^"]*"[^>]*>Sans override/.test(psvg), "per-element font=sans must override a canvas font=times");
assert.ok(psvg.includes('M 120 140 Q 120 129.6 140 129.6 Q 160 129.6 160 124'), "brace dir=up must draw a horizontal brace");
assert.ok(psvg.includes('id="node_ic"') && psvg.includes('stroke="#dc2626"'), "icon accent must colour the secondary stroke");
assert.ok(psvg.includes('id="node_ic2"') && psvg.includes('id="node_ic3"'), "search and pin icons must render");
assert.ok(psvg.includes('id="node_b1_box"'), "def/use with an explicit end terminator must expand");
const primPptx = Semagram.exportNativePptx(primDsl, Semagram.themes.original);
assert.ok(primPptx && primPptx.shapeCount > 0, "new primitives must export to native PPTX shapes");

// 14. gradient rect, heatmap inline values, and source line numbers through macros/layout blocks
const gradDsl = `canvas w=200 h=120 bg=#ffffff
rect id=g1 x=10 y=10 w=120 h=30 rx=0 fill=#292e80->#2398b9 dir=right stroke=none
rect id=g2 x=10 y=50 w=120 h=30 rx=0 fill=#fde68a->#f97316 dir=down stroke=none
heatmap id=hm x=10 y=90 w=90 h=24 cols=3 rows=2 values="0,0.5,1,0.2,0.8,0.4"`;
const gradRes = Semagram.compile(gradDsl, Semagram.themes.original);
assert.equal(gradRes.errors.length, 0, `gradient/heatmap compile errors: ${gradRes.errors.join("; ")}`);
assert.ok(/<linearGradient id="lg_\d+" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#292e80"\/><stop offset="100%" stop-color="#2398b9"\/><\/linearGradient>/.test(gradRes.svg), "rect fill=c0->c1 must emit a horizontal linearGradient");
assert.ok(/<linearGradient id="lg_\d+" x1="0%" y1="0%" x2="0%" y2="100%">/.test(gradRes.svg), "dir=down must emit a vertical linearGradient");
assert.ok(/<rect x="10" y="10" width="120" height="30" rx="0" fill="url\(#lg_\d+\)"/.test(gradRes.svg), "gradient rect must reference its gradient");
const hmRects = [...gradRes.svg.matchAll(/<rect (?:data-prim="heatmap" )?x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" fill="(rgb\([^)]+\)|#[0-9a-f]{6})" rx="2"\/>/g)].map(m => m[1]);
assert.equal(hmRects.length, 6, "heatmap values must paint one cell per value");
assert.notEqual(hmRects[0], hmRects[2], "heatmap values must map low and high values to different colours");
const gradPptx = Semagram.exportNativePptx(gradDsl, Semagram.themes.original);
assert.ok(gradPptx && gradPptx.shapeCount > 0, "gradient rect must export to PPTX");
const gradZip = path.join(os.tmpdir(), `semagram-grad-${process.pid}-${Date.now()}.pptx`);
fs.writeFileSync(gradZip, Buffer.from(await gradPptx.bytes.arrayBuffer()));
const gradSlide = readZip(gradZip).get("ppt/slides/slide1.xml").toString("utf8");
assert.ok(gradSlide.includes("<a:gradFill>") && gradSlide.includes('ang="0"') && gradSlide.includes('ang="5400000"'), "PPTX must carry a native gradient fill for gradient rects");
fs.rmSync(gradZip, { force: true });

const lineDsl = `canvas w=200 h=100 bg=#ffffff
def badge x=0 y=0
  rect x=\${x} y=\${y} w=20 h=10 rx=0 fill=#fde68a stroke=none
end
use badge id=b1 x=20 y=20
row x=10 y=50 gap=8
  rect id=r1 w=20 h=10
  rect id=r2 w=20 h=10
end
text id=t1 x=10 y=90 size=12 text="hi"`;
const lineDoc = Semagram.parse(lineDsl);
const lineOf = id => lineDoc.items.find(i => i.id === id)?.line;
assert.equal(lineDoc.items.find(i => i.type === "rect" && i.attrs.x === "20")?.line, 3, "a macro-expanded element must point at its def body line");
assert.equal(lineOf("r1"), 7, "a row child must keep its source line");
assert.equal(lineOf("r2"), 8, "a row child must keep its source line");
assert.equal(lineOf("t1"), 10, "lines after a layout block must keep their source line");

// 15. font passthrough: a literal family name reaches SVG, keywords still map to the declared faces
const customFontSvg = Semagram.compile(`canvas w=260 h=90 bg=#ffffff font="Comic Sans MS"\ntext x=12 y=28 size=13 text="Handwritten"\ntext x=12 y=52 size=13 font=arial text="Plain"`, Semagram.themes.original).svg;
assert.ok(customFontSvg.includes('font-family="Comic Sans MS"'), "a literal canvas font must pass through as font-family");
assert.ok(/font-family="Arial[^"]*"[^>]*>Plain/.test(customFontSvg), "a keyword element font still overrides a literal canvas font");
const customElemSvg = Semagram.compile(`canvas w=260 h=90 bg=#ffffff\ntext x=12 y=28 size=13 font="Segoe Print" text="Hand"`, Semagram.themes.original).svg;
assert.ok(customElemSvg.includes('font-family="Segoe Print"'), "a literal element font must pass through as font-family");

// 16. ellipse rot, arrow_width, linecap, blur and math style commands
const extraDsl = `canvas w=320 h=200 bg=#ffffff
ellipse id=e1 cx=60 cy=50 rx=30 ry=12 fill=#fecaca solid=1 stroke=#b91c1c sw=1.5 rot=-25 dash="4,3"
path id=p1 d="M 10 100 L 90 100" stroke=#1f2937 sw=2 arrow=end arrow_size=8 arrow_width=1.5 linecap=butt
text id=t1 x=10 y=140 size=14 blur=1.2 text="Soft"
math id=m1 x=10 y=175 size=16 expr="\\mathcal{L}_{g} + \\mathbb{R}^{d} + \\mathrm{KL} + \\mathbf{x}"`;
const extraRes = Semagram.compile(extraDsl, Semagram.themes.original);
assert.equal(extraRes.errors.length, 0, `extra compile errors: ${extraRes.errors.join("; ")}`);
const esvg = extraRes.svg;
assert.ok(/<ellipse cx="60" cy="50" rx="30" ry="12" fill="#fecaca" transform="rotate\(-25 60 50\)" data-prim="ellipse"\/>/.test(esvg), "ellipse rot must rotate the ellipse around its centre");
assert.ok(/stroke-dasharray="4,3"[^>]*transform="rotate\(-25 60 50\)"/.test(esvg), "rotated ellipse stroke must share the rotation");
assert.ok(esvg.includes('markerWidth="8"') && esvg.includes('M 0 -0.40 L 9 5 L 0 10.40 z'), "arrow_width must widen the arrowhead");
assert.ok(/stroke-linecap="butt"/.test(esvg), "linecap must reach the SVG");
assert.ok(/<filter id="fb_1_2"[^>]*><feGaussianBlur stdDeviation="1.2"\/><\/filter>/.test(esvg) && /filter="url\(#fb_1_2\)"/.test(esvg), "blur must emit a Gaussian filter");
assert.ok(esvg.includes("ℒ") && esvg.includes("ℝ"), "\\mathcal and \\mathbb must render script and blackboard glyphs");
assert.ok(/font-style="normal"[^>]*>KL/.test(esvg), "\\mathrm must render upright");
assert.ok(/font-weight="700"[^>]*font-style="normal"[^>]*>x/.test(esvg), "\\mathbf must render bold upright");
const extraPptx = Semagram.exportNativePptx(extraDsl, Semagram.themes.original);
assert.ok(extraPptx && extraPptx.shapeCount > 0, "new attributes must export to PPTX");

// 17. math font selection, wave area fill, single-row heatmap
const atom2Dsl = `canvas w=320 h=180 bg=#ffffff
math id=m1 x=10 y=24 size=16 font=arial expr="\\mathcal{L}_{g} + x"
wave id=w1 x=10 y=40 w=140 h=50 frame=0 area=1 area_fill=#16a34a area_opacity=0.3 cycles=1
heatmap id=h1 x=170 y=40 w=60 h=40 cols=3 rows=1 values="1,2,3"`;
const atom2Res = Semagram.compile(atom2Dsl, Semagram.themes.original);
assert.equal(atom2Res.errors.length, 0, `wave/math/heatmap compile errors: ${atom2Res.errors.join("; ")}`);
assert.ok(/font-family="Arial[^"]*"[^>]*>ℒ/.test(atom2Res.svg), "math font= must switch the math glyph family");
assert.ok(/fill="#16a34a" fill-opacity="0.3" stroke="none"/.test(atom2Res.svg), "wave area=1 must fill the envelope under the curve");
assert.equal((atom2Res.svg.match(/<rect (?:data-prim="heatmap" )?x="\d+\.\d" y="40\.0" width="19\.0" height="21\.0"/g) || []).length, 3, "a single-row heatmap must render one row of three cells");
const atom2Pptx = Semagram.exportNativePptx(atom2Dsl, Semagram.themes.original);
assert.ok(atom2Pptx && atom2Pptx.shapeCount > 0, "wave area fill must export to PPTX");

// 18. text horizontal compression (scale_x) and uppercase Greek math symbols
const sxDsl = `canvas w=200 h=70 bg=#ffffff
text x=20 y=30 size=14 scale_x=0.82 text="Condensed"
text x=20 y=50 size=14 rot=-90 scale_x=0.8 text="Turned"
math x=120 y=30 size=14 expr="\\Gamma + \\Lambda + \\Pi + \\Psi"`;
const sxRes = Semagram.compile(sxDsl, Semagram.themes.original);
assert.equal(sxRes.errors.length, 0, `scale_x compile errors: ${sxRes.errors.join("; ")}`);
assert.ok(sxRes.svg.includes('transform="translate(20, 30) scale(0.82, 1) translate(-20, -30)"'), "scale_x must compress glyphs around the anchor x");
assert.ok(sxRes.svg.includes('transform="translate(20, 50) rotate(-90) scale(0.8, 1)"'), "scale_x must compose with rot along the baseline");
assert.ok(sxRes.svg.includes("Γ") && sxRes.svg.includes("Λ") && sxRes.svg.includes("Π") && sxRes.svg.includes("Ψ"), "uppercase Greek commands must normalize");

// 19. donut/pie chart atoms, italic text, escaped dollar, angle/circ math
const chartDsl = `canvas w=240 h=170 bg=#ffffff
donut cx=70 cy=70 r=40 ri=22 values="3,1" colors=#2f62b5,#e08a3c pct=1 center="75%"
pie cx=180 cy=70 r=36 values="1,1,2" colors=#2f62b5,#e08a3c,#5aa469
text x=10 y=140 size=13 italic=1 text="Italic \\$5 and {#b91c1c:red}"
math x=10 y=158 size=13 expr="\\angle 1 = 50^\\circ"`;
const chartRes = Semagram.compile(chartDsl, Semagram.themes.original);
assert.equal(chartRes.errors.length, 0, `chart compile errors: ${chartRes.errors.join("; ")}`);
assert.equal((chartRes.svg.match(/<path d="M [^"]+ A 40 40 0 [01] 1 [^"]+ L [^"]+ A 22 22 0 [01] 0 [^"]+ Z"/g) || []).length, 2, "donut must emit one annular sector per value");
assert.equal((chartRes.svg.match(/<path d="M [^"]+ A 36 36 0 [01] 1 [^"]+ L [^"]+ Z"/g) || []).length, 3, "pie must emit one wedge per value");
assert.ok(chartRes.svg.includes(">75%<"), "donut center label must render");
assert.ok(/font-style="italic"[^>]*>Italic \$5 and /.test(chartRes.svg), "italic=1 must italicise and \$ must stay literal");
assert.ok(chartRes.svg.includes("∠") && chartRes.svg.includes("∘"), "\\angle and \\circ must normalize");
const chartPptx = Semagram.exportNativePptx(chartDsl, Semagram.themes.original);
assert.ok(chartPptx && chartPptx.shapeCount > 0, "donut/pie must export to PPTX");

// 20. canvas-level default corner radius for rect/zone
const sharpDsl = `canvas w=160 h=80 bg=#ffffff rect_rx=0
rect id=r1 x=10 y=10 w=40 h=20 fill=#eef2ff stroke=#3730a3
rect id=r2 x=60 y=10 w=40 h=20 rx=6 fill=#eef2ff stroke=#3730a3`;
const sharpRes = Semagram.compile(sharpDsl, Semagram.themes.original);
assert.equal(sharpRes.errors.length, 0, `rect_rx compile errors: ${sharpRes.errors.join("; ")}`);
assert.ok(/<rect x="10" y="10" width="40" height="20" rx="0"/.test(sharpRes.svg), "canvas rect_rx=0 must make rects sharp by default");
assert.ok(/<rect x="60" y="10" width="40" height="20" rx="6"/.test(sharpRes.svg), "an explicit rx must still win over canvas rect_rx");

// 21. element-level opacity and per-word underline rich spans
const opDsl = `canvas w=200 h=120 bg=#ffffff
path id=p1 d="M 10 20 L 90 20" stroke=#1f2937 sw=2 opacity=0.35
line id=l1 x1=10 y1=40 x2=90 y2=40 stroke=#1f2937 opacity=0.4
rect id=r1 x=10 y=50 w=40 h=20 fill=#eef2ff stroke=#3730a3 opacity=0.5
circle id=c1 cx=100 cy=60 r=10 fill=#fecaca opacity=0.6
poly id=g1 pts="10,90 40,90 25,110" fill=#e0e7ff opacity=0.7
text id=t1 x=10 y=115 size=12 text="see {u:this} word"`;
const opRes = Semagram.compile(opDsl, Semagram.themes.original);
assert.equal(opRes.errors.length, 0, `opacity compile errors: ${opRes.errors.join("; ")}`);
assert.ok(/<path d="M 10 20 L 90 20"[^>]*opacity="0.35"/.test(opRes.svg), "path opacity must reach the SVG");
assert.ok(/<line x1="10" y1="40" x2="90" y2="40"[^>]*opacity="0.4"/.test(opRes.svg), "line opacity must reach the SVG");
assert.ok(/<rect x="10" y="50" width="40" height="20"[^>]*opacity="0.5"/.test(opRes.svg), "rect opacity must reach the SVG");
assert.ok(/<circle cx="100" cy="60" r="10"[^>]*opacity="0.6"/.test(opRes.svg), "circle opacity must reach the SVG");
assert.ok(/<polygon points="10,90 40,90 25,110"[^>]*opacity="0.7"/.test(opRes.svg), "poly opacity must reach the SVG");
assert.ok(opRes.svg.includes('<tspan text-decoration="underline">this</tspan>'), "{u:word} must underline only that span");

// 22. arithmetic inside macro placeholders
const macroArith = `canvas w=300 h=120 bg=#ffffff
def cell x=10 y=10 cw=40 gap=6
  rect id=box x=\${x} y=\${y} w=\${cw} h=20 fill=#eef2ff stroke=#3730a3 rx=0
  rect id=box2 x=\${x+cw+gap} y=\${y} w=\${cw} h=20 fill=#fef3c7 stroke=#b45309 rx=0
  rect id=box3 x=\${x+(cw+gap)*2} y=\${y} w=\${cw} h=20 fill=#dcfce7 stroke=#15803d rx=0
end
use cell x=10 y=10 cw=40 gap=6`;
const macroRes = Semagram.compile(macroArith, Semagram.themes.original);
assert.equal(macroRes.errors.length, 0, `macro arithmetic compile errors: ${macroRes.errors.join("; ")}`);
assert.ok(/<rect x="56" y="10" width="40" height="20"/.test(macroRes.svg), "x+cw+gap must evaluate to 56");
assert.ok(/<rect x="102" y="10" width="40" height="20"/.test(macroRes.svg), "x+(cw+gap)*2 must evaluate to 102");

// 23. blurred horizontal line keeps its arrow marker (filter region must not collapse)
const blurLineDsl = `canvas w=200 h=80 bg=#ffffff
line id=l1 x1=20 y1=40 x2=160 y2=40 stroke=#1f2937 sw=2 blur=1 arrow=end
path id=p1 d="M 20 60 L 160 60" stroke=#1f2937 sw=2 blur=1 arrow=end`;
const blurLineRes = Semagram.compile(blurLineDsl, Semagram.themes.original);
assert.equal(blurLineRes.errors.length, 0, `blur line compile errors: ${blurLineRes.errors.join("; ")}`);
const fbb = [...blurLineRes.svg.matchAll(/<filter id="fbb_\d+" filterUnits="userSpaceOnUse" x="[^"]+" y="[^"]+" width="[^"]+" height="([^"]+)"/g)].map(m => Number(m[1]));
assert.equal(fbb.length, 2, "blurred line and path must each get a userSpaceOnUse filter");
assert.ok(fbb.every(h => h > 20), `blurred horizontal line filter height must stay positive (got ${fbb.join(",")})`);

// 24. heatmap gap/rx/pad/colors controls
const hmDsl = `canvas w=200 h=120 bg=#ffffff
heatmap id=h1 x=10 y=10 w=80 h=80 cols=2 rows=2 values="0,1,1,0" gap=0 rx=0 pad=0 colors=#ffffff,#08306b`;
const hmRes = Semagram.compile(hmDsl, Semagram.themes.original);
assert.equal(hmRes.errors.length, 0, `heatmap compile errors: ${hmRes.errors.join("; ")}`);
assert.ok(/<rect (?:data-prim="heatmap" )?x="10\.0" y="10\.0" width="40\.0" height="40\.0" fill="rgb\(255,255,255\)" rx="0"\/>/.test(hmRes.svg), "heatmap gap=0/rx=0/colors= must paint a full-bleed white cell");
assert.ok(/<rect (?:data-prim="heatmap" )?x="50\.0" y="10\.0" width="40\.0" height="40\.0" fill="rgb\(8,48,107\)" rx="0"\/>/.test(hmRes.svg), "heatmap colors= must interpolate to the last stop");
const hmBlur = Semagram.compile(`canvas w=120 h=60 bg=#ffffff
heatmap id=h1 x=10 y=10 w=80 h=40 cols=4 rows=2 values="0,1,1,0,0.5,0.5,0.5,0.5" blur=0.8`, Semagram.themes.original);
assert.ok(/<g filter="url\(#fb_0_8\)"><rect data-prim="heatmap"/.test(hmBlur.svg), "heatmap blur= must wrap the cells in a Gaussian filter group");

// 25. embedded photo assets (photos stay bitmaps, never mosaicked into colour grids)
const assetDsl = `canvas w=120 h=80 bg=#ffffff
asset id=ph x=10 y=10 w=60 h=50 src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==" fit=cover clip=round rx=6
text x=10 y=72 size=10 text="photo"`;
const assetRes = Semagram.compile(assetDsl, Semagram.themes.original);
assert.equal(assetRes.errors.length, 0, `asset compile errors: ${assetRes.errors.join("; ")}`);
assert.ok(/<image href="data:image\/png;base64,/.test(assetRes.svg), "asset must emit an embedded <image>");
assert.ok(assetRes.svg.includes('clip-path="url(#cp_10_10_60)"'), "asset clip=round must emit a clipPath");
const stretchRes = Semagram.compile(`canvas w=120 h=80 bg=#ffffff
asset id=ph x=10 y=10 w=60 h=50 src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==" fit=stretch`, Semagram.themes.original);
assert.ok(stretchRes.svg.includes('preserveAspectRatio="none"'), "asset fit=stretch must not preserve aspect ratio");
const assetPptx = Semagram.exportNativePptx(assetDsl, Semagram.themes.original);
assert.ok(assetPptx && assetPptx.shapeCount > 0, "asset must export to PPTX");

// 26. stroke-only ellipse, bold rich span, escaped braces in math
const miscDsl = `canvas w=200 h=100 bg=#ffffff
ellipse id=e1 cx=40 cy=40 rx=20 ry=12 fill=none stroke=#b91c1c sw=1.5
text x=10 y=70 size=12 text="a {b:bold} word"
math x=10 y=92 size=13 expr="\\{x\\} + 1"`;
const miscRes = Semagram.compile(miscDsl, Semagram.themes.original);
assert.equal(miscRes.errors.length, 0, `misc compile errors: ${miscRes.errors.join("; ")}`);
assert.ok(!miscRes.svg.includes("<radialGradient"), "ellipse fill=none must not emit a radial gradient");
assert.ok(/<ellipse cx="40" cy="40" rx="20" ry="12" fill="none" stroke="#b91c1c"/.test(miscRes.svg), "ellipse fill=none must draw the stroke only");
assert.ok(miscRes.svg.includes('<tspan font-weight="700">bold</tspan>'), "{b:word} must render a bold span");
assert.ok(miscRes.svg.includes(">{<") && miscRes.svg.includes(">}<"), "escaped braces in math must render as glyphs");

// 27. \mathit{} renders multi-character italic math
const itDsl = `canvas w=160 h=40 bg=#ffffff
math x=10 y=24 size=14 expr="E_{\\mathit{CLS}} + \\mathit{mal}"`;
const itRes = Semagram.compile(itDsl, Semagram.themes.original);
assert.equal(itRes.errors.length, 0, `mathit compile errors: ${itRes.errors.join("; ")}`);
assert.ok(/font-style="italic"[^>]*>CLS</.test(itRes.svg), "\mathit{CLS} must render multi-character italic");
assert.ok(/font-style="italic"[^>]*>mal</.test(itRes.svg), "\mathit{mal} must render italic");

// 28. macro origin tracking, stroked math accents, and \left./\right. delimiters
const macroDsl = `canvas w=200 h=120 bg=#ffffff
def chip x=10 y=10 w=40 h=20
  rect x=\${x} y=\${y} w=\${w} h=\${h} rx=0 fill=#dbeafe stroke=none
  text x=\${x+4} y=\${y+14} size=10 text="c"
end
use chip x=20 y=30
use chip x=120 y=70`;
const macroDoc = Semagram.parse(macroDsl);
const macroItems = macroDoc.items.filter(i => i.macro);
assert.equal(macroItems.length, 4, "macro-expanded atoms must carry their origin");
assert.deepEqual([...new Set(macroItems.map(i => i.macro.useLine))], [6, 7], "macro origin must point at the use line");
assert.deepEqual([...new Set(macroItems.map(i => i.macro.name))], ["chip"], "macro origin must name the macro");
assert.ok(macroDoc.items.every(i => i.macro || i.type === "canvas"), "only macro-expanded atoms carry macro origin");
const accentDsl = `canvas w=220 h=80 bg=#ffffff
math x=10 y=30 size=16 expr="\\hat{y} + \\bar{x} + \\tilde{z} + \\vec{v}"
math x=10 y=60 size=16 expr="\\left( a \\right. + \\left. b \\right)"`;
const accentRes = Semagram.compile(accentDsl, Semagram.themes.original);
assert.equal(accentRes.errors.length, 0, `accent compile errors: ${accentRes.errors.join("; ")}`);
assert.ok(!accentRes.svg.includes("ˆ") && !accentRes.svg.includes("˜"), "accents must be stroked, not font combining marks");
assert.equal((accentRes.svg.match(/stroke-linejoin="round"\/>/g) || []).length >= 2, true, "hat and vec must draw as stroked paths");
assert.ok(/<line [^>]*stroke-linecap="round"\/>/.test(accentRes.svg), "\\bar must draw as a stroked line");
assert.ok(!accentRes.svg.includes(">. <") && !accentRes.svg.includes(">.<"), "\\left./\\right. must not leave a literal period");

// 29. text stroke (faux-bold), pixel-sigma ellipse blur, and arrow_units=px
const weightDsl = `canvas w=240 h=120 bg=#ffffff
text x=10 y=24 size=14 text="heavy" stroke=#111827 sw=0.5
ellipse cx=60 cy=70 rx=20 ry=10 fill=#fbe9a8 solid=1 blur=0.3 stroke=#b45309 sw=1
line x1=120 y1=30 x2=200 y2=30 stroke=#111827 sw=3 arrow=end arrow_size=9 arrow_units=px
line x1=120 y1=60 x2=200 y2=60 stroke=#111827 sw=1.5 arrow=end`;
const weightRes = Semagram.compile(weightDsl, Semagram.themes.original);
assert.equal(weightRes.errors.length, 0, `weight compile errors: ${weightRes.errors.join("; ")}`);
assert.ok(/<text[^>]*stroke="#111827" stroke-width="0.50" stroke-linejoin="round" paint-order="stroke"/.test(weightRes.svg), "text stroke= must thicken glyphs behind the fill");
assert.ok(!/<ellipse[^>]*filter="url\(#f_blur/.test(weightRes.svg), "ellipse blur must not use the quantised glow filter");
assert.ok(/<g filter="url\(#fbb_\d+\)"><ellipse cx="60" cy="70" rx="20" ry="10" fill="#fbe9a8" data-prim="ellipse"\/><ellipse cx="60" cy="70" rx="20" ry="10" fill="none" stroke="#b45309"/.test(weightRes.svg), "ellipse blur must wrap fill and stroke in one pixel-sigma filter");
assert.ok(/<filter id="fbb_\d+" filterUnits="userSpaceOnUse"[^>]*><feGaussianBlur stdDeviation="0.3"\/>/.test(weightRes.svg), "ellipse blur=0.3 must be sigma 0.3, not a quantised glow");
assert.ok(/<marker id="arr_111827_9_px"[^>]*markerUnits="userSpaceOnUse"/.test(weightRes.svg), "arrow_units=px must pin the marker to user units");
assert.ok(/<marker id="arr_111827" viewBox="0 0 10 10"[^>]*markerWidth="6"/.test(weightRes.svg), "default markers must stay stroke-width scaled");

// 30. math script metrics / blur / opacity, asset opacity, and the extended icon set
const scriptDsl = `canvas w=240 h=120 bg=#ffffff
math x=10 y=30 size=16 expr="x_i^2" script_scale=0.72 script_drop=0.3 script_raise=0.5
math x=10 y=60 size=16 expr="a-b" blur=0.4 opacity=0.8
asset x=120 y=10 w=40 h=30 opacity=0.5 blur=0.5 src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="`;
const scriptRes = Semagram.compile(scriptDsl, Semagram.themes.original);
assert.equal(scriptRes.errors.length, 0, `script compile errors: ${scriptRes.errors.join("; ")}`);
assert.ok(/font-size="11\.52"/.test(scriptRes.svg), "script_scale=0.72 must size the script at 0.72 of 16px");
assert.ok(/y="4\.8"/.test(scriptRes.svg), "script_drop=0.3 must drop the subscript by 0.3 of the base size");
assert.ok(/y="-8\.0"/.test(scriptRes.svg), "script_raise=0.5 must raise the superscript by 0.5 of the base size");
assert.ok(scriptRes.svg.includes(">a−b<"), "a hyphen in math must render as a minus sign");
assert.ok(/<g opacity="0\.8" filter="url\(#fbb_\d+\)"><g transform="translate\([^)]*\)">/.test(scriptRes.svg), "math must honour blur= and opacity=, with the page-space filter outside the translate group");
assert.ok(/<image [^>]*opacity="0\.5" filter="url\(#fbb_\d+\)"/.test(scriptRes.svg), "asset must honour opacity= and blur=");
const iconNames = ["cloud","recycle","trophy","question","pencil","thumbs_up","thumbs_down","docs","microscope","angry","heart","star","snowflake","hourglass","eye","target","flag","key","link","bell","calendar","folder","download","upload","chat","mail","lightning","wifi","battery","video","music","image"];
const iconDsl = `canvas w=400 h=200 bg=#ffffff\n` + iconNames.map((n, i) => `icon kind=${n} x=${(i % 8) * 48 + 10} y=${Math.floor(i / 8) * 48 + 10} size=24`).join("\n");
const iconRes = Semagram.compile(iconDsl, Semagram.themes.original);
assert.equal(iconRes.errors.length, 0, `icon compile errors: ${iconRes.errors.join("; ")}`);
assert.equal((iconRes.svg.match(/<g data-prim="icon" transform="translate\(/g) || []).length >= iconNames.length, true, "every icon must emit a marked glyph group (data-prim=icon)");
assert.ok(!iconRes.svg.includes("undefined"), "no icon may emit undefined geometry");

// 31. canvas-level blur and arrow_color
const canvasBlurDsl = `canvas w=160 h=80 bg=#ffffff blur=0.6
line x1=20 y1=30 x2=120 y2=30 stroke=#64748b sw=2 arrow=end arrow_size=8 arrow_color=#111827`;
const canvasBlurRes = Semagram.compile(canvasBlurDsl, Semagram.themes.original);
assert.equal(canvasBlurRes.errors.length, 0, `canvas blur compile errors: ${canvasBlurRes.errors.join("; ")}`);
assert.ok(/<filter id="fb_canvas" filterUnits="userSpaceOnUse" x="0" y="0" width="160" height="80"><feGaussianBlur stdDeviation="0\.6"\/><\/filter>/.test(canvasBlurRes.svg), "canvas blur= must emit a canvas-sized filter");
assert.ok(/<g filter="url\(#fb_canvas\)"><g id="layer_back">/.test(canvasBlurRes.svg), "canvas blur= must wrap the drawing layers");
assert.ok(/marker-end="url\(#arr_111827_8\)"/.test(canvasBlurRes.svg), "arrow_color= must colour the marker independently of the stroke");

// 32. chart atoms: horizontal bars, label size/colour, heatmap axis labels + colorbar, math symbols
const chart2Dsl = `canvas w=420 h=220 bg=#ffffff
bars x=10 y=10 w=120 h=90 values="0.9,0.6,0.3" labels="a,b,c" dir=h label_size=11 label_color=#334155
curve x=150 y=10 w=120 h=90 values="0.9,0.6,0.4" labels="1,2,3" xlabel="step" label_size=11
heatmap x=300 y=10 w=80 h=60 cols=3 rows=2 values="0,1,2,3,4,5" xlabels="x1,x2,x3" ylabels="r1,r2" colorbar=1 label_size=8
math x=10 y=150 size=14 expr="A \\top B \\mid C \\perp D \\propto E \\Rightarrow F \\ell \\hbar \\emptyset \\otimes \\int \\degree"`;
const chart2Res = Semagram.compile(chart2Dsl, Semagram.themes.original);
assert.equal(chart2Res.errors.length, 0, `chart compile errors: ${chart2Res.errors.join("; ")}`);
assert.ok(/<rect x="56" y="[^"]+" width="[^"]+" height="[^"]+" rx="2" fill="#94a3b8"/.test(chart2Res.svg), "bars dir=h must grow from the left axis");
assert.ok(chart2Res.svg.includes('font-size="11" font-weight="600"'), "bars label_size= must size the value labels");
assert.ok(chart2Res.svg.includes('fill="#334155"'), "bars label_color= must colour the category labels");
assert.ok(chart2Res.svg.includes(">x1<") && chart2Res.svg.includes(">r2<"), "heatmap xlabels/ylabels must render");
assert.ok(chart2Res.svg.includes(">5<") && chart2Res.svg.includes(">0<"), "heatmap colorbar=1 must label the value range");
for (const sym of ["⊤", "|", "⊥", "∝", "⇒", "ℓ", "ℏ", "∅", "⊗", "∫", "°"]) {
  assert.ok(chart2Res.svg.includes(sym), `math symbol ${sym} must render`);
}

// 33. math faux-bold stroke, tokens atom, canvas snap grid
const tokDsl = `canvas w=300 h=120 bg=#ffffff snap=4
tokens x=13 y=11 items="[CLS],the,cat,[SEP]" colors="#dbeafe,#fde68a" w=40 h=20 gap=4 size=10
math x=10 y=80 size=16 expr="\\mathcal{L} = -\\log p" stroke=#111827 sw=0.4`;
const tokRes = Semagram.compile(tokDsl, Semagram.themes.original);
assert.equal(tokRes.errors.length, 0, `tokens compile errors: ${tokRes.errors.join("; ")}`);
assert.equal((tokRes.svg.match(/rx="4" fill="#dbeafe" stroke="#111827" stroke-width="1.2"/g) || []).length, 2, "tokens must alternate the given colours");
assert.ok(tokRes.svg.includes(">[CLS]<") && tokRes.svg.includes(">[SEP]<"), "tokens must render every item label");
assert.ok(/<rect x="12\.0" y="12\.0" width="40" height="20"/.test(tokRes.svg), "canvas snap=4 must round geometry to the grid");
assert.ok(tokRes.svg.includes(">−log<"), "\log must render as an upright function name, not a stray backslash");
assert.ok(/<g stroke="#111827" stroke-width="0\.40" stroke-linejoin="round" paint-order="stroke"><g transform="translate\(/.test(tokRes.svg), "math stroke= must thicken the formula behind the fill");
const tokPptx = Semagram.exportNativePptx(tokDsl, Semagram.themes.original);
assert.ok(tokPptx && tokPptx.shapeCount > 0 && !(tokPptx.issues || []).length, `tokens must export to native PPTX shapes: ${JSON.stringify((tokPptx?.issues || []).slice(0, 2))}`);

// 34. lint: rich-text markers are stripped in warnings, and text past the canvas edge is flagged
const overflowDsl = `canvas w=200 h=80 bg=#ffffff
text x=190 y=30 size=12 text="a label that runs off the right edge"
text x=10 y=60 size=12 text="{#ff0000:red} {b:bold} ok"`;
const overflowLint = Semagram.lint(overflowDsl);
assert.ok(overflowLint.some(w => /越界: text/.test(w)), `lint must flag text past the canvas edge: ${overflowLint.join(" | ")}`);
assert.ok(!overflowLint.some(w => /\{#ff0000/.test(w)), "lint warnings must not print raw rich-text markers");

// 35. \sum with an upper limit renders both limits and leaves no literal ^{
const sumRes = Semagram.compile(`canvas w=200 h=60 bg=#ffffff\nmath x=10 y=40 size=16 expr="N = \\sum_{k=1}^{3} n_k"`, Semagram.themes.original);
assert.equal(sumRes.errors.length, 0, `sum compile errors: ${sumRes.errors.join("; ")}`);
assert.ok(!sumRes.svg.includes("^{") && !sumRes.svg.includes(">^<"), "\\sum_{}^{} must parse the upper limit");
assert.ok(sumRes.svg.includes(">3<") && sumRes.svg.includes(">k<"), "\\sum must render both limits");

// 36. round 8 drawing gaps: dashoffset on all rounded shapes, configurable shadow, radial gradient,
// text/math halo, and the generic badge atom (SVG + native PPTX)
const r8Dsl = `canvas w=520 h=360 bg=#ffffff
rect id=r1 x=20 y=20 w=120 h=40 rx=8 fill=#dbeafe stroke=#1e3a8a sw=1.5 dash="6,4" dashoffset=3 shadow="4,6,8,0.25"
zone id=z1 x=20 y=80 w=120 h=50 rx=10 fill=#f8fafc stroke=#64748b dash="5,3" dashoffset=2 shadow=1
circle id=c1 cx=200 cy=50 r=24 fill=radial:#ffffff->#1d4ed8 stroke=#1e3a8a sw=1.5 dash="4,2" dashoffset=1.5 shadow="2,2,3,0.18"
ellipse id=e1 cx=290 cy=50 rx=40 ry=24 fill=radial:#fde68a->#f97316 stroke=#b45309 sw=1.2 dash="5,3" dashoffset=2
text id=t1 x=20 y=170 size=16 color=#111827 halo=#ffffff text="Halo text"
text id=t2 x=20 y=200 size=16 color=#111827 halo=#fef08a shadow="3,3,4,0.3" text="Halo shadow"
math id=m1 x=20 y=240 size=18 expr="E = mc^2" halo=#ffffff shadow=1
badge id=b1 x=20 y=280 w=90 h=22 text="OSS" fill=#1d4ed8 color=#ffffff size=11 rx=11
badge id=b2 x=130 y=280 w=110 h=22 text="MIT" fill=#dcfce7 color=#166534 size=11 rx=4 icon=check stroke=#16a34a sw=1
badge id=b3 x=260 y=280 text="Auto" fill=#fef3c7 color=#92400e size=11 icon=star`;
const r8Res = Semagram.compile(r8Dsl, Semagram.themes.original);
assert.equal(r8Res.errors.length, 0, `round 8 compile errors: ${r8Res.errors.join("; ")}`);
const r8Svg = r8Res.svg;
assert.ok(/<rect x="20" y="20" width="120" height="40" rx="8"[^>]*stroke-dashoffset="3"/.test(r8Svg), "rect dashoffset must reach the SVG");
assert.ok(/<rect x="20" y="80" width="120" height="50" rx="10"[^>]*stroke-dashoffset="2"/.test(r8Svg), "zone dashoffset must reach the SVG");
assert.ok(/<circle cx="200" cy="50" r="24"[^>]*stroke-dasharray="4,2" stroke-dashoffset="1.5"/.test(r8Svg), "circle dashoffset must reach the SVG");
assert.ok(/<ellipse cx="290" cy="50" rx="40" ry="24" fill="none"[^>]*stroke-dashoffset="2"/.test(r8Svg), "ellipse dashoffset must reach the SVG");
assert.ok(/<filter id="sh_\d+" filterUnits="userSpaceOnUse"[^>]*><feGaussianBlur in="SourceAlpha" stdDeviation="8"\/><feOffset dx="4" dy="6" result="off"\/><feFlood flood-color="#0f172a" flood-opacity="0\.25"\/><feComposite in2="off" operator="in"\/><feMerge>/.test(r8Svg), "shadow=\"dx,dy,blur,opacity\" must emit a padded feGaussianBlur+feOffset+feMerge filter");
assert.ok(/<g filter="url\(#sh_\d+\)"><rect x="20" y="20" width="120" height="40" rx="8"/.test(r8Svg), "rect shadow must wrap the shape in its filter group");
assert.ok(/<filter id="sh_\d+"[^>]*><feGaussianBlur in="SourceAlpha" stdDeviation="3"\/><feOffset dx="2" dy="2" result="off"\/><feFlood flood-color="#0f172a" flood-opacity="0\.18"\/>/.test(r8Svg), "shadow=1 must use the 2,2,3,0.18 default");
assert.ok(/<g filter="url\(#sh_\d+\)"><text[^>]*fill="#fef08a" stroke="#fef08a"[^>]*>Halo shadow<\/text>/.test(r8Svg), "text shadow must wrap the halo+fill text");
assert.ok(/<g filter="url\(#sh_\d+\)"><g data-prim="math" data-size="[^"]+"><g><g transform="translate\(20\.0, 240\.0\)">/.test(r8Svg), "math shadow must wrap the formula group");
assert.ok(/<radialGradient id="rg_\d+" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff"\/><stop offset="100%" stop-color="#1d4ed8"\/><\/radialGradient>/.test(r8Svg), "circle fill=radial:c0->c1 must emit a radialGradient");
assert.ok(/<circle cx="200" cy="50" r="24" fill="url\(#rg_\d+\)"/.test(r8Svg), "circle radial gradient must reference its gradient");
assert.ok(/<radialGradient id="rg_\d+" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fde68a"\/><stop offset="100%" stop-color="#f97316"\/><\/radialGradient>/.test(r8Svg), "ellipse fill=radial:c0->c1 must emit a radialGradient");
assert.ok(/<ellipse cx="290" cy="50" rx="40" ry="24" fill="url\(#rg_\d+\)" data-prim="ellipse"\/>/.test(r8Svg), "ellipse radial gradient must reference its gradient");
assert.ok(/<text[^>]*fill="#ffffff" stroke="#ffffff" stroke-width="2\.88" stroke-linejoin="round">Halo text<\/text><text[^>]*fill="#111827">Halo text<\/text>/.test(r8Svg), "text halo= must draw a stroked halo layer under the fill");
assert.ok(/fill="#ffffff" stroke="#ffffff" stroke-width="3\.24" stroke-linejoin="round">E<\/text>/.test(r8Svg) && /fill="#111827">E<\/text>/.test(r8Svg), "math halo= must draw a stroked halo layer under the formula");
assert.ok(/<rect x="20" y="280" width="90" height="22" rx="11" fill="#1d4ed8"\/>/.test(r8Svg), "badge must draw a rounded label");
assert.ok(/<text x="65\.0" y="294\.9"[^>]*>OSS<\/text>/.test(r8Svg), "badge must centre its text");
assert.ok(/<g transform="translate\([^)]*\) scale\([^)]*\)">/.test(r8Svg) && r8Svg.includes(">MIT<"), "badge icon= must draw the icon beside the text");
assert.ok(/<rect x="260" y="280" width="\d+(?:\.\d+)?" height="20" rx="4" fill="#fef3c7"\/>/.test(r8Svg), "badge without w= must size itself to its text and icon");
const r8Pptx = Semagram.exportNativePptx(r8Dsl, Semagram.themes.original);
assert.ok(r8Pptx && r8Pptx.shapeCount > 0, "round 8 atoms must export to native PPTX shapes");
assert.equal((r8Pptx.issues || []).length, 0, `round 8 PPTX export must have no issues: ${JSON.stringify((r8Pptx.issues || []).slice(0, 2))}`);
const r8Zip = path.join(os.tmpdir(), `semagram-r8-${process.pid}-${Date.now()}.pptx`);
fs.writeFileSync(r8Zip, Buffer.from(await r8Pptx.bytes.arrayBuffer()));
const r8Slide = readZip(r8Zip).get("ppt/slides/slide1.xml").toString("utf8");
fs.rmSync(r8Zip, { force: true });
assert.ok(/<a:outerShdw blurRad="76200" dist="\d+" dir="\d+" algn="ctr" rotWithShape="0"><a:srgbClr val="0F172A"><a:alpha val="25000"\/>/.test(r8Slide), "PPTX shadow must emit a native outerShdw with blur/dist/alpha");
assert.ok(/<a:outerShdw blurRad="28575" dist="26941" dir="2700000"[^>]*><a:srgbClr val="0F172A"><a:alpha val="18000"\/>/.test(r8Slide), "PPTX shadow=1 must use the default 2,2,3,0.18 geometry");
assert.ok(/<a:gradFill><a:gsLst><a:gs pos="0"><a:srgbClr val="FFFFFF"\/><\/a:gs><a:gs pos="100000"><a:srgbClr val="1D4ED8"\/><\/a:gs><\/a:gsLst><a:path path="circle"><a:fillToRect l="50000" t="50000" r="50000" b="50000"\/><\/a:path><\/a:gradFill>/.test(r8Slide), "PPTX radial gradient must emit gradFill with a circle path");
assert.ok(r8Slide.includes('<a:srgbClr val="FDE68A"/>') && r8Slide.includes('<a:srgbClr val="F97316"/>'), "PPTX ellipse radial gradient must carry both stops");
assert.ok(/<a:rPr[^>]*><a:ln w="36576"><a:solidFill><a:srgbClr val="FFFFFF"\/><\/a:solidFill><\/a:ln><a:solidFill><a:srgbClr val="111827"\/>/.test(r8Slide), "PPTX text halo must emit a native text outline");
assert.ok(r8Slide.includes("<a:t>OSS</a:t>") && r8Slide.includes("<a:t>MIT</a:t>") && r8Slide.includes("<a:t>Auto</a:t>"), "PPTX badge must carry its text");
const r8Trace = new Map(r8Pptx.trace.map(r => [r.id, r]));
for (const id of ["r1", "z1", "c1", "e1"]) assert.ok(r8Trace.get(id).approximations.includes("dashoffset"), `${id} dashoffset must be marked as a PPTX approximation`);
assert.ok(r8Trace.get("m1").approximations.includes("halo"), "math halo must be marked as a PPTX approximation");
assert.ok(!r8Trace.get("t1").approximations.includes("halo"), "text halo is native in PPTX and must not be marked approximate");
assert.ok(r8Trace.get("b1").shapeIds.length >= 2 && r8Trace.get("b2").shapeIds.length >= 3, "badge must export its label, text and icon as native shapes");
// 37. canvas snap=4 also snaps text/math anchors resolved from relative anchors
const snapTextDsl = `canvas w=300 h=120 bg=#ffffff snap=4
rect id=a x=13 y=11 w=41 h=21 fill=#eee
text x=a.r+6 y=a.b+7 size=12 text="Hi"
math x=a.cx y=a.cy size=14 expr="x"`;
const snapTextRes = Semagram.compile(snapTextDsl, Semagram.themes.original);
assert.equal(snapTextRes.errors.length, 0, `snap text compile errors: ${snapTextRes.errors.join("; ")}`);
const snapTextTag = /<text[^>]*x="([\d.]+)" y="([\d.]+)"[^>]*>Hi<\/text>/.exec(snapTextRes.svg);
assert.ok(snapTextTag && Number(snapTextTag[1]) % 4 === 0 && Number(snapTextTag[2]) % 4 === 0, `snap=4 must snap relative text anchors (got ${snapTextTag?.[1]},${snapTextTag?.[2]})`);
const snapMathTag = /<g data-prim="math" data-size="14"><g[^>]*><g transform="translate\(([\d.]+), ([\d.]+)\)"/.exec(snapTextRes.svg);
assert.ok(snapMathTag && Number(snapMathTag[1]) % 4 === 0 && Number(snapMathTag[2]) % 4 === 0, `snap=4 must snap relative math anchors (got ${snapMathTag?.[1]},${snapMathTag?.[2]})`);

// 38. chart label options: heatmap label_pad + pad=0 xlabels, bars label_w, curve yticks/marker
const chartOptDsl = `canvas w=300 h=140 bg=#ffffff
heatmap x=20 y=20 w=80 h=60 cols=3 rows=2 pad=0 xlabels="a,b,c" ylabels="r1,r2" label_size=10 label_pad=6
bars x=10 y=10 w=140 h=80 values="0.9,0.6" labels="long,short" dir=h label_w=70
curve x=10 y=10 w=160 h=100 values="0.9,0.6,0.3" yticks="0,0.5,1" marker=1`;
const chartOptRes = Semagram.compile(chartOptDsl, Semagram.themes.original);
assert.equal(chartOptRes.errors.length, 0, `chart option compile errors: ${chartOptRes.errors.join("; ")}`);
assert.ok(chartOptRes.svg.includes('y="76.0"'), "heatmap pad=0 xlabels must stay inside the heatmap/canvas");
assert.ok(chartOptRes.svg.includes('x="14.0"'), "heatmap label_pad= must offset ylabels from the grid");
assert.ok(/<rect x="80" y="[^"]+" width="53\.6"/.test(chartOptRes.svg), "bars dir=h label_w= must widen the label slot");
assert.ok(chartOptRes.svg.includes(">0.5<") && chartOptRes.svg.includes(">1<"), "curve yticks= must render y-axis tick labels");
assert.equal((chartOptRes.svg.match(/<circle /g) || []).length, 3, "curve marker=1 must draw one dot per data point");
const noMarker = Semagram.compile(`canvas w=200 h=100 bg=#ffffff\ncurve x=10 y=10 w=140 h=70 values="0.9,0.6,0.3" marker=0`, Semagram.themes.original);
assert.equal(noMarker.errors.length, 0, `curve marker=0 compile errors: ${noMarker.errors.join("; ")}`);
assert.equal((noMarker.svg.match(/<circle /g) || []).length, 0, "curve marker=0 must suppress data-point dots");

// 39. round 9 drawing gaps: grouped_bars, multi-series curve, heatmap cell labels/colorbar,
// snap exemption for data atoms, and blur floor / two-decimal sigma
const r9Dsl = `canvas w=760 h=420 bg=#ffffff
grouped_bars id=gb x=20 y=20 w=300 h=180 series="D1:78.4,75.2,76.8;D2:70.1,72.3,74.5;D3:65.0,68.2,71.4" groups="Ours,Baseline A,Baseline B" err="D1:1.2,0.8,0.9;D2:1.0,0.7,0.8;D3:1.5,1.1,1.0" colors="#0f766e,#1d4ed8,#b45309" value_labels=1 ylabel="Accuracy (%)" ymax=90 grid=1 legend=1
curve id=cv x=360 y=20 w=260 h=180 series="Ours:1.0,0.7,0.5:#0f766e;Baseline A:0.9,0.6,0.4:#1d4ed8" ymin=0.3 ymax=1.05 yticks="0.3,0.65,1.05" marker_r=4 line_sw=2.5 marker_stroke=#111827 axes=1 legend=1 labels="1,2,3" xlabel="Step"
heatmap id=hm x=20 y=240 w=120 h=90 cols=3 rows=2 values="0,1,2,3,4,5" cell_labels=1 cell_label_size=9 cell_label_color=auto colorbar=1 colorbar_title="Score" colorbar_ticks=3 colorbar_w=10
heatmap id=hmd x=200 y=240 w=120 h=90 cols=20 rows=20 gap=0 rx=0 pad=0 values="0,1,2,3,4,5" cell_labels=1 cell_label_size=4 cell_label_color=#ff0000
curve id=cv2 x=360 y=240 w=200 h=100 values="0.9,0.6,0.3" marker=0`;
const r9Res = Semagram.compile(r9Dsl, Semagram.themes.original);
assert.equal(r9Res.errors.length, 0, `round 9 compile errors: ${r9Res.errors.join("; ")}`);
const r9Svg = r9Res.svg;
// grouped_bars: 3 series x 3 groups = 9 editable bars, shared axes, error bars, labels, legend
assert.equal((r9Svg.match(/<rect data-prim="bars"/g) || []).length, 9, "grouped_bars must emit one editable rect per bar");
assert.ok(r9Svg.includes('fill="#0f766e"') && r9Svg.includes('fill="#1d4ed8"') && r9Svg.includes('fill="#b45309"'), "grouped_bars colors= must colour each series");
assert.ok(r9Svg.includes(">78.4<") && r9Svg.includes(">65<"), "grouped_bars value_labels=1 must print each bar value");
assert.ok(r9Svg.includes(">Ours<") && r9Svg.includes(">Baseline A<"), "grouped_bars groups= must label the x axis");
assert.ok(r9Svg.includes(">Accuracy (%)<"), "grouped_bars ylabel= must render a rotated y-axis label");
assert.ok(r9Svg.includes(">D1<") && r9Svg.includes(">D2<") && r9Svg.includes(">D3<"), "grouped_bars legend=1 must name every series");
assert.ok(r9Svg.includes('stroke="#e2e8f0"'), "grouped_bars grid=1 must draw horizontal grid lines");
assert.ok(r9Svg.includes(">90<"), "grouped_bars ymax= must set the top of the y axis");
assert.equal((r9Svg.match(/stroke-width="1\.1"/g) || []).length, 0, "grouped_bars err= must not hardcode 1.1px; it follows the axis stroke token");
assert.equal((r9Svg.match(/<line [^>]*stroke="#111827" stroke-width="1\.2"\/>/g) || []).length, 29, "grouped_bars err= must draw stem + two caps per bar (27) on the axis stroke token, plus the two grouped_bars axes");
// multi-series curve: two polylines, custom style, explicit y range, legend, axes=0
assert.ok(r9Svg.includes('stroke="#0f766e" stroke-width="2.5"') && r9Svg.includes('stroke="#1d4ed8" stroke-width="2.5"'), "curve series= must draw one styled polyline per series");
assert.equal((r9Svg.match(/r="4" fill="#0f766e" stroke="#111827"/g) || []).length, 3, "curve marker_r=/marker_stroke= must style every data marker");
assert.ok(r9Svg.includes(">0.3<") && r9Svg.includes(">0.65<") && r9Svg.includes(">1.05<"), "curve ymin=/ymax= must map explicit y ticks");
assert.ok(r9Svg.includes(">Ours<") && r9Svg.includes(">Baseline A<"), "curve legend=1 must name every series");
const noAxes = Semagram.compile(`canvas w=200 h=100 bg=#ffffff\ncurve x=10 y=10 w=140 h=70 series="A:0.8,0.9,0.7" axes=0 marker=0`, Semagram.themes.original);
assert.equal(noAxes.errors.length, 0, `curve axes=0 compile errors: ${noAxes.errors.join("; ")}`);
assert.equal((noAxes.svg.match(/<line /g) || []).length, 0, "curve axes=0 must omit the axis lines");
const fitRange = Semagram.compile(`canvas w=200 h=100 bg=#ffffff\ncurve x=10 y=10 w=140 h=70 series="A:0.8,0.9,0.7" yticks=3`, Semagram.themes.original);
assert.ok(!fitRange.svg.includes(">0<"), "multi-series curve must fit the data range instead of forcing a zero baseline");
// heatmap cell labels + colorbar options (sparse and dense raster mode)
assert.ok(r9Svg.includes(">Score<"), "heatmap colorbar_title= must label the colorbar");
assert.ok(r9Svg.includes(">2.5<") && r9Svg.includes(">5<") && r9Svg.includes(">0<"), "heatmap colorbar_ticks=3 must print three tick values");
assert.ok(/<rect x="148" y="[^"]+" width="10"/.test(r9Svg), "heatmap colorbar_w= must size the colorbar");
assert.ok(r9Svg.includes('fill="#ffffff"') && r9Svg.includes('fill="#111827"'), "heatmap cell_label_color=auto must pick dark/light ink per cell");
assert.equal((r9Svg.match(/<image data-prim="heatmap"/g) || []).length, 1, "dense heatmap must still rasterise its cells");
assert.equal((r9Svg.match(/fill="#ff0000"/g) || []).length, 400, "dense heatmap cell_labels=1 must still emit one <text> per cell");
// snap exemption: data atoms keep exact plot boxes; containers/text still snap; snap=0 opts out
const snapExemptDsl = `canvas w=400 h=240 bg=#ffffff snap=4
bars id=b x=13 y=11 w=121 h=83 values="0.9,0.6,0.3"
grouped_bars id=gb x=13 y=11 w=121 h=83 series="A:1,2;B:2,3" groups="g1,g2"
curve id=c x=13 y=11 w=121 h=83 values="0.9,0.6,0.3"
heatmap id=h x=13 y=11 w=121 h=83 cols=3 rows=2 values="0,1,2,3,4,5"
scatter id=s x=13 y=11 w=121 h=83
boxplot id=bp x=13 y=11 w=121 h=83 data="0.6,0.7,0.8,0.9;0.5,0.6,0.7,0.8"
radar id=r cx=201 cy=121 r=50 values="0.8,0.6,0.9,0.7"
rect id=rc x=13 y=11 w=41 h=21 fill=#eee
rect id=rc2 x=13 y=11 w=41 h=21 fill=#eee snap=0
text id=t x=13 y=11 size=12 text="Hi"`;
const snapExemptRes = Semagram.compile(snapExemptDsl, Semagram.themes.original);
assert.equal(snapExemptRes.errors.length, 0, `snap exemption compile errors: ${snapExemptRes.errors.join("; ")}`);
const snapAttrs = (id) => snapExemptRes.doc.items.find(it => it.id === id).attrs;
for (const id of ["b", "gb", "c", "h", "s", "bp"]) {
  const at = snapAttrs(id);
  assert.equal(at.x, "13", `${id} data atom x must not be snapped`);
  assert.equal(at.y, "11", `${id} data atom y must not be snapped`);
  assert.equal(at.w, "121", `${id} data atom w must not be snapped`);
  assert.equal(at.h, "83", `${id} data atom h must not be snapped`);
}
assert.equal(snapAttrs("r").cx, "201", "radar cx must not be snapped");
assert.equal(snapAttrs("r").cy, "121", "radar cy must not be snapped");
assert.equal(snapAttrs("rc").x, "12", "rect must still snap to the canvas grid");
assert.equal(snapAttrs("rc").w, "40", "rect width must still snap to the canvas grid");
assert.equal(snapAttrs("rc2").x, "13", "element-level snap=0 must opt out of canvas snap");
assert.equal(snapAttrs("t").x, "12", "text anchors must still snap to the canvas grid");
// blur=0 emits no filter; small sigmas keep two decimals and stay distinguishable
const blurZero = Semagram.compile(`canvas w=100 h=60 bg=#ffffff\nrect x=10 y=10 w=40 h=20 fill=#eee blur=0\nellipse cx=60 cy=30 rx=10 ry=8 fill=#fde68a solid=1 blur=0\ntext x=10 y=50 size=12 text="x" blur=0`, Semagram.themes.original);
assert.equal(blurZero.errors.length, 0, `blur=0 compile errors: ${blurZero.errors.join("; ")}`);
assert.ok(!/filter="url\(#(?:fb|fbb)_/.test(blurZero.svg) && !/<filter id="(?:fb|fbb)_/.test(blurZero.svg), "blur=0 must not emit any Gaussian filter");
const blurSmall = (b) => Semagram.compile(`canvas w=100 h=60 bg=#ffffff\nrect x=10 y=10 w=40 h=20 fill=#eee blur=${b}\nellipse cx=60 cy=30 rx=10 ry=8 fill=#fde68a solid=1 blur=${b}`, Semagram.themes.original).svg;
const blur01 = blurSmall("0.1"), blur02 = blurSmall("0.2"), blur015 = blurSmall("0.15");
assert.ok(/<feGaussianBlur stdDeviation="0\.1"\/>/.test(blur01) && /<feGaussianBlur stdDeviation="0\.2"\/>/.test(blur02), "blur=0.1 and blur=0.2 must emit distinct stdDeviation values");
assert.ok(/<feGaussianBlur stdDeviation="0\.15"\/>/.test(blur015), "blur=0.15 must keep two decimals");
assert.ok(/<filter id="fb_0_1"/.test(blur01) && /<filter id="fb_0_2"/.test(blur02), "small blur sigmas must get distinct filter ids");
const canvasBlurZero = Semagram.compile(`canvas w=100 h=60 bg=#ffffff blur=0\nrect x=10 y=10 w=40 h=20 fill=#eee`, Semagram.themes.original);
assert.ok(!canvasBlurZero.svg.includes("fb_canvas"), "canvas blur=0 must not emit a canvas filter");
// PPTX export: grouped_bars/curve/heatmap share the native fragment path with no issues
const r9Pptx = Semagram.exportNativePptx(r9Dsl, Semagram.themes.original);
assert.ok(r9Pptx && r9Pptx.shapeCount > 0, "round 9 atoms must export to native PPTX shapes");
assert.equal((r9Pptx.issues || []).length, 0, `round 9 PPTX export must have no issues: ${JSON.stringify((r9Pptx.issues || []).slice(0, 2))}`);
const r9Trace = new Map(r9Pptx.trace.map(r => [r.id, r]));
assert.ok(r9Trace.get("gb").shapeIds.length >= 9, "grouped_bars must export every bar as a native PPTX shape");
assert.ok(r9Trace.get("cv").shapeIds.length >= 2, "multi-series curve must export its polylines and markers to PPTX");
assert.ok(r9Trace.get("hm").shapeIds.length >= 6, "heatmap with cell labels must export its cells and labels to PPTX");

// 40. Rich illustration atoms, icon duotone/filled styles, and pastel panels
const illusKinds = ["robot","book","network","search_tree","document","database","brain","magnifier","lightbulb","chart","gear","cloud","server","user","folder","flask"];
const illusDsl = `canvas w=680 h=760 bg=#ffffff\n` + illusKinds.map((k, i) => `illustration id=il_${k} kind=${k} x=${(i % 4) * 160 + 20} y=${Math.floor(i / 4) * 180 + 20} size=96`).join("\n");
const illusRes = Semagram.compile(illusDsl, Semagram.themes.original);
assert.equal(illusRes.errors.length, 0, `illustration compile errors: ${illusRes.errors.join("; ")}`);
assert.equal((illusRes.svg.match(/data-prim="illustration"/g) || []).length, illusKinds.length, "every illustration kind must emit data-prim=illustration");
assert.ok(!illusRes.svg.includes("undefined") && !illusRes.svg.includes("NaN"), "illustrations must not emit undefined/NaN geometry");
for (const k of illusKinds) assert.ok(illusRes.svg.includes(`data-kind="${k}"`), `illustration ${k} must emit its kind marker`);
const illusPptx = Semagram.exportNativePptx(illusDsl, Semagram.themes.original);
assert.equal((illusPptx.issues || []).length, 0, `illustration PPTX export must have no issues: ${JSON.stringify((illusPptx.issues || []).slice(0, 2))}`);
const illusTrace = new Map(illusPptx.trace.map(r => [r.id, r]));
for (const k of illusKinds) {
  const row = illusTrace.get(`il_${k}`);
  assert.ok(row && row.shapeIds.length >= 4, `illustration ${k} must export native PPTX shapes`);
  assert.equal(row.approximations.length, 0, `illustration ${k} must export without approximations: ${row.approximations.join(",")}`);
}
const illusFrag = (svg, kind) => {
  const i = svg.indexOf(`data-kind="${kind}"`);
  assert.ok(i >= 0, `missing illustration fragment ${kind}`);
  return svg.slice(i, svg.indexOf("</g>", i));
};
const illusOptDsl = `canvas w=520 h=240 bg=#ffffff
illustration id=il_net kind=network x=10 y=10 size=80 n=9
illustration id=il_tree kind=search_tree x=110 y=10 size=80 depth=3 highlight=left
illustration id=il_robot kind=robot x=210 y=10 size=80 color=#0ea5e9 accent=#f43f5e shadow=1
illustration id=il_book kind=book x=310 y=10 size=80 opacity=0.6
illustration id=il_chart kind=chart x=410 y=10 size=80 w=80 h=80`;
const illusOptRes = Semagram.compile(illusOptDsl, Semagram.themes.original);
assert.equal(illusOptRes.errors.length, 0, `illustration options compile errors: ${illusOptRes.errors.join("; ")}`);
assert.equal((illusFrag(illusOptRes.svg, "network").match(/<circle /g) || []).length, 18, "network n=9 must draw 9 nodes with highlights");
assert.equal((illusFrag(illusOptRes.svg, "search_tree").match(/<circle /g) || []).length, 15, "search_tree depth=3 must draw 15 nodes");
assert.ok(illusFrag(illusOptRes.svg, "search_tree").includes('stroke="#f97316"'), "search_tree highlight=left must colour the highlighted path");
assert.ok(illusOptRes.svg.includes('filter="url(#sh_'), "illustration shadow=1 must emit a shadow filter");
assert.ok(illusFrag(illusOptRes.svg, "robot").includes('fill="#0ea5e9"') && illusFrag(illusOptRes.svg, "robot").includes('fill="#f43f5e"'), "illustration color=/accent= must override the palette");
assert.ok(illusFrag(illusOptRes.svg, "book").includes('opacity="0.6"'), "illustration opacity= must be emitted");
const illusOptPptx = Semagram.exportNativePptx(illusOptDsl, Semagram.themes.original);
assert.equal((illusOptPptx.issues || []).length, 0, `illustration options PPTX export must have no issues: ${JSON.stringify((illusOptPptx.issues || []).slice(0, 2))}`);
const illusOptTrace = new Map(illusOptPptx.trace.map(r => [r.id, r]));
assert.ok(illusOptTrace.get("il_book").approximations.includes("opacity"), "illustration opacity must be marked as a PPTX approximation");
assert.ok(illusOptTrace.get("il_robot").shapeIds.length >= 4, "shadowed illustration must still export native shapes");
// icon styles: duotone adds a tinted tile fill, filled uses the main colour with a white glyph
const iconStyleDsl = `canvas w=320 h=160 bg=#ffffff
icon id=ic_line kind=cpu x=20 y=20 size=24 color=#2563eb
icon id=ic_duo kind=cpu x=100 y=20 size=48 color=#2563eb style=duotone
icon id=ic_fill kind=cpu x=180 y=20 size=48 color=#2563eb style=filled
icon id=ic_big kind=cpu x=20 y=90 size=56 color=#2563eb
icon id=ic_small kind=cpu x=100 y=90 size=24 color=#2563eb`;
const iconStyleRes = Semagram.compile(iconStyleDsl, Semagram.themes.original);
assert.equal(iconStyleRes.errors.length, 0, `icon style compile errors: ${iconStyleRes.errors.join("; ")}`);
const iconFrag = (svg, id) => {
  const i = svg.indexOf(`id="node_${id}"`);
  assert.ok(i >= 0, `missing icon node ${id}`);
  return svg.slice(i, svg.indexOf("</g>", svg.indexOf("</g>", i) + 4) + 4);
};
const duoFrag = iconFrag(iconStyleRes.svg, "ic_duo");
assert.ok(/<rect x="1" y="1" width="22" height="22" rx="5\.5" fill="#[0-9a-f]{6}"\/>/.test(duoFrag), "icon style=duotone must add a tinted fill tile");
assert.ok(duoFrag.includes('fill="none"') && duoFrag.includes('stroke="#2563eb"'), "icon style=duotone must keep the coloured glyph stroke");
const fillFrag = iconFrag(iconStyleRes.svg, "ic_fill");
assert.ok(fillFrag.includes('rx="5.5" fill="#2563eb"') && fillFrag.includes('stroke="#ffffff"'), "icon style=filled must fill with the main colour and draw a white glyph");
assert.ok(iconFrag(iconStyleRes.svg, "ic_big").includes('stroke-width="2.32"'), "icon size=56 must thicken its strokes");
assert.ok(iconFrag(iconStyleRes.svg, "ic_small").includes('stroke-width="2"'), "icon size=24 must keep the default stroke width");
const iconStylePptx = Semagram.exportNativePptx(iconStyleDsl, Semagram.themes.original);
assert.equal((iconStylePptx.issues || []).length, 0, `icon style PPTX export must have no issues: ${JSON.stringify((iconStylePptx.issues || []).slice(0, 2))}`);
// pastel panel atom: rounded fill + thin border + optional title, SVG and PPTX
const panelDsl = `canvas w=420 h=220 bg=#ffffff
panel id=pn x=20 y=20 w=180 h=120 fill=#eff6ff stroke=#bfdbfe rx=14 title="Pastel Panel" title_color=#1e3a8a
panel id=pn2 x=220 y=20 w=180 h=120 fill=#fef3c7 stroke=#fde68a rx=14 title="Shadowed" shadow=1`;
const panelRes = Semagram.compile(panelDsl, Semagram.themes.original);
assert.equal(panelRes.errors.length, 0, `panel compile errors: ${panelRes.errors.join("; ")}`);
assert.ok(panelRes.svg.includes('fill="#eff6ff"') && panelRes.svg.includes('rx="14"') && panelRes.svg.includes(">Pastel Panel<"), "panel must draw a pastel rounded card with its title");
assert.ok(panelRes.svg.includes('filter="url(#sh_'), "panel shadow=1 must emit a shadow filter");
const panelPptx = Semagram.exportNativePptx(panelDsl, Semagram.themes.original);
assert.equal((panelPptx.issues || []).length, 0, `panel PPTX export must have no issues: ${JSON.stringify((panelPptx.issues || []).slice(0, 2))}`);
const panelTrace = new Map(panelPptx.trace.map(r => [r.id, r]));
assert.ok(panelTrace.get("pn").shapeIds.length >= 2 && panelTrace.get("pn2").shapeIds.length >= 2, "panel must export its card and title as native PPTX shapes");
assert.equal(panelTrace.get("pn2").approximations.length, 0, "panel shadow must export natively without approximations");

console.log(`PASS: strict closing audit succeeded (${Object.keys(Semagram.presets).length} presets, ${Object.keys(Semagram.themes).length} themes, math symbols, canvas bounds, data-binding, lint checks, wave/stack primitives, fonts, OMML PPTX)`);

// 41. math arrows survive the left/right stripping (round 10)
const arrowRes = Semagram.compile(`canvas w=300 h=60 bg=#ffffff
math x=10 y=40 size=16 expr="a \\rightarrow b \\leftarrow c \\left( x \\right)"`, Semagram.themes.original);
assert.equal(arrowRes.errors.length, 0, `arrow compile errors: ${arrowRes.errors.join("; ")}`);
assert.ok(arrowRes.svg.includes("→") && arrowRes.svg.includes("←"), "rightarrow and leftarrow must render as arrows");
assert.ok(!arrowRes.svg.includes("arrow"), "left/right stripping must not eat rightarrow/leftarrow");

// 42. Eight more illustration kinds (round 11)
const illus2Kinds = ["quadrant","radial","stack_cards","photo_frame","render_grid","waveform","point_cloud","matrix"];
const illus2Dsl = `canvas w=680 h=760 bg=#ffffff\n` + illus2Kinds.map((k, i) => `illustration id=il2_${k} kind=${k} x=${(i % 4) * 160 + 20} y=${Math.floor(i / 4) * 180 + 20} size=96`).join("\n");
const illus2Res = Semagram.compile(illus2Dsl, Semagram.themes.original);
assert.equal(illus2Res.errors.length, 0, `round 11 illustration compile errors: ${illus2Res.errors.join("; ")}`);
assert.equal((illus2Res.svg.match(/data-prim="illustration"/g) || []).length, illus2Kinds.length, "every round 11 illustration kind must emit data-prim=illustration");
assert.ok(!illus2Res.svg.includes("undefined") && !illus2Res.svg.includes("NaN"), "round 11 illustrations must not emit undefined/NaN geometry");
for (const k of illus2Kinds) assert.ok(illus2Res.svg.includes(`data-kind="${k}"`), `round 11 illustration ${k} must emit its kind marker`);
const illus2Pptx = Semagram.exportNativePptx(illus2Dsl, Semagram.themes.original);
assert.equal((illus2Pptx.issues || []).length, 0, `round 11 illustration PPTX export must have no issues: ${JSON.stringify((illus2Pptx.issues || []).slice(0, 2))}`);
const illus2Trace = new Map(illus2Pptx.trace.map(r => [r.id, r]));
for (const k of illus2Kinds) {
  const row = illus2Trace.get(`il2_${k}`);
  assert.ok(row && row.shapeIds.length >= 4, `round 11 illustration ${k} must export native PPTX shapes`);
  assert.equal(row.approximations.length, 0, `round 11 illustration ${k} must export without approximations: ${row.approximations.join(",")}`);
}
const illus2OptDsl = `canvas w=680 h=240 bg=#ffffff
illustration id=il2_quad kind=quadrant x=10 y=10 size=80
illustration id=il2_quad_lab kind=quadrant x=100 y=10 size=80 labels="A,B,C,D"
illustration id=il2_rad6 kind=radial x=190 y=10 size=80
illustration id=il2_rad9 kind=radial x=280 y=10 size=80 n=9
illustration id=il2_stack3 kind=stack_cards x=370 y=10 size=80
illustration id=il2_stack5 kind=stack_cards x=460 y=10 size=80 n=5
illustration id=il2_grid2 kind=render_grid x=10 y=110 size=80
illustration id=il2_grid3 kind=render_grid x=100 y=110 size=80 n=3
illustration id=il2_wave18 kind=waveform x=190 y=110 size=80
illustration id=il2_wave26 kind=waveform x=280 y=110 size=80 bars=26
illustration id=il2_mat4 kind=matrix x=370 y=110 size=80
illustration id=il2_mat5 kind=matrix x=460 y=110 size=80 n=5
illustration id=il2_pc kind=point_cloud x=550 y=110 size=80 color=#0d9488 accent=#f59e0b shadow=1
illustration id=il2_op kind=matrix x=550 y=10 size=80 opacity=0.6`;
const illus2OptRes = Semagram.compile(illus2OptDsl, Semagram.themes.original);
assert.equal(illus2OptRes.errors.length, 0, `round 11 illustration options compile errors: ${illus2OptRes.errors.join("; ")}`);
const illus2Frag = (svg, id) => {
  const i = svg.indexOf(`id="node_${id}"`);
  assert.ok(i >= 0, `missing round 11 illustration node ${id}`);
  return svg.slice(i, svg.indexOf("</g>", i));
};
assert.ok(!illus2Frag(illus2OptRes.svg, "il2_quad").includes("<text"), "quadrant must not draw labels by default");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_quad_lab").match(/<text /g) || []).length, 4, "quadrant labels= must draw four labels");
assert.ok(illus2Frag(illus2OptRes.svg, "il2_quad_lab").includes(">A<") && illus2Frag(illus2OptRes.svg, "il2_quad_lab").includes(">D<"), "quadrant labels= must render the supplied text");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_rad6").match(/<circle /g) || []).length, 16, "radial default n=6 must draw 6 outer nodes");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_rad9").match(/<circle /g) || []).length, 22, "radial n=9 must draw 9 outer nodes");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_stack3").match(/<rect /g) || []).length, 3, "stack_cards default n=3 must draw 3 cards");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_stack5").match(/<rect /g) || []).length, 5, "stack_cards n=5 must draw 5 cards");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_grid2").match(/data-tile="1"/g) || []).length, 4, "render_grid default n=2 must draw a 2x2 grid");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_grid3").match(/data-tile="1"/g) || []).length, 9, "render_grid n=3 must draw a 3x3 grid");
assert.ok(!/rx="1\.1"/.test(illus2Frag(illus2OptRes.svg, "il2_grid2")), "render_grid must draw image tiles, not rounded cartoon icons");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_wave18").match(/<rect /g) || []).length, 19, "waveform default bars=18 must draw 18 bars plus its card");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_wave26").match(/<rect /g) || []).length, 27, "waveform bars=26 must draw 26 bars plus its card");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_mat4").match(/<rect /g) || []).length, 17, "matrix default n=4 must draw a 4x4 grid plus its card");
assert.equal((illus2Frag(illus2OptRes.svg, "il2_mat5").match(/<rect /g) || []).length, 26, "matrix n=5 must draw a 5x5 grid plus its card");
assert.ok(illus2Frag(illus2OptRes.svg, "il2_pc").includes('fill="#0d9488"') && illus2Frag(illus2OptRes.svg, "il2_pc").includes('fill="#f59e0b"'), "point_cloud color=/accent= must override the palette");
assert.ok(illus2OptRes.svg.includes('filter="url(#sh_'), "round 11 illustration shadow=1 must emit a shadow filter");
assert.ok(illus2Frag(illus2OptRes.svg, "il2_op").includes('opacity="0.6"'), "round 11 illustration opacity= must be emitted");
const illus2OptPptx = Semagram.exportNativePptx(illus2OptDsl, Semagram.themes.original);
assert.equal((illus2OptPptx.issues || []).length, 0, `round 11 illustration options PPTX export must have no issues: ${JSON.stringify((illus2OptPptx.issues || []).slice(0, 2))}`);
const illus2OptTrace = new Map(illus2OptPptx.trace.map(r => [r.id, r]));
assert.ok(illus2OptTrace.get("il2_op").approximations.includes("opacity"), "round 11 illustration opacity must be marked as a PPTX approximation");
for (const id of ["il2_quad_lab","il2_rad9","il2_stack5","il2_grid3","il2_wave26","il2_mat5","il2_pc"]) {
  const row = illus2OptTrace.get(id);
  assert.ok(row && row.shapeIds.length >= 4, `round 11 option illustration ${id} must export native PPTX shapes`);
  assert.equal(row.approximations.length, 0, `round 11 option illustration ${id} must export without approximations: ${row.approximations.join(",")}`);
}
// 43. round 11 math symbols: Greek variants, letterlike and geometric shapes (SVG + OMML)
const r11Symbols = ["\\kappa","\\varphi","\\vartheta","\\chi","\\zeta","\\eta","\\iota","\\nu","\\xi","\\upsilon","\\varrho","\\varsigma","\\varpi","\\Re","\\Im","\\aleph","\\triangle","\\square","\\diamond","\\blacksquare"];
const r11Expected = ["κ","φ","ϑ","χ","ζ","η","ι","ν","ξ","υ","ϱ","ς","ϖ","ℜ","ℑ","ℵ","△","□","◇","■"];
const r11Math = Semagram.compile(`canvas w=900 h=80 bg=#ffffff\nmath x=10 y=44 size=14 expr="${r11Symbols.join(" ")}"`, Semagram.themes.original);
assert.equal(r11Math.errors.length, 0, `round 11 math compile errors: ${r11Math.errors.join("; ")}`);
for (let i = 0; i < r11Symbols.length; i++) {
  assert.ok(r11Math.svg.includes(r11Expected[i]), `math ${r11Symbols[i]} must render as ${r11Expected[i]}`);
  assert.ok(!r11Math.svg.includes(r11Symbols[i]), `math ${r11Symbols[i]} must not remain literal`);
}
const r11Omml = Semagram.mathToOmml(r11Symbols.join(" "), { sz: 12 });
for (let i = 0; i < r11Symbols.length; i++) {
  assert.ok(r11Omml.includes(r11Expected[i]), `OMML ${r11Symbols[i]} must render as ${r11Expected[i]}`);
  assert.ok(!r11Omml.includes(r11Symbols[i]), `OMML ${r11Symbols[i]} must not remain literal`);
}

// 44. round 11 chart polish: curve ylabel clears tick labels, heatmap colorbar title clears the top tick,
// heatmap cell labels drop trailing zeros, grouped_bars/bars share one label_size, tokens item_colors
const r11ChartDsl = `canvas w=760 h=420 bg=#ffffff
curve id=cv x=20 y=20 w=260 h=160 values="0.92,0.71,0.54,0.41" yticks="0,0.5,1" ylabel="Loss" xlabel="Epoch" label_size=10
heatmap id=hm x=320 y=60 w=100 h=80 cols=2 rows=2 values="0.0,1.0,0.5,0.25" cell_labels=1 colorbar=1 colorbar_title="Score" colorbar_ticks=3
heatmap id=hmt x=460 y=10 w=100 h=80 cols=2 rows=2 values="0,1,0.5,0.25" colorbar=1 colorbar_title="Score" colorbar_ticks=3
grouped_bars id=gb x=20 y=220 w=300 h=170 series="D1:78.4,75.2;D2:70.1,72.3" groups="A,B" value_labels=1 ylabel="Acc" label_size=13 legend=1
bars id=br x=360 y=220 w=180 h=140 values="0.9,0.6" labels="a,b" label_size=13
tokens id=tk x=560 y=240 items="a,b,c" item_colors="#f87171,#4ade80,#60a5fa" w=30 h=20`;
const r11Chart = Semagram.compile(r11ChartDsl, Semagram.themes.original);
assert.equal(r11Chart.errors.length, 0, `round 11 chart compile errors: ${r11Chart.errors.join("; ")}`);
const r11Svg = r11Chart.svg;
const r11Frag = (id, nextId) => {
  const start = r11Svg.indexOf(`id="node_${id}"`);
  assert.ok(start >= 0, `missing node ${id}`);
  const end = nextId ? r11Svg.indexOf(`id="node_${nextId}"`, start) : r11Svg.indexOf("</g>", start);
  return r11Svg.slice(start, end > start ? end : undefined);
};
const cvFrag = r11Frag("cv", "hm");
const cvYlabel = /<text transform="translate\(([\d.]+), ([\d.]+)\) rotate\(-90\)"[^>]*>Loss<\/text>/.exec(cvFrag);
assert.ok(cvYlabel, "curve ylabel= must render a rotated y-axis title");
const cvTicks = [...cvFrag.matchAll(/<text x="([\d.]+)" y="[\d.]+" text-anchor="end" font-size="10"[^>]*>([^<]+)<\/text>/g)];
assert.equal(cvTicks.length, 3, "curve yticks= must render three tick labels");
assert.ok(Number(cvYlabel[1]) + 5 < Math.min(...cvTicks.map(m => Number(m[1]))) - 14, "curve ylabel must sit left of the y tick labels without overlapping");
const hmFrag = r11Frag("hm", "hmt");
const hmTitle = /<text x="([\d.]+)" y="([\d.]+)"[^>]*>Score<\/text>/.exec(hmFrag);
const hmTopTick = /<text x="[\d.]+" y="([\d.]+)" font-size="9.5"[^>]*>1<\/text>/.exec(hmFrag);
assert.ok(hmTitle && hmTopTick && Number(hmTitle[2]) < Number(hmTopTick[1]) - 9.5, "heatmap colorbar_title must clear the top tick label");
assert.ok(hmFrag.includes(">0<") && hmFrag.includes(">1<") && hmFrag.includes(">0.5<") && hmFrag.includes(">0.25<"), "heatmap cell labels must drop trailing zeros");
assert.ok(!hmFrag.includes(">0.0<") && !hmFrag.includes(">1.0<"), "heatmap cell labels must not print trailing .0");
const hmtFrag = r11Frag("hmt", "gb");
const hmtTitle = /<text x="([\d.]+)" y="([\d.]+)"[^>]*>Score<\/text>/.exec(hmtFrag);
const hmtTopTick = /<text x="[\d.]+" y="([\d.]+)" font-size="9.5"[^>]*>1<\/text>/.exec(hmtFrag);
assert.ok(hmtTitle && hmtTopTick && Number(hmtTitle[2]) < Number(hmtTopTick[1]) - 9.5, "colorbar_title near the canvas top must still clear the top tick");
const gbFrag = r11Frag("gb", "br");
assert.deepEqual([...new Set([...gbFrag.matchAll(/font-size="([\d.]+)"/g)].map(m => m[1]))], ["13"], "grouped_bars internal text must all derive from label_size=");
const brFrag = r11Frag("br", "tk");
assert.deepEqual([...new Set([...brFrag.matchAll(/font-size="([\d.]+)"/g)].map(m => m[1]))], ["13"], "bars x-axis labels must use label_size=");
const tkFrag = r11Frag("tk");
assert.deepEqual([...tkFrag.matchAll(/<rect[^>]*fill="(#[0-9a-f]{6})"/g)].map(m => m[1]).slice(0, 3), ["#f87171", "#4ade80", "#60a5fa"], "tokens item_colors= must colour each chip individually");

// 45. round 11 icon special shapes: db/gpu/server/lock/clock wrap internals in data-prim=icon and duotone gets a light tile
const r11IconDsl = `canvas w=520 h=160 bg=#ffffff
icon id=db_d kind=db x=20 y=20 size=40 color=#2563eb style=duotone
icon id=gpu_d kind=gpu x=80 y=20 size=40 color=#2563eb style=duotone
icon id=srv_d kind=server x=140 y=20 size=40 color=#2563eb style=duotone
icon id=lock_d kind=lock x=200 y=20 size=40 color=#2563eb style=duotone
icon id=clk_d kind=clock x=260 y=20 size=40 color=#2563eb style=duotone
icon id=db_f kind=db x=20 y=90 size=40 color=#2563eb style=filled
icon id=lock_l kind=lock x=80 y=90 size=40 color=#2563eb`;
const r11Icon = Semagram.compile(r11IconDsl, Semagram.themes.original);
assert.equal(r11Icon.errors.length, 0, `round 11 icon compile errors: ${r11Icon.errors.join("; ")}`);
assert.equal((r11Icon.svg.match(/<g data-prim="icon"/g) || []).length, 7, "special icons must wrap their shapes in a data-prim=icon group");
for (const id of ["db_d", "gpu_d", "srv_d", "lock_d", "clk_d"]) {
  const start = r11Icon.svg.indexOf(`id="node_${id}"`);
  const frag = r11Icon.svg.slice(start, r11Icon.svg.indexOf("</g>", start));
  assert.ok(/<rect x="[^"]+" y="[^"]+" width="[^"]+" height="[^"]+" rx="[^"]+" fill="#d8e3fb"\/>/.test(frag), `${id} duotone must draw a light tile behind the glyph`);
}
const dbFillStart = r11Icon.svg.indexOf('id="node_db_f"');
const dbFillFrag = r11Icon.svg.slice(dbFillStart, r11Icon.svg.indexOf("</g>", dbFillStart));
assert.ok(dbFillFrag.includes('fill="#2563eb"') && dbFillFrag.includes('stroke="#ffffff"'), "special icon style=filled must use a solid tile and a white glyph");

// 46. round 12 paper-figure style atoms: panel title_style, dot_row, chip_row, file_stack, step_badge, arrow labels
const r12Dsl = `canvas w=680 h=460 bg=#ffffff
panel id=p_text x=20 y=20 w=200 h=120 fill=#eaf4ff stroke=#1e293b sw=1.5 rx=14 title="Text Panel" title_style=text accent=#1d4ed8
panel id=p_line x=240 y=20 w=200 h=120 fill=#e9f8ee stroke=#1e293b sw=1.5 rx=14 title="Line Panel" title_style=line
panel id=p_bar x=460 y=20 w=200 h=120 fill=#fff6df stroke=#1e293b sw=1.5 rx=14 title="Bar Panel" title_style=bar
dot_row id=dr x=40 y=200 n=5 r=6 gap=16 colors="#cbd5e1,#93c5fd" active="1,3,5" active_color=#1d4ed8 labels="a,b,c,d,e"
chip_row id=cr x=240 y=190 items="tok,cls,sep" w=44 h=22 gap=6 colors="#dbeafe,#fde68a,#bbf7d0" size=11
illustration id=fs kind=file_stack x=460 y=180 size=72 n=4
illustration id=sb kind=step_badge x=560 y=180 size=48 n=3
illustration id=sb2 kind=step_badge x=620 y=180 size=48 text="12" color=#fde68a
line id=ln x1=40 y1=280 x2=200 y2=280 arrow=end label="flow"
path id=pt2 d="M 240 280 Q 300 240 360 280" arrow=end label="curve" label_bg=#ffffff`;
const r12 = Semagram.compile(r12Dsl, Semagram.themes.original);
assert.equal(r12.errors.length, 0, `round 12 compile errors: ${r12.errors.join("; ")}`);
const r12Frag = (id) => {
  const start = r12.svg.indexOf(`id="node_${id}"`);
  assert.ok(start >= 0, `missing round 12 node ${id}`);
  return r12.svg.slice(start, r12.svg.indexOf("</g>", start));
};
const pTextFrag = r12Frag("p_text");
assert.ok(pTextFrag.includes(">Text Panel<") && pTextFrag.includes('fill="#1d4ed8"') && pTextFrag.includes('height="2"'), "panel title_style=text must draw a dark title plus an accent underline");
assert.ok(!/<rect[^>]*height="(?:2[0-9]|[3-9][0-9])/.test(pTextFrag), "panel title_style=text must not draw a title bar");
const pLineFrag = r12Frag("p_line");
assert.ok(/<rect x="254\.0" y="21\.5" width="172\.0" height="3\.5" rx="1\.75" fill="#[0-9a-f]{6}"\/>/.test(pLineFrag), "panel title_style=line must draw a 3.5px top accent line");
assert.ok(pLineFrag.includes(">Line Panel<"), "panel title_style=line must draw the title text");
const pBarFrag = r12Frag("p_bar");
assert.ok(/<rect x="460" y="20" width="200" height="25\.\d" rx="14" fill="#[0-9a-f]{6}"\/>/.test(pBarFrag), "panel title_style=bar must draw a filled title bar");
assert.ok(pBarFrag.includes('fill="#ffffff">Bar Panel<'), "panel title_style=bar must draw white title text on the bar");
const drFrag = r12Frag("dr");
assert.equal((drFrag.match(/<circle /g) || []).length, 5, "dot_row n=5 must draw five editable circles");
assert.equal((drFrag.match(/fill="#1d4ed8"/g) || []).length, 3, "dot_row active= must colour the active dots");
assert.equal((drFrag.match(/<text /g) || []).length, 5, "dot_row labels= must label every dot");
assert.ok(drFrag.includes(">a<") && drFrag.includes(">e<"), "dot_row labels= must render the supplied labels");
const crFrag = r12Frag("cr");
assert.equal((crFrag.match(/<rect /g) || []).length, 3, "chip_row must draw one rounded rect per chip");
assert.equal((crFrag.match(/<text /g) || []).length, 3, "chip_row must draw centred text per chip");
assert.deepEqual([...crFrag.matchAll(/<rect[^>]*fill="(#[0-9a-f]{6})"/g)].map(m => m[1]), ["#dbeafe", "#fde68a", "#bbf7d0"], "chip_row colors= must colour each chip");
assert.ok(crFrag.includes(">tok<") && crFrag.includes(">sep<"), "chip_row must render every item");
const fsFrag = r12Frag("fs");
assert.ok(fsFrag.includes('data-kind="file_stack"') && (fsFrag.match(/<path /g) || []).length >= 8, "file_stack n=4 must draw four folded sheets");
const sbFrag = r12Frag("sb");
assert.ok(sbFrag.includes('data-kind="step_badge"') && sbFrag.includes(">3<") && sbFrag.includes('fill="#ffffff"'), "step_badge n=3 must draw a numbered badge with white text");
const sb2Frag = r12Frag("sb2");
assert.ok(sb2Frag.includes(">12<") && sb2Frag.includes('fill="#1e293b"'), "step_badge text= must render the label with dark text on a light badge");
const lnFrag = r12Frag("ln");
assert.ok(lnFrag.includes(">flow<") && lnFrag.includes('stroke="#ffffff" stroke-width="3"'), "line label= must draw a white-halo label at the midpoint");
const pt2Frag = r12Frag("pt2");
assert.ok(pt2Frag.includes(">curve<") && /<rect x="[^"]+" y="[^"]+" width="[^"]+" height="[^"]+" rx="4" fill="#ffffff"\/>/.test(pt2Frag), "path label= label_bg= must draw a rounded background pill");
const r12Pptx = Semagram.exportNativePptx(r12Dsl, Semagram.themes.original);
assert.equal((r12Pptx.issues || []).length, 0, `round 12 PPTX export must have no issues: ${JSON.stringify((r12Pptx.issues || []).slice(0, 2))}`);
const r12Trace = new Map(r12Pptx.trace.map(r => [r.id, r]));
for (const id of ["p_text", "p_line", "p_bar", "dr", "cr", "fs", "sb", "sb2", "ln", "pt2"]) {
  const row = r12Trace.get(id);
  assert.ok(row && row.shapeIds.length >= 2, `round 12 ${id} must export native PPTX shapes`);
  assert.equal(row.approximations.length, 0, `round 12 ${id} must export without approximations: ${row.approximations.join(",")}`);
}

// 47. round 12 icon kind=chart draws its own glyph; unknown icon kinds raise a lint warning instead of silently rendering cpu
const r12ChartDsl = `canvas w=200 h=120 bg=#ffffff
icon id=ch kind=chart x=20 y=20 size=48 color=#1d4ed8 style=duotone
icon id=unk kind=no_such_icon x=100 y=20 size=48 color=#1d4ed8`;
const r12Chart = Semagram.compile(r12ChartDsl, Semagram.themes.original);
assert.equal(r12Chart.errors.length, 0, `chart icon compile errors: ${r12Chart.errors.join("; ")}`);
const chStart = r12Chart.svg.indexOf('id="node_ch"');
const chFrag = r12Chart.svg.slice(chStart, r12Chart.svg.indexOf("</g>", chStart));
assert.ok(chFrag.includes('data-prim="icon" data-kind="chart"'), "icon kind=chart must draw its own bar-chart glyph instead of falling back to cpu");
assert.ok((chFrag.match(/<rect /g) || []).length >= 4, "chart icon must draw a duotone tile plus three bars");
assert.ok(r12Chart.lintWarnings.some(w => /未知 icon kind: no_such_icon/.test(w)), "unknown icon kind must raise a lint warning instead of silently rendering cpu");

// 48. round 13 paper-figure atoms: code, table, panel style=paper, illustration molecule/code_window/doc_stack/pcap_stack/packet_dots
const r13Dsl = `canvas w=900 h=520 bg=#ffffff
panel id=pp style=paper x=20 y=20 w=420 h=220 fill=#eaf4ff title="Code" title_style=text accent=#1d4ed8
code id=cd x=36 y=64 w=388 h=150 title="train.py" size=11 lines="def train(model, x):\\n    # forward pass\\n    logits = model(x, 'pcap')\\n    return logits"
table id=tb x=460 y=20 w=400 cols="Method,D1,D2,D3" rows="Ours|78.4|75.2|76.8;KitNET|72.6|69.8|71.2" size=12
illustration id=mo kind=molecule x=40 y=260 size=96
illustration id=cw kind=code_window x=160 y=260 size=96
illustration id=ds kind=doc_stack x=280 y=260 size=96
illustration id=ps kind=pcap_stack x=400 y=260 size=96
illustration id=pd kind=packet_dots x=520 y=260 size=96 n=10`;
const r13 = Semagram.compile(r13Dsl, Semagram.themes.original);
assert.equal(r13.errors.length, 0, `round 13 compile errors: ${r13.errors.join("; ")}`);
const r13Frag = (id) => {
  const start = r13.svg.indexOf(`id="node_${id}"`);
  assert.ok(start >= 0, `missing round 13 node ${id}`);
  return r13.svg.slice(start, r13.svg.indexOf("</g>", start));
};
const ppFrag = r13Frag("pp");
assert.ok(!/<rect[^>]*stroke=/.test(ppFrag), "panel style=paper must not draw a border");
assert.ok(!ppFrag.includes("filter="), "panel style=paper must not draw a shadow");
assert.ok(/rx="0"/.test(ppFrag), "panel style=paper must use square corners by default");
const cdFrag = r13Frag("cd");
assert.ok(cdFrag.includes("train.py") && cdFrag.includes(">1<") && cdFrag.includes(">2<"), "code must draw the title and line numbers");
assert.ok(cdFrag.includes('fill="#1d4ed8"') && cdFrag.includes('fill="#0f766e"'), "code must colour keywords and strings");
const tbFrag = r13Frag("tb");
assert.ok(tbFrag.includes(">Method<") && tbFrag.includes(">Ours<") && tbFrag.includes(">KitNET<"), "table must draw the header and rows");
assert.ok((tbFrag.match(/<line /g) || []).length >= 2, "table must draw row separators");
for (const id of ["mo", "cw", "ds", "ps", "pd"]) {
  const f = r13Frag(id);
  assert.ok(f.includes('data-prim="illustration"'), `round 13 illustration ${id} must emit a data-prim=illustration group`);
  assert.ok(!f.includes("undefined"), `round 13 illustration ${id} must not emit undefined geometry`);
}
const r13Pptx = Semagram.exportNativePptx(r13Dsl, Semagram.themes.original);
assert.equal((r13Pptx.issues || []).length, 0, `round 13 PPTX export must have no issues: ${JSON.stringify((r13Pptx.issues || []).slice(0, 2))}`);

// 49. round 18 editable primitive style tokens: `style` directive, profiles, data-prim
const r18Legacy = Semagram.compile(`canvas w=300 h=200 bg=#ffffff
rect id=r x=20 y=20 w=80 h=40
text id=t x=20 y=100 text="Label"
panel id=p x=20 y=120 w=120 h=50 title="Panel"
line id=l x1=20 y1=180 x2=120 y2=180 arrow=end`, Semagram.themes.original);
assert.equal(r18Legacy.errors.length, 0, `round 18 legacy compile errors: ${r18Legacy.errors.join("; ")}`);
assert.ok(/<rect x="20" y="20" width="80" height="40" rx="8" fill="#ffffff" stroke="#111827" stroke-width="1.3" data-prim="rect"\/>/.test(r18Legacy.svg), "legacy canvas keeps the old rect defaults and marks data-prim");
assert.ok(/<text data-prim="text"[^>]*font-family="'Times New Roman'/.test(r18Legacy.svg), "legacy text defaults to the math serif face");
assert.ok(r18Legacy.svg.includes('data-prim="panel"') && r18Legacy.svg.includes('data-prim="line"'), "panel/line primitives carry data-prim");

const r18Top = Semagram.compile(`canvas w=300 h=200 bg=#ffffff figure=method
rect id=r x=20 y=20 w=80 h=40
circle id=c cx=60 cy=100 r=16
text id=t x=20 y=140 text="Label"
panel id=p x=20 y=150 w=120 h=40 title="Panel"
line id=l x1=20 y1=190 x2=120 y2=190 arrow=end`, Semagram.themes.original);
assert.equal(r18Top.errors.length, 0, `round 18 topconf compile errors: ${r18Top.errors.join("; ")}`);
assert.ok(/<rect x="20" y="20" width="80" height="40" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.8" data-prim="rect"\/>/.test(r18Top.svg), "figure=method applies the topconf profile to rect defaults");
assert.ok(/<circle cx="60" cy="100" r="16" fill="#ffffff" stroke="#94a3b8" stroke-width="0.8" data-prim="circle"\/>/.test(r18Top.svg), "topconf circle defaults");
assert.ok(/<text data-prim="text"[^>]*font-family="Arial/.test(r18Top.svg), "topconf text defaults to sans");
assert.ok(/<rect x="20" y="150" width="120" height="40" rx="10" fill="#f8fafc" data-prim="panel"\/>/.test(r18Top.svg), "topconf panel is flat and borderless with a text title");
assert.ok(r18Top.svg.includes('stroke="#334155"') && r18Top.svg.includes('marker-end="url(#arr_334155_9)"') && r18Top.svg.includes('markerWidth="9"'), "topconf line defaults to slate with the larger topconf arrowhead");

const r18Override = Semagram.compile(`canvas w=300 h=200 bg=#ffffff figure=method
style rect.stroke=#be123c rect.sw=1.6 rect.rx=2 text.font=times text.size=15 ink=#0f172a
rect id=r x=20 y=20 w=80 h=40
text id=t x=20 y=100 text="Label"`, Semagram.themes.original);
assert.equal(r18Override.errors.length, 0, `round 18 style directive compile errors: ${r18Override.errors.join("; ")}`);
assert.ok(/<rect x="20" y="20" width="80" height="40" rx="2" fill="#ffffff" stroke="#be123c" stroke-width="1.6" data-prim="rect"\/>/.test(r18Override.svg), "style directive overrides primitive tokens");
assert.ok(/<text data-prim="text"[^>]*font-family="'Times New Roman'[^>]*font-size="15"[^>]*fill="#0f172a"/.test(r18Override.svg), "style directive overrides text font/size and theme ink");

const r18LegacyProfile = Semagram.compile(`canvas w=300 h=200 bg=#ffffff figure=method
style profile=legacy
rect id=r x=20 y=20 w=80 h=40`, Semagram.themes.original);
assert.ok(/<rect x="20" y="20" width="80" height="40" rx="8" fill="#ffffff" stroke="#111827" stroke-width="1.3" data-prim="rect"\/>/.test(r18LegacyProfile.svg), "style profile=legacy opts out of the topconf default");

const r18Api = Semagram.compile(`canvas w=300 h=200 bg=#ffffff
rect id=r x=20 y=20 w=80 h=40`, { ...Semagram.themes.original, tokens: { "rect.stroke": "#0f766e", "rect.sw": 2 } });
assert.ok(/stroke="#0f766e" stroke-width="2"/.test(r18Api.svg), "compile opts.tokens overrides tokens");
assert.ok(Semagram.profiles && Semagram.profiles.topconf && Semagram.tokens && Semagram.tokens["rect.stroke"], "engine exposes tokens and profiles");

// 50. round 20 internal primitive style tokens: bars/curve/vec/slab/box3d/chip_row/table/heatmap/wave/code
const r20Dsl = `bars x=20 y=20 w=160 h=100 values="40,65,80"
slab x=20 y=140 w=60 h=80 n=3
vec x=100 y=140 n=3 w=90 h=20
box3d x=220 y=140 w=80 h=30 depth=8 label="b"
chip_row x=20 y=240 items="a,b" w=40 h=22
table x=120 y=240 w=160 h=40 headers="M,V" rows="a,1"
curve x=220 y=20 w=160 h=100 values="1,3,2"`;
const r20Top = Semagram.compile(`canvas w=400 h=300 bg=#ffffff figure=method\n${r20Dsl}`, Semagram.themes.original);
assert.equal(r20Top.errors.length, 0, `round 20 topconf compile errors: ${r20Top.errors.join("; ")}`);
assert.ok(/<rect [^>]*rx="2" fill="#2563eb" data-prim="bars"\/>/.test(r20Top.svg), "topconf bars are flat fills without a dark outline");
assert.ok(/<line x1="48" y1="26" x2="48" y2="98" stroke="#94a3b8" stroke-width="0.8" data-prim="bars"\/>/.test(r20Top.svg), "topconf bars axis is light gray");
assert.ok(/stroke="#94a3b8" stroke-width="0.8" stroke-linejoin="round" data-prim="slab"\/>/.test(r20Top.svg), "topconf slab outline is light gray");
assert.ok(/fill="#dbeafe" stroke="#111827" stroke-width="1" data-prim="vec"\/>/.test(r20Top.svg), "topconf vec glyph outline is ink (Round 37)");
assert.ok(/fill="#dbeafe" stroke="#94a3b8" stroke-width="0.8" data-prim="box3d"\/>/.test(r20Top.svg), "topconf box3d outline is light gray");
assert.ok(/rx="6" fill="#e0f2fe" stroke="#cbd5e1" stroke-width="0.8"\/>/.test(r20Top.svg), "topconf chip_row outline is light gray");
assert.ok(/rx="4" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.8"\/>/.test(r20Top.svg), "topconf table grid is light gray");
assert.ok(/stroke="#94a3b8" stroke-width="0.8" data-prim="curve"\/>/.test(r20Top.svg), "topconf curve axis is light gray");

const r20Legacy = Semagram.compile(`canvas w=400 h=300 bg=#ffffff\n${r20Dsl}`, Semagram.themes.original);
assert.equal(r20Legacy.errors.length, 0, `round 20 legacy compile errors: ${r20Legacy.errors.join("; ")}`);
assert.ok(/rx="2" fill="#4a86c5" stroke="#111827" stroke-width="0.6" data-prim="bars"\/>/.test(r20Legacy.svg), "legacy bars keep the dark ink outline");
assert.ok(/stroke="#111827" stroke-width="1.2" data-prim="bars"\/>/.test(r20Legacy.svg), "legacy bars axis keeps the dark ink");
assert.ok(/stroke="#111827" stroke-width="0.75" stroke-linejoin="round" data-prim="slab"\/>/.test(r20Legacy.svg), "legacy slab keeps the dark ink outline");
assert.ok(/stroke="#1f2937" stroke-width="1.3" stroke-linejoin="round" data-prim="box3d"\/>/.test(r20Legacy.svg), "legacy box3d keeps the dark ink outline");
assert.ok(/fill="#dbeafe" stroke="#111827" stroke-width="0.95" data-prim="vec"\/>/.test(r20Legacy.svg), "legacy vec keeps the dark ink outline");

const r20Override = Semagram.compile(`canvas w=400 h=300 bg=#ffffff figure=method
style bars.stroke=#111827 bars.sw=0.6 slab.stroke=#0f766e slab.sw=1.2
${r20Dsl}`, Semagram.themes.original);
assert.equal(r20Override.errors.length, 0, `round 20 style override compile errors: ${r20Override.errors.join("; ")}`);
assert.ok(/rx="2" fill="#2563eb" stroke="#111827" stroke-width="0.6" data-prim="bars"\/>/.test(r20Override.svg), "style directive overrides bars.stroke/bars.sw");
assert.ok(/stroke="#0f766e" stroke-width="1.2" stroke-linejoin="round" data-prim="slab"\/>/.test(r20Override.svg), "style directive overrides slab.stroke/slab.sw");
assert.ok(Semagram.tokens["bars.stroke"] && Semagram.profiles.topconf["bars.stroke"] === "none", "engine exposes internal primitive tokens and their topconf values");

// 51. round 22 internal primitive text tokens: chart/heatmap/table/code/tensor label colors and sizes
const r22Dsl = `bars x=20 y=20 w=160 h=100 values="40,65,80" labels="A,B,C" value_labels=1
grouped_bars x=200 y=20 w=200 h=120 groups="G1,G2" series="S1:70,80;S2:60,75" value_labels=1
curve x=20 y=140 w=160 h=100 values="1,3,2" labels="a,b,c"
heatmap x=200 y=160 w=120 h=80 cols=3 rows=2 values="0.1,0.5,0.9;0.3,0.7,0.2" cell_labels=1
table x=340 y=160 w=160 h=60 cols="M,V" rows="a,1;b,2"
code x=20 y=260 w=200 h=60 lines="def f(x):|    return 1" title="a.py"
vec x=240 y=260 n=3 w=90 h=20 labels="a,b,c"
slab x=340 y=260 w=50 h=60 n=3 labels="1,2,3"
box3d x=400 y=260 w=60 h=24 depth=6 label="b"
dot_row x=240 y=300 n=3 labels="x,y,z"
badge x=20 y=340 text="OSS"`;
const r22Top = Semagram.compile(`canvas w=600 h=400 bg=#ffffff figure=method\n${r22Dsl}`, Semagram.themes.original);
assert.equal(r22Top.errors.length, 0, `round 22 topconf compile errors: ${r22Top.errors.join("; ")}`);
assert.ok(/font-size="12" font-weight="600" fill="#111827">40<\/text>/.test(r22Top.svg), "topconf bars value labels use the ink token at 12px");
assert.ok(/font-size="12" fill="#475569">A<\/text>/.test(r22Top.svg), "topconf bars category labels use the muted token at 12px");
assert.ok(/font-size="12" font-weight="600" fill="#111827">70<\/text>/.test(r22Top.svg), "topconf grouped_bars value labels use the ink token at 12px");
assert.ok(/font-size="12" fill="#475569">a<\/text>/.test(r22Top.svg), "topconf curve labels use the muted token at 12px");
assert.ok(/font-size="12" font-weight="600" font-style="italic" fill="#111827">a<\/text>/.test(r22Top.svg), "topconf vec labels use the ink token at 12px");
assert.ok(/font-size="12" font-weight="700" fill="#111827">1<\/text>/.test(r22Top.svg), "topconf slab labels use the ink token at 12px");
assert.ok(/font-size="12" font-weight="700" fill="#111827"><tspan x="430.0" y="27[56]\.\d">b<\/tspan>/.test(r22Top.svg), "topconf box3d label uses the ink token at 12px");
assert.ok(/font-size="12" fill="#475569">x<\/text>/.test(r22Top.svg), "topconf dot_row labels use the muted token at 12px");
assert.ok(/font-size="12" font-weight="600" fill="#111827">OSS<\/text>/.test(r22Top.svg), "topconf badge text uses the ink token at 12px");
assert.ok(/font-size="12" font-weight="700" fill="#111827">M<\/text>/.test(r22Top.svg), "topconf table header uses the ink token");
assert.ok(/font-size="12" font-weight="400" fill="#111827">a,1<\/text>/.test(r22Top.svg), "topconf table cells use the ink token");
assert.ok(/font-size="12" fill="#111827" xml:space="preserve">/.test(r22Top.svg), "topconf code body uses the ink token");
assert.ok(/fill="#1d4ed8" font-weight="700">def<\/tspan>/.test(r22Top.svg), "topconf code keywords keep the keyword token color");
assert.ok(/fill="#475569">a\.py<\/text>/.test(r22Top.svg), "topconf code title uses the muted token");
assert.ok(/fill="#94a3b8">1<\/text>/.test(r22Top.svg), "topconf code line numbers keep the light gray token");

const r22Legacy = Semagram.compile(`canvas w=600 h=400 bg=#ffffff\n${r22Dsl}`, Semagram.themes.original);
assert.equal(r22Legacy.errors.length, 0, `round 22 legacy compile errors: ${r22Legacy.errors.join("; ")}`);
assert.ok(/font-size="9.5" font-weight="600" fill="#111827">40<\/text>/.test(r22Legacy.svg), "legacy bars value labels keep 9.5px");
assert.ok(/font-size="11.5" font-weight="600" font-style="italic" fill="#111827">a<\/text>/.test(r22Legacy.svg), "legacy vec labels keep 11.5px");
assert.ok(/font-size="8.5" font-weight="700" fill="#111827">1<\/text>/.test(r22Legacy.svg), "legacy slab labels keep 8.5px");
assert.ok(/font-size="11.5" font-weight="700" fill="#0f172a"><tspan x="430.0" y="27[56]\.\d">b<\/tspan>/.test(r22Legacy.svg), "legacy box3d label keeps #0f172a at 11.5px");
assert.ok(/font-size="10.5" fill="#475569">x<\/text>/.test(r22Legacy.svg), "legacy dot_row labels keep 10.5px");

const r22Override = Semagram.compile(`canvas w=600 h=400 bg=#ffffff figure=method
style bars.value_color=#be123c bars.label_size=12 heatmap.cell_ink=#0f172a code.keyword_color=#7c3aed vec.label_color=#0f766e ink=#0f172a
${r22Dsl}`, Semagram.themes.original);
assert.equal(r22Override.errors.length, 0, `round 22 style override compile errors: ${r22Override.errors.join("; ")}`);
assert.ok(/font-size="12" font-weight="600" fill="#be123c">40<\/text>/.test(r22Override.svg), "style directive overrides bars.value_color and bars.label_size");
assert.ok(/fill="#7c3aed" font-weight="700">def<\/tspan>/.test(r22Override.svg), "style directive overrides code.keyword_color");
assert.ok(/font-size="12" font-weight="600" font-style="italic" fill="#0f766e">a<\/text>/.test(r22Override.svg), "style directive overrides vec.label_color");
assert.ok(/fill="#0f172a"/.test(r22Override.svg), "style ink= propagates into internal primitive text");
assert.ok(Semagram.tokens["bars.value_color"] && Semagram.profiles.topconf["heatmap.cell_ink"] === "ink", "engine exposes internal text tokens and their topconf values");
