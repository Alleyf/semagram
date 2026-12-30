#!/usr/bin/env node
// End-to-end pipeline: compile -> PNG render -> PPTX audit -> reference review -> report.json
// --fast skips PPTX export/audit for iteration loops; the report is marked mode=fast and is NOT delivery-ready
// (use full verify with --open before delivery). --fast cannot be combined with --open.
// Review hotspots are mapped to source elements by default (--no-map to disable).
// --design: reference-guided design (new content/layout adapted from a reference) — pixel review is advisory,
//           reported but not gated by replication thresholds; mechanism-detail audit gates text-box-heavy
//           generated figures under --strict (disable with --no-detail). Omit --design for pixel replication.
// Usage: node verify.mjs <input.sema|input.scene.json> [--ref ref.png] [--outdir out]
//        [--font arial|times] [--theme original|...] [--open] [--strict] [--no-pptx] [--fast] [--no-map] [--design] [--geometry] [--json]
// --geometry: make the L1 geometry report (overlap, label collision, WCAG contrast) a gating step;
//             it is always reported, but only fails the run when this flag is given.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pathToFileURL } from "node:url";
import { parseArgs, ensureDir, findRoot } from "./_lib.mjs";
import { compileFigure } from "./compile.mjs";
import { auditPptx } from "./pptx-audit.mjs";
import { reviewImages, hotspotText } from "./review.mjs";

export async function verifyAll(opts) {
  const input = opts.input || opts._[0];
  if (!input) throw new Error("Input file required");
  if (opts.fast && opts.open) throw new Error("--fast skips PPTX/PowerPoint and cannot be combined with --open; use full verify for delivery");
  const fast = !!opts.fast;
  const absInput = path.resolve(input);
  const base = path.basename(absInput).replace(/\.(sema|semagram|json)$/i, "");
  const outdir = path.resolve(opts.outdir || path.join(path.dirname(absInput), "semagram_out"));
  ensureDir(outdir);
  const svg = path.join(outdir, base + ".svg");
  const png = path.join(outdir, base + ".png");
  const pptx = opts["no-pptx"] || opts.fast ? null : path.join(outdir, base + ".pptx");
  const steps = [];
  const report = { input: absInput, outdir, font: opts.font || "arial", theme: opts.theme || "original", mode: fast ? "fast" : "full", steps };

  const comp = await compileFigure({ input: absInput, o: svg, png, pptx, font: opts.font || "arial", theme: opts.theme || "original", check: !!opts.check, renderer: opts.renderer });
  steps.push({ name: "compile", ok: comp.ok, detail: comp.ok ? `${comp.format}; ${comp.pngSize?.w || "?"}x${comp.pngSize?.h || "?"}` : comp.errors.join("; ") });
  report.compile = comp;
  if (!comp.ok) {
    report.ok = false;
    fs.writeFileSync(path.join(outdir, "report.json"), JSON.stringify(report));
    return report;
  }

  if (pptx && fs.existsSync(pptx)) {
    const render = {file:path.join(outdir,base+'.office.png'),...comp.pngSize};
    const audit = auditPptx({ file: pptx, render, trace: comp.nativeTrace, font: opts.font || "arial", open: !!opts.open });
    steps.push({ name: "pptx-audit", ok: audit.valid, detail: `shapes=${audit.shapes} equations=${audit.equations} fonts=${audit.fonts.latin.join("/")}${audit.powerpointOpen?.opened ? "; PowerPoint opened" : ""}${audit.problems.length ? "; " + audit.problems.join("; ") : ""}` });
    report.pptxAudit = audit;
    if (audit.powerpointOpen?.opened && fs.existsSync(render.file)) {
      report.officeParity = await reviewImages({ref:png,cand:render.file,out:path.join(outdir,'office-diff.png'),map:absInput});
      const p=report.officeParity;
      steps.push({name:'office-parity',ok:p.pass && !p.candidateScaled,detail:`release check MAE=${p.meanAbs} inkIoU=${p.inkIoU}`});
    }
  } else {
    steps.push({ name: "pptx-audit", ok: null, detail: fast ? "skipped (--fast; not delivery-ready)" : "skipped (--no-pptx)" });
  }

  if (opts.ref) {
    const ref = path.resolve(opts.ref);
    const review = await reviewImages({ ref, cand: png, out: path.join(outdir, "diff.png"), grid: opts.grid || 16, "max-mean": opts["max-mean"], "min-iou": opts["min-iou"], map: opts["no-map"] ? null : (opts.map || opts.source || absInput) });
    const design = !!opts.design;
    const rs = review.residual?.share;
    const rline = rs ? ` residual: missing=${rs.missingInk}% extra=${rs.extraInk}% inkTone=${rs.toneInInk}% bgTone=${rs.backgroundTone}% shade=${rs.shade}%` : "";
    steps.push({ name: design ? "review(design)" : "review", ok: design ? null : review.pass, detail: `meanAbs=${review.meanAbs} ssim=${review.ssim} inkIoU=${review.inkIoU} inkIoU_soft=${review.inkIoU_soft} diffInk=${review.diffInkPixels}${rline}${design ? " (advisory; reference-guided design)" : review.pass ? "" : " (below threshold)"}` });
    report.review = review;
    if (design) report.reviewMode = "design";
  } else {
    steps.push({ name: "review", ok: null, detail: "skipped (no --ref)" });
  }

  const screen=comp.profile==='screen';
  if (opts.design && screen) {
    const failures=comp.lint.filter(s=>/越界|重复 ID|悬空连线|未找到数据集/.test(s));
    report.detailAudit={kind:'screen',pass:!failures.length,failures};
    report.styleAudit={kind:'screen',warnings:comp.lint};
    steps.push({name:'screen-layout',ok:!failures.length,detail:failures.join(', ')||'structural checks passed; inspect legibility at target screen size'});
  } else if (opts.design) {
    if (opts["no-detail"]) steps.push({ name: "detail-audit", ok: null, detail: "skipped (--no-detail)" });
    else {
      const { auditFigure } = await import("./figure-audit.mjs");
      const audit = await auditFigure(absInput, opts);
      steps.push({ name: "detail-audit", ok: audit.skipped ? null : audit.pass, detail: audit.detail });
      report.detailAudit = audit;
    }
    if (!opts["no-style"]) {
      try {
        const { auditStyle } = await import("./style-audit.mjs");
        const st = auditStyle(absInput, svg);
        steps.push({ name: "style-audit", ok: null, detail: `advisory; ${st.detail}` });
        report.styleAudit = st;
      } catch (e) {
        steps.push({ name: "style-audit", ok: null, detail: `skipped (${e.message})` });
      }
    }
  }

  // L1 geometry: computed from the compiled atoms and routed edges, so it needs no reference image.
  try {
    const { geometryOf } = await import(pathToFileURL(path.join(findRoot(), "bin", "geometry.mjs")).href);
    const geo = geometryOf(absInput, { theme: opts.theme || "original" });
    const advisories = Object.entries(geo.advisories).filter(([, ok]) => !ok).map(([k]) => k);
    steps.push({
      name: "geometry", ok: geo.pass,
      detail: `overlap=${geo.overlap.count} crossings=${geo.crossings.count} labels=${geo.labels.occluded}/${geo.labels.total} contrast=${geo.contrast.min ?? "-"}${geo.contrast.skipped ? " (skipped: " + geo.contrast.skipped + ")" : ""}${advisories.length ? "; advisory: " + advisories.join(",") : ""}`,
    });
    report.geometry = geo;
  } catch (e) {
    steps.push({ name: "geometry", ok: null, detail: `skipped (${e.message})` });
  }

  // Complexity: a figure that needs thousands of primitives or megabytes of SVG is over-detailed
  // (a rasterised texture, a per-cell grid, a traced bitmap) rather than drawn with atoms.
  try {
    const svgText = fs.readFileSync(svg, "utf8");
    const counts = {};
    for (const m of svgText.matchAll(/<(text|path|rect|ellipse|polygon|polyline|line|image)[\s>]/g)) counts[m[1]] = (counts[m[1]] || 0) + 1;
    const primitives = Object.values(counts).reduce((a, b) => a + b, 0);
    const maxType = Math.max(0, ...Object.values(counts));
    const bytes = Buffer.byteLength(svgText);
    const maxPrimitives = Number(opts["max-primitives"] || 1500);
    const maxPerType = Number(opts["max-per-type"] || 800);
    const maxBytes = Number(opts["max-svg-kb"] || 1536) * 1024;
    const ok = primitives <= maxPrimitives && maxType <= maxPerType && bytes <= maxBytes;
    const breakdown = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}=${v}`).join(" ");
    steps.push({ name: "complexity", ok, detail: `primitives=${primitives} (${breakdown}) svg=${(bytes / 1024).toFixed(0)}KB; limits ${maxPrimitives}/${maxPerType}/${(maxBytes / 1024).toFixed(0)}KB${ok ? "" : " (over limit: simplify with atoms/assets)"}` });
    report.complexity = { primitives, counts, bytes, maxPrimitives, maxPerType, maxBytes, ok };
  } catch (e) {
    steps.push({ name: "complexity", ok: null, detail: `skipped (${e.message})` });
  }

  const compileOk = report.compile.ok;
  const pptxOk = !report.pptxAudit || report.pptxAudit.valid;
  const reviewOk = !report.review || report.review.pass || !opts.strict || report.reviewMode === "design";
  const lintOk = !(opts.check && report.compile.lint?.length);
  const detailOk = !report.detailAudit || report.detailAudit.pass || report.detailAudit.skipped || !opts.strict;
  const parityOk = !report.officeParity || (report.officeParity.pass && !report.officeParity.candidateScaled);
  const geometryOk = !report.geometry || report.geometry.pass || !opts.geometry;
  const complexityOk = !report.complexity || report.complexity.ok;
  report.ok = compileOk && pptxOk && reviewOk && lintOk && detailOk && geometryOk && complexityOk && (!opts.release || parityOk);
  report.strict = !!opts.strict;
  const r = report.review;
  const replica = !!r && !opts.design;
  const blockers = [];
  if (!report.ok || !opts.strict || fast) blockers.push('full strict verification required');
  if (!report.pptxAudit?.valid) blockers.push('PPTX audit required');
  if (process.platform === 'win32' && !report.pptxAudit?.powerpointOpen?.opened) blockers.push('PowerPoint open test required');
  if (process.platform === 'win32' && opts.open && !report.officeParity) blockers.push('Office render comparison missing');
  if (report.officeParity && (report.officeParity.candidateScaled || !report.officeParity.pass)) blockers.push('Office render differs from SVG; review the exported slide');
  if (!replica && !opts.design) blockers.push('specify --ref or --design');
  if (replica && (r.candidateScaled || !r.mapped && r.hotspots.length || !r.pass || r.thresholds.maxMean > 14 || r.thresholds.minIoU < 0.45)) blockers.push('native size, mapped hotspots and default or stricter thresholds required');
  if (opts.design && (!report.detailAudit?.pass || report.detailAudit.skipped || !report.styleAudit)) blockers.push('complete design audits required');
  report.deliveryBlockers = blockers;
  report.deliveryReady = blockers.length === 0;
  report.manualReview = ['scientific meaning', 'editable layers and asset boundaries', 'final-size legibility'];
  fs.writeFileSync(path.join(outdir, "report.json"), JSON.stringify(report));
  return report;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const rep = await verifyAll(opts);
    if (opts.json) console.log(JSON.stringify(rep));
    else {
      const tag = rep.mode === "fast" ? " [FAST: PPTX audit skipped — not delivery-ready]" : rep.mode === "full" && rep.steps.some(s => s.name === "pptx-audit" && s.ok === null) ? " [PPTX skipped]" : "";
      console.log(`VERIFY ${rep.ok ? "PASS" : "FAIL"}${tag}  ${rep.input}`);
      for (const s of rep.steps) console.log(`  [${s.ok === null ? "skip" : s.ok ? " ok " : "FAIL"}] ${s.name}: ${s.detail}`);
      if (rep.review?.hotspots?.length) console.log("  hotspots: " + rep.review.hotspots.slice(0, 6).map(hotspotText).join(" "));
      console.log(`  report: ${path.join(rep.outdir, "report.json")}`);
    }
    if (!opts.json && rep.deliveryBlockers?.length) console.log('  NOT delivery-ready: ' + rep.deliveryBlockers.join(' | '));
    process.exitCode = (opts.release ? rep.deliveryReady : rep.ok) ? 0 : 1;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
