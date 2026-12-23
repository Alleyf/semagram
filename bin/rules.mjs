#!/usr/bin/env node
// Versioned rule register for cross-figure improvements.
//
// A rule is a claim about a repeated problem plus its evidence. It is stored as `proposed`,
// validated on figures that did not take part in tuning, and can only be marked `adopted` by a
// named person after a passing hold-out run bound to the current engine and check script.
// Nothing is ever deleted: adoption and retirement both append to `history`, so every change
// keeps a rollback path.
//
// Usage:
//   node bin/rules.mjs list [--json]
//   node bin/rules.mjs propose --id R-0002 --title <t> --statement <s> --check <script.mjs>
//        --holdout <fig[,fig...]> [--scope <s>] [--counterexample <c>] [--json]
//   node bin/rules.mjs validate <id|all> [--json]
//   node bin/rules.mjs adopt <id> --by <name> [--json]
//   node bin/rules.mjs rollback <id> --by <name> [--reason <r>] [--json]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REG = process.env.SEMAGRAM_RULES ? path.resolve(process.env.SEMAGRAM_RULES) : path.join(root, "registry", "rules.json");
const abs = f => (path.isAbsolute(String(f)) ? String(f) : path.join(root, String(f)));
const sha = f => createHash("sha256").update(fs.readFileSync(abs(f))).digest("hex");
const now = () => new Date().toISOString();

function parseArgs(argv) {
  const opts = { _: [], holdout: [], counterexample: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--holdout") opts.holdout = opts.holdout.concat(String(argv[++i]).split(","));
    else if (a === "--counterexample") opts.counterexample.push(argv[++i]);
    else if (a.startsWith("--")) opts[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    else opts._.push(a);
  }
  opts.holdout = opts.holdout.map(s => String(s).trim()).filter(Boolean);
  return opts;
}

function read() {
  if (!fs.existsSync(REG)) return { version: 1, rules: [] };
  return JSON.parse(fs.readFileSync(REG, "utf8"));
}
function write(reg) {
  fs.mkdirSync(path.dirname(REG), { recursive: true });
  fs.writeFileSync(REG, JSON.stringify(reg, null, 1) + "\n");
}
const find = (reg, id) => {
  const rule = reg.rules.find(r => r.id === id);
  if (!rule) throw new Error("unknown rule " + id);
  return rule;
};

// The check script prints per-figure metrics; the register only stores what decides adoption.
function runCheck(rule) {
  const script = path.resolve(root, rule.check.script);
  if (!fs.existsSync(script)) throw new Error(`check script missing: ${rule.check.script}`);
  const args = [script, "--json", "--figures", rule.check.holdout.join(",")];
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: "utf8", timeout: 900000 });
  let parsed = null;
  try { parsed = JSON.parse(String(r.stdout || "").trim().split("\n").filter(Boolean).pop() || "null"); } catch { parsed = null; }
  if (r.status !== 0 && !parsed) throw new Error(`check failed (${r.status}): ${String(r.stderr || "").slice(0, 400)}`);
  if (!parsed?.cases?.length) throw new Error("check produced no cases");
  return parsed;
}

function evaluate(rule, result) {
  const cases = result.cases.map(c => ({
    figure: c.figure ?? c.id,
    ok: !!c.ok,
    before: c.before ?? null,
    after: c.after ?? null,
    improved: c.before !== null && c.after !== null ? c.after < c.before : !!c.improved,
    counterexample: c.counterexample || null,
    reference: c.reference || null,
    referenceSha: c.referenceSha || null,
  }));
  const improved = cases.filter(c => c.improved).length;
  const regressed = cases.filter(c => c.ok && c.before !== null && c.after !== null && c.after > c.before).length;
  const broken = cases.filter(c => !c.ok).map(c => c.figure);
  const expect = rule.expect || { minImproved: 1, maxRegressed: 0 };
  const problems = [];
  if (broken.length) problems.push("hold-out figures failed to run: " + broken.join(", "));
  if (regressed > expect.maxRegressed) problems.push(`${regressed} hold-out figures regressed (max ${expect.maxRegressed})`);
  if (improved < expect.minImproved) problems.push(`only ${improved} figures improved (min ${expect.minImproved})`);
  return {
    at: now(), engine: sha("semagram.html"), scriptSha: sha(rule.check.script),
    figures: cases.length, improved, regressed, broken,
    cases: cases.map(c => ({ figure: c.figure, ok: c.ok, before: c.before, after: c.after, improved: c.improved, counterexample: c.counterexample, reference: c.reference, referenceSha: c.referenceSha })),
    pass: problems.length === 0, problems,
  };
}

function propose(opts) {
  const reg = read();
  if (!opts.id || !opts.title || !opts.statement || !opts.check) throw new Error("propose needs --id, --title, --statement and --check");
  if (!/^R-\d{4}$/.test(opts.id)) throw new Error("--id must look like R-0001");
  if (reg.rules.some(r => r.id === opts.id)) throw new Error("rule already exists: " + opts.id);
  if (!opts.holdout?.length) throw new Error("propose needs --holdout figures");
  const rule = {
    id: opts.id, title: opts.title, statement: opts.statement,
    scope: opts.scope || null,
    status: "proposed",
    check: { script: opts.check, holdout: opts.holdout },
    expect: { minImproved: 1, maxRegressed: 0 },
    counterexamples: opts.counterexample || [],
    rollback: opts.rollback || null,
    evidence: null,
    history: [{ at: now(), action: "proposed" }],
  };
  reg.rules.push(rule);
  write(reg);
  return rule;
}

function validate(id) {
  const reg = read();
  const targets = id === "all" ? reg.rules.filter(r => r.status !== "retired") : [find(reg, id)];
  const out = [];
  for (const rule of targets) {
    const evidence = evaluate(rule, runCheck(rule));
    rule.evidence = evidence;
    rule.history.push({ at: evidence.at, action: evidence.pass ? "validated" : "validation-failed", figures: evidence.figures, improved: evidence.improved, regressed: evidence.regressed });
    if (!evidence.pass && rule.status === "adopted") rule.status = "proposed";
    out.push({ id: rule.id, ...evidence });
  }
  write(reg);
  return out;
}

function adopt(opts) {
  const reg = read();
  const rule = find(reg, opts._[1]);
  if (!opts.by) throw new Error("adopt needs --by <name>: adoption is a human sign-off");
  const ev = rule.evidence;
  if (!ev?.pass) throw new Error("rule has no passing hold-out evidence; run validate first");
  // Evidence is only valid for the exact engine and check script it was produced with.
  if (ev.engine !== sha("semagram.html")) throw new Error("evidence is stale: engine changed since validation, re-run validate");
  if (ev.scriptSha !== sha(rule.check.script)) throw new Error("evidence is stale: check script changed, re-run validate");
  rule.status = "adopted";
  rule.adopted = { at: now(), by: opts.by, engine: ev.engine, figures: ev.figures, improved: ev.improved, regressed: ev.regressed };
  rule.history.push({ at: rule.adopted.at, action: "adopted", by: opts.by });
  write(reg);
  return rule;
}

// Correcting a rule's material or wording is itself a versioned change: evidence is cleared
// because it was produced for the previous statement.
function update(opts) {
  const reg = read();
  const rule = find(reg, opts._[1]);
  const fields = [];
  if (opts.title) { rule.title = opts.title; fields.push("title"); }
  if (opts.statement) { rule.statement = opts.statement; fields.push("statement"); }
  if (opts.scope) { rule.scope = opts.scope; fields.push("scope"); }
  if (opts.check) { rule.check.script = opts.check; fields.push("check.script"); }
  if (opts.holdout?.length) { rule.check.holdout = opts.holdout; fields.push("check.holdout"); }
  if (!fields.length) throw new Error("update needs at least one of --title, --statement, --scope, --check, --holdout");
  rule.evidence = null;
  if (rule.status === "adopted") rule.status = "proposed";
  rule.history.push({ at: now(), action: "updated", fields });
  write(reg);
  return rule;
}

function rollback(opts) {
  const reg = read();
  const rule = find(reg, opts._[1]);
  if (!opts.by) throw new Error("rollback needs --by <name>");
  rule.status = "retired";
  rule.history.push({ at: now(), action: "retired", by: opts.by, reason: opts.reason || null });
  write(reg);
  return rule;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  const cmd = opts._[0];
  try {
    if (cmd === "list") {
      const reg = read();
      const rows = reg.rules.map(r => ({ id: r.id, title: r.title, status: r.status, scope: r.scope, figures: r.check.holdout.length, evidence: r.evidence ? { pass: r.evidence.pass, improved: r.evidence.improved, regressed: r.evidence.regressed, at: r.evidence.at } : null, adopted: r.adopted || null }));
      if (opts.json) console.log(JSON.stringify(rows));
      else for (const r of rows) console.log(`${r.id}\t${r.status}\t${r.title}\tfigures=${r.figures}${r.evidence ? `\tevidence=${r.evidence.pass ? "pass" : "fail"} ${r.evidence.improved}/${r.figures}` : "\tno evidence"}${r.adopted ? `\tadopted by ${r.adopted.by}` : ""}`);
    } else if (cmd === "propose") {
      const rule = propose(opts);
      console.log(opts.json ? JSON.stringify(rule) : `proposed ${rule.id}: ${rule.title}`);
    } else if (cmd === "validate") {
      const results = validate(opts._[1]);
      if (opts.json) console.log(JSON.stringify(results));
      else for (const r of results) {
        console.log(`${r.pass ? "PASS" : "FAIL"} ${r.id}: ${r.improved}/${r.figures} improved, ${r.regressed} regressed${r.problems.length ? " — " + r.problems.join("; ") : ""}`);
        for (const c of r.cases) console.log(`  ${c.ok ? " " : "!"} ${c.figure}: ${c.before} -> ${c.after}${c.improved ? " (improved)" : ""}${c.counterexample ? " — " + c.counterexample : ""}`);
      }
      if (results.some(r => !r.pass)) process.exitCode = 1;
    } else if (cmd === "adopt") {
      const rule = adopt(opts);
      console.log(opts.json ? JSON.stringify(rule) : `adopted ${rule.id} by ${rule.adopted.by} (${rule.evidence.figures} hold-out figures, ${rule.evidence.improved} improved)`);
    } else if (cmd === "update") {
      const rule = update(opts);
      console.log(opts.json ? JSON.stringify(rule) : `updated ${rule.id} (${rule.history.at(-1).fields.join(", ")}); evidence cleared, status ${rule.status}`);
    } else if (cmd === "rollback") {
      const rule = rollback(opts);
      console.log(opts.json ? JSON.stringify(rule) : `retired ${rule.id} by ${rule.history.at(-1).by}; history kept`);
    } else throw new Error("usage: rules.mjs list | propose ... | update <id> [--holdout ...] | validate <id|all> | adopt <id> --by <name> | rollback <id> --by <name>");
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
