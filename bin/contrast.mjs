#!/usr/bin/env node
// Contrast resolver CLI: resolve an ink or a text/fill pair to a legible colour.
// Usage:
//   node bin/contrast.mjs on <background> <preferred> [minRatio]
//   node bin/contrast.mjs pair <background> <foreground> [minRatio]
//   node bin/contrast.mjs --json < pairs.json   (array of {background, foreground, minRatio?, mode?})
import fs from "node:fs";
import { readableOn, readablePair, contrastRatio, parseColor } from "../src/core/contrast.mjs";

const args = process.argv.slice(2);
const round = (v) => (v === null || v === undefined ? v : Math.round(v * 100) / 100);

function resolveOne(item) {
  const minRatio = Number.isFinite(Number(item.minRatio)) ? Number(item.minRatio) : 4.5;
  if (item.mode === "on") {
    const r = readableOn(item.background, item.foreground, { minRatio });
    return { color: r.color, ratio: round(r.ratio), adjusted: r.adjusted };
  }
  const r = readablePair(item.background, item.foreground, { minRatio });
  return { background: r.background, foreground: r.foreground, ratio: round(r.ratio), adjusted: r.adjusted };
}

try {
  if (args[0] === "--json") {
    const input = JSON.parse(fs.readFileSync(0, "utf8"));
    const items = Array.isArray(input) ? input : [input];
    process.stdout.write(JSON.stringify(items.map(resolveOne)));
  } else if (args[0] === "on" || args[0] === "pair") {
    const [background, foreground, minRatio] = args.slice(1);
    if (!background || !foreground) throw new Error("Usage: node bin/contrast.mjs on|pair <background> <foreground> [minRatio]");
    const out = resolveOne({ mode: args[0], background, foreground, minRatio });
    process.stdout.write(JSON.stringify(out));
  } else if (args[0] === "ratio") {
    const [a, b] = args.slice(1);
    if (!a || !b) throw new Error("Usage: node bin/contrast.mjs ratio <colorA> <colorB>");
    process.stdout.write(JSON.stringify({ ratio: round(contrastRatio(parseColor(a), parseColor(b))) }));
  } else {
    console.error("Usage: node bin/contrast.mjs on|pair <background> <foreground> [minRatio] | ratio <a> <b> | --json < pairs.json");
    process.exit(2);
  }
} catch (err) {
  console.error(String(err && err.message ? err.message : err));
  process.exit(1);
}
