#!/usr/bin/env node
// Paper / idea -> compact figure brief (title, abstract, method excerpt, keywords, pattern hints).
// Used by the reference-guided design workflow (paper-to-figure). Output is small (~2-5 KB), not the whole paper.
// Usage: node paper_brief.mjs --pdf paper.pdf [--max-pages 6] [--out brief.json] [--json]
//        node paper_brief.mjs --file idea.txt [--title "..."] [--out brief.json]
//        node paper_brief.mjs --text "method / idea description ..." [--out brief.json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, run, which, ensureDir, findRoot } from "./_lib.mjs";

const STOP = new Set("a an the of for with and or in on to via from by using towards toward is are was were be been being as at under into over its their this that these those do does did how what which when where who why can could may might will would should we our it not no more most than then also such can not only both each any all some other new proposed propose method methods model models approach approaches paper work results show shows shown based use used uses using".split(" "));

function trim(s, n) {
  s = String(s || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}
function cleanText(s) {
  return String(s || "").replace(/\r/g, "").replace(/-\n(?=[a-z])/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
function findPython() {
  const cands = [process.env.SEMAGRAM_PYTHON, "python", "python3"];
  try {
    const root = findRoot();
    cands.push(path.join(root, ".venv", "Scripts", "python.exe"), path.join(root, ".venv", "bin", "python"));
  } catch {}
  return cands.filter((p) => p && (path.isAbsolute(p) ? fs.existsSync(p) : which(p)));
}
export function extractPdfText(file, maxPages = 6) {
  const pdftotext = which("pdftotext");
  if (pdftotext) {
    const r = run(pdftotext, ["-f", "1", "-l", String(maxPages), file, "-"], { timeout: 60000 });
    if (r.status === 0 && r.stdout.trim().length > 200) return r.stdout;
  }
  const code = `import sys
try:
    import fitz
    doc = fitz.open(sys.argv[1])
    print("\\n".join(doc[i].get_text() for i in range(min(len(doc), int(sys.argv[2])))))
except Exception as e1:
    try:
        from pypdf import PdfReader
        r = PdfReader(sys.argv[1])
        print("\\n".join((r.pages[i].extract_text() or "") for i in range(min(len(r.pages), int(sys.argv[2])))))
    except Exception as e2:
        sys.stderr.write(str(e1) + " / " + str(e2)); sys.exit(1)`;
  for (const py of findPython()) {
    const r = run(py, ["-c", code, file, String(maxPages)], { timeout: 60000 });
    if (r.status === 0 && r.stdout.trim().length > 200) return r.stdout;
  }
  throw new Error("Cannot extract PDF text: install pdftotext (poppler) or Python PyMuPDF/pypdf, or convert the PDF to text and use --file / --text");
}
function extractAbstract(text) {
  const lines = text.split("\n");
  let i = lines.findIndex((l) => /^\s*abstract\b/i.test(l));
  if (i >= 0) {
    const rest = lines[i].replace(/^\s*abstract\b[\s:.\-]*/i, "").trim();
    const out = rest ? [rest] : [];
    for (let j = i + 1; j < lines.length && out.join(" ").length < 2600; j++) {
      const t = lines[j].trim();
      if (/^(?:1\s*[.)]?\s*)?(?:introduction|keywords?|index terms)\b/i.test(t)) break;
      if (t) out.push(t);
    }
    if (out.join(" ").length > 80) return out.join(" ");
  }
  return text.slice(0, 2200);
}
function extractMethod(text) {
  const lines = text.split("\n");
  const endRe = /^(?:\d+\.?\s*)?(?:experiments?|experimental setup|results?|evaluation|conclusions?|discussion|related work|ablation(?: studies)?|limitations?|references)\b/i;
  const passes = [
    /^(?:\d+\.?\s*)?(?:method(?:ology)?|approach|proposed (?:method|framework|model|approach|system)|our (?:method|approach|framework|model|system)|method overview|framework overview|model architecture)\b/i,
    /^(?:\d+\.?\s*)?preliminaries\b/i,
  ];
  for (const startRe of passes) {
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!startRe.test(t) || t.length > 90) continue;
      const out = [t];
      for (let j = i + 1; j < lines.length && out.join(" ").length < 3600; j++) {
        const u = lines[j].trim();
        if (u && endRe.test(u) && u.length < 70) break;
        if (u) out.push(u);
      }
      if (out.join(" ").length > 250) return out.join(" ");
    }
  }
  const mid = Math.floor(text.length * 0.25);
  return text.slice(mid, mid + 3200);
}
function extractFigureCaption(text) {
  const m = /^\s*(?:figure|fig\.?)\s*1\s*[:.]\s*(.+)$/im.exec(text);
  if (!m) return "";
  return trim(m[1], 420);
}
function stemWord(w) { return /ies$/.test(w) && w.length > 4 ? w.slice(0, -3) + "y" : /s$/.test(w) && !/ss$/.test(w) && w.length > 3 ? w.slice(0, -1) : w; }
function keywordsOf(text) {
  const freq = new Map();
  for (const raw of text.toLowerCase().match(/[a-z][a-z0-9\-]{2,}/g) || []) {
    const w = stemWord(raw);
    if (w.length < 3 || STOP.has(w) || STOP.has(raw)) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  return [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 14).map(([w]) => w);
}
const DOMAIN_RULES = [
  [/\b(?:agent|agents|planning|planner|tool|tools|skill|skills)\b|智能体|规划|工具/i, ["agent", "planning"]],
  [/\b(?:memory|memories|episodic)\b|记忆/i, ["memory", "retrieval"]],
  [/\b(?:retrieval|rag|search|retriever)\b|检索/i, ["rag", "retrieval", "search"]],
  [/\b(?:multimodal|vision-language|vlm|lvlm)\b|多模态|视觉语言/i, ["multimodal", "vlm"]],
  [/\b(?:diffusion|generative|text-to-image)\b|扩散|生成/i, ["diffusion", "generative"]],
  [/\b(?:speech|tts|prosody|audio)\b|语音/i, ["speech", "audio"]],
  [/\b(?:3d|4d|pose)\b|point cloud|三维|点云/i, ["3d", "geometry"]],
  [/\b(?:medical|clinical|biomedical)\b|医学|临床/i, ["medical", "clinical"]],
  [/\b(?:benchmark|benchmarking|survey|taxonomy|evaluation|evaluate)\b|基准|评测|综述|分类/i, ["benchmark", "evaluation"]],
  [/\b(?:reasoning|math|mathematical|multi-hop)\b|推理|数学/i, ["reasoning"]],
  [/\b(?:knowledge|editing|factual)\b|知识/i, ["knowledge"]],
  [/\b(?:video|streaming)\b|视频/i, ["video", "streaming"]],
  [/\bfederated\b|联邦/i, ["federated"]],
  [/\b(?:distillation|preference|dpo|alignment)\b|蒸馏|对齐/i, ["alignment", "training"]],
  [/\b(?:robot|robotics|vla)\b|autonomous driving|机器人|自动驾驶/i, ["robotics", "vla"]],
  [/\b(?:code|executable)\b|代码/i, ["code"]],
  [/\b(?:efficient|efficiency|compress|compression|token merge|merge tokens)\b|加速|压缩|高效/i, ["efficiency", "tokens"]],
  [/\b(?:chart|charts|caption|captioning)\b|图表/i, ["chart"]],
];
const PATTERN_RULES = {
  architecture: [/\b(?:architect\w*|backbone|encoder|decoder|module|modules|layer|layers|network|transformer|attention)\b|模型架构|架构|网络结构/i, 3],
  framework: [/\b(?:framework|overview|overall|system|end-to-end)\b|整体框架|框架|总览|总体/i, 3],
  pipeline: [/\b(?:pipeline|stage|stages|step|steps|workflow|phase|phases|procedure)\b|流程|阶段|步骤/i, 2],
  taxonomy: [/\b(?:taxonomy|benchmark|benchmarking|survey|categor\w*)\b|分类体系|综述|评测体系|基准/i, 2],
  teaser: [/\b(?:teaser|motivation|challenge|challenges|motiv\w*)\b|挑战|动机/i, 1],
  conceptual: [/\b(?:concept|conceptual|intuition|insight|principle)\b|概念|直觉|原理|示意/i, 1],
};
function hintsOf(domainText, patternText) {
  const hints = new Set(), counts = {};
  for (const [re, tags] of DOMAIN_RULES) if (re.test(domainText)) for (const t of tags) hints.add(t);
  for (const [p, [re, w]] of Object.entries(PATTERN_RULES)) {
    const m = patternText.match(new RegExp(re.source, "gi"));
    counts[p] = m ? m.length * w : 0;
  }
  const ordered = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([p]) => p);
  const positive = ordered.filter((p) => counts[p] > 0);
  return { hints: [...hints], patterns: (positive.length ? positive : ["framework", "pipeline", "architecture"]).slice(0, 4), scores: counts };
}

function sectionLines(text) {
  const lines = text.split("\n");
  const headings = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.length > 80) continue;
    if (/^\d{1,2}(?:\.\d{1,2}){0,2}$/.test(t)) {
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      const nt = (lines[j] || "").trim();
      if (nt && j <= i + 3 && nt.length <= 70 && /^[A-Z]/.test(nt) && !/[.!?]$/.test(nt) && !/^\d/.test(nt) && !/^[A-Z0-9\-]{1,6}$/.test(nt)) {
        headings.push({ i: j, start: j + 1, num: t, title: nt });
        i = j;
        continue;
      }
    }
    const m = /^(\d+(?:\.\d+)*)\.?\s+([A-Z][A-Za-z0-9\-–—:,&()/ ]{2,70})$/.exec(t);
    if (m) headings.push({ i, start: i + 1, num: m[1], title: m[2].trim() });
    else if (/^(?:Method|Methodology|Approach|Preliminaries|Experiments?|Results?|Evaluation|Conclusion|Introduction|Related Work|Discussion|Limitations|Abstract)$/i.test(t)) headings.push({ i, start: i + 1, num: "", title: t });
  }
  return { lines, headings };
}
function extractSections(text) {
  const { lines, headings } = sectionLines(text);
  const out = [], seenTitles = new Set();
  for (let k = 0; k < headings.length && out.length < 9; k++) {
    const h = headings[k];
    const tkey = h.num + " " + h.title.toLowerCase();
    if (seenTitles.has(tkey)) continue;
    seenTitles.add(tkey);
    if (/^(?:introduction|related work|references|acknowledg|appendix|experiments?|results?|evaluation|conclusion|discussion|limitations?)$/i.test(h.title)) continue;
    if (!/^(?:method|approach|preliminaries|.*(?:knowledge|training|planning|module|model|framework|synthesis|summar|retriev|alignment|fusion|encoder|decoder|attention|objective|loss|inference|generation|construction|update|learning|prediction).*)$/i.test(h.title) && h.num.split(".").length < 2) continue;
    const end = k + 1 < headings.length ? headings[k + 1].i : lines.length;
    const body = lines.slice(h.start ?? h.i + 1, Math.min(end, (h.start ?? h.i + 1) + 22)).map((l) => l.trim()).filter(Boolean).join(" ");
    if (body.length < 40) continue;
    if (!h.num && out.some((o) => o.heading.replace(/^\d+(?:\.\d+)*\s+/, "").toLowerCase() === h.title.toLowerCase())) continue;
    if ((body.match(/\d+/g) || []).length > 14) continue;
    out.push({ heading: trim((h.num ? h.num + " " : "") + h.title, 90), excerpt: trim(body, 220) });
  }
  return out;
}
function extractEquations(text) {
  const out = [], seen = new Set();
  for (const raw of text.split(/\n/)) {
    const t = raw.trim().replace(/\s+/g, " ");
    if (t.length < 8 || t.length > 190) continue;
    if (!/[=≈≤≥∈∝→]/.test(t)) continue;
    if (/^[\d\s.,;:%()\-–—]+$/.test(t)) continue;
    if (!/[A-Za-zα-ωΑ-Ω]/.test(t)) continue;
    const k = t.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(t);
    if (out.length >= 8) break;
  }
  return out;
}
function extractCaptions(text) {
  const out = [];
  const re = /^\s*(?:figure|fig\.?|table)\s*(\d+)\s*[:.]\s*(.+)$/gim;
  let m;
  while ((m = re.exec(text)) && out.length < 6) {
    const body = trim(m[2].replace(/\s+/g, " "), 260);
    if (body.length > 12) out.push({ label: (/^t/i.test(m[0].trim()) ? "Table " : "Figure ") + m[1], text: body });
  }
  return out;
}
function extractResults(text) {
  const sentences = text.replace(/\n/g, " ").split(/(?<=[.!?])\s+/).map((s) => s.trim());
  const out = [], seen = new Set();
  for (const s of sentences) {
    if (s.length < 40 || s.length > 260) continue;
    if (!/(?:\d+(?:\.\d+)?\s*%|\+\s*\d|outperform|improve|improvement|gain|reduce|reduc|higher|lower|achiev|superior|better)/i.test(s)) continue;
    if (!/[A-Za-z]/.test(s)) continue;
    const k = s.toLowerCase().slice(0, 80);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(trim(s, 220));
    if (out.length >= 6) break;
  }
  return out;
}
function extractContributions(text) {
  const sentences = text.replace(/\n/g, " ").split(/(?<=[.!?])\s+/).map((s) => s.trim());
  const out = [], seen = new Set();
  for (const s of sentences) {
    if (s.length < 30 || s.length > 240) continue;
    if (!/\b(?:we|our)\b.{0,60}\b(?:propose|introduce|present|develop|design|build|construct|formulate|show|demonstrate)\b/i.test(s)) continue;
    const k = s.toLowerCase().slice(0, 80);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(trim(s, 200));
    if (out.length >= 5) break;
  }
  return out;
}

export function buildBrief({ text, title, source, kind }) {
  const cleaned = cleanText(text);
  const resolvedTitle = title || trim(cleaned.split("\n").find((l) => l.trim()) || "Untitled", 180);
  let body = cleaned;
  if (kind === "idea" && cleaned.startsWith(resolvedTitle)) body = cleaned.slice(resolvedTitle.length).trim() || cleaned;
  const abs = kind === "idea" ? body : extractAbstract(cleaned);
  const meth = kind === "idea" ? body : extractMethod(cleaned);
  const cap = kind === "idea" ? "" : extractFigureCaption(cleaned);
  const hintText = kind === "idea" ? `${resolvedTitle}\n${body}` : `${resolvedTitle}\n${abs}`;
  const { hints, patterns, scores } = hintsOf(hintText, `${resolvedTitle}\n${abs}${kind === "idea" ? "\n" + body : ""}`);
  const kws = [...new Set([...hints, ...keywordsOf(`${resolvedTitle}\n${abs}\n${meth}`)])].slice(0, 16);
  const full = kind === "idea" ? `${resolvedTitle}\n${body}` : cleaned;
  return {
    source, kind, title: resolvedTitle,
    abstract: trim(abs, 1300), methodExcerpt: trim(meth, 3200), figureCaption: trim(cap, 420),
    keywords: kws, domainHints: hints, patternGuess: patterns[0], recommendedPatterns: patterns,
    patternScores: scores,
    mechanism: {
      contributions: kind === "idea" ? extractContributions(body) : extractContributions(`${abs}\n${cleaned.slice(0, 9000)}`),
      sections: kind === "idea" ? [] : extractSections(cleaned).slice(0, 8),
      equations: extractEquations(kind === "idea" ? body : cleaned).slice(0, 8),
      captions: kind === "idea" ? [] : extractCaptions(cleaned).slice(0, 5),
      results: extractResults(kind === "idea" ? body : `${abs}\n${meth}`).slice(0, 6),
    },
    stats: { chars: cleaned.length, words: (cleaned.match(/\S+/g) || []).length },
  };
}
function ideaTitle(text, explicit) {
  if (explicit) return trim(explicit, 180);
  const first = text.split(/\r?\n/).map((s) => s.trim()).find(Boolean) || "Idea";
  return first.length <= 110 && !/[.!?。！？]\s*$/.test(first) ? first : trim(first, 110);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    let brief;
    if (opts.pdf) {
      const file = path.resolve(String(opts.pdf));
      if (!fs.existsSync(file)) throw new Error("PDF not found: " + file);
      const maxPages = Math.min(20, Math.max(1, Number(opts["max-pages"] || 6)));
      const raw = extractPdfText(file, maxPages);
      brief = buildBrief({ text: raw, title: opts.title ? String(opts.title) : undefined, source: file, kind: "pdf" });
    } else if (opts.file || opts.text) {
      const file = opts.file ? path.resolve(String(opts.file)) : null;
      if (file && !fs.existsSync(file)) throw new Error("Text file not found: " + file);
      const raw = file ? fs.readFileSync(file, "utf8") : String(opts.text);
      if (!raw.trim()) throw new Error("Empty input text");
      brief = buildBrief({ text: raw, title: ideaTitle(raw, opts.title ? String(opts.title) : undefined), source: file || "inline-text", kind: "idea" });
    } else {
      throw new Error("Provide --pdf <paper.pdf>, --file <idea.txt> or --text \"...\"");
    }
    if (opts.out) { const out = path.resolve(String(opts.out)); ensureDir(path.dirname(out)); fs.writeFileSync(out, JSON.stringify(brief, null, 2) + "\n", "utf8"); }
    if (opts.json) console.log(JSON.stringify(brief));
    else {
      console.log(`title: ${brief.title}`);
      console.log(`kind=${brief.kind} chars=${brief.stats.chars} pattern=${brief.patternGuess} candidates=${brief.recommendedPatterns.join("/")}`);
      console.log(`keywords: ${brief.keywords.join(", ")}`);
      if (brief.figureCaption) console.log(`figure1: ${brief.figureCaption}`);
      console.log(opts.out ? `brief: ${path.resolve(String(opts.out))}` : "hint: add --out brief.json then run refpick.mjs --brief brief.json");
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
