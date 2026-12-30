#!/usr/bin/env node
// Reference image -> structured design guide: layout skeleton, palette roles, tones, typography.
// Used by the PDF/idea reference-guided design workflow. The reference is only analysed for design
// language (panels, palette semantics, density); its content is never copied or embedded.
// Usage: node ref_guide.mjs --ref ref.png [--brief brief.json] [--out guide.json] [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, run, ensureDir } from "./_lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

function hexRgb(h) {
  let s = String(h || "#000000").replace("#", "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  const v = parseInt(s.slice(0, 6), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function rgbHsv([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx ? d / mx : 0, mx];
}
function toneOf(hex) {
  const [h, s, v] = rgbHsv(hexRgb(hex));
  if (v > 0.96 && s < 0.05) return "neutral";
  if (v < 0.22) return "ink";
  if (s < 0.07) return v > 0.9 ? "neutral" : "slate";
  if (h < 18 || h >= 340) return "rose";
  if (h < 42) return "orange";
  if (h < 72) return "yellow";
  if (h < 165) return "green";
  if (h < 200) return "cyan";
  if (h < 262) return "blue";
  if (h < 330) return "purple";
  return "rose";
}

export function buildGuide(probe, brief = null) {
  const W = probe.width, H = probe.height;
  const area = W * H;
  const palette = (probe.palette || []).map((p) => ({ color: p.color, share: p.share, tone: toneOf(p.color), bbox: p.bbox }));
  const colored = palette.filter((p) => p.tone !== "neutral" && p.tone !== "ink" && p.tone !== "slate" && p.share >= 0.03);
  const tones = [...new Set(colored.map((p) => p.tone))];
  const panels = (probe.blocks || []).filter((b) => b.w * b.h >= area * 0.06 && b.w < W * 0.92 && b.h > H * 0.3)
    .map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, share: Number(((b.w * b.h) / area).toFixed(3)) }))
    .sort((a, b) => a.x - b.x);
  const cols = [];
  for (const p of panels) {
    const last = cols[cols.length - 1];
    const overlap = last ? Math.min(last.x + last.w, p.x + p.w) - Math.max(last.x, p.x) : 0;
    if (last && overlap > Math.min(last.w, p.w) * 0.55) {
      const x0 = Math.min(last.x, p.x), x1 = Math.max(last.x + last.w, p.x + p.w);
      last.x = x0; last.w = x1 - x0; last.y = Math.min(last.y, p.y); last.h = Math.max(last.y + last.h, p.y + p.h) - last.y;
    } else cols.push({ ...p });
  }
  const columns = Math.max(1, cols.length);
  const lines = probe.textLines || [];
  const heights = lines.map((l) => l.h).filter((v) => v > 0).sort((a, b) => a - b);
  const medianH = heights.length ? heights[Math.floor(heights.length / 2)] : 0;
  const panelTop = cols.length ? Math.min(...cols.map((p) => p.y)) : H * 0.1;
  const panelBottom = cols.length ? Math.max(...cols.map((p) => p.y + p.h)) : H * 0.9;
  const bottomLines = lines.filter((l) => l.y > Math.max(panelBottom - 2, H * 0.9)).length;
  const topLines = lines.filter((l) => l.y + (l.h || 0) < panelTop).length;
  const hasLegend = bottomLines >= 2;
  const hasHeader = topLines >= 1;
  const pattern = brief?.patternGuess || (columns >= 3 ? "pipeline" : columns === 2 ? "framework" : "conceptual");
  // Layout grammar: anchors (large blocks), examples (colourful/dark non-pastel regions),
  // header bars (saturated wide-short blocks), flow lines and separator lines.
  const blocks = (probe.blocks || []).map((b) => ({ ...b, share: (b.w * b.h) / area }));
  const isSat = (hex) => { const [h, s, v] = rgbHsv(hexRgb(hex)); return s >= 0.35 && v <= 0.85; };
  const isPastel = (hex) => { const [h, s, v] = rgbHsv(hexRgb(hex)); return v >= 0.86 && s <= 0.36; };
  const isDark = (hex) => rgbHsv(hexRgb(hex))[2] <= 0.4;
  const anchors = blocks.filter((b) => b.share >= 0.04 && b.kind !== "line")
    .sort((a, b) => b.share - a.share).slice(0, 3)
    .map((b) => ({ kind: b.kind, color: b.color, share: Number(b.share.toFixed(3)), bbox: [b.x, b.y, b.w, b.h] }));
  const examples = blocks.filter((b) => b.share >= 0.015 && b.kind !== "line" && !isPastel(b.color) && (isSat(b.color) || isDark(b.color)))
    .sort((a, b) => b.share - a.share).slice(0, 3)
    .map((b) => ({ color: b.color, share: Number(b.share.toFixed(3)), bbox: [b.x, b.y, b.w, b.h] }));
  const headerBars = blocks.filter((b) => b.kind === "block" && b.h <= H * 0.09 && b.w >= W * 0.45 && isSat(b.color)).length;
  const lineBlocks = blocks.filter((b) => b.kind === "line");
  const horizontal = lineBlocks.filter((b) => b.w >= b.h).length;
  const separators = lineBlocks.filter((b) => b.w >= W * 0.3 || b.h >= H * 0.3).length;
  const flow = { lines: lineBlocks.length, horizontal, vertical: lineBlocks.length - horizontal };
  const dashed = { separators, note: "probe 只识别分隔线，不区分实线/虚线" };
  const borrow = [];
  if (columns >= 2) borrow.push(`${columns} 栏面板容器：低饱和底色（${colored.slice(0, 3).map((p) => p.color).join(" / ") || "淡色"}）+ 深色细描边 + 圆角`);
  else borrow.push(`单画布分区：低饱和底色（${colored.slice(0, 2).map((p) => p.color).join(" / ") || "淡色"}）+ 深色细描边`);
  if (tones.length) borrow.push(`色板语义：${tones.join(" / ")}（同义同色，全图一致）`);
  if (tones.includes("green") && tones.includes("rose")) borrow.push("绿=正确/成功、红=失败/错误 的语义对照");
  if (hasLegend) borrow.push("底部图例条：色块 + 短标签");
  if (hasHeader) borrow.push("顶部标题/眉题带");
  borrow.push("信息层级：面板标题 → 副标题 → 机制微图（张量/热图/曲线/概率条/图/公式）→ 脚注");
  const guide = {
    reference: probe.file,
    size: { w: W, h: H }, aspect: Number((W / H).toFixed(2)),
    layout: {
      columns, rows: columns > 1 ? 1 : 2, panels: cols, hasHeader, hasLegend,
      inkRatio: probe.inkRatio, textLines: lines.length,
      textDensity: Number((lines.length / (area / 10000)).toFixed(2)),
    },
    palette: palette.slice(0, 8),
    tones,
    typography: {
      medianLineH: medianH, minLineH: heights[0] || 0, maxLineH: heights[heights.length - 1] || 0,
      bodyPxHint: Math.round(medianH * 0.8) || 10,
    },
    patternGuess: pattern,
    anchors, examples, headerBars, flow, dashed,
    specHints: { canvasWidth: 1200, panels: columns, tones: tones.length ? tones.slice(0, 4) : ["blue", "yellow"], legend: hasLegend, pattern },
    taste: {
      doc: "references/design-taste.md",
      bands: 3,
      inputInBand: true,
      historyCards: "slanted-stacked-snapshots",
      rules: [
        "三条全宽带：zone + 左侧 ribbon + 粗体子标题 + 模块下小字 + 段底公式",
        "输入/历史并入相关段左端，不单独占一行",
        "历史/序列：3–4 张倾斜堆叠快照（poly 四角 + 白 halo）+ G_t 下标 + 一行图例",
        "无大色块圆角面板/渐变；节点配色配 legend；密度优先",
      ],
    },
    borrow,
    avoid: [
      "不得复制参考图中的文字、图标、插画或数据",
      "不得把参考图或其裁切件嵌入 SVG/PPTX/PDF 交付物",
      "参考设计用 verify --design：像素指标仅作咨询，不按复刻阈值拦截",
    ],
  };
  return guide;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    if (!opts.ref) throw new Error("Provide --ref <reference image>");
    const ref = path.resolve(String(opts.ref));
    if (!fs.existsSync(ref)) throw new Error("Reference not found: " + ref);
    const r = run(process.execPath, [path.join(here, "probe.mjs"), ref, "--json"], { timeout: 60000 });
    if (r.status !== 0) throw new Error(String(r.stderr || r.stdout || "probe failed").trim());
    const probe = JSON.parse(r.stdout);
    let brief = null;
    if (opts.brief) brief = JSON.parse(fs.readFileSync(path.resolve(String(opts.brief)), "utf8"));
    const guide = buildGuide(probe, brief);
    if (opts.out) {
      const out = path.resolve(String(opts.out));
      ensureDir(path.dirname(out));
      fs.writeFileSync(out, JSON.stringify(guide, null, 2) + "\n", "utf8");
    }
    if (opts.json) console.log(JSON.stringify(guide));
    else {
      console.log(`reference: ${guide.reference} ${guide.size.w}x${guide.size.h} aspect=${guide.aspect}`);
      console.log(`layout: columns=${guide.layout.columns} panels=${guide.layout.panels.length} header=${guide.layout.hasHeader ? "yes" : "no"} legend=${guide.layout.hasLegend ? "yes" : "no"} textLines=${guide.layout.textLines}`);
      console.log(`palette: ${guide.palette.slice(0, 5).map((p) => `${p.color}(${Math.round(p.share * 1000) / 10}%)`).join(" ")}`);
      console.log(`tones: ${guide.tones.join(", ") || "(neutral)"} · pattern=${guide.patternGuess}`);
      for (const b of guide.borrow.slice(0, 5)) console.log(`borrow: ${b}`);
      console.log(opts.out ? `guide: ${path.resolve(String(opts.out))}` : "hint: add --out guide.json and pass it to the mechanism spec / workflow");
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
