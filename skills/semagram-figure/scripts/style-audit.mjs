#!/usr/bin/env node
// Advisory style audit: encodes the accumulated "taste" rules distilled from
// top-conference reference benchmarks (see references/style-benchmark.md and
// references/design-taste.md). It never fails a build; it prints hints that
// point at layout / colour / typography anti-patterns that make a generated
// figure read as "AI-made" instead of hand-drawn for a venue.
//
// Usage: node style-audit.mjs fig.sema [compiled.svg] [--json]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { findRoot } from "./_lib.mjs";
import { loadSkeletons as loadRefSkeletons, fitPanels as refFitPanels, normalizePanels as refNormalizePanels, layoutIoU as refLayoutIoU, toneOf as refToneOf } from "./ref_skeleton.mjs";
import { ICON_SEMANTICS, ILLUSTRATION_SEMANTICS, ROLE_SEMANTICS, GENERIC_KINDS, keywordHit, tokenizeText, stemToken } from "./_semantics.mjs";

// #475569 is the STYLE_GUIDE weak-text token (dark slate ink), not a gray annotation.
const GRAY_EXEMPT = new Set(["#475569"]);
// Internal stroke widths of composite atoms are not author-chosen line weights.
const INTERNAL_PRIMS = new Set(["curve", "vec", "bars", "heatmap", "boxplot", "radar", "hop_graph", "vec_col", "slab", "module", "illustration", "icon", "timeline", "pattern"]);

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
// Arial advance widths (1/1000 em) for estimating internal label widths (chart ticks, heatmap
// axis labels, table cells) so collisions inside composite atoms are caught before rendering.
const ARIAL_ADV = { " ": 278, "!": 278, '"': 355, "#": 556, $: 556, "%": 889, "&": 667, "'": 191, "(": 333, ")": 333, "*": 389, "+": 584, ",": 278, "-": 333, ".": 278, "/": 278, ":": 278, ";": 278, "<": 584, "=": 584, ">": 584, "?": 556, "@": 1015, "[": 278, "\\": 278, "]": 278, "^": 469, _: 556, "`": 333, "{": 334, "|": 260, "}": 334, "~": 584 };
const ARIAL_UPPER = { A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611 };
const ARIAL_LOWER = { a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500 };
const textWidth = (s, size) => [...String(s)].reduce((a, ch) => a + (ARIAL_ADV[ch] ?? ARIAL_UPPER[ch] ?? ARIAL_LOWER[ch] ?? (/[0-9]/.test(ch) ? 556 : 556)), 0) * size / 1000;
const attrOf = (line, key) => { const m = new RegExp(`(?:^|\\s)${key}=(?:"([^"]*)"|([^\\s]+))`).exec(line); return m ? (m[1] !== undefined ? m[1] : m[2]) : undefined; };
const numOf = (line, key, dflt) => { const v = attrOf(line, key); return v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : dflt; };

function compileTempSvg(file) {
  const root = findRoot();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-style-"));
  const svg = path.join(tmpDir, "out.svg");
  const r = spawnSync(process.execPath, [path.join(root, "bin", "semagram.mjs"), path.resolve(file), "-o", svg], { cwd: root, encoding: "utf8", timeout: 60000 });
  if (r.status !== 0 || !fs.existsSync(svg)) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    return { svg: null, error: String(r.stderr || r.stdout || "compile failed").trim().slice(0, 200) };
  }
  return { svg, cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true }) };
}

export function auditStyle(file, svgPath) {
  const raw = fs.readFileSync(file, "utf8");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#"));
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

  // 2) big panels: pastel rounded panels are the top-conference norm (see TOP_CONFERENCE_ANATOMY.md);
  //    only saturated blocks or a wall of panels read as template filler.
  let panels = 0, saturatedPanels = 0;
  for (const l of lines) {
    if (!/^(rect|panel)\b/.test(l.trim())) continue;
    const w = Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(l) || [])[1] || 0);
    const fill = (/fill=(#[0-9a-fA-F]{3,6})/.exec(l) || [])[1];
    const rx = Number((/\brx=([\d.]+)/.exec(l) || [])[1] || 0);
    if (!fill || NEAR_WHITE(fill)) continue;
    if (w * h > cw * ch * 0.03 && rx >= 6) {
      panels++;
      const rgb = hex2rgb(fill);
      const pastel = lumOf(rgb) >= 0.86 && chromaOf(rgb) <= 0.36;
      if (!pastel) saturatedPanels++;
    }
  }
  m.panels = panels;
  m.saturatedPanels = saturatedPanels;
  if (saturatedPanels > 0) warnings.push(`panels=${panels} (saturated=${saturatedPanels}): 大面积高饱和色块易显模板味；面板底色用粉彩（如 #eaf4ff/#e9f8ee/#fff6df），强调色留给焦点元素`);
  else if (panels > 5) warnings.push(`panels=${panels}: 粉彩面板超过 5 个易显模板味；合并或改用留白分组`);

  // 3) history / sequence input drawn as a flat strip instead of stacked slanted snapshots
  const mentionsHistory = lines.some((l) => /(^|\s)(text|math)\b/.test(l) && /history|historical|snapshot/i.test(l));
  const skewCards = lines.filter((l) => /^poly\b/.test(l.trim()) && (l.match(/-?[\d.]+,-?[\d.]+/g) || []).length === 4).length;
  m.skewCards = skewCards;
  if (mentionsHistory && skewCards < 3) {
    warnings.push(`history=${skewCards} skew cards: 历史/序列输入建议画成 3–4 张倾斜堆叠快照（poly 四角 + 白 halo/阴影），放在相关段左侧`);
  }

  // 4) legend hygiene: coloured node dots without any legend words or a nearby label
  const dotLines = lines.filter((l) => /^(dot|circle)\b/.test(l.trim()));
  const dots = dotLines.length;
  const textLines = lines.filter((l) => /^text\b/.test(l.trim()));
  const legendWords = /subject|candidate|query|known|emerging|legend|dataset|method|baseline|ours|model/i;
  const hasLegendWord = textLines.some((l) => legendWords.test(l));
  const nearLegend = dotLines.some((dl) => {
    const cx = Number((/\bcx=(-?[\d.]+)/.exec(dl) || /\bx=(-?[\d.]+)/.exec(dl) || [])[1]);
    const cy = Number((/\bcy=(-?[\d.]+)/.exec(dl) || /\by=(-?[\d.]+)/.exec(dl) || [])[1]);
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) return false;
    return textLines.some((tl) => {
      const tx = Number((/\bx=(-?[\d.]+)/.exec(tl) || [])[1]);
      const ty = Number((/\by=(-?[\d.]+)/.exec(tl) || [])[1]);
      return Number.isFinite(tx) && Number.isFinite(ty) && Math.hypot(tx - cx, ty - cy) <= 24;
    });
  });
  const hasLegend = hasLegendWord || nearLegend;
  m.dots = dots;
  if (dots >= 6 && !hasLegend) warnings.push(`dots=${dots} 但未见 legend 文案：给节点颜色配一行图例（subject / candidate / query / dataset / method / baseline / ours / model，或圆点 24px 内放标签）`);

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

  // 7b) dashboard smell: saturated header bars (panel title_style=bar or wide short saturated rects)
  const panelLines = lines.filter((l) => /^panel\b/.test(l.trim()));
  const panelWidths = panelLines.map((l) => Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0)).filter((v) => v > 0);
  const fillOf = (t) => {
    const raw = (/fill=(?:"([^"]+)"|([^\s]+))/.exec(t) || []).slice(1).find(Boolean) || "";
    return raw.split("->")[0].trim();
  };
  const isSaturatedHex = (hex) => {
    const mm = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!mm) return false;
    const c = hex2rgb(mm[1]);
    return chromaOf(c) >= 0.35 && lumOf(c) <= 0.82;
  };
  let headerBars = 0;
  for (const l of panelLines) {
    const t = l.trim();
    if (!/\btitle=/.test(t)) continue;
    const ts = (/title_style=([a-z]+)/.exec(t) || [])[1];
    if (!ts || ts.toLowerCase() === "bar") headerBars++;
  }
  for (const l of lines) {
    const t = l.trim();
    if (!/^rect\b/.test(t)) continue;
    const w = Number((/\bw=([\d.]+)/.exec(t) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(t) || [])[1] || 0);
    if (!(w > 0 && h > 0 && h <= 40)) continue;
    if (!isSaturatedHex(fillOf(t))) continue;
    if (panelWidths.some((pw) => w >= pw * 0.8)) headerBars++;
  }
  m.headerBars = headerBars;
  if (headerBars > 2) warnings.push(`headerBars=${headerBars}: 高饱和标题条超过 2 个（仪表盘味）；改用 panel title_style=text|line，标题用深色文字 + 细强调线`);

  // 7c) dashboard smell: a grid of identical rounded white cards
  const cardGroups = {};
  for (const l of lines) {
    const t = l.trim();
    if (!/^(rect|panel)\b/.test(t)) continue;
    const w = Number((/\bw=([\d.]+)/.exec(t) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(t) || [])[1] || 0);
    const rx = Number((/\brx=([\d.]+)/.exec(t) || [])[1] || 0);
    if (!(w > 0 && h > 0 && rx >= 6)) continue;
    const fill = fillOf(t);
    if (!fill || !NEAR_WHITE(fill)) continue;
    const key = `${w}x${h}`;
    cardGroups[key] = (cardGroups[key] || 0) + 1;
  }
  const cardGrid = Math.max(0, ...Object.values(cardGroups));
  m.cardGrid = cardGrid;
  if (cardGrid >= 5) {
    const [key, cnt] = Object.entries(cardGroups).sort((a, b) => b[1] - a[1])[0];
    warnings.push(`cardGrid=${cnt}: 同尺寸圆角白卡阵列（${key} × ${cnt}）像仪表盘卡片网格；改为不等宽/不等高分区、粉彩面板分组或留白`);
  }

  // 7d) flow arrows connecting panels/stages.
  //     Data figures (`canvas figure=data`) are subplot grids, not pipelines: chaining charts with
  //     flow arrows turns an ablation study into a BI dashboard. They opt out of the arrow floor and
  //     are flagged when arrows chain panels instead.
  const figureKind = (/figure=(method|data)/.exec(first) || [])[1] || "method";
  m.figureKind = figureKind;
  const panelsBox = panelLines.map((l) => {
    const t = l.trim();
    return {
      x: Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1] || 0),
      y: Number((/\by=(-?[\d.]+)/.exec(t) || [])[1] || 0),
      w: Number((/\bw=([\d.]+)/.exec(t) || [])[1] || 0),
      h: Number((/\bh=([\d.]+)/.exec(t) || [])[1] || 0),
    };
  }).filter((p) => p.w > 0 && p.h > 0);
  const insidePanel = (px, py) => panelsBox.findIndex((p) => px >= p.x && px <= p.x + p.w && py >= p.y && py <= p.y + p.h);
  let flowArrows = 0;
  for (const l of lines) {
    const t = l.trim();
    if (/^(edge|block_arrow)\b/.test(t)) { flowArrows++; continue; }
    if (!/^(line|path)\b/.test(t) || !/\barrow=(end|both)\b/.test(t)) continue;
    let x1, y1, x2, y2;
    if (/^line\b/.test(t)) {
      x1 = Number((/\bx1=(-?[\d.]+)/.exec(t) || [])[1]);
      y1 = Number((/\by1=(-?[\d.]+)/.exec(t) || [])[1]);
      x2 = Number((/\bx2=(-?[\d.]+)/.exec(t) || [])[1]);
      y2 = Number((/\by2=(-?[\d.]+)/.exec(t) || [])[1]);
    } else {
      const d = (/d="([^"]*)"/.exec(t) || [])[1] || "";
      const nums = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
      if (nums.length >= 4) { x1 = nums[0]; y1 = nums[1]; x2 = nums[nums.length - 2]; y2 = nums[nums.length - 1]; }
    }
    if (![x1, y1, x2, y2].every(Number.isFinite)) { flowArrows++; continue; }
    if (!panelsBox.length) { flowArrows++; continue; }
    const a = insidePanel(x1, y1), b = insidePanel(x2, y2);
    if (!(a !== -1 && a === b)) flowArrows++;
  }
  m.flowArrows = flowArrows;
  if (figureKind === "data") {
    // Chart-chaining arrows: an arrow whose two ends each sit on a data atom (chart/table) or on a
    // panel that holds one. Tree edges and annotation arrows (tree -> table) touch at most one data
    // atom, so taxonomy figures stay clean; a chart -> chart -> chart pipeline is what we flag.
    const DATA_ATOM = /^(bars|grouped_bars|curve|heatmap|table|boxplot|radar|dot_row)\b/;
    const dataAtoms = [];
    for (const l of lines) {
      const t = l.trim();
      if (!DATA_ATOM.test(t)) continue;
      const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
      const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      const w = Number((/\bw=([\d.]+)/.exec(t) || [])[1] || 0);
      let h = Number((/\bh=([\d.]+)/.exec(t) || [])[1] || 0);
      if (/^table\b/.test(t) && !h) {
        const rows = ((/rows="([^"]*)"/.exec(t) || [])[1] || "").split(";").filter((r) => r.trim()).length;
        h = (rows + (/header=1\b/.test(t) ? 1 : 0)) * Number((/\brow_h=([\d.]+)/.exec(t) || [])[1] || 24) + 2 * Number((/\bpad=([\d.]+)/.exec(t) || [])[1] || 6);
      }
      if (Number.isFinite(x) && Number.isFinite(y) && w > 0 && h > 0) dataAtoms.push({ x, y, w, h });
    }
    const atomDist = (px, py) => {
      let best = Infinity, idx = -1;
      dataAtoms.forEach((a, i) => {
        const dx = Math.max(a.x - px, 0, px - (a.x + a.w));
        const dy = Math.max(a.y - py, 0, py - (a.y + a.h));
        const d = Math.hypot(dx, dy);
        if (d < best) { best = d; idx = i; }
      });
      return { d: best, idx };
    };
    const panelHasData = panelsBox.map((p) => dataAtoms.some((a) => a.x + a.w / 2 >= p.x && a.x + a.w / 2 <= p.x + p.w && a.y + a.h / 2 >= p.y && a.y + a.h / 2 <= p.y + p.h));
    const endAtom = (px, py) => {
      const pi = insidePanel(px, py);
      if (pi !== -1) return panelHasData[pi] ? `panel${pi}` : null;
      const { d, idx } = atomDist(px, py);
      return d <= 80 ? `atom${idx}` : null;
    };
    let dataFigureArrows = 0;
    for (const l of lines) {
      const t = l.trim();
      if (/^(edge|block_arrow)\b/.test(t)) { dataFigureArrows++; continue; }
      if (!/^(line|path)\b/.test(t) || !/\barrow=(end|both)\b/.test(t)) continue;
      let x1, y1, x2, y2;
      if (/^line\b/.test(t)) {
        x1 = Number((/\bx1=(-?[\d.]+)/.exec(t) || [])[1]);
        y1 = Number((/\by1=(-?[\d.]+)/.exec(t) || [])[1]);
        x2 = Number((/\bx2=(-?[\d.]+)/.exec(t) || [])[1]);
        y2 = Number((/\by2=(-?[\d.]+)/.exec(t) || [])[1]);
      } else {
        const d = (/d="([^"]*)"/.exec(t) || [])[1] || "";
        const nums = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
        if (nums.length >= 4) { x1 = nums[0]; y1 = nums[1]; x2 = nums[nums.length - 2]; y2 = nums[nums.length - 1]; }
      }
      if (![x1, y1, x2, y2].every(Number.isFinite)) continue;
      const a = endAtom(x1, y1), b = endAtom(x2, y2);
      if (a && b && a !== b) dataFigureArrows++;
    }
    m.dataFigureArrows = dataFigureArrows;
    if (dataFigureArrows >= 2) warnings.push(`dataFigureArrows=${dataFigureArrows}: 数据图用 ${dataFigureArrows} 条流程箭头把统计图表串成流水线（BI 看板味）；改成等高对齐的 (a)(b)(c) 子图网格，表格还给 LaTeX`);
  } else if (flowArrows < 2) {
    warnings.push(`flowArrows=${flowArrows}: 跨面板/跨阶段流程箭头少于 2 个；用 line/path arrow=end 或 edge 连接阶段，避免各面板各自为政`);
  }

  // 7e) paper-figure style (round 12 hard rules): white cards, dashed zones, step badges,
  //     examples/illustrations, generic icons, placeholder tokens, shadow/radius discipline and
  //     pixel-share approximations (pastel / high-saturation / white).
  const rectLines = lines.filter((l) => /^(rect|panel)\b/.test(l.trim()));
  let whiteCards = 0;
  for (const l of rectLines) {
    const t = l.trim();
    const w = Number((/\bw=([\d.]+)/.exec(t) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(t) || [])[1] || 0);
    const rx = Number((/\brx=([\d.]+)/.exec(t) || [])[1] || 0);
    const fill = fillOf(t);
    if (rx >= 6 && w * h >= cw * ch * 0.004 && fill && NEAR_WHITE(fill)) whiteCards++;
  }
  m.whiteCards = whiteCards;
  if (whiteCards > 2) warnings.push(`whiteCards=${whiteCards}: 白卡超过 2 张（仪表盘味）；面板内默认用粉彩底承载内容，白卡只留给真实数据/示例`);

  const dashedZones = lines.filter((l) => /^(line|rect|zone|path)\b/.test(l.trim()) && /dash=/.test(l)).length;
  m.dashedZones = dashedZones;
  if (dashedZones < 1) warnings.push(`dashedZones=0: 缺少虚线分隔/分组（顶会图约 2/3 用虚线分区）；用 dash="3,3" 的 line/rect 分隔阶段或分支`);

  const badgeTexts = textLines.filter((l) => /text="[①②③④⑤⑥⑦⑧⑨⑩]/.test(l)).length;
  const badgeIllus = lines.filter((l) => /^illustration\b/.test(l.trim()) && /kind=step_badge/.test(l)).length;
  const subplotLabels = textLines.filter((l) => /text="\([a-h]\)\s/.test(l)).length;
  const stepBadges = badgeTexts + badgeIllus + subplotLabels;
  m.stepBadges = stepBadges;
  m.subplotLabels = subplotLabels;
  if (panels >= 2 && stepBadges < 2) warnings.push(`stepBadges=${stepBadges}: 多面板流程/框架图少于 2 个编号徽章；用 ① / illustration kind=step_badge 标出阶段顺序，数据子图用 (a)(b)(c) 子图标签`);

  const assets = lines.filter((l) => /^asset\b/.test(l.trim())).length;
  const logos = lines.filter((l) => /^logo\b/.test(l.trim())).length;
  const customIllustrations = lines.filter((l) => /^illustration\b/.test(l.trim())).length;
  const icons = lines.filter((l) => /^icon\b/.test(l.trim())).length;
  const threeD = lines.filter((l) => /^(box3d|slab)\b/.test(l.trim())).length;
  m.assets = assets;
  m.logos = logos;
  m.customIllustrations = customIllustrations;
  m.icons = icons;
  m.threeD = threeD;
  // Data figures are charts by nature (ablation / benchmark plots): their concrete objects are the
  // measured data itself, so a decorative illustration would be wrong there.
  if (figureKind !== "data" && assets + logos + customIllustrations + threeD < 1) warnings.push(`artifacts=0: 缺少示例输入/输出或手绘插图/3D 块；每图至少 1 个论文具体对象（asset / logo / illustration / box3d / slab）`);
  const genericIcons = icons + customIllustrations + assets + logos > 0 ? icons / (icons + customIllustrations + assets + logos) : 0;
  m.genericIcons = Number(genericIcons.toFixed(2));
  if (icons >= 4 && genericIcons > 0.7) warnings.push(`genericIcons=${m.genericIcons}: 通用图标占比过高（${icons} 图标 vs ${customIllustrations} 插图 / ${assets} 贴图 / ${logos} 品牌标）；用论文定制插图、品牌标或真实示例替代通用图标`);

  // Icon hierarchy: an inline icon belongs to a text run, so its size has to come from that run
  // (`icon ... ref=<text-id>` inherits the label's font size), and the whole figure keeps at most
  // three icon sizes (16 row / 20 header / 24 step badge) so icons read as a scale, not noise.
  // Standalone media glyphs (`media=1`) form their own tier governed by mediaScale, so they are
  // excluded from the inline level budget.
  const textSizeById = new Map();
  for (const l of lines) {
    const t = l.trim();
    if (!/^(text|math)\b/.test(t)) continue;
    const idm = /\bid=([\w-]+)/.exec(t), sm = /\bsize=([\d.]+)/.exec(t);
    if (idm && sm) textSizeById.set(idm[1], Number(sm[1]));
  }
  const iconSizes = new Set();
  let iconRefCount = 0, iconScaleBad = 0, iconScaleSample = "";
  let mediaGlyphs = 0, mediaIconCount = 0, paperGlyphs = 0, iconLines = 0;
  const mediaSizes = [];
  const sceneAssets = [];
  const SCENE_SEMANTICS = new Set(["photo_sample", "teaser_sample"]);
  let renderGridCount = 0;
  const nonLegacy = /figure=/.test(first) && !/^#\s*reference:\s*legacy\b/im.test(raw);
  for (const l of lines) {
    const t = l.trim();
    if (/^icon\b/.test(t)) {
      const refm = /\bref=([\w-]+)/.exec(t), sm = /\bsize=([\d.]+)/.exec(t);
      // `media=1` marks a standalone media glyph (document / flask / robot / clock …): paper figures
      // draw those at ~1.8x the adjacent label size, while inline chips stay at 1.0x.
      const mediaFlag = /\bmedia=(1|true|on)\b/i.test(t);
      mediaGlyphs++;
      iconLines++;
      if (mediaFlag) mediaIconCount++;
      if (refm) {
        iconRefCount++;
        const tsz = textSizeById.get(refm[1]);
        if (tsz) {
          const iscale = /(?:^|\s)icon_scale=([\d.]+)/.exec(t);
          const isz = sm ? Number(sm[1]) : tsz * (iscale ? Number(iscale[1]) : (mediaFlag ? 1.8 : 1));
          if (!mediaFlag) iconSizes.add(Math.round(isz * 10) / 10);
          const ratio = isz / tsz, lo = mediaFlag ? 1.4 : 0.75, hi = mediaFlag ? 2.6 : 1.35;
          if (ratio < lo - 0.005 || ratio > hi + 0.005) {
            iconScaleBad++;
            if (!iconScaleSample) iconScaleSample = `icon ${isz}px vs text ${tsz}px (${ratio.toFixed(2)}×, ${mediaFlag ? "media" : "inline"})`;
          }
          if (mediaFlag) mediaSizes.push(isz);
        }
      } else {
        if (sm) { if (mediaFlag) mediaSizes.push(Number(sm[1])); else iconSizes.add(Math.round(Number(sm[1]) * 10) / 10); }
      }
    } else if (/^legend\b/.test(t) && /shape=icon\b/.test(t)) {
      const sm = /\bswatch=([\d.]+)/.exec(t) || /\bsize=([\d.]+)/.exec(t);
      if (sm) iconSizes.add(Math.round(Number(sm[1]) * 10) / 10);
    } else if (/^illustration\b/.test(t)) {
      const k = (/kind=([a-z_]+)/.exec(t) || [])[1] || "robot";
      const sm = /\bsize=([\d.]+)/.exec(t) || /\bw=([\d.]+)/.exec(t);
      if (k === "step_badge") {
        if (sm) iconSizes.add(Math.round(Number(sm[1]) * 10) / 10);
      } else {
        mediaGlyphs++;
        paperGlyphs++;
        if (k === "render_grid") renderGridCount++;
        mediaSizes.push(sm ? Number(sm[1]) : 96);
      }
    } else if (/^(asset|logo)\b/.test(t)) {
      mediaGlyphs++;
      paperGlyphs++;
      const wm = /\bw=([\d.]+)/.exec(t) || /\bsize=([\d.]+)/.exec(t);
      const hm = /\bh=([\d.]+)/.exec(t) || /\bsize=([\d.]+)/.exec(t);
      const aw = wm ? Number(wm[1]) : 60, ah = hm ? Number(hm[1]) : aw;
      const sem = String(attrOf(t, "semantic") || "");
      // Round 47: a scene example photo (photo_sample / teaser_sample, or any sticker wider than 80px)
      // is not part of the icon tier — it has its own floor (sceneArea / sceneSmall).
      if (SCENE_SEMANTICS.has(sem) || aw >= 80) sceneAssets.push({ w: aw, h: ah, semantic: sem, line: t });
      else mediaSizes.push(aw);
    }
  }
  m.iconLevels = iconSizes.size;
  m.iconSizes = [...iconSizes].sort((a, b) => a - b);
  m.iconRefCount = iconRefCount;
  m.iconScaleViolations = iconScaleBad;
  if (iconSizes.size > 3) warnings.push(`iconLevels=${iconSizes.size}: 图标尺寸 ${m.iconSizes.join("/")} 超过 3 档；只留行内/标题/徽章三档（媒体图元用 media=1 单独成档，比例 ≈1.8× 标签文字），图标大小跟着它标注的文字层级走`);
  if (iconScaleBad > 0) warnings.push(`iconScale=${iconScaleBad}: 图标与所属文字字号比超出允许区间（行内 0.75–1.35、媒体 media=1 1.4–2.6，媒体档推荐 1.6–2.25；${iconScaleSample}）；行内写 icon ref=<text-id> 继承字号，独立媒体图元加 media=1`);
  m.mediaGlyphs = mediaGlyphs;
  m.mediaIconCount = mediaIconCount;
  // Round 52: a numbered step badge is not a paper-specific drawing. A method figure whose media
  // tier is nothing but generic icons has no configured illustration where the paper has a concrete
  // object — deleting an illustration to satisfy the icon-semantics gate is not a fix.
  m.paperGlyphs = paperGlyphs;
  if (nonLegacy && iconLines >= 3 && paperGlyphs === 0) warnings.push(`paperGlyphs=0: 图里只有 ${iconLines} 个通用图标，没有任何论文定制插图 / 贴图 / 品牌标（step_badge 不算）；该配插图的地方要配插图——cache/vault/memory/bank → stack_cards、文档/语料/记录 → doc_stack、音频/语音 → waveform、矩阵/热图/注意力 → matrix、图/树/网络 → network、机器人/操作 → robot、帧/视图/全景 → render_grid、点云/3D → point_cloud、结果柱/曲线 → chart，或 asset 场景照片 / logo；插图要贴着它所标注的标签放（≤56px），不要塞在卡片角落，也不要删掉插图来过语义门禁`);
  const medIconSize = mediaSizes.length ? [...mediaSizes].sort((a, b) => a - b)[Math.floor(mediaSizes.length / 2)] : 0;
  const medTextSize = textSizeById.size ? [...textSizeById.values()].sort((a, b) => a - b)[Math.floor(textSizeById.size / 2)] : 0;
  m.mediaScale = medIconSize && medTextSize ? Number((medIconSize / medTextSize).toFixed(2)) : 0;
  if (nonLegacy) {
    if (mediaGlyphs < 4) warnings.push(`mediaGlyphs=${mediaGlyphs}: 媒体图元（图标 + 非徽章插图 + 贴图/logo）少于 4 个；顶会方法主图平均 10+ 个（VERSA 原图 18 个），用 icon/illustration 把文档、对话、烧瓶、齿轮、时钟等具体对象画出来`);
    if (mediaSizes.length >= 2 && medTextSize > 0 && m.mediaScale < 1.8) warnings.push(`mediaScale=${m.mediaScale}: 媒体图元与标签字号比只有 ${m.mediaScale}×（硬线 1.8×，顶会原图实测 1.8–2.3×）；独立媒体图标写 media=1 size=36（16px 标签 → 2.25×、20px 标签 → 1.8×）或 ref=<text-id> media=1（默认 1.8×）`);
    if (mediaGlyphs >= 4 && mediaSizes.length === 0) warnings.push(`mediaScale=0: 图里 ${mediaGlyphs} 个媒体图元全是行内档，没有任何独立媒体档图元（media=1 图标或非徽章 illustration/asset）；原图媒体图元是标签字号的 1.8–2.3×`);
  }
  // Round 47: scene-example photos (asset semantic=photo_sample) are a separate tier from the icon
  // tier. A paper scene (kitchen, robot arm, street, panorama) should be a real, licensed photograph
  // and it reads better a little larger — the floors are min side 72px and 2% of the canvas.
  {
    const sceneGlyphs = sceneAssets.length;
    const sceneAreas = sceneAssets.map((a) => (a.w * a.h) / (cw * ch)).sort((x, y) => x - y);
    const sceneArea = sceneAreas.length ? Number(sceneAreas[Math.floor(sceneAreas.length / 2)].toFixed(4)) : 0;
    const sceneSmall = sceneAssets.filter((a) => Math.min(a.w, a.h) < 64).length;
    m.sceneGlyphs = sceneGlyphs;
    m.sceneArea = sceneArea;
    m.sceneSmall = sceneSmall;
    m.renderGridCount = renderGridCount;
    if (nonLegacy) {
      if (sceneSmall > 0) warnings.push(`sceneSmall=${sceneSmall}: 场景示例位图太小（最短边 < 64px）；示例图是论文机制的运行样本，应比图标大一档（≥ 160px 宽或 ≥ 2% 画布面积），用 node bin/scenepick.mjs search/fetch --query "..." 取公开授权照片`);
      if (sceneGlyphs > 0 && sceneArea < 0.006) warnings.push(`sceneArea=${sceneArea}: 场景示例位图占画布 ${Math.round(sceneArea * 1000) / 10}%（<0.6%）；示例图不要缩成小缩略图，主示例图建议 ≥160px 宽（≈1.5% 画布）`);
    }
  }

  // Occluded media glyphs: a glyph emitted before the opaque card/panel it sits on is painted over
  // and silently disappears (a clock next to a heading vanished behind its own card). The audit walks
  // the source in draw order and reports every media glyph whose box a later opaque shape covers.
  {
    const SPECIAL_ICONS = new Set(["db", "gpu", "server", "lock", "clock", "chart"]);
    // Round 50: a glyph is judged against the label it sits beside, not the card's whole vocabulary.
    const SEM_NEAR = 56;
    const SEM_ANCHOR_MAX = 96;
    const SEM_CARD_RADIUS = 160;
    const textBox = new Map(); // id -> { x, y, size, w, align }
    for (const l of lines) {
      const t = l.trim();
      if (!/^text\b/.test(t)) continue;
      const id = attrOf(t, "id"); if (!id) continue;
      const sz = Number(attrOf(t, "size") || 16);
      const txt = (/text="([^"]*)"/.exec(t) || [])[1] || "";
      textBox.set(id, { x: Number(attrOf(t, "x") || 0), y: Number(attrOf(t, "y") || 0), size: sz, w: txt.length * sz * 0.56, align: String(attrOf(t, "align") || "start") });
    }
    const boxes = []; // { kind, line, x0, y0, x1, y1, opaque }
    for (const l of lines) {
      const t = l.trim();
      const lineNo = (l.match(/^\s*(\d+)/) || [])[1];
      if (/^(rect|panel|zone)\b/.test(t)) {
        const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
        const w = Number(attrOf(t, "w") || 0), h = Number(attrOf(t, "h") || 0);
        if (!(w > 0 && h > 0)) continue;
        const fill = String(attrOf(t, "fill") || "").toLowerCase();
        const opaque = fill !== "" && fill !== "none" && fill !== "transparent" && !/^fill-opacity=0(\.0+)?$/.test(t.replace(/\s+/g, " "));
        boxes.push({ kind: t.split(/\s+/)[0], x0: x, y0: y, x1: x + w, y1: y + h, opaque, text: t });
      } else if (/^icon\b/.test(t)) {
        const nm = String(attrOf(t, "kind") || attrOf(t, "name") || "cpu");
        const ref = attrOf(t, "ref");
        if (ref) {
          // Ref-anchored glyphs sit on their label's line box; resolve the label box so a card
          // drawn later can still be caught covering them.
          const tb = textBox.get(String(ref)); if (!tb) continue;
          const mediaGlyph = /^(1|true|on)$/i.test(String(attrOf(t, "media") || ""));
          const sz = attrOf(t, "size") !== undefined ? Number(attrOf(t, "size")) : tb.size * Number(attrOf(t, "icon_scale") || (mediaGlyph ? 1.8 : 1));
          if (!(sz > 0)) continue;
          const gap = Number(attrOf(t, "gap") || 6), pos = String(attrOf(t, "pos") || "left").toLowerCase();
          const left = tb.align === "middle" ? tb.x - tb.w / 2 : tb.align === "end" ? tb.x - tb.w : tb.x;
          const x0 = (pos === "right" ? left + tb.w + gap : left - gap - sz) + Number(attrOf(t, "dx") || 0);
          const y0 = tb.y - tb.size * 0.35 - sz / 2 + Number(attrOf(t, "dy") || 0);
          boxes.push({ kind: "icon", media: true, label: nm + "@" + ref, x0, y0, x1: x0 + sz, y1: y0 + sz, opaque: false, text: t });
          continue;
        }
        const sz = Number(attrOf(t, "size") || 0) || (Number(attrOf(t, "r") || 0) * 1.8);
        if (!(sz > 0)) continue;
        let cx, cy;
        if (SPECIAL_ICONS.has(nm)) { cx = Number(attrOf(t, "cx") || attrOf(t, "x") || 0); cy = Number(attrOf(t, "cy") || attrOf(t, "y") || 0); }
        else { cx = Number(attrOf(t, "x") || 0) + sz / 2; cy = Number(attrOf(t, "y") || 0) + sz / 2; }
        boxes.push({ kind: "icon", media: true, label: nm, x0: cx - sz / 2, y0: cy - sz / 2, x1: cx + sz / 2, y1: cy + sz / 2, opaque: false, text: t });
      } else if (/^illustration\b/.test(t)) {
        const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
        const sz = Number(attrOf(t, "size") || 0) || Number(attrOf(t, "h") || 0) || 0;
        const w = Number(attrOf(t, "w") || 0) || sz, h = Number(attrOf(t, "h") || 0) || sz;
        if (!(w > 0 && h > 0)) continue;
        boxes.push({ kind: "illustration", media: true, label: String(attrOf(t, "kind") || "robot"), x0: x, y0: y, x1: x + w, y1: y + h, opaque: false, text: t });
      } else if (/^(asset|logo)\b/.test(t)) {
        const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
        const w = Number(attrOf(t, "w") || 0) || Number(attrOf(t, "size") || 0), h = Number(attrOf(t, "h") || 0) || Number(attrOf(t, "size") || 0);
        if (!(w > 0 && h > 0)) continue;
        boxes.push({ kind: t.split(/\s+/)[0], media: true, label: String(attrOf(t, "kind") || attrOf(t, "name") || ""), x0: x, y0: y, x1: x + w, y1: y + h, opaque: false, text: t });
      }
    }
    let occluded = 0;
    const samples = [];
    for (let i = 0; i < boxes.length; i++) {
      const g = boxes[i];
      if (!g.media) continue;
      for (let j = i + 1; j < boxes.length; j++) {
        const sh = boxes[j];
        if (!sh.opaque) continue;
        if (sh.x0 <= g.x0 + 0.5 && sh.y0 <= g.y0 + 0.5 && sh.x1 >= g.x1 - 0.5 && sh.y1 >= g.y1 - 0.5) {
          occluded++;
          if (samples.length < 3) samples.push(`${g.kind} ${g.label} @${Math.round(g.x0)},${Math.round(g.y0)} under later ${sh.kind}`);
          break;
        }
      }
    }
    m.occludedMedia = occluded;
    if (occluded > 0) warnings.push(`occludedMedia=${occluded}: 媒体图元被后绘的不透明卡片/面板整块盖住（${samples.join("；")}）；把该图元挪到卡片 rect 之后再声明`);
  }

  // Connector quality (Round 45): module-to-module arrows read as hand-drawn wires when the stroke is
  // hairline (top-conference originals run 2–3 px at 1240 wide) and the head collapses to a 5–6 px
  // needle (`arrow_units=px` pins the marker to user units, so a small arrow_size no longer scales
  // with sw). The audit reports the median arrow stroke, the effective head length in px and how
  // many colours the connectors use, and warns when they drop below the top-conference band.
  {
    const prof = /style\s+[^\n]*profile=topconf/.test(raw) || (/\bfigure=(method|data)\b/.test(first) && !/profile=legacy/.test(raw));
    const swDefault = prof ? 1.6 : 1.4, arrowDefault = prof ? 9 : 6;
    const arrows = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^(line|path)\b/.test(t) || !/arrow=(end|both)/.test(t)) continue;
      const sw = Number(attrOf(t, "sw") || swDefault);
      const asz = Number(attrOf(t, "arrow_size") || arrowDefault);
      const px = String(attrOf(t, "arrow_units") || "").toLowerCase() === "px";
      arrows.push({ sw, head: px ? asz : 0.9 * asz * sw, px, stroke: String(attrOf(t, "stroke") || "ink") });
    }
    const med = (arr) => arr.length ? [...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)] : 0;
    m.connArrows = arrows.length;
    m.connStroke = med(arrows.map((a) => a.sw));
    m.arrowHead = Number(med(arrows.map((a) => a.head)).toFixed(1));
    m.arrowHeadMin = Number((arrows.length ? Math.min(...arrows.map((a) => a.head)) : 0).toFixed(1));
    m.connColors = new Set(arrows.map((a) => a.stroke)).size;
    if (nonLegacy && arrows.length >= 3) {
      if (m.connStroke < 1.5) warnings.push(`connStroke=${m.connStroke}: 模块间箭头线宽中位只有 ${m.connStroke}px（顶会原图在 1240 宽画布上约 2–3px）；把 line/path 的 sw 提到 1.6–2.0，或去掉显式 sw 让 topconf 默认 1.6 生效`);
      if (m.arrowHead < 10 || m.arrowHeadMin < 7) warnings.push(`arrowHead=${m.arrowHead}px (min ${m.arrowHeadMin}): 箭头头部长度中位不足 10px（原图 12–15px）；去掉 arrow_units=px 让头部随线宽缩放（topconf 默认 sw1.6×arrow9 ≈ 13px），或把 px 档的 arrow_size 提到 ≥10`);
    }
  }

  // Icon-over-text (Round 45, from the blind-eval Critic): an icon/illustration box that lands on
  // the first characters of a label is a dirty edge at print size. qa_gate only compares text boxes
  // with each other and the contrast pass only looks at filled shapes, so stroke-only glyphs that
  // sit on top of a label slip through; compare their boxes directly.
  {
    const SPECIAL_ICONS = new Set(["db", "gpu", "server", "lock", "clock", "chart"]);
    // Round 50: a glyph is judged against the label it sits beside, not the card's whole vocabulary.
    const SEM_NEAR = 56;
    const SEM_ANCHOR_MAX = 96;
    const SEM_CARD_RADIUS = 160;
    const texts = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^text\b/.test(t)) continue;
      const txt = (/text="([^"]*)"/.exec(t) || [])[1];
      if (!txt) continue;
      const sz = Number(attrOf(t, "size") || 16);
      const w = txt.length * sz * 0.50;
      const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
      const align = String(attrOf(t, "align") || "start");
      const x0 = align === "middle" ? x - w / 2 : align === "end" ? x - w : x;
      texts.push({ txt, x0, x1: x0 + w, y0: y - sz * 0.8, y1: y + sz * 0.2 });
    }
    const glyphs = [];
    for (const l of lines) {
      const t = l.trim();
      let box = null, label = "";
      if (/^icon\b/.test(t)) {
        if (attrOf(t, "ref")) continue; // anchored glyphs are laid out by the engine beside the run
        const nm = String(attrOf(t, "kind") || attrOf(t, "name") || "cpu");
        const sz = Number(attrOf(t, "size") || 0) || Number(attrOf(t, "r") || 0) * 1.8;
        if (!(sz > 0)) continue;
        let cx, cy;
        if (SPECIAL_ICONS.has(nm)) { cx = Number(attrOf(t, "cx") || attrOf(t, "x") || 0); cy = Number(attrOf(t, "cy") || attrOf(t, "y") || 0); }
        else { cx = Number(attrOf(t, "x") || 0) + sz / 2; cy = Number(attrOf(t, "y") || 0) + sz / 2; }
        box = [cx - sz / 2, cy - sz / 2, cx + sz / 2, cy + sz / 2]; label = "icon " + nm;
      } else if (/^illustration\b/.test(t)) {
        const kind = String(attrOf(t, "kind") || "robot");
        if (kind === "step_badge") continue;
        const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
        const sz = Number(attrOf(t, "size") || 0) || Number(attrOf(t, "h") || 0) || 0;
        const w = Number(attrOf(t, "w") || 0) || sz, h = Number(attrOf(t, "h") || 0) || sz;
        if (!(w > 0 && h > 0)) continue;
        box = [x, y, x + w, y + h]; label = "illustration " + kind;
      }
      if (box) glyphs.push({ box, label });
    }
    let hits = 0;
    const samples = [];
    for (const g of glyphs) {
      for (const tx of texts) {
        const ox = Math.min(g.box[2], tx.x1) - Math.max(g.box[0], tx.x0);
        const oy = Math.min(g.box[3], tx.y1) - Math.max(g.box[1], tx.y0);
        if (ox > 4 && oy > 4) {
          hits++;
          if (samples.length < 3) samples.push(`${g.label} 压 "${tx.txt.slice(0, 18)}" (${Math.round(ox)}×${Math.round(oy)}px)`);
          break;
        }
      }
    }
    m.iconTextOverlap = hits;
    if (nonLegacy && hits > 0) warnings.push(`iconTextOverlap=${hits}: 图标/插图压住文字（${samples.join("；")}）；把图元挪到左侧图标栏或给正文留出 ≥6px 间距`);
  }

  // Glyph semantics (Round 48, user ask): an icon / illustration / example photo is a claim about the
  // concept it sits beside. A `flask` next to "Persistent state" or a `kitchen` photo beside a
  // panorama pipeline is decoration, not a figure. Every glyph kind carries the vocabulary a paper
  // would use for the thing it draws (_semantics.mjs):
  //   - concept glyphs (database, robot, document, point_cloud ...) must share a keyword with their
  //     local context: the label they anchor to (icon ref=) or the nearest labels plus the texts of
  //     the card they sit in;
  //   - role badges (gear = trainable, snowflake = frozen, lightning = fast, warn, merge ...) annotate
  //     a module's attribute; the word for that attribute often lives in the legend or evidence
  //     header rather than the label, so the whole figure text counts for them as well;
  //   - scene photos and logos are checked through their manifest tags: the subject the tags name
  //     (kitchen, street, panorama, office ...) must appear in the figure text, caption or legend.
  {
    const SPECIAL_ICONS = new Set(["db", "gpu", "server", "lock", "clock", "chart"]);
    // Round 50: a glyph is judged against the label it sits beside, not the card's whole vocabulary.
    const SEM_NEAR = 56;
    const SEM_ANCHOR_MAX = 96;
    const SEM_CARD_RADIUS = 160;
    const texts = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^text\b/.test(t)) continue;
      const txt = (/text="([^"]*)"/.exec(t) || [])[1];
      if (!txt) continue;
      const sz = Number(attrOf(t, "size") || 16);
      const w = txt.length * sz * 0.50;
      const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
      const align = String(attrOf(t, "align") || "start");
      const x0 = align === "middle" ? x - w / 2 : align === "end" ? x - w : x;
      texts.push({ id: String(attrOf(t, "id") || ""), txt, x0, x1: x0 + w, y0: y - sz * 0.8, y1: y + sz * 0.2 });
    }
    const boxGap = (a, b) => {
      const dx = Math.max(0, Math.max(a.x0 - b.x1, b.x0 - a.x1));
      const dy = Math.max(0, Math.max(a.y0 - b.y1, b.y0 - a.y1));
      return Math.hypot(dx, dy);
    };
    const cards = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^(rect|panel|zone)\b/.test(t)) continue;
      const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
      const w = Number(attrOf(t, "w") || 0), h = Number(attrOf(t, "h") || 0);
      if (!(w > 0 && h > 0)) continue;
      cards.push({ x0: x, y0: y, x1: x + w, y1: y + h, area: w * h, label: String(attrOf(t, "label") || "") });
    }
    const glyphs = [];
    const anchorFar = [];
    for (const l of lines) {
      const t = l.trim();
      if (/^icon\b/.test(t)) {
        const nm = String(attrOf(t, "kind") || attrOf(t, "name") || "cpu");
        if (GENERIC_KINDS.has(nm)) continue;
        const role = !!ROLE_SEMANTICS[nm];
        if (!role && !ICON_SEMANTICS[nm]) continue;
        const table = role ? ROLE_SEMANTICS : ICON_SEMANTICS;
        const ref = attrOf(t, "ref");
        if (ref) {
          const tn = texts.find((n) => n.id === String(ref));
          if (tn) {
            const sz = Number(attrOf(t, "size") || 0) || 20;
            const gap = Number(attrOf(t, "gap") || 0) || 6;
            const pos = String(attrOf(t, "pos") || "left");
            const cy0 = (tn.y0 + tn.y1) / 2 - sz / 2, cx0 = (tn.x0 + tn.x1) / 2 - sz / 2;
            const ib = pos === "right" ? { x0: tn.x1 + gap, x1: tn.x1 + gap + sz, y0: cy0, y1: cy0 + sz }
              : pos === "left" ? { x0: tn.x0 - gap - sz, x1: tn.x0 - gap, y0: cy0, y1: cy0 + sz }
              : pos === "top" ? { x0: cx0, x1: cx0 + sz, y0: tn.y0 - gap - sz, y1: tn.y0 - gap }
              : { x0: cx0, x1: cx0 + sz, y0: tn.y1 + gap, y1: tn.y1 + gap + sz };
            // Round 50: an anchor farther than SEM_ANCHOR_MAX is not "beside the label it draws" —
            // it is an icon parked somewhere else with a remote ref used to borrow its vocabulary.
            const far = gap > SEM_ANCHOR_MAX;
            if (far) anchorFar.push(`icon ${nm} ref=${ref} gap=${gap}px`);
            glyphs.push({ label: "icon " + nm, kind: nm, table, role, icon: true, box: ib, anchored: far ? undefined : tn.txt });
            continue;
          }
        }
        const sz = Number(attrOf(t, "size") || 0) || Number(attrOf(t, "r") || 0) * 1.8;
        if (!(sz > 0)) continue;
        let cx, cy;
        if (SPECIAL_ICONS.has(nm)) { cx = Number(attrOf(t, "cx") || attrOf(t, "x") || 0); cy = Number(attrOf(t, "cy") || attrOf(t, "y") || 0); }
        else { cx = Number(attrOf(t, "x") || 0) + sz / 2; cy = Number(attrOf(t, "y") || 0) + sz / 2; }
        glyphs.push({ label: "icon " + nm, kind: nm, table, role, icon: true, box: { x0: cx - sz / 2, x1: cx + sz / 2, y0: cy - sz / 2, y1: cy + sz / 2 } });
      } else if (/^illustration\b/.test(t)) {
        const kind = String(attrOf(t, "kind") || "robot");
        if (GENERIC_KINDS.has(kind) || !ILLUSTRATION_SEMANTICS[kind]) continue;
        const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
        const sz = Number(attrOf(t, "size") || 0) || Number(attrOf(t, "h") || 0) || 0;
        const w = Number(attrOf(t, "w") || 0) || sz, h = Number(attrOf(t, "h") || 0) || sz;
        if (!(w > 0 && h > 0)) continue;
        glyphs.push({ label: "illustration " + kind, kind, table: ILLUSTRATION_SEMANTICS, role: false, box: { x0: x, x1: x + w, y0: y, y1: y + h } });
      }
    }
    let checked = 0, mismatched = 0, skippedCJK = 0;
    const samples = [];
    // Round 50: the label a glyph actually sits beside decides what it means. For icons, the
    // nearest label(s) within SEM_NEAR px (or a ref= anchor that is really next to the glyph, see
    // SEM_ANCHOR_MAX) are the whole context; the enclosing card's body text is never borrowed —
    // before this, any icon anywhere in a text-rich card matched some word 250px away, so critics
    // kept finding decorative icons in figures whose iconSemantic was 0. Role badges (frozen
    // snowflake, trainable flame, fast lightning ...) annotate a module attribute, so the figure's
    // legend / caption lines count for them too. Illustrations stay on the old, wider context:
    // a render_grid / matrix / doc_row *is* the content it renders, not a label claim.
    const legendLines = lines.filter((l) => /^(legend|caption)\b/.test(l.trim()));
    const headerLines = raw.match(/^#\s*(evidence|topology|figure-type)\b.*$/gm) || [];
    const enclosingCard = (box) => {
      const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
      return cards.filter((c) => cx >= c.x0 && cx <= c.x1 && cy >= c.y0 && cy <= c.y1).sort((a, b) => a.area - b.area)[0];
    };
    const cardTexts = (box) => {
      const encl = enclosingCard(box);
      if (!encl) return [];
      return [encl.label, ...texts.filter((n) => {
        const nx = (n.x0 + n.x1) / 2, ny = (n.y0 + n.y1) / 2;
        return nx >= encl.x0 && nx <= encl.x1 && ny >= encl.y0 && ny <= encl.y1 && boxGap(box, n) <= SEM_CARD_RADIUS;
      }).map((n) => n.txt)].filter(Boolean);
    };
    for (const g of glyphs) {
      const local = texts.map((n) => ({ n, gap: boxGap(g.box, n) })).filter((x) => x.gap <= SEM_NEAR).sort((a, b) => a.gap - b.gap).slice(0, 2).map((x) => x.n.txt);
      let context;
      if (g.icon) {
        if (g.anchored) context = [g.anchored, ...local];
        else if (local.length) context = local;
        else {
          const encl = enclosingCard(g.box);
          const inside = encl ? texts.filter((n) => {
            const nx = (n.x0 + n.x1) / 2, ny = (n.y0 + n.y1) / 2;
            return nx >= encl.x0 && nx <= encl.x1 && ny >= encl.y0 && ny <= encl.y1;
          }).map((n) => ({ n, gap: boxGap(g.box, n) })).sort((a, b) => a.gap - b.gap).slice(0, 3).map((x) => x.n.txt) : [];
          context = [encl && encl.label, ...inside].filter(Boolean);
        }
        // Round 51: only a free-floating role badge may lean on the figure's legend / evidence
        // vocabulary. An icon anchored with ref=<text-id> is a concept glyph for that label, so it
        // is judged against the label it sits beside; otherwise a legend word anywhere rescues a
        // mismatched inline icon (sliders on "Many schedules", lightning on "Drafter", merge on
        // "fused writes").
        if (g.role && !g.anchored) context = [...context, ...legendLines, ...headerLines];
      } else {
        const near80 = texts.map((n) => ({ n, gap: boxGap(g.box, n) })).filter((x) => x.gap <= 80).sort((a, b) => a.gap - b.gap).slice(0, 2).map((x) => x.n.txt);
        context = g.anchored ? [g.anchored, ...near80] : [...near80, ...cardTexts(g.box)];
      }
      context = context.filter(Boolean);
      if (!context.length) {
        checked++;
        mismatched++;
        if (samples.length < 4) samples.push(`${g.label} 周围 ${SEM_NEAR}px 内没有任何标签（孤立装饰图元）`);
        continue;
      }
      const blob = context.join(" ");
      if (/[\u4e00-\u9fff]/.test(blob) && !/[a-z]{3,}/i.test(blob)) { skippedCJK++; continue; }
      checked++;
      if (!context.some((c) => keywordHit(g.kind, c, g.table))) {
        mismatched++;
        const nearTxt = g.anchored || context[0];
        const msg = `${g.label} 旁是 "${String(nearTxt).slice(0, 26)}"`;
        if (samples.length < 4) samples.push(msg);
      }
    }
    m.iconSemanticChecked = checked;
    m.iconSemanticSkippedCJK = skippedCJK;
    m.iconSemantic = mismatched;
    m.iconAnchorGap = anchorFar.length;
    if (nonLegacy && mismatched > 0) warnings.push(`iconSemantic=${mismatched}: 图标/插图与紧邻标签语义不符（${samples.join("；")}）；图元要画它标注的概念（"Persistent state" 配 database、训练/优化配 gear、冻结配 snowflake、时延配 hourglass），并放在它所标注的文字旁（≤${SEM_NEAR}px）；装饰性图元换成语义匹配的 kind 或删掉`);
    if (nonLegacy && anchorFar.length > 0) warnings.push(`iconAnchorGap=${anchorFar.length}: 图标的 ref 锚点离图元超过 ${SEM_ANCHOR_MAX}px（${anchorFar.slice(0, 4).join("；")}）；ref= 只能锚到图标紧挨着的那条标签，不能借远处标签的词表，把图标移到它所标注的文字旁或改用局部标签`);

    // Scene example photos and logos: the subject named by the manifest tags (kitchen, street,
    // panorama, office ...) must be present in the figure text — a caption beside the photo, a
    // scene legend or the evidence header — so the photo is an instance of the paper's scene and
    // not a stock decoration.
    {
      const repoRoot = findRoot();
      const manifestPath = process.env.SEMAGRAM_ASSET_MANIFEST || path.join(repoRoot, "assets", "cache", "manifest.json");
      let entries = [];
      try {
        const rawManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
        entries = Array.isArray(rawManifest) ? rawManifest : Array.isArray(rawManifest.entries) ? rawManifest.entries : [];
      } catch { entries = []; }
      const figureText = [...texts.map((n) => n.txt), ...lines.filter((l) => /^caption\b/.test(l.trim())).map((l) => l)].join(" ") + " " + (raw.match(/^#.*$/gm) || []).join(" ");
      const figToks = new Set(tokenizeText(figureText).map(stemToken));
      const hitTag = (tag, toks) => {
        const stems = tokenizeText(tag).map(stemToken);
        return stems.some((k) => toks.has(k) || [...toks].some((t) => t.length >= 5 && k.length >= 5 && (t.startsWith(k) || k.startsWith(t))));
      };
      let sChecked = 0, sMismatch = 0;
      const sSamples = [];
      for (const l of lines) {
        const t = l.trim();
        if (!/^(asset|logo)\b/.test(t)) continue;
        const src = attrOf(t, "src") || "";
        const sha = (/assets\/cache\/([0-9a-f]{16,})\./i.exec(src) || [])[1];
        const entry = sha ? entries.find((e) => String(e.sha256 || "").startsWith(sha.slice(0, 16))) : null;
        const tags = entry && Array.isArray(entry.tags) ? entry.tags : [];
        if (!entry || !tags.length) continue;
        const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
        const w = Number(attrOf(t, "w") || 0) || Number(attrOf(t, "size") || 0), h = Number(attrOf(t, "h") || 0) || Number(attrOf(t, "size") || 0);
        const box = { x0: x, x1: x + w, y0: y, y1: y + h };
        const near = texts.map((n) => ({ n, gap: boxGap(box, n) })).filter((z) => z.gap <= 90).sort((a, b) => a.gap - b.gap).slice(0, 2).map((z) => z.n.txt);
        sChecked++;
        if (!tags.some((tg) => hitTag(tg, figToks))) {
          sMismatch++;
          const smsg = `${entry.id || sha.slice(0, 8)}（tags: ${tags.slice(0, 4).join("/")}）旁是 "${String(near[0] || "全图文字").slice(0, 24)}"`;
          if (sSamples.length < 4) sSamples.push(smsg);
        }
      }
      m.sceneSemanticChecked = sChecked;
      m.sceneSemantic = sMismatch;
      if (nonLegacy && sMismatch > 0) warnings.push(`sceneSemantic=${sMismatch}: 场景示例位图/品牌标与图内文字语义不符（${sSamples.join("；")}）；示例照片要对应论文场景（kitchen / street / lab / robot arm），并在 caption 里写出场景名（如 "Kitchen scene"、"Street driving"），或用 node bin/scenepick.mjs search --query "<场景词>" 换一张匹配的照片`);
    }
  }

  const placeholderTokens = textLines.filter((l) => {
    const t = (/text="([^"]*)"/.exec(l) || [])[1] || "";
    return /\b[nmtx][1-9]\b/.test(t);
  }).length;
  m.placeholderTokens = placeholderTokens;
  if (placeholderTokens > 0) warnings.push(`placeholderTokens=${placeholderTokens}: 出现 n1..n4 / m1..m4 / t1..t5 占位符；改用论文真实值（如 5056/C05A、[CLS]/[SEP]）`);

  const shadowCount = lines.filter((l) => /shadow=/.test(l) && !/shadow=(0|none)\b/.test(l)).length;
  m.shadowDensity = shadowCount;
  if (shadowCount > 12) warnings.push(`shadowDensity=${shadowCount}: 阴影超过 12 处；阴影只给 1–2 个锚点，其余用描边/底色分层`);

  const rxCounts = {};
  let rxRects = 0;
  for (const l of rectLines) {
    const rx = Number((/\brx=([\d.]+)/.exec(l.trim()) || [])[1] || 0);
    if (rx > 0) { rxCounts[rx] = (rxCounts[rx] || 0) + 1; rxRects++; }
  }
  const rxUniformity = rxRects >= 8 ? Math.max(...Object.values(rxCounts)) / rxRects : 0;
  m.rxUniformity = Number(rxUniformity.toFixed(2));
  if (rxUniformity > 0.8) warnings.push(`rxUniformity=${m.rxUniformity}: ${Math.round(rxUniformity * 100)}% 的圆角矩形用同一 rx；圆角保持 2–3 级（面板 14–18 / 小元素 6–8）`);

  // 7f) round 30: topology plan + anti-template gates.
  //     Every generated figure declares its topology archetype in the header before layout
  //     (`# topology: <archetype> — <reason>`). Method archetypes: dual-line-dataflow /
  //     branch-converge / running-example / closed-loop / zoom-multiscale (data: subplot-grid).
  //     The gates reject the cross-paper "universal three-column" template and decorative
  //     filler (numbered dot rows, generic yellow slabs, capability badges, orphan formulas).
  const TOPOLOGY_ARCHETYPES = ["dual-line-dataflow", "branch-converge", "running-example", "closed-loop", "zoom-multiscale", "timeline", "subplot-grid"];
  const topoM = /^#\s*topology:\s*([a-z-]+)\s*(?:[—–\-|:]\s*(.+))?$/im.exec(raw);
  const topoKind = topoM ? topoM[1].toLowerCase() : "";
  const topoReason = topoM && topoM[2] ? topoM[2].trim() : "";
  m.topology = topoKind || "none";
  const isGenerated = /figure=/.test(first);
  if (isGenerated) {
    if (!topoM) warnings.push(`topologyPlan=missing: 生成图缺少拓扑原型声明；写 .sema 前先在头部注释写 "# topology: <原型> — <理由>"（原型：dual-line-dataflow / branch-converge / running-example / closed-loop / zoom-multiscale / timeline；数据图用 subplot-grid）`);
    else if (!TOPOLOGY_ARCHETYPES.includes(topoKind)) warnings.push(`topologyPlan=${topoKind}: 未知拓扑原型；可选 dual-line-dataflow / branch-converge / running-example / closed-loop / zoom-multiscale / timeline（数据图 subplot-grid）`);
    else if (topoReason.length < 12) warnings.push(`topologyPlan=reason: 拓扑原型 "${topoKind}" 缺少选择理由（≥12 字，说明为什么该原型最贴合论文机制）`);
  }

  const dslBox = (t) => {
    const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
    const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
    const w = Number((/\bw=([\d.]+)/.exec(t) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(t) || [])[1] || 0);
    return [x, y, w, h].every(Number.isFinite) && w > 0 && h > 0 ? { x, y, w, h } : null;
  };
  const dotRowBox = (t) => {
    const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
    const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
    const n = Number((/\bn=(\d+)/.exec(t) || [])[1] || 0);
    const r = Number((/\br=([\d.]+)/.exec(t) || [])[1] || 5);
    const gap = Number((/\bgap=([\d.]+)/.exec(t) || [])[1] || 12);
    if (![x, y].every(Number.isFinite) || n < 1) return null;
    return { x: x - r, y: y - r, w: n * 2 * r + (n - 1) * gap, h: 2 * r };
  };
  const segs = [];
  for (const l of lines) {
    const t = l.trim();
    if (/^line\b/.test(t)) {
      const x1 = Number((/\bx1=(-?[\d.]+)/.exec(t) || [])[1]), y1 = Number((/\by1=(-?[\d.]+)/.exec(t) || [])[1]);
      const x2 = Number((/\bx2=(-?[\d.]+)/.exec(t) || [])[1]), y2 = Number((/\by2=(-?[\d.]+)/.exec(t) || [])[1]);
      if ([x1, y1, x2, y2].every(Number.isFinite)) segs.push({ x1, y1, x2, y2, arrow: /\barrow=(end|both)\b/.test(t), dash: /dash=/.test(t) });
    } else if (/^path\b/.test(t)) {
      const d = (/d="([^"]*)"/.exec(t) || [])[1] || "";
      const nums = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
      if (nums.length >= 4) segs.push({ x1: nums[0], y1: nums[1], x2: nums[nums.length - 2], y2: nums[nums.length - 1], arrow: /\barrow=(end|both)\b/.test(t), dash: /dash=/.test(t) });
    }
  }
  const nearSeg = (box, pad) => segs.some((s) => {
    const bx = box.x - pad, by = box.y - pad, bw = box.w + 2 * pad, bh = box.h + 2 * pad;
    const inside = (px, py) => px >= bx && px <= bx + bw && py >= by && py <= by + bh;
    if (inside(s.x1, s.y1) || inside(s.x2, s.y2)) return true;
    const steps = 24;
    for (let i = 1; i < steps; i++) {
      const px = s.x1 + ((s.x2 - s.x1) * i) / steps, py = s.y1 + ((s.y2 - s.y1) * i) / steps;
      if (inside(px, py)) return true;
    }
    return false;
  });
  const boxInsidePanel = (box, pad = 8) => panelsBox.some((p) => box.x >= p.x - pad && box.x + box.w <= p.x + p.w + pad && box.y >= p.y - pad && box.y + box.h <= p.y + p.h + pad);
  const containers = lines.filter((l) => /^(panel|rect|zone)\b/.test(l.trim())).map((l) => dslBox(l.trim())).filter(Boolean).filter((b) => b.w * b.h >= cw * ch * 0.02);
  const inContainer = (x, y) => containers.some((b) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4);
  const panelBottom = panelsBox.length ? Math.max(...panelsBox.map((p) => p.y + p.h)) : 0;

  // KPI chips (Round 46, from the blind-eval Critic): a row of >=3 compact metric cards inside a
  // method figure reads as a marketing dashboard ("宣传胶囊") and repeats numbers already in the
  // flow. Detect small filled cards that each hold a big metric text (x / % / dB / ms / K / M / B)
  // over a small caption, grouped into rows.
  {
    const cards = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^(rect|panel|zone)\b/.test(t) || !/\bfill=#/.test(t)) continue;
      const b = dslBox(t);
      if (!b) continue;
      if (b.w > cw * 0.22 || b.h > ch * 0.14 || b.w * b.h > cw * ch * 0.035) continue;
      cards.push(b);
    }
    const txs = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^text\b/.test(t)) continue;
      const txt = (/text="([^"]*)"/.exec(t) || [])[1];
      if (!txt) continue;
      const sz = Number(attrOf(t, "size") || 16);
      const w = txt.length * sz * 0.5;
      const x = Number(attrOf(t, "x") || 0), y = Number(attrOf(t, "y") || 0);
      const align = String(attrOf(t, "align") || "start");
      const x0 = align === "middle" ? x - w / 2 : align === "end" ? x - w : x;
      txs.push({ txt, sz, x0, x1: x0 + w, y0: y - sz * 0.8, y1: y + sz * 0.2 });
    }
    const METRIC = /^[~≈]?\d[\d.,]*\s*(?:×|x|%|dB|ms|s|K|M|B|ALU|NFE|FPS|tokens?)(?![A-Za-z])/i;
    const chips = [];
    for (const c of cards) {
      const inside = txs.filter((tx) => tx.x0 >= c.x - 4 && tx.x1 <= c.x + c.w + 8 && tx.y0 >= c.y - 4 && tx.y1 <= c.y + c.h + 4);
      if (inside.length < 2) continue;
      const big = inside.some((tx) => tx.sz >= 20 && METRIC.test(tx.txt.trim()));
      const small = inside.some((tx) => tx.sz <= 16 && tx.txt.trim().length >= 3 && !METRIC.test(tx.txt.trim()));
      if (big && small) chips.push(c);
    }
    const rows = [];
    for (const c of chips) {
      const r = rows.find((q) => Math.abs(q.y - c.y) <= 12);
      if (r) { r.n++; r.xs.push(c.x); } else rows.push({ y: c.y, n: 1, xs: [c.x] });
    }
    const rows3 = rows.filter((r) => r.n >= 3 && Math.max(...r.xs) - Math.min(...r.xs) >= cw * 0.08).length;
    m.kpiChips = rows3;
    if (nonLegacy && rows3 > 0 && figureKind !== "data") warnings.push(`kpiChips=${rows3}: 方法主图里有 ${rows3} 排 ≥3 个「大数字 + 小说明」的 KPI 芯片（读感像宣传胶囊，且与流程里的数值重复）；把结果证据画成带坐标轴/图例的 data 面板，或删掉芯片把数字放回对应模块`);
  }


  // 7f-1) topology fit: the declared archetype must be visible in the layout, not just a comment.
  if (isGenerated && TOPOLOGY_ARCHETYPES.includes(topoKind)) {
    const arrowSegs = segs.filter((s) => s.arrow);
    let fit = true, fitWhy = "";
    if (topoKind === "dual-line-dataflow") {
      const hTracks = new Set(), vTracks = new Set();
      for (const s of arrowSegs) {
        if (Math.abs(s.y2 - s.y1) <= 6 && Math.abs(s.x2 - s.x1) >= 12) hTracks.add(Math.round(s.y1 / 40));
        if (Math.abs(s.x2 - s.x1) <= 6 && Math.abs(s.y2 - s.y1) >= 12) vTracks.add(Math.round(s.x1 / 40));
      }
      fit = hTracks.size >= 2 || vTracks.size >= 2;
      fitWhy = "需要 ≥2 条并行数据流轨道（不同高度的水平箭头，或不同列的纵向箭头）";
    } else if (topoKind === "branch-converge") {
      const cluster = (pts) => {
        const groups = [];
        for (const p of pts) {
          const g = groups.find((q) => Math.hypot(q.x - p.x, q.y - p.y) <= 48);
          if (g) { g.n++; g.x = (g.x * (g.n - 1) + p.x) / g.n; g.y = (g.y * (g.n - 1) + p.y) / g.n; } else groups.push({ x: p.x, y: p.y, n: 1 });
        }
        return groups;
      };
      const out = cluster(arrowSegs.map((s) => ({ x: s.x1, y: s.y1 })));
      const inc = cluster(arrowSegs.map((s) => ({ x: s.x2, y: s.y2 })));
      const vCols = new Set(arrowSegs.filter((s) => Math.abs(s.x2 - s.x1) <= 6 && Math.abs(s.y2 - s.y1) >= 8).map((s) => Math.round(s.x1 / 40)));
      fit = (out.some((g) => g.n >= 2) && inc.some((g) => g.n >= 2)) || vCols.size >= 2;
      fitWhy = "需要可见的分支/并行机制：同一源点发出 ≥2 条箭头且 ≥2 条箭头汇入同一目标，或 ≥2 条并行分支列";
    } else if (topoKind === "running-example") {
      const vals = [];
      for (const l of lines) {
        const t = l.trim();
        const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
        if (!Number.isFinite(y)) continue;
        for (const mm of t.matchAll(/(?:text|items|expr|labels|xlabels|ylabels|values)="([^"]*)"/g)) {
          for (const v of mm[1].split(/[,;|]/).map((s) => s.trim().replace(/^["']|["']$/g, ""))) {
            if (v.length >= 3 && !/^[\d.\s-]+$/.test(v)) vals.push({ v: v.toLowerCase(), y });
          }
        }
      }
      const byVal = {};
      for (const { v, y } of vals) (byVal[v] = byVal[v] || []).push(y);
      fit = Object.values(byVal).some((ys) => Math.max(...ys) - Math.min(...ys) >= ch * 0.18);
      fitWhy = "需要贯穿 ≥2 个阶段的具体运行示例（同一示例值在相距 ≥18%H 的位置重复出现）";
    } else if (topoKind === "closed-loop") {
      fit = arrowSegs.some((s) => s.x2 <= s.x1 - cw * 0.25 || s.y2 <= s.y1 - ch * 0.25);
      fitWhy = "需要一条长程回边闭合回路：终点在起点左侧 ≥25%W 或上方 ≥25%H（模块之间的小回箭头不算闭环；Round 46 起把 12% 提到 25%，否则声明了 T 轮迭代却没有回到上游的回边也能通过）";
    } else if (topoKind === "timeline") {
      const laneRows = new Set();
      for (const s of arrowSegs) {
        if (Math.abs(s.y2 - s.y1) <= 6 && Math.abs(s.x2 - s.x1) >= cw * 0.04) laneRows.add(Math.round(s.y1 / 36));
      }
      const phaseXs = new Set();
      for (const s of arrowSegs) {
        if (Math.abs(s.y2 - s.y1) <= 6) { phaseXs.add(Math.round(s.x1 / 48)); phaseXs.add(Math.round(s.x2 / 48)); }
      }
      fit = laneRows.size >= 2 && phaseXs.size >= 4;
      fitWhy = "时间轴原型需要 ≥2 条并行泳道（不同行的长水平箭头）与 ≥3 个时间相位（同一行里水平排列的事件/模块）";
    } else if (topoKind === "zoom-multiscale") {
      fit = lines.some((l) => /^zoom_callout\b/.test(l.trim()));
      fitWhy = "需要 ≥1 个 zoom_callout 局部放大呼出（源框 + 放大目标面板 + 两条发散连线）";
    } else if (topoKind === "subplot-grid") {
      const dataAtoms = lines.filter((l) => /^(bars|grouped_bars|curve|heatmap|table|boxplot|radar)\b/.test(l.trim())).length;
      const subLabels = textLines.filter((l) => /text="\([a-h]\)\s/.test(l)).length;
      fit = dataAtoms >= 2 || subLabels >= 2;
      fitWhy = "数据图需要 ≥2 个对齐的数据子图（bars/grouped_bars/curve/heatmap/table/boxplot/radar）或 (a)(b) 子图标签";
    }
    m.topologyFit = fit ? 1 : 0;
    if (!fit) warnings.push(`topologyFit=0: 声明拓扑原型 "${topoKind}" 但布局里看不到该原型的结构特征（${fitWhy}）；要么按原型重排布局，要么改选真正贴合机制的原型`);
  }

  // 7f-2) universal three-column template: 3 equal-row panels + numbered header badges above them
  //       + a full-width horizontal dashed divider below + a bottom band of >=3 unwired element types.
  let templateThreeCol = 0;
  const templateSamples = [];
  if (isGenerated && figureKind !== "data") {
    const rowPanels = panelsBox.filter((p) => p.w >= cw * 0.18 && p.h >= ch * 0.2);
    if (rowPanels.length === 3) {
      const [pa, pb, pc] = [...rowPanels].sort((p, q) => p.x - q.x);
      const sameRow = Math.abs(pa.y - pb.y) <= 8 && Math.abs(pb.y - pc.y) <= 8;
      const sameH = Math.max(pa.h, pb.h, pc.h) / Math.min(pa.h, pb.h, pc.h) <= 1.15;
      const span = pc.x + pc.w - pa.x;
      const rowOk = sameRow && sameH && span >= cw * 0.75;
      const topY = Math.min(pa.y, pb.y, pc.y);
      const badgeLines = lines.filter((l) => /^illustration\b/.test(l.trim()) && /kind=step_badge/.test(l) && /\bn=[123]\b/.test(l));
      const headerBadges = [1, 2, 3].every((n) => badgeLines.some((l) => {
        const t = l.trim();
        if (!new RegExp(`\\bn=${n}\\b`).test(t)) return false;
        const bx = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
        const by = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
        const size = Number((/\bsize=([\d.]+)/.exec(t) || [])[1] || 24);
        if (!Number.isFinite(bx) || !Number.isFinite(by)) return false;
        if (by + size > topY + 2) return false;
        return rowPanels.some((p) => bx >= p.x - 16 && bx <= p.x + p.w * 0.5);
      }));
      const bottom = Math.max(pa.y + pa.h, pb.y + pb.h, pc.y + pc.h);
      let divY = null;
      for (const s of segs) {
        if (!s.dash || Math.abs(s.y2 - s.y1) > 2) continue;
        if (s.y1 <= bottom + 4) continue;
        if (Math.abs(s.x2 - s.x1) < cw * 0.7) continue;
        divY = divY === null ? s.y1 : Math.min(divY, s.y1);
      }
      if (rowOk && headerBadges && divY !== null) {
        const bandTypes = new Set();
        const BAND_KINDS = new Set(["math", "tokens", "dot_row", "slab", "status_badge", "text", "chip_row", "box3d", "icon", "illustration", "heatmap", "asset", "bars", "curve", "table", "vec", "wave", "grouped_bars", "scatter"]);
        for (const l of lines) {
          const t = l.trim();
          const kind = (t.match(/^([a-z_0-9]+)\b/) || [])[1];
          if (!kind || !BAND_KINDS.has(kind)) continue;
          const bx = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
          const by = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
          if (!Number.isFinite(bx) || !Number.isFinite(by) || by <= divY + 2) continue;
          if (rowPanels.some((p) => bx >= p.x && bx <= p.x + p.w && by >= p.y && by <= p.y + p.h)) continue;
          const wired = segs.some((s) => {
            const inBand = (px, py) => py > divY;
            const inPanel = (px, py) => rowPanels.some((p) => px >= p.x - 4 && px <= p.x + p.w + 4 && py >= p.y - 4 && py <= p.y + p.h + 4);
            return (inBand(s.x1, s.y1) && inPanel(s.x2, s.y2)) || (inBand(s.x2, s.y2) && inPanel(s.x1, s.y1));
          });
          if (!wired) bandTypes.add(kind);
        }
        if (bandTypes.size >= 3) {
          templateThreeCol = 1;
          templateSamples.push(`3 个同排面板 + 顶栏 1/2/3 徽章 + y=${Math.round(divY)} 全宽虚线 + 底部 ${bandTypes.size} 类无连线杂项（${[...bandTypes].slice(0, 5).join("/")}）`);
        }
      }
    }
  }
  m.templateThreeCol = templateThreeCol;
  if (templateThreeCol > 0) warnings.push(`templateThreeCol=1: 命中「万能三栏」模板（${templateSamples[0]}）；禁止跨论文复用「1/2/3 顶栏三栏 + 水平虚线分割 + 底部杂项堆砌」；按论文机制改选拓扑原型（dual-line-dataflow / branch-converge / running-example / closed-loop / zoom-multiscale），把公式/图例挂到对应模块上，删掉底部小抄带`);

  // 7f-3) decorative dot rows: numbered 1..n sequences, or unlabelled rows floating outside any panel
  //       with no wire touching them (token/sequence rows inside a panel stay legal).
  let decorativeDotRow = 0;
  const dotRowSamples = [];
  for (const l of lines) {
    const t = l.trim();
    if (!/^dot_row\b/.test(t)) continue;
    const box = dotRowBox(t);
    if (!box) continue;
    const labels = (/labels="([^"]*)"/.exec(t) || [])[1] || "";
    const labs = labels.split(",").map((s) => s.trim()).filter(Boolean);
    const numericSeq = labs.length >= 3 && labs.every((s, i) => s === String(i + 1));
    const wired = nearSeg(box, 24);
    if (numericSeq || (!labs.length && !boxInsidePanel(box) && !wired)) {
      decorativeDotRow++;
      dotRowSamples.push(numericSeq ? `labels=1..${labs.length} 编号点阵` : "无标签且无连线的悬浮点阵");
    }
  }
  m.decorativeDotRow = decorativeDotRow;
  if (decorativeDotRow > 0) warnings.push(`decorativeDotRow=${decorativeDotRow}: 装饰性点阵（${dotRowSamples[0]}）；1..n 编号点阵与无标签悬浮点阵不承载论文信息，删掉或改成有语义的 token/序列行（带真实标签、放在对应模块内、被连线引用）`);

  // 7f-4) generic yellow 3D slab: default amber stack floating outside panels with no wire.
  const YELLOW_SLAB = /#fde68a|#fcd34d|#fbbf24|#f59e0b|#fde047|#facc15|#eab308/i;
  let genericSlab = 0;
  const slabSamples = [];
  for (const l of lines) {
    const t = l.trim();
    if (!/^slab\b/.test(t)) continue;
    const box = dslBox(t);
    if (!box) continue;
    const colors = (/colors="([^"]*)"/.exec(t) || [])[1] || "";
    if (!YELLOW_SLAB.test(colors)) continue;
    if (boxInsidePanel(box) || nearSeg(box, 24)) continue;
    genericSlab++;
    slabSamples.push(`slab @${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.w)}×${Math.round(box.h)}`);
  }
  m.genericSlab = genericSlab;
  if (genericSlab > 0) warnings.push(`genericSlab=${genericSlab}: 通用黄色 3D stack 悬浮在面板外且无连线（${slabSamples[0]}）；3D 块只用于论文里真实存在的张量/层堆叠，并放进对应模块、用连线接入数据流`);

  // 7f-5) capability badges: marketing/resource pills (single GPU / trainable / 15 tasks / end-to-end ...)
  const GENERIC_BADGE = /^(?:✓|💡|★|⚡|•)?\s*(?:(?:single|multi|one|two|three|\d+)\s*(?:gpu|cpu|gpus|cpus|task|tasks|dataset|datasets|hour|hours|min|minutes|sec|seconds|step|steps|layer|layers|block|blocks)|trainable|end[- ]to[- ]end|zero[- ]shot|extensible(?:\s+\w+)?|sandboxed(?:\s+\w+)?|hardware[- ]aligned|scalable|efficient|lightweight|plug[- ]and[- ]play|out[- ]of[- ]the[- ]box|real[- ]time|open[- ]source|sota|state[- ]of[- ]the[- ]art|training[- ]free|no training|parameter[- ]efficient)$/i;
  let genericBadge = 0;
  const badgeTextSamples = [];
  for (const l of lines) {
    const t = l.trim();
    if (!/^status_badge\b/.test(t)) continue;
    const txt = ((/text="([^"]*)"/.exec(t) || [])[1] || "").trim();
    if (GENERIC_BADGE.test(txt)) { genericBadge++; badgeTextSamples.push(txt); }
  }
  m.genericBadge = genericBadge;
  if (genericBadge > 0) warnings.push(`genericBadge=${genericBadge}: 通用能力/资源徽章（如 "${badgeTextSamples[0]}"）；status_badge 只标论文里的模块状态（frozen / trainable 参数、Ours、通过/失败），不要放 single GPU / 15 tasks / end-to-end 这类宣传胶囊`);

  // 7f-6) orphan formula strip: >=3 flat formulas stacked in the bottom band below the panels,
  //       outside any container and not wired to anything (a "method cheat sheet").
  let orphanFormula = 0;
  const orphanSamples = [];
  if (isGenerated && panelsBox.length) {
    for (const l of lines) {
      const t = l.trim();
      if (!/^math\b/.test(t)) continue;
      const expr = (/expr="([^"]*)"/.exec(t) || [])[1] || "";
      if (expr.length < 12 && !/=/.test(expr)) continue;
      const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
      const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      const size = Number((/\bsize=([\d.]+)/.exec(t) || [])[1] || 16);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (y <= panelBottom + 4) continue;
      if (inContainer(x, y)) continue;
      const box = { x, y: y - size, w: Math.max(48, expr.length * size * 0.5), h: size * 1.3 };
      if (nearSeg(box, 40)) continue;
      orphanFormula++;
      orphanSamples.push(expr.slice(0, 24));
    }
  }
  m.orphanFormula = orphanFormula;
  if (orphanFormula >= 3) warnings.push(`orphanFormula=${orphanFormula}: 底部平铺 ${orphanFormula} 条孤立公式（如 "${orphanSamples[0]}…"）像方法小抄；把每条公式挂到它描述的模块/连线上（放进对应面板、用箭头或括号指向），删掉与主流程无关的次要公式`);

  // 7g) round 31: Planner evidence checklist + provenance gates.
  //     Before writing a generated figure the Planner extracts the paper's key modules, concrete
  //     examples, paper numbers and illustrative values into the header:
  //       # evidence: modules=a|b|c; examples=x|y; numbers=1|2; illustrative=z; abbr=ABBR=expansion
  //     Items prefixed with ~ are declared as deliberately omitted. The gates require the
  //     declaration, verify every declared item is actually rendered, require numeric data atoms
  //     to state provenance (paper numbers vs illustrative), and flag panels drowning in
  //     unexplained all-caps abbreviations.
  const EVIDENCE_KEYS = ["modules", "examples", "numbers", "illustrative", "abbr"];
  const evM = /^#\s*evidence:\s*(.+)$/im.exec(raw);
  const ev = { modules: [], examples: [], numbers: [], illustrative: [], abbr: {} };
  if (evM) {
    for (const part of evM[1].split(";")) {
      const eq = part.indexOf("=");
      if (eq < 0) continue;
      const k = part.slice(0, eq).trim().toLowerCase();
      const v = part.slice(eq + 1).trim();
      if (!EVIDENCE_KEYS.includes(k) || !v) continue;
      if (k === "abbr") {
        for (const item of v.split("|")) {
          const i = item.indexOf("=");
          if (i > 0) ev.abbr[item.slice(0, i).trim()] = item.slice(i + 1).trim();
        }
      } else {
        ev[k] = v.split("|").map((s) => s.trim()).filter(Boolean);
      }
    }
  }
  const evDeclared = evM !== null;
  m.evidence = evDeclared ? { modules: ev.modules.length, examples: ev.examples.length, numbers: ev.numbers.length, illustrative: ev.illustrative.length, abbr: Object.keys(ev.abbr).length } : null;
  const evNorm = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[\s\-_·]/g, "");
  const figCorpus = [];
  for (const l of lines) for (const mm of l.matchAll(/"([^"]*)"/g)) figCorpus.push(mm[1]);
  const figText = figCorpus.join(" | ");
  const corpusNorm = evNorm(figText);
  const evMissing = (arr) => arr.filter((s) => !s.startsWith("~") && !corpusNorm.includes(evNorm(s)));
  if (isGenerated) {
    if (!evDeclared) warnings.push(`evidencePlan=missing: 生成图缺少证据清单声明；写 .sema 前先从 Abstract+Method 提取关键模块/具体示例/论文数值，在头部写 "# evidence: modules=a|b|c; examples=x|y; numbers=...; illustrative=...; abbr=ABBR=全称"`);
    else {
      if (ev.modules.length < 3) warnings.push(`evidencePlan=modules: 证据清单只声明了 ${ev.modules.length} 个关键模块（需 ≥3 个，来自论文 Method 的核心模块/子图；有意省略的模块用 ~ 前缀标注）`);
      if (ev.examples.length + ev.numbers.length + ev.illustrative.length < 1) warnings.push(`evidencePlan=examples: 证据清单缺少具体示例或数值（examples= / numbers= / illustrative= 至少 1 项；用论文里的真实示例、数据集、数值）`);
    }
    const missAll = [...evMissing(ev.modules), ...evMissing(ev.examples), ...evMissing(ev.numbers)];
    m.evidenceCoverage = evDeclared ? missAll.length : null;
    if (missAll.length) warnings.push(`evidenceCoverage=${missAll.length}: 证据清单声明的 ${missAll.length} 项没有出现在图中（${missAll.slice(0, 4).map((s) => `"${s.slice(0, 20)}"`).join("、")}）；要么把它画进图里，要么在声明前加 ~ 表示有意省略`);
    const missIll = evMissing(ev.illustrative);
    m.illustrativeUnlabeled = evDeclared ? missIll.length : null;
    if (ev.illustrative.length && missIll.length) warnings.push(`illustrativeUnlabeled=${missIll.length}: 声明的示意内容没有出现在图中（${missIll.slice(0, 3).map((s) => `"${s.slice(0, 20)}"`).join("、")}）；示意数值/示意矩阵必须在元数据层点名并与图中内容对应`);
    const numAtoms = lines.filter((l) => /^(bars|grouped_bars|table|heatmap|curve)\b/.test(l.trim()) && /(?:values|data|rows|items|series)=/.test(l)).length;
    m.numberProvenance = evDeclared ? (ev.numbers.length + ev.illustrative.length > 0 ? 1 : 0) : null;
    if (numAtoms > 0 && evDeclared && ev.numbers.length + ev.illustrative.length === 0) warnings.push(`numberProvenance=0: 图中有 ${numAtoms} 个数值数据图元（bars/heatmap/table/curve）但证据清单未声明 numbers= 或 illustrative=；数值必须来自论文正文（numbers=），示意值必须显式声明（illustrative=）`);
  }

  // 7g-1) unexplained abbreviation clusters: >=4 distinct all-caps abbreviations inside one
  //       container (panel/rect/zone/zoom target) or >=8 across the figure, none expanded in-figure
  //       and none declared with an in-figure expansion via `abbr=ABBR=full name`.
  const STD_ABBR = new Set(["AI","ML","LLM","VLM","VLA","GPU","CPU","API","MLP","VAE","GAN","CNN","RNN","RL","NLP","CV","HTML","DOM","CSS","URL","JSON","PDF","SVG","PNG","ID","KV","MoE","ViT","DoF","DPO","SFT","RLHF","FFN","LN","OCR","TTS","ASR","VQA","RGB","IoU","PSNR","SSIM","MSE","KL","SGD","LoRA","QLoRA","PPO","GRPO","MDP","TD","OK","OOD","IID","RAG","CoT","EMA","BN","ReLU","GELU","FP16","BF16","TPU","HBM","CUDA","GEMM","TopK","SOTA","2D","3D","CT","MRI","QA","KG","IR","PP","DP","SAC","DQN","A2C","GAE","Adam","AdamW","NCCL","PCIe","NVLink","SRAM","DRAM","SIMD","SpMM","SDDMM","SDD","DSD","BCSR","BCOO","CSR","CSC","COO","BSR","DIA","ELL","JIT","AOT","MLIR","TVM","XLA","PTX","SASS","SM","CTA","WMMA","TMA","DSM","IB","RDMA","TCP","UDP","HTTP","RPC","gRPC","SDK","CLI","UI","UX","IDE","OS","VM","DB","SQL","CSV","TSV","XML","YAML","TOML","AST","SSA","CFG","DFG","PDG","LLVM","GCC","JVM","WASM","AVX","NEON","ARM","X86","RISC","VLIW","FPGA","ASIC","NPU","IPU","SoC","PCB","NIC","SSD","HDD","RAM","ROM","L1","L2","L3","DDR","GDDR","PCI","USB","HDMI","VGA","LCD","OLED","LED","FPS","Hz","GHz","MHz","kHz","KB","MB","GB","TB","BERT","CLS","SEP","MASK","FAISS","BCE","VLB","GPT","CLIP","CLAP","SDXL","DINO","DPT","VL","GUI","PE","QK","SOP","PRD","PM","NLL","OR","ORPO","NAMI","LDM","DM","TTA","OXE","ELO","ODE","SDE","DDPM","DDIM","CFG","FSDP","DDP","TP","SP","EP","ZeRO","Muon","Lion","Adafactor","RMSNorm","LayerNorm","BatchNorm","GroupNorm","RoPE","ALiBi","GQA","MQA","MHA","FlashAttention","Triton","ROCm","HIP","OpenCL","Vulkan","Metal","cuBLAS","cuDNN","MPI","OpenMP","SIMT","MIMD","SISD","MISD","AMX","GPC","HBM2","HBM3","GDDR6","LPDDR5","NVMe","CXL","NoC","TLB","MMU","IOMMU","DMA","RoCE","InfiniBand","WiFi","5G","LTE","BLE","NFC","RFID","GPS","IMU","LiDAR","RGBD","RGB-D","SLAM","SfM","NeRF","3DGS","GS","SDF","TSDF","BEV","HD","SD","AD","ADAS","V2X","V2V","V2I","RTK","CAN","LIN","ROS","ROS2","DDS","MQTT","IoT","IIoT","Edge","Cloud","Fog","MEC","CDN","P2P","DHT","Paxos","Raft","PBFT","PoW","PoS","BFT","CRDT","OT","MVCC","ACID","BASE","CAP","SLA","SLO","SLI","QoS","QoE","RTT","RTO","MTU","MSS","ACK","NACK","SYN","FIN","RST","TTL","NAT","DHCP","DNS","ARP","ICMP","IGMP","BGP","OSPF","RIP","MPLS","VLAN","VPN","TLS","SSL","SSH","SFTP","HTTPS","QUIC","WebRTC","WebSocket","WS","WSS","CORS","CSRF","XSS","SQLi","RCE","DoS","DDoS","MITM","PKI","CA","JWT","OAuth","OIDC","SAML","SSO","MFA","2FA","TOTP","HOTP","FIDO","WebAuthn","RBAC","ABAC","ACL","MAC","DAC","LSM","SELinux","AppArmor","Seccomp","eBPF","BPF","XDP","DPDK","SR-IOV","VFIO","KVM","QEMU","Xen","Hyper-V","VMware","ESXi","Docker","OCI","CRI","CNI","CSI","K8s","Kubernetes","Helm","Istio","Envoy","Protobuf","Thrift","Avro","Parquet","ORC","Arrow","HDF5","Zarr","TFRecord","WebDataset","LMDB","LevelDB","RocksDB","Redis","Memcached","Kafka","Pulsar","RabbitMQ","ZeroMQ","NATS","etcd","ZooKeeper","Consul","Vault","Nomad","Terraform","Ansible","Puppet","Chef","SaltStack","Jenkins","GitLab","GitHub","CI","CD","DevOps","MLOps","LLMOps","DataOps","AIOps","SRE","MTTR","MTBF","RCA","Canary","A/B","AB","SEO","SEM","CRM","ERP","CMS","CDP","DMP","DSP","RTB","CPM","CPC","CPA","CTR","CVR","ROI","ROAS","LTV","ARPU","DAU","MAU","WAU","KPI","OKR","NPS","CSAT","CES","SUS","HEART","AARRR","RFM","CLV","CAC","ARPPU","GMV","SKU","SPU","UGC","PGC","OGC","AIGC","PUGC","MCN","KOL","KOC","DTC","B2B","B2C","B2B2C","C2C","C2B","O2O","OMO","S2B","S2C","G2B","G2C","B2G","C2G","P2B","PEFT","WKM","NSA","VGGT","LLaMA","LLaVA","Qwen","ReAct","SayCan","ColPali","Sora","Gemini","DiffuPac","KitNET","MegaBlocks","OpenHands","AudioLDM","MetaGPT"]);
  const abbrExpanded = (abbr) => {
    if (new RegExp(abbr + "\\s*[（(=:—–-]\\s*[A-Za-z]").test(figText)) return true;
    if (new RegExp("[A-Za-z]+\\s+[A-Za-z]+\\s*\\(\\s*" + abbr + "\\s*\\)").test(figText)) return true;
    if (ev.abbr[abbr] && corpusNorm.includes(evNorm(ev.abbr[abbr]))) return true;
    return false;
  };
  const abbrContainers = [];
  for (const l of lines) {
    const t = l.trim();
    if (/^(panel|rect|zone)\b/.test(t)) {
      const b = dslBox(t);
      if (b && b.w * b.h >= cw * ch * 0.02) abbrContainers.push(b);
    } else if (/^zoom_callout\b/.test(t)) {
      const x = Number((/\btx=(-?[\d.]+)/.exec(t) || [])[1]), y = Number((/\bty=(-?[\d.]+)/.exec(t) || [])[1]);
      const w = Number((/\btw=([\d.]+)/.exec(t) || [])[1]), h = Number((/\bth=([\d.]+)/.exec(t) || [])[1]);
      if ([x, y, w, h].every(Number.isFinite)) abbrContainers.push({ x, y, w, h });
    }
  }
  const abbrTextLines = [];
  for (const l of lines) {
    const t = l.trim();
    const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
    const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const vals = [];
    for (const mm of t.matchAll(/(?:text|label|title|labels|categories|series|items|cols|rows|xlabels|ylabels|expr)="([^"]*)"/g)) vals.push(mm[1]);
    if (vals.length) abbrTextLines.push({ x, y, vals });
  }
  const unexplainedIn = (box) => {
    const set = new Set();
    for (const { x, y, vals } of abbrTextLines) {
      if (box && (x < box.x - 4 || x > box.x + box.w + 4 || y < box.y - 4 || y > box.y + box.h + 4)) continue;
      for (const v of vals) for (const mm of v.matchAll(/\b[A-Z]{2,6}\b/g)) {
        const a = mm[0];
        if (!STD_ABBR.has(a) && !abbrExpanded(a)) set.add(a);
      }
    }
    return set;
  };
  let abbrUnexplained = 0;
  const abbrSamples = [];
  if (isGenerated) {
    for (const box of abbrContainers) {
      const set = unexplainedIn(box);
      if (set.size >= 4) { abbrUnexplained = Math.max(abbrUnexplained, set.size); abbrSamples.push([...set].slice(0, 6).join("/")); }
    }
    const allAbbr = unexplainedIn(null);
    if (allAbbr.size >= 8) { abbrUnexplained = Math.max(abbrUnexplained, allAbbr.size); abbrSamples.push([...allAbbr].slice(0, 6).join("/")); }
  }
  m.abbrUnexplained = abbrUnexplained;
  if (abbrUnexplained > 0) warnings.push(`abbrUnexplained=${abbrUnexplained}: 同一面板内出现 ${abbrUnexplained} 个未展开的全大写缩写（${abbrSamples[0]}）；在图中给出全称（如 "BCSR (Block Compressed Sparse Row)"）或在 # evidence 头部用 abbr=ABBR=全称 声明且全称出现在图中`);

  // 7h) round 32: template-adjacent layout blind spots — unwired data/results panels and
  //     disconnected panel rows. The Round 30 templateThreeCol gate only catches the exact
  //     "3 same-row panels + header badges + full-width dashed divider + bottom miscellany band";
  //     the cross-paper pattern that slipped through is "top row of 1..n numbered cards + a
  //     bottom results/dataset panel with no wire to the flow" and "two rows of cards with no
  //     wire between them". Both are structural: a data atom (bars/grouped_bars/table/heatmap/
  //     curve) inside a container that no wire crosses, and >=2 rows of panels with no wire
  //     spanning rows.
  m.unwiredDataPanel = 0;
  m.disconnectedRows = 0;
  if (isGenerated && figureKind !== "data") {
    const r32Containers = [];
    for (const l of lines) {
      const t = l.trim();
      if (/^(panel|rect|zone)\b/.test(t)) {
        const b = dslBox(t);
        if (b && b.w * b.h >= cw * ch * 0.02 && b.w * b.h < cw * ch * 0.8) r32Containers.push({ ...b, kind: t.split(/\s+/)[0] });
      } else if (/^zoom_callout\b/.test(t)) {
        const x = Number((/\btx=(-?[\d.]+)/.exec(t) || [])[1]), y = Number((/\bty=(-?[\d.]+)/.exec(t) || [])[1]);
        const w = Number((/\btw=([\d.]+)/.exec(t) || [])[1]), h = Number((/\bth=([\d.]+)/.exec(t) || [])[1]);
        if ([x, y, w, h].every(Number.isFinite)) r32Containers.push({ x, y, w, h, kind: "zoom" });
      }
    }
    const r32Wires = segs.map((s) => ({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 }));
    for (const l of lines) {
      const t = l.trim();
      if (!/^zoom_callout\b/.test(t)) continue;
      const sx = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]), sy = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      const sw = Number((/\bw=([\d.]+)/.exec(t) || [])[1]), sh = Number((/\bh=([\d.]+)/.exec(t) || [])[1]);
      const tx = Number((/\btx=(-?[\d.]+)/.exec(t) || [])[1]), ty = Number((/\bty=(-?[\d.]+)/.exec(t) || [])[1]);
      const tw = Number((/\btw=([\d.]+)/.exec(t) || [])[1]), th = Number((/\bth=([\d.]+)/.exec(t) || [])[1]);
      if ([sx, sy, sw, sh, tx, ty, tw, th].every(Number.isFinite)) r32Wires.push({ x1: sx + sw / 2, y1: sy + sh / 2, x2: tx + tw / 2, y2: ty + th / 2 });
    }
    const r32DataAtoms = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^(bars|grouped_bars|table|heatmap|curve)\b/.test(t)) continue;
      const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]), y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) r32DataAtoms.push({ kind: t.split(/\s+/)[0], x, y });
    }
    const inBox32 = (b, x, y, pad = 4) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
    const wireCrosses = (b) => r32Wires.some((s) => {
      let anyIn = false, anyOut = false;
      for (let i = 0; i <= 32; i++) {
        const px = s.x1 + ((s.x2 - s.x1) * i) / 32, py = s.y1 + ((s.y2 - s.y1) * i) / 32;
        if (inBox32(b, px, py, 6)) anyIn = true; else anyOut = true;
      }
      return anyIn && anyOut;
    });
    let unwiredDataPanel = 0;
    const unwiredSamples = [];
    for (const c of r32Containers) {
      if (c.kind === "zoom") continue;
      const atoms = r32DataAtoms.filter((a) => inBox32(c, a.x, a.y));
      if (!atoms.length) continue;
      if (wireCrosses(c)) continue;
      unwiredDataPanel++;
      unwiredSamples.push(`${c.kind} @${Math.round(c.x)},${Math.round(c.y)} ${Math.round(c.w)}×${Math.round(c.h)}（${[...new Set(atoms.map((a) => a.kind))].join("/")}）`);
    }
    m.unwiredDataPanel = unwiredDataPanel;
    if (unwiredDataPanel > 0) warnings.push(`unwiredDataPanel=${unwiredDataPanel}: 含数据图元的面板/分区与主流程没有任何连线/箭头相连（${unwiredSamples[0]}）——悬浮结果看板；把结果面板接入主流程（用箭头/连线指向它，或放进被连线的主面板），或删掉与论文方法无关的结果图表`);

    const nested32 = (p) => r32Containers.some((q) => q !== p && p.x >= q.x - 4 && p.y >= q.y - 4 && p.x + p.w <= q.x + q.w + 4 && p.y + p.h <= q.y + q.h + 4);
    const top32 = r32Containers.filter((p) => p.kind !== "zoom" && !nested32(p));
    const rows32 = [];
    for (const p of top32) {
      const r = rows32.find((q) => Math.abs(q.y - p.y) <= 8 && Math.max(q.h, p.h) / Math.min(q.h, p.h) <= 1.15);
      if (r) r.items.push(p); else rows32.push({ y: p.y, h: p.h, items: [p] });
    }
    const bigRows32 = rows32.filter((r) => r.items.length >= 2);
    if (bigRows32.length >= 2) {
      const rowOf32 = (p) => bigRows32.findIndex((r) => r.items.includes(p));
      let crossRow = 0;
      for (const s of r32Wires) {
        const hitRows = new Set();
        for (let i = 0; i <= 40; i++) {
          const px = s.x1 + ((s.x2 - s.x1) * i) / 40, py = s.y1 + ((s.y2 - s.y1) * i) / 40;
          for (const p of r32Containers) if (inBox32(p, px, py, 6)) { const ri = rowOf32(p); if (ri >= 0) hitRows.add(ri); }
        }
        if (hitRows.size >= 2) crossRow++;
      }
      if (crossRow === 0) {
        m.disconnectedRows = 1;
        warnings.push(`disconnectedRows=1: 图被分成 ${bigRows32.length} 行互不相连的面板（${bigRows32.map((r) => `${r.items.length} 个 @y=${Math.round(r.y)}`).join(" / ")}），行与行之间没有任何连线/箭头；把两行用数据流箭头接起来（或合并成一条数据流），不要做「顶栏卡片 + 底栏卡片」的拼盘`);
      }
    }
  }

  // 7i) round 33: formula overload — generated method figures should express mechanisms through
  //     module composition, connections and hierarchical nesting (nested blocks, residual/skip
  //     paths, zoom callouts), not formula walls. Two signals:
  //       formulaWall: >=4 math atoms stacked vertically (same x +-24px, consecutive gap <=44px)
  //       formulaOverload: >6 math atoms AND more formulas than connectors (line + path + zoom_callout)
  //     Round 34: module composition is the top-conference convention for architecture / pipeline
  //     figures only — the formula gates are scoped to those types (data / comparison /
  //     running-example / concept figures follow their own conventions, see 7j).
  m.formulaWall = 0;
  m.formulaOverload = 0;
  const FIGURE_TYPES = ["architecture", "pipeline", "data", "comparison", "running-example", "concept"];
  const ftM = /^#\s*figure-type:\s*([a-z-]+)/im.exec(raw);
  const figType = ftM ? ftM[1].toLowerCase() : "";
  m.figureType = figType || "none";
  const formulaScope = !figType || figType === "architecture" || figType === "pipeline";
  m.formulaScope = formulaScope ? 1 : 0;
  if (isGenerated && figureKind !== "data" && formulaScope) {
    const mathAtoms = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^math\b/.test(t)) continue;
      const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]);
      const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) mathAtoms.push({ x, y });
    }
    const sortedMath = [...mathAtoms].sort((a, b) => a.y - b.y);
    let wall = 0;
    for (let i = 0; i < sortedMath.length; i++) {
      let n = 1, lastY = sortedMath[i].y;
      for (let j = i + 1; j < sortedMath.length; j++) {
        if (Math.abs(sortedMath[j].x - sortedMath[i].x) <= 24 && sortedMath[j].y - lastY <= 44 && sortedMath[j].y > lastY) { n++; lastY = sortedMath[j].y; }
      }
      wall = Math.max(wall, n);
    }
    m.formulaWall = wall >= 4 ? wall : 0;
    if (wall >= 4) warnings.push(`formulaWall=${wall}: 同一列竖排 ${wall} 条公式（公式墙）；架构/机制图应靠模块组合、连接（残差/跳连/回边）与层级嵌套（外层块包含内层块、zoom_callout 展开）表达机制，公式只保留 1–2 条核心公式并挂在对应模块内`);
    const connectors = lines.filter((l) => /^(line|path|zoom_callout)\b/.test(l.trim())).length;
    if (mathAtoms.length > 6 && mathAtoms.length > connectors) {
      m.formulaOverload = mathAtoms.length;
      warnings.push(`formulaOverload=${mathAtoms.length}: 公式 ${mathAtoms.length} 条 > 连线 ${connectors} 条（line/path/zoom_callout）；公式比连接还多说明在用公式堆砌代替模块组合——把推导/并行形式删掉，改用嵌套模块 + 连接（残差/跳连/门控路径）+ zoom_callout 表达，只留 1–2 条核心公式`);
    }
  }

  // 7j) round 34: figure-type-aware style profiles. Round 33's "module composition first" is the
  //     top-conference convention for architecture / pipeline figures, NOT a universal template:
  //       architecture    nested blocks + residual/skip/back edges + zoom callouts (Gated DeltaNet Fig 1)
  //       pipeline        >=3 stage containers connected by data-flow arrows (dual track / closed loop)
  //       data            aligned subplot grid + real numbers (no flow arrows)
  //       comparison      aligned comparison columns / rows / taxonomy / quadrant
  //       running-example one concrete example threaded through >=2 stages (>=18%H apart)
  //       concept         visual metaphor (illustration/asset/3D) + concrete example
  //     Every generated figure declares its type in the header (`# figure-type: <type>`); the gate
  //     checks the declared type is visible in the layout and flags data/comparison/concept figures
  //     that were forced into the nested-module + zoom architecture style.
  m.figureTypeFit = null;
  m.styleTypeMismatch = 0;
  if (isGenerated) {
    if (!ftM) warnings.push(`figureTypePlan=missing: 生成图缺少图类型声明；写 .sema 前先在头部注释写 "# figure-type: <类型>"（architecture 架构/机制图 / pipeline 系统流水线图 / data 数据实验图 / comparison 对比分类图 / running-example 运行示例图 / concept 概念图），再按该类型的顶会惯例选风格`);
    else if (!FIGURE_TYPES.includes(figType)) warnings.push(`figureTypePlan=${figType}: 未知图类型；可选 architecture / pipeline / data / comparison / running-example / concept`);
    else {
      const ftContainers = [];
      for (const l of lines) {
        const t = l.trim();
        if (!/^(panel|rect|zone)\b/.test(t)) continue;
        const b = dslBox(t);
        if (b && b.w * b.h >= cw * ch * 0.02) ftContainers.push(b);
      }
      const nestedFt = ftContainers.filter((p) => ftContainers.some((q) => q !== p && p.x >= q.x - 4 && p.y >= q.y - 4 && p.x + p.w <= q.x + q.w + 4 && p.y + p.h <= q.y + q.h + 4));
      const connFt = lines.filter((l) => /^(line|path|zoom_callout|edge)\b/.test(l.trim())).length;
      const zoomFt = lines.filter((l) => /^zoom_callout\b/.test(l.trim())).length;
      const dataFt = lines.filter((l) => /^(bars|grouped_bars|table|heatmap|curve|scatter|boxplot|radar)\b/.test(l.trim())).length;
      const subFt = textLines.filter((l) => /text="\([a-h]\)\s/.test(l)).length;
      const illusFt = lines.filter((l) => /^(illustration|asset|box3d|slab)\b/.test(l.trim())).length;
      const exVals = [];
      for (const l of lines) {
        const t = l.trim();
        const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
        if (!Number.isFinite(y)) continue;
        for (const mm of t.matchAll(/(?:text|items|expr|labels|xlabels|ylabels|values)="([^"]*)"/g)) {
          for (const v of mm[1].split(/[,;|]/).map((s) => s.trim().replace(/^["']|["']$/g, ""))) {
            if (v.length >= 3 && !/^[\d.\s-]+$/.test(v)) exVals.push({ v: v.toLowerCase(), y });
          }
        }
      }
      const exBy = {};
      for (const { v, y } of exVals) (exBy[v] = exBy[v] || []).push(y);
      const exSpan = Object.values(exBy).some((ys) => Math.max(...ys) - Math.min(...ys) >= ch * 0.18);
      const rowAligned = ftContainers.some((p, i) => ftContainers.some((q, j) => j > i && Math.abs(p.y - q.y) <= 8));
      const colAligned = ftContainers.some((p, i) => ftContainers.some((q, j) => j > i && Math.abs(p.x - q.x) <= 8));
      let fit = true, why = "";
      if (figType === "architecture") {
        fit = nestedFt.length >= 1 && connFt >= 2;
        why = "架构/机制图需要 ≥1 个嵌套容器（外层块包含内层子模块）+ ≥2 条连接（残差/跳连/回边/zoom_callout）";
      } else if (figType === "pipeline") {
        fit = ftContainers.length >= 3 && connFt >= 2;
        why = "系统/流水线图需要 ≥3 个阶段容器 + ≥2 条阶段间连接";
      } else if (figType === "data") {
        fit = dataFt >= 2 || subFt >= 2;
        why = "数据/实验图需要 ≥2 个数据子图（bars/grouped_bars/table/heatmap/curve/scatter/boxplot/radar）或 ≥2 个 (a)(b) 子图标签";
      } else if (figType === "comparison") {
        fit = rowAligned || colAligned;
        why = "对比/分类图需要 ≥2 个对齐比较的容器（同一行 y ±8 或同一列 x ±8）";
      } else if (figType === "running-example") {
        fit = exSpan;
        why = "运行示例图需要同一具体示例值贯穿 ≥2 个阶段（相距 ≥18%H）";
      } else if (figType === "concept") {
        fit = illusFt >= 1 && textLines.length >= 1;
        why = "概念/teaser 图需要 ≥1 个视觉隐喻产物（illustration/asset/box3d/slab）+ 示例文字";
      }
      m.figureTypeFit = fit ? 1 : 0;
      if (!fit) warnings.push(`figureTypeFit=0: 声明图类型 "${figType}" 但布局里看不到该类型的结构特征（${why}）；要么按该类型惯例重排，要么改声明真正贴合的类型`);
      if (["data", "comparison", "concept"].includes(figType) && nestedFt.length >= 2 && zoomFt >= 1) {
        m.styleTypeMismatch = 1;
        warnings.push(`styleTypeMismatch=1: 声明图类型 "${figType}" 却套用了架构图的嵌套模块 + zoom_callout 风格（${nestedFt.length} 个嵌套容器 + ${zoomFt} 个 zoom_callout）；模块组合/嵌套/zoom 是 architecture / pipeline 类主图的惯例，${figType} 类图应按自己的顶会惯例（data：对齐子图网格 + 真实数值；comparison：对齐比较/分类树/象限；concept：视觉隐喻 + 示例）`);
      }
    }
  }

  // 7k) round 35: hollow model modules, floating panels and unlabeled matrices. Three structural
  //     signals the Round 34 blind review exposed:
  //       hollowModule    a composite neural-network block (Transformer / Encoder / Decoder /
  //                       Latent Transformer / LLM / Actor / Critic / Planner / Memory ...) drawn as
  //                       a single text box with no internal architecture (no nested sub-module
  //                       container and no illustration/data atom inside) — the user's ask: draw the
  //                       internal module architecture (self-attention / cross-attention / MLP /
  //                       positional encoding / residual / conv stem) instead of one label block
  //       floatingPanel   a top-level container (>=2% canvas) that no wire (line/path/zoom_callout)
  //                       touches — a panel floating beside the data flow
  //       unlabeledMatrix a large matrix illustration (size >= 80) with no row/column labels
  //                       (text at its left edge or below it) — a decorative 3x3/4x4 grid
  m.hollowModule = 0;
  m.floatingPanel = 0;
  m.unlabeledMatrix = 0;
  if (isGenerated) {
    const k35Containers = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^(panel|rect|zone)\b/.test(t)) continue;
      const b = dslBox(t);
      if (b) k35Containers.push({ ...b, kind: t.split(/\s+/)[0], label: attrOf(t, "label") || attrOf(t, "title") || "" });
    }
    const k35Texts = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^text\b/.test(t)) continue;
      const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]), y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) k35Texts.push({ x, y, text: attrOf(t, "text") || "" });
    }
    const k35Structs = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^(illustration|asset|box3d|slab|tokens|chip_row|matrix|heatmap|vec|graph|op|circle|dot_row|bars|grouped_bars|curve|scatter|boxplot|radar|table|code|wave|edge|poly|ellipse|timeline)\b/.test(t)) continue;
      const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]), y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) k35Structs.push({ kind: t.split(/\s+/)[0], x, y });
    }
    const inK35 = (b, x, y, pad = 4) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
    const strictK35 = (p, q) => p !== q && p.x >= q.x - 4 && p.y >= q.y - 4 && p.x + p.w <= q.x + q.w + 4 && p.y + p.h <= q.y + q.h + 4;
    const MODEL_KW = /(transformer|encoder|decoder|backbone|network|model|llm|gpt|bert|mamba|perceiver|resnet|u-?net|autoencoder|vae|diffusion|denois|actor|critic|planner|memory|retriever|reranker)/i;
    const NON_ARCH = /(gradient|loss|objective|update|optimiz|backup|reward|sampling|format|rule|tokenizer|embedding|head|router|expert)/i;
    const hollow = [];
    for (const c of k35Containers) {
      if ((c.w * c.h) / (cw * ch) < 0.012) continue;
      const children = k35Containers.filter((q) => strictK35(q, c));
      const innerTexts = k35Texts.filter((t) => inK35(c, t.x, t.y, 2) && !children.some((q) => inK35(q, t.x, t.y, 2)));
      const title = c.label || (innerTexts.length ? [...innerTexts].sort((a, b) => a.y - b.y)[0].text : "");
      if (!MODEL_KW.test(title) || NON_ARCH.test(title)) continue;
      const nested = children.filter((q) => (q.w * q.h) / (cw * ch) >= 0.003);
      const structs = k35Structs.filter((s) => inK35(c, s.x, s.y, 2));
      if (nested.length === 0 && structs.length === 0) hollow.push(`${title} @${Math.round(c.x)},${Math.round(c.y)} ${Math.round(c.w)}×${Math.round(c.h)}`);
    }
    m.hollowModule = hollow.length;
    if (hollow.length) warnings.push(`hollowModule=${hollow.length}: 神经网络模型模块只有文字块、没有内部架构（${hollow.slice(0, 3).join("；")}）——模型块（Transformer / Encoder / Decoder / Latent Transformer / LLM / Actor / Critic 等）要画出内部子模块（self-attention / cross-attention / MLP / 位置编码 / 残差 / 卷积 stem 等嵌套 rect 或 illustration），不要用一个标签框代替架构`);
    const k35Wires = segs.map((s) => ({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 }));
    for (const l of lines) {
      const t = l.trim();
      if (!/^zoom_callout\b/.test(t)) continue;
      const sx = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]), sy = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      const sw = Number((/\bw=([\d.]+)/.exec(t) || [])[1]), sh = Number((/\bh=([\d.]+)/.exec(t) || [])[1]);
      const tx = Number((/\btx=(-?[\d.]+)/.exec(t) || [])[1]), ty = Number((/\bty=(-?[\d.]+)/.exec(t) || [])[1]);
      const tw = Number((/\btw=([\d.]+)/.exec(t) || [])[1]), th = Number((/\bth=([\d.]+)/.exec(t) || [])[1]);
      if ([sx, sy, sw, sh, tx, ty, tw, th].every(Number.isFinite)) k35Wires.push({ x1: sx + sw / 2, y1: sy + sh / 2, x2: tx + tw / 2, y2: ty + th / 2 });
    }
    const wireTouchesK35 = (b) => k35Wires.some((s) => {
      for (let i = 0; i <= 32; i++) {
        const px = s.x1 + ((s.x2 - s.x1) * i) / 32, py = s.y1 + ((s.y2 - s.y1) * i) / 32;
        if (inK35(b, px, py, 6)) return true;
      }
      return false;
    });
    const topK35 = k35Containers.filter((c) => (c.w * c.h) / (cw * ch) >= 0.02 && !k35Containers.some((q) => strictK35(c, q)));
    const floating = topK35.filter((c) => !wireTouchesK35(c));
    m.floatingPanel = floating.length;
    if (floating.length) warnings.push(`floatingPanel=${floating.length}: 顶层面板与主流程没有任何连线/箭头相连（${floating.slice(0, 3).map((c) => `${c.kind} @${Math.round(c.x)},${Math.round(c.y)} ${Math.round(c.w)}×${Math.round(c.h)}`).join("；")}）——悬浮面板；用箭头把它接入数据流（或从主流程指向它），或合并进被连线的主面板`);
    let unlabeled = 0;
    const umSamples = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^illustration\b/.test(t) || !/\bkind=matrix\b/.test(t)) continue;
      const size = Number((/\bsize=([\d.]+)/.exec(t) || [])[1] || 0);
      if (size < 80) continue;
      const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1]), y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const hasAxis = k35Texts.some((tx) => (tx.x >= x - 96 && tx.x <= x + 4 && tx.y >= y - 8 && tx.y <= y + size + 8) || (tx.x >= x - 8 && tx.x <= x + size + 8 && tx.y >= y + size - 4 && tx.y <= y + size + 28));
      if (!hasAxis) { unlabeled++; umSamples.push(`matrix @${Math.round(x)},${Math.round(y)} size=${size}`); }
    }
    m.unlabeledMatrix = unlabeled;
    if (unlabeled) warnings.push(`unlabeledMatrix=${unlabeled}: 大矩阵插图（size ≥ 80）没有行/列标签（${umSamples[0]}）——无标签的 3×3/4×4 矩阵是装饰；在矩阵左侧/下方加行名与列名（如 18 / wrong），或换成承载机制信息的图元`);
  }

  // Pixel-share approximation: painter's algorithm over fills on a coarse grid.
  const G = 120;
  const bgHex = (/bg=(#[0-9a-fA-F]{6})/.exec(first) || [])[1] || "#ffffff";
  const grid = new Array(G * G).fill(bgHex);
  for (const l of lines) {
    const t = l.trim();
    if (!/^(rect|panel|zone)\b/.test(t)) continue;
    const x = Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1] || 0);
    const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1] || 0);
    const w = Number((/\bw=([\d.]+)/.exec(t) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(t) || [])[1] || 0);
    const fill = fillOf(t);
    if (!fill || !/^#[0-9a-fA-F]{6}$/.test(fill) || !(w > 0 && h > 0)) continue;
    const x0 = Math.max(0, Math.floor(x / cw * G)), x1 = Math.min(G, Math.ceil((x + w) / cw * G));
    const y0 = Math.max(0, Math.floor(y / ch * G)), y1 = Math.min(G, Math.ceil((y + h) / ch * G));
    for (let gy = y0; gy < y1; gy++) for (let gx = x0; gx < x1; gx++) grid[gy * G + gx] = fill;
  }
  let pastelCells = 0, satCells = 0, whiteCells = 0;
  for (const c of grid) {
    const rgb = hex2rgb(c), lum = lumOf(rgb), ch2 = chromaOf(rgb);
    if (lum > 0.955 && ch2 < 0.06) { whiteCells++; continue; }
    if (lum >= 0.86 && ch2 <= 0.36 && ch2 > 0.06) pastelCells++;
    if (ch2 >= 0.35 && lum <= 0.82) satCells++;
  }
  m.pastelArea = Number((pastelCells / (G * G)).toFixed(2));
  m.satArea = Number((satCells / (G * G)).toFixed(3));
  m.whiteArea = Number((whiteCells / (G * G)).toFixed(2));
  if (m.pastelArea > 0.45) warnings.push(`pastelArea=${m.pastelArea}: 粉彩面积超过 45%（顶会原图中位 0.14）；粉彩是底不是满屏面板，留白与白底应占一半`);
  if (m.satArea > 0.1) warnings.push(`satArea=${m.satArea}: 高饱和面积超过 10%（顶会原图均值 0.06）；高饱和只给数据标记与焦点`);

  // 7f) round 13 paper-figure checks: no in-figure title/subtitle/venue badge, flat panels,
  //     no icon tiles, larger text, real artifacts and real data labels.
  const textSizes = textLines.map((l) => Number((/\bsize=([\d.]+)/.exec(l) || [])[1] || 0)).filter((v) => v > 0).sort((a, b) => a - b);
  const medSize = textSizes.length ? textSizes[Math.floor(textSizes.length / 2)] : 12;
  let figureTitle = 0, subtitle = 0, venueBadge = 0;
  for (const l of textLines) {
    const t = l.trim();
    const sz = Number((/\bsize=([\d.]+)/.exec(t) || [])[1] || 0);
    const y = Number((/\by=(-?[\d.]+)/.exec(t) || [])[1] || 0);
    const txt = (/text="([^"]*)"/.exec(t) || [])[1] || "";
    if (y >= ch * 0.14) continue;
    if (sz >= medSize * 1.6 && txt.length >= 6) figureTitle++;
    else if (sz >= medSize * 0.95 && sz < medSize * 1.6 && txt.length > 18) subtitle++;
    if (/(NeurIPS|CVPR|ICCV|ECCV|ICML|ICLR|ACL|EMNLP|NAACL|AAAI|IJCAI|KDD|SIGIR|arXiv|20\d\d)/i.test(txt)) venueBadge++;
  }
  m.figureTitle = figureTitle;
  m.subtitle = subtitle;
  m.venueBadge = venueBadge;
  if (figureTitle > 0) warnings.push(`figureTitle=${figureTitle}: 图内大标题是幻灯片/海报味；顶会图的标题在论文 caption 里，图内只留面板标题（≤1.3× 正文）`);
  if (subtitle > 0) warnings.push(`subtitle=${subtitle}: 图内副标题/说明句是幻灯片味；删掉副标题，把信息交给图形与面板标题`);
  if (venueBadge > 0) warnings.push(`venueBadge=${venueBadge}: 图内会议/年份/元信息徽章是海报味；顶会图不写 venue 徽章`);

  const panelShadow = panelLines.filter((l) => /shadow=/.test(l) && !/shadow=(0|none)\b/.test(l)).length;
  m.panelShadow = panelShadow;
  if (panelShadow > 0) warnings.push(`panelShadow=${panelShadow}: 面板带阴影是卡片 UI 味；面板用平涂浅底（panel style=paper 或 shadow=0），阴影只给 1–2 个锚点`);
  const panelRxs = panelLines.map((l) => Number((/\brx=([\d.]+)/.exec(l) || [])[1] || 0));
  const panelRxUniform = panelRxs.length >= 2 && panelRxs.every((v) => v === panelRxs[0]) && panelRxs[0] >= 12;
  m.panelRxUniform = panelRxUniform ? 1 : 0;
  if (panelRxUniform) warnings.push(`panelRxUniform=1: 所有面板统一 rx=${panelRxs[0]} 是 UI 卡片模板；面板用直角/小圆角（rx≤8）或 panel style=paper`);

  const iconTiles = lines.filter((l) => /^icon\b/.test(l.trim()) && /style=(duotone|filled)/.test(l)).length;
  m.iconTiles = iconTiles;
  if (iconTiles > 0) warnings.push(`iconTiles=${iconTiles}: 圆角方形图标贴片像 App 图标；改用 style=line 纯线图标或 illustration 手绘插图`);

  const genericRe = /(Dataset\s*\d|Baseline\s*[A-D]\b|Method\s*[A-D]\b|Model\s*[A-D]\b|\bD[123]\b|\bd[123]\b|\bA\/B\/C\b)/;
  let genericLabels = 0;
  for (const l of lines) {
    const t = l.trim();
    const vals = [];
    for (const m of t.matchAll(/(?:text|labels|categories|series|items|cols|rows|title)="([^"]*)"/g)) vals.push(m[1]);
    if (vals.some((v) => genericRe.test(v))) genericLabels++;
  }
  m.genericLabels = genericLabels;
  if (genericLabels > 0) warnings.push(`genericLabels=${genericLabels}: 出现 Dataset 1/2/3、Baseline A/B/C、d1/d2/d3 等占位标签；改用论文真实数据集名/数值/示例`);

  const medPctW = Number((100 * medSize / cw).toFixed(2));
  m.textScale = medPctW;
  // Generated Method Figures declare `canvas figure=method|data`; they hold to the higher 1.5%W floor.
  const minTextScale = /figure=(method|data)/.test(first) ? 1.5 : 1.4;
  m.minTextScale = minTextScale;
  if (medPctW < minTextScale) warnings.push(`textScale=${medPctW}%W: 中位字号小于 ${minTextScale}%W（顶会原图均值 1.87%W）；放大字号、减少小字，用图形而不是小字表达机制`);

  const mediaKinds = new Set(["photo_frame", "render_grid", "chart", "matrix", "point_cloud", "waveform", "quadrant", "radial", "stack_cards", "pcap_stack", "packet_dots", "code_window", "doc_stack", "molecule", "ui_window"]);
  let mediaArtifacts = 0;
  for (const l of lines) {
    const t = l.trim();
    if (/^(asset|code|table|heatmap|bars|grouped_bars|curve|scatter|boxplot|radar)\b/.test(t)) mediaArtifacts++;
    else if (/^illustration\b/.test(t)) {
      const k = (/kind=([a-z_]+)/.exec(t) || [])[1];
      if (mediaKinds.has(k)) mediaArtifacts++;
    }
  }
  m.mediaArtifacts = mediaArtifacts;
  if (mediaArtifacts < 2) warnings.push(`mediaArtifacts=${mediaArtifacts}: 真实产物（照片/渲染/代码/表格/数据图/矩阵/点云/波形）少于 2 类；顶会图 58% 含照片/渲染/截图，用真实产物替代抽象方框`);

  // 7g) round 13b: script leaks, pseudo-LaTeX in text, disclaimer annotations, aspect ratio, equal panels
  const allTextVals = [];
  for (const l of lines) {
    const t = l.trim();
    for (const mm of t.matchAll(/(?:text|label|title|labels|categories|series|items|cols|rows)="([^"]*)"/g)) allTextVals.push(mm[1]);
  }
  const nativeCode = allTextVals.filter((v) => /\[native code\]|function\s+\w*\s*\(/.test(v)).length;
  m.nativeCode = nativeCode;
  if (nativeCode > 0) warnings.push(`nativeCode=${nativeCode}: 图内出现 [native code] / function 片段（脚本变量冲突泄漏）；这是必须修掉的渲染硬伤`);
  const pseudoMath = allTextVals.filter((v) => /_\{|\^\{|\\[a-zA-Z]{2,}|[A-Za-z]_[A-Za-z0-9]/.test(v)).length;
  m.pseudoMath = pseudoMath;
  if (pseudoMath > 0) warnings.push(`pseudoMath=${pseudoMath}: 文本里出现 LaTeX/下划线伪公式（如 R_{seen}、a_{i,k}、d_ff）；改用 math 原子渲染斜体变量与正规下标`);
  const disclaimers = allTextVals.filter((v) => /示意|非真实|illustrative|schematic|not real|placeholder|for illustration/i.test(v)).length;
  m.disclaimers = disclaimers;
  if (disclaimers > 0) warnings.push(`disclaimers=${disclaimers}: 图内出现「示意/非真实/illustrative」等免责批注；说明句移到 caption，图内只留模块名、关键符号与核心流向`);
  const aspect = Number((cw / ch).toFixed(2));
  m.aspectRatio = aspect;
  if (aspect > 2.4) warnings.push(`aspectRatio=${aspect}: 画布过于扁长（>2.4）；控制在 1.3–2.3（或上下双行），保证缩到论文排版尺寸时最小字号仍可读`);
  const panelWs = panelLines.map((l) => Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0)).filter((v) => v > 0);
  const equalPanels = panelWs.length >= 2 && panelWs.every((v) => Math.abs(v - panelWs[0]) <= 1);
  m.equalPanels = equalPanels ? 1 : 0;
  if (equalPanels && figureKind !== "data") warnings.push(`equalPanels=1: ${panelWs.length} 个面板等宽；按内容分配宽度（核心模块 ≥40%W，其余收窄），避免等宽卡片阵列`);

  // 7h) round 14: Method Figure, not a technical poster.
  //     (1) method figures carry data flow + core innovation only: no code blocks, result tables,
  //         hyper-parameter tables or loss curves (those live in Table 1 / Experimental Setup / Appendix).
  //         Data figures opt out with `canvas figure=data` (equal-width subplot grids are correct there).
  let codeBlocks = 0, resultTables = 0, lossCurves = 0;
  for (const l of lines) {
    const t = l.trim();
    if (/^code\b/.test(t)) codeBlocks++;
    else if (/^illustration\b/.test(t) && /kind=code_window\b/.test(t)) codeBlocks++;
    else if (/^table\b/.test(t)) resultTables++;
    else if (/^curve\b/.test(t)) lossCurves++;
  }
  m.codeBlocks = codeBlocks;
  m.resultTables = resultTables;
  m.lossCurves = lossCurves;
  if (codeBlocks > 0) warnings.push(`codeBlocks=${codeBlocks}: 图里放 *.py 代码块是技术博客味；代码属于 Appendix/Listing，把空间还给核心计算模块`);
  if (figureKind !== "data") {
    if (resultTables > 0) warnings.push(`resultTables=${resultTables}: 主图里放结果表/超参表是实验看板味；这些属于 Table 1 / Experimental Setup，主图只讲方法与数据流`);
    if (lossCurves > 0) warnings.push(`lossCurves=${lossCurves}: 主图里放 Loss 曲线是实验看板味；训练曲线属于实验章节，主图只讲方法与数据流`);
  }

  //     (2) de-cartoonize: no robot/book/landscape photo/browser window/cylinder db illustrations;
  //         use minimal line icons, geometric nodes, tensor cubes or real data thumbnails.
  const CARTOON_KINDS = new Set(["photo_frame", "code_window", "pcap_stack"]);
  let cartoonIcons = 0;
  for (const l of lines) {
    const t = l.trim();
    if (/^illustration\b/.test(t)) {
      const k = (/kind=([a-z_]+)/.exec(t) || [])[1] || "robot";
      if (CARTOON_KINDS.has(k)) cartoonIcons++;
    }
  }
  m.cartoonIcons = cartoonIcons;
  if (cartoonIcons > 0) warnings.push(`cartoonIcons=${cartoonIcons}: photo_frame / code_window / pcap_stack 这类伪造截图或照片框偏 UI 味；改用线描插图（robot / document / flask / gear …）或真实数据图元`);

  //     (3) large coloured background panels for zoning: keep panel fill area ≤ 35% of the canvas,
  //         let whitespace + alignment guides + data-flow arrows carry the structure.
  let panelAreaPx = 0;
  for (const l of panelLines) {
    const w = Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0);
    const h = Number((/\bh=([\d.]+)/.exec(l) || [])[1] || 0);
    panelAreaPx += w * h;
  }
  m.panelArea = Number((panelAreaPx / Math.max(1, cw * ch)).toFixed(2));
  if (m.panelArea > 0.35) warnings.push(`panelArea=${m.panelArea}: 面板底色铺了 ${Math.round(m.panelArea * 100)}% 画布（>35%）；顶会主图靠留白、对齐基准线与数据流箭头分区，不是靠大面积色块背景板`);

  //     (4) overflow: a text/box whose centre sits inside a panel but whose box runs past the panel edge.
  const boxes = [];
  for (const l of lines) {
    const t = l.trim();
    const type = t.split(" ")[0];
    const dotLike = type === "dot" || type === "circle";
    const x = Number((dotLike ? /\bcx=(-?[\d.]+)/ : /\bx=(-?[\d.]+)/).exec(t)?.[1]);
    const y = Number((dotLike ? /\bcy=(-?[\d.]+)/ : /\by=(-?[\d.]+)/).exec(t)?.[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    let w = Number((/\bw=([\d.]+)/.exec(t) || [])[1]);
    let h = Number((/\bh=([\d.]+)/.exec(t) || [])[1]);
    if (type === "text" || type === "math") {
      const sz = Number((/\bsize=([\d.]+)/.exec(t) || [])[1] || 14);
      const txt = (/text="([^"]*)"/.exec(t) || [])[1] || (/expr="([^"]*)"/.exec(t) || [])[1] || "";
      const plain = txt.replace(/\{[^}]*\}/g, "").replace(/\\[a-zA-Z]+/g, "x");
      w = Math.max(8, plain.length * sz * 0.56);
      h = sz * 1.2;
      if (/align=(middle|center)/.test(t)) boxes.push({ type, x: x - w / 2, y: y - h * 0.8, w, h, line: t });
      else if (/align=(end|right)/.test(t)) boxes.push({ type, x: x - w, y: y - h * 0.8, w, h, line: t });
      else boxes.push({ type, x, y: y - h * 0.8, w, h, line: t });
      continue;
    } else if (type === "illustration" || type === "icon") {
      const s = Number((/\bsize=([\d.]+)/.exec(t) || [])[1] || (type === "icon" ? 22 : 96));
      w = w || s; h = h || s;
    } else if (type === "circle" || type === "dot") {
      const r = Number((/\br=([\d.]+)/.exec(t) || [])[1] || 6);
      w = w || r * 2; h = h || r * 2;
      boxes.push({ type, x: x - w / 2, y: y - h / 2, w, h, line: t });
      continue;
    } else if (type === "heatmap") {
      // The colorbar ramp and its tick labels are drawn inside the atom, to the right of the grid.
      if (/colorbar=(1|true|yes)/.test(t)) w += 8 + Number((/\bcolorbar_w=([\d.]+)/.exec(t) || [])[1] || 8) + 34;
    } else if (type === "chip_row" || type === "tokens") {
      // w is the width of one chip; the row spans n chips plus n-1 gaps.
      const items = ((/items="([^"]*)"/.exec(t) || /labels="([^"]*)"/.exec(t) || [])[1] || "").split(",").filter((v) => v.trim()).length;
      const gap = Number((/\bgap=([\d.]+)/.exec(t) || [])[1] || 6);
      if (items > 1 && w > 0) w = items * w + (items - 1) * gap;
    } else if (type === "dot_row") {
      const n = Number((/\bn=([\d.]+)/.exec(t) || [])[1] || 5);
      const gap = Number((/\bgap=([\d.]+)/.exec(t) || [])[1] || 14);
      const r = Number((/\br=([\d.]+)/.exec(t) || [])[1] || 5);
      if (n > 1) { w = (n - 1) * gap + 2 * r; h = h || 2 * r; }
      boxes.push({ type, x: x - r, y: y - r, w, h, line: t });
      continue;
    }
    if (!(w > 0 && h > 0)) continue;
    boxes.push({ type, x, y, w, h, line: t });
  }
  const panelBoxes = panelLines.map((l) => ({
    x: Number((/\bx=(-?[\d.]+)/.exec(l) || [])[1] || 0),
    y: Number((/\by=(-?[\d.]+)/.exec(l) || [])[1] || 0),
    w: Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0),
    h: Number((/\bh=([\d.]+)/.exec(l) || [])[1] || 0),
  })).filter((b) => b.w > 0 && b.h > 0);
  let overflow = 0;
  const overflowSamples = [];
  for (const b of boxes) {
    if (b.type === "panel" || b.type === "zone" || b.type === "rect") continue;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    for (const p of panelBoxes) {
      if (cx < p.x || cx > p.x + p.w || cy < p.y || cy > p.y + p.h) continue;
      const over = Math.max(p.x - b.x, b.y + b.h - (p.y + p.h), b.x + b.w - (p.x + p.w), p.y - b.y);
      if (over > 3) { overflow++; overflowSamples.push(b.line.slice(0, 40)); }
      break;
    }
  }
  m.overflow = overflow;
  if (overflow > 0) warnings.push(`overflow=${overflow}: ${overflow} 个元素冲出所在面板边界（如 "${overflowSamples[0]}…"）；面板内边距 ≥12px，标题/胶囊/表格不得压边或溢出`);

  //     (4b) panel slack: a panel whose content stops well short of its right/bottom edge reads as an
  //          unfinished layout (a big dead whitespace block). The content bbox is measured from the
  //          elements whose centre sits inside the panel; connectors and full-panel backdrops are
  //          ignored. Fix by filling the panel (wider chart / second column) or narrowing the panel.
  let panelSlack = 0;
  const panelSlackSamples = [];
  for (const p of panelBoxes) {
    if (p.w < 200 || p.h < 120) continue;
    let maxR = -Infinity, maxB = -Infinity, n = 0;
    for (const b of boxes) {
      if (b.type === "panel" || b.type === "zone") continue;
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      if (cx < p.x || cx > p.x + p.w || cy < p.y || cy > p.y + p.h) continue;
      if (b.w >= p.w * 0.9 && b.h >= p.h * 0.9) continue;
      n++;
      maxR = Math.max(maxR, b.x + b.w);
      maxB = Math.max(maxB, b.y + b.h);
    }
    if (n < 2) continue;
    const slackR = (p.x + p.w - maxR) / p.w;
    const slackB = (p.y + p.h - maxB) / p.h;
    if (slackR > 0.18 || slackB > 0.18) {
      panelSlack++;
      panelSlackSamples.push(`panel@${p.x},${p.y} 右侧空 ${Math.round(Math.max(0, slackR) * 100)}% / 底部空 ${Math.round(Math.max(0, slackB) * 100)}%`);
    }
  }
  m.panelSlack = panelSlack;
  if (panelSlack > 0) warnings.push(`panelSlack=${panelSlack}: ${panelSlack} 个面板内留白失衡（如 ${panelSlackSamples[0]}）；把内容铺满面板或收窄面板，避免大块无效留白`);

  //     (4c) internal hole: a wide empty band *between* two content clusters inside one container
  //          (panel or zone) reads as a layout accident — e.g. a mechanism strip whose legend ends
  //          at 60% and whose formula floats at 85%. Leading/trailing slack is panelSlack's job.
  const zoneBoxes = lines.filter((l) => /^zone\b/.test(l.trim())).map((l) => ({
    x: Number((/\bx=(-?[\d.]+)/.exec(l) || [])[1] || 0),
    y: Number((/\by=(-?[\d.]+)/.exec(l) || [])[1] || 0),
    w: Number((/\bw=([\d.]+)/.exec(l) || [])[1] || 0),
    h: Number((/\bh=([\d.]+)/.exec(l) || [])[1] || 0),
  })).filter((b) => b.w > 0 && b.h > 0);
  let emptyGap = 0;
  const emptyGapSamples = [];
  for (const c of panelBoxes.concat(zoneBoxes)) {
    if (c.w < 240) continue;
    const iv = [];
    for (const b of boxes) {
      if (b.type === "panel" || b.type === "zone") continue;
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      if (cx < c.x || cx > c.x + c.w || cy < c.y || cy > c.y + c.h) continue;
      if (b.w >= c.w * 0.9 && b.h >= c.h * 0.9) continue;
      iv.push([b.x, b.x + b.w]);
    }
    if (iv.length < 2) continue;
    iv.sort((a, b) => a[0] - b[0]);
    let cur = iv[0][1], worst = 0, at = 0;
    for (let i = 1; i < iv.length; i++) {
      if (iv[i][0] > cur) { const g = iv[i][0] - cur; if (g > worst) { worst = g; at = cur; } }
      cur = Math.max(cur, iv[i][1]);
    }
    if (worst > c.w * 0.12) {
      emptyGap++;
      emptyGapSamples.push(`容器@${c.x},${c.y} 在 x≈${Math.round(at)} 处有 ${Math.round(worst)}px 空洞（${Math.round((100 * worst) / c.w)}% 宽）`);
    }
  }
  m.emptyGap = emptyGap;
  if (emptyGap > 0) warnings.push(`emptyGap=${emptyGap}: ${emptyGap} 个容器内部出现大块空洞（如 ${emptyGapSamples[0]}）；把内容重新分布铺满容器，别让图例与公式各据一端`);

  //     (4d) core-module visual weighting (round 23): a staged architecture figure has one core
  //          innovation stage. When every stage header has the same size and ink colour and every
  //          stage panel the same treatment, the figure reads flat — no visual anchor, and the
  //          supporting stages compete with the contribution. Emphasis = a larger header
  //          (>= 1.15x), an accent-coloured header, or a stroked core panel among unstroked ones.
  //          Left accent bars are no longer a valid signal (round 25: noWebCardAccent bans them).
  if (figureKind !== "data" && panelLines.length >= 2) {
    const boldTexts = textLines.map((l) => {
      const t = l.trim();
      return {
        x: Number((/\bx=(-?[\d.]+)/.exec(t) || [])[1] || 0),
        y: Number((/\by=(-?[\d.]+)/.exec(t) || [])[1] || 0),
        size: Number((/\bsize=([\d.]+)/.exec(t) || [])[1] || 0),
        weight: (/weight=(700|800|900|bold)/.test(t) ? 700 : Number((/\bweight=([\d.]+)/.exec(t) || [])[1] || 400)),
        color: (/color=(#[0-9a-fA-F]{6})/.exec(t) || [])[1] || "",
        text: (/text="([^"]*)"/.exec(t) || [])[1] || "",
      };
    }).filter((r) => r.weight >= 700 && r.size >= 16 && r.text.length >= 3);
    // Stage containers: panels plus tinted/stroked rects that hold a stage (>= 3% of the canvas).
    const stageBoxes = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^(panel|rect)\b/.test(t)) continue;
      const x = numOf(t, "x", NaN), y = numOf(t, "y", NaN), w = numOf(t, "w", 0), h = numOf(t, "h", 0);
      if (!Number.isFinite(x) || !Number.isFinite(y) || w * h < cw * ch * 0.03) continue;
      const fill = (/\bfill=(#[0-9a-fA-F]{3,6})/.exec(t) || [])[1] || "";
      if (/^rect\b/.test(t) && NEAR_WHITE(fill) && !/stroke=(#[0-9a-fA-F]{3,6})/.test(t)) continue;
      stageBoxes.push({ x, y, w, h });
    }
    // One header per stage: the topmost bold text at the stage's top-left corner (inside the box or
    // just above it, as in stage headers that sit outside the panel).
    const headers = [];
    for (const c of stageBoxes) {
      const cand = boldTexts.filter((r) => r.x >= c.x - 8 && r.x <= c.x + Math.min(150, c.w * 0.55) && r.y >= c.y - 44 && r.y <= c.y + 68);
      if (cand.length) headers.push(cand.sort((a, b) => a.y - b.y || a.x - b.x)[0]);
    }
    if (headers.length >= 2) {
      const sizes = new Set(headers.map((r) => r.size));
      const colors = new Set(headers.map((r) => r.color));
      const strokedPanel = panelLines.some((l) => {
        const t = l.trim();
        const sw = Number((/\bsw=([\d.]+)/.exec(t) || [])[1] || 0);
        return /stroke=(#[0-9a-fA-F]{3,6})/.test(t) && sw >= 1.0;
      });
      const weighted = sizes.size > 1 || colors.size > 1 || strokedPanel;
      m.coreWeight = weighted ? 1 : 0;
      m.stageHeaders = headers.length;
      if (!weighted) warnings.push(`coreWeight=0: ${headers.length} 个阶段标题同字号（${[...sizes][0]}px）同墨色、面板同一处理，缺主次层次；把核心创新阶段标题放大 ≥1.15× 或改强调色，其余阶段降级（不要用单侧粗色条，见 noWebCardAccent）`);
    }
  }

  //     (5) duplicate content: the same short chip_row (verdict/status chips) repeated in two places,
  //         the same formula (math expr) shown twice, or a table whose numeric cells repeat a chart's values.
  //         Long chip_rows (token sequences) are One-Example-Through-All and stay exempt.
  const chipSeen = new Map();
  const mathSeen = new Map();
  const chartNums = [];
  const tableNums = [];
  let dupChips = 0, dupMath = 0, dupTable = 0;
  for (const l of lines) {
    const t = l.trim();
    if (/^chip_row\b/.test(t)) {
      const items = (/items="([^"]*)"/.exec(t) || [])[1] || "";
      if (items && items.split(",").length <= 4) { if (chipSeen.has(items)) dupChips++; else chipSeen.set(items, 1); }
    } else if (/^math\b/.test(t)) {
      const expr = ((/expr="([^"]*)"/.exec(t) || [])[1] || "").trim();
      if (expr.length >= 8 && /[A-Za-z]/.test(expr) && /[\\^_=]/.test(expr)) {
        if (mathSeen.has(expr)) dupMath++; else mathSeen.set(expr, 1);
      }
    } else if (/^(bars|grouped_bars|curve)\b/.test(t)) {
      const raw = (((/values="([^"]*)"/.exec(t) || [])[1] || "") + ";" + ((/series="([^"]*)"/.exec(t) || [])[1] || "")).replace(/#[0-9a-fA-F]{3,8}/g, "");
      const nums = raw.match(/-?\d+(?:\.\d+)?/g) || [];
      if (nums.length) chartNums.push(nums);
    } else if (/^table\b/.test(t)) {
      const rows = (/rows="([^"]*)"/.exec(t) || [])[1] || "";
      const cells = rows.split(";").flatMap((r) => r.split("|")).map((c) => c.trim())
        .filter((c) => /^-?\d+(?:\.\d+)?%?$/.test(c)).map((c) => c.replace(/%$/, ""));
      if (cells.length >= 3) tableNums.push(cells);
    }
  }
  for (const cells of tableNums) {
    for (const nums of chartNums) {
      if (cells.filter((c) => nums.includes(c)).length / cells.length >= 0.6) { dupTable++; break; }
    }
  }
  const dupContent = dupChips + dupMath + dupTable;
  m.dupContent = dupContent;
  m.dupChips = dupChips;
  m.dupMath = dupMath;
  m.dupTable = dupTable;
  if (dupContent > 0) {
    const parts = [];
    if (dupChips) parts.push(`chip_row 标签重复 ${dupChips} 处`);
    if (dupMath) parts.push(`公式重复 ${dupMath} 处`);
    if (dupTable) parts.push(`表格数值与图表重复 ${dupTable} 处`);
    warnings.push(`dupContent=${dupContent}: ${parts.join("、")}；每块信息只出现一次——图例只放一处、同一公式不写两遍、表格改为聚合/排名/差值而不是逐格复制图表数值`);
  }

  //     (5b) internal label fit: labels drawn inside composite atoms (grouped_bars group labels,
  //          heatmap axis labels, table cells, horizontal bars category labels) must fit their slot.
  //          geometry/qa_gate only see DSL text/math, so collisions inside atoms used to go unseen.
  let labelFit = 0;
  const labelFitSamples = [];
  for (const l of lines) {
    const t = l.trim();
    if (/^grouped_bars\b/.test(t)) {
      const w = numOf(t, "w", 320), ls = numOf(t, "label_size", 9.5);
      const groups = (attrOf(t, "groups") || "").split(",").map((g) => g.trim()).filter(Boolean);
      const left = Math.max(30, numOf(t, "left", 34)) + (attrOf(t, "ylabel") ? ls + 8 : 0);
      const slot = (w - left - 12) / Math.max(1, groups.length);
      for (const g of groups) if (textWidth(g, ls) > slot * 1.02) { labelFit++; labelFitSamples.push(`grouped_bars 组标签 "${g}" ${Math.round(textWidth(g, ls))}px > 槽宽 ${Math.round(slot)}px`); break; }
    } else if (/^heatmap\b/.test(t)) {
      const w = numOf(t, "w", 200), cols = Math.max(1, Math.round(numOf(t, "cols", 6))), ls = numOf(t, "label_size", 9.5);
      const xl = (attrOf(t, "xlabels") || attrOf(t, "labels") || "").split(",").map((g) => g.trim()).filter(Boolean);
      const cw = w / cols;
      for (const g of xl) if (textWidth(g, ls) > cw * 1.02) { labelFit++; labelFitSamples.push(`heatmap 列标签 "${g}" ${Math.round(textWidth(g, ls))}px > 列宽 ${Math.round(cw)}px`); break; }
    } else if (/^table\b/.test(t)) {
      const w = numOf(t, "w", 300), sz = numOf(t, "size", 11), pad = numOf(t, "pad", 6);
      const cols = (attrOf(t, "cols") || attrOf(t, "columns") || "").split(",").map((g) => g.trim()).filter(Boolean);
      const rows = (attrOf(t, "rows") || attrOf(t, "data") || "").split(";").map((r) => r.trim()).filter(Boolean).map((r) => r.split("|").map((c) => c.trim()));
      const ncol = Math.max(cols.length, ...rows.map((r) => r.length), 1);
      const cw = w / ncol - pad * 2;
      const cells = cols.concat(rows.flat());
      for (const c of cells) if (c && textWidth(c, sz) > cw + 0.5) { labelFit++; labelFitSamples.push(`table 单元格 "${c}" ${Math.round(textWidth(c, sz))}px > 列宽 ${Math.round(cw)}px`); break; }
    } else if (/^(chip_row|tokens)\b/.test(t)) {
      const w = numOf(t, "w", 44), sz = numOf(t, "size", 11);
      const items = (attrOf(t, "items") || attrOf(t, "labels") || "").split(",").map((g) => g.trim()).filter(Boolean);
      for (const g of items) if (textWidth(g, sz) > w + 0.5) { labelFit++; labelFitSamples.push(`${t.split(" ")[0]} 芯片文字 "${g}" ${Math.round(textWidth(g, sz))}px > 芯片宽 ${w}px`); break; }
    } else if (/^bars\b/.test(t) && /dir=h\b/.test(t)) {
      const lw = numOf(t, "label_w", 46), ls = numOf(t, "label_size", 9.5);
      const labs = (attrOf(t, "labels") || "").split(",").map((g) => g.trim()).filter(Boolean);
      for (const g of labs) if (textWidth(g, ls) > lw + 0.5) { labelFit++; labelFitSamples.push(`bars 类别标签 "${g}" ${Math.round(textWidth(g, ls))}px > label_w ${lw}px`); break; }
    }
  }
  m.labelFit = labelFit;
  if (labelFit > 0) warnings.push(`labelFit=${labelFit}: 内部图元标签超出槽宽（如 ${labelFitSamples[0]}）；缩小 label_size、加宽面板或缩短标签，避免标签相互压盖`);

  //     (5c) chip padding & container symmetry (round 24): a chip whose text nearly touches its
  //          border reads cramped even when it does not overflow; a chip row that hugs one side of
  //          its card reads accidental. paddingX = (w - maxTextWidth)/2 must be >= max(0.25*size,
  //          6px); a chip row that is alone on its line inside a panel/rect/zone must sit with
  //          |leftMargin - rightMargin| <= 4px. Rows that share their line with a label (label +
  //          value rows) are aligned to that label column, so symmetry is not judged there.
  let chipPadding = 0, chipSymmetry = 0;
  const chipPadSamples = [], chipSymSamples = [];
  const chipContainers = [];
  for (const l of lines) {
    const t = l.trim();
    if (!/^(panel|rect|zone)\b/.test(t)) continue;
    const x = numOf(t, "x", NaN), y = numOf(t, "y", NaN), w = numOf(t, "w", 0), h = numOf(t, "h", 0);
    if (Number.isFinite(x) && Number.isFinite(y) && w > 0 && h > 0) chipContainers.push({ x, y, w, h });
  }
  const lineMates = [];
  for (const l of lines) {
    const t = l.trim();
    if (!/^(text|math|rect|illustration|icon|op|badge|chip_row|tokens|dot_row|slab|box3d|vec)\b/.test(t)) continue;
    const x = numOf(t, "x", NaN), y = numOf(t, "y", NaN);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const sz = numOf(t, "size", 0);
    const isText = /^(text|math)\b/.test(t);
    const h = numOf(t, "h", 0) || (sz ? sz * 1.2 : 0);
    let mw = numOf(t, "w", 0);
    let x0 = x;
    if (isText) {
      const txt = (/text="([^"]*)"/.exec(t) || [])[1] || (/expr="([^"]*)"/.exec(t) || [])[1] || "";
      const plain = txt.replace(/\{[^}]*\}/g, "").replace(/\\[a-zA-Z]+/g, "x");
      mw = Math.max(8, plain.length * sz * 0.56);
      if (/align=(middle|center)/.test(t)) x0 = x - mw / 2;
      else if (/align=(end|right)/.test(t)) x0 = x - mw;
    }
    if (h > 0) lineMates.push({ x: x0, y: isText ? y - sz * 0.8 : y, w: mw, h: isText ? sz : h, line: t });
  }
  for (const l of lines) {
    const t = l.trim();
    if (!/^(chip_row|tokens)\b/.test(t)) continue;
    const w = numOf(t, "w", 44), gap = numOf(t, "gap", 6), size = numOf(t, "size", 11);
    const items = (attrOf(t, "items") || attrOf(t, "labels") || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!items.length) continue;
    const maxW = Math.max(...items.map((s) => textWidth(s, size)));
    const pad = (w - maxW) / 2;
    const need = Math.max(0.25 * size, 6);
    if (pad < need - 0.01) {
      chipPadding++;
      chipPadSamples.push(`"${items[0]}" 芯片 w=${w} 字号 ${size} 内边距 ${pad.toFixed(1)}px < ${need.toFixed(1)}px`);
    }
    const x = numOf(t, "x", NaN), y = numOf(t, "y", NaN), h = numOf(t, "h", 22);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const total = items.length * w + (items.length - 1) * gap;
    let best = null;
    for (const c of chipContainers) {
      if (x < c.x - 0.5 || x + total > c.x + c.w + 0.5 || y < c.y - 0.5 || y + h > c.y + c.h + 0.5) continue;
      if (!best || c.w * c.h < best.w * best.h) best = c;
    }
    if (!best) continue;
    const alone = !lineMates.some((m) => m.line !== t && m.y < y + h && m.y + m.h > y && m.x >= best.x - 0.5 && m.x <= best.x + best.w + 0.5
      && !(m.x <= x + 0.5 && m.x + m.w >= x + total - 0.5 && m.y <= y + 0.5 && m.y + m.h >= y + h - 0.5));
    if (!alone) continue;
    // Only rows that define their container's content span are judged: a short row in a tall panel
    // or a row beside a sidebar column is aligned to its own column, not centred in the container.
    let minL = Infinity, maxR = -Infinity;
    for (const m of lineMates) {
      if (m.line === t) continue;
      if (m.x < best.x - 0.5 || m.x > best.x + best.w + 0.5) continue;
      if (m.y < best.y - 0.5 || m.y > best.y + best.h + 0.5) continue;
      if (m.x <= best.x + 0.5 && m.x + m.w >= best.x + best.w - 0.5 && m.y <= best.y + 0.5 && m.y + m.h >= best.y + best.h - 0.5) continue;
      minL = Math.min(minL, m.x);
      maxR = Math.max(maxR, m.x + m.w);
    }
    if (!(x <= minL + 4 && x + total >= maxR - 4)) continue;
    const left = x - best.x, right = best.x + best.w - (x + total);
    if (Math.abs(left - right) > 4) {
      chipSymmetry++;
      chipSymSamples.push(`"${items[0]}" 胶囊行在容器@${best.x},${best.y} 内左右边距 ${Math.round(left)}/${Math.round(right)}px`);
    }
  }
  m.chipPadding = chipPadding;
  m.chipSymmetry = chipSymmetry;
  if (chipPadding > 0) warnings.push(`chipPadding=${chipPadding}: ${chipPadding} 组胶囊文字贴边（如 ${chipPadSamples[0]}）；芯片宽 ≥ 最长文字 + 2×max(0.25×字号, 6px)，或缩小字号/缩短标签`);
  if (chipSymmetry > 0) warnings.push(`chipSymmetry=${chipSymmetry}: ${chipSymmetry} 组胶囊行在父容器内左右边距不对称（如 ${chipSymSamples[0]}）；把胶囊行居中或调整容器宽度，让 |左边距−右边距| ≤ 4px`);

  //     (6) tight symbols: relation operators in math/text without surrounding spaces.
  const BS = String.fromCharCode(92);
  const REL = ["geq", "leq", "Rightarrow", "rightarrow", "to", "approx", "neq", "times", "pm"].map((c) => BS + c).concat(["≥", "≤", "⇒", "→", "≈", "≠"]);
  let tightSymbols = 0;
  for (const l of lines) {
    const t = l.trim();
    if (!/^(math|text)\b/.test(t)) continue;
    const v = (/expr="([^"]*)"/.exec(t) || [])[1] || (/text="([^"]*)"/.exec(t) || [])[1] || "";
    const tight = REL.some((r) => {
      let i = v.indexOf(r);
      while (i >= 0) {
        let before = i > 0 ? v[i - 1] : " ";
        if (before === BS) before = i > 1 ? v[i - 2] : " ";
        let after = i + r.length < v.length ? v[i + r.length] : " ";
        if (after === BS) after = i + r.length + 1 < v.length ? v[i + r.length + 1] : " ";
        if (before !== " " && before !== BS) return true;
        if (after !== " " && after !== BS) return true;
        i = v.indexOf(r, i + 1);
      }
      return false;
    });
    if (tight) tightSymbols++;
  }
  m.tightSymbols = tightSymbols;
  if (tightSymbols > 0) warnings.push(`tightSymbols=${tightSymbols}: 关系符号（≥ ≤ ⇒ → =）两侧缺空格，公式读起来挤；写成 "r_t \\geq \\tau \\Rightarrow accept"`);

  // ---------- SVG-level checks (colour / ink / typography) ----------
  // Standalone runs on a .sema compile a temporary SVG so the SVG-level checks still run.
  let svgFile = svgPath && fs.existsSync(svgPath) ? svgPath : null;
  let cleanupSvg = null;
  let svgError = null;
  if (!svgFile && /\.(sema|semagram)$/i.test(file)) {
    try {
      const compiled = compileTempSvg(file);
      svgFile = compiled.svg;
      cleanupSvg = compiled.cleanup || null;
      svgError = compiled.error || null;
    } catch (e) {
      svgError = e.message;
    }
  }
  m.svgChecks = Boolean(svgFile);
  if (!svgFile) {
    if (svgError) warnings.push(`svgChecks=skipped: ${svgError}`);
  } else {
    try {
      const svg = fs.readFileSync(svgFile, "utf8");
      const W = Number((/width="([\d.]+)"/.exec(svg) || [])[1] || cw);
      const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map((x) => ({ a: x[1], t: x[2] }));
      const mathLeak = texts.filter((x) => x.t.includes("\\")).length;
      m.mathLeak = mathLeak;
      if (mathLeak > 0) warnings.push(`mathLeak=${mathLeak}: 编译后的 SVG 里出现字面反斜杠（\\argmax、\\, 等未识别的 LaTeX 命令）；改用引擎支持的 math 命令或修正写法`);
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
      const med = sizes.length ? sizes[sizes.length >> 1] : 12;
      m.medianTextPctW = Number((100 * med / W).toFixed(2));
      // Internal primitive text (chart ticks/values, heatmap axis labels, table cells, tensor
      // labels, chips) is emitted without data-prim="text" and outside math/illustration/icon
      // groups. Its median size is the figure's secondary type scale; generated figures hold it
      // to 1.0%W (same floor as double-column body text).
      const internalSizes = [];
      const stack = [];
      for (const mm of svg.matchAll(/<(\/?)(g|text)\b([^>]*)>/g)) {
        const closing = mm[1] === "/", tag = mm[2], attrs = mm[3];
        if (tag === "g") {
          if (closing) stack.pop();
          else stack.push((/data-prim="([^"]+)"/.exec(attrs) || [])[1] || "");
        } else if (!closing) {
          if (stack.some((p) => p === "math" || p === "illustration" || p === "icon")) continue;
          if (/data-prim="text"/.test(attrs)) continue;
          const sz = Number((/font-size="([\d.]+)"/.exec(attrs) || [])[1]);
          if (Number.isFinite(sz) && sz > 0) internalSizes.push(sz);
        }
      }
      internalSizes.sort((a, b) => a - b);
      if (internalSizes.length) {
        const imed = internalSizes[internalSizes.length >> 1];
        m.internalTextScale = Number((100 * imed / W).toFixed(2));
        m.internalTextCount = internalSizes.length;
        if (figureKind && /figure=/.test(first) && m.internalTextScale < 1.0) {
          warnings.push(`internalTextScale=${m.internalTextScale}%W: 内部图元文字（刻度/标签/表格/张量标签）中位字号 ${imed}px 小于 1.0%W；放大 label_size/size，或减少同屏小字`);
        }
      }
      // Single-column figures (760–900px) need 1.15%W; double-column figures (1100–1400px) 1.0%W.
      const medianThreshold = W <= 900 ? 1.15 : W >= 1100 ? 1.0 : 1.15 - 0.15 * (W - 900) / 200;
      m.medianTextThreshold = Number(medianThreshold.toFixed(2));
      const gray = texts.filter((x) => {
        const f = (/fill="(#[0-9a-fA-F]{6})"/.exec(x.a) || [])[1];
        if (!f || GRAY_EXEMPT.has(f.toLowerCase()) || NEAR_WHITE(f)) return false;
        const c = hex2rgb(f);
        return lumOf(c) > 0.32 && chromaOf(c) < 0.16;
      });
      m.grayTextPct = Math.round(100 * gray.length / Math.max(1, texts.length));
      if (m.medianTextPctW < medianThreshold) warnings.push(`type=1: 中位字号仅 ${m.medianTextPctW}% 画布宽（阈值 ${m.medianTextThreshold}%，单栏 1.15% / 双栏 1.0%；顶会原图约 1.8–2.4%）；减少同屏元素或放大字号，别用 12px 塞满`);
      if (m.grayTextPct > 18) warnings.push(`grayText=${m.grayTextPct}%: 正文偏灰；正文用墨色 #111827/#1f2937，灰色只给次要注释`);

      // Icon glyphs are drawn inside translate+scale groups (or a data-prim="icon" group for the
      // dedicated db/gpu/server/lock/clock shapes) with their own stroke widths; they are one atom,
      // so their internals must not inflate the figure's stroke-width, radius or fill counts.
      const svgBody = svg
        .replace(/<g transform="translate\([^)]*\) scale\([^)]*\)"[^>]*>[\s\S]*?<\/g>/g, "")
        .replace(/<g data-prim="icon"[^>]*>[\s\S]*?<\/g>/g, "");
      const els = [...svgBody.matchAll(/<(rect|polygon|circle|path) ([^>]*)>/g)].map((x) => x[2]);
      const swBody = svgBody.replace(/<g data-prim="module">[\s\S]*?<\/g>/g, "");
      const swEls = [...swBody.matchAll(/<(rect|polygon|circle|path) ([^>]*)>/g)].map((x) => x[2]);
      let ink = 0, tot = 0;
      const fills = new Set();
      const famCount = {};
      const satFamCount = {};
      for (const a of els) {
        const sf = (/stroke="(#[0-9a-fA-F]{6})"/.exec(a) || [])[1];
        if (sf && sf.toLowerCase() !== "#ffffff") {
          tot++;
          const c = hex2rgb(sf);
          if (lumOf(c) < 0.92 && chromaOf(c) < 0.18) ink++;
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
              if (d >= 0.35 && lumOf(c) <= 0.82) satFamCount[fam] = (satFamCount[fam] || 0) + 1;
            }
          }
        }
      }
      const inkPct = Math.round(100 * ink / Math.max(1, tot));
      m.inkStrokePct = inkPct;
      m.fills = fills.size;
      m.hueFamilies = Object.values(famCount).filter((v) => v >= 3).length;
      m.saturatedHues = Object.values(satFamCount).filter((v) => v >= 2).length;
      if (tot > 0 && inkPct < 40) warnings.push(`inkOutline=${inkPct}%: 结构件描边以彩色为主（顶会图多为墨色描边 + 彩色填充）；把圆角模块/容器描边改为 #1e293b sw≥1.4`);
      if (m.fills > 60) warnings.push(`fills=${m.fills}: 填充色过多（>60 种）；矩阵/条可共用同一渐变阶，其余合并到 ≤4 色系`);
      if (m.saturatedHues > 4) warnings.push(`hues=${m.saturatedHues}: 高饱和色相家族超过 4 个；顶会图通常 3–4 色系 + 中性灰`);
      else if (m.hueFamilies > 4) warnings.push(`hues=${m.hueFamilies}: 色系超过 4 个；顶会图通常 3–4 色系 + 中性灰`);

      // 8) typographic / stroke / radius scale: a hand-made figure keeps one small scale
      const distinctSizes = [...new Set(sizes.map((v) => Math.round(v * 10) / 10))];
      m.typeSizes = distinctSizes.length;
      if (distinctSizes.length > 7) warnings.push(`typeSizes=${distinctSizes.length}: 字号种类过多（>7）；顶会图通常 3–5 级（标题/正文/注释/微标签）`);
      const textColors = new Set(texts.map((x) => (/fill="(#[0-9a-fA-F]{6})"/.exec(x.a) || [])[1]).filter(Boolean));
      m.textColors = textColors.size;
      if (textColors.size > 5) warnings.push(`textColors=${textColors.size}: 文字颜色超过 5 种；正文墨色 + 1–2 个强调色足够`);
      const sws = new Set(), rxs = new Set();
      let swTotal = 0, swThick = 0;
      for (const a of swEls) {
        const prim = (/data-prim="([^"]+)"/.exec(a) || [])[1];
        if (!(prim && INTERNAL_PRIMS.has(prim)) && !/stroke="none"/.test(a)) {
          const sw = (/stroke-width="([\d.]+)"/.exec(a) || [])[1];
          if (sw && Number(sw) > 0) {
            sws.add(Number(sw));
            swTotal++;
            if (Number(sw) > 1.2) swThick++;
          }
        }
      }
      for (const a of els) {
        const rx = (/rx="([\d.]+)"/.exec(a) || [])[1];
        if (rx && Number(rx) > 0) rxs.add(Number(rx));
      }
      m.strokeWidths = sws.size;
      if (sws.size > 6) warnings.push(`strokeWidths=${sws.size}: 线宽种类过多（>6）；用 1–2 个主值（如 1.2 细线 / 1.8 结构线）`);
      m.thickStrokes = Number((swThick / Math.max(1, swTotal)).toFixed(2));
      if (m.thickStrokes > 0.2) warnings.push(`thickStrokes=${m.thickStrokes}: ${Math.round(m.thickStrokes * 100)}% 的描边粗于 1.2px（>20%）；结构描边改 0.5–0.75pt（≈0.7–1.0px）浅灰/同色系深色，或去掉外框只靠浅色填充分层`);
      m.radii = rxs.size;
      if (rxs.size > 5) warnings.push(`radii=${rxs.size}: 圆角半径种类过多（>5）；统一到 2–3 个值`);

      // 8b) web-card accents (round 25): a 2–6px filled bar hugging a container's left edge, a
      //     narrow bar inset inside a card, or a bar beside a text block is the Notion-callout /
      //     Bootstrap-alert stripe — web UI language that reads as a dashboard, not a paper figure.
      //     A short thick bar directly under a bold title is the same pattern. Emphasis belongs to
      //     tinted fills, uniform thin borders, title size/colour or a small dot. Code diff rows
      //     (rect semantic=diff_marker) are semantic markers and stay exempt.
      const attrOfSvg = (a, k) => (new RegExp("(?:^|\\s)" + k + "=\"([^\"]*)\"").exec(a) || [])[1];
      const svgRects = [...svgBody.matchAll(/<rect ([^>]*?)\/?>/g)].map((x) => ({
        x: Number(attrOfSvg(x[1], "x") || 0), y: Number(attrOfSvg(x[1], "y") || 0),
        w: Number(attrOfSvg(x[1], "width") || 0), h: Number(attrOfSvg(x[1], "height") || 0),
        fill: attrOfSvg(x[1], "fill") || "", sem: attrOfSvg(x[1], "data-semantic") || "",
      })).filter((r) => r.w > 0 && r.h > 0 && r.fill && r.fill !== "none");
      const svgTexts = [...svgBody.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map((x) => ({
        x: Number(attrOfSvg(x[1], "x") || 0), y: Number(attrOfSvg(x[1], "y") || 0),
        size: Number(attrOfSvg(x[1], "font-size") || 12), weight: Number(attrOfSvg(x[1], "font-weight") || 400),
        anchor: attrOfSvg(x[1], "text-anchor") || "start", t: x[2],
      }));
      const svgContainers = svgRects.filter((r) => r.w >= 60 && r.h >= 30);
      let webCardAccent = 0;
      const webCardSamples = [];
      for (const r of svgRects) {
        if (r.sem === "diff_marker") continue;
        let kind = "";
        if (r.w >= 2 && r.w <= 6 && r.h >= 18) {
          for (const c of svgContainers) {
            if (c === r) continue;
            if (Math.abs(r.x - c.x) <= 2 && r.y >= c.y - 2 && r.y + r.h <= c.y + c.h + 2) { kind = "左侧竖条"; break; }
            if (r.x - c.x >= 0 && r.x - c.x <= 12 && r.y >= c.y - 1 && r.y + r.h <= c.y + c.h + 1 && r.h >= c.h * 0.5) { kind = "卡片内左侧竖条"; break; }
          }
          if (!kind) {
            const beside = svgTexts.filter((t) => t.x - (r.x + r.w) >= 0 && t.x - (r.x + r.w) <= 16 && t.y >= r.y - 4 && t.y <= r.y + r.h + 8);
            if (beside.length >= 2) kind = "文本块左侧竖条";
          }
        }
        if (!kind && r.h >= 3 && r.h <= 8 && r.w >= 24) {
          const title = svgTexts.find((t) => {
            if (t.weight < 600 || t.size < 16) return false;
            if (t.y < r.y - 24 || t.y > r.y + 2) return false;
            const tw = t.t.length * t.size * 0.55;
            const tx0 = t.anchor === "middle" ? t.x - tw / 2 : t.anchor === "end" ? t.x - tw : t.x;
            return Math.abs(tx0 - r.x) <= 6;
          });
          if (title) {
            let cw2 = W;
            for (const c of svgContainers) {
              if (c === r) continue;
              if (r.x >= c.x - 2 && r.x + r.w <= c.x + c.w + 2 && r.y >= c.y - 2 && r.y + r.h <= c.y + c.h + 2) cw2 = Math.min(cw2, c.w);
            }
            if (r.w <= cw2 * 0.6) kind = "标题下粗下划线";
          }
        }
        if (kind) {
          webCardAccent++;
          webCardSamples.push(`${kind} @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.w)}×${Math.round(r.h)}`);
        }
      }
      m.noWebCardAccent = webCardAccent;
      if (webCardAccent > 0) warnings.push(`noWebCardAccent=${webCardAccent}: ${webCardAccent} 处网页卡片风装饰色条（如 ${webCardSamples[0]}）；去掉单侧粗竖条与标题下粗色块，改用浅底 + 均匀细边框（0.6–0.8px 同色系）、标题字号/颜色或小圆点做层级；代码 diff 行标用 rect semantic=diff_marker 显式豁免`);

      // 8c) type scale, stroke scale and font stack (round 26): a top-conference figure keeps a
      //     small, well-separated type scale (12/16/20/24/28) and a three-step stroke scale
      //     (0.8 hairline / 1.2 structure / 1.6 emphasis). Math scripts and icon internals are
      //     derived, not authored, so they are excluded; every other text size and structural
      //     stroke width must sit on the scale. Fonts must stay on the academic stacks.
      const TYPE_SCALE = [12, 16, 20, 24, 28];
      const STROKE_SCALE = [0.8, 1.2, 1.6];
      const typeAuthored = new Set(), strokeAuthored = new Set();
      const primStack = [];
      for (const m of svgBody.matchAll(/<(\/?)(g|text|rect|line|path|circle|polygon|polyline)\b([^>]*)>/g)) {
        const closing = m[1] === "/", tag = m[2], attrs = m[3];
        if (tag === "g") {
          if (closing) primStack.pop();
          else {
            const gp = (/data-prim="([^"]+)"/.exec(attrs) || [])[1] || "";
            primStack.push(gp);
            if (gp === "math") {
              const dsz = Number((/data-size="([\d.]+)"/.exec(attrs) || [])[1]);
              if (Number.isFinite(dsz) && dsz > 0) typeAuthored.add(Math.round(dsz * 10) / 10);
            }
          }
          continue;
        }
        if (closing) continue;
        const prim = (/data-prim="([^"]+)"/.exec(attrs) || [])[1] || "";
        const derived = primStack.some((p) => p === "illustration" || p === "icon" || p === "math") || prim === "illustration" || prim === "icon" || prim === "math";
        if (derived) continue;
        if (tag === "text") {
          const sz = Number((/font-size="([\d.]+)"/.exec(attrs) || [])[1]);
          if (Number.isFinite(sz) && sz > 0) typeAuthored.add(Math.round(sz * 10) / 10);
        } else {
          if (primStack.some((p) => INTERNAL_PRIMS.has(p)) || INTERNAL_PRIMS.has(prim)) continue;
          if (/stroke="none"/.test(attrs)) continue;
          const sw = Number((/stroke-width="([\d.]+)"/.exec(attrs) || [])[1]);
          if (Number.isFinite(sw) && sw > 0) strokeAuthored.add(Math.round(sw * 100) / 100);
        }
      }
      const typeList = [...typeAuthored].sort((a, b) => a - b);
      const strokeList = [...strokeAuthored].sort((a, b) => a - b);
      const minRatioOf = (arr) => (arr.length < 2 ? Infinity : Math.min(...arr.slice(1).map((v, i) => v / arr[i])));
      const offScaleOf = (arr, scale, tol) => arr.filter((v) => !scale.some((s) => Math.abs(v - s) <= tol));
      m.typeLevels = typeList.length;
      m.typeMinRatio = Number(minRatioOf(typeList).toFixed(2));
      const typeOff = offScaleOf(typeList, TYPE_SCALE, 0.6);
      m.typeOffScale = typeOff.length;
      if (typeList.length > 5) warnings.push(`typeLevels=${typeList.length}: 字号层级 ${typeList.join("/")} 超过 5 级；收敛到 12/16/20/24/28（标题 / 小节 / 正文 / 小字 / 微标签）`);
      else if (m.typeMinRatio < 1.12) warnings.push(`typeLevels=${typeList.length} (minRatio ${m.typeMinRatio}): 相邻字号差 <12%（${typeList.join("/")}），像随手字号；合并到 12/16/20/24/28`);
      else if (typeOff.length) warnings.push(`typeOffScale=${typeOff.length}: 字号 ${typeOff.join("/")} 不在 12/16/20/24/28 上；统一到五级字号表`);
      m.strokeLevels = strokeList.length;
      m.strokeMinRatio = Number(minRatioOf(strokeList).toFixed(2));
      const strokeOff = offScaleOf(strokeList, STROKE_SCALE, 0.05);
      m.strokeOffScale = strokeOff.length;
      if (strokeList.length > 3) warnings.push(`strokeLevels=${strokeList.length}: 描边宽度 ${strokeList.join("/")} 超过 3 级；收敛到 0.8（细线）/ 1.2（结构线）/ 1.6（强调线）`);
      else if (m.strokeMinRatio < 1.15) warnings.push(`strokeLevels=${strokeList.length} (minRatio ${m.strokeMinRatio}): 相邻线宽差 <15%（${strokeList.join("/")}）；合并到 0.8/1.2/1.6`);
      else if (strokeOff.length) warnings.push(`strokeOffScale=${strokeOff.length}: 线宽 ${strokeOff.join("/")} 不在 0.8/1.2/1.6 上`);
      const ACADEMIC_FONT = /^(arial|helvetica neue|helvetica|times new roman|simsun|宋体|sans-serif|serif)$/i;
      const fontFams = new Set([...svg.matchAll(/font-family="([^"]*)"/g)].map((x) => x[1]));
      const badFonts = [...fontFams].filter((ff) => ff.split(",").map((s) => s.trim().replace(/^['"]|['"]$/g, "")).some((f) => f && !ACADEMIC_FONT.test(f)));
      m.fontStack = badFonts.length;
      if (badFonts.length) warnings.push(`fontStack=${badFonts.length}: 非学术字体栈 ${badFonts[0].slice(0, 48)}；正文用 Arial/Helvetica + 中文回退，公式用 Times New Roman + 中文回退`);

      // 8d) export hygiene (round 27): unused <defs> entries and float tails must not ship.
      const defsBlock = /<defs>([\s\S]*?)<\/defs>/.exec(svg);
      let defsUnused = 0;
      const defsUnusedSamples = [];
      if (defsBlock) {
        const rest = svg.slice(0, defsBlock.index) + svg.slice(defsBlock.index + defsBlock[0].length);
        const refs = new Set([...rest.matchAll(/(?:url\(#|(?:xlink:)?href="#)([^)"]+)/g)].map((x) => x[1]));
        for (const id of [...defsBlock[1].matchAll(/\bid="([^"]+)"/g)].map((x) => x[1])) {
          if (!refs.has(id)) { defsUnused++; defsUnusedSamples.push(id); }
        }
      }
      m.defsUnused = defsUnused;
      if (defsUnused > 0) warnings.push(`defsUnused=${defsUnused}: <defs> 里有 ${defsUnused} 个未被引用的定义（如 ${defsUnusedSamples.slice(0, 3).join(", ")}）；导出前清理未引用的 filter/marker/gradient/clipPath（used == defined）`);
      const floatHits = [...svg.matchAll(/\b(?:x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|dx|dy|font-size|stroke-width|opacity|stroke-opacity|fill-opacity|stop-opacity|stdDeviation|offset|refX|refY|markerWidth|markerHeight)="(-?\d+\.\d{3,})"/g)].map((x) => x[1]);
      m.floatNoise = floatHits.length;
      if (floatHits.length > 0) warnings.push(`floatNoise=${floatHits.length}: 序列化数字带浮点尾巴（如 ${floatHits.slice(0, 3).join(", ")}）；导出前统一舍入（字号 1 位、几何 2 位小数）`);

      // 8e) bitmap whitelist + provenance (round 27/29): only real evidence may be a bitmap. It must
      //     be marked data-semantic="asset_thumbnail|asset_data|asset_logo", framed, not upscaled,
      //     not stretched, <=25% canvas, and traced to assets/cache/manifest.json by sha256
      //     (synthetic/retrieved assets must carry a visible synthetic/placeholder label).
      const H = Number((/height="([\d.]+)"/.exec(svg) || [])[1] || 1);
      const images = [...svg.matchAll(/<image\b([^>]*)\/?>/g)].map((x) => x[1]);
      const ALLOWED_BITMAP_SEMANTICS = new Set(["asset_thumbnail", "asset_data", "asset_logo"]);
      const SLOT_TO_OUTPUT = { photo_sample: "asset_thumbnail", teaser_sample: "asset_thumbnail", data_bitmap: "asset_data", logo: "asset_logo", icon: "asset_logo", illustration: "asset_logo" };
      let bitmapUnmarked = 0, bitmapLowRes = 0, bitmapUnframed = 0, bitmapTooLarge = 0, bitmapDistorted = 0;
      let bitmapUnprovenanced = 0, bitmapSemanticMismatch = 0, bitmapSyntheticUnlabeled = 0, bitmapCreditMissing = 0;
      const bitmapSamples = [];
      const repoRoot = findRoot();
      const manifestPath = process.env.SEMAGRAM_ASSET_MANIFEST || path.join(repoRoot, "assets", "cache", "manifest.json");
      let manifestEntries = [];
      try {
        const raw = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
        manifestEntries = Array.isArray(raw) ? raw : Array.isArray(raw.entries) ? raw.entries : [];
      } catch { manifestEntries = []; }
      const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
      const rectsSvg = [...svg.matchAll(/<rect\b([^>]*)\/?>/g)].map((x) => x[1]).map((a) => ({
        x: Number((/\bx="(-?[\d.]+)"/.exec(a) || [])[1]), y: Number((/\by="(-?[\d.]+)"/.exec(a) || [])[1]),
        w: Number((/\bwidth="([\d.]+)"/.exec(a) || [])[1]), h: Number((/\bheight="([\d.]+)"/.exec(a) || [])[1]),
        stroked: /stroke="(?!none)[^"]+"/.test(a),
      })).filter((r) => Number.isFinite(r.x) && Number.isFinite(r.y) && r.w > 0 && r.h > 0);
      const decodeHref = (href) => {
        const m = /^data:image\/(png|jpe?g|svg\+xml);base64,(.+)$/i.exec(href || "");
        if (m) {
          try {
            const mime = /svg/i.test(m[1]) ? "image/svg+xml" : /png/i.test(m[1]) ? "image/png" : "image/jpeg";
            return { mime, buf: Buffer.from(m[2], "base64") };
          } catch { return null; }
        }
        if (href && !/^https?:/i.test(href)) {
          const cand = [path.resolve(path.dirname(path.resolve(file)), href), path.resolve(repoRoot, href)].find((p) => fs.existsSync(p));
          if (cand) {
            const ext = path.extname(cand).toLowerCase();
            return { mime: ext === ".svg" ? "image/svg+xml" : ext === ".png" ? "image/png" : "image/jpeg", buf: fs.readFileSync(cand) };
          }
        }
        return null;
      };
      const naturalSize = (href) => {
        const dec = decodeHref(href);
        if (!dec) return null;
        const buf = dec.buf;
        if (dec.mime === "image/png") {
          if (buf.length < 24) return null;
          return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), vector: false, sha: sha256(buf) };
        }
        if (dec.mime === "image/svg+xml") {
          const s = buf.toString("utf8");
          let w = 0, h = 0;
          const vb = /viewBox="([^"]+)"/i.exec(s);
          if (vb) { const p = vb[1].trim().split(/[\s,]+/).map(Number); if (p.length === 4) { w = p[2]; h = p[3]; } }
          if (!w || !h) { const wm = /\bwidth="([\d.]+)/i.exec(s), hm = /\bheight="([\d.]+)/i.exec(s); if (wm && hm) { w = Number(wm[1]); h = Number(hm[1]); } }
          if (!w || !h) return null;
          return { w, h, vector: true, sha: sha256(buf) };
        }
        let i = 2;
        while (i + 9 < buf.length) {
          if (buf[i] !== 0xff) { i++; continue; }
          const mk = buf[i + 1];
          if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5), vector: false, sha: sha256(buf) };
          i += 2 + buf.readUInt16BE(i + 2);
        }
        return null;
      };
      const textBlob = texts.map((x) => x.t).join(" ");
      for (const a of images) {
        if (/data-prim="heatmap"/.test(a)) continue;
        const x = Number((/\bx="(-?[\d.]+)"/.exec(a) || [])[1]), y = Number((/\by="(-?[\d.]+)"/.exec(a) || [])[1]);
        const w = Number((/\bwidth="([\d.]+)"/.exec(a) || [])[1]), h = Number((/\bheight="([\d.]+)"/.exec(a) || [])[1]);
        const sem = (/data-semantic="([^"]+)"/.exec(a) || [])[1] || "";
        if (!ALLOWED_BITMAP_SEMANTICS.has(sem)) { bitmapUnmarked++; bitmapSamples.push("未标记合法 data-semantic（asset_thumbnail / asset_data / asset_logo）的 <image>"); continue; }
        const href = (/href="([^"]+)"/.exec(a) || [])[1] || "";
        const nat = naturalSize(href);
        if (nat && !nat.vector && Number.isFinite(w) && nat.w < w * 0.9) { bitmapLowRes++; bitmapSamples.push(`位图自然宽 ${nat.w}px < 显示宽 ${Math.round(w)}px（放大发虚）`); }
        if (nat && Number.isFinite(w) && Number.isFinite(h) && /preserveAspectRatio="none"/.test(a)) {
          const na = nat.w / nat.h, da = w / h;
          if (Math.abs(na - da) / na > 0.05) { bitmapDistorted++; bitmapSamples.push(`位图被拉伸（自然 ${nat.w}×${nat.h} → 显示 ${Math.round(w)}×${Math.round(h)}）`); }
        }
        if (Number.isFinite(w) && Number.isFinite(h) && w * h > W * H * 0.25) { bitmapTooLarge++; bitmapSamples.push(`位图占画布 ${Math.round(100 * w * h / (W * H))}%（>25%，像背景图）`); }
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(w) && Number.isFinite(h)) {
          const framed = rectsSvg.some((r) => r.stroked && Math.abs(r.x - x) <= 2 && Math.abs(r.y - y) <= 2 && Math.abs(r.w - w) <= 4 && Math.abs(r.h - h) <= 4);
          if (!framed) { bitmapUnframed++; bitmapSamples.push("位图没有描边框（真实证据位图需配细边框）"); }
        }
        if (!nat || !nat.sha) { bitmapUnprovenanced++; bitmapSamples.push("位图无法解析（无 data URI / 本地文件）"); continue; }
        const entry = manifestEntries.find((e) => e.sha256 === nat.sha);
        if (!entry) { bitmapUnprovenanced++; bitmapSamples.push(`位图未在 assets/cache/manifest.json 中溯源（sha256 ${nat.sha.slice(0, 12)}…）`); continue; }
        const mapped = SLOT_TO_OUTPUT[entry.semantic] || entry.semantic;
        if (mapped !== sem) { bitmapSemanticMismatch++; bitmapSamples.push(`位图 data-semantic="${sem}" 与 manifest semantic="${entry.semantic}" 不一致`); }
        if (entry.is_synthetic === true && !/synthetic|placeholder|illustrative|generated|示意|合成/i.test(textBlob)) {
          bitmapSyntheticUnlabeled++; bitmapSamples.push("合成/生成位图缺少 synthetic / placeholder 标注");
        }
        if (entry.provider === "wikimedia-commons" && !/^(cc0|public domain|pd)\b/i.test(String(entry.license || ""))) {
          const lic = String(entry.license || "").trim();
          const authorWord = String(entry.author || "").split(/[\s,;/]+/).find((w) => w.length >= 4 && !/^(the|and|for|with|from|wiki|commons)$/i.test(w)) || "";
          const credited = (lic && raw.toLowerCase().includes(lic.toLowerCase())) || (authorWord && raw.toLowerCase().includes(authorWord.toLowerCase()));
          if (!credited) { bitmapCreditMissing++; bitmapSamples.push(`场景示例位图 ${entry.id || ""} 缺少署名（${lic} / ${authorWord || "author"}）；在 caption 里写 "Photo: ${authorWord || "author"} / ${lic}"`); }
        }
      }
      m.bitmapUnmarked = bitmapUnmarked; m.bitmapLowRes = bitmapLowRes; m.bitmapUnframed = bitmapUnframed;
      m.bitmapTooLarge = bitmapTooLarge; m.bitmapDistorted = bitmapDistorted;
      m.bitmapUnprovenanced = bitmapUnprovenanced; m.bitmapSemanticMismatch = bitmapSemanticMismatch;
      m.bitmapSyntheticUnlabeled = bitmapSyntheticUnlabeled;
      m.bitmapCreditMissing = bitmapCreditMissing;
      m.bitmapWhitelist = bitmapUnmarked + bitmapLowRes + bitmapUnframed + bitmapTooLarge + bitmapDistorted + bitmapUnprovenanced + bitmapSemanticMismatch + bitmapSyntheticUnlabeled + bitmapCreditMissing;
      if (m.bitmapWhitelist > 0 && /figure=/.test(first)) warnings.push(`bitmapWhitelist=${m.bitmapWhitelist}: 位图使用不合规（如 ${bitmapSamples[0]}）；只有真实证据可嵌入位图，须标 data-semantic="asset_thumbnail|asset_data|asset_logo"、配细边框、不放大、不超画布 25%，并在 assets/cache/manifest.json 有 sha256 溯源（合成/检索位图须显式标注 synthetic/placeholder）；UI 框/图标/坐标轴/热力图/箭头/文字必须纯矢量`);

      // 8f) high-order primitives (round 28): a zoom callout must actually magnify (>=1.5x the
      //     source area, >=80x60 target, no overlap with its own source) and a status badge is a
      //     micro-label (<=18 chars, on the type scale, pill tall enough, text inside the pill).
      const primGroups = (name) => {
        const out = [];
        const open = `<g data-prim="${name}">`;
        let i = 0;
        while ((i = svg.indexOf(open, i)) >= 0) {
          let j = i + open.length, depth = 1;
          while (j < svg.length && depth > 0) {
            const no = svg.indexOf("<g", j), nc = svg.indexOf("</g>", j);
            if (nc < 0) break;
            if (no >= 0 && no < nc) { depth++; j = no + 2; }
            else { depth--; j = nc + 4; }
          }
          out.push(svg.slice(i + open.length, Math.max(i + open.length, j - 4)));
          i = j;
        }
        return out;
      };
      const rectsOf = (body) => [...body.matchAll(/<rect\b([^>]*)\/?>/g)].map((x) => ({
        x: Number((/\bx="(-?[\d.]+)"/.exec(x[1]) || [])[1]), y: Number((/\by="(-?[\d.]+)"/.exec(x[1]) || [])[1]),
        w: Number((/\bwidth="([\d.]+)"/.exec(x[1]) || [])[1]), h: Number((/\bheight="([\d.]+)"/.exec(x[1]) || [])[1]),
      })).filter((r) => [r.x, r.y, r.w, r.h].every(Number.isFinite) && r.w > 0 && r.h > 0);
      const zoomGroups = primGroups("zoom_callout");
      let zoomViolations = 0;
      const zoomSamples = [];
      for (const body of zoomGroups) {
        const rs = rectsOf(body);
        const lines = [...body.matchAll(/<line\b([^>]*)\/?>/g)].length;
        if (rs.length < 2 || lines < 2) { zoomViolations++; zoomSamples.push("zoom_callout 缺少源框/目标框/两条连线"); continue; }
        const [src, tgt] = rs;
        const srcArea = src.w * src.h, tgtArea = tgt.w * tgt.h;
        if (tgtArea < srcArea * 1.5) { zoomViolations++; zoomSamples.push(`放大倍率不足（目标 ${Math.round(tgt.w)}×${Math.round(tgt.h)} 仅 ${(tgtArea / srcArea).toFixed(2)}× 源框）`); }
        if (tgt.w < 80 || tgt.h < 60) { zoomViolations++; zoomSamples.push(`目标面板过小（${Math.round(tgt.w)}×${Math.round(tgt.h)}，需 ≥80×60 才放得下细节）`); }
        const ox = Math.min(src.x + src.w, tgt.x + tgt.w) - Math.max(src.x, tgt.x);
        const oy = Math.min(src.y + src.h, tgt.y + tgt.h) - Math.max(src.y, tgt.y);
        if (ox > 4 && oy > 4) { zoomViolations++; zoomSamples.push("目标面板与源框重叠"); }
      }
      m.zoomCallouts = zoomGroups.length;
      m.zoomCalloutViolations = zoomViolations;
      if (zoomViolations > 0) warnings.push(`zoomCallout=${zoomViolations}: 放大呼出不合规（如 ${zoomSamples[0]}）；zoom_callout 的目标面板须 ≥1.5× 源框面积、≥80×60、且不与源框重叠`);
      const badgeGroups = primGroups("status_badge");
      let badgeViolations = 0;
      const badgeSamples = [];
      for (const body of badgeGroups) {
        const rs = rectsOf(body);
        const tm = /<text\b([^>]*)>([^<]*)<\/text>/.exec(body);
        if (!rs.length || !tm) { badgeViolations++; badgeSamples.push("status_badge 缺少药丸底或文字"); continue; }
        const pill = rs[0];
        const txt = tm[2].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
        const fsz = Number((/font-size="([\d.]+)"/.exec(tm[1]) || [])[1] || 12);
        if (txt.length > 18) { badgeViolations++; badgeSamples.push(`徽章文字过长（"${txt.slice(0, 20)}…" ${txt.length} 字符，>18）`); }
        if (!TYPE_SCALE.some((s) => Math.abs(s - fsz) <= 0.2)) { badgeViolations++; badgeSamples.push(`徽章字号 ${fsz}px 不在 12/16/20/24/28 上`); }
        if (pill.h < fsz + 6) { badgeViolations++; badgeSamples.push(`药丸高 ${Math.round(pill.h)}px 放不下 ${fsz}px 文字`); }
        const tw = textWidth(txt, fsz);
        if (tw > pill.w - 6) { badgeViolations++; badgeSamples.push(`徽章文字溢出药丸（文字 ${Math.round(tw)}px > 药丸 ${Math.round(pill.w)}px）`); }
      }
      m.statusBadges = badgeGroups.length;
      m.statusBadgeViolations = badgeViolations;
      if (badgeViolations > 0) warnings.push(`statusBadge=${badgeViolations}: 状态徽章不合规（如 ${badgeSamples[0]}）；徽章是微标签：文字 ≤18 字符、字号走 12/16/20/24/28、药丸高 ≥ 字号+6、文字不溢出`);
      if (badgeGroups.length > 6) warnings.push(`statusBadges=${badgeGroups.length}: 状态徽章超过 6 个易显仪表盘味；只给关键状态（冻结/可训练/Ours/通过/失败）加徽章`);
    } finally {
      if (cleanupSvg) cleanupSvg();
    }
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

  // 7l) round 36: reference-driven generation. A generated figure retrieves a similar-type
  //     top-conference reference from the Venue Atlas and follows its layout skeleton:
  //       # reference: <atlas id> — <why this reference fits the content>
  //     referencePlan  the declaration exists, the id is in venue-skeletons.json, the reason is real
  //     referenceFit   the figure actually follows that reference: column count ±1, aspect ±0.4,
  //                    ≥1 tone family overlap, panel count ±2, median text scale ±0.5%W, and
  //                    normalized panel geometry IoU ≥ 0.35 against the reference's fitted grid.
  m.referencePlan = null;
  m.referenceFit = null;
  m.reference = null;
  if (isGenerated) {
    const refM = /^#\s*reference:\s*([A-Za-z0-9_-]+)\s*(?:—|--|-|:)\s*(.+)$/im.exec(raw);
    if (!refM) {
      m.referencePlan = 0;
      warnings.push(`referencePlan=missing: 生成图没有声明参考图；先用 refpick 检索同类型顶会参考图（node skills/semagram-figure/scripts/refpick.mjs --text "..." --pattern architecture），再用 bin/refgen.mjs 按参考图骨架起稿，并在头部写 "# reference: <atlas id> — <为何该参考图贴合本内容>"`);
    } else if (/^legacy$/i.test(refM[1])) {
      // Explicit, auditable opt-out for figures authored before the Round 36 reference workflow.
      m.referencePlan = "legacy";
    } else {
      const refId = refM[1].toUpperCase();
      const refWhy = refM[2].trim();
      let skel = null;
      try {
        const { map } = loadRefSkeletons();
        skel = map.get(refId) || null;
      } catch { skel = null; }
      if (!skel) {
        m.referencePlan = 0;
        warnings.push(`referencePlan=${refId}: 声明的参考图 ${refId} 不在 venue-skeletons.json（45 张顶会图集）里；用 refpick 检索真实参考图 id`);
      } else if (refWhy.length < 8) {
        m.referencePlan = 0;
        warnings.push(`referencePlan=reason: 参考图 ${refId} 的声明理由太短（"${refWhy}"）；写清为何该参考图的版式/图类型贴合本内容（≥8 字）`);
      } else {
        m.referencePlan = 1;
        m.reference = { id: refId, pattern: skel.pattern, venue: skel.venue, year: skel.year, reason: refWhy };
        const figBoxes = [];
        const figTones = new Set();
        for (const l of lines) {
          const t = l.trim();
          if (!/^(panel|rect|zone)\b/.test(t)) continue;
          const x = numOf(t, "x", NaN), y = numOf(t, "y", NaN), w = numOf(t, "w", 0), h = numOf(t, "h", 0);
          if (!Number.isFinite(x) || !Number.isFinite(y) || w * h < cw * ch * 0.06) continue;
          figBoxes.push({ x, y, w, h });
        }
        const topBoxes = figBoxes.filter((b) => !figBoxes.some((q) => q !== b && b.x >= q.x - 4 && b.y >= q.y - 4 && b.x + b.w <= q.x + q.w + 4 && b.y + b.h <= q.y + q.h + 4));
        for (const l of lines) {
          const t = l.trim();
          if (!/^(panel|rect|zone|chip_row|tokens|bars|heatmap)(\s|$)/.test(t)) continue;
          const fill = fillOf(t);
          if (!fill || !/^#[0-9a-fA-F]{6}$/.test(fill) || NEAR_WHITE(fill)) continue;
          const tn = refToneOf(fill);
          if (tn) figTones.add(tn);
        }
        const xsFig = [...new Set(topBoxes.map((b) => Math.round(b.x / (cw * 0.08))))].sort((a, b) => a - b);
        const figCols = xsFig.length;
        const figAspect = Number((cw / ch).toFixed(2));
        const refAspect = Number(skel.aspect) || figAspect;
        const refCols = Number(skel.columns) || 1;
        const refPanels = (skel.panels || []).length;
        const skelTones = skel.tones || [];
        const toneHit = skelTones.length === 0 || [...figTones].some((t) => skelTones.includes(t));
        const textSizes = textLines.map((l) => numOf(l.trim(), "size", 20)).filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
        const medPx = textSizes.length ? textSizes[Math.floor(textSizes.length / 2)] : 20;
        const medPctW = Number((100 * medPx / cw).toFixed(2));
        const refBody = Number(skel.bodyPxPctW) || medPctW;
        let iou = 0;
        if (topBoxes.length >= 2 && refPanels >= 1) {
          const fitted = refNormalizePanels(refFitPanels(topBoxes.length, skel));
          const emitted = refNormalizePanels(topBoxes);
          iou = refLayoutIoU(emitted, fitted);
        }
        const fails = [];
        if (topBoxes.length >= 2) {
          if (Math.abs(figCols - refCols) > 1) fails.push(`栏数 ${figCols} vs 参考 ${refCols}`);
          if (Math.abs(topBoxes.length - Math.max(1, refPanels)) > 2) fails.push(`面板数 ${topBoxes.length} vs 参考 ${refPanels}`);
          if (iou < 0.35) fails.push(`面板几何 IoU ${iou} < 0.35`);
        }
        const refAspectEff = Math.max(1.3, Math.min(1.8, refAspect));
        if (Math.abs(figAspect - refAspect) > 0.4 && Math.abs(figAspect - refAspectEff) > 0.4) fails.push(`宽高比 ${figAspect} vs 参考 ${refAspect}`);
        if (!toneHit) fails.push(`色系 ${[...figTones].join("/") || "无"} 与参考 ${skelTones.join("/")} 无重合`);
        if (Math.abs(medPctW - refBody) > 0.5) fails.push(`中位字号 ${medPctW}%W vs 参考 ${refBody}%W`);
        m.referenceFit = fails.length ? 0 : 1;
        m.referenceIoU = iou;
        m.referenceCols = `${figCols}/${refCols}`;
        m.referencePanels = `${topBoxes.length}/${refPanels}`;
        m.referenceTones = `${[...figTones].join("/") || "无"}/${skelTones.join("/") || "neutral"}`;
        if (fails.length) warnings.push(`referenceFit=0: 声明的参考图 ${refId}（${skel.pattern}，${skel.venue} ${skel.year}）没有被照做（${fails.join("；")}）；严格按参考图骨架重排：栏数/面板几何/宽高比/色系/字号都要跟着参考图走，或改选真正贴合的参考图`);
      }
    }
  }

  // 7z) Round 56: placeholder glyphs — a glyph has to carry data or label a concrete object; it may not
  //     decorate a panel heading or stand in for a rendered map. Two signals:
  //       titleIcons: an icon anchored (ref=) to a panel heading (the bold/large title in the top band of a
  //         panel, not inside a card) is decoration unless it is a role badge whose kind matches the heading
  //         through ROLE_SEMANTICS (frozen / trainable / latency / merge / alert / iterate ...).
  //       placeholderStrips: a flat colour strip (vec with >=4 cells and >=3 colours) sitting right above a
  //         label that names a rendered map (color / depth / mask / rgb / render / frame / image) is a
  //         stand-in for a real rendered map or sample frame, not a mechanism glyph.
  m.titleIcons = 0;
  m.placeholderStrips = 0;
  m.placeholderGlyphs = 0;
  if (nonLegacy) {
    const ROLE_BADGE = new Set(["snowflake", "flame", "lock", "key", "hourglass", "lightning", "refresh", "recycle", "sync", "merge", "warn", "bell", "play", "shield"]);
    const allBoxes = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^(rect|panel|zone)\b/.test(t)) continue;
      const b = dslBox(t);
      if (b) allBoxes.push({ ...b, kind: t.split(/\s+/)[0] });
    }
    const panels56 = allBoxes.filter((b) => b.kind === "panel" || b.w * b.h >= cw * ch * 0.1);
    const titleIds = new Map();
    for (const l of lines) {
      const t = l.trim();
      if (!/^text\b/.test(t)) continue;
      const id = attrOf(t, "id");
      if (!id) continue;
      const sz = numOf(t, "size", 16), x = numOf(t, "x", 0), y = numOf(t, "y", 0), weight = numOf(t, "weight", 400);
      const txt = (/text="([^"]*)"/.exec(t) || [])[1] || "";
      const inP = panels56.find((pp) => x >= pp.x - 4 && x <= pp.x + pp.w + 4 && y >= pp.y - 4 && y <= pp.y + pp.h + 4);
      if (!inP) continue;
      const inCard = allBoxes.some((b) => b.w * b.h < inP.w * inP.h * 0.6 && x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2);
      if (inCard) continue;
      if (y - inP.y <= 64 && (weight >= 700 || sz >= 22)) titleIds.set(id, txt);
    }
    const titleHits = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^icon\b/.test(t)) continue;
      const ref = attrOf(t, "ref");
      if (!ref || !titleIds.has(ref)) continue;
      const kind = String(attrOf(t, "kind") || attrOf(t, "name") || "cpu");
      const heading = titleIds.get(ref);
      if (ROLE_BADGE.has(kind) && keywordHit(kind, heading, ROLE_SEMANTICS)) continue;
      titleHits.push(`${kind} ↔ "${heading.slice(0, 18)}"`);
    }
    const EXACT_MAP = /^(color|colors|colour|depth|mask|rgb|render|frame|image)$/i;
    const mapTexts = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^text\b/.test(t)) continue;
      const txt = ((/text="([^"]*)"/.exec(t) || [])[1] || "").trim();
      if (!EXACT_MAP.test(txt)) continue;
      const sz = numOf(t, "size", 16), x = numOf(t, "x", 0), y = numOf(t, "y", 0), align = String(attrOf(t, "align") || "start");
      const w = txt.length * sz * 0.52;
      const x0 = align === "middle" ? x - w / 2 : align === "end" ? x - w : x;
      mapTexts.push({ txt, x0, yc: y - sz * 0.275 });
    }
    const stripHits = [];
    for (const l of lines) {
      const t = l.trim();
      if (!/^vec\b/.test(t)) continue;
      const n = numOf(t, "n", 5);
      const colors = String(attrOf(t, "colors") || "").split(",").map((v) => v.trim().toLowerCase()).filter(Boolean);
      if (n < 4 || new Set(colors).size < 3) continue;
      const x = numOf(t, "x", 0), y = numOf(t, "y", 0);
      const dirH = String(attrOf(t, "dir") || "h") === "h";
      const cwv = numOf(t, "cw", dirH ? numOf(t, "w", 80) / n : 22);
      const chv = numOf(t, "ch", dirH ? numOf(t, "h", 20) : numOf(t, "h", 90) / n);
      const w = dirH ? n * cwv : cwv, h = dirH ? chv : n * chv;
      const bottom = y + h;
      const hit = mapTexts.find((tx) => tx.yc - bottom >= 2 && tx.yc - bottom <= 26 && tx.x0 >= x - 30 && tx.x0 <= x + w + 10);
      if (hit) stripHits.push(`vec(n=${n}) 在 "${hit.txt}" 上方`);
    }
    m.titleIcons = titleHits.length;
    m.placeholderStrips = stripHits.length;
    m.placeholderGlyphs = titleHits.length + stripHits.length;
    if (m.placeholderGlyphs > 0) {
      const parts = [];
      if (titleHits.length) parts.push(`面板标题旁的装饰图标 ${titleHits.length} 个（${titleHits.slice(0, 4).join("；")}）`);
      if (stripHits.length) parts.push(`一维纯色 vec 色条冒充渲染图 ${stripHits.length} 个（${stripHits.slice(0, 3).join("；")}）`);
      warnings.push(`placeholderGlyphs=${m.placeholderGlyphs}: ${parts.join("，")}——图元要承载数据，或贴在它标注的具体对象旁：面板标题旁不要挂装饰/借词图标（角色徽章 snowflake / flame / hourglass / lock / lightning / refresh / recycle / sync / merge / warn / shield 且标题命中该角色词除外，图标应锚到卡片内的对象标签）；color / depth / mask / render / frame / image 这类渲染图与示例画面要用 asset 场景位图、heatmap 或带数据的图元画，不要用一维纯色 vec 色条顶替`);
    }
  }

  const detail = warnings.length ? warnings.join(" | ") : m.svgChecks ? "ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)" : "ok (DSL checks only; SVG-level checks skipped)";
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
