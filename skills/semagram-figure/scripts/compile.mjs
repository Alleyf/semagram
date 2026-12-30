#!/usr/bin/env node
// Compile a .sema DSL file or a .scene.json file to SVG / PNG / PPTX with diagnostics.
// Usage: node compile.mjs <input.sema|input.scene.json> -o out.svg [--png out.png] [--pptx out.pptx] [--scale 2]
//        [--theme original|neurips|cvpr|nature|science|dark] [--font arial|times] [--check] [--raster] [--json]
// --raster lets a Scene keep its image nodes (mixed candidates, benchmark evaluation). Delivery stays
// vector-only: the native PPTX exporter cannot carry scene images without dropping them.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import { findRoot, run, which, chromePath, parseArgs, readPngSize, ensureDir } from "./_lib.mjs";
import { rasterPng as fastRaster } from "../../../scripts/raster.mjs";

// Inline local raster/vector assets (asset/photo atoms) as base64 data URIs so the
// exported SVG/PPTX is self-contained (same behaviour as bin/semagram.mjs CLI).
export function inlineAssets(dsl, dslDir, root) {
  const mimeMap = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };
  return dsl.replace(/\bsrc="([^"]+)"/g, (m, ref) => {
    if (!ref || ref.startsWith("data:") || ref.startsWith("http://") || ref.startsWith("https://")) return m;
    const cand = [path.resolve(dslDir, ref), path.resolve(root || "", ref)].find(p => p && fs.existsSync(p));
    if (!cand) return m;
    const mime = mimeMap[path.extname(cand).toLowerCase()];
    if (!mime) return m;
    const b64 = fs.readFileSync(cand).toString("base64");
    return `src="data:${mime};base64,${b64}"`;
  });
}

export async function compileFigure(opts) {
  const root = findRoot();
  const input = path.resolve(opts.input || opts._[0] || "");
  if (!input || !fs.existsSync(input)) throw new Error("Input file not found: " + (opts.input || opts._[0] || "(missing)"));
  const outSvg = path.resolve(opts.o || opts.output || input.replace(/\.(sema|semagram|json)$/i, "") + ".svg");
  const outPng = opts.png ? path.resolve(opts.png) : null;
  const outPptx = opts.pptx ? path.resolve(opts.pptx) : null;
  const theme = opts.theme || "original";
  const font = opts.font || "arial";
  for (const f of [outSvg, outPng, outPptx].filter(Boolean)) ensureDir(path.dirname(f));

  const report = { input, svg: outSvg, png: outPng, pptx: outPptx, theme, font, errors: [], lint: [], ok: true, format: null };
  const isScene = /\.json$/i.test(input);

  if (!isScene) {
    report.format = "semagram";
    const { loadEngine } = await import(pathToFileURL(path.join(root, "bin", "semagram.mjs")).href);
    const Semagram = loadEngine();
    const dsl = inlineAssets(fs.readFileSync(input, "utf8"), path.dirname(input), root);
    const themeObj = Semagram.themes[theme] || Semagram.themes.original;
    const res = Semagram.compile(dsl, themeObj);
    report.errors = res.errors || [];
    report.lint = Semagram.lint(dsl);
    report.metrics = Semagram.metricStatus?.();
    report.profile = res.canvas?.profile || 'paper';
    if (report.errors.length) {
      report.ok = false;
      return report;
    }
    fs.writeFileSync(outSvg, res.svg, "utf8");
    report.canvas = { w: res.canvas?.w ?? res.doc?.canvas?.w, h: res.canvas?.h ?? res.doc?.canvas?.h };
    if (outPptx) {
      const out = Semagram.exportNativePptx(dsl, { theme, font });
      const bytes = out.bytes instanceof Uint8Array ? Buffer.from(out.bytes) : Buffer.from(await out.bytes.arrayBuffer());
      fs.writeFileSync(outPptx, bytes);
      report.pptxShapes = out.shapeCount;
      report.metrics = Semagram.metricStatus?.();
      report.nativeTrace = out.trace;
      report.nativeIssues = out.issues;
      if (out.issues?.length) {
        report.errors.push(...out.issues.map(i=>`L${i.line} ${i.type}: ${i.reason}`));
        report.ok = false;
        return report;
      }
      report.pptxFonts = out.fonts || { latin: /^times/i.test(font) ? "Times New Roman" : "Arial", eastAsia: "宋体" };
    }
  } else {
    report.format = "scene";
    const args = [path.join(root, "bin", "scene.mjs"), input, "-o", outSvg];
    if (!opts.raster) args.push("--vector-only");
    if (opts.check) args.push("--check");
    const r = run(process.execPath, args, { cwd: root });
    let sceneInfo = null;
    try { sceneInfo = JSON.parse(String(r.stderr || "")); } catch {}
    if (sceneInfo) {
      report.scene = { counts: sceneInfo.counts, diagnostics: sceneInfo.diagnostics };
      report.lint = (sceneInfo.diagnostics || []).filter(d => d.severity === "warning").map(d => `${d.code || ""} ${d.id || ""}: ${d.message || ""}`.trim());
      report.errors = (sceneInfo.diagnostics || []).filter(d => d.severity === "error").map(d => `${d.code || ""} ${d.id || ""}: ${d.message || ""}`.trim());
      if (sceneInfo.counts) report.canvas = { w: sceneInfo.counts.width || undefined, h: sceneInfo.counts.height || undefined };
    }
    if (r.status !== 0) {
      if (!report.errors.length) report.errors = [String(r.stderr || r.stdout).trim() || "scene.mjs failed"];
      report.ok = false; return report;
    }
    if (outPptx) {
      const r2args = [path.join(root, "bin", "scene.mjs"), input, "-o", outPptx];
      if (!opts.raster) r2args.push("--vector-only");
      const r2 = run(process.execPath, r2args, { cwd: root });
      if (r2.status !== 0) { report.errors.push(String(r2.stderr || r2.stdout).trim()); report.ok = false; return report; }
    }
  }

  if (outPng) {
    if (String(opts.renderer || "").toLowerCase() === "inkscape") {
      // The benchmark gate rasterises with Inkscape; rendering the review PNG with the same engine
      // keeps verify and benchmark from disagreeing about glyph edges and text metrics.
      const ink = which("inkscape");
      if (!ink) { report.errors.push("Inkscape not found in PATH (required for --renderer inkscape)"); report.ok = false; return report; }
      const svgText = fs.readFileSync(outSvg, "utf8");
      const m = /<svg[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"/.exec(svgText) || /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svgText);
      const w = Math.max(1, Math.round(Number(m?.[1] || 1200))), h = Math.max(1, Math.round(Number(m?.[2] || 600)));
      report.canvas = report.canvas || { w, h };
      let last = "";
      for (let attempt = 0; attempt < 3; attempt++) {
        const r = run(ink, [outSvg, "--export-area-page", `--export-width=${w}`, `--export-filename=${outPng}`]);
        if (r.status === 0 && fs.existsSync(outPng)) { last = ""; break; }
        last = String(r.stderr || r.stdout || "").slice(0, 300);
      }
      if (last) { report.errors.push("Inkscape render failed: " + last); report.ok = false; return report; }
      report.pngSize = readPngSize(outPng);
      report.renderer = "inkscape";
    } else {
    const svgText0 = fs.readFileSync(outSvg, "utf8");
    const m0 = /<svg[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"/.exec(svgText0) || /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svgText0);
    const w0 = Math.max(1, Math.round(Number(m0?.[1] || 1200))), h0 = Math.max(1, Math.round(Number(m0?.[2] || 600)));
    // Fast path: a native single-pass rasteriser renders the same SVG in a fraction of the time a
    // headless browser needs to start, with cleaner edge coverage. Chrome stays as the fallback.
    const fastPng = opts["fast-raster"] ? await fastRaster(svgText0, { width: w0 * Math.max(1, Number(opts.scale || 1)), height: h0 * Math.max(1, Number(opts.scale || 1)), supersample: opts.supersample === undefined ? 2 : opts.supersample }) : null;
    if (fastPng) {
      fs.writeFileSync(outPng, fastPng);
      report.canvas = report.canvas || { w: w0, h: h0 };
      report.rasteriser = "resvg";
      report.pngSize = readPngSize(outPng);
      if (report.lint.length && opts.check) { report.ok = false; report.errors.push("lint --check failed: " + report.lint.join("; ")); }
      return report;
    }
    const chrome = chromePath();
    if (!chrome) { report.errors.push("Chrome/Edge not found; set CHROME_PATH to render PNG"); report.ok = false; return report; }
    const svgText = fs.readFileSync(outSvg, "utf8");
    const m = /<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/.exec(svgText) || /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svgText);
    const w = Math.max(1, Math.round(Number(m?.[1] || 1200))), h = Math.max(1, Math.round(Number(m?.[2] || 600)));
    report.canvas = report.canvas || { w, h };
    // --scale renders the raster at a higher device pixel ratio: same vector content, higher ink
    // density. It matters when a replica is compared with a high-resolution original, whose glyph
    // edges a 1x render can only approximate once upscaled.
    const scale = Math.max(1, Number(opts.scale || 1));
    const r = run(chrome, [
      "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
      `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`,
      `--screenshot=${outPng}`, pathToFileURL(outSvg).href,
    ]);
    if (r.status !== 0 || !fs.existsSync(outPng)) { report.errors.push("Chrome render failed: " + String(r.stderr || "").slice(0, 300)); report.ok = false; return report; }
    report.pngSize = readPngSize(outPng);
    }
  }
  if (report.lint.length && opts.check) { report.ok = false; report.errors.push("lint --check failed: " + report.lint.join("; ")); }
  return report;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const rep = await compileFigure(opts);
    if (opts.json) console.log(JSON.stringify(rep));
    else {
      if (rep.errors.length) console.error("ERRORS:\n" + rep.errors.map(e => "  - " + e).join("\n"));
      if (rep.lint.length) {
        const cap = opts["all-lint"] ? rep.lint.length : 6;
        const more = rep.lint.length > cap ? `\n  ... +${rep.lint.length - cap} more lint warnings (--all-lint to list)` : "";
        console.error(`LINT (${rep.lint.length}):\n` + rep.lint.slice(0, cap).map(e => "  - " + e).join("\n") + more);
      }
      if (rep.ok) console.log(`OK ${rep.format} -> ${rep.svg}${rep.png ? " | " + rep.png + ` (${rep.pngSize?.w}x${rep.pngSize?.h})` : ""}${rep.pptx ? " | " + rep.pptx + ` (${rep.pptxShapes} shapes, ${rep.pptxFonts?.latin}/${rep.pptxFonts?.eastAsia})` : ""}`);
    }
    process.exitCode = rep.ok ? 0 : 1;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
