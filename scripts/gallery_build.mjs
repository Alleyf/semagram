#!/usr/bin/env node
// Render the evaluated public-benchmark replicas into an asset tree and rewrite the
// README gallery block from docs/validation/originals/report.json (single source of truth).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const assets = join(root, "docs/assets/benchmark");
const thumbWidth = 760;
const types = [
  { key: "architecture", zh: "模型结构", gist: "编码器-解码器、模块堆叠、张量形状与数据流；强调模块内部结构。" },
  { key: "framework", zh: "方法框架", gist: "输入 → 核心方法 → 输出 的分区卡片，配图例、训练 / 推理分支与颜色编码。" },
  { key: "pipeline", zh: "多阶段流程", gist: "3–5 个编号阶段横排或网格排布，阶段间箭头串联，每阶段含小示意与要点。" },
  { key: "conceptual", zh: "概念与动机", gist: "左右对比（baseline vs ours）或「问题—方法—效果」三段，强调直觉。" },
  { key: "taxonomy", zh: "综述与分类", gist: "树状或矩阵分组，节点等宽、连接线规整，层级清晰。" },
  { key: "teaser", zh: "首页 teaser", gist: "挑战 / 动机 + 核心思路 + 效果示例，2–3 个视觉块并置。" },
];
const modeLabel = { vector: "纯矢量", mixed: "混合（含位图）" };
const venueName = { iclr: "ICLR", icml: "ICML", neurips: "NeurIPS", acl: "ACL", aaai: "AAAI", cvpr: "CVPR" };

const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const report = read("docs/validation/originals/report.json");
const legacy = read("benchmark/manifest.json").cases;
const originals = read("benchmark/originals/manifest.json").cases;

function browserPath() {
  const candidates = [
    process.env.CHROMIUM_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  return candidates.find((p) => p && existsSync(p)) || null;
}

function sceneBox(svgPath) {
  const head = readFileSync(svgPath, "utf8").slice(0, 800);
  const vb = /viewBox="([\d.\s-]+)"/.exec(head);
  const w = /width="([\d.]+)/.exec(head);
  const h = /height="([\d.]+)/.exec(head);
  if (vb) {
    const [, , vw, vh] = vb[1].trim().split(/\s+/).map(Number);
    return [vw, vh];
  }
  if (w && h) return [Number(w[1]), Number(h[1])];
  return null;
}

function thumb(svgPath, outBase, [width, height]) {
  const chrome = browserPath();
  if (!chrome) throw new Error("No Chrome/Chromium found for thumbnails; set CHROMIUM_PATH");
  const scale = Math.min(thumbWidth / width, 2);
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const dir = dirname(svgPath);
  const wrap = join(dirname(svgPath), ".gallery-thumb.html");
  writeFileSync(wrap, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff}img{display:block;width:100vw;height:100vh}</style><img src="${svgPath.split(/[\\/]/).pop()}">`, "utf8");
  const png = join(tmpdir(), `${outBase.split(/[\\/]/).pop()}-${process.pid}.png`);
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${w},${h}`, `--screenshot=${png}`, `file:///${wrap.replace(/\\/g, "/")}`], { stdio: "ignore" });
  rmSync(wrap, { force: true });
  const webp = join(assets, `${outBase.split(/[\\/]/).pop()}.webp`);
  try {
    execFileSync("python", ["-c", `from PIL import Image\nim=Image.open(r'${png}')\nim.convert('RGB').save(r'${webp}','WEBP',quality=88,method=6)`], { stdio: "ignore" });
    return { file: webp, width: w, height: h };
  } catch (error) {
    const fallback = join(assets, `${outBase.split(/[\\/]/).pop()}.png`);
    writeFileSync(fallback, readFileSync(png));
    return { file: fallback, width: w, height: h };
  } finally {
    rmSync(png, { force: true });
  }
}

function meta(id, category) {
  const legacyCase = legacy.find((c) => c.id === id);
  if (legacyCase) {
    const fallback = originals.find((c) => c.id === id);
    return {
      title: legacyCase.title,
      venue: legacyCase.venue,
      year: legacyCase.year,
      figure: legacyCase.figure_number,
      paper: legacyCase.paper_url || fallback?.paper || null,
    };
  }
  const hd = originals.find((c) => c.id === id);
  if (!hd) throw new Error(`No manifest entry for ${id}`);
  const match = /^([a-z]+)(\d{4})/.exec(hd.gallery_id || "");
  return {
    title: hd.title,
    venue: match ? venueName[match[1]] || match[1].toUpperCase() : "",
    year: match ? Number(match[2]) : "",
    figure: Number((/-fig(\d+)/.exec(hd.gallery_id) || [])[1] || 1),
    paper: hd.paper || null,
  };
}

const evaluated = report.cases.filter((c) => c.candidate_present && c.compile_ok && c.metrics);
if (!evaluated.length) throw new Error("No evaluated replicas in docs/validation/originals/report.json");

// Three representatives per figure type keep the gallery and the committed assets small. Prefer
// passing cases, one legacy public-benchmark entry and one HD entry first, then the best SSIM;
// fill from the remaining cases only when a type has fewer than three passing ones.
function representative(group) {
  const bySsim = (a, b) => b.metrics.ssim - a.metrics.ssim;
  const passing = group.filter((c) => c.pixel_gate === true).sort(bySsim);
  const picked = [];
  const take = (c) => {
    if (c && !picked.includes(c) && picked.length < 3) picked.push(c);
  };
  take(passing.find((c) => !c.id.startsWith("HD")));
  take(passing.find((c) => c.id.startsWith("HD")));
  for (const c of passing) take(c);
  if (picked.length < 3) for (const c of group.slice().sort(bySsim)) take(c);
  return picked.sort((a, b) => Number(b.pixel_gate === true) - Number(a.pixel_gate === true) || b.metrics.ssim - a.metrics.ssim);
}

const selected = types.flatMap((t) => representative(evaluated.filter((c) => c.category === t.key)));
mkdirSync(assets, { recursive: true });

const cases = [];
for (const c of selected) {
  const info = meta(c.id, c.category);
  const candidate = join(root, "benchmark/candidates", `${c.id}.scene.json`);
  const candidateMeta = JSON.parse(readFileSync(candidate, "utf8")).metadata || {};
  const metricsStale = (candidateMeta.source === "DrawingML") !== (c.method === "paired_pptx_conversion");
  const svg = join(assets, `${c.id}.svg`);
  execFileSync(process.execPath, [join(root, "bin/scene.mjs"), candidate, "-o", svg], { cwd: root, stdio: "ignore" });
  const size = sceneBox(svg) || c.reference_size;
  const rendered = thumb(svg, c.id, size);
  const refThumb = join(root, "docs/gallery", `${c.id}.webp`);
  const hasReferenceThumb = existsSync(refThumb);
  cases.push({
    id: c.id,
    type: c.category,
    title: info.title,
    venue: info.venue,
    year: info.year,
    figure: info.figure,
    paper: info.paper,
    split: c.split,
    mode: c.mode,
    rasterImages: c.compile.counts.images || 0,
    nodes: c.compile.counts.nodes || 0,
    aspect: Number((size[0] / size[1]).toFixed(3)),
    metrics: { ssim: c.metrics.ssim, iou: c.metrics.foreground_iou, mae: c.metrics.mae },
    gate: c.pixel_gate === true,
    structureGate: c.structure_gate !== false,
    gateStatus: c.status,
    metricsStale,
    humanReview: c.human_review,
    source: `benchmark/candidates/${c.id}.scene.json`,
    reference: { thumb: hasReferenceThumb ? `docs/gallery/${c.id}.webp` : null, size: c.reference_size },
    replica: { svg: `docs/assets/benchmark/${c.id}.svg`, thumb: rendered.file.replace(/\\/g, "/").replace(`${root.replace(/\\/g, "/")}/`, ""), size: [rendered.width, rendered.height] },
    svgBytes: statSync(svg).size,
  });
}

cases.sort((a, b) => types.findIndex((t) => t.key === a.type) - types.findIndex((t) => t.key === b.type) || Number(b.gate) - Number(a.gate) || b.metrics.ssim - a.metrics.ssim);

const keep = new Set(cases.flatMap((c) => [`${c.id}.svg`, `${c.id}.webp`]));
for (const name of readdirSync(assets)) {
  if (/\.(svg|webp)$/.test(name) && !keep.has(name)) rmSync(join(assets, name), { force: true });
}

writeFileSync(join(assets, "index.json"), JSON.stringify({
  generatedFrom: ["docs/validation/originals/report.json", "benchmark/manifest.json", "benchmark/originals/manifest.json"],
  note: "Pixel gate pass is an engineering threshold, not scientific semantic approval. human_review pending unless recorded in the report. The gallery shows up to three representatives per figure type; the full evaluation lives in docs/validation/originals/report.json.",
  totals: { evaluated: evaluated.length, passed: evaluated.filter((c) => c.pixel_gate === true).length, shown: cases.length },
  gate: { passed: cases.filter((c) => c.gate).length, total: cases.length },
  types: types.map((t) => ({ ...t, count: cases.filter((c) => c.type === t.key).length, passed: cases.filter((c) => c.type === t.key && c.gate).length })),
  cases,
}, null, 2) + "\n", "utf8");

function card(c) {
  const hasRef = Boolean(c.reference.thumb);
  const [refWidth, replicaWidth] = !hasRef ? [0, 100] : c.aspect >= 2.2 ? [20, 80] : c.aspect >= 1.55 ? [25, 75] : [30, 70];
  const mode = c.mode === "mixed" ? `混合（${c.rasterImages} 张位图）` : "纯矢量";
  const badge = !c.structureGate
    ? "✗ 结构门禁未过：可编辑文本 / 图元数量不足，没有重建出结构"
    : c.gate
      ? "✅ 像素门禁通过 · 人工复核待定"
      : "△ 未达像素门禁";
  const structureNote = c.structureGate ? "" : "（结构门禁未过，不视作重建）";
  const staleNote = c.metricsStale ? "（候选已替换，指标待重评）" : "";
  const metrics = `SSIM ${c.metrics.ssim.toFixed(3)} / IoU ${c.metrics.iou.toFixed(3)} / MAE ${c.metrics.mae.toFixed(3)}${structureNote}${staleNote}`;
  const links = [`<a href="${c.source}">源码</a>`, c.paper ? `<a href="${c.paper}">论文</a>` : null].filter(Boolean).join(" · ");
  const refNote = hasRef ? "" : " · 参考缩略未随包（锁哈希见 benchmark/reference-lock.json）";
  const refCell = hasRef
    ? `<td width="${refWidth}%" align="center" valign="middle"><a href="${c.reference.thumb}"><img src="${c.reference.thumb}" width="100%" alt="${c.id} 参考图：${c.title}"></a><br><sub>参考 · ${c.venue} ${c.year} · Fig. ${c.figure}</sub></td>`
    : "";
  return [
    `<table width="100%">`,
    `<tr>`,
    refCell,
    `<td width="${replicaWidth}%" align="center" valign="middle"><a href="${c.replica.svg}"><img src="${c.replica.thumb}" width="100%" alt="${c.id} 复刻：${c.title}"></a><br><sub>复刻 · ${badge}</sub></td>`,
    `</tr>`,
    `<tr><td colspan="2"><sub><b>${c.id}</b> ${c.title.replace(/\|/g, "\\|")} · ${mode} · ${metrics} · ${c.nodes} 节点 · ${links}${refNote}</sub></td></tr>`,
    `</table>`,
  ].join("\n");
}

const block = [];
const passed = cases.filter((c) => c.gate).length;
const stale = cases.filter((c) => c.metricsStale);
const byType = types
  .map((t) => {
    const group = cases.filter((c) => c.type === t.key);
    return group.length ? `\`${t.key}\` ${group.length}` : null;
  })
  .filter(Boolean)
  .join(" · ");
block.push(`本页每种图型取 3 例代表性复刻，共 **${cases.length} 例**（${byType}），全部由 \`.scene.json\` 源码编译、按原图尺寸出图；其中 **${passed} 例**通过像素门禁。完整评测覆盖 ${evaluated.length} 例、${evaluated.filter((c) => c.pixel_gate === true).length} 例过门禁，逐项分数与未入册案例见 [\`docs/validation/originals/report.json\`](docs/validation/originals/report.json)。左为画廊参考缩略，右为 Semagram 复刻。指标 SSIM / 前景 IoU / 归一化 MAE 与门禁结论逐项读自 report.json，机器可读清单见 [\`docs/assets/benchmark/index.json\`](docs/assets/benchmark/index.json)，图型定义与配色经验见[六种图型语法](#-六种图型语法)。`);
block.push(`>`);
block.push(`> **像素门禁通过不等于科学语义正确**：thresholds 仍是工程阈值，独立人工复核 0 例通过。结构门禁未过的案例（可编辑文本 / 图元数量不足，例如把整张位图当成画布）即使像素接近满分也判失败，卡片里单独标出。参考图版权归原作者与会议所有，此处仅作版式对照，不嵌入任何交付物。`);
block.push(`>`);
block.push(`> 本页只用 \`report.json\` 的 SSIM / 前景 IoU / 归一化 MAE 一套口径，重建命令 \`npm run gallery:benchmark\`。仓库另有 \`meanAbs\` 口径的 A/B 记录（\`docs/validation/benchmark_ab/\`），两套指标不可混读、不可相加。`);
if (stale.length) {
  block.push(`>`);
  block.push(`> 标注「候选已替换，指标待重评」的 ${stale.length} 例（${stale.map((c) => c.id).join(" · ")}）：这些源码被换成了 PPTX 对象级转换版本，图上呈现的是新候选，而报告里的分数仍对应旧候选；能访问锁定参考图的环境里重跑 \`npm run benchmark:originals\` 后会自行对齐。`);
}
for (const t of types) {
  const group = cases.filter((c) => c.type === t.key);
  if (!group.length) continue;
  block.push("");
  block.push(`#### ${t.key} · ${t.zh}（${group.length} 例 · 门禁 ${group.filter((c) => c.gate).length}/${group.length}）`);
  block.push("");
  block.push(t.gist);
  block.push("");
  for (const c of group) block.push(card(c), "");
}
const generated = block.join("\n").replace(/\n{3,}/g, "\n\n");

function indexPage() {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const card = (c) => {
    const badge = !c.structureGate ? `<b class="fail">✗ 结构门禁未过</b>` : c.gate ? `<b class="pass">✅ 像素门禁通过</b>` : `<b class="fail">△ 未达像素门禁</b>`;
    const metrics = `<div class="metrics">SSIM ${c.metrics.ssim.toFixed(3)} · IoU ${c.metrics.iou.toFixed(3)} · MAE ${c.metrics.mae.toFixed(3)}${c.metricsStale ? " · <b>候选已替换，指标待重评</b>" : ""}</div>`;
    const reference = c.reference.thumb ? `../${c.reference.thumb}` : null;
    const images = `<div class="pair">${reference ? `<a href="${reference}"><img src="${reference}" alt="${c.id} 参考图"></a>` : `<div class="pending">参考缩略未随包</div>`}<a href="../${c.replica.svg}"><img src="../${c.replica.thumb}" alt="${c.id} 复刻"></a></div>`;
    return `<article><small>${c.id} · ${c.venue} ${c.year} · ${c.type} · ${c.split}</small><h3>${esc(c.title)}</h3>${images}${metrics}<div class="status">${badge} · <a href="../${c.source}">源码</a> · <a href="../${c.replica.svg}">全尺寸 SVG</a>${c.paper ? ` · <a href="${c.paper}" target="_blank" rel="noopener">论文</a>` : ""}</div></article>`;
  };
  const sections = types
    .map((t) => {
      const group = cases.filter((c) => c.type === t.key);
      if (!group.length) return "";
      const all = evaluated.filter((c) => c.category === t.key);
      return `<h2>${t.key} · ${t.zh} <span class="muted">展示 ${group.length} / 评测 ${all.length} · 门禁 ${all.filter((c) => c.pixel_gate === true).length}/${all.length}</span></h2><section>${group.map(card).join("")}</section>`;
    })
    .join("\n");
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Semagram 公开科研主图基准</title><style>body{font:15px system-ui,sans-serif;color:#23364b;background:#f4f6fa;margin:0}main{max-width:1300px;margin:auto;padding:26px}h1{font-size:26px}h2{font-size:17px;margin:28px 0 10px;border-bottom:1px solid #d9e2eb;padding-bottom:6px}p{line-height:1.55}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px}article{background:white;border:1px solid #d9e2eb;border-radius:9px;padding:14px}h3{font-size:15px;margin:8px 0;line-height:1.35}small,.muted{color:#63758a}a{color:#285b92}.pair{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;margin:8px 0}.pair img,.single{display:block;width:100%;border:1px solid #e1e7ef;background:white;margin:8px 0}.pending{grid-column:1/-1;padding:26px;text-align:center;border:1px dashed #c9d5e0;color:#708399;border-radius:6px}.metrics{font-variant-numeric:tabular-nums;font-size:13px;color:#3d5165}.status{font-size:13px;margin-top:4px}.pass{color:#166534}.fail{color:#b45309}</style><main><h1>Semagram 公开科研主图基准</h1><p>${report.selected} 例公开论文 Figure 1 已锁定参考缩略；<b>${evaluated.length}</b> 例已由 <code>.scene.json</code> 源码复刻并完成像素评测，其中 <b>${evaluated.filter((c) => c.pixel_gate === true).length}</b> 例通过像素门禁；独立人工复核 <b>${report.reviewed}</b> 例通过。本页每种图型展示 3 例代表性复刻（共 <b>${cases.length}</b> 例），完整评测见 <a href="../docs/validation/originals/report.json">report.json</a>。像素门禁是工程阈值，不代表科学语义正确。<a href="../README.md#benchmark-复刻按图型">README 复刻画廊（按图型）</a> · <a href="README.md">基准说明</a> · <a href="manifest.json">机器可读清单</a> · <a href="../docs/assets/benchmark/index.json">渲染索引</a> · <a href="../semagram_scene.html">Scene Studio</a></p>
${sections}
</main></html>
`;
}

const readmePath = join(root, "README.md");
if (process.argv.includes("--page")) {
  writeFileSync(join(root, "benchmark/index.html"), indexPage(), "utf8");
  console.log("Updated benchmark/index.html");
}
if (process.argv.includes("--readme")) {
  const readme = readFileSync(readmePath, "utf8");
  const start = "<!-- bench-gallery:start -->";
  const end = "<!-- bench-gallery:end -->";
  const from = readme.indexOf(start);
  const to = readme.indexOf(end);
  if (from < 0 || to < from) throw new Error("README markers not found");
  const next = readme.slice(0, from + start.length) + "\n" + generated + "\n" + readme.slice(to);
  writeFileSync(readmePath, next, "utf8");
  console.log(`Updated README gallery block (${generated.length} chars)`);
}

console.log(JSON.stringify({ replicas: cases.length, passed: cases.filter((c) => c.gate).length, svgMB: +(cases.reduce((sum, c) => sum + c.svgBytes, 0) / 1048576).toFixed(2), thumbKB: cases.reduce((sum, c) => sum + statSync(join(root, c.replica.thumb)).size, 0) / 1024 | 0 }));
