#!/usr/bin/env node
// Reference-driven generation (Round 36): given the content to draw, retrieve a similar-type
// top-conference reference figure from the bundled Venue Atlas (refpick), read its layout skeleton
// (venue-skeletons.json: panel geometry, columns, tone palette, type scale), and emit a `.sema`
// that strictly follows that skeleton (same panel grid / proportions / tone family / type scale),
// filling the panels with the new content. The emitted file declares `# reference: <id> — <reason>`
// and is checked by style-audit's `referencePlan` / `referenceFit` gates.
//
// Usage:
//   node bin/refgen.mjs --content content.json [--type architecture] [--ref A02] [--out fig.sema]
//                       [--report report.json] [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pickReferences } from "../skills/semagram-figure/scripts/refpick.mjs";
import { CATALOG_PATH, SKELETON_PATH, loadSkeletons, fitPanels, normalizePanels, layoutIoU } from "../skills/semagram-figure/scripts/ref_skeleton.mjs";
import { keywordHit, ICON_SEMANTICS, ILLUSTRATION_SEMANTICS } from "../skills/semagram-figure/scripts/_semantics.mjs";

export { CATALOG_PATH, SKELETON_PATH, loadSkeletons, fitPanels };

export const FIGURE_TYPES = ["architecture", "pipeline", "data", "comparison", "running-example", "concept"];
export const FIGURE_PATTERNS = {
  architecture: ["architecture", "framework"],
  pipeline: ["pipeline", "framework"],
  data: ["conceptual", "taxonomy"],
  comparison: ["taxonomy", "conceptual"],
  "running-example": ["teaser", "pipeline"],
  concept: ["conceptual", "teaser"],
};

// Two pastel shades per tone family read from the reference skeleton: panel ground + inner card.
const PANEL_BG = { orange: "#fffaf0", yellow: "#fffaf0", blue: "#f5f9ff", green: "#f4fbf6", rose: "#fff6f9", purple: "#f8f5fe", cyan: "#f3fbfb" };
const SUB_BG = { orange: "#fff6df", yellow: "#fff6df", blue: "#eaf4ff", green: "#e9f8ee", rose: "#fdeef2", purple: "#f2eefc", cyan: "#e6f7f7" };
const MID_BG = { orange: "#fcd34d", yellow: "#fde047", blue: "#93c5fd", green: "#86efac", rose: "#fda4af", purple: "#c4b5fd", cyan: "#67e8f9" };
const CARD_BG = { orange: "#fff9f1", yellow: "#fffaf0", blue: "#f1f7ff", green: "#f0faf4", rose: "#fff4f8", purple: "#f7f4fe", cyan: "#f1fbfb" };
const TONE_ACCENT = { orange: "#b45309", yellow: "#b45309", blue: "#1d4ed8", green: "#0f766e", rose: "#be123c", purple: "#6d28d9", cyan: "#0f766e" };
const DEFAULT_TONES = ["blue", "yellow", "green"];
const INK = "#111827", MUTED = "#475569", WIRE = "#334155", HAIR = "#cbd5e1", CARD_STROKE = "#94a3b8";

// Round 43: media glyph tier — each panel header carries one semantic line-drawn glyph (document,
// chart, dialogue, database, clock, gear, robot …) anchored to its title at 1.8x the title size, so a
// generated figure shows concrete paper objects instead of numbered badges alone (style-audit's
// mediaGlyphs / mediaScale gates).
const MEDIA_ICON_RULES = [
  [/heatmap|matrix|mask/i, "grid"],
  [/candidate|tree|branch|search/i, "doc_bars"],
  [/bars|curve|plot|chart|accept|benchmark|latency|throughput|speedup/i, "chart"],
  [/dialogue|chat|prompt|conversation|instruction|question/i, "chat_lines"],
  [/memory|bank|store|cache|buffer|database|retriev/i, "database"],
  [/gate|filter|select|threshold|router|reject/i, "filter"],
  [/agent|policy|robot|action/i, "robot"],
  [/step|time|schedule|iteration|checkpoint|epoch|clock/i, "clock"],
  [/stop|halt|abort|terminat/i, "stop_octagon"],
  [/train|gradient|update|optim|learn/i, "gear"],
  [/dataset|corpus|document|paper|text|input|data/i, "file_text"],
  [/model|backbone|encoder|decoder|transformer|network|module|architecture|head|llm|vlm|vit|vae|planner|critic|diffusion/i, "cpu"],
];
export function mediaIconFor(spec) {
  const title = spec.title || "";
  const extra = Array.isArray(spec.extra) ? spec.extra : spec.extra ? [spec.extra] : [];
  const text = [title, ...(spec.items || []).map((it) => (typeof it === "string" ? it : `${it.title || ""} ${(it.sub || []).join(" ")}`)), ...extra].join(" ");
  // Round 51: the glyph is anchored beside the panel title, so its kind has to name the title's
  // concept — a `grid` glyph beside "Candidate Tree" borrowed the word "token" from the evidence
  // header and was flagged once anchored icons stopped reading the header vocabulary.
  const byRule = (t) => { for (const [re, kind] of MEDIA_ICON_RULES) if (re.test(t)) return kind; return null; };
  const fits = (kind) => keywordHit(kind, title, ICON_SEMANTICS);
  const fromTitle = byRule(title);
  if (fromTitle && fits(fromTitle)) return fromTitle;
  for (const [, kind] of MEDIA_ICON_RULES) if (fits(kind)) return kind;
  const fromBody = byRule(text);
  if (fromBody && fits(fromBody)) return fromBody;
  return fromTitle || fromBody || "cube";
}

// Round 52: when a panel names a concrete paper object (memory bank, cache, document stack, audio
// stream, matrix, tree/graph, robot, rendered frames, point cloud, result chart), the header carries
// a paper-specific illustration instead of a generic icon. The kind is chosen from the panel title
// and must match it by keywordHit, so the illustration is a label claim the semantic gate can check.
const ILLUSTRATION_RULES = [
  [/audio|speech|waveform|voice|sound|signal/i, "waveform"],
  [/cache|vault|memory|bank|store|buffer|stack|history|records|slots|pool|replay|experience/i, "stack_cards"],
  [/document|documents|corpus|papers|prompts|dataset|files|transcript/i, "doc_stack"],
  [/matrix|heatmap|attention|mask|grid|affinity/i, "matrix"],
  [/graph|tree|network|topology|node|relation|mesh|swarm|taxonomy|cluster/i, "network"],
  [/robot|agent|embodied|arm|manipulation|policy|drone|vehicle/i, "robot"],
  [/frames?|images?|render|views?|panorama|video|screenshots?|pixels?/i, "render_grid"],
  [/point cloud|gaussian|surfel|3d|geometry|mesh|depth/i, "point_cloud"],
  [/bars?|curve|plot|chart|benchmark|latency|throughput|speedup|score|metric|gain|cost/i, "chart"],
];
export function paperIllustrationFor(spec) {
  const title = spec.title || "";
  const byRule = (t) => { for (const [re, kind] of ILLUSTRATION_RULES) if (re.test(t)) return kind; return null; };
  const fromTitle = byRule(title);
  if (fromTitle && keywordHit(fromTitle, title, ILLUSTRATION_SEMANTICS)) return fromTitle;
  return null;
}

const snap4 = (v) => Math.round(v / 4) * 4;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const esc = (s) => String(s ?? "").replace(/"/g, "'");

export function loadCatalog() {
  return JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
}

export function contentBrief(content) {
  const extra = [];
  for (const p of content.panels || []) {
    extra.push(p.title || "", ...(p.items || []).map((it) => (typeof it === "string" ? it : it.title || "")), ...(p.extra || []));
  }
  return {
    title: content.title || "",
    keywords: [...(content.keywords || []), ...(content.modules || []), ...(content.examples || [])],
    abstract: [...(content.notes || []), ...(content.illustrative || []), ...extra].join(" "),
    domainHints: content.domainHints || [],
    recommendedPatterns: FIGURE_PATTERNS[content.figureType] || [],
    patternGuess: (FIGURE_PATTERNS[content.figureType] || [])[0] || "framework",
  };
}
export function contentBriefText(content) {
  const b = contentBrief(content);
  return [b.title, ...b.keywords, b.abstract].join(" ");
}

export function pickReference(content, { figureType = null, pattern = null, ref = null } = {}) {
  const { map } = loadSkeletons();
  if (ref) {
    const s = map.get(String(ref).toUpperCase());
    if (!s) throw new Error(`Unknown reference id "${ref}" (see venue-catalog.json)`);
    return { id: s.id, pattern: s.pattern, venue: s.venue, year: s.year, title: s.title, score: 1, matched: [], reason: `指定参考图 ${s.id}（${s.venue} ${s.year}，${s.columns} 栏 ${s.panels.length} 面板，aspect ${s.aspect}，tones ${s.tones.join("/") || "neutral"}）` };
  }
  const ft = figureType && FIGURE_TYPES.includes(figureType) ? figureType : null;
  const allowed = pattern ? [pattern] : ft ? FIGURE_PATTERNS[ft] : [];
  const catalog = loadCatalog();
  const brief = contentBrief({ ...content, figureType: ft });
  const picks = pickReferences(brief, catalog, { k: catalog.cases.length, pattern: allowed[0] || null });
  const inFamily = (p) => !allowed.length || allowed.includes(p.pattern);
  const count = (content.panels || []).length;
  const fit = (s, p) => {
    let v = p.score * 0.6;
    if (allowed.includes(p.pattern)) v += 4;
    const sp = (s.panels || []).length;
    v += sp >= 2 ? 2 : -2;
    v += sp >= count - 1 ? 1.2 : sp >= count - 2 ? 0.4 : -0.6;
    if (s.columns >= 2) v += 1.2;
    else if (count >= 3) v -= 1.5;
    v += s.aspect >= 1.3 && s.aspect <= 1.85 ? 1.2 : -1;
    if ((s.tones || []).length >= 1) v += 0.5;
    if ((Number(s.bodyPxPctW) || 0) >= 1.3) v += 0.4;
    if (content.preferColumns && s.columns === content.preferColumns) v += 1.6;
    return v;
  };
  const ranked = picks
    .filter((p) => map.has(p.id) && inFamily(p))
    .map((p) => ({ p, s: map.get(p.id) }))
    .sort((a, b) => fit(b.s, b.p) - fit(a.s, a.p));
  if (!ranked.length) throw new Error("No reference found in venue atlas");
  const { p, s } = ranked[0];
  const matched = (p.matched || []).slice(0, 6).map((m) => (typeof m === "string" ? m : m.term || "")).filter(Boolean);
  const reason = `${s.pattern} 类参考图 ${s.id}（${s.venue} ${s.year}，${s.columns} 栏 ${(s.panels || []).length} 面板，aspect ${s.aspect}，tones ${(s.tones || []).join("/") || "neutral"}）${matched.length ? `；内容关键词匹配：${matched.join(", ")}` : ""}`;
  return { id: s.id, pattern: s.pattern, venue: s.venue, year: s.year, title: s.title, score: Number(fit(s, p).toFixed(2)), matched, reason };
}

function heatValues(cols, rows, seed) {
  const out = [];
  let s = seed % 9973 + 17;
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      s = (s * 1103515245 + 12345) % 2147483648;
      row.push((c === r ? 0.85 : 0.15 + ((s >> 16) % 100) / 200).toFixed(2));
    }
    out.push(row.join(","));
  }
  return out.join(";");
}

const evNorm = (s) => String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[\s\-_·]/g, "");

export function buildSkeletonSema(content, skeleton, reference, { canvasWidth = 1240 } = {}) {
  const ft = FIGURE_TYPES.includes(content.figureType) ? content.figureType : "architecture";
  const aspect = clamp(Number(skeleton.aspect) || 1.6, 1.3, 1.8);
  const cw = canvasWidth;
  const ch = snap4(cw / aspect);
  const margin = 32;
  const innerW = cw - 2 * margin, innerH = ch - 2 * margin;
  const tones = skeleton.tones && skeleton.tones.length ? skeleton.tones : DEFAULT_TONES;
  const contentPanels = content.panels || [];
  const rawPanels = fitPanels(contentPanels.length, skeleton);
  // Re-normalize the fitted panels to their own bounding box so the reference's relative panel
  // geometry (proportions + gutters) is kept while the composition fills the canvas.
  const fitted = normalizePanels(rawPanels);
  const boxes = fitted.map((p, i) => {
    const x = snap4(margin + p.x * innerW);
    const y = snap4(margin + p.y * innerH);
    const w = Math.max(200, snap4(p.w * innerW));
    const h = Math.max(160, snap4(p.h * innerH));
    return { x, y, w, h, tone: tones[i % tones.length] };
  });
  const warnings = [];
  const emphasisIdx = Number.isFinite(content.emphasis) ? content.emphasis : 0;
  const refBody = Number(skeleton.bodyPxPctW) || 1.6;
  const bodySize = refBody >= 1.8 ? 24 : 20;
  const cardH = bodySize >= 24 ? 52 : 44;

  const out = [];
  out.push(`# figure-type: ${ft}`);
  out.push(`# topology: ${String(content.topology || "").trim() || `dual-line-dataflow — 参考图 ${skeleton.id} 的 ${skeleton.columns} 栏面板骨架，按论文阶段顺序串联数据流`}`);
  out.push(`# evidence: PENDING`);
  out.push(`# reference: ${skeleton.id} — ${reference.reason}`);
  out.push("");
  out.push(`canvas w=${cw} h=${ch} bg=#ffffff font=arial snap=4 figure=method`);
  out.push(`style profile=topconf`);
  out.push("");

  const panelText = (spec, i) => `# ---- panel ${i + 1}: ${esc(spec.title || "Panel")} ----`;
  const cards = [];
  let formulaBudget = 2;
  const mediaKinds = [];
  const drawPanel = (box, spec, idx) => {
    const tone = box.tone;
    const pbg = PANEL_BG[tone] || PANEL_BG.blue;
    const cbg = CARD_BG[tone] || CARD_BG.blue;
    const subbg = SUB_BG[tone] || SUB_BG.blue;
    const midbg = MID_BG[tone] || MID_BG.blue;
    const accent = TONE_ACCENT[tone] || TONE_ACCENT.blue;
    const { x, y, w, h } = box;
    const emph = idx === emphasisIdx;
    const titleSize = emph ? 28 : 24;
    const titleColor = emph ? accent : INK;
    if (String(spec.title || "").length > 18) warnings.push(`panel ${idx + 1} title >18 chars may trip the in-figure subtitle check: "${spec.title}"`);
    out.push(panelText(spec, idx));
    const pStart = out.length;
    out.push(`rect x=${x} y=${y} w=${w} h=${h} rx=4 fill=${pbg} stroke=${HAIR} sw=1.2`);
    out.push(`illustration x=${x + 16} y=${y + 10} size=24 kind=step_badge n=${idx + 1} color=${accent}`);
    out.push(`text id=pt${idx} x=${x + 52} y=${y + 40} size=${titleSize} weight=700 color=${titleColor} text="${esc(spec.title || "Panel")}"`);
    const headerIll = paperIllustrationFor(spec);
    {
      const titleLen = String(spec.title || "Panel").length;
      const tw = Math.ceil(titleLen * titleSize * 0.62);
      const isz = Math.ceil(titleSize * 1.8);
      const iconX = x + w - 12 - isz;
      if (headerIll && x + 52 + tw + 12 <= iconX) {
        const iy = Math.round(y + 40 - titleSize * 0.3 - isz / 2);
        out.push(`illustration kind=${headerIll} x=${iconX} y=${iy} size=${isz} color=${accent} accent=${accent} fill=${subbg}`);
      }
    }
    let labelSeq = 0;
    const labelId = () => `lb${idx}_${labelSeq++}`;
    let cy = y + 54;
    const ix = x + 16, iw = w - 32;
    const bottom = y + h - 12;
    const kind = spec.kind || "list";
    const emitCard = (cx, yy, cwid, item) => {
      if (typeof item === "string") {
        out.push(`rect x=${cx} y=${yy} w=${cwid} h=${cardH} rx=2 fill=${cbg} stroke=${CARD_STROKE} sw=0.8`);
        out.push(`text id=${labelId()} x=${cx + 12} y=${yy + Math.round(cardH * 0.64)} size=${bodySize} color=${INK} text="${esc(item)}"`);
        return cardH;
      }
      const subs = item.sub || [];
      const chh = subs.length ? cardH + 42 : cardH;
      out.push(`rect x=${cx} y=${yy} w=${cwid} h=${chh} rx=2 fill=${cbg} stroke=${CARD_STROKE} sw=0.8`);
      out.push(`text id=${labelId()} x=${cx + 12} y=${yy + Math.round(cardH * 0.64)} size=${bodySize} weight=700 color=${INK} text="${esc(item.title)}"`);
      if (subs.length) {
        const gap = 6;
        const sw2 = Math.floor((cwid - 24 - gap * (subs.length - 1)) / subs.length);
        subs.forEach((s, k) => {
          const sx = cx + 12 + k * (sw2 + gap);
          out.push(`rect x=${sx} y=${yy + cardH - 8} w=${sw2} h=40 rx=6 fill=${subbg} stroke=${HAIR} sw=0.8`);
          out.push(`text x=${sx + 6} y=${yy + cardH + 18} size=16 color=${INK} text="${esc(s)}"`);
        });
      }
      return chh;
    };
    if (kind === "modules") {
      const items = spec.items || [];
      const heightOf = (it) => (typeof it === "string" ? cardH : (it.sub && it.sub.length ? cardH + 42 : cardH));
      const total1 = items.reduce((s, it) => s + heightOf(it) + 8, 0);
      const twoCol = total1 > bottom - cy && iw >= 300;
      const colW = twoCol ? Math.floor((iw - 10) / 2) : iw;
      const colY = twoCol ? [cy, cy] : [cy];
      items.forEach((it, k) => {
        const col = twoCol ? k % 2 : 0;
        const yy = colY[col];
        const hh = heightOf(it);
        if (yy + hh <= bottom + 6) {
          emitCard(ix + col * (colW + 10), yy, colW, it);
          colY[col] = yy + hh + 8;
        }
      });
      cy = Math.max(...colY);
    } else if (kind === "chips") {
      const items = (spec.items || []).slice(0, 8);
      const n = Math.max(1, items.length);
      const tw = clamp(Math.floor((iw - (n - 1) * 6) / n), 48, 150);
      out.push(`tokens x=${ix} y=${cy} items="${esc(items.join(","))}" w=${tw} h=32 gap=6 size=16 colors="${cbg}"`);
      cy += 44;
      if (spec.note) { out.push(`text x=${ix} y=${cy + 18} size=20 color=${MUTED} text="${esc(spec.note)}"`); cy += 32; }
    } else if (kind === "formula") {
      for (const f of spec.items || []) {
        if (formulaBudget <= 0) break;
        formulaBudget--;
        out.push(`math x=${ix} y=${cy + 22} size=16 expr="${esc(f)}"`);
        cy += 40;
      }
    } else if (kind === "heatmap") {
      const cols = clamp(Number(spec.cols) || 4, 2, 8), rws = clamp(Number(spec.rows) || 3, 2, 6);
      const hh = clamp(snap4(bottom - cy - 30), 60, 160);
      const xl = spec.xlabels || Array.from({ length: cols }, (_, k) => `c${k + 1}`).join(",");
      const yl = spec.ylabels || Array.from({ length: rws }, (_, k) => `r${k + 1}`).join(",");
      out.push(`heatmap x=${ix + 28} y=${cy} w=${iw - 40} h=${hh} cols=${cols} rows=${rws} values="${spec.values || heatValues(cols, rws, idx * 37 + 11)}" vmin=0 vmax=1 colors="${subbg},${midbg},${accent}" xlabels="${esc(xl)}" ylabels="${esc(yl)}" label_size=16 pad=24`);
      mediaKinds.push("heatmap");
      cy += hh + 18;
    } else if (kind === "bars") {
      const arr = (v) => (Array.isArray(v) ? v : String(v || "").split(",").map((s) => s.trim())).filter((s) => s !== "");
      const vals = arr(spec.values).length ? arr(spec.values).slice(0, 5) : ["0.62", "0.38"];
      const labels = arr(spec.labels).length ? arr(spec.labels).slice(0, 5) : vals.map((_, k) => `x${k + 1}`);
      const bh = clamp(snap4(bottom - cy - 24), 60, 130);
      out.push(`bars x=${ix} y=${cy} w=${iw} h=${bh} values="${vals.join(",")}" labels="${esc(labels.join(","))}" colors="${accent}" label_size=16 value_labels=1`);
      mediaKinds.push("bars");
      cy += bh + 22;
    } else {
      const items = spec.items || [];
      const maxLines = Math.max(1, Math.floor((bottom - cy) / 30));
      items.slice(0, maxLines).forEach((it, k) => {
        out.push(`text id=${labelId()} x=${ix} y=${cy + 20 + k * 30} size=20 color=${MUTED} text="${esc(it)}"`);
      });
      cy += Math.min(items.length, maxLines) * 30;
    }
    if (spec.extra) {
      const lines = Array.isArray(spec.extra) ? spec.extra : [spec.extra];
      const maxExtra = Math.max(0, Math.floor((bottom - cy) / 28));
      lines.slice(0, maxExtra).forEach((it, k) => out.push(`text id=${labelId()} x=${ix} y=${cy + 18 + k * 28} size=20 color=${MUTED} text="${esc(it)}"`));
    }
    if (spec.illustration) {
      const il = spec.illustration;
      out.push(`illustration x=${il.x ?? ix} y=${il.y ?? Math.max(cy, bottom - 72)} size=${il.size ?? 56} kind=${il.kind || "matrix"}${il.labels ? ` labels="${esc(il.labels)}"` : ""}${il.n ? ` n=${il.n}` : ""}`);
      if (il.kind && ["matrix", "chart", "waveform", "point_cloud", "quadrant", "radial", "stack_cards", "render_grid", "photo_frame"].includes(il.kind)) mediaKinds.push(il.kind);
    }
    // Round 56: a media glyph names a concrete object, so it sits beside the label that names it —
    // never on the panel heading (style-audit placeholderGlyphs counts a heading glyph as
    // decoration). Pick the first in-panel label whose words match the glyph kind and whose row
    // still has room for it; if none does, the panel goes without a glyph.
    if (!headerIll && !spec.illustration) {
      const glyphKind = mediaIconFor(spec);
      const isz0 = Math.ceil(titleSize * 1.8);
      const boxes = [], labels = [];
      for (let k = pStart; k < out.length; k++) {
        const t = out[k].trim();
        const num = (name, dflt = 0) => {
          const m = new RegExp(`(?:^|\\s)${name}=(-?[\\d.]+)`).exec(t);
          return m ? Number(m[1]) : dflt;
        };
        if (/^(rect|heatmap|bars|tokens)\b/.test(t)) {
          boxes.push({ x0: num("x"), y0: num("y"), x1: num("x") + num("w"), y1: num("y") + num("h") });
        } else if (/^illustration\b/.test(t)) {
          const sz = num("size", 24);
          boxes.push({ x0: num("x"), y0: num("y"), x1: num("x") + sz, y1: num("y") + sz });
        } else if (/^text\b/.test(t)) {
          const sz = num("size", 16), tx = num("x"), ty = num("y");
          const txt = (/text="([^"]*)"/.exec(t) || [])[1] || "";
          const box = { x0: tx, y0: ty - sz * 0.8, x1: tx + txt.length * sz * 0.5, y1: ty + sz * 0.2, txt };
          boxes.push(box);
          const id = (/id=([\w-]+)/.exec(t) || [])[1];
          if (id && id !== `pt${idx}`) labels.push({ ...box, id, sz });
        }
      }
      const free = (b, self) => boxes.every((o) => {
        if (o === self) return true;
        const ox = Math.min(b.x1, o.x1) - Math.max(b.x0, o.x0);
        const oy = Math.min(b.y1, o.y1) - Math.max(b.y0, o.y0);
        if (ox <= 0 || oy <= 0) return true;
        return o.x0 <= b.x0 && o.x1 >= b.x1 && o.y0 <= b.y0 && o.y1 >= b.y1;
      });
      let placed = false;
      for (const lab of labels) {
        if (!keywordHit(glyphKind, lab.txt, ICON_SEMANTICS)) continue;
        for (let sz = isz0; sz >= Math.ceil(lab.sz * 1.4) && !placed; sz -= 4) {
          const mid = (lab.y0 + lab.y1) / 2;
          const b = { x0: lab.x1 + 10, x1: lab.x1 + 10 + sz, y0: mid - sz / 2, y1: mid + sz / 2 };
          if (b.x0 < x + 8 || b.x1 > x + w - 8 || b.y0 < y + 8 || b.y1 > y + h - 8) continue;
          if (!free(b, lab)) continue;
          out.push(`icon kind=${glyphKind} ref=${lab.id} pos=right gap=8 media=1 size=${sz} color=${accent}`);
          placed = true;
        }
        if (placed) break;
      }
    }
  };
  contentPanels.forEach((spec, i) => { if (boxes[i]) drawPanel(boxes[i], spec, i); });
  out.push("");

  const topoKind = (/^#\s*topology:\s*([a-z-]+)/im.exec(out[1]) || [])[1] || "";
  const midY = (b) => b.y + b.h / 2, midX = (b) => b.x + b.w / 2;
  // Layout grid: column/row bands and the gutters between them. Every wire runs along gutters so it
  // never crosses a panel or its text.
  const bands = (key, size) => {
    const outB = [];
    for (const b of [...boxes].sort((p, q) => p[key] - q[key])) {
      const last = outB[outB.length - 1];
      if (last && b[key] <= last[1] + 8) last[1] = Math.max(last[1], b[key] + b[size]);
      else outB.push([b[key], b[key] + b[size]]);
    }
    return outB;
  };
  const colBands = bands("x", "w"), rowBands = bands("y", "h");
  const bandOf = (v, list) => Math.max(0, list.findIndex(([a, b]) => v >= a - 8 && v <= b + 8));
  const gutters = (list, total, edge) => {
    const g = [];
    for (let i = 0; i + 1 < list.length; i++) g.push(snap4((list[i][1] + list[i + 1][0]) / 2));
    return { between: g, top: snap4(list[0][0] / 2), bottom: snap4((list[list.length - 1][1] + total) / 2), edge };
  };
  const vGut = gutters(colBands, cw), hGut = gutters(rowBands, ch);
  const gutterNear = (g, idx, side) => {
    // idx is the band index; side is "before" (top/left) or "after" (bottom/right)
    if (side === "before") return idx > 0 ? g.between[idx - 1] : (g === vGut ? 12 : 12);
    return idx < g.between.length ? g.between[idx] : (g === vGut ? cw - 12 : ch - 12);
  };
  const wire = (pts) => {
    if (pts.length === 2) {
      const [p, q] = pts;
      if (Math.abs(p[1] - q[1]) <= 1) return `line x1=${p[0]} y1=${p[1]} x2=${q[0]} y2=${q[1]} stroke=${WIRE} sw=1.6 arrow=end`;
      if (Math.abs(p[0] - q[0]) <= 1) return `line x1=${p[0]} y1=${p[1]} x2=${q[0]} y2=${q[1]} stroke=${WIRE} sw=1.6 arrow=end`;
    }
    const d = pts.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
    return `path d="${d}" arrow=end stroke=${WIRE} sw=1.6`;
  };
  // Orthogonal route between an anchor on A and an anchor on B, travelling along the gutters.
  const route = (A, B, exitSide, entrySide, offA = 0, offB = 0) => {
    const anchor = (box, side, offset = 0) => {
      if (side === "right") return [box.x + box.w, Math.round(midY(box) + offset)];
      if (side === "left") return [box.x, Math.round(midY(box) + offset)];
      if (side === "bottom") return [Math.round(midX(box) + offset), box.y + box.h];
      return [Math.round(midX(box) + offset), box.y];
    };
    const P = anchor(A, exitSide, offA), Q = anchor(B, entrySide, offB);
    if (Math.abs(P[1] - Q[1]) <= 1 && ((exitSide === "right" && entrySide === "left") || (exitSide === "left" && entrySide === "right"))) return wire([P, Q]);
    if (Math.abs(P[0] - Q[0]) <= 1 && ((exitSide === "bottom" && entrySide === "top") || (exitSide === "top" && entrySide === "bottom"))) return wire([P, Q]);
    const vertExit = exitSide === "top" || exitSide === "bottom";
    const vertEntry = entrySide === "top" || entrySide === "bottom";
    const cA = vertExit ? gutterNear(hGut, bandOf(A.y, rowBands), exitSide === "top" ? "before" : "after") : gutterNear(vGut, bandOf(A.x, colBands), exitSide === "left" ? "before" : "after");
    const cB = vertEntry ? gutterNear(hGut, bandOf(B.y, rowBands), entrySide === "top" ? "before" : "after") : gutterNear(vGut, bandOf(B.x, colBands), entrySide === "left" ? "before" : "after");
    const pts = [P];
    if (vertExit) pts.push([P[0], cA]); else pts.push([cA, P[1]]);
    const sameRow = bandOf(A.y, rowBands) === bandOf(B.y, rowBands);
    const sameCol = bandOf(A.x, colBands) === bandOf(B.x, colBands);
    if (vertExit && vertEntry) {
      if (sameCol) pts.push([Q[0], cA]);
      else {
        const vm = gutterNear(vGut, bandOf(A.x, colBands), B.x >= A.x ? "after" : "before");
        pts.push([vm, cA], [vm, cB], [Q[0], cB]);
      }
    } else if (!vertExit && !vertEntry) {
      if (sameRow) pts.push([cA, Q[1]]);
      else {
        const hm = gutterNear(hGut, bandOf(A.y, rowBands), B.y >= A.y ? "after" : "before");
        pts.push([cA, hm], [cB, hm], [cB, Q[1]]);
      }
    } else if (vertExit && !vertEntry) {
      pts.push([cB, cA], [cB, Q[1]]);
    } else {
      pts.push([cA, cB], [Q[0], cB]);
    }
    pts.push(Q);
    return wire(pts.filter((p, i, arr) => i === 0 || Math.abs(p[0] - arr[i - 1][0]) + Math.abs(p[1] - arr[i - 1][1]) > 1));
  };
  const facing = (A, B) => {
    const dy = midY(B) - midY(A), dx = midX(B) - midX(A);
    if (Math.abs(dy) <= 24 && dx > 0) return ["right", "left"];
    if (Math.abs(dy) <= 24 && dx < 0) return ["left", "right"];
    if (Math.abs(dx) <= 24 && dy > 0) return ["bottom", "top"];
    if (Math.abs(dx) <= 24 && dy < 0) return ["top", "bottom"];
    if (Math.abs(dy) >= Math.abs(dx)) return dy > 0 ? ["bottom", "top"] : ["top", "bottom"];
    return dx > 0 ? ["right", "left"] : ["left", "right"];
  };
  out.push("# data-flow connectors: adjacent panels (neighbouring columns / rows), routed through the gutters");
  {
    const overlapsY = (a, b) => Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    const overlapsX = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const blockedH = (a, b, y) => boxes.some((c) => c !== a && c !== b && y >= c.y - 2 && y <= c.y + c.h + 2 && ((c.x > a.x && c.x + c.w < b.x + b.w && c.x >= Math.min(a.x + a.w, b.x + b.w) - 2) || (c.x < a.x && c.x + c.w > b.x + b.w + 0)));
    const blockedV = (a, b, x) => boxes.some((c) => c !== a && c !== b && x >= c.x - 2 && x <= c.x + c.w + 2 && c.y > Math.min(a.y + a.h, b.y + b.h) - 2 && c.y < Math.max(a.y + a.h, b.y + b.h) + 2);
    for (const a of boxes) {
      for (const b of boxes) {
        if (a === b) continue;
        const oy = overlapsY(a, b), ox = overlapsX(a, b);
        // b sits to the right of a
        if (b.x >= a.x + a.w - 2 && oy >= 0.3 * Math.min(a.h, b.h)) {
          const y = Math.round((Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2);
          const between = boxes.some((c) => c !== a && c !== b && c.x >= a.x + a.w - 2 && c.x + c.w <= b.x + 2 && y >= c.y - 2 && y <= c.y + c.h + 2);
          if (!between) out.push(`line x1=${a.x + a.w} y1=${y} x2=${b.x} y2=${y} stroke=${WIRE} sw=1.6 arrow=end`);
        }
        // b sits below a
        if (b.y >= a.y + a.h - 2 && ox >= 0.3 * Math.min(a.w, b.w)) {
          const x = Math.round((Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2);
          const between = boxes.some((c) => c !== a && c !== b && c.y >= a.y + a.h - 2 && c.y + c.h <= b.y + 2 && x >= c.x - 2 && x <= c.x + c.w + 2);
          if (!between) out.push(`line x1=${x} y1=${a.y + a.h} x2=${x} y2=${b.y} stroke=${WIRE} sw=1.6 arrow=end`);
        }
      }
    }
  }
  if (topoKind === "closed-loop" && boxes.length >= 2) {
    const a = boxes[0], b = boxes[boxes.length - 1];
    const yb = ch - 12;
    out.push(`path d="M ${midX(b)} ${b.y + b.h} L ${midX(b)} ${yb} L ${midX(a)} ${yb} L ${midX(a)} ${a.y + a.h + 4}" arrow=end stroke=${WIRE} sw=1.6`);
  }
  if (topoKind === "zoom-multiscale" && boxes.length >= 2) {
    const a = boxes[0], b = boxes[boxes.length - 1];
    const sw = Math.min(140, a.w - 40), sh = 44;
    const tw = Math.min(200, b.w - 40), th = 64;
    out.push(`zoom_callout x=${a.x + 16} y=${a.y + a.h - 60} w=${sw} h=${sh} tx=${b.x + 20} ty=${b.y + b.h - 84} tw=${tw} th=${th} stroke=${TONE_ACCENT[a.tone] || "#1d4ed8"} sw=1.2 fill=#ffffff rx=6`);
  }
  if (topoKind === "running-example" && boxes.length >= 2 && content.examples && content.examples.length) {
    const ex = content.examples[0];
    const a = boxes[0], b = boxes[boxes.length - 1];
    out.push(`text x=${a.x + 16} y=${a.y + a.h - 12} size=20 color=${MUTED} text="${esc(ex)}"`);
    out.push(`text x=${b.x + 16} y=${b.y + b.h - 12} size=20 color=${MUTED} text="${esc(ex)}"`);
  }
  // Dashed phase divider in the middle gutter (keeps clear of the wire corridors by 10px).
  if (rowBands.length >= 2) {
    const gy = hGut.between[Math.floor((hGut.between.length - 1) / 2)];
    out.push(`line x1=${margin} y1=${gy + 10} x2=${cw - margin} y2=${gy + 10} stroke=${HAIR} sw=0.8 dash="3,3"`);
  } else if (colBands.length >= 2) {
    const gx = vGut.between[Math.floor((vGut.between.length - 1) / 2)];
    out.push(`line x1=${gx + 10} y1=${margin} x2=${gx + 10} y2=${ch - margin} stroke=${HAIR} sw=0.8 dash="3,3"`);
  }
  if (content.illustration) {
    const il = content.illustration;
    out.push(`illustration x=${il.x ?? 40} y=${il.y ?? ch - 80} size=${il.size ?? 40} kind=${il.kind || "matrix"}${il.labels ? ` labels="${esc(il.labels)}"` : ""}`);
  }
  out.push("");

  // Evidence header is derived from the content and verified against what actually got rendered.
  const semaBody = out.join("\n");
  const quoted = [...semaBody.matchAll(/"([^"]*)"/g)].map((m) => m[1]).join(" | ");
  const corpus = evNorm(quoted);
  const rendered = (s) => s.startsWith("~") || corpus.includes(evNorm(s));
  const pickRendered = (arr, max = 6) => (arr || []).filter((s) => rendered(String(s))).slice(0, max);
  const dropped = [];
  const filterRendered = (arr) => (arr || []).filter((s) => { if (rendered(String(s))) return true; dropped.push(String(s)); return false; });
  let modules = filterRendered(content.modules || []);
  for (const p of contentPanels) {
    if (modules.length >= 3) break;
    const t = p.title || "";
    if (t && !modules.includes(t) && rendered(t)) modules.push(t);
  }
  const examples = filterRendered(content.examples || []);
  const numbers = filterRendered(content.numbers || []);
  const illustrative = filterRendered(content.illustrative || []);
  const abbr = Object.entries(content.abbr || {});
  const evParts = [];
  if (modules.length) evParts.push(`modules=${modules.join("|")}`);
  if (examples.length) evParts.push(`examples=${examples.join("|")}`);
  if (numbers.length) evParts.push(`numbers=${numbers.join("|")}`);
  if (illustrative.length) evParts.push(`illustrative=${illustrative.join("|")}`);
  if (abbr.length) evParts.push(`abbr=${abbr.map(([k, v]) => `${k}=${v}`).join("|")}`);
  if (!evParts.length) evParts.push("modules=~");
  out[2] = `# evidence: ${evParts.join("; ")}`;
  const sema = out.join("\n");

  if (mediaKinds.length < 2) warnings.push(`mediaArtifacts=${mediaKinds.length}: 参考骨架需要 ≥2 个数据产物（heatmap/bars/illustration matrix…）才能过 mediaArtifacts 门禁；请在 content.panels 里补数据面板`);
  if (modules.length < 3) warnings.push(`evidence modules=${modules.length} < 3：请补充 content.modules 或面板标题`);
  if (!examples.length && !numbers.length && !illustrative.length) warnings.push("evidence 缺少 examples/numbers/illustrative");
  if (dropped.length) warnings.push(`evidence 中未渲染被丢弃: ${dropped.join(", ")}`);
  const tex = semaBody.match(/(?:text|items|labels|expr)="([^"]*)"/g) || [];
  const pseudo = tex.filter((s) => /_\{|\^\{|\\[a-zA-Z]{2,}|[A-Za-z]_[A-Za-z0-9]/.test(s));
  if (pseudo.length) warnings.push(`pseudoMath in content text (move to math/plain): ${pseudo.slice(0, 3).join(" ")}`);

  const report = {
    reference: { id: skeleton.id, pattern: skeleton.pattern, venue: skeleton.venue, year: skeleton.year, score: reference.score, reason: reference.reason, matched: reference.matched || [] },
    skeleton: { columns: skeleton.columns, panels: skeleton.panels, aspect: skeleton.aspect, tones: skeleton.tones, bodyPxPctW: skeleton.bodyPxPctW },
    canvas: { w: cw, h: ch, aspect: Number((cw / ch).toFixed(2)) },
    panels: boxes.map((b, i) => ({ index: i, x: b.x, y: b.y, w: b.w, h: b.h, tone: b.tone, title: contentPanels[i] ? contentPanels[i].title : "" })),
    topology: out[1].replace(/^#\s*topology:\s*/, ""),
    figureType: ft,
    mediaKinds,
    evidence: { modules, examples, numbers, illustrative, abbr: Object.fromEntries(abbr), dropped },
    warnings,
  };
  return { sema, report };
}

function main() {
  const args = process.argv.slice(2);
  const get = (k) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : undefined; };
  const has = (k) => args.includes("--" + k);
  const contentPath = get("content");
  if (!contentPath) { console.error("usage: node bin/refgen.mjs --content content.json [--type architecture] [--ref A02] [--out fig.sema] [--report report.json] [--json]"); process.exitCode = 1; return; }
  const content = JSON.parse(fs.readFileSync(path.resolve(String(contentPath)), "utf8"));
  const figureType = get("type") || content.figureType || null;
  const reference = pickReference(content, { figureType, pattern: get("pattern") || null, ref: get("ref") || null });
  const { map } = loadSkeletons();
  const skeleton = map.get(reference.id);
  const { sema, report } = buildSkeletonSema({ ...content, figureType }, skeleton, reference);
  if (get("out")) {
    const out = path.resolve(String(get("out")));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, sema, "utf8");
  }
  if (get("report")) fs.writeFileSync(path.resolve(String(get("report"))), JSON.stringify(report, null, 2) + "\n", "utf8");
  if (has("json")) console.log(JSON.stringify(report));
  else {
    console.log(`reference: ${reference.id} (${reference.pattern}, ${reference.venue} ${reference.year}) · ${reference.reason}`);
    console.log(`skeleton: columns=${skeleton.columns} panels=${(skeleton.panels || []).length} aspect=${skeleton.aspect} tones=${(skeleton.tones || []).join("/") || "neutral"}`);
    console.log(`emitted: ${report.canvas.w}x${report.canvas.h} aspect=${report.canvas.aspect} · ${report.panels.length} panels · media=${report.mediaKinds.join(",") || "none"}`);
    for (const w of report.warnings) console.log("  warn:", w);
    if (get("out")) console.log("sema:", path.resolve(String(get("out"))));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
