// Colour maths shared by the compilers, the generators and the L1 geometry report: WCAG contrast,
// colour-blind simulation, and the contrast-aware ink resolver that keeps text legible on whatever
// fill it lands on. Pure functions, no DOM.

const clamp01 = v => Math.max(0, Math.min(1, v));

const NAMED = {
  white: "#ffffff", black: "#000000", red: "#ff0000", green: "#008000", blue: "#0000ff",
  gray: "#808080", grey: "#808080", none: null, transparent: null,
};
export function parseColor(value) {
  if (value === undefined || value === null) return null;
  const raw = String(value).trim().toLowerCase();
  if (!raw || raw === "none" || raw === "transparent" || raw.startsWith("url(")) return null;
  const named = NAMED[raw];
  const hex = named !== undefined ? named : raw;
  if (hex === null) return null;
  let m = /^#([0-9a-f]{3,8})$/.exec(hex);
  if (m) {
    const h = m[1];
    if (h.length === 3 || h.length === 4) {
      const [r, g, b, a] = h.split("").map(c => parseInt(c + c, 16));
      return { r, g, b, a: h.length === 4 ? a / 255 : 1 };
    }
    if (h.length === 6 || h.length === 8) {
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
    }
    return null;
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/.exec(raw);
  if (m) return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
  return null;
}
export const toHex = c => "#" + [c.r, c.g, c.b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const linear = v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function luminance(c) { return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b); }
export function contrastRatio(fg, bg) {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
export function blend(fg, bg) {
  const a = clamp01(fg.a ?? 1);
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}
// Chroma tells a semantic hue from a neutral ink or paper. Slate text inks (#334155, #64748b)
// and near-white paper tints (#eff6ff, #dbeafe) carry a slight blue cast but are neutrals: their
// channel spread stays under ~19% of full scale, while a semantic accent is far more saturated.
export function isChromatic(c) {
  const max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b);
  if (max - min < 48) return false;
  const l = luminance(c);
  return l > 0.02 && l < 0.9;
}
export function chroma(c) { return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b); }
// Hue angle in degrees, or null for an achromatic colour.
export function hueOf(c) {
  const r = c.r / 255, g = c.g / 255, b = c.b / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return null;
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
// Named hue family: shades, tints and deep tones of one hue share a family, so a palette is
// counted in hue families (色系) rather than in hex values.
export function hueFamily(c) {
  const h = hueOf(c);
  if (h === null) return null;
  if (h < 15 || h >= 345) return "red";
  if (h < 45) return "orange";
  if (h < 70) return "yellow";
  if (h < 165) return "green";
  if (h < 200) return "cyan";
  if (h < 250) return "blue";
  if (h < 290) return "purple";
  return "magenta";
}
function rgbToLab(c) {
  const r = linear(c.r), g = linear(c.g), b = linear(c.b);
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export function deltaE(a, b) {
  const [l1, a1, b1] = rgbToLab(a), [l2, a2, b2] = rgbToLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}
// Machado et al. 2009, severity 1.0, applied in linear RGB.
const CVD = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
};
export function simulateCvd(c, kind) {
  const m = CVD[kind];
  const r = linear(c.r), g = linear(c.g), b = linear(c.b);
  const out = m.map(row => row[0] * r + row[1] * g + row[2] * b);
  const enc = v => { const x = clamp01(v); return 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055); };
  return { r: enc(out[0]), g: enc(out[1]), b: enc(out[2]), a: 1 };
}

// WCAG large text: 18pt, or 14pt bold. SVG font sizes are CSS pixels, so 18pt = 24px and
// 14pt bold = 18.66px.
export const isLargeText = (size, weight) => { const s = Number(size) || 12; return s >= 24 || (s >= 18.66 && /bold|[6-9]00/i.test(String(weight ?? ""))); };
export const requiredContrast = (size, weight) => (isLargeText(size, weight) ? 3 : 4.5);

const mixRgb = (a, b, t) => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: 1 });
const BLACK = { r: 0, g: 0, b: 0, a: 1 }, WHITE = { r: 255, g: 255, b: 255, a: 1 };

// Nearest colour to `preferred` that reaches `minRatio` against `background`: walk from the
// preferred colour toward black and toward white in small steps, keep the first passing colour on
// each side, and return whichever moved less (Lab ΔE). Hue is preserved because the walk is a
// straight mix toward an achromatic endpoint.
export function readableOn(background, preferred, { minRatio = 4.5 } = {}) {
  const bg = typeof background === "string" ? parseColor(background) : background;
  const fg = typeof preferred === "string" ? parseColor(preferred) : preferred;
  if (!fg) return { color: preferred, ratio: null, adjusted: false };
  if (!bg) return { color: toHex(fg), ratio: null, adjusted: false };
  const startHex = toHex(fg);
  const start = contrastRatio(parseColor(startHex), bg);
  if (start >= minRatio - 1e-9) return { color: startHex, ratio: start, adjusted: false };
  let best = null;
  for (const target of [BLACK, WHITE]) {
    for (let i = 1; i <= 100; i++) {
      const c = mixRgb(fg, target, i / 100);
      const hex = toHex(c);
      const q = parseColor(hex);
      const r = contrastRatio(q, bg);
      if (r >= minRatio - 1e-9) {
        const d = deltaE(fg, q);
        if (!best || d < best.delta) best = { color: hex, ratio: r, delta: d };
        break;
      }
    }
  }
  if (best) return { color: best.color, ratio: best.ratio, adjusted: true };
  // A mid-grey background cannot reach 4.5 with any ink; take the higher-contrast endpoint.
  const dark = contrastRatio(BLACK, bg), light = contrastRatio(WHITE, bg);
  const c = dark >= light ? BLACK : WHITE;
  return { color: toHex(c), ratio: Math.max(dark, light), adjusted: true };
}

// Keep a text/fill pair legible by changing whichever side moves less: the ink or the fill.
export function readablePair(background, foreground, { minRatio = 4.5 } = {}) {
  const bg = typeof background === "string" ? parseColor(background) : background;
  const fg = typeof foreground === "string" ? parseColor(foreground) : foreground;
  if (!bg || !fg) return { background: typeof background === "string" ? background : toHex(bg), foreground: typeof foreground === "string" ? foreground : toHex(fg), ratio: null, adjusted: "none" };
  const start = contrastRatio(fg, bg);
  if (start >= minRatio - 1e-9) return { background: toHex(bg), foreground: toHex(fg), ratio: start, adjusted: "none" };
  const text = readableOn(bg, fg, { minRatio });
  const fill = readableOn(fg, bg, { minRatio });
  const textDelta = deltaE(fg, parseColor(text.color)), fillDelta = deltaE(bg, parseColor(fill.color));
  if (fillDelta < textDelta) return { background: fill.color, foreground: toHex(fg), ratio: fill.ratio, adjusted: "fill" };
  return { background: toHex(bg), foreground: text.color, ratio: text.ratio, adjusted: "text" };
}

// Pick a dark ink or white for a fill, whichever reads better.
export function suggestInk(background, { minRatio = 4.5 } = {}) {
  const bg = typeof background === "string" ? parseColor(background) : background;
  if (!bg) return { color: "#111827", ratio: null };
  const dark = readableOn(bg, "#111827", { minRatio }), light = readableOn(bg, "#ffffff", { minRatio });
  return (dark.ratio ?? 0) >= (light.ratio ?? 0) ? dark : light;
}
