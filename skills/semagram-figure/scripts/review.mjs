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
// A JPEG reference carries isolated noise pixels just under the threshold; a single one at the
// frame edge would stretch the ink box by a pixel and trigger a whole-image rescale. Only ink
// that touches another ink pixel (4-neighbour) counts as content, so 1px lines survive while
// lone noise pixels do not.
function inkBox(buf, W, H) {
  const ink = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const l = buf[i + 3] < 128 ? 255 : 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
    if (l < 215) ink[y * W + x] = 1;
  }
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!ink[y * W + x]) continue;
    const linked = (x > 0 && ink[y * W + x - 1]) || (x < W - 1 && ink[y * W + x + 1]) ||
      (y > 0 && ink[(y - 1) * W + x]) || (y < H - 1 && ink[(y + 1) * W + x]);
    if (!linked) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < x0 ? null : { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

const lanczosNeedsCrop = (cropX, cropY, keepW, keepH, fw, fh) => cropX > 0 || cropY > 0 || keepW < fw || keepH < fh;

// Register content on content: uniform-ish scale plus translation from ink extent to ink extent.
function refitOnInk({ subject, ref, W, H, ffmpeg }) {
  const rb = inkBox(ref, W, H), cb = inkBox(rawRgba(ffmpeg, subject, W, H, false), W, H);
  if (!rb || !cb) return { skipped: "no ink to register on" };
  const sx = rb.w / cb.w, sy = rb.h / cb.h;
  if (!(sx > 0.4 && sx < 2.5 && sy > 0.4 && sy < 2.5)) return { skipped: `ink scale ${sx.toFixed(2)}x${sy.toFixed(2)} is outside the supported range` };
  const aspectDelta = Math.abs(sx / sy - 1);
  // Content registration may translate and scale uniformly. A larger aspect difference means the
  // candidate's ink is misdrawn, and stretching it into place would hide that behind a better score.
  if (aspectDelta > 0.015) return { skipped: "ink aspect differs by " + (aspectDelta * 100).toFixed(1) + "%; content registration refused rather than forcing a stretch" };
  const fw = Math.max(1, Math.round(W * sx)), fh = Math.max(1, Math.round(H * sy));
  const dx = Math.round(rb.x0 - cb.x0 * sx), dy = Math.round(rb.y0 - cb.y0 * sy);
  // A registration worth making: a whole-pixel nudge inside the antialiasing noise of the ink
  // threshold is not a layout error, and resampling for it blurs the candidate more than it helps.
  if (Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01 && Math.abs(dx) < 3 && Math.abs(dy) < 3) {
    return { skipped: `ink already aligned within ${Math.max(Math.abs(dx), Math.abs(dy))}px` };
  }
  // The registered frame can be larger than the reference (a candidate with tighter margins), so
  // the transform crops the excess before it pads; pad alone fails there.
  const cropX = Math.max(0, -dx), cropY = Math.max(0, -dy);
  const placeX = Math.max(0, dx), placeY = Math.max(0, dy);
  const keepW = Math.min(fw - cropX, W - placeX), keepH = Math.min(fh - cropY, H - placeY);
  if (keepW < 1 || keepH < 1) return { skipped: "registration transform leaves no visible area" };
  const vf = [`scale=${fw}:${fh}:flags=lanczos`];
  if (lanczosNeedsCrop(cropX, cropY, keepW, keepH, fw, fh)) vf.push(`crop=${keepW}:${keepH}:${cropX}:${cropY}`);
  vf.push(`pad=${W}:${H}:${placeX}:${placeY}:color=white`);
  const out = path.join(tempDir("semagram-inkfit-"), "cand.png");
  const r = run(ffmpeg, ["-y", "-v", "error", "-i", subject, "-vf", vf.join(","), "-frames:v", "1", out]);
  if (r.status !== 0) return { skipped: "registration transform failed" };
  return {
    buf: rawRgba(ffmpeg, out, W, H, false),
    info: {
      sx: Number(sx.toFixed(4)), sy: Number(sy.toFixed(4)), dx, dy,
      aspectDelta: Number(aspectDelta.toFixed(4)),
      refBox: [rb.x0, rb.y0, rb.w, rb.h], candBox: [cb.x0, cb.y0, cb.w, cb.h],
    },
  };
}

// Fit a candidate into the reference frame and register its content on the reference's content.
// Shared with the residual diagnostics so a case is never described with a different transform
// from the one the gate measured it with.
export function fitPair({ refFile, candFile, noInkFit }) {
  const ffmpeg = which("ffmpeg");
  if (!ffmpeg) throw new Error("ffmpeg not found in PATH (required for pixel review; run doctor.mjs)");
  const rs = imageSize(refFile, ffmpeg), cs = imageSize(candFile, ffmpeg);
  const W = rs.w, H = rs.h;
  const A = rawRgba(ffmpeg, refFile, W, H, false);
  let fit = null, subject = candFile;
  if (cs.w !== W || cs.h !== H) {
    const scale = Math.min(W / cs.w, H / cs.h);
    const fw = Math.max(1, Math.round(cs.w * scale)), fh = Math.max(1, Math.round(cs.h * scale));
    const dx = Math.round((W - fw) / 2), dy = Math.round((H - fh) / 2);
    fit = { scale: Number(scale.toFixed(4)), dx, dy, w: fw, h: fh, aspectDelta: Number((Math.abs(cs.w / cs.h - W / H) / (W / H)).toFixed(4)) };
    const fitted = path.join(tempDir("semagram-fit-"), "cand.png");
    const r = run(ffmpeg, ["-y", "-v", "error", "-i", candFile, "-vf",
      `scale=${fw}:${fh}:flags=lanczos,pad=${W}:${H}:${dx}:${dy}:color=white`,
      "-frames:v", "1", fitted]);
    if (r.status !== 0) throw new Error("ffmpeg failed to fit candidate: " + String(r.stderr || "").slice(0, 200));
    subject = fitted;
  }
  let B = rawRgba(ffmpeg, subject, W, H, false);
  const inkInfo = noInkFit ? { skipped: "disabled by --no-ink-fit" } : refitOnInk({ subject, ref: A, W, H, ffmpeg });
  if (inkInfo?.buf) { B = inkInfo.buf; fit = { ...(fit || {}), ink: inkInfo.info }; }
  else if (inkInfo?.skipped) fit = { ...(fit || {}), ink: { skipped: inkInfo.skipped } };
  return { A, B, W, H, fit, candidateSize: cs };
}

// Structural similarity with the definition the benchmark gate uses
// (skimage.metrics.structural_similarity: 7x7 uniform window, reflect padding, data_range=1,
// K1=0.01, K2=0.03, averaged over RGB channels and over the cropped interior), so verify shows
// the gate metric itself instead of a proxy. Integral images keep it O(W*H).
export function ssimOf(A, B, W, H) {
  const win = 7, pad = 3, C1 = 0.0001, C2 = 0.0009;
  const rw = W + 2 * pad, rh = H + 2 * pad;
  const reflect = (i, n) => { let v = i; while (v < 0 || v >= n) { if (v < 0) v = -v; if (v >= n) v = 2 * n - 2 - v; } return v; };
  const chan = (buf, k, ch) => (buf[k + 3] < 128 ? 1 : buf[k + ch] / 255);
  let total = 0, count = 0;
  const tileSum = new Float64Array(12), tileN = new Float64Array(12);
  for (let ch = 0; ch < 3; ch++) {
    const x = new Float64Array(rw * rh), y = new Float64Array(rw * rh);
    for (let j = 0; j < rh; j++) {
      const sy = reflect(j - pad, H);
      for (let i = 0; i < rw; i++) {
        const sx = reflect(i - pad, W);
        const k = (sy * W + sx) * 4;
        x[j * rw + i] = chan(A, k, ch);
        y[j * rw + i] = chan(B, k, ch);
      }
    }
    const ix = new Float64Array((rw + 1) * (rh + 1)), iy = new Float64Array((rw + 1) * (rh + 1));
    const ixx = new Float64Array((rw + 1) * (rh + 1)), iyy = new Float64Array((rw + 1) * (rh + 1)), ixy = new Float64Array((rw + 1) * (rh + 1));
    for (let j = 0; j < rh; j++) {
      let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
      for (let i = 0; i < rw; i++) {
        const a = x[j * rw + i], b = y[j * rw + i];
        sx += a; sy += b; sxx += a * a; syy += b * b; sxy += a * b;
        const o = (j + 1) * (rw + 1) + (i + 1), up = j * (rw + 1) + (i + 1);
        ix[o] = ix[up] + sx; iy[o] = iy[up] + sy; ixx[o] = ixx[up] + sxx; iyy[o] = iyy[up] + syy; ixy[o] = ixy[up] + sxy;
      }
    }
    const box = (I, x0, y0) => I[(y0 + win) * (rw + 1) + (x0 + win)] - I[y0 * (rw + 1) + (x0 + win)] - I[(y0 + win) * (rw + 1) + x0] + I[y0 * (rw + 1) + x0];
    const n = win * win, covNorm = n / (n - 1);
    for (let y0 = pad; y0 < H - pad; y0++) {
      for (let x0 = pad; x0 < W - pad; x0++) {
        const mx = box(ix, x0, y0) / n, my = box(iy, x0, y0) / n;
        const vx = covNorm * (box(ixx, x0, y0) / n - mx * mx), vy = covNorm * (box(iyy, x0, y0) / n - my * my);
        const cxy = covNorm * (box(ixy, x0, y0) / n - mx * my);
        const v = ((2 * mx * my + C1) * (2 * cxy + C2)) / ((mx * mx + my * my + C1) * (vx + vy + C2));
        total += v;
        count++;
        const ti = Math.floor(y0 * 3 / H) * 4 + Math.floor(x0 * 4 / W);
        tileSum[ti] += v;
        tileN[ti]++;
      }
    }
  }
  return {
    ssim: count ? total / count : 1,
    tiles: Array.from(tileSum, (v, i) => (tileN[i] ? Number((v / tileN[i]).toFixed(4)) : null)),
  };
}

export async function reviewImages(opts) {
  const ref = path.resolve(opts.ref || "");
  const cand = path.resolve(opts.cand || "");
  if (!opts.ref || !fs.existsSync(ref)) throw new Error("--ref image not found: " + (opts.ref || "(missing)"));
  if (!opts.cand || !fs.existsSync(cand)) throw new Error("--cand image not found: " + (opts.cand || "(missing)"));
  const { A, B, W, H, fit, candidateSize: cs } = fitPair({ refFile: ref, candFile: cand, noInkFit: opts["no-ink-fit"] });
  const ffmpeg = which("ffmpeg");
  const grid = Math.max(4, Math.round(Number(opts.grid || 16)));
  const maxMean = Number(opts["max-mean"] || 14);
  const minIoU = Number(opts["min-iou"] || 0.45);
  const diffOut = opts.out ? path.resolve(opts.out) : null;
  if (diffOut) ensureDir(path.dirname(diffOut));

  let sumAbs = 0, inkRef = 0, inkCand = 0, inkInter = 0, diffInk = 0;
  // Soft ink masks (diagnostic only): a hard L<215 threshold makes inkIoU drop when a candidate
  // uses blur/soft edges even while meanAbs improves, so report a graded overlap alongside it.
  let softInter = 0, softUnion = 0;
  // Which kind of error carries the gap: missing content, extra content, wrong tone inside ink,
  // wrong background tone, or sub-threshold shade. A single meanAbs hides which job is next.
  const residual = { missingInk: 0, extraInk: 0, toneInInk: 0, backgroundTone: 0, shade: 0 };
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
      const wa = Math.max(0, Math.min(1, (235 - la) / 60)), wb = Math.max(0, Math.min(1, (235 - lb) / 60));
      softInter += Math.min(wa, wb); softUnion += Math.max(wa, wb);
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
      let cls;
      if (ia && !ib) cls = lb > 235 ? "missingInk" : "toneInInk";
      else if (ib && !ia) cls = la > 235 ? "extraInk" : "toneInInk";
      else if (ia && ib) cls = d > 25 ? "toneInInk" : "shade";
      else cls = d > 12 ? "backgroundTone" : "shade";
      residual[cls] += d;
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
  const ssimRes = ssimOf(A, B, W, H);
  const ssim = ssimRes.ssim;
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
  const residualShare = Object.fromEntries(Object.entries(residual).map(([k, v]) => [k, Number((v / Math.max(1e-9, sumAbs) * 100).toFixed(1))]));
  const residualAbs = Object.fromEntries(Object.entries(residual).map(([k, v]) => [k, Number((v / (W * H)).toFixed(2))]));
  return {
    ref, cand, width: W, height: H,
    candidateScaled: cs.w !== W || cs.h !== H,
    candidateSize: { w: cs.w, h: cs.h },
    candidateFit: fit,
    meanAbs: Number(meanAbs.toFixed(2)),
    ssim: Number(ssim.toFixed(4)),
    inkIoU: Number(inkIoU.toFixed(3)),
    inkIoU_soft: Number((softUnion ? softInter / softUnion : 1).toFixed(3)),
    inkRef, inkCand, diffInkPixels: diffInk,
    tiles: tiles.map((t, i) => ({mean: t.sum / Math.max(1,t.n), mismatch: t.mismatch, ssim: ssimRes.tiles[i]})),
    hotspots, mapped,
    residual: { share: residualShare, abs: residualAbs },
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
      console.log(`meanAbs=${rep.meanAbs} ssim=${rep.ssim} inkIoU=${rep.inkIoU} inkIoU_soft=${rep.inkIoU_soft} diffInk=${rep.diffInkPixels} ${rep.pass ? "PASS" : "FAIL"}${rep.diff ? " diff=" + rep.diff : ""}`);
      if (rep.hotspots.length) console.log("hotspots: " + rep.hotspots.map(hotspotText).join(" "));
      if (rep.hotspots.length && !rep.mapped) console.log("hint: add --map <source> to map hotspots to element IDs / DSL lines");
    }
    process.exitCode = opts.strict && !rep.pass ? 1 : 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
