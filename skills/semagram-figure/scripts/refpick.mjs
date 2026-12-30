#!/usr/bin/env node
// Pick the most relevant top-venue reference figure(s) for a paper/idea brief from the bundled
// Top-Venue Reference Atlas (45 figures: NeurIPS / ICML / ICLR / ACL / AAAI / CVPR).
// Usage: node refpick.mjs --brief brief.json [--k 3] [--pattern framework] [--json]
//        node refpick.mjs --pdf paper.pdf | --file idea.txt | --text "..."  (builds the brief on the fly)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, findRoot } from "./_lib.mjs";
import { buildBrief, extractPdfText } from "./paper_brief.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(here, "..");
const catalogPath = path.join(skillDir, "references", "venue-catalog.json");
const skeletonsPath = path.join(skillDir, "references", "venue-skeletons.json");
const STOP = new Set("a an the of for with and or in on to via from by using towards toward is are was were be been being as at under into over its their this that these those do does did how what which when where who why can could may might will would should we our it not no more most than then also such only both each any all some other new proposed propose method methods model models approach approaches paper work results show shows shown based use used uses using into across within without between among through".split(" "));
const SYN = {
  llm: ["language", "agent"], mllm: ["multimodal", "language"], vlm: ["vision", "language", "multimodal"],
  rag: ["retrieval", "search"], agent: ["planning", "tool", "action"], memory: ["retrieval", "state", "streaming"],
  benchmark: ["evaluation", "survey"], reasoning: ["thinking", "chain"], distillation: ["training", "alignment"],
  tts: ["speech", "audio"], pose: ["3d", "geometry"], image: ["vision", "generation"],
};

function stem(w) { return /ies$/.test(w) && w.length > 4 ? w.slice(0, -3) + "y" : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w; }
function tokens(text) {
  const out = new Map();
  for (const raw of String(text || "").toLowerCase().match(/[a-z][a-z0-9\-]{2,}/g) || []) {
    const w = stem(raw);
    if (w.length < 3 || STOP.has(w) || STOP.has(raw) || /^\d+$/.test(w)) continue;
    out.set(w, (out.get(w) || 0) + 1);
  }
  return out;
}
function resolveCase(c, root) {
  const preview = c.image ? path.join(skillDir, "references", c.image) : null;
  let image = null;
  if (root && c.source_image) {
    const p = path.join(root, c.source_image);
    if (fs.existsSync(p)) image = p;
  }
  return {
    id: c.id, venue: c.venue, year: c.year, pattern: c.pattern, title: c.title, size: c.size,
    tags: c.tags, preview: preview && fs.existsSync(preview) ? preview : null, image,
    image_url: c.image_url, paper: c.paper, pdf: c.pdf,
  };
}
export function pickReferences(brief, catalog, { k = 3, pattern = null, root = null } = {}) {
  const cases = catalog.cases;
  const N = cases.length;
  const docs = cases.map((c) => {
    const titleToks = tokens(c.title);
    const tagToks = new Set((c.tags || []).map((t) => stem(String(t).toLowerCase())));
    const all = new Set([...titleToks.keys(), ...tagToks, c.pattern]);
    return { c, titleToks, tagToks, all, titleNorm: ` ${c.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} ` };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.all) df.set(t, (df.get(t) || 0) + 1);
  const idf = (t) => Math.log(1 + N / (1 + (df.get(t) || 0)));

  const qToks = new Map();
  const addTokens = (text, base) => { for (const [t, n] of tokens(text)) qToks.set(t, (qToks.get(t) || 0) + base * Math.min(3, n)); };
  addTokens(brief.title, 2.4);
  addTokens((brief.keywords || []).join(" "), 1.1);
  addTokens([brief.abstract, brief.methodExcerpt, brief.figureCaption].join(" "), 0.45);
  for (const h of brief.domainHints || []) { const t = stem(String(h).toLowerCase()); qToks.set(t, (qToks.get(t) || 0) + 1.5); }
  const expanded = new Map(qToks);
  for (const [t, n] of qToks) for (const s of SYN[t] || []) if (!expanded.has(s)) expanded.set(s, 0.6);
  const qTitle = ` ${String(brief.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
  const qBigrams = new Set();
  const qWords = qTitle.trim().split(/\s+/).filter(Boolean);
  for (let i = 0; i + 1 < qWords.length; i++) qBigrams.add(qWords[i] + " " + qWords[i + 1]);
  const rec = new Set(brief.recommendedPatterns || []);
  const patternGuess = pattern || brief.patternGuess || "framework";
  // An explicit --pattern is a hard filter: when the caller says the figure is an architecture,
  // a taxonomy skeleton whose tags happen to match the topic must not outrank every architecture
  // case (Round 44 blind runs kept getting taxonomy/teaser skeletons for architecture papers).
  const explicitPattern = pattern ? String(pattern).toLowerCase() : null;
  const explicitPool = explicitPattern ? cases.filter((c) => String(c.pattern).toLowerCase() === explicitPattern).length : 0;

  const scored = docs.map((d) => {
    let score = 0;
    const matched = [];
    for (const [t, n] of expanded) {
      if (!d.all.has(t)) continue;
      const titleHit = d.titleToks.has(t);
      const w = idf(t) * (0.55 + Math.min(3, n) * 0.35) * (titleHit ? 1.25 : 0.85);
      score += w;
      matched.push({ term: t, weight: Number(w.toFixed(2)), where: titleHit ? "title" : "tags" });
    }
    for (const bg of qBigrams) if (d.titleNorm.includes(bg)) score += 1.4;
    let patternReason = "";
    if (d.c.pattern === patternGuess) { score += 3.2; patternReason = `pattern=${d.c.pattern}（与建议图型一致）`; }
    else if (rec.has(d.c.pattern)) { score += 1.4; patternReason = `pattern=${d.c.pattern}（备选图型）`; }
    if (explicitPattern && explicitPool >= 3 && String(d.c.pattern).toLowerCase() !== explicitPattern) score *= 0.25;
    if (d.c.year) score += Math.min(0.5, Math.max(0, (d.c.year - 2020) * 0.05));
    matched.sort((a, b) => b.weight - a.weight);
    const reasons = [];
    if (matched.length) reasons.push("主题匹配: " + matched.slice(0, 6).map((m) => m.term).join(", "));
    if (patternReason) reasons.push(patternReason);
    return { ...resolveCase(d.c, root), rawScore: score, matched: matched.slice(0, 8), reasons };
  }).sort((a, b) => b.rawScore - a.rawScore || (b.year || 0) - (a.year || 0));
  const max = scored[0]?.rawScore || 1;
  const guidance = catalog.patterns || {};
  // Skeleton diversity: three different papers kept landing on the same 2-column reference because
  // the top-k list was filled with near-identical skeletons (same pattern, same column/panel layout,
  // same leading tone). Prefer one candidate per skeleton signature, then backfill with the rest.
  let skelById = {};
  try {
    const sj = JSON.parse(fs.readFileSync(skeletonsPath, "utf8"));
    for (const sk of sj.skeletons || []) skelById[sk.id] = sk;
  } catch (_) { skelById = {}; }
  const skelSig = (r) => {
    const sk = skelById[r.id];
    if (!sk) return r.pattern || "";
    return `${r.pattern}|c${sk.columns || 0}|p${(sk.panels || []).length}|t${(sk.tones || [])[0] || "-"}`;
  };
  const limit = Math.max(1, k);
  const picked = [], used = new Set(), rest = [];
  for (const r of scored) {
    if (picked.length >= limit) { rest.push(r); continue; }
    const sig = skelSig(r);
    if (used.has(sig)) { rest.push(r); continue; }
    used.add(sig); picked.push(r);
  }
  for (const r of rest) { if (picked.length >= limit) break; picked.push(r); }
  return picked.slice(0, limit).map((r, i) => ({
    rank: i + 1, id: r.id, venue: r.venue, year: r.year, pattern: r.pattern, title: r.title,
    score: Number(r.rawScore.toFixed(2)), match: Number((r.rawScore / max).toFixed(3)),
    matched: r.matched, reasons: r.reasons,
    size: r.size, preview: r.preview, image: r.image, image_url: r.image_url, paper: r.paper, pdf: r.pdf,
    skeleton: skelById[r.id] ? { columns: skelById[r.id].columns, panels: (skelById[r.id].panels || []).length, aspect: skelById[r.id].aspect, tones: skelById[r.id].tones || [] } : null,
    designGuide: guidance[r.pattern] || "",
    alternatives: visualEncodings(typeof brief==='string'?brief:JSON.stringify(brief)),
  }));
}
export function visualEncodings(brief) {
  const rules=[
    [/时间|时序|temporal|history|evolv/i,'时间演化','同轴快照序列','事件轨迹与局部放大','避免把相关性标成因果'],
    [/聚合|汇聚|aggregat|fusion|merge/i,'聚合','多路汇聚图','输入与输出贡献矩阵','无定量依据时不要用线宽表达权重'],
    [/筛选|排序|filter|rank|top.k/i,'筛选','候选集合逐步收缩','排名变化连线图','保留被过滤对象的去向'],
    [/层级|hierarch|nested/i,'层级','嵌套包含','分层树','勿将包含关系误画为时间顺序']
  ];
  return rules.filter(([re])=>re.test(brief)).map(([,meaning,a,b,caution])=>({meaning,layouts:[a,b],caution}));
}
export function loadCatalog() {
  if (!fs.existsSync(catalogPath)) throw new Error("Venue catalog not found: " + catalogPath);
  return JSON.parse(fs.readFileSync(catalogPath, "utf8"));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    let brief;
    if (opts.brief) brief = JSON.parse(fs.readFileSync(path.resolve(String(opts.brief)), "utf8"));
    else if (opts.pdf) {
      const file = path.resolve(String(opts.pdf));
      brief = buildBrief({ text: extractPdfText(file, 6), title: opts.title ? String(opts.title) : undefined, source: file, kind: "pdf" });
    } else if (opts.file || opts.text) {
      const file = opts.file ? path.resolve(String(opts.file)) : null;
      const raw = file ? fs.readFileSync(file, "utf8") : String(opts.text);
      brief = buildBrief({ text: raw, title: opts.title ? String(opts.title) : undefined, source: file || "inline-text", kind: "idea" });
    } else throw new Error("Provide --brief brief.json, --pdf paper.pdf, --file idea.txt or --text \"...\"");
    const catalog = loadCatalog();
    let root = null; try { root = findRoot(); } catch {}
    const picks = pickReferences(brief, catalog, { k: Math.min(10, Math.max(1, Number(opts.k || 3))), pattern: opts.pattern ? String(opts.pattern) : null, root });
    if (opts.json) console.log(JSON.stringify({ briefTitle: brief.title, patternGuess: brief.patternGuess, picks }));
    else {
      console.log(`brief: ${brief.title} · pattern=${brief.patternGuess}`);
      for (const p of picks) {
        console.log(`#${p.rank} ${p.id} ${p.venue} ${p.year || ""} · ${p.pattern} · score ${p.score} (${p.match})`);
        console.log(`   ${p.title}`);
        if (p.matched.length) console.log(`   matched: ${p.matched.slice(0, 6).map((m) => m.term).join(", ")}`);
        if (p.preview) console.log(`   preview: ${p.preview}`);
        if (p.image) console.log(`   image: ${p.image}`);
        if (p.paper) console.log(`   paper: ${p.paper}`);
      }
      console.log("license: 参考图仅用于版式/配色/信息层级参考设计，不嵌入交付物。");
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
