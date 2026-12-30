#!/usr/bin/env node
// Build layout skeletons for the bundled Top-Venue Reference Atlas (45 figures).
// Each skeleton stores the reference figure's normalised panel geometry, column count, tone
// palette and type scale so that reference-driven generation (`bin/refgen.mjs`) and the
// `referencePlan` / `referenceFit` gates in `style-audit.mjs` can run offline without decoding
// the atlas images at audit time.
// Usage: node scripts/build_atlas_skeletons.mjs [--out <json>]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { probeImage } from "../skills/semagram-figure/scripts/probe.mjs";
import { buildGuide } from "../skills/semagram-figure/scripts/ref_guide.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = path.join(root, "skills", "semagram-figure");
const catalog = JSON.parse(fs.readFileSync(path.join(skillDir, "references", "venue-catalog.json"), "utf8"));
const outArg = process.argv.indexOf("--out");
const outPath = outArg > 0 ? path.resolve(process.argv[outArg + 1]) : path.join(skillDir, "references", "venue-skeletons.json");

const round3 = (v) => Math.round(v * 1000) / 1000;
const skeletons = [];
for (const c of catalog.cases) {
  const preview = path.join(skillDir, "references", c.image);
  if (!fs.existsSync(preview)) continue;
  let probe;
  try {
    probe = probeImage({ _: [preview], max: 40, "min-area": 48, palette: 8 });
  } catch (e) {
    console.error("skip", c.id, e.message);
    continue;
  }
  const guide = buildGuide(probe, null);
  const W = guide.size.w, H = guide.size.h;
  const panels = guide.layout.panels
    .map((p) => ({ x: round3(p.x / W), y: round3(p.y / H), w: round3(p.w / W), h: round3(p.h / H) }))
    .sort((a, b) => a.y - b.y || a.x - b.x);
  skeletons.push({
    id: c.id,
    pattern: c.pattern,
    venue: c.venue,
    year: c.year,
    title: c.title,
    size: [W, H],
    aspect: guide.aspect,
    columns: guide.layout.columns,
    panels,
    tones: guide.tones,
    palette: guide.palette.filter((p) => !["neutral", "ink"].includes(p.tone)).slice(0, 4).map((p) => ({ color: p.color, tone: p.tone })),
    bodyPxPctW: Number(((guide.typography.bodyPxHint / W) * 100).toFixed(2)),
    hasLegend: !!guide.layout.hasLegend,
    hasHeader: !!guide.layout.hasHeader,
  });
}
const out = { version: 1, source: "venue-catalog.json + probe/ref_guide", count: skeletons.length, skeletons };
fs.writeFileSync(outPath, JSON.stringify(out, null, 1) + "\n", "utf8");
console.log("wrote", outPath, skeletons.length, "skeletons");
for (const s of skeletons) console.log(s.id.padEnd(5), s.pattern.padEnd(12), "cols=" + s.columns, "panels=" + s.panels.length, "aspect=" + s.aspect, "tones=" + (s.tones.join(",") || "-"), "body=" + s.bodyPxPctW + "%W");
