#!/usr/bin/env node
// Advisory style audit: encodes the accumulated "taste" rules distilled from
// repeated review rounds on top-conference overview figures.
// It never fails a build; it prints hints that point at layout anti-patterns.
//
// Usage: node style-audit.mjs fig.sema [--json]
import fs from "node:fs";

const NEAR_WHITE = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return r >= 235 && g >= 235 && b >= 235;
};

export function auditStyle(file) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#"));
  const first = lines.find((l) => l.trim().startsWith("canvas")) || "";
  const cw = Number((/w=([\d.]+)/.exec(first) || [])[1] || 1000);
  const ch = Number((/h=([\d.]+)/.exec(first) || [])[1] || 600);
  const warnings = [];

  // 1) full-width bands: more than three usually means an input/history strip was split off
  const zones = lines.filter((l) => /^zone\b/.test(l.trim()));
  const bands = zones.filter((l) => Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0) >= cw * 0.85);
  if (bands.length > 3) {
    warnings.push(`bands=${bands.length}: 超过 3 条全宽带；输入/历史应并入相关段（TransFIR 把历史图放在中段左侧），不要单独占一行`);
  }

  // 2) big saturated panels: rounded blocks with non-white fill and large area
  let panels = 0;
  for (const l of lines) {
    if (!/^rect\b/.test(l.trim())) continue;
    const x = Number((/\bx=([\d.]+)/.exec(l) || [])[1] || 0);
    const y = Number((/\by=([\d.]+)/.exec(l) || [])[1] || 0);
    const w = Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(l) || [])[1] || 0);
    const fill = (/fill=(#[0-9a-fA-F]{3,6})/.exec(l) || [])[1];
    const rx = Number((/\brx=([\d.]+)/.exec(l) || [])[1] || 0);
    if (!fill || NEAR_WHITE(fill)) continue;
    if (w * h > cw * ch * 0.03 && rx >= 6) { panels++; }
    void x; void y;
  }
  if (panels > 0) warnings.push(`panels=${panels}: 大面积圆角色块面板易显模板味；改用细线容器 + 小色块/网格`);

  // 3) history / sequence input drawn as a flat strip instead of stacked slanted snapshots
  const mentionsHistory = lines.some((l) => /(^|\s)(text|math)\b/.test(l) && /history|historical|snapshot/i.test(l));
  const skewCards = lines.filter((l) => /^poly\b/.test(l.trim()) && (l.match(/-?[\d.]+,-?[\d.]+/g) || []).length === 4).length;
  if (mentionsHistory && skewCards < 3) {
    warnings.push(`history=${skewCards} skew cards: 历史/序列输入建议画成 3–4 张倾斜堆叠快照（poly 四角 + 白 halo），放在相关段左侧`);
  }

  // 4) legend hygiene: coloured node dots without any legend words
  const dots = lines.filter((l) => /^(dot|circle)\b/.test(l.trim())).length;
  const hasLegend = lines.some((l) => /^text\b/.test(l.trim()) && /subject|candidate|query|known|emerging|legend/i.test(l));
  if (dots >= 6 && !hasLegend) warnings.push(`dots=${dots} 但未见 legend 文案：给节点颜色配一行图例（subject / candidate / query）`);

  const detail = warnings.length ? warnings.join(" | ") : "ok (bands, panels, history snapshots, legend)";
  return { warnings, detail, bands: bands.length, skewCards, dots };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1].endsWith("style-audit.mjs")) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) { console.error("usage: node style-audit.mjs fig.sema [--json]"); process.exit(1); }
  const res = auditStyle(file);
  if (args.includes("--json")) console.log(JSON.stringify(res, null, 2));
  else {
    console.log(res.warnings.length ? "STYLE (advisory):" : "STYLE ok");
    for (const w of res.warnings) console.log("  - " + w);
  }
}
