#!/usr/bin/env node
// Build the bundled Top-Venue Reference Atlas for the semagram-figure skill:
//   skills/semagram-figure/references/venue-catalog.json
//   skills/semagram-figure/references/atlas/<ID>.webp  (lightweight previews)
// Source metadata: benchmark/originals/manifest.json (45 top-venue figures).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "benchmark/originals/manifest.json"), "utf8"));
const missingOriginals = manifest.cases.filter(c => c.image_file && !fs.existsSync(path.join(root, "benchmark/originals", c.image_file)));
if (missingOriginals.length) { console.error("build_atlas is maintainer-only: " + missingOriginals.length + " reference originals are not in the public repo (benchmark/originals images are gitignored). Shipped atlas thumbnails already live in skills/semagram-figure/references/atlas."); process.exit(2); }
const refDir = path.join(root, "skills/semagram-figure/references");
const atlasDir = path.join(refDir, "atlas");
fs.mkdirSync(atlasDir, { recursive: true });

const venueNames = { acl: "ACL", neurips: "NeurIPS", icml: "ICML", iclr: "ICLR", aaai: "AAAI", cvpr: "CVPR", iccv: "ICCV", eccv: "ECCV", emnlp: "EMNLP", naacl: "NAACL" };
const stop = new Set("a an the of for with and or in on to via from by using towards toward is are as at under into over its their this that these those do does how what which when where who why can be we our it not no more than most from".split(" "));
const tagRules = [
  [/agent|planning|planner|tool|skill|act|action/i, ["agent", "planning"]],
  [/memory|retriev/i, ["memory", "retrieval"]],
  [/rag\b|retrieval-augmented/i, ["rag", "retrieval"]],
  [/multimodal|vision-language|vlm|lvlm|image-text/i, ["multimodal", "vlm"]],
  [/diffusion|text-to-image|text-to-3d|generative/i, ["diffusion", "generative"]],
  [/speech|tts|prosody|audio/i, ["speech", "audio"]],
  [/3d|4d|pose|point cloud|canonical/i, ["3d", "geometry"]],
  [/medical|clinical|biomedical|health/i, ["medical", "clinical"]],
  [/benchmark|survey|evaluat|taxonomy/i, ["benchmark", "evaluation"]],
  [/reasoning|math|mathematical|multi-hop/i, ["reasoning"]],
  [/knowledge|editing|factual|recall/i, ["knowledge"]],
  [/video|streaming|frame/i, ["video", "streaming"]],
  [/chart|caption|table/i, ["chart", "vision-language"]],
  [/federated/i, ["federated"]],
  [/distillation|preference|alignment|dpo/i, ["alignment", "training"]],
  [/image generation|text-to-image/i, ["image-generation"]],
  [/pde|multiphysics|simulation/i, ["scientific", "simulation"]],
  [/code|executable/i, ["code"]],
  [/token|merge|efficient|compress|squeez/i, ["efficiency", "tokens"]],
  [/vision|foundation model|representation/i, ["vision", "representation"]],
  [/autonomous driving|vla|robot/i, ["robotics", "vla"]],
  [/search/i, ["search", "retrieval"]],
  [/multilingual/i, ["multilingual"]],
];
function parseVenue(galleryId) {
  const m = /^([a-z]+)(\d{4})/.exec(galleryId || "");
  if (!m) return { venue: "TopConf", year: 0 };
  return { venue: venueNames[m[1]] || m[1].toUpperCase(), year: Number(m[2]) };
}
function tagsOf(c, venue) {
  const text = `${c.title} ${c.pattern}`;
  const set = new Set([c.pattern]);
  for (const w of c.title.toLowerCase().replace(/[^a-z0-9\- ]/g, " ").split(/\s+/)) {
    if (w.length > 2 && !stop.has(w) && !/^\d+$/.test(w)) set.add(w.replace(/s$/, ""));
  }
  for (const [re, tags] of tagRules) if (re.test(text)) for (const t of tags) set.add(t);
  return [...set].slice(0, 18);
}
const ffmpeg = process.platform === "win32" ? "ffmpeg" : "ffmpeg";
let built = 0, missing = 0;
const cases = [];
for (const c of manifest.cases) {
  const { venue, year } = parseVenue(c.gallery_id);
  const src = path.join(root, "benchmark/originals", c.image_file || "");
  const previewRel = `atlas/${c.id}.webp`;
  const previewAbs = path.join(refDir, previewRel);
  if (c.image_file && fs.existsSync(src)) {
    const r = spawnSync(ffmpeg, ["-y", "-v", "error", "-i", src, "-vf", "scale='min(520,iw)':-2", "-quality", "72", previewAbs], { encoding: "utf8" });
    if (r.status === 0 && fs.existsSync(previewAbs)) built++;
    else { missing++; console.warn(`preview failed for ${c.id}: ${String(r.stderr || "").slice(0, 160)}`); }
  } else missing++;
  cases.push({
    id: c.id, venue, year, pattern: c.pattern, title: c.title,
    size: c.size, tags: tagsOf(c, venue),
    image: fs.existsSync(previewAbs) ? previewRel : null,
    image_url: c.image_url || null, paper: c.paper || null, pdf: c.pdf || null,
    source_image: `benchmark/originals/${c.image_file || ""}`,
  });
}
const catalog = {
  version: "1.0",
  source: "Semagram Top-Venue Reference Atlas: 45 figures from NeurIPS / ICML / ICLR / ACL / AAAI / CVPR (metadata from benchmark/originals/manifest.json).",
  licenseNote: "参考图仅用于版式、配色与信息层级的参考设计（reference-guided design），不得把参考图或其裁切件嵌入交付物；原图版权归原作者与会议所有。",
  patterns: {
    architecture: "模型架构图：输入/输出与编码器-解码器或模块堆叠，强调张量形状、模块内部结构与数据流。",
    framework: "方法总览框架图：左右分栏或分区卡片，输入→核心方法→输出，常带图例、训练/推理分支与颜色编码。",
    pipeline: "流程图：3–5 个编号阶段横向或网格排布，阶段间用箭头连接，每阶段含小示意与要点列表。",
    conceptual: "概念/动机示意图：左右对比（baseline vs ours）或问题-方法-效果三段，强调直觉而非完整系统。",
    teaser: "Teaser 图：挑战/动机 + 核心思路 + 效果示例，通常 2–3 个视觉块并置。",
    taxonomy: "分类体系/综述图：树状或矩阵分组，层级清晰、节点等宽、连接线规整。",
  },
  cases,
};
fs.writeFileSync(path.join(refDir, "venue-catalog.json"), JSON.stringify(catalog, null, 2) + "\n", "utf8");
console.log(`Wrote venue-catalog.json (${cases.length} cases); previews built=${built} missing=${missing}`);
