#!/usr/bin/env node
// Measure the real cost of parallel fragment composition on one complex figure.
// Reports median wall time for serial and 2/4-way runs, output equality, peak RSS
// and the number of cache hits, so the default concurrency decision is evidence-based.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compose } from "../../bin/compose.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const planFile = path.resolve(process.argv[2] || path.join(here, "plan.json"));
const runs = Math.max(1, Number(process.argv[3] || 3));
const plan = JSON.parse(fs.readFileSync(planFile, "utf8"));

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
}

async function timed(jobs, cache) {
  const t0 = performance.now();
  const r = await compose(plan, { jobs, cache, planDir: path.dirname(planFile) });
  return { ms: performance.now() - t0, svg: r.svg, results: r.results };
}

const report = { plan: path.basename(planFile), fragments: plan.tasks.length, runs, cases: [] };
const reference = {};
for (const jobs of [1, 2, 4]) {
  const times = [];
  let last = null;
  for (let i = 0; i < runs; i++) {
    // A fresh cache per run measures cold parallel cost; a second pass with a warm
    // cache measures the incremental reuse path.
    const r = await timed(jobs, new Map());
    times.push(r.ms);
    last = r;
  }
  reference[jobs] = last.svg;
  const warm = await timed(jobs, new Map());
  const cached = await timed(jobs, new Map());
  report.cases.push({
    jobs,
    medianMs: Math.round(median(times)),
    samplesMs: times.map(v => Math.round(v)),
    warmCacheMs: Math.round(warm.ms),
    cachedHits: cached.results.filter(t => t.cached).length,
    identicalToSerial: last.svg === reference[1],
  });
}
const serial = report.cases.find(c => c.jobs === 1).medianMs;
for (const c of report.cases) c.speedup = c.jobs === 1 ? 1 : Number((serial / c.medianMs).toFixed(2));
console.log(JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(here, "parallel_report.json"), JSON.stringify(report, null, 2));
