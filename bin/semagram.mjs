#!/usr/bin/env node
// Zero-dependency CLI compiler for Semagram DSL (.sema -> .svg / .json)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {systemWidth,metricStatus} from './font-metrics.mjs';
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.resolve(__dirname, "..", "semagram.html");

// Times New Roman advance widths (1/1000 em) for the subset used by math / labels.
// The browser measures with a real canvas; Node has no canvas, and the old
// `length * 7` shim ignored both font size and glyph width, which made every
// subscript/superscript in CLI renders collide with its base glyph.
const ADV_TIMES = {
  " ": 250, "!": 333, "\"": 408, "#": 500, "$": 500, "%": 833, "&": 778, "'": 180, "(": 333, ")": 333, "*": 500, "+": 564, ",": 250, "-": 333, ".": 250, "/": 278,
  "0": 500, "1": 500, "2": 500, "3": 500, "4": 500, "5": 500, "6": 500, "7": 500, "8": 500, "9": 500,
  ":": 278, ";": 278, "<": 564, "=": 564, ">": 564, "?": 444, "@": 921,
  "A": 722, "B": 667, "C": 667, "D": 722, "E": 611, "F": 556, "G": 722, "H": 722, "I": 333, "J": 389, "K": 722, "L": 611, "M": 889, "N": 722, "O": 722, "P": 556, "Q": 722, "R": 667, "S": 556, "T": 611, "U": 722, "V": 722, "W": 944, "X": 722, "Y": 722, "Z": 611,
  "[": 333, "\\": 278, "]": 333, "^": 469, "_": 500, "`": 333,
  "a": 444, "b": 500, "c": 444, "d": 500, "e": 444, "f": 333, "g": 500, "h": 500, "i": 278, "j": 278, "k": 500, "l": 278, "m": 778, "n": 500, "o": 500, "p": 500, "q": 500, "r": 333, "s": 389, "t": 278, "u": 500, "v": 500, "w": 722, "x": 500, "y": 500, "z": 444,
  "{": 480, "|": 200, "}": 480, "~": 541,
  "∈": 778, "ℝ": 722, "‖": 333, "σ": 500, "λ": 500, "τ": 444, "α": 500, "β": 500, "γ": 500, "δ": 500, "θ": 500, "μ": 500, "π": 500, "ρ": 500, "φ": 500, "ψ": 500, "ω": 500, "Δ": 612, "Σ": 600, "⊙": 700, "⊕": 700, "≤": 564, "≥": 564, "×": 564, "−": 564, "·": 250, "→": 900, "…": 1000, "∑": 600, "√": 500, "≈": 564, "≠": 564, "⊆": 700, "∪": 700, "∩": 700, "∞": 800, "∇": 700, "∂": 500, "∀": 700, "∃": 700, "±": 564, "⟨": 350, "⟩": 350, "é": 444, "’": 333, "“": 444, "”": 444
};
// Per-character fallback advances (used only when the machine has no readable font file).
function tableAdvance(ch, font) {
  const m = /([\d.]+)px/.exec(font);
  const size = m ? parseFloat(m[1]) : 12;
  const bold = /bold|[6-9]00/.test(font);
  const sans = /Arial|Helvetica|sans-serif/i.test(font);
  let adv = /[⺀-鿿가-힯豈-﫿！-｠]/u.test(ch) ? 1000 : ADV_TIMES[ch];
  if (adv === undefined) adv = /[A-Z]/.test(ch) ? 660 : /[a-z]/.test(ch) ? 470 : /[0-9]/.test(ch) ? 500 : /[Ͱ-Ͽ]/.test(ch) ? 520 : 520;
  return adv * size / 1000 * (bold ? 1.04 : 1) * (sans ? 1.03 : 1);
}
// Layout gates run with the frozen per-character table by default so benchmark figures and
// calibrated fixtures stay comparable across rounds. SEMAGRAM_STRICT_LAYOUT=1 measures with the
// installed font's real advances instead: the table approximates every family with Times advances
// x1.03 (x1.04 bold), which under-measures Arial by 4-6% and ignores that Comic Sans is wider than
// Times, so tight labels slip past the overflow / overlap / crossing checks. See docs/DSL_SPEC.md.
export const strictLayout = () => /^(1|true|on)$/i.test(String(process.env.SEMAGRAM_STRICT_LAYOUT || ""));
export function estimateTextWidth(text, font = "") {
  if (strictLayout()) return systemWidth(String(text), font, tableAdvance);
  return [...String(text)].reduce((w, ch) => w + tableAdvance(ch, font), 0);
}
export function loadEngine(htmlFile) {
  const file = htmlFile || htmlPath;
  // The workbench is build output, not a tracked file. A fresh checkout (or a new worktree)
  // has no semagram.html yet, so build it once on demand instead of failing the first compile.
  if (!fs.existsSync(file)) {
    const build = path.resolve(__dirname, "..", "scripts", "build.mjs");
    if (fs.existsSync(build)) {
      const r = spawnSync(process.execPath, [build], { cwd: path.resolve(__dirname, ".."), encoding: "utf8" });
      if (r.status !== 0) throw new Error(`Missing ${path.basename(file)} and the build failed: ${String(r.stderr || r.stdout || "").slice(0, 200)}`);
    }
  }
  if (!fs.existsSync(file)) throw new Error(`Missing ${path.basename(file)} (a build artifact). Run "npm run build" first.`);
  const html = fs.readFileSync(file, "utf8");
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error("Cannot locate engine script inside semagram.html");
  const makeCtx = () => {
    let font = "";
    return {
      get font() { return font; }, set font(v) { font = String(v || ""); },
      measureText: (s) => ({ width: systemWidth(String(s), font, estimateTextWidth) }),
      scale(){}, drawImage(){}, fillRect(){}, createImageData(){ return { data: new Uint8ClampedArray(4) }; }, putImageData(){}, getImageData(){ return { data: new Uint8ClampedArray(4) }; }, setTransform(){}, save(){}, restore(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}, fill(){}, arc(){}, closePath(){}
    };
  };
  const dummyEl = () => ({
    style: {}, classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    dataset: {}, value: "", textContent: "", innerHTML: "",
    addEventListener(){}, setAttribute(){}, appendChild(){},
    querySelector(){ return null; }, querySelectorAll(){ return []; },
    getContext(){ return makeCtx(); },
    getBoundingClientRect(){ return { left: 0, top: 0, width: 1000, height: 600 }; }
  });
  const ctx = {
    window: {}, document: { getElementById: dummyEl, querySelector: ()=>null, querySelectorAll: ()=>[], createElement: dummyEl, addEventListener(){} },
    addEventListener(){}, removeEventListener(){}, console, Math, parseInt, parseFloat, isNaN, isFinite,
    String, Number, Array, Object, RegExp, JSON, Set, Map, Uint8Array, DataView, ArrayBuffer, TextEncoder,
    setTimeout, clearTimeout, requestAnimationFrame: cb => cb(),
    URL: { createObjectURL: ()=>"blob:x", revokeObjectURL(){} }, Blob: class { constructor(parts = []) { this.parts = parts; } async arrayBuffer() { const bufs = this.parts.map(p => p instanceof Uint8Array ? Buffer.from(p) : Buffer.from(String(p))); return Buffer.concat(bufs); } }, Image: class {},
    btoa: s => Buffer.from(s, "binary").toString("base64"), localStorage: { getItem: ()=>null, setItem(){} }
  };
  ctx.window = ctx;
  vm.runInNewContext(m[1], ctx);
  ctx.Semagram.metricStatus=metricStatus;
  return ctx.Semagram;
}

function parseArgs(argv) {
  const opts = { theme: "original", font: "arial", detail: "medium", lint: false, check: false, jsonIr: false, output: null, data: null, input: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--version" || a === "-v") opts.version = true;
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--lint") opts.lint = true;
    else if (a === "--check") opts.check = true;
    else if (a === "--json-ir") opts.jsonIr = true;
    else if ((a === "-o" || a === "--output") && argv[i + 1]) opts.output = argv[++i];
    else if (a === "--theme" && argv[i + 1]) opts.theme = argv[++i];
    else if (a === "--font" && argv[i + 1]) opts.font = argv[++i];
    else if (a === "--detail" && argv[i + 1]) opts.detail = argv[++i];
    else if (a === "--data" && argv[i + 1]) opts.data = argv[++i];
    else if (a === "--tokens" && argv[i + 1]) opts.tokens = argv[++i];
    else if (!opts.input && !a.startsWith("-")) opts.input = a;
  }
  return opts;
}

function loadDataset(filePath, Semagram) {
  const key = path.basename(filePath).replace(/\.(csv|json)$/i, "").replace(/[^a-zA-Z0-9_]/g, "_");
  const raw = fs.readFileSync(filePath, "utf8");
  const rows = filePath.toLowerCase().endsWith(".json")
    ? JSON.parse(raw)
    : raw.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith("#"))
        .map(l => l.split(/[,\t]+/).map(v => v.trim()))
        .filter(c => c.length >= 2 && Number.isFinite(Number(c[0])) && Number.isFinite(Number(c[1])))
        .map(c => [Number(c[0]), Number(c[1]), c.length >= 3 ? Number(c[2]) || 0 : 0]);
  Semagram.registerData(key, rows);
  return { key, count: rows.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  const Semagram = loadEngine();
  if (opts.version) { console.log(Semagram.version); process.exit(0); }
  if (opts.help || !opts.input) {
    console.log("Usage: semagram <input.sema> [-o out.svg|out.pptx] [--theme original|neurips|cvpr|nature|science|dark] [--font arial|times] [--detail low|medium|high|ultra] [--data pts.csv] [--tokens tokens.json|topconf|legacy] [--lint] [--check] [--json-ir]");
    process.exit(opts.help ? 0 : 1);
  }
  if (opts.data) {
    const info = loadDataset(opts.data, Semagram);
    console.log(`Loaded dataset "${info.key}" (${info.count} points)`);
  }
  const dsl = fs.readFileSync(opts.input, "utf8");
  const dslDir = path.dirname(path.resolve(opts.input));
  const mimeMap = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };
  const inlinedDsl = dsl.replace(/\bsrc="([^"]+)"/g, (m, ref) => {
    if (ref.startsWith("data:") || ref.startsWith("http://") || ref.startsWith("https://")) return m;
    const cand = [path.resolve(dslDir, ref), path.resolve(__dirname, "..", ref)].find(p => fs.existsSync(p));
    if (!cand) return m;
    const ext = path.extname(cand).toLowerCase();
    const mime = mimeMap[ext];
    if (!mime) return m;
    const b64 = fs.readFileSync(cand).toString("base64");
    return `src="data:${mime};base64,${b64}"`;
  });
  const theme = Semagram.themes[opts.theme] || Semagram.themes.original;
  // --tokens accepts a JSON file of token overrides or a profile name (e.g. topconf, legacy).
  let tokens;
  if (opts.tokens) {
    if (fs.existsSync(opts.tokens)) tokens = JSON.parse(fs.readFileSync(opts.tokens, "utf8"));
    else tokens = { profile: opts.tokens };
  }
  const res = Semagram.compile(inlinedDsl, { theme: opts.theme, detail: opts.detail, tokens });
  const warns = res.lintWarnings || Semagram.lint(dsl);
  if (res.errors?.length) {
    console.error("Compile errors:", res.errors);
    process.exit(1);
  }
  if (opts.lint || opts.check) {
    if (warns.length) console.warn("Lint warnings:", warns);
    else console.log("Lint: 0 warnings");
  }
  if (opts.check && warns.length) process.exit(1);
  if (opts.output) {
    if (opts.output.toLowerCase().endsWith(".pptx")) {
      if (!Semagram.exportNativePptx) throw new Error("Native PPTX exporter unavailable");
      console.warn("PPTX is an approximate legacy export; use SVG for visual fidelity. Complex components may be simplified or omitted.");
      const out = Semagram.exportNativePptx(inlinedDsl, { theme: opts.theme, font: opts.font, detail: opts.detail, tokens });
      if (out.issues?.length) {
        for (const row of out.issues) console.warn(`L${row.line} ${row.type}: ${row.reason}`);
        if (opts.check) throw Error('Incomplete PPTX export');
      }
      const rawBytes = out.bytes instanceof Uint8Array ? Buffer.from(out.bytes) : Buffer.from(await out.bytes.arrayBuffer());
      fs.writeFileSync(opts.output, rawBytes);
      console.log(`Wrote native editable PPTX ${opts.output} (${rawBytes.length} bytes, ${out.shapeCount} shapes, font ${out.fonts?.latin || "Arial"} / ${out.fonts?.eastAsia || "宋体"})`);
    } else {
      const outContent = opts.jsonIr ? JSON.stringify(res.doc, (k,v) => v instanceof Map ? Object.fromEntries(v) : v, 2) : res.svg;
      fs.writeFileSync(opts.output, outContent, "utf8");
      console.log(`Wrote ${opts.output} (${outContent.length} bytes)`);
    }
  }
}
