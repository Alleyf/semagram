#!/usr/bin/env node
// Visual review: compare a candidate render with a reference image (pixel + ink overlap + hotspot grid).
// With --map <source>, hotspots are mapped to source elements (Scene node IDs / DSL line numbers).
// Usage: node review.mjs --ref ref.png --cand out.png [--map src.sema|src.scene.json]
//        [--out diff.png] [--grid 16] [--max-mean 14] [--min-iou 0.45] [--json] [--strict]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, which, parseArgs, ensureDir, tempDir, imageSize, rawRgba, findRoot } from "./_lib.mjs";
import { loadElements } from "./_elements.mjs";

// Attach nearest source elements to each hotspot cell (containing elements first, smallest area first).
export function mapHotspots(hotspots, elements, grid) {
  return hotspots.map(h => {
    const cx = h.x + grid / 2, cy = h.y + grid / 2;
    const scored = elements.map(e => {
      const dx = Math.max(e.x - cx, 0, cx - (e.x + e.w));
      const dy = Math.max(e.y - cy, 0, cy - (e.y + e.h));
      const inside = dx === 0 && dy === 0;
      return { e, inside, d: inside ? 0 : Math.hypot(dx, dy), area: Math.max(1, e.w * e.h) };
    }).sort((a, b) => (a.inside !== b.inside ? (a.inside ? -1 : 1) : a.inside ? a.area - b.area : a.d - b.d));
    const near = scored.slice(0, 2).map(({ e, inside, d }) => ({
      id: e.id || null, type: e.type, line: e.line || null, label: (e.label || "").slice(0, 40),
      dist: inside ? 0 : Math.round(d),
    }));
    return { ...h, near };
  });
}

// Ink extent of one RGBA frame, on the same darkness threshold the gate itself uses.
function inkBox(buf, W, H) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const l = buf[i + 3] < 128 ? 255 : 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
    if (l < 215) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return x1 < x0 ? null : { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// Register content on content: uniform-ish scale plus translation from ink extent to ink extent.
function refitOnInk({ subject, ref, W, H, ffmpeg }) {
  const rb = inkBox(ref, W, H), cb = inkBox(rawRgba(ffmpeg, subject, W, H, false), W, H);
  if (!rb || !cb) return { skipped: "no ink to register on" };
  const sx = rb.w / cb.w, sy = rb.h / cb.h;
  if (!(sx > 0.4 && sx < 2.5 && sy > 0.4 && sy < 2.5)) return { skipped: `ink scale ${sx.toFixed(2)}x${sy.toFixed(2)} is outside the supported range` };
  const aspectDelta = Math.abs(sx / sy - 1);
  if (aspectDelta > 0.08) return { skipped: "ink aspect differs by " + (aspectDelta * 100).toFixed(1) + "%; content registration refused rather than forcing a stretch" };
  const fw = Math.max(1, Math.round(W * sx)), fh = Math.max(1, Math.round(H * sy));
  const dx = Math.round(rb.x0 - cb.x0 * sx), dy = Math.round(rb.y0 - cb.y0 * sy);
  const out = path.join(tempDir("semagram-inkfit-"), "cand.png");
  const r = run(ffmpeg, ["-y", "-v", "error", "-i", subject, "-vf",
    `scale=${fw}:${fh}:flags=lanczos,pad=${W}:${H}:${dx}:${dy}:color=white`, "-frames:v", "1", out]);
  if (r.status !== 0) return { skipped: "registration transform failed (frame would need cropping before padding)" };
  return {
    buf: rawRgba(ffmpeg, out, W, H, false),
    info: {
      sx: Number(sx.toFixed(4)), sy: Number(sy.toFixed(4)), dx, dy,
      aspectDelta: Number(aspectDelta.toFixed(4)),
      refBox: [rb.x0, rb.y0, rb.w, rb.h], candBox: [cb.x0, cb.y0, cb.w, cb.h],
    },
  };
}

export async function reviewImages(opts) {
  const ref = path.resolve(opts.ref || "");
  const cand = path.resolve(opts.cand || "");
  if (!opts.ref || !fs.existsSync(ref)) throw new Error("--ref image not found: " + (opts.ref || "(missing)"));
  if (!opts.cand || !fs.existsSync(cand)) throw new Error("--cand image not found: " + (opts.cand || "(missing)"));
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) throw new Error("ffmpeg not found in PATH (required for pixel review; run doctor.mjs)");
  const rs = imageSize(ref, ffmpeg), cs = imageSize(cand, ffmpeg);
  const W = rs.w, H = rs.h;
  const A = rawRgba(ffmpeg, ref, W, H, false);
  // A candidate at a different size is fitted with its aspect preserved and centred on white.
  // Stretching it to the reference box would distort every stroke and understate nothing but
  // its own layout: aspect ratio is part of the render, not a detail to normalise away.
  let B, fit = null, subject = cand;
  if (cs.w !== W || cs.h !== H) {
    const scale = Math.min(W / cs.w, H / cs.h);
    const fw = Math.max(1, Math.round(cs.w * scale)), fh = Math.max(1, Math.round(cs.h * scale));
    const dx = Math.round((W - fw) / 2), dy = Math.round((H - fh) / 2);
    fit = { scale: Number(scale.toFixed(4)), dx, dy, w: fw, h: fh, aspectDelta: Number((Math.abs(cs.w / cs.h - W / H) / (W / H)).toFixed(4)) };
    const fitted = path.join(tempDir("semagram-fit-"), "cand.png");
    const r = run(ffmpeg, ["-y", "-v", "error", "-i", cand, "-vf",
      `scale=${fw}:${fh}:flags=lanczos,pad=${W}:${H}:${dx}:${dy}:color=white`,
      "-frames:v", "1", fitted]);
    if (r.status !== 0) throw new Error("ffmpeg failed to fit candidate: " + String(r.stderr || "").slice(0, 200));
    subject = fitted;
  }
  B = rawRgba(ffmpeg, subject, W, H, false);
  // Content registration. An original scanned or exported from a paper usually carries its own
  // white margins, so a frame-to-frame fit compares content that sits tens of pixels apart and
  // reports a layout error where the drawing actually agrees. Fit the candidate's ink extent onto
  // the reference's ink extent (near-uniform: a large aspect difference is refused, not forced),
  // then measure. Frame disagreement is still reported, as `candidateFit.ink.frameDelta`.
  // Registration is reported when it is refused: a framing mismatch must not look like missing content.
  const inkInfo = opts["no-ink-fit"] ? { skipped: "disabled by --no-ink-fit" } : refitOnInk({ subject, ref: A, W, H, ffmpeg });
  if (inkInfo?.buf) { B = inkInfo.buf; fit = { ...(fit || {}), ink: inkInfo.info }; }
  else if (inkInfo?.skipped) fit = { ...(fit || {}), ink: { skipped: inkInfo.skipped } };
  const grid = Math.max(4, Math.round(Number(opts.grid || 16)));
  const maxMean = Number(opts["max-mean"] || 14);
  const minIoU = Number(opts["min-iou"] || 0.45);
  const diffOut = opts.out ? path.resolve(opts.out) : null;
  if (diffOut) ensureDir(path.dirname(diffOut));

  let sumAbs = 0, inkRef = 0, inkCand = 0, inkInter = 0, diffInk = 0;
  const diffBuf = Buffer.alloc(W * H * 4);
  const cells = new Map();
  // Fixed spatial partitions expose local regressions hidden by whole-image means.
  const tiles = Array.from({length: 12}, () => ({sum: 0, n: 0, mismatch: 0}));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const ar = A[i + 3] < 128 ? 255 : A[i], ag = A[i + 3] < 128 ? 255 : A[i + 1], ab = A[i + 3] < 128 ? 255 : A[i + 2];
      const br = B[i + 3] < 128 ? 255 : B[i], bg = B[i + 3] < 128 ? 255 : B[i + 1], bb = B[i + 3] < 128 ? 255 : B[i + 2];
      const d = (Math.abs(ar - br) + Math.abs(ag - bg) + Math.abs(ab - bb)) / 3;
      sumAbs += d;
      const la = 0.299 * ar + 0.587 * ag + 0.114 * ab;
      const lb = 0.299 * br + 0.587 * bg + 0.114 * bb;
      const ia = la < 215, ib = lb < 215;
      const tile = tiles[Math.floor(y * 3 / H) * 4 + Math.floor(x * 4 / W)];
      tile.sum += d;
      tile.n++;
      if (ia !== ib) tile.mismatch++;
      if (ia) inkRef++;
      if (ib) inkCand++;
      if (ia && ib) inkInter++;
      if (ia !== ib) {
        diffInk++;
        const key = `${Math.floor(x / grid) * grid},${Math.floor(y / grid) * grid}`;
        cells.set(key, (cells.get(key) || 0) + 1);
      }
      const amp = Math.min(255, d * 3.2);
      diffBuf[i] = 255;
      diffBuf[i + 1] = 255 - amp;
      diffBuf[i + 2] = 255 - amp;
      diffBuf[i + 3] = 255;
    }
  }
  const meanAbs = sumAbs / (W * H);
  const union = inkRef + inkCand - inkInter;
  const inkIoU = union ? inkInter / union : 1;
  let hotspots = [...cells.entries()]
    .map(([k, n]) => { const [x, y] = k.split(",").map(Number); return { x, y, diffPx: n, share: Number((n / Math.max(1, diffInk)).toFixed(3)) }; })
    .sort((a, b) => b.diffPx - a.diffPx).slice(0, 12);

  const mapFile = opts.map || opts.source;
  let mapped = false;
  if (mapFile && hotspots.length) {
    const src = await loadElements(mapFile, findRoot());
    hotspots = mapHotspots(hotspots, src.elements, grid);
    mapped = true;
  }

  if (diffOut) {
    const tmp = tempDir("semagram-review-");
    const rawPath = path.join(tmp, "diff.raw");
    fs.writeFileSync(rawPath, diffBuf);
    const r = run(ffmpeg, ["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-i", rawPath, "-frames:v", "1", diffOut]);
    fs.rmSync(tmp, { recursive: true, force: true });
    if (r.status !== 0) throw new Error("Failed to write diff image: " + String(r.stderr || "").slice(0, 200));
  }
  const pass = meanAbs <= maxMean && inkIoU >= minIoU;
  return {
    ref, cand, width: W, height: H,
    candidateScaled: cs.w !== W || cs.h !== H,
    candidateSize: { w: cs.w, h: cs.h },
    candidateFit: fit,
    meanAbs: Number(meanAbs.toFixed(2)),
    inkIoU: Number(inkIoU.toFixed(3)),
    inkRef, inkCand, diffInkPixels: diffInk,
    tiles: tiles.map(t => ({mean: t.sum / Math.max(1,t.n), mismatch: t.mismatch})),
    hotspots, mapped,
    thresholds: { maxMean, minIoU },
    pass,
    diff: diffOut,
  };
}

export function hotspotText(h) {
  const near = h.near && h.near.length ? "→" + h.near.map(n => {
    const loc = n.id || (n.line ? `L${n.line}` : n.type);
    return loc + (n.line && n.id ? `@L${n.line}` : "") + (n.dist ? `(${n.dist}px)` : "");
  }).join(",") : "";
  return `(${h.x},${h.y}):${h.diffPx}${near}`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const rep = await reviewImages(opts);
    if (opts.json) console.log(JSON.stringify(rep));
    else {
      console.log(`meanAbs=${rep.meanAbs} inkIoU=${rep.inkIoU} diffInk=${rep.diffInkPixels} ${rep.pass ? "PASS" : "FAIL"}${rep.diff ? " diff=" + rep.diff : ""}`);
      if (rep.hotspots.length) console.log("hotspots: " + rep.hotspots.map(hotspotText).join(" "));
      if (rep.hotspots.length && !rep.mapped) console.log("hint: add --map <source> to map hotspots to element IDs / DSL lines");
    }
    process.exitCode = opts.strict && !rep.pass ? 1 : 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
