// Fast SVG rasterisation for local previews and exports.
//
// The browser/inspector rasteriser costs about two seconds of process start-up per frame, which
// dominates every preview, every iterate proposal and every benchmark re-render. resvg is a native
// single-pass renderer: when it is installed it renders the same SVG in a few hundred milliseconds
// with cleaner edge coverage. It is an optional dependency — callers fall back to their own
// rasteriser whenever the module is missing, so a clone without `npm install` keeps working.
import zlib from "node:zlib";
let resvgPromise;
async function loadResvg() {
  if (resvgPromise === undefined) resvgPromise = import("@resvg/resvg-js").then(m => m.Resvg || m.default?.Resvg || null).catch(() => null);
  return resvgPromise;
}

export const hasFastRaster = async () => (await loadResvg()) !== null;

function downsample(img, width, height, scale) {
  const sw = img.width, sh = img.height, px = img.pixels;
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const y0 = Math.floor(y * scale), y1 = Math.min(sh, Math.floor((y + 1) * scale));
    for (let x = 0; x < width; x++) {
      const x0 = Math.floor(x * scale), x1 = Math.min(sw, Math.floor((x + 1) * scale));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let sy = y0; sy < y1; sy++) {
        const row = sy * sw * 4;
        for (let sx = x0; sx < x1; sx++) {
          const i = row + sx * 4;
          r += px[i]; g += px[i + 1]; b += px[i + 2]; a += px[i + 3]; n++;
        }
      }
      const o = (y * width + x) * 4;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = a / n;
    }
  }
  return { width, height, pixels: out };
}

// Render SVG text to PNG bytes at width x height (rounded). `supersample` renders at N times the
// target size and box-filters down, which is what keeps glyph and line edges faithful at 1x.
// Returns null when the fast rasteriser is unavailable, so the caller can use its usual path.
export async function rasterPng(svg, { width, height, supersample = 1, background = "#ffffff" } = {}) {
  const Resvg = await loadResvg();
  if (!Resvg) return null;
  const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height));
  const ss = Math.max(1, Math.min(4, Math.round(supersample || 1)));
  const sized = svg.replace(/<svg\b([^>]*)/, (m, attrs) => `<svg${attrs.replace(/\swidth="[^"]*"|\sheight="[^"]*"/g, "")} width="${w * ss}" height="${h * ss}"`);
  const rendered = new Resvg(sized, { font: { loadSystemFonts: true }, background, fitTo: { mode: "original" } }).render();
  const final = ss > 1 ? downsample(rendered, w, h, ss) : rendered;
  const bytes = Buffer.from(final.pixels.buffer, final.pixels.byteOffset, final.pixels.length);
  return encodePng(final.width, final.height, bytes);
}

// Minimal PNG encoder (RGBA8, no filtering strategy beyond "none") — avoids depending on a second
// image library just to write the buffer resvg already produced.
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
export function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0)),
  ]);
}

// CLI: node scripts/raster.mjs in.svg out.png <width> <height> [supersample]
// Exits 2 when no fast rasteriser is installed, so shell callers can fall back to their own.
if (process.argv[1] && process.argv[1].endsWith("raster.mjs")) {
  const [svgPath, pngPath, w, h, ss] = process.argv.slice(2);
  const fs = await import("node:fs");
  const png = await rasterPng(fs.readFileSync(svgPath, "utf8"), { width: Number(w), height: Number(h), supersample: Number(ss || 1) });
  if (!png) process.exit(2);
  fs.writeFileSync(pngPath, png);
}
