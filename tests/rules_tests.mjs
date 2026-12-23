// Rule register regression: proposals need hold-out evidence, adoption needs a named human,
// stale evidence is refused, and retirement keeps history instead of deleting the rule.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-rules-"));
const registry = path.join(dir, "rules.json");
const check = path.join(dir, "check.mjs");
const env = { ...process.env, SEMAGRAM_RULES: registry };
const rules = (...args) => spawnSync(process.execPath, [path.join(root, "bin", "rules.mjs"), ...args], { cwd: root, encoding: "utf8", env, timeout: 120000 });

// Stub check: MODE=pass improves every figure, MODE=regress worsens one.
fs.writeFileSync(check, `const figures = String(process.env.STUB_FIGURES || "a,b").split(",");
const mode = process.env.STUB_MODE || "pass";
const cases = figures.map((f, i) => ({ figure: f, ok: true, before: 2, after: mode === "regress" && i === 0 ? 3 : 1 }));
console.log(JSON.stringify({ cases }));`, "utf8");

try {
  // 1) propose + validate with passing hold-out evidence
  let r = rules("propose", "--id", "R-9001", "--title", "stub rule", "--statement", "improves", "--check", check, "--holdout", "a,b");
  assert.equal(r.status, 0, r.stderr);
  r = rules("validate", "R-9001");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /2\/2 improved, 0 regressed/);
  const afterValidate = JSON.parse(fs.readFileSync(registry, "utf8"));
  assert.equal(afterValidate.rules[0].evidence.pass, true);
  assert.equal(afterValidate.rules[0].status, "proposed");

  // 2) adoption requires a named person
  r = rules("adopt", "R-9001");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--by/);
  r = rules("adopt", "R-9001", "--by", "reviewer");
  assert.equal(r.status, 0, r.stderr);
  let reg = JSON.parse(fs.readFileSync(registry, "utf8"));
  assert.equal(reg.rules[0].status, "adopted");
  assert.equal(reg.rules[0].adopted.by, "reviewer");
  assert.deepEqual(reg.rules[0].history.map(h => h.action), ["proposed", "validated", "adopted"]);

  // 3) evidence is bound to the check script: changing it invalidates adoption
  r = rules("propose", "--id", "R-9002", "--title", "stub 2", "--statement", "improves", "--check", check, "--holdout", "a,b");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(rules("validate", "R-9002").status, 0);
  fs.appendFileSync(check, "\n// changed after validation\n");
  r = rules("adopt", "R-9002", "--by", "reviewer");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /stale: check script changed/);

  // 4) a regressing hold-out figure blocks validation
  fs.writeFileSync(check, `console.log(JSON.stringify({ cases: [{ figure: "a", ok: true, before: 2, after: 3 }] }));`, "utf8");
  r = rules("validate", "R-9002");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /1 hold-out figures regressed/);
  reg = JSON.parse(fs.readFileSync(registry, "utf8"));
  assert.equal(reg.rules.find(x => x.id === "R-9002").status, "proposed");

  // 4b) a check that reports only the figures it liked cannot pass the whole declared hold-out
  fs.writeFileSync(check, `console.log(JSON.stringify({ cases: [{ figure: "a", ok: true, before: 3, after: 2 }] }));`, "utf8");
  r = rules("validate", "R-9002");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /missing from the check output: b/);
  fs.writeFileSync(check, `console.log(JSON.stringify({ cases: [{ figure: "a", ok: true, before: 3, after: 2 }, { figure: "c", ok: true, before: 3, after: 2 }] }));`, "utf8");
  r = rules("validate", "R-9002");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /outside the declared hold-out: c/);

  // 5) retiring keeps the record
  r = rules("rollback", "R-9001", "--by", "reviewer", "--reason", "superseded");
  assert.equal(r.status, 0, r.stderr);
  reg = JSON.parse(fs.readFileSync(registry, "utf8"));
  const retired = reg.rules.find(x => x.id === "R-9001");
  assert.equal(retired.status, "retired");
  assert.equal(retired.history.at(-1).action, "retired");
  assert.equal(retired.evidence.pass, true, "evidence is kept for audit");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log("rule register OK: hold-out evidence, human sign-off, stale-guard, rollback history");
