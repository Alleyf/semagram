#!/usr/bin/env node
// Round 30 Planner topology decision layer.
// Before writing a generated figure (.sema with `canvas ... figure=method|data`), the Planner
// picks ONE topology archetype from the list below and records it in the header comment:
//   # topology: <archetype> — <reason ≥12 chars>
// `check` validates the declaration and verifies the layout actually realises the archetype
// (same structural signature that style-audit enforces as `topologyPlan` / `topologyFit`).
//
// Round 31 Planner evidence checklist layer: before writing a generated figure the Planner also
// extracts the paper's key modules, concrete examples, paper numbers and illustrative values into
// the header comment:
//   # evidence: modules=a|b|c; examples=x|y; numbers=1|2; illustrative=z; abbr=ABBR=full name
// Items prefixed with ~ are declared as deliberately omitted. `evidence` validates the declaration
// and the coverage / provenance / abbreviation gates (style-audit `evidencePlan` / `evidenceCoverage`
// / `numberProvenance` / `illustrativeUnlabeled` / `abbrUnexplained`).
//
// Usage:
//   node bin/topology-plan.mjs list [--json]
//   node bin/topology-plan.mjs check <file.sema> [--json]
//   node bin/topology-plan.mjs evidence <file.sema> [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const auditPath = path.join(here, "..", "skills", "semagram-figure", "scripts", "style-audit.mjs");

export const TOPOLOGIES = [
  {
    id: "dual-line-dataflow",
    name: "双线 / 多面板数据流图",
    when: "方法有两条并行轨道（如训练线 vs 推理线、前向流 vs 梯度反馈）或 3 个以上纵向阶段列",
    signature: "≥2 条并行数据流轨道：不同高度的水平箭头，或不同列的纵向箭头",
    example: "architecture_transformer（前向 + 梯度反馈）、paper_diffupac（三阶段列 + 加噪/去噪双轨）",
  },
  {
    id: "branch-converge",
    name: "并行分支汇聚 + 机制对齐图",
    when: "方法由多个并行分支/机制组成，最后汇聚（门控/融合/对比），或需要逐行对齐比较多个机制",
    signature: "同一源点发出 ≥2 条箭头且 ≥2 条箭头汇入同一目标，或 ≥2 条并行分支列",
    example: "radial_taxonomy、taxonomy_tree、conceptual_compare",
  },
  {
    id: "running-example",
    name: "中心运行示例 Walkthrough 图",
    when: "机制/系统论文有一个具体输入（查询、样本、任务、case）可以贯穿所有阶段，用它串起数据流",
    signature: "同一示例值在相距 ≥18%H 的位置重复出现（贯穿 ≥2 个阶段）",
    example: "pipeline_rag（fever / dengue 查询）、training_pipeline_3d（KiTS19 case 00012）",
  },
  {
    id: "closed-loop",
    name: "闭环反馈 / 迭代优化图",
    when: "方法的核心是反馈、迭代、自我修正或知识回流（agent loop、RL 更新、知识合成回路）",
    signature: "一条箭头从后段回到前段（终点在起点左侧 ≥12%W 或上方 ≥12%H）",
    example: "agent_loop（观察→记忆→agent 外轨回路）、paper_wkm（知识合成回路）",
  },
  {
    id: "zoom-multiscale",
    name: "局部放大 / 多尺度对照图",
    when: "方法的关键创新藏在某个模块内部细节里，需要从全局流程呼出放大面板",
    signature: "≥1 个 zoom_callout（源框 + 放大目标面板 ≥1.5× 面积 + 两条发散连线）",
    example: "需要 zoom_callout 原语的图（如注意力内部 / 解码器细节）",
  },
  {
    id: "timeline",
    name: "泳道时间轴（并发 / 等待 / 提前执行）",
    when: "方法的核心是时间上的并发、等待、提前执行或调度（如 agent 调用与界面等待重叠、多阶段并行、投机解码与验证交错）；读者需要从图上读出「谁和谁在时间上重叠、省了多少时间」",
    signature: "≥2 条并行泳道（不同行的长水平箭头）+ ≥3 个时间相位（同一行里水平排列的事件/模块）",
    example: "r45_echocua 的 Default vs EchoCUA 双泳道（EchoWait 与 MLLM 调用重叠）",
  },
  {
    id: "subplot-grid",
    name: "数据子图网格（仅 figure=data）",
    when: "数据图（消融/基准/统计）：多个对齐的数据子图 + 汇总表，不画流程箭头",
    signature: "≥2 个数据子图（bars/grouped_bars/curve/heatmap/table/boxplot/radar）或 (a)(b) 子图标签",
    example: "ablation_bars",
  },
];

export function parseTopology(raw) {
  const m = /^#\s*topology:\s*([a-z-]+)\s*(?:[—–\-|:]\s*(.+))?$/im.exec(raw);
  if (!m) return { declared: false, archetype: "", reason: "" };
  return { declared: true, archetype: m[1].toLowerCase(), reason: (m[2] || "").trim() };
}

export async function checkTopology(file) {
  const raw = fs.readFileSync(file, "utf8");
  const parsed = parseTopology(raw);
  const { auditStyle } = await import(pathToFileURL(auditPath).href);
  const res = auditStyle(file);
  const topoWarnings = res.warnings.filter((w) => /^topology(Plan|Fit)=/.test(w));
  const known = TOPOLOGIES.some((t) => t.id === parsed.archetype);
  return {
    file,
    declared: parsed.declared,
    archetype: parsed.archetype,
    reason: parsed.reason,
    known,
    fit: res.topologyFit === undefined ? null : res.topologyFit === 1,
    ok: parsed.declared && known && parsed.reason.length >= 12 && res.topologyFit !== 0,
    warnings: topoWarnings,
  };
}

export function parseEvidence(raw) {
  const m = /^#\s*evidence:\s*(.+)$/im.exec(raw);
  const ev = { declared: false, modules: [], examples: [], numbers: [], illustrative: [], abbr: {} };
  if (!m) return ev;
  ev.declared = true;
  for (const part of m[1].split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const k = part.slice(0, eq).trim().toLowerCase();
    const v = part.slice(eq + 1).trim();
    if (!v) continue;
    if (k === "abbr") {
      for (const item of v.split("|")) {
        const i = item.indexOf("=");
        if (i > 0) ev.abbr[item.slice(0, i).trim()] = item.slice(i + 1).trim();
      }
    } else if (["modules", "examples", "numbers", "illustrative"].includes(k)) {
      ev[k] = v.split("|").map((s) => s.trim()).filter(Boolean);
    }
  }
  return ev;
}

export async function checkEvidence(file) {
  const raw = fs.readFileSync(file, "utf8");
  const parsed = parseEvidence(raw);
  const { auditStyle } = await import(pathToFileURL(auditPath).href);
  const res = auditStyle(file);
  const evWarnings = res.warnings.filter((w) => /^(evidencePlan|evidenceCoverage|numberProvenance|illustrativeUnlabeled|abbrUnexplained)=/.test(w));
  return {
    file,
    declared: parsed.declared,
    modules: parsed.modules,
    examples: parsed.examples,
    numbers: parsed.numbers,
    illustrative: parsed.illustrative,
    abbr: parsed.abbr,
    coverage: res.evidenceCoverage === undefined ? null : res.evidenceCoverage === 0,
    numberProvenance: res.numberProvenance === undefined ? null : res.numberProvenance === 1,
    abbrUnexplained: res.abbrUnexplained ?? null,
    ok: parsed.declared && evWarnings.length === 0,
    warnings: evWarnings,
  };
}

if (process.argv[1] && process.argv[1].endsWith("topology-plan.mjs")) {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === "list") {
    if (args.includes("--json")) console.log(JSON.stringify(TOPOLOGIES, null, 2));
    else {
      console.log("Topology archetypes (declare in the .sema header: # topology: <id> — <reason>):\n");
      for (const t of TOPOLOGIES) {
        console.log(`- ${t.id}  (${t.name})`);
        console.log(`    when:      ${t.when}`);
        console.log(`    signature: ${t.signature}`);
        console.log(`    example:   ${t.example}`);
      }
    }
  } else if (cmd === "check") {
    const file = args[1];
    if (!file) { console.error("usage: node bin/topology-plan.mjs check <file.sema> [--json]"); process.exit(1); }
    const out = await checkTopology(file);
    if (args.includes("--json")) console.log(JSON.stringify(out, null, 2));
    else {
      console.log(`${out.ok ? "TOPOLOGY ok" : "TOPOLOGY FAIL"}: ${out.archetype || "(none)"} — ${out.reason || "(no reason)"}`);
      for (const w of out.warnings) console.log("  - " + w);
    }
    if (!out.ok) process.exit(1);
  } else if (cmd === "evidence") {
    const file = args[1];
    if (!file) { console.error("usage: node bin/topology-plan.mjs evidence <file.sema> [--json]"); process.exit(1); }
    const out = await checkEvidence(file);
    if (args.includes("--json")) console.log(JSON.stringify(out, null, 2));
    else {
      console.log(`${out.ok ? "EVIDENCE ok" : "EVIDENCE FAIL"}: modules=${out.modules.length} examples=${out.examples.length} numbers=${out.numbers.length} illustrative=${out.illustrative.length} abbr=${Object.keys(out.abbr).length}`);
      for (const w of out.warnings) console.log("  - " + w);
    }
    if (!out.ok) process.exit(1);
  } else {
    console.error("usage: node bin/topology-plan.mjs list [--json] | check <file.sema> [--json] | evidence <file.sema> [--json]");
    process.exit(1);
  }
}
