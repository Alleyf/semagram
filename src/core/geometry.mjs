// L1 geometry report: deterministic layout and legibility checks over what the renderer actually
// drew. Every number comes from compiled atoms and routed edges (layout-resolved, component-
// expanded, in canvas coordinates), never from the source text, so containers and macros are
// measured where they land. Pure functions, no DOM, no rasteriser.

import { parseColor, parseFillColor, toHex, luminance, contrastRatio, blend, isChromatic, deltaE, simulateCvd, isLargeText, requiredContrast } from "./contrast.mjs";

export { parseColor, parseFillColor, toHex, luminance, contrastRatio, blend, isChromatic, deltaE, simulateCvd, isLargeText, requiredContrast };

const round = (v, n = 2) => Math.round(v * 10 ** n) / 10 ** n;
const clamp01 = v => Math.max(0, Math.min(1, v));
// Pastel paper (panel fills, tinted tiles) is background, not a palette accent. Same thresholds
// style-audit uses for pastel panels.
const isPastel = c => {
  const lum = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
  const chroma = (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / 255;
  return lum >= 0.86 && chroma <= 0.36;
};

// ---------- boxes ----------
const boxArea = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const intersectArea = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const containsBox = (outer, inner) => inner[0] >= outer[0] - 0.5 && inner[1] >= outer[1] - 0.5 && inner[2] <= outer[2] + 0.5 && inner[3] <= outer[3] + 0.5;
const centerOf = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
const pointInBox = (p, b, pad = 0) => p[0] >= b[0] - pad && p[0] <= b[2] + pad && p[1] >= b[1] - pad && p[1] <= b[3] + pad;

// Area covered by the union of boxes, by sweeping x-slabs and merging y-intervals per slab.
export function unionArea(boxes) {
  if (!boxes.length) return 0;
  const xs = [...new Set(boxes.flatMap(b => [b[0], b[2]]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i], x1 = xs[i + 1];
    if (x1 <= x0) continue;
    const spans = boxes.filter(b => b[0] <= x0 && b[2] >= x1).map(b => [b[1], b[3]]).sort((a, b) => a[0] - b[0]);
    let covered = 0, curStart = null, curEnd = null;
    for (const [s, e] of spans) {
      if (curStart === null) { curStart = s; curEnd = e; continue; }
      if (s <= curEnd) curEnd = Math.max(curEnd, e);
      else { covered += curEnd - curStart; curStart = s; curEnd = e; }
    }
    if (curStart !== null) covered += curEnd - curStart;
    area += covered * (x1 - x0);
  }
  return area;
}

// Convex polygon clipping (Sutherland–Hodgman): two adjacent faces of a slab share an edge but
// their bounding boxes overlap, so boxes alone would call that a collision.
const polyArea = pts => { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; return Math.abs(a) / 2; };
const isConvex = pts => {
  if (pts.length < 3) return false;
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], c = pts[(i + 2) % pts.length];
    const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(z) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(z);
    else if (Math.sign(z) !== sign) return false;
  }
  return sign !== 0;
};
const clipByConvex = (subject, clip) => {
  let out = subject;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length];
    const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const input = out; out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length];
      const sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) {
        const t = sp / (sp - sq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
  }
  return out;
};
export function polygonIntersectionArea(a, b) {
  const clipped = clipByConvex(a, b);
  return clipped.length >= 3 ? polyArea(clipped) : 0;
}

// ---------- segments ----------
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
// Proper intersection of two segments: they cross at an interior point of both.
export function segmentIntersection(p1, p2, q1, q2) {
  const d1 = cross(q1, q2, p1), d2 = cross(q1, q2, p2), d3 = cross(p1, p2, q1), d4 = cross(p1, p2, q2);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    const t = d1 / (d1 - d2);
    return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
  }
  return null;
}
// ---------- analysis ----------
const DEFAULT_INK = "#172033";
const label = a => a.id || `${a.type}@${Math.round(a.box[0])},${Math.round(a.box[1])}`;

export function analyzeGeometry({ canvas, atoms, edges = [], background = "#ffffff", thresholds = {} }) {
  const W = Number(canvas?.width) || 1000, H = Number(canvas?.height) || 600;
  const canvasBox = [0, 0, W, H], canvasArea = W * H;
  const bg = parseColor(background) || { r: 255, g: 255, b: 255, a: 1 };
  const T = {
    overlapArea: 4, overlapFraction: 0.25, containment: 0.9, panelFraction: 0.02,
    labelOcclusionFraction: 0.2, crossingEndpoint: 2,
    gridStep: 4, gridTolerance: 0.5, sharedTolerance: 0.5,
    maxDistinctSizes: 6, minSizeStep: 1.1,
    maxChromatic: 8, cvdDeltaE: 10,
    minCoverage: 0.1, maxCoverage: 0.9, minGridWithin: 0.5, minSharedEdges: 0.3,
    ...thresholds,
  };
  const ordered = atoms.map((a, i) => ({ ...a, order: i }));
  const texts = ordered.filter(a => a.kind === "text" || a.kind === "math");
  // Only filled shapes can collide or sit behind text; a dashed outline frame is an annotation.
  const solids = ordered.filter(a => (a.kind === "shape" || a.kind === "image") && (a.kind === "image" || a.fill));
  const ink = ordered.filter(a => boxArea(a.box) > 0 && !(a.box[0] <= 0.5 && a.box[1] <= 0.5 && a.box[2] >= W - 0.5 && a.box[3] >= H - 0.5));
  // A node is a shape that carries content (a text box mostly inside it) or a panel large enough to
  // structure the page. Badges, label pills and stacked-card decorations are layering, not nodes.
  const isNode = a => boxArea(a.box) >= T.panelFraction * canvasArea || texts.some(t => intersectArea(t.box, a.box) / Math.max(1, boxArea(t.box)) >= 0.8);
  const nodes = solids.filter(isNode);

  // 1) Node overlap: two nodes that share area without one containing the other. A panel holding a
  //    card is containment, not a collision.
  const overlaps = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      // Translucent shapes are overlays (a Venn pair, a highlight), and identical shapes stepped by
      // a small constant are a stack of cards: both are layering, not a collision.
      if ((a.alpha ?? 1) < 1 || (b.alpha ?? 1) < 1) continue;
      const isRound = x => x.type === "circle" || x.type === "ellipse" || x.type === "dot";
      if (isRound(a) && isRound(b)) continue;
      const wa = a.box[2] - a.box[0], ha = a.box[3] - a.box[1], wb = b.box[2] - b.box[0], hb = b.box[3] - b.box[1];
      const sameSize = Math.abs(wa - wb) <= 1 && Math.abs(ha - hb) <= 0.05 * Math.max(ha, hb);
      if (sameSize && Math.hypot(a.box[0] - b.box[0], a.box[1] - b.box[1]) <= 0.3 * Math.min(wa, ha)) continue;
      let area = intersectArea(a.box, b.box);
      if (area <= T.overlapArea) continue;
      let smaller = Math.min(boxArea(a.box), boxArea(b.box));
      if (a.poly && b.poly) { area = polygonIntersectionArea(a.poly, b.poly); smaller = Math.min(polyArea(a.poly), polyArea(b.poly)); }
      if (area <= T.overlapArea) continue;
      if (smaller <= 0) continue;
      const fraction = area / smaller;
      if (fraction >= T.containment) continue;
      if (fraction < T.overlapFraction) continue;
      overlaps.push({ a: label(a), b: label(b), area: round(area), fraction: round(fraction, 3) });
    }
  }

  // 2) Edge crossings: proper interior intersections between different edges, away from endpoints.
  const crossings = [];
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const A = edges[i], B = edges[j];
      let hit = null;
      for (let p = 1; p < A.points.length && !hit; p++) {
        for (let q = 1; q < B.points.length && !hit; q++) {
          const x = segmentIntersection(A.points[p - 1], A.points[p], B.points[q - 1], B.points[q]);
          if (!x) continue;
          const nearEnd = (pts, x) => Math.hypot(x[0] - pts[0][0], x[1] - pts[0][1]) <= T.crossingEndpoint || Math.hypot(x[0] - pts[pts.length - 1][0], x[1] - pts[pts.length - 1][1]) <= T.crossingEndpoint;
          if (nearEnd(A.points, x) || nearEnd(B.points, x)) continue;
          hit = x;
        }
      }
      if (hit) crossings.push({ a: A.id || `edge${i}`, b: B.id || `edge${j}`, at: [round(hit[0], 1), round(hit[1], 1)] });
    }
  }

  // 2b) Edge obstacles: an edge that runs through a solid shape or a text box it does not connect
  //     reads as a line crossing content (feedback arrows must route around the outside).
  const segmentHitsBox = (p, q, box, shrink = 1.5) => {
    const x0 = box[0] + shrink, y0 = box[1] + shrink, x1 = box[2] - shrink, y1 = box[3] - shrink;
    if (x1 <= x0 || y1 <= y0) return false;
    let t0 = 0, t1 = 1;
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const clip = (den, num) => {
      if (Math.abs(den) < 1e-9) return num >= 0;
      const r = num / den;
      if (den < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
      return true;
    };
    return clip(-dx, p[0] - x0) && clip(dx, x1 - p[0]) && clip(-dy, p[1] - y0) && clip(dy, y1 - p[1]) && t0 <= t1;
  };
  const obstacles = { shapes: [], texts: [] };
  for (let i = 0; i < edges.length; i++) {
    const E = edges[i];
    const pts = E.points || [];
    if (pts.length < 2) continue;
    const start = pts[0], end = pts[pts.length - 1];
    for (let p = 1; p < pts.length; p++) {
      const a = pts[p - 1], b = pts[p];
      for (const s of solids) {
        if (!s.box) continue;
        const area = boxArea(s.box);
        if (area > canvasArea * 0.06) continue;
        if (start[0] >= s.box[0] && start[0] <= s.box[2] && start[1] >= s.box[1] && start[1] <= s.box[3]) continue;
        if (end[0] >= s.box[0] && end[0] <= s.box[2] && end[1] >= s.box[1] && end[1] <= s.box[3]) continue;
        if (segmentHitsBox(a, b, s.box)) { obstacles.shapes.push({ edge: E.id || `edge${i}`, shape: label(s) }); break; }
      }
      for (const t of texts) {
        if (!t.box) continue;
        if (segmentHitsBox(a, b, t.box, 1)) { obstacles.texts.push({ edge: E.id || `edge${i}`, text: label(t) }); break; }
      }
    }
  }

  // 3) Edge label occlusion: a label box covered by a solid shape, another label, or another edge.
  const labelItems = [];
  for (const e of edges) {
    if (!e.label || !e.label.box) continue;
    const box = e.label.box;
    const by = [];
    // Labels are drawn above shapes with a halo or pill, so sitting on a panel is readable. What
    // makes a label unreadable is colliding with text or with another label.
    for (const t of texts) {
      if (intersectArea(box, t.box) / Math.max(1, boxArea(box)) >= T.labelOcclusionFraction) by.push({ kind: "text", id: label(t) });
    }
    for (const other of edges) {
      if (other === e || !other.label || !other.label.box) continue;
      if (intersectArea(box, other.label.box) / Math.max(1, boxArea(box)) >= T.labelOcclusionFraction) by.push({ kind: "label", id: other.id || "edge" });
    }
    labelItems.push({ edge: e.id || null, text: e.label.text, box: box.map(v => round(v, 1)), occludedBy: by });
  }
  const occludedLabels = labelItems.filter(l => l.occludedBy.length > 0);

  // 4) Whitespace: the share of canvas not covered by any atom box (full-canvas panels excluded).
  const coverage = clamp01(unionArea(ink.map(a => a.box)) / canvasArea);

  // 5) Alignment: distance of atom edges to the grid, and how many edges share a line with another.
  //    Circles and text use their layout anchor (cx/cy, x/y) instead of estimated box edges, so a
  //    marker radius or a text width estimate does not drag the grid hit rate down.
  const edgesOf = [], edgesY = [];
  for (const a of ink) {
    if (Array.isArray(a.anchor) && a.anchor.length === 2 && a.anchor.every(Number.isFinite)) {
      edgesOf.push(a.anchor[0]);
      edgesY.push(a.anchor[1]);
    } else {
      edgesOf.push(a.box[0], a.box[2]);
      edgesY.push(a.box[1], a.box[3]);
    }
  }
  const dev = v => { const m = Math.abs(v / T.gridStep - Math.round(v / T.gridStep)) * T.gridStep; return m; };
  const allDev = [...edgesOf, ...edgesY].map(dev);
  const sortedDev = [...allDev].sort((a, b) => a - b);
  const medianDev = sortedDev.length ? sortedDev[Math.floor(sortedDev.length / 2)] : 0;
  const maxDev = sortedDev.length ? sortedDev[sortedDev.length - 1] : 0;
  const within = allDev.length ? allDev.filter(d => d <= T.gridTolerance + 1e-9).length / allDev.length : 1;
  const lineCount = (values) => {
    const lines = new Map();
    for (const v of values) {
      const k = Math.round(v / T.sharedTolerance) * T.sharedTolerance;
      lines.set(k, (lines.get(k) || 0) + 1);
    }
    return lines;
  };
  const xLines = lineCount(edgesOf), yLines = lineCount(edgesY);
  const shared = [...xLines.values(), ...yLines.values()].filter(n => n >= 2).length;
  const sharedEdges = [...xLines.values(), ...yLines.values()].reduce((sum, n) => sum + (n >= 2 ? n : 0), 0);
  const sharedFraction = allDev.length ? sharedEdges / allDev.length : 1;

  // 6) Type hierarchy: distinct sizes must form a monotone scale with real steps between levels.
  const sizes = [...new Set(texts.map(a => round(Number(a.fontSize) || 12, 1)))].sort((a, b) => b - a);
  const steps = sizes.slice(1).map((s, i) => round(sizes[i] / s, 3));
  const hierarchy = {
    sizes, distinct: sizes.length, steps,
    monotone: sizes.length <= T.maxDistinctSizes && steps.every(r => r >= T.minSizeStep - 1e-9),
  };

  // 7) WCAG contrast: each text run against the topmost solid shape behind it, else the canvas.
  //    A transparent canvas has no background to measure against, so the check is not applicable.
  const transparent = !parseColor(background);
  const contrastItems = [];
  for (const t of transparent ? [] : texts) {
    // Rotated text is laid out around its anchor; the unrotated estimate box is not where the
    // glyphs land, so the anchor point decides which shape sits behind it.
    const rotated = Number(t.rot) !== 0;
    const c = rotated && Array.isArray(t.anchor) ? t.anchor : centerOf(t.box);
    let behind = null;
    for (const s of solids) {
      if (rotated) {
        if (pointInBox(c, s.box, 1)) behind = s;
      } else if (containsBox(s.box, t.box) || pointInBox(c, s.box)) behind = s;
      else {
        // A text box that mostly sits on a filled shape is read against that shape even when its
        // centre lands a few pixels outside (wide math runs, overhanging labels).
        const ov = intersectArea(t.box, s.box);
        if (ov > 0 && ov >= 0.5 * boxArea(t.box)) behind = s;
      }
    }
    let bgColor = bg;
    if (behind) {
      const fill = parseFillColor(behind.fill);
      if (fill) bgColor = blend({ ...fill, a: (fill.a ?? 1) * (behind.alpha ?? 1) }, bg);
    }
    const runs = t.runs && t.runs.length ? t.runs : [{ text: t.text ?? "", fill: t.fill }];
    for (const run of runs) {
      const fgRaw = parseColor(run.fill ?? t.fill ?? DEFAULT_INK) || parseColor(DEFAULT_INK);
      const fg = blend({ ...fgRaw, a: (fgRaw.a ?? 1) * (t.alpha ?? 1) }, bgColor);
      const ratio = contrastRatio(fg, bgColor);
      const required = requiredContrast(t.fontSize, t.fontWeight);
      contrastItems.push({
        id: t.id || null, text: String(run.text ?? "").slice(0, 40), color: toHex(fgRaw), background: toHex(bgColor),
        ratio: round(ratio, 2), required, pass: ratio >= required - 1e-9,
      });
    }
  }
  const contrastViolations = contrastItems.filter(c => !c.pass);
  const minContrast = contrastItems.length ? Math.min(...contrastItems.map(c => c.ratio)) : null;

  // 8) Palette: distinct chromatic colours across fills, strokes and edges. Text/math ink and
  //    pastel fills are typography and paper, not palette accents, so they stay neutral.
  const colorCount = new Map();
  const note = (v, chromaticAllowed = true) => {
    const c = parseFillColor(v);
    if (!c) return;
    const k = toHex(c);
    const prev = colorCount.get(k) || { count: 0, chromatic: false };
    prev.count += 1;
    if (chromaticAllowed && isChromatic(c)) prev.chromatic = true;
    colorCount.set(k, prev);
  };
  for (const a of ordered) {
    const isText = a.kind === "text" || a.type === "text" || a.type === "math";
    const fill = parseFillColor(a.fill);
    note(a.fill, !isText && !(fill && isPastel(fill)));
    note(a.stroke);
  }
  for (const e of edges) note(e.stroke);
  const paletteColors = [...colorCount.entries()].map(([hex, v]) => ({ hex, count: v.count, chromatic: v.chromatic })).sort((a, b) => b.count - a.count);
  const chromatic = paletteColors.filter(c => c.chromatic);

  // 9) Colour-blind safety: two distinct semantic colours must not collapse under protanopia or
  //    deuteranopia (ΔE76 below the threshold means the hue channel alone carried the difference).
  const cvd = { protanopia: [], deuteranopia: [] };
  for (const kind of ["protanopia", "deuteranopia"]) {
    for (let i = 0; i < chromatic.length; i++) {
      for (let j = i + 1; j < chromatic.length; j++) {
        const a = simulateCvd(parseColor(chromatic[i].hex), kind), b = simulateCvd(parseColor(chromatic[j].hex), kind);
        const d = deltaE(a, b);
        if (d < T.cvdDeltaE) cvd[kind].push({ a: chromatic[i].hex, b: chromatic[j].hex, deltaE: round(d, 1) });
      }
    }
  }

  // Hard checks decide pass/fail: a collision, a hidden label or unreadable text is a defect.
  // The rest are advisories that a person weighs, because density and palette are design choices.
  const checks = {
    overlap: overlaps.length === 0,
    labelOcclusion: occludedLabels.length === 0,
    contrast: contrastViolations.length === 0,
  };
  const advisories = {
    crossings: crossings.length === 0,
    obstacles: obstacles.shapes.length === 0 && obstacles.texts.length === 0,
    whitespace: coverage >= T.minCoverage && coverage <= T.maxCoverage,
    alignment: within >= T.minGridWithin && sharedFraction >= T.minSharedEdges,
    hierarchy: hierarchy.monotone,
    palette: chromatic.length <= T.maxChromatic,
    colorblind: cvd.protanopia.length === 0 && cvd.deuteranopia.length === 0,
  };
  return {
    canvas: { width: W, height: H },
    counts: { atoms: ordered.length, text: texts.length, shapes: solids.length, edges: edges.length, labels: labelItems.length },
    overlap: { count: overlaps.length, pairs: overlaps.slice(0, 20) },
    crossings: { count: crossings.length, pairs: crossings.slice(0, 20) },
    obstacles: { count: obstacles.shapes.length + obstacles.texts.length, shapes: obstacles.shapes.slice(0, 20), texts: obstacles.texts.slice(0, 20) },
    labels: { total: labelItems.length, occluded: occludedLabels.length, rate: labelItems.length ? round(occludedLabels.length / labelItems.length, 3) : 0, items: occludedLabels.slice(0, 20) },
    whitespace: { coverage: round(coverage, 3), whitespace: round(1 - coverage, 3) },
    alignment: {
      gridStep: T.gridStep, tolerance: T.gridTolerance, withinTolerance: round(within, 3),
      medianDeviation: round(medianDev, 2), maxDeviation: round(maxDev, 2),
      sharedLines: shared, sharedEdgeFraction: round(sharedFraction, 3),
    },
    hierarchy,
    contrast: { checked: contrastItems.length, min: minContrast, skipped: transparent ? "transparent canvas" : null, violations: contrastViolations.slice(0, 20) },
    palette: { chromatic: chromatic.length, neutral: paletteColors.length - chromatic.length, colors: paletteColors.slice(0, 16) },
    colorblind: { protanopia: cvd.protanopia.slice(0, 20), deuteranopia: cvd.deuteranopia.slice(0, 20) },
    checks,
    advisories,
    pass: Object.values(checks).every(Boolean),
    clean: Object.values(checks).every(Boolean) && Object.values(advisories).every(Boolean),
  };
}
