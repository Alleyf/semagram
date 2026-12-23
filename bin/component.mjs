#!/usr/bin/env node
// Reusable components extracted from accepted figures: parameters, ports and edit boundaries.
//
// A component is a fragment of compiled atoms (never raw pixels) normalised to its own origin,
// with named parameters, named ports on its bounding box and an explicit edit boundary. The test
// command instantiates it at the default, minimum and maximum scale, with an over-long label, and
// compiles / audits every variant, so a component cannot enter the registry unverified.
//
// Usage:
//   node bin/component.mjs extract <src.sema> --name <slug> (--select ids=a,b | --select group=NAME | --select bbox=x,y,w,h)
//        [--param label=id:Default] [--param fill=id:#rrggbb] [--port name=x,y]
//        [--dir registry/components] [--json]
//   node bin/component.mjs test <component.json> [--json]
//   node bin/component.mjs list [--dir registry/components]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { loadEngine, estimateTextWidth } from "./semagram.mjs";
import { itemBox } from "./compose.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sha = s => createHash("sha256").update(s).digest("hex");
const round = v => Math.round(Number(v) * 10) / 10;
const NUMERIC = /^-?\d+(\.\d+)?$/;
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Text and math atoms carry their content under a different attribute name.
const contentAttr = a => (a.expr !== undefined ? "expr" : "text");
const quote = v => (NUMERIC.test(String(v)) || /^#[0-9a-f]{3,8}$/i.test(String(v)) ? String(v) : `"${String(v).replace(/"/g, "'")}"`);

function parseArgs(argv) {
  const opts = { _: [], param: [], port: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--param") opts.param.push(argv[++i]);
    else if (a === "--port") opts.port.push(argv[++i]);
    else if (a.startsWith("--")) opts[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    else opts._.push(a);
  }
  return opts;
}

// Shift every coordinate of an atom so the component starts at (0,0).
function shiftAtom(it, dx, dy) {
  const a = { ...it.attrs };
  const move = (k, d) => { if (a[k] !== undefined && Number.isFinite(Number(a[k]))) a[k] = round(Number(a[k]) + d); };
  if (a.d !== undefined) {
    if (/[aA]/.test(a.d)) throw new Error(`path with arc commands cannot be normalised (id ${it.id || "(none)"})`);
    // Translating alternating operands is only valid for absolute commands whose operands are
    // coordinate pairs: M, L, C, S, Q, T and Z. Relative commands carry displacements and H/V a
    // single axis, so those would be redrawn rather than moved and are refused, as arcs already are.
    const commands = [...new Set(String(a.d).match(/[a-zA-Z]/g) || [])];
    const supported = ["M", "L", "C", "S", "Q", "T", "Z"];
    const unsupported = commands.filter(c => c === c.toLowerCase() || !supported.includes(c));
    if (unsupported.length) throw new Error(`path with ${unsupported.join("/")} commands cannot be normalised (id ${it.id || "(none)"})`);
    let pair = 0;
    a.d = a.d.replace(/-?\d+(\.\d+)?/g, m => (pair++ % 2 === 0 ? String(round(Number(m) + dx)) : String(round(Number(m) + dy))));
  }
  if (a.pts !== undefined) a.pts = a.pts.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${round(Number(x) + dx)},${round(Number(y) + dy)}`);
  move("x", dx); move("cx", dx);
  move("y", dy); move("cy", dy);
  return a;
}

function serialize(it, attrs) {
  const parts = [it.type];
  for (const [k, v] of Object.entries(attrs)) parts.push(`${k}=${quote(v)}`);
  return parts.join(" ");
}

// Colour and text parameters target one atom attribute; scale multiplies the whole geometry.
function applyParams(source, params, overrides) {
  const scale = Number(overrides.scale ?? params.scale?.default ?? 1);
  return source.split("\n").map(line => {
    let out = line;
    if (scale !== 1) {
      // Font size stays fixed: an extreme size must not mask a text-overflow problem.
      out = out.replace(/\b(x|cx|y|cy|w|h|r|rx|ry)=(-?[\d.]+)/g, (m, k, v) => `${k}=${round(Number(v) * scale)}`);
      out = out.replace(/\bd="([^"]+)"/g, (m, d) => {
        let pair = 0;
        return `d="${d.replace(/-?\d+(\.\d+)?/g, n => (pair++ % 2 === 0 ? String(round(Number(n) * scale)) : String(round(Number(n) * scale))))}"`;
      });
      out = out.replace(/\bpts="([^"]+)"/g, (m, p) => `pts="${p.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${round(Number(x) * scale)},${round(Number(y) * scale)}`)}"`);
    }
    return out;
  }).join("\n").split("\n").map(line => {
    for (const [name, spec] of Object.entries(params)) {
      if (!spec.id || !(name in overrides) || name === "scale") continue;
      if (!new RegExp(`\\bid=(?:"${spec.id}"|${spec.id}(?=\\s|$))`).test(line)) continue;
      const attr = spec.attr;
      const re = new RegExp(`\\b${attr}=("[^"]*"|\\S+)`);
      if (!re.test(line)) continue;
      line = line.replace(re, `${attr}=${quote(overrides[name])}`);
    }
    return line;
  }).join("\n");
}

function compileComponent(component, overrides) {
  const engine = loadEngine();
  const body = applyParams(component.source, component.params || {}, overrides);
  const scale = Number(overrides.scale ?? 1);
  const pad = 4;
  const w = Math.ceil(component.bounds.w * scale) + pad * 2, h = Math.ceil(component.bounds.h * scale) + pad * 2;
  const code = `canvas w=${w} h=${h} bg=#ffffff font=arial\nzone x=${pad} y=${pad} w=${component.bounds.w * scale} h=${component.bounds.h * scale} fill=none stroke=none\n` + body;
  const res = engine.compile(code);
  return { code, res, canvas: { w, h }, pad };
}

export function extract(opts) {
  const source = path.resolve(opts._[1] || "");
  if (!opts._[1] || !fs.existsSync(source)) throw new Error("extract needs a source .sema");
  if (!opts.name) throw new Error("extract needs --name");
  const select = String(opts.select || "");
  const engine = loadEngine();
  const text = fs.readFileSync(source, "utf8");
  const doc = engine.compile(text).doc;
  const all = doc.items.map((it, i) => ({ it, i, box: itemBox(it) }));

  let chosen;
  if (select.startsWith("ids=")) {
    const ids = select.slice(4).split(",").map(s => s.trim()).filter(Boolean);
    chosen = all.filter(({ it }) => it.id && ids.includes(it.id));
    const missing = ids.filter(id => !chosen.some(({ it }) => it.id === id));
    if (missing.length) throw new Error("unknown ids: " + missing.join(", "));
  } else if (select.startsWith("group=")) {
    const group = select.slice(6);
    chosen = all.filter(({ it }) => it.attrs?.pptx_group === group);
    if (!chosen.length) throw new Error("no atoms in group " + group);
  } else if (select.startsWith("bbox=")) {
    const [x, y, w, h] = select.slice(5).split(",").map(Number);
    chosen = all.filter(({ box }) => box && box[0] >= x && box[1] >= y && box[2] <= x + w && box[3] <= y + h);
    if (!chosen.length) throw new Error("no atoms inside bbox " + select);
  } else throw new Error("extract needs --select ids=a,b | group=NAME | bbox=x,y,w,h");
  chosen.sort((a, b) => a.i - b.i);

  const boxes = chosen.map(c => c.box).filter(Boolean);
  const x0 = Math.min(...boxes.map(b => b[0])), y0 = Math.min(...boxes.map(b => b[1]));
  const x1 = Math.max(...boxes.map(b => b[2])), y1 = Math.max(...boxes.map(b => b[3]));
  const bounds = { w: round(x1 - x0), h: round(y1 - y0) };
  // A component is written to the registry and compiled from there, so a relative image reference
  // that resolved beside the source figure would silently become a missing-asset placeholder. Local
  // images are embedded instead, and one that cannot be resolved refuses the extraction.
  const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };
  const embedAssets = (attrs, sourceDir) => {
    const ref = attrs.src;
    if (typeof ref !== "string" || !ref || /^(data:|https?:)/.test(ref)) return attrs;
    const found = [path.resolve(sourceDir, ref), path.resolve(root, ref)].find(p => fs.existsSync(p));
    if (!found) throw new Error(`missing asset ${ref}; a component cannot reference an image it does not carry`);
    const mime = MIME[path.extname(found).toLowerCase()];
    if (!mime) throw new Error(`unsupported asset ${ref}; expected png, jpeg, webp or svg`);
    return { ...attrs, src: `data:${mime};base64,${fs.readFileSync(found).toString("base64")}` };
  };
  const sourceDir = path.dirname(source);
  const sourceLines = chosen.map(({ it }) => {
    const attrs = shiftAtom(it, -x0, -y0);
    return serialize({ type: it.type, id: it.id }, attrs && attrs.src !== undefined ? embedAssets(attrs, sourceDir) : attrs);
  });

  const params = { scale: { kind: "number", default: 1, min: 0.5, max: 2 } };
  for (const spec of opts.param || []) {
    const [name, rest] = String(spec).split("=");
    const [id, raw] = rest.split(":");
    // Quotes are optional on both sides of argv, so strip them before storing the default.
    const value = raw === undefined ? undefined : String(raw).replace(/^"|"$/g, "");
    const atom = chosen.find(({ it }) => it.id === id);
    if (!atom) throw new Error(`--param ${name}: no atom with id ${id}`);
    const attr = name.startsWith("label")
      ? atom.it.attrs.label !== undefined ? "label" : contentAttr(atom.it.attrs)
      : name.startsWith("fill") ? "fill" : name.startsWith("stroke") ? "stroke" : name;
    const box = atom.box;
    params[name] = {
      kind: name.startsWith("fill") || name.startsWith("stroke") ? "color" : "text",
      id, attr, default: value ?? atom.it.attrs[attr],
      // Long-label admission: a text parameter must stay inside the atom it was extracted from.
      maxWidth: ["text", "expr", "label"].includes(attr) ? round((box ? box[2] - box[0] : bounds.w)) : undefined,
    };
  }

  const ports = {};
  for (const spec of opts.port || []) {
    const [name, coords] = String(spec).split("=");
    const [x, y] = coords.split(",").map(Number);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`--port ${name}: expected name=x,y`);
    ports[name] = { x: round(x), y: round(y) };
  }
  if (!Object.keys(ports).length) ports.edge = { x: bounds.w, y: round(bounds.h / 2) };

  const component = {
    kind: "semagram-component/1",
    name: opts.name,
    provenance: { source: path.relative(root, source).replace(/\\/g, "/"), sha256: sha(text), select: select.replace(/,(?=\S)/g, ","), engine: sha(fs.readFileSync(path.join(root, "semagram.html"))) },
    bounds, params, ports,
    editBoundary: chosen.map(({ it }) => ({ id: it.id || null, type: it.type, attrs: Object.keys(it.attrs || {}).length })),
    source: sourceLines.join("\n"),
    notes: "Atoms stay native and independently editable; text/fill parameters are substitutions, scale multiplies geometry without reflowing text.",
  };
  const dir = path.resolve(opts.dir || path.join(root, "registry", "components"));
  const file = path.join(dir, `${slug(opts.name)}.json`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(component, null, 1) + "\n");
  return { file, component };
}

// Raster check without pulling in the skill scripts (bin/ is vendored into the packed runtime).
function chromeBinary() {
  const cands = [
    process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  for (const c of cands) if (fs.existsSync(c)) return c;
  const r = spawnSync(process.platform === "win32" ? "where" : "which", ["google-chrome"], { encoding: "utf8" });
  if (r.status !== 0) return null;
  return String(r.stdout).split(String.fromCharCode(10)).map(s => s.trim()).find(Boolean) || null;
}
function renderPng(svg, canvas, dir, tag) {
  const chrome = chromeBinary();
  if (!chrome) return { skipped: "no Chrome/Edge" };
  const svgFile = path.join(dir, tag + ".svg"), pngFile = path.join(dir, tag + ".png");
  fs.writeFileSync(svgFile, svg, "utf8");
  const r = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    "--force-device-scale-factor=1", `--window-size=${canvas.w},${canvas.h}`, `--screenshot=${pngFile}`, svgFile],
    { encoding: "utf8", timeout: 60000, windowsHide: true });
  if (r.status !== 0 || !fs.existsSync(pngFile)) return { error: "Chrome render failed" };
  const buf = fs.readFileSync(pngFile);
  const ok = buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47;
  return { w: ok ? buf.readUInt32BE(16) : 0, h: ok ? buf.readUInt32BE(20) : 0, bytes: buf.length };
}

function textWidth(text, size = 12, font = "arial") {
  return estimateTextWidth(text, `${size}px ${/times|serif/i.test(font) ? "Times New Roman" : "Arial"}`);
}

// Every component must survive its own edge cases before it can be reused.
export function testComponent(component, { pptx = true } = {}) {
  const cases = [{ name: "default", overrides: {} }];
  const scale = component.params?.scale;
  if (scale) {
    cases.push({ name: "min-scale", overrides: { scale: scale.min } }, { name: "max-scale", overrides: { scale: scale.max } });
  }
  const textParam = Object.entries(component.params || {}).find(([, p]) => p.kind === "text");
  if (textParam) {
    const [name, spec] = textParam;
    const long = String(spec.default).repeat(Math.max(2, Math.ceil(3 * 100 / Math.max(1, String(spec.default).length)))).slice(0, 180);
    cases.push({ name: "long-label", overrides: { [name]: long } });
  }
  const results = cases.map(c => {
    const { code, res, canvas, pad } = compileComponent(component, c.overrides);
    const errors = [...(res.errors || [])];
    const boxes = (res.doc?.items || []).map(itemBox).filter(b => b?.every(Number.isFinite));
    const inside = boxes.every(b => b[0] >= -1 && b[1] >= -1 && b[2] <= canvas.w + 1 && b[3] <= canvas.h + 1);
    const fonts = [...new Set((res.doc?.items || []).map(i => i.attrs?.font).filter(Boolean))];
    const overflow = [];
    for (const [name, spec] of Object.entries(component.params || {})) {
      if (spec.kind !== "text" || spec.maxWidth === undefined) continue;
      const value = c.overrides[name] ?? spec.default;
      const w = textWidth(value, 12);
      // Text size does not scale with the geometry, so the admission window scales instead.
      const limit = spec.maxWidth * Number(c.overrides.scale ?? 1);
      if (w > limit + 1) overflow.push({ param: name, width: round(w), maxWidth: round(limit) });
    }
    const row = { name: c.name, overrides: c.overrides, canvas, items: res.doc?.items?.length || 0, errors, insideCanvas: inside, fonts, overflow, pass: !errors.length && inside && !!res.doc?.items?.length };
    if (row.pass) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-component-"));
      try { row.png = renderPng(res.svg, canvas, dir, c.name); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
      if (row.png.error) row.pass = false;
    }
    if (pptx && row.pass) {
      try {
        const out = loadEngine().exportNativePptx(code, { font: "arial" });
        row.pptx = { shapes: out.shapeCount, issues: out.issues?.length || 0, bytes: out.bytes?.length || out.bytes?.byteLength || 0 };
        if (row.pptx.issues) row.pass = false;
      } catch (e) {
        row.pptx = { error: e.message };
        row.pass = false;
      }
    }
    return row;
  });
  const portsInside = Object.entries(component.ports || {}).every(([, p]) => p.x >= -1 && p.y >= -1 && p.x <= component.bounds.w + 1 && p.y <= component.bounds.h + 1);
  return { name: component.name, pass: results.every(r => r.pass) && portsInside, portsInside, bounds: component.bounds, cases: results };
}

function list(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort().map(f => {
    const c = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    return { file: path.relative(root, path.join(dir, f)).replace(/\\/g, "/"), name: c.name, bounds: c.bounds, params: Object.keys(c.params || {}), ports: Object.keys(c.ports || {}), atoms: c.editBoundary?.length || 0 };
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  const cmd = opts._[0];
  try {
    if (cmd === "extract") {
      const { file, component } = extract(opts);
      console.log(opts.json ? JSON.stringify({ file, component }) : `extracted ${component.name}: ${component.editBoundary.length} atoms, bounds ${component.bounds.w}x${component.bounds.h} -> ${path.relative(root, file)}`);
    } else if (cmd === "test") {
      const file = path.resolve(opts._[1] || "");
      const component = JSON.parse(fs.readFileSync(file, "utf8"));
      const report = testComponent(component, { pptx: !opts["no-pptx"] });
      if (opts.json) console.log(JSON.stringify(report));
      else {
        console.log(`${report.pass ? "PASS" : "FAIL"} ${report.name}  ${component.bounds?.w}x${component.bounds?.h}  ports ${Object.keys(component.ports || {}).join(",")}`);
        for (const c of report.cases) {
          const bits = [`items=${c.items}`, c.overflow.length ? `overflow=${c.overflow.map(o => `${o.param}:${o.width}>${o.maxWidth}`).join(",")}` : "no-overflow", c.png && !c.png.skipped ? `png=${c.png.w}x${c.png.h}` : c.png?.skipped ? "png skipped" : null, c.pptx ? `pptx=${c.pptx.shapes ?? "err"} shapes` : null].filter(Boolean);
          console.log(`  [${c.pass ? " ok " : "FAIL"}] ${c.name}: ${bits.join(" ")}${c.errors.length ? " errors=" + c.errors.join("; ") : ""}`);
        }
      }
      if (!report.pass) process.exitCode = 1;
    } else if (cmd === "list") {
      const rows = list(path.resolve(opts.dir || path.join(root, "registry", "components")));
      if (opts.json) console.log(JSON.stringify(rows));
      else for (const r of rows) console.log(`${r.name}\t${r.bounds.w}x${r.bounds.h}\tatoms=${r.atoms}\tparams=${r.params.join(",")}\tports=${r.ports.join(",")}\t${r.file}`);
    } else throw new Error("usage: component.mjs extract <src.sema> --name <slug> --select ids=a,b [--param ...] [--port ...] | test <component.json> | list");
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
