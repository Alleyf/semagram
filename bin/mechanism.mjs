#!/usr/bin/env node
// Compile a mechanism spec JSON into an editable .sema DSL file.
// Usage: node bin/mechanism.mjs spec.json -o figure.sema [--json]
import fs from "node:fs";
import path from "node:path";
import { compileMechanism } from "../src/core/mechanism.mjs";

try {
  const args = process.argv.slice(2);
  let input = null, output = null, json = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-o" || a === "--output") { output = args[++i]; }
    else if (a === "--json") json = true;
    else if (a === "-h" || a === "--help") { console.log("Usage: node bin/mechanism.mjs spec.json -o figure.sema [--json]"); process.exit(0); }
    else if (!input) input = a;
    else throw new Error("Unexpected argument: " + a);
  }
  if (!input || !output) throw new Error("Usage: node bin/mechanism.mjs spec.json -o figure.sema [--json]");
  const absIn = path.resolve(input), absOut = path.resolve(output);
  if (absIn === absOut) throw new Error("Input and output must differ");
  if (fs.statSync(absIn).size > 2_000_000) throw new Error("Spec too large (max 2 MB)");
  const spec = JSON.parse(fs.readFileSync(absIn, "utf8"));
  const res = compileMechanism(spec);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  const tmp = absOut + ".tmp-" + process.pid;
  fs.writeFileSync(tmp, res.dsl, "utf8");
  fs.renameSync(tmp, absOut);
  if (json) console.log(JSON.stringify({ output: absOut, width: res.width, height: res.height, panels: res.panels.length, micro: res.micro, blocks: res.stats }));
  else console.log(`Generated mechanism figure ${res.width}x${res.height} · ${res.panels.length} panels · ${res.micro} micro-visuals → ${absOut}`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
