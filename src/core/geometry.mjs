// L1 geometry report: deterministic layout and legibility checks over what the renderer actually
// drew. Every number comes from compiled atoms and routed edges (layout-resolved, component-
// expanded, in canvas coordinates), never from the source text, so containers and macros are
// measured where they land. Pure functions, no DOM, no rasteriser.

import { parseColor, toHex, luminance, contrastRatio, blend, isChromatic, chroma, hueOf, hueFamily, deltaE, simulateCvd, isLargeText, requiredContrast } from "./contrast.mjs";

export { parseColor, toHex, luminance, contrastRatio, blend, isChromatic, chroma, hueOf, hueFamily, deltaE, simulateCvd, isLargeText, requiredContrast };

const round = (v, n = 2) => Math.round(v * 10 ** n) / 10 ** n;
const clamp01 = v => Math.max(0, Math.min(1, v));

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
const pointSegmentDistance = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};
const pointBoxBoundaryDistance = (p, b) => {
  const [x0, y0, x1, y1] = b;
  if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) return Math.min(p[0] - x0, x1 - p[0], p[1] - y0, y1 - p[1]);
  return Math.hypot(Math.max(x0 - p[0], 0, p[0] - x1), Math.max(y0 - p[1], 0, p[1] - y1));
};
const pointShapeDistance = (p, a) => {
  if (a.poly && a.poly.length >= 3) {
    let best = Infinity;
    for (let i = 0, j = a.poly.length - 1; i < a.poly.length; j = i++) best = Math.min(best, pointSegmentDistance(p, a.poly[j], a.poly[i]));
    return best;
  }
  if (a.type === "circle" || a.type === "ellipse" || a.type === "op") {
    const [x0, y0, x1, y1] = a.box, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
    if (rx <= 0 || ry <= 0) return Infinity;
    return Math.abs(Math.hypot((p[0] - (x0 + rx)) / rx, (p[1] - (y0 + ry)) / ry) - 1) * Math.min(rx, ry);
  }
  return pointBoxBoundaryDistance(p, a.box);
};

export function analyzeGeometry({ canvas, atoms, edges = [], background = "#ffffff", thresholds = {} }) {
  const W = Number(canvas?.width) || 1000, H = Number(canvas?.height) || 600;
  const canvasBox = [0, 0, W, H], canvasArea = W * H;
  const bg = parseColor(background) || { r: 255, g: 255, b: 255, a: 1 };
  const T = {
    overlapArea: 4, overlapFraction: 0.25, containment: 0.9, panelFraction: 0.02,
    labelOcclusionFraction: 0.2, crossingEndpoint: 2, connectionTolerance: 2.5,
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
      const round = x => x.type === "circle" || x.type === "ellipse" || x.type === "dot";
      if (round(a) && round(b)) continue;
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

  // 2b) Connections: a stroke endpoint must land on a shape edge, another stroke, or a label. A
  //     line that stops short of its target is a broken connector, not a styling choice. Stroke
  //     widths are subtracted so a tip that reaches the ink edge counts as connected, and a line
  //     ending inside a card is connected while one floating inside a panel is not.
  const strokes = ordered.filter(a => Array.isArray(a.points) && a.points.length >= 2);
  const dangling = [];
  let connectionEnds = 0;
  for (const s of strokes) {
    for (const [k, p] of [[0, s.points[0]], [1, s.points[s.points.length - 1]]]) {
      connectionEnds++;
      let best = Infinity, nearest = null;
      for (const o of strokes) {
        if (o === s) continue;
        for (let i = 1; i < o.points.length; i++) {
          const d = pointSegmentDistance(p, o.points[i - 1], o.points[i]) - ((s.strokeWidth || 0) + (o.strokeWidth || 0)) / 2;
          if (d < best) { best = d; nearest = o.id || o.type; }
        }
      }
      for (const sh of ordered) {
        if (sh === s || sh.kind === "image" || sh.kind === "stroke") continue;
        if (sh.kind === "text") {
          const d = pointBoxBoundaryDistance(p, sh.box) - 2;
          if (d < best) { best = d; nearest = sh.id || sh.type; }
          continue;
        }
        let d = pointShapeDistance(p, sh) - (sh.strokeWidth || 0) / 2;
        if (boxArea(sh.box) < T.panelFraction * canvasArea && pointInBox(p, sh.box)) d = Math.min(d, 0);
        if (d < best) { best = d; nearest = sh.id || sh.type; }
      }
      if (best > T.connectionTolerance) dangling.push({ id: s.id || null, end: k ? "end" : "start", at: [round(p[0], 1), round(p[1], 1)], nearest, gap: round(best, 1) });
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

  // 5) Alignment: distance of shape edges to the grid, and how many edges share a line with another.
  //    Text boxes are sized by font metrics rather than by layout decisions, so they are left out.
  const layoutAtoms = ordered.filter(a => a.kind === "shape" || a.kind === "image");
  const edgesOf = layoutAtoms.flatMap(a => [a.box[0], a.box[2]]);
  const edgesY = layoutAtoms.flatMap(a => [a.box[1], a.box[3]]);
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
    const c = centerOf(t.box);
    let behind = null;
    for (const s of solids) if (containsBox(s.box, t.box) || pointInBox(c, s.box)) behind = s;
    let bgColor = bg;
    if (behind) {
      const fill = parseColor(behind.fill);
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

  // 8) Palette: distinct chromatic colours across fills, strokes and edges, grouped into hue
  //    families. A tone's tints, mids and deep shades are one 色系, not four colours, so the
  //    palette size is the number of hue families; the raw hex count is reported alongside.
  const colorCount = new Map();
  const note = (v, weight = 1) => { const c = parseColor(v); if (c) { const k = toHex(c); colorCount.set(k, (colorCount.get(k) || 0) + weight); } };
  for (const a of ordered) { note(a.fill); note(a.stroke); }
  for (const e of edges) note(e.stroke);
  const paletteColors = [...colorCount.entries()].map(([hex, count]) => ({ hex, count, chromatic: isChromatic(parseColor(hex)) })).sort((a, b) => b.count - a.count);
  const chromatic = paletteColors.filter(c => c.chromatic);
  const familyMap = new Map();
  for (const c of chromatic) {
    const col = parseColor(c.hex), name = hueFamily(col);
    if (!name) continue;
    const fam = familyMap.get(name) || { family: name, hex: c.hex, count: 0, colors: 0, chroma: -1 };
    fam.count += c.count;
    fam.colors += 1;
    // The family's representative is its most saturated non-paper member: the accent a reader
    // names when they say "the blue one", not a pale tint of it.
    const vivid = luminance(col) < 0.7;
    const curVivid = fam.chroma >= 0 && luminance(parseColor(fam.hex)) < 0.7;
    if ((vivid && !curVivid) || (vivid === curVivid && chroma(col) > fam.chroma)) { fam.hex = c.hex; fam.chroma = chroma(col); }
    familyMap.set(name, fam);
  }
  const families = [...familyMap.values()].sort((a, b) => b.count - a.count);

  // 9) Colour-blind safety: two distinct hue families must not collapse under protanopia or
  //    deuteranopia (ΔE76 below the threshold means the hue channel alone carried the difference).
  //    Shades of one hue are exempt: a tint and its accent are the same semantic colour.
  const cvd = { protanopia: [], deuteranopia: [] };
  for (const kind of ["protanopia", "deuteranopia"]) {
    for (let i = 0; i < families.length; i++) {
      for (let j = i + 1; j < families.length; j++) {
        const a = simulateCvd(parseColor(families[i].hex), kind), b = simulateCvd(parseColor(families[j].hex), kind);
        const d = deltaE(a, b);
        if (d < T.cvdDeltaE) cvd[kind].push({ a: families[i].hex, b: families[j].hex, families: [families[i].family, families[j].family], deltaE: round(d, 1) });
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
    connections: dangling.length === 0,
    whitespace: coverage >= T.minCoverage && coverage <= T.maxCoverage,
    alignment: within >= T.minGridWithin && sharedFraction >= T.minSharedEdges,
    hierarchy: hierarchy.monotone,
    palette: families.length <= T.maxChromatic,
    colorblind: cvd.protanopia.length === 0 && cvd.deuteranopia.length === 0,
  };
  return {
    canvas: { width: W, height: H },
    counts: { atoms: ordered.length, text: texts.length, shapes: solids.length, edges: edges.length, labels: labelItems.length },
    overlap: { count: overlaps.length, pairs: overlaps.slice(0, 20) },
    crossings: { count: crossings.length, pairs: crossings.slice(0, 20) },
    connections: { checked: connectionEnds, count: dangling.length, dangling: dangling.slice(0, 20) },
    labels: { total: labelItems.length, occluded: occludedLabels.length, rate: labelItems.length ? round(occludedLabels.length / labelItems.length, 3) : 0, items: occludedLabels.slice(0, 20) },
    whitespace: { coverage: round(coverage, 3), whitespace: round(1 - coverage, 3) },
    alignment: {
      gridStep: T.gridStep, tolerance: T.gridTolerance, withinTolerance: round(within, 3),
      medianDeviation: round(medianDev, 2), maxDeviation: round(maxDev, 2),
      sharedLines: shared, sharedEdgeFraction: round(sharedFraction, 3),
    },
    hierarchy,
    contrast: { checked: contrastItems.length, min: minContrast, skipped: transparent ? "transparent canvas" : null, violations: contrastViolations.slice(0, 20) },
    palette: { chromatic: chromatic.length, hues: families.length, neutral: paletteColors.length - chromatic.length, families, colors: paletteColors.slice(0, 16) },
    colorblind: { protanopia: cvd.protanopia.slice(0, 20), deuteranopia: cvd.deuteranopia.slice(0, 20) },
    checks,
    advisories,
    pass: Object.values(checks).every(Boolean),
    clean: Object.values(checks).every(Boolean) && Object.values(advisories).every(Boolean),
  };
}
