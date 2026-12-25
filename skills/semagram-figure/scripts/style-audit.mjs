#!/usr/bin/env node
// Advisory style audit: encodes the accumulated "taste" rules distilled from
// top-conference reference benchmarks (see references/style-benchmark.md and
// references/design-taste.md). It never fails a build; it prints hints that
// point at layout / colour / typography anti-patterns that make a generated
// figure read as "AI-made" instead of hand-drawn for a venue.
//
// Usage: node style-audit.mjs fig.sema [compiled.svg] [--json]
import fs from "node:fs";

const hex2rgb = (h) => {
  const n = parseInt(String(h).replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lumOf = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const chromaOf = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
const NEAR_WHITE = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return false;
  return lumOf(hex2rgb(m[1])) > 0.955 && chromaOf(hex2rgb(m[1])) < 0.06;
};
const HUE_FAMILY = (h) => (h < 20 || h >= 330 ? "red" : h < 45 ? "orange" : h < 70 ? "yellow" : h < 165 ? "green" : h < 200 ? "cyan" : h < 260 ? "blue" : "purple");

export function auditStyle(file, svgPath) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#"));
  const first = lines.find((l) => l.trim().startsWith("canvas")) || "";
  const cw = Number((/w=([\d.]+)/.exec(first) || [])[1] || 1000);
  const ch = Number((/h=([\d.]+)/.exec(first) || [])[1] || 600);
  const warnings = [];
  const m = {};

  // ---------- DSL-level checks ----------
  // 1) full-width bands: more than three usually means an input/history strip was split off
  const zones = lines.filter((l) => /^zone\b/.test(l.trim()));
  const bands = zones.filter((l) => Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0) >= cw * 0.85);
  m.bands = bands.length;
  if (bands.length > 3) {
    warnings.push(`bands=${bands.length}: 超过 3 条全宽带；输入/历史应并入相关段（TransFIR 把历史图放在中段左侧），不要单独占一行`);
  }

  // 2) big saturated panels: rounded blocks with non-white fill and large area
  let panels = 0;
  for (const l of lines) {
    if (!/^rect\b/.test(l.trim())) continue;
    const w = Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(l) || [])[1] || 0);
    const fill = (/fill=(#[0-9a-fA-F]{3,6})/.exec(l) || [])[1];
    const rx = Number((/\brx=([\d.]+)/.exec(l) || [])[1] || 0);
    if (!fill || NEAR_WHITE(fill)) continue;
    if (w * h > cw * ch * 0.03 && rx >= 6) panels++;
  }
  m.panels = panels;
  if (panels > 0) warnings.push(`panels=${panels}: 大面积圆角色块面板易显模板味；改用细线容器 + 小色块/网格`);

  // 3) history / sequence input drawn as a flat strip instead of stacked slanted snapshots
  const mentionsHistory = lines.some((l) => /(^|\s)(text|math)\b/.test(l) && /history|historical|snapshot/i.test(l));
  const skewCards = lines.filter((l) => /^poly\b/.test(l.trim()) && (l.match(/-?[\d.]+,-?[\d.]+/g) || []).length === 4).length;
  m.skewCards = skewCards;
  if (mentionsHistory && skewCards < 3) {
    warnings.push(`history=${skewCards} skew cards: 历史/序列输入建议画成 3–4 张倾斜堆叠快照（poly 四角 + 白 halo/阴影），放在相关段左侧`);
  }

  // 4) legend hygiene: coloured node dots without any legend words
  const dots = lines.filter((l) => /^(dot|circle)\b/.test(l.trim())).length;
  const hasLegend = lines.some((l) => /^text\b/.test(l.trim()) && /subject|candidate|query|known|emerging|legend/i.test(l));
  m.dots = dots;
  if (dots >= 6 && !hasLegend) warnings.push(`dots=${dots} 但未见 legend 文案：给节点颜色配一行图例（subject / candidate / query）`);

  // 5) prose captions: top-venue figures label with noun phrases, not sentences
  let prose = [];
  for (const l of lines) {
    if (!/^text\b/.test(l.trim()) || /weight=(700|bold)/.test(l)) continue;
    const t = (/text="([^"]*)"/.exec(l) || [])[1] || "";
    if (t.length > 24 && t.includes(" ") && !t.startsWith("({")) prose.push(t);
  }
  m.prose = prose.length;
  if (prose.length > 2) warnings.push(`prose=${prose.length}: 解释句偏多（顶会图只用名词短语标签，机制交给图形与公式）；例如 "${prose[0].slice(0, 32)}…"`);

  // 6) thick gradient arrows: keep them for stage transitions only
  const blockArrows = lines.filter((l) => /^block_arrow\b/.test(l.trim())).length;
  m.blockArrows = blockArrows;
  if (blockArrows > 4) warnings.push(`block_arrow=${blockArrows}: 粗渐变箭头超过 4 个会显模板味；段间保留 1–2 个，数据流用细箭头`);

  // 7) dashed containers
  const dashed = lines.filter((l) => /^(zone|rect)\b/.test(l.trim()) && /dash=/.test(l)).length;
  m.dashed = dashed;
  if (dashed > 6) warnings.push(`dashed=${dashed}: 虚线容器过多；只让真正的分组（段/分支）用虚线，其余用实线或留白分组`);

  // ---------- SVG-level checks (colour / ink / typography) ----------
  if (svgPath && fs.existsSync(svgPath)) {
    const svg = fs.readFileSync(svgPath, "utf8");
    const W = Number((/width="([\d.]+)"/.exec(svg) || [])[1] || cw);
    const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map((x) => ({ a: x[1], t: x[2] }));
    // A formula emits one <text> per glyph, script, fraction and limit; only its main size
    // belongs to the figure's type scale. Skip text inside data-prim="math" groups and count
    // the group's data-size once.
    const sizes = [];
    let mathDepth = 0;
    for (const m of svg.matchAll(/<(\/?)(g|text)\b([^>]*)>/g)) {
      const closing = m[1] === "/", tag = m[2], attrs = m[3];
      if (tag === "g") {
        if (closing) { if (mathDepth > 0) mathDepth--; }
        else if (/data-prim="math"/.test(attrs)) {
          const sz = Number((/data-size="([\d.]+)"/.exec(attrs) || [])[1]);
          if (Number.isFinite(sz)) sizes.push(sz);
          mathDepth++;
        } else if (mathDepth > 0) mathDepth++;
      } else if (!closing && mathDepth === 0) {
        sizes.push(Number((/font-size="([\d.]+)"/.exec(attrs) || [])[1] || 12));
      }
    }
    sizes.sort((a, b) => a - b);
    const med = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 12;
    m.medianTextPctW = Number((100 * med / W).toFixed(2));
    const gray = texts.filter((x) => {
      const f = (/fill="(#[0-9a-fA-F]{6})"/.exec(x.a) || [])[1];
      if (!f) return false;
      const c = hex2rgb(f);
      return lumOf(c) > 0.32 && chromaOf(c) < 0.16;
    });
    m.grayTextPct = Math.round(100 * gray.length / Math.max(1, texts.length));
    if (m.medianTextPctW < 1.15) warnings.push(`type=1: 中位字号仅 ${m.medianTextPctW}% 画布宽（顶会原图约 1.8–2.4%）；减少同屏元素或放大字号，别用 12px 塞满`);
    if (m.grayTextPct > 18) warnings.push(`grayText=${m.grayTextPct}%: 正文偏灰；正文用墨色 #111827/#1f2937，灰色只给次要注释`);

    // Icon glyphs are drawn inside translate+scale groups with their own 24x24 stroke widths;
    // they are one atom, so their internals must not inflate the figure's stroke-width count.
    const svgBody = svg.replace(/<g transform="translate\([^)]*\) scale\([^)]*\)">[\s\S]*?<\/g>/g, "");
    const els = [...svgBody.matchAll(/<(rect|polygon|circle|path) ([^>]*)>/g)].map((x) => x[2]);
    let ink = 0, tot = 0;
    const fills = new Set();
    const famCount = {};
    for (const a of els) {
      const sf = (/stroke="(#[0-9a-fA-F]{6})"/.exec(a) || [])[1];
      if (sf && sf.toLowerCase() !== "#ffffff") {
        tot++;
        const c = hex2rgb(sf);
        if (lumOf(c) < 0.38 && chromaOf(c) < 0.18) ink++;
      }
      const fl = (/fill="(#[0-9a-fA-F]{6})"/.exec(a) || [])[1];
      if (fl && fl.toLowerCase() !== "#ffffff") {
        const c = hex2rgb(fl);
        if (lumOf(c) < 0.955) {
          fills.add(fl.toLowerCase());
          const [r, g, b] = c.map((v) => v / 255);
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
          if (d >= 0.08) {
            let h = mx === r ? (((g - b) / d) % 6) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
            h = (h * 60 + 360) % 360;
            const fam = HUE_FAMILY(h);
            famCount[fam] = (famCount[fam] || 0) + 1;
          }
        }
      }
    }
    const inkPct = Math.round(100 * ink / Math.max(1, tot));
    m.inkStrokePct = inkPct;
    m.fills = fills.size;
    m.hueFamilies = Object.values(famCount).filter((v) => v >= 3).length;
    if (inkPct < 40) warnings.push(`inkOutline=${inkPct}%: 结构件描边以彩色为主（顶会图多为墨色描边 + 彩色填充）；把圆角模块/容器描边改为 #1e293b sw≥1.4`);
    if (m.fills > 60) warnings.push(`fills=${m.fills}: 填充色过多（>60 种）；矩阵/条可共用同一渐变阶，其余合并到 ≤4 色系`);
    if (m.hueFamilies > 4) warnings.push(`hues=${m.hueFamilies}: 色系超过 4 个；顶会图通常 3–4 色系 + 中性灰`);

    // 8) typographic / stroke / radius scale: a hand-made figure keeps one small scale
    const distinctSizes = [...new Set(sizes.map((v) => Math.round(v * 10) / 10))];
    m.typeSizes = distinctSizes.length;
    if (distinctSizes.length > 7) warnings.push(`typeSizes=${distinctSizes.length}: 字号种类过多（>7）；顶会图通常 3–5 级（标题/正文/注释/微标签）`);
    const textColors = new Set(texts.map((x) => (/fill="(#[0-9a-fA-F]{6})"/.exec(x.a) || [])[1]).filter(Boolean));
    m.textColors = textColors.size;
    if (textColors.size > 5) warnings.push(`textColors=${textColors.size}: 文字颜色超过 5 种；正文墨色 + 1–2 个强调色足够`);
    const sws = new Set(), rxs = new Set();
    for (const a of els) {
      const sw = (/stroke-width="([\d.]+)"/.exec(a) || [])[1];
      if (sw && Number(sw) > 0) sws.add(Number(sw));
      const rx = (/rx="([\d.]+)"/.exec(a) || [])[1];
      if (rx && Number(rx) > 0) rxs.add(Number(rx));
    }
    m.strokeWidths = sws.size;
    if (sws.size > 6) warnings.push(`strokeWidths=${sws.size}: 线宽种类过多（>6）；用 1–2 个主值（如 1.2 细线 / 1.8 结构线）`);
    m.radii = rxs.size;
    if (rxs.size > 5) warnings.push(`radii=${rxs.size}: 圆角半径种类过多（>5）；统一到 2–3 个值`);
  }

  // 9) near-miss alignment: edges 0.5–3px apart read as sloppy rather than intentional.
  // A canvas snap=<n> grid rounds the compiled geometry, so the check rounds the same way.
  const snapM = /\bsnap=([\d.]+)/.exec(first);
  const snapG = snapM ? Math.max(1, Number(snapM[1])) : 0;
  const snapV = (v) => (snapG ? Math.round(v / snapG) * snapG : v);
  const xs = [], ys = [];
  for (const l of lines) {
    const t = l.trim();
    if (!/^(rect|zone|text|asset|image)\b/.test(t)) continue;
    const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
    const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
    const w = Number((/\bw=([\d.]+)/.exec(t) || [])[1]);
    const h = Number((/\bh=([\d.]+)/.exec(t) || [])[1]);
    if (Number.isFinite(x)) xs.push(snapV(x));
    if (Number.isFinite(y)) ys.push(snapV(y));
    if (Number.isFinite(x) && Number.isFinite(w)) xs.push(snapV(x) + snapV(w));
    if (Number.isFinite(y) && Number.isFinite(h)) ys.push(snapV(y) + snapV(h));
  }
  const nearMiss = (vals) => {
    const u = [...new Set(vals.map((v) => Math.round(v * 10) / 10))].sort((a, b) => a - b);
    let n = 0;
    for (let i = 1; i < u.length; i++) { const d = u[i] - u[i - 1]; if (d > 0.4 && d <= 3) n++; }
    return n;
  };
  m.nearAlign = nearMiss(xs) + nearMiss(ys);
  if (m.nearAlign > 12) warnings.push(`nearAlign=${m.nearAlign}: 有 ${m.nearAlign} 处边线相差 0.5–3px（看起来像没对齐）；把同组元素吸附到同一 x/y 或同一间距`);

  const detail = warnings.length ? warnings.join(" | ") : "ok (bands, panels, history, legend, ink, type, palette)";
  return { warnings, detail, ...m };
}

if (process.argv[1] && process.argv[1].endsWith("style-audit.mjs")) {
  const args = process.argv.slice(2);
  const pos = args.filter((a) => !a.startsWith("--"));
  if (!pos.length) { console.error("usage: node style-audit.mjs fig.sema [compiled.svg] [--json]"); process.exit(1); }
  const res = auditStyle(pos[0], pos[1]);
  if (args.includes("--json")) console.log(JSON.stringify(res, null, 2));
  else {
    console.log(res.warnings.length ? "STYLE (advisory):" : "STYLE ok");
    for (const w of res.warnings) console.log("  - " + w);
  }
}
