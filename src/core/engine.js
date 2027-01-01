(() => {
  // ===== Themes / Publication Palettes =====
  const THEMES = {
    original: { bg: "#ffffff", ink: "#111827", muted: "#475569", known: "#4a86c5", emerging: "#fce588", query: "#9d83be", clsGreen: "#4f7c3c", repBrown: "#7c3008", genBlue: "#2f578e", accent: "#7c3aed" },
    neurips:  { bg: "#ffffff", ink: "#1e293b", muted: "#64748b", known: "#6366f1", emerging: "#fbbf24", query: "#a855f7", clsGreen: "#0d9488", repBrown: "#ea580c", genBlue: "#2563eb", accent: "#6366f1" },
    cvpr:     { bg: "#ffffff", ink: "#0f172a", muted: "#475569", known: "#2563eb", emerging: "#f59e0b", query: "#ec4899", clsGreen: "#16a34a", repBrown: "#dc2626", genBlue: "#4f46e5", accent: "#e11d48" },
    nature:   { bg: "#fcfcfb", ink: "#1f2937", muted: "#6b7280", known: "#3c5488", emerging: "#f39b7f", query: "#8491b4", clsGreen: "#00a087", repBrown: "#e64b35", genBlue: "#4dbbd5", accent: "#00a087" },
    science:  { bg: "#ffffff", ink: "#111827", muted: "#4b5563", known: "#3b4992", emerging: "#ee0000", query: "#631879", clsGreen: "#008b45", repBrown: "#a20056", genBlue: "#008280", accent: "#3b4992" },
    dark:     { bg: "#0f172a", ink: "#f1f5f9", muted: "#94a3b8", known: "#38bdf8", emerging: "#facc15", query: "#c084fc", clsGreen: "#34d399", repBrown: "#fb923c", genBlue: "#60a5fa", accent: "#34d399" }
  };
  // Editable primitive style tokens: every primitive default resolves through this table, so the
  // base style of a figure can be changed without touching each element. Override per document
  // with `tokens key=value ...` (or `tokens profile=topconf`), via compile(code, { tokens }),
  // Semagram.registerTokens({...}) or the CLI `--tokens <file.json|profile>`.
  const THEME_KEYS = ["bg", "ink", "muted", "known", "emerging", "query", "clsGreen", "repBrown", "genBlue", "accent"];
  const STYLE_TOKENS = {
    "rect.fill": "bg", "rect.stroke": "ink", "rect.sw": 1.3, "rect.rx": 8,
    "circle.fill": "bg", "circle.stroke": "ink", "circle.sw": 1.5,
    "dot.fill": "known", "dot.stroke": "ink", "dot.sw": 1.35,
    "ellipse.fill": "query", "ellipse.sw": 0.8,
    "line.stroke": "ink", "line.sw": 1.4,
    "path.stroke": "ink", "path.sw": 1.4,
    "path.join": "miter", "path.round": 0,
    "arrow.head": 3.6,
    "edge.color": "ink", "edge.sw": 1.35,
    "arrow.size": 6,
    "text.font": "math", "text.size": 12.5, "text.color": "ink",
    "math.color": "ink",
    "panel.fill": "#f8fafc", "panel.stroke": "#cbd5e1", "panel.sw": 1.2, "panel.rx": 12, "panel.title_style": "bar",
    "zone.fill": "bg", "zone.stroke": "muted", "zone.sw": 1.4, "zone.rx": 12,
    "poly.fill": "bg", "poly.stroke": "ink", "poly.sw": 1.3,
    "bars.stroke": "ink", "bars.sw": 0.6, "bars.axis": "ink", "bars.axis_sw": 1.2, "bars.rx": 2,
    "grouped_bars.stroke": "ink", "grouped_bars.sw": 0.5, "grouped_bars.axis": "ink", "grouped_bars.axis_sw": 1.2, "grouped_bars.grid": "#e2e8f0", "grouped_bars.rx": 1.5,
    "curve.axis": "ink", "curve.axis_sw": 1.2, "curve.marker_stroke": "#ffffff", "curve.marker_sw": 0.9,
    "vec.stroke": "ink", "vec.sw": 0.95,
    "slab.stroke": "ink", "slab.sw": 0.75,
    "box3d.stroke": "#1f2937", "box3d.sw": 1.3,
    "chip_row.stroke": "#1e293b", "chip_row.sw": 1.2, "chip_row.rx": 6,
    "dot_row.stroke": "#1e293b", "dot_row.sw": 1.2,
    "tokens.stroke": "ink", "tokens.sw": 1.2, "tokens.rx": 4,
    "legend.size": 11, "legend.color": "ink", "legend.stroke": "#1e293b", "legend.sw": 0.8,
    "table.fill": "#ffffff", "table.stroke": "#cbd5e1", "table.sw": 1, "table.header_fill": "#e2e8f0", "table.zebra": "#f8fafc", "table.rx": 4,
    "code.fill": "#f8fafc", "code.stroke": "#cbd5e1", "code.sw": 1, "code.title_fill": "#e2e8f0", "code.rx": 6,
    "wave.fill": "#f8fafc", "wave.stroke": "#64748b", "wave.sw": 1.3,
    "heatmap.cell_rx": 2, "heatmap.gap": 1, "heatmap.cell_stroke": "none", "heatmap.cell_sw": 0.8,
    "badge.fill": "#e2e8f0",
    "bars.label_color": "muted", "bars.value_color": "ink", "bars.label_size": 9.5,
    "grouped_bars.label_color": "muted", "grouped_bars.value_color": "ink", "grouped_bars.label_size": 9.5,
    "curve.label_color": "muted", "curve.label_size": 9.5,
    "heatmap.label_color": "muted", "heatmap.cell_ink": "#111827", "heatmap.cell_ink_light": "#ffffff", "heatmap.label_size": 9.5,
    "table.color": "#111827", "table.header_color": "#111827", "table.size": 11,
    "code.color": "#1e293b", "code.title_color": "#334155", "code.lineno_color": "#94a3b8", "code.comment_color": "#64748b", "code.string_color": "#0f766e", "code.number_color": "#b45309", "code.keyword_color": "#1d4ed8", "code.size": 11,
    "vec.label_color": "#111827", "vec.top_color": "ink", "vec.label_size": 11.5, "vec.top_size": 10.5,
    "slab.label_color": "#111827", "slab.label_size": 8.5, "slab.side_label_size": 9.5,
    "box3d.label_color": "#0f172a", "box3d.label_size": 11.5,
    "wave.label_color": "ink", "wave.label_size": 10,
    "dot_row.label_color": "#475569", "dot_row.label_size": 10.5,
    "badge.color": "ink", "badge.size": 10.5,
    "chip_row.size": 11, "chip_row.color": "#111827",
    "tokens.size": 10.5, "tokens.color": "ink",
  };
  // Style profiles: named token bundles. `topconf` is the top-conference default for generated
  // figures (canvas figure=method|data): light neutral strokes, sans labels, flat borderless
  // panels with text titles, modern accent palette. Legacy replication canvases keep the old
  // defaults so frozen regression baselines stay byte-stable.
  const STYLE_PROFILES = {
    legacy: {},
    topconf: {
      "rect.fill": "bg", "rect.stroke": "#cbd5e1", "rect.sw": 0.8, "rect.rx": 6,
      "circle.fill": "bg", "circle.stroke": "#94a3b8", "circle.sw": 0.8,
      "dot.fill": "#2563eb", "dot.stroke": "#ffffff", "dot.sw": 0.8,
      "ellipse.fill": "#7c3aed", "ellipse.sw": 0.8,
      "line.stroke": "#334155", "line.sw": 1.6,
      "path.stroke": "#334155", "path.sw": 1.6,
      "path.join": "round", "path.round": 6,
      "arrow.head": 4.2,
      "edge.color": "#334155", "edge.sw": 1.2,
      "arrow.size": 9,
      "text.font": "sans", "text.size": 16, "text.color": "ink",
      "math.color": "ink",
      "panel.fill": "#f8fafc", "panel.stroke": "none", "panel.sw": 0, "panel.rx": 10, "panel.title_style": "text",
      "zone.fill": "bg", "zone.stroke": "#cbd5e1", "zone.sw": 0.8, "zone.rx": 8,
      "poly.fill": "bg", "poly.stroke": "#334155", "poly.sw": 1.2,
      "bars.stroke": "none", "bars.sw": 0, "bars.axis": "#94a3b8", "bars.axis_sw": 0.8, "bars.rx": 2,
      "grouped_bars.stroke": "none", "grouped_bars.sw": 0, "grouped_bars.axis": "#94a3b8", "grouped_bars.axis_sw": 0.8, "grouped_bars.grid": "#e2e8f0", "grouped_bars.rx": 1.5,
      "curve.axis": "#94a3b8", "curve.axis_sw": 0.8, "curve.marker_stroke": "#ffffff", "curve.marker_sw": 0.8,
      "vec.stroke": "#111827", "vec.sw": 1,
      "slab.stroke": "#94a3b8", "slab.sw": 0.8,
      "box3d.stroke": "#94a3b8", "box3d.sw": 0.8,
      "chip_row.stroke": "#cbd5e1", "chip_row.sw": 0.8, "chip_row.rx": 6,
      "dot_row.stroke": "#ffffff", "dot_row.sw": 0.8,
      "tokens.stroke": "#111827", "tokens.sw": 1.1, "tokens.rx": 2,
      "table.fill": "#ffffff", "table.stroke": "#e2e8f0", "table.sw": 0.8, "table.header_fill": "#f1f5f9", "table.zebra": "#f8fafc", "table.rx": 4,
      "code.fill": "#f8fafc", "code.stroke": "#e2e8f0", "code.sw": 0.8, "code.title_fill": "#f1f5f9", "code.rx": 6,
      "wave.fill": "#f8fafc", "wave.stroke": "#cbd5e1", "wave.sw": 0.8,
      "heatmap.cell_rx": 1.5, "heatmap.gap": 2, "heatmap.cell_stroke": "none", "heatmap.cell_sw": 0.8,
      "badge.fill": "#f1f5f9",
      "bars.label_color": "muted", "bars.value_color": "ink", "bars.label_size": 12,
      "grouped_bars.label_color": "muted", "grouped_bars.value_color": "ink", "grouped_bars.label_size": 12,
      "curve.label_color": "muted", "curve.label_size": 12,
      "heatmap.label_color": "muted", "heatmap.cell_ink": "ink", "heatmap.cell_ink_light": "#ffffff", "heatmap.label_size": 12,
      "table.color": "ink", "table.header_color": "ink", "table.size": 12,
      "code.color": "ink", "code.title_color": "muted", "code.lineno_color": "#94a3b8", "code.comment_color": "#64748b", "code.string_color": "#0f766e", "code.number_color": "#b45309", "code.keyword_color": "#1d4ed8", "code.size": 12,
      "vec.label_color": "ink", "vec.top_color": "ink", "vec.label_size": 12, "vec.top_size": 12,
      "slab.label_color": "ink", "slab.label_size": 12, "slab.side_label_size": 12,
      "box3d.label_color": "ink", "box3d.label_size": 12,
      "wave.label_color": "ink", "wave.label_size": 12,
      "dot_row.label_color": "muted", "dot_row.label_size": 12,
      "badge.color": "ink", "badge.size": 12,
      "chip_row.size": 12, "chip_row.color": "ink",
      "tokens.size": 12, "tokens.color": "ink",
      "legend.size": 12, "legend.color": "ink", "legend.stroke": "#1e293b", "legend.sw": 1.2,
      "ink": "#111827", "muted": "#475569", "known": "#2563eb", "emerging": "#f59e0b", "query": "#7c3aed",
      "clsGreen": "#0f766e", "repBrown": "#d97706", "genBlue": "#1d4ed8", "accent": "#2563eb",
    },
  };

  // Colour maths (WCAG contrast, CVD simulation, contrast-aware ink resolution), inlined from
  // src/core/contrast.mjs at build time so the engine stays a single dependency-free script.
  /* __CONTRAST__ */

  // ===== Plugin Registry =====
  const _customPrimitives = Object.create(null);
  const _datasets = Object.create(null);
  window._semagramMedia = {};

  // ===== Real Canvas2D Text Measurement Cache =====
  const mCanvas = document.createElement("canvas");
  const mCtx = mCanvas.getContext("2d");
  const mCache = new Map();
  const FONT_SERIF = "'Times New Roman', 'SimSun', '宋体', serif";
  const FONT_SANS = "Arial, 'Helvetica Neue', 'SimSun', '宋体', sans-serif";
  const MATH_FONT = FONT_SERIF;
  function measureW(text, size = 12, font = MATH_FONT, weight = "400", style = "normal") {
    if (!text) return 0;
    const key = `${style}|${weight}|${size}|${font}|${text}`;
    if (mCache.has(key)) return mCache.get(key);
    mCtx.font = `${style} ${weight} ${size}px ${font}`;
    const w = mCtx.measureText(text).width;
    mCache.set(key, w);
    return w;
  }
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const num = (v, d = 0) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d);
  // Five-step type scale (12/16/20/24/28). Micro-labels owned by composite primitives
  // (status badges, zoom callout tags) snap to the nearest step so they never invent an
  // off-scale size like 11.4.
  const TYPE_SCALE = [12, 16, 20, 24, 28];
  const snapType = (v, d = 12) => {
    const n = v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d;
    let best = TYPE_SCALE[0], bd = Infinity;
    for (const s of TYPE_SCALE) { const dd = Math.abs(s - n); if (dd < bd) { bd = dd; best = s; } }
    return best;
  };
  // Pixel sigma for blur=: 0/negative disables the filter entirely; positive values keep two
  // decimals so small sigmas (0.1 vs 0.2) stay distinguishable instead of collapsing to a floor.
  const blurSigma = (px) => {
    const v = Number(px);
    if (!Number.isFinite(v) || v <= 0) return 0;
    const r = Math.round(v * 100) / 100;
    return r > 0 ? Math.min(20, r) : 0;
  };
  // Data atoms own their internal geometry; canvas snap=<n> must not round their plot boxes.
  const SNAP_EXEMPT = new Set(["bars", "grouped_bars", "curve", "heatmap", "scatter", "boxplot", "radar", "donut", "pie", "bubble", "hop_graph"]);
  function parseWeight(v, d = "400") {
    if (v === undefined || v === "") return d;
    const k = String(v).toLowerCase();
    if (k === "bold") return "700";
    if (k === "semibold") return "600";
    if (k === "medium") return "500";
    if (k === "normal" || k === "regular") return "400";
    return /^(?:[1-9]00|normal|bold|bolder|lighter)$/.test(k) ? k : d;
  }
  // Configurable drop shadow: shadow=1 uses the default, shadow="dx,dy,blur,opacity" overrides it.
  const DEFAULT_SHADOW = { dx: 2, dy: 2, blur: 3, opacity: 0.18 };
  function shadowSpec(v) {
    if (v === undefined || v === null || v === "") return null;
    const s = String(v).trim();
    if (/^(0|false|no|none|off)$/i.test(s)) return null;
    if (/^(1|true|yes|on)$/i.test(s)) return { ...DEFAULT_SHADOW };
    const parts = s.split(/[,\s]+/).map(Number);
    if (!parts.length || !parts.every(Number.isFinite)) return { ...DEFAULT_SHADOW };
    const [dx = 2, dy = 2, blur = 3, opacity = 0.18] = parts;
    return { dx, dy, blur: Math.max(0, blur), opacity: Math.max(0, Math.min(1, opacity)) };
  }
  // Explicit radial gradient for circle/ellipse: fill=radial:c0->c1.
  function radialGradSpec(v) {
    const m = /^radial:(.+?)->(.+)$/i.exec(String(v ?? "").trim());
    return m ? { c0: m[1].trim(), c1: m[2].trim() } : null;
  }

  function resolveColor(v, theme, fallback) {
    if (!v) return fallback || theme.ink;
    if (Object.hasOwn(theme, v)) return esc(theme[v]);
    const extra = { blue: "#3b82c4", cyan: "#0ea5e9", red: "#dc2626", violet: "#7c3aed", emerald: "#16a34a", amber: "#d97706", slate: "#475569", ink: theme.ink, bg: theme.bg, muted: theme.muted };
    return esc(Object.hasOwn(extra, v) ? extra[v] : v);
  }

  // Minimal PNG encoder (stored deflate blocks): a dense heatmap grid becomes one <image> instead
  // of thousands of <rect> cells, so the SVG stays small while the values stay in the source.
  const PNG_CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const pngCrc32 = (bytes, start, end) => { let c = 0xffffffff; for (let i = start; i < end; i++) c = PNG_CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function pngDataUri(w, h, rgb) {
    const stride = w * 3, raw = new Uint8Array((stride + 1) * h);
    for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
    const blocks = Math.max(1, Math.ceil(raw.length / 65535));
    const z = new Uint8Array(2 + raw.length + blocks * 5 + 4);
    let p = 0; z[p++] = 0x78; z[p++] = 0x01;
    for (let b = 0; b < blocks; b++) {
      const off = b * 65535, len = Math.min(65535, raw.length - off);
      z[p++] = b === blocks - 1 ? 1 : 0; z[p++] = len & 0xff; z[p++] = len >>> 8; z[p++] = (~len) & 0xff; z[p++] = ((~len) >>> 8) & 0xff;
      z.set(raw.subarray(off, off + len), p); p += len;
    }
    let a = 1, bsum = 0;
    for (let i = 0; i < raw.length; i++) { a = (a + raw[i]) % 65521; bsum = (bsum + a) % 65521; }
    z[p++] = bsum >>> 24; z[p++] = (bsum >>> 16) & 0xff; z[p++] = (bsum >>> 8) & 0xff; z[p++] = bsum & 0xff;
    const out = new Uint8Array(8 + 25 + 12 + z.length + 12);
    let o = 0;
    const put = (arr) => { out.set(arr, o); o += arr.length; };
    const chunk = (type, data) => {
      const len = data.length, buf = new Uint8Array(12 + len);
      buf[0] = len >>> 24; buf[1] = (len >>> 16) & 0xff; buf[2] = (len >>> 8) & 0xff; buf[3] = len & 0xff;
      buf[4] = type.charCodeAt(0); buf[5] = type.charCodeAt(1); buf[6] = type.charCodeAt(2); buf[7] = type.charCodeAt(3);
      buf.set(data, 8);
      const c = pngCrc32(buf, 4, 8 + len);
      buf[8 + len] = c >>> 24; buf[9 + len] = (c >>> 16) & 0xff; buf[10 + len] = (c >>> 8) & 0xff; buf[11 + len] = c & 0xff;
      put(buf);
    };
    put([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdr = new Uint8Array(13);
    ihdr[0] = w >>> 24; ihdr[1] = (w >>> 16) & 0xff; ihdr[2] = (w >>> 8) & 0xff; ihdr[3] = w & 0xff;
    ihdr[4] = h >>> 24; ihdr[5] = (h >>> 16) & 0xff; ihdr[6] = (h >>> 8) & 0xff; ihdr[7] = h & 0xff;
    ihdr[8] = 8; ihdr[9] = 2;
    chunk("IHDR", ihdr); chunk("IDAT", z); chunk("IEND", new Uint8Array(0));
    let s = ""; for (let i = 0; i < out.length; i += 0x8000) s += String.fromCharCode.apply(null, out.subarray(i, i + 0x8000));
    return "data:image/png;base64," + (typeof btoa === "function" ? btoa(s) : Buffer.from(out).toString("base64"));
  }

  // ===== Shared `wave` geometry (SVG renderer + native PPTX export) =====
  // Backward-compatible attributes: x y w h rx fill stroke sw color wave_sw label
  // Generic attributes added for arbitrary waveforms:
  //   frame=0        -> omit the bounding box (draw a bare curve inside an existing frame)
  //   pad=<px>       -> horizontal inset of the curve inside the box (default 8)
  //   cycles=<n>     -> number of full periods across the inner width (default 3, fractional allowed)
  //   amp=<ratio>    -> amplitude as a fraction of (h-14) (default 0.42)
  //   amp_px=<px>    -> absolute amplitude in px (overrides amp)
  //   phase=<cycles> -> phase shift in cycles (0.25 = quarter period)
  //   t0, t1         -> normalized [0..1] window of the waveform that is drawn and stretched to the inner width
  //   steps=<n>      -> sampling resolution (default auto: >=48, scaled by drawn periods)
  //   lw=<px>        -> alias of wave_sw (curve stroke width)
  function waveGeom(a, x, y, w, h) {
    const pad = Math.max(0, num(a.pad, 8));
    const x0 = x + pad, x1 = Math.max(x0, x + w - pad);
    const cy = y + h / 2;
    const amp = (a.amp_px !== undefined && a.amp_px !== "") ? num(a.amp_px, 0) : Math.max(0, (h - 14) * num(a.amp, 0.42));
    const cycles = num(a.cycles, 3);
    const phase = num(a.phase, 0);
    let t0 = num(a.t0, 0), t1 = num(a.t1, 1);
    if (!(t1 > t0)) { t0 = 0; t1 = 1; }
    const periods = Math.abs(cycles * (t1 - t0));
    const steps = Math.max(2, Math.round(num(a.steps, Math.max(48, Math.ceil(periods * 32)))));
    return { pad, x0, x1, cy, amp, cycles, phase, t0, t1, steps };
  }
  function wavePoints(a, x, y, w, h) {
    const g = waveGeom(a, x, y, w, h), pts = [];
    for (let i = 0; i <= g.steps; i++) {
      const u = i / g.steps, t = g.t0 + u * (g.t1 - g.t0);
      pts.push([g.x0 + u * (g.x1 - g.x0), g.cy - Math.sin((t * g.cycles + g.phase) * 2 * Math.PI) * g.amp]);
    }
    return pts;
  }
  function waveFramed(a) {
    const f = a.frame === undefined ? "" : String(a.frame).toLowerCase();
    return !(f === "0" || f === "false" || f === "none" || f === "no");
  }

  // ===== Crisp Inline Vector Icons =====
  const ICONS = {
    lock:     (c) => `<rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="${c}" stroke-width="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="${c}" stroke-width="2"/>`,
    flame:    (c) => `<path d="M12 2c2 4 6 6 6 11a6 6 0 1 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 1-5 1-8z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
    cpu:      (c) => `<rect x="6" y="6" width="12" height="12" rx="2" fill="none" stroke="${c}" stroke-width="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" stroke="${c}" stroke-width="1.8"/>`,
    database: (c) => `<ellipse cx="12" cy="6" rx="7" ry="3" fill="none" stroke="${c}" stroke-width="2"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" fill="none" stroke="${c}" stroke-width="2"/>`,
    brain:    (c) => `<circle cx="9" cy="10" r="4" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="15" cy="10" r="4" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M9 14v4M15 14v4M12 6v12" stroke="${c}" stroke-width="1.6"/>`,
    check:    (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="2"/><path d="M8 12l3 3 5-6" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
    warn:       (c) => `<path d="M12 3l9 17H3z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><line x1="12" y1="9" x2="12" y2="14" stroke="${c}" stroke-width="2"/><circle cx="12" cy="17" r="1" fill="${c}"/>`,
    robot:      (c, accent) => `<line x1="12" y1="3" x2="12" y2="7" stroke="${c}" stroke-width="1.8"/><circle cx="12" cy="2.6" r="1.4" fill="${accent || "#f59e0b"}" stroke="${c}" stroke-width="0.9"/><rect x="4" y="7" width="16" height="12" rx="3.2" fill="${accent || "#e0f2fe"}" stroke="${c}" stroke-width="1.8"/><circle cx="9" cy="12" r="1.6" fill="#dc2626"/><circle cx="15" cy="12" r="1.6" fill="#dc2626"/><line x1="8.5" y1="16" x2="15.5" y2="16" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><rect x="1.5" y="10.5" width="2.5" height="5" rx="1" fill="${c}"/><rect x="20" y="10.5" width="2.5" height="5" rx="1" fill="${c}"/>`,
    user:       (c) => `<rect x="2" y="2" width="20" height="20" rx="3" fill="#fef3c7" stroke="none"/><circle cx="12" cy="9.2" r="4" fill="#e0b892" stroke="${c}" stroke-width="1.2"/><path d="M5.5 20.5c0-3.6 2.9-6.2 6.5-6.2s6.5 2.6 6.5 6.2" fill="#d4a373" stroke="${c}" stroke-width="1.2"/>`,
    cross:      (c) => `<path d="M5 5l14 14M19 5L5 19" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>`,
    tick:       (c) => `<path d="M4 13l5 5L20 6" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    gear:       (c) => `<circle cx="12" cy="12" r="4" fill="#e2e8f0" stroke="${c}" stroke-width="1.8"/><circle cx="12" cy="12" r="7.2" fill="none" stroke="${c}" stroke-width="2.6" stroke-dasharray="3.1 2.55"/>`,
    graph:      (c) => `<circle cx="6" cy="12" r="2.8" fill="${c}" fill-opacity="0.25" stroke="${c}" stroke-width="1.7"/><circle cx="18" cy="6.5" r="2.8" fill="${c}" fill-opacity="0.25" stroke="${c}" stroke-width="1.7"/><circle cx="18" cy="17.5" r="2.8" fill="${c}" fill-opacity="0.25" stroke="${c}" stroke-width="1.7"/><line x1="8.6" y1="10.8" x2="15.4" y2="7.7" stroke="${c}" stroke-width="1.7"/><line x1="8.6" y1="13.2" x2="15.4" y2="16.3" stroke="${c}" stroke-width="1.7"/>`,
    doc_search: (c, accent) => `<rect x="3" y="3" width="12" height="17" rx="1.8" fill="#ffffff" stroke="${c}" stroke-width="1.7"/><line x1="6" y1="7.5" x2="12" y2="7.5" stroke="${c}" stroke-width="1.4"/><line x1="6" y1="11" x2="12" y2="11" stroke="${c}" stroke-width="1.4"/><line x1="6" y1="14.5" x2="9.5" y2="14.5" stroke="${c}" stroke-width="1.4"/><circle cx="16.5" cy="14" r="3.8" fill="#f8fafc" stroke="${accent || c}" stroke-width="1.7"/><line x1="19.3" y1="16.8" x2="22" y2="19.5" stroke="${accent || c}" stroke-width="2" stroke-linecap="round"/>`,
    plus_badge: (c) => `<circle cx="12" cy="12" r="9.5" fill="${c}" stroke="none"/><path d="M12 7v10M7 12h10" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>`,
    gavel:      (c) => `<rect x="4" y="6" width="9" height="5" rx="1.2" transform="rotate(-35 8.5 8.5)" fill="#d97706" stroke="${c}" stroke-width="1.3"/><line x1="9" y1="10" x2="17" y2="18" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><rect x="3" y="18.5" width="9" height="2.6" rx="1" fill="#b45309" stroke="${c}" stroke-width="1"/>`,
    scale:      (c) => `<line x1="12" y1="4" x2="12" y2="20" stroke="${c}" stroke-width="1.8"/><line x1="5" y1="7.5" x2="19" y2="7.5" stroke="${c}" stroke-width="1.8"/><path d="M5 7.5L2.5 14h5L5 7.5zM19 7.5L16.5 14h5L19 7.5z" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.2" stroke-linejoin="round"/><line x1="8" y1="20" x2="16" y2="20" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
    shield:     (c) => `<path d="M12 3l8 3.2v5.4c0 4.8-3.4 8.6-8 9.9-4.6-1.3-8-5.1-8-9.9V6.2L12 3z" fill="#fde68a" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="11.5" r="2.6" fill="#f59e0b"/>`,
    scroll:     (c) => `<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#fef3c7" stroke="${c}" stroke-width="1.3"/><line x1="7.5" y1="9" x2="15.5" y2="9" stroke="${c}" stroke-width="1.2"/><line x1="7.5" y1="12.5" x2="15.5" y2="12.5" stroke="${c}" stroke-width="1.2"/><line x1="7.5" y1="16" x2="12.5" y2="16" stroke="${c}" stroke-width="1.2"/>`,
    bulb:       (c) => `<path d="M9 17h6M10 20h4M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.2 1.4 1.3 2.4h5c.1-1 .6-1.8 1.3-2.4A6 6 0 0 0 12 3z" fill="#fde047" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>`,
    scissors:   (c) => `<circle cx="7" cy="17.5" r="3" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="17" cy="17.5" r="3" fill="none" stroke="${c}" stroke-width="1.6"/><line x1="9" y1="15.5" x2="17" y2="4.5" stroke="#475569" stroke-width="1.7" stroke-linecap="round"/><line x1="15" y1="15.5" x2="7" y2="4.5" stroke="#475569" stroke-width="1.7" stroke-linecap="round"/>`,
    checklist:  (c) => `<rect x="4" y="3" width="16" height="18" rx="2" fill="#f8fafc" stroke="${c}" stroke-width="1.4"/><path d="M7.5 8l1.3 1.3L11 7M7.5 12.5l1.3 1.3 2.2-2.3" fill="none" stroke="#16a34a" stroke-width="1.4" stroke-linecap="round"/><line x1="13" y1="8.2" x2="17" y2="8.2" stroke="${c}" stroke-width="1.3"/><line x1="13" y1="12.7" x2="17" y2="12.7" stroke="${c}" stroke-width="1.3"/><line x1="7.5" y1="17" x2="17" y2="17" stroke="${c}" stroke-width="1.2"/>`,
    q_bubble:   (c) => `<path d="M4 5.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4.5 3.5V16.5H6a2 2 0 0 1-2-2v-9z" fill="#fef3c7" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/><text x="12" y="13.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="${c}">Q</text>`,
    sync:       (c) => `<path d="M5 10a7 7 0 0 1 12-3l2-2v5h-5l2-2a5 5 0 0 0-8.6 2.2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 14a7 7 0 0 1-12 3l-2 2v-5h5l-2 2a5 5 0 0 0 8.6-2.2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    tools:    (c, accent) => `<path d="M14.5 3.5a4.5 4.5 0 0 0-5.9 5.9L3 15l3 3 5.6-5.6a4.5 4.5 0 0 0 5.9-5.9l-2.6 2.6-2.4-.6-.6-2.4z" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 13l7 7" stroke="${accent || c}" stroke-width="2" stroke-linecap="round"/>`,
    search:   (c) => `<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="${c}" stroke-width="2"/><line x1="15.5" y1="15.5" x2="21" y2="21" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`,
    pin:      (c) => `<path d="M12 2.5c-3.6 0-6.5 2.9-6.5 6.5 0 4.8 6.5 12.5 6.5 12.5s6.5-7.7 6.5-12.5c0-3.6-2.9-6.5-6.5-6.5z" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="9" r="2.4" fill="${c}"/>`,
    hazard:     (c) => `<path d="M12 3.5l9.2 16.5H2.8L12 3.5z" fill="#fde68a" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/><line x1="12" y1="9.5" x2="12" y2="14" stroke="#92400e" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.1" fill="#92400e"/>`,
    recycle:    (c) => `<path d="M6.5 9.2A6 6 0 0 1 17 8.2M17.5 14.8A6 6 0 0 1 7 15.8" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M17 4.6v3.8h-3.8M7 19.4v-3.8h3.8" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    trophy:     (c) => `<path d="M8 4h8v4a4 4 0 0 1-8 0V4z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 5H5.5a2.5 2.5 0 0 0 2.5 2.5M16 5h2.5A2.5 2.5 0 0 1 16 7.5M12 12v4M10 16h4l1 4H9z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
    question:   (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M9.2 9.2a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1.1-1.4 2.1" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17" r="1.1" fill="${c}"/>`,
    pencil:     (c) => `<path d="M4 20l1-4.2L16.2 4.6a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19 4 20z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M14.8 6l3.2 3.2" stroke="${c}" stroke-width="1.7"/>`,
    thumbs_up:  (c) => `<path d="M7 10.5V20H4.5A1.5 1.5 0 0 1 3 18.5v-6.5A1.5 1.5 0 0 1 4.5 10.5H7z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M7 10.5l3.6-6.2a1.6 1.6 0 0 1 2.9 1.2L12.8 9h5.1a1.9 1.9 0 0 1 1.9 2.3l-1.3 6.6A2.4 2.4 0 0 1 16.1 20H7" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    thumbs_down:(c) => `<path d="M17 13.5V4h2.5A1.5 1.5 0 0 1 21 5.5V12a1.5 1.5 0 0 1-1.5 1.5H17z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M17 13.5l-3.6 6.2a1.6 1.6 0 0 1-2.9-1.2L11.2 15H6.1a1.9 1.9 0 0 1-1.9-2.3l1.3-6.6A2.4 2.4 0 0 1 7.9 4H17" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    docs:       (c) => `<path d="M8 3h6l4 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3v4h4M9 12h6M9 16h6" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    microscope: (c) => `<path d="M9.5 3.5h3v7h-3zM11 10.5v3M6 20.5h12M8.5 20.5a5 5 0 0 1 7.5-4.2M14.5 8h2.5a4 4 0 0 1 0 8h-1" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
    angry:      (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M7.5 8.5l3 1.5M16.5 8.5l-3 1.5" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M8.5 16.8c1.2-1.5 2.3-1.5 3.5 0s2.3 1.5 3.5 0" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
    heart:      (c) => `<path d="M12 20s-7-4.4-7-9.3A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7 2.7C19 15.6 12 20 12 20z" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`,
    star:       (c) => `<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8L12 3.5z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    snowflake:  (c) => `<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8M9.4 4.6L12 7.2l2.6-2.6M9.4 19.4L12 16.8l2.6 2.6M4.6 10.6l3.6-.8-.8-3.6M19.4 13.4l-3.6.8.8 3.6M4.6 13.4l3.6.8-.8 3.6M19.4 10.6l-3.6-.8.8-3.6" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    hourglass:  (c) => `<path d="M6.5 3h11M6.5 21h11M7.5 3c0 4 4.5 5.5 4.5 9s-4.5 5-4.5 9M16.5 3c0 4-4.5 5.5-4.5 9s4.5 5 4.5 9" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`,
    eye:        (c) => `<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="${c}" stroke-width="1.7"/>`,
    target:     (c) => `<circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="1.7"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="${c}" stroke-width="1.7"/><circle cx="12" cy="12" r="1.2" fill="${c}"/>`,
    flag:       (c) => `<path d="M6 21V4M6 4h11l-2 3.5L17 11H6" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    key:        (c) => `<circle cx="8" cy="12" r="4" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M12 12h9M17.5 12v3M20.5 12v2.5" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
    link:       (c) => `<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1.2-1.2" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
    bell:       (c) => `<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2H4.5l1.5-2zM10 20.5a2 2 0 0 0 4 0" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    calendar:   (c) => `<rect x="3.5" y="5" width="17" height="15.5" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M3.5 9.5h17M8 3v4M16 3v4" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`,
    folder:     (c) => `<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    download:   (c) => `<path d="M12 4v10M8 10.5l4 4 4-4M4.5 19.5h15" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    upload:     (c) => `<path d="M12 15V5M8 8.5l4-4 4 4M4.5 19.5h15" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    chat:       (c) => `<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4 3.5V16H6a2 2 0 0 1-2-2V6z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    mail:       (c) => `<rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M3.5 7l8.5 6 8.5-6" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    lightning:  (c) => `<path d="M13.5 2.5L5.5 13.5h5l-1 8 8-11h-5l1-8z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    wifi:       (c) => `<path d="M3.5 9.5a12 12 0 0 1 17 0M6.5 13a8 8 0 0 1 11 0M9.5 16.5a4 4 0 0 1 5 0" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="19.5" r="1.2" fill="${c}"/>`,
    battery:    (c) => `<rect x="2.5" y="8" width="16" height="8" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M21 11v2" stroke="${c}" stroke-width="2" stroke-linecap="round"/><rect x="5" y="10.5" width="8" height="3" rx="1" fill="${c}"/>`,
    video:      (c) => `<rect x="3" y="6.5" width="12" height="11" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M15 10.5l6-3v9l-6-3z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    music:      (c) => `<path d="M9 18V6l10-2v12" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="none" stroke="${c}" stroke-width="1.7"/><circle cx="16.5" cy="16" r="2.5" fill="none" stroke="${c}" stroke-width="1.7"/>`,
    image:      (c) => `<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><circle cx="8.5" cy="10" r="1.6" fill="${c}"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    globe:      (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M3 12h18M12 3c2.6 2.4 4 5.6 4 9s-1.4 6.6-4 9c-2.6-2.4-4-5.6-4-9s1.4-6.6 4-9z" fill="none" stroke="${c}" stroke-width="1.6"/>`,
    browser:    (c) => `<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M3 8.5h18" stroke="${c}" stroke-width="1.5"/><circle cx="6.2" cy="6.3" r="0.85" fill="${c}"/><circle cx="9" cy="6.3" r="0.85" fill="${c}"/><path d="M6.5 12h5M6.5 15.5h8" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`,
    phone:      (c) => `<rect x="7" y="2.5" width="10" height="19" rx="2.4" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M10.5 5.5h3M11 18.5h2" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    terminal:   (c) => `<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M7 9.5l3 2.6-3 2.6M12.5 15h4.5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
    cursor:     (c) => `<path d="M5.5 3.2l13.3 7.3-5.8 1.6-1.7 5.6z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M12.8 13.6l5.2 5.4" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
    keyboard:   (c) => `<rect x="2" y="6" width="20" height="12" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M6 9.5h.01M9.5 9.5h.01M13 9.5h.01M16.5 9.5h.01M7.5 14.5h9" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/>`,
    cloud:      (c) => `<path d="M7 18.5a4.5 4.5 0 0 1 .5-9 6 6 0 0 1 11.3 1.6A4 4 0 0 1 18 18.5H7z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    chip:       (c) => `<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><rect x="10" y="10" width="4" height="4" rx="1" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M9.5 3v3.5M14.5 3v3.5M9.5 17.5V21M14.5 17.5V21M3 9.5h3.5M3 14.5h3.5M17.5 9.5H21M17.5 14.5H21" stroke="${c}" stroke-width="1.5"/>`,
    code:       (c) => `<path d="M8.5 7.5L3.5 12l5 4.5M15.5 7.5l5 4.5-5 4.5M13.5 5l-3 14" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    play:       (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M10 8.2l6 3.8-6 3.8z" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
    refresh:    (c) => `<path d="M19.5 12a7.5 7.5 0 0 1-13 5M4.5 12a7.5 7.5 0 0 1 13-5" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M17.5 3.5v4h-4M6.5 20.5v-4h4" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    filter:     (c) => `<path d="M3.5 5h17l-6.6 7.6v6.2l-3.8-2v-4.2z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    grid:       (c) => `<rect x="4" y="4" width="6.6" height="6.6" rx="1.2" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.2" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.2" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.2" fill="none" stroke="${c}" stroke-width="1.6"/>`,
    list:       (c) => `<path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><circle cx="4.4" cy="6.5" r="1.3" fill="${c}"/><circle cx="4.4" cy="12" r="1.3" fill="${c}"/><circle cx="4.4" cy="17.5" r="1.3" fill="${c}"/>`,
    tag:        (c) => `<path d="M3.5 11.4V4.5a1 1 0 0 1 1-1h6.9l9.1 9.1a1.4 1.4 0 0 1 0 2l-6.9 6.9a1.4 1.4 0 0 1-2 0z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><circle cx="7.6" cy="7.6" r="1.4" fill="${c}"/>`,
    rocket:     (c) => `<path d="M12 2.8c3.2 2.4 5 5.8 5 9.6l-2.4 2.4H9.4L7 12.4c0-3.8 1.8-7.2 5-9.6z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="9.6" r="1.7" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M7.6 13.4L5 16.2l2.6-.4M16.4 13.4L19 16.2l-2.6-.4M10.6 17.6c0 1.6.6 2.8 1.4 3.6.8-.8 1.4-2 1.4-3.6" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    puzzle:     (c) => `<path d="M4 9.5h3.2a1.8 1.8 0 1 1 3.6 0H14v3.2a1.8 1.8 0 1 1 0 3.6V20H4V9.5z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 6h6v14h-6" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
    wrench:     (c) => `<path d="M15.2 3.2a4.6 4.6 0 0 0-4 6.9L3.8 17.5l2.7 2.7 7.4-7.4a4.6 4.6 0 0 0 6.9-4l-2.9 2.9-2.6-.7-.7-2.6z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
    bug:        (c) => `<ellipse cx="12" cy="13.5" rx="4.4" ry="5.4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M9.6 8.6a2.4 2.4 0 0 1 4.8 0M8 11.5H4.5M16 11.5h3.5M8 15h-3.5M16 15h3.5M8.8 18.4l-2.4 2M15.2 18.4l2.4 2M12 8.4V19" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    flask:      (c) => `<path d="M9 3h6M10 3v6.2l-4.8 8.6A1.9 1.9 0 0 0 6.9 21h10.2a1.9 1.9 0 0 0 1.7-3.2L14 9.2V3" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.2 15.5h7.6" stroke="${c}" stroke-width="1.4"/>`,
    book:       (c) => `<path d="M5 5.2A2.2 2.2 0 0 1 7.2 3H19v15H7.2A2.2 2.2 0 0 0 5 20.2z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 17.6V5.2M8.6 7h7M8.6 10.5h7" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`,
    graduation: (c) => `<path d="M2.5 8.8L12 4.6l9.5 4.2L12 13z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.5 10.6v4.6c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.6M21.5 8.8v5.4" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    building:   (c) => `<rect x="5" y="3" width="14" height="18" rx="1.4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M8.5 7h1.5M14 7h1.5M8.5 10.5h1.5M14 10.5h1.5M8.5 14h1.5M14 14h1.5M10.5 21v-3.5h3V21" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    factory:    (c) => `<path d="M3 21V9.5l5.2 3.2V9.5l5.2 3.2V8L21 12v9z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 17.5h2M12 17.5h2M17 17.5h1" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    cart:       (c) => `<path d="M3 4.5h2.6l2.4 10.2h10.2L20.5 7.5H6.2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="19" r="1.7" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="17" cy="19" r="1.7" fill="none" stroke="${c}" stroke-width="1.5"/>`,
    credit_card:(c) => `<rect x="2.5" y="5" width="19" height="14" rx="2" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M2.5 9.8h19M6 15h4.5" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    pie:        (c) => `<path d="M12 3a9 9 0 1 0 9 9h-9z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M14.5 3.6A9 9 0 0 1 20.4 9.5h-5.9z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
    table:      (c) => `<rect x="3" y="4" width="18" height="16" rx="1.6" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M3 9.5h18M3 14.5h18M9.5 4v16M15 4v16" stroke="${c}" stroke-width="1.4"/>`,
    mic:        (c) => `<rect x="9" y="2.6" width="6" height="10.4" rx="3" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M5.5 11.2a6.5 6.5 0 0 0 13 0M12 17.7V21M8.5 21h7" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
    speaker:    (c) => `<path d="M4 9.2h3.4L12 5.4v13.2L7.4 14.8H4z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M15.4 9a4.4 4.4 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    camera:     (c) => `<path d="M3 8.2a1.6 1.6 0 0 1 1.6-1.6h2.7l1.4-2h6.6l1.4 2h2.7A1.6 1.6 0 0 1 21 8.2v9.6a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 17.8z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12.8" r="3.4" fill="none" stroke="${c}" stroke-width="1.6"/>`,
    compass:    (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M15.4 8.6l-2 5.4-5.4 2 2-5.4z" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
    map:        (c) => `<path d="M3 6.4l6-2.4 6 2.4 6-2.4v13.6l-6 2.4-6-2.4-6 2.4z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 4v13.6M15 6.4V20" stroke="${c}" stroke-width="1.4"/>`,
    unlock:     (c) => `<rect x="4.5" y="10.8" width="15" height="10.2" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M8 10.8V7.2a4 4 0 0 1 7.6-1.8" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="15.8" r="1.3" fill="${c}"/>`,
    droplet:    (c) => `<path d="M12 2.8c3.2 4 6.2 6.6 6.2 10.2a6.2 6.2 0 0 1-12.4 0c0-3.6 3-6.2 6.2-10.2z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
    atom:       (c) => `<circle cx="12" cy="12" r="1.8" fill="${c}"/><ellipse cx="12" cy="12" rx="9" ry="3.9" fill="none" stroke="${c}" stroke-width="1.4"/><ellipse cx="12" cy="12" rx="9" ry="3.9" transform="rotate(60 12 12)" fill="none" stroke="${c}" stroke-width="1.4"/><ellipse cx="12" cy="12" rx="9" ry="3.9" transform="rotate(120 12 12)" fill="none" stroke="${c}" stroke-width="1.4"/>`,
    layers:     (c) => `<path d="M12 3.2l8.6 4.4L12 12 3.4 7.6z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M3.4 12.4L12 16.8l8.6-4.4M3.4 16.6L12 21l8.6-4.4" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
    stack:      (c) => `<rect x="4" y="4" width="16" height="5" rx="1.4" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="4" y="10" width="16" height="5" rx="1.4" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="4" y="16" width="16" height="4.6" rx="1.4" fill="none" stroke="${c}" stroke-width="1.6"/>`,
    cube:       (c) => `<path d="M12 2.6l8.4 4.5v9.8L12 21.4l-8.4-4.5V7.1z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M3.6 7.1L12 11.6l8.4-4.5M12 11.6v9.8" fill="none" stroke="${c}" stroke-width="1.5"/>`,
    package:    (c) => `<path d="M12 2.8l8.4 4.4v9.6L12 21.2l-8.4-4.4V7.2z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M3.6 7.2L12 11.6l8.4-4.4M12 11.6v9.6M7.8 5l8.4 4.4" fill="none" stroke="${c}" stroke-width="1.4"/>`,
    truck:      (c) => `<rect x="2.5" y="6.5" width="11.5" height="9.5" rx="1.4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M14 9.5h4l3.5 3.5v3H14z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7" cy="18" r="2" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="17.5" cy="18" r="2" fill="none" stroke="${c}" stroke-width="1.5"/>`,
    home:       (c) => `<path d="M3.5 11.2L12 3.8l8.5 7.4V20a1.2 1.2 0 0 1-1.2 1.2h-4.6v-6h-5.4v6H4.7A1.2 1.2 0 0 1 3.5 20z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
    translate:  (c) => `<path d="M3.5 6h8M7.4 4v2c0 3.2-1.8 5.6-4 7M5.2 9.2c1 2 2.8 3.4 5 4" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><path d="M12 20.5l4-9.5 4 9.5M13.6 17.4h4.8" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    shuffle:    (c) => `<path d="M3 7h4l9 10h5M3 17h4l2.2-2.4M14.2 9.4L16 7h5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
    merge:      (c) => `<path d="M3.5 5.5h4.2c4.4 0 5.6 6.5 10 6.5h2.8M3.5 18.5h4.2c4.4 0 5.6-6.5 10-6.5h2.8" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.2 9.2L20.5 12l-3.3 2.8" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
    sparkles:   (c) => `<path d="M10 3l1.7 4.6L16.3 9.3 11.7 11 10 15.6 8.3 11 3.7 9.3 8.3 7.6z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M17.6 13.4l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9zM18.4 3.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.2" stroke-linejoin="round"/>`,
    dna:        (c) => `<path d="M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><path d="M9.4 7.6h5.2M8.6 12h6.8M9.4 16.4h5.2" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`,
    magnet:     (c) => `<path d="M5 4v9a7 7 0 0 0 14 0V4h-4v9a3 3 0 0 1-6 0V4z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 8.4h4M15 8.4h4" stroke="${c}" stroke-width="1.5"/>`,
    sliders:    (c) => `<path d="M4 7h16M4 12h16M4 17h16" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><circle cx="9" cy="7" r="2.2" fill="#ffffff" stroke="${c}" stroke-width="1.6"/><circle cx="15.5" cy="12" r="2.2" fill="#ffffff" stroke="${c}" stroke-width="1.6"/><circle cx="8" cy="17" r="2.2" fill="#ffffff" stroke="${c}" stroke-width="1.6"/>`,
    users:      (c) => `<circle cx="9" cy="8.4" r="3.4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M2.8 19.6c0-3.4 2.8-5.8 6.2-5.8s6.2 2.4 6.2 5.8" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><path d="M15.6 5.6a3.2 3.2 0 0 1 0 6M17 13.9c2.4.5 4.2 2.5 4.2 5.4" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    send:       (c) => `<path d="M21 3L3 10.4l6.8 2.8L12.6 20z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.8 13.2L21 3" stroke="${c}" stroke-width="1.5"/>`,
    copy:       (c) => `<rect x="8.5" y="8.5" width="12" height="12" rx="2" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M15.5 5.5v-1a1.5 1.5 0 0 0-1.5-1.5H5a1.5 1.5 0 0 0-1.5 1.5V13A1.5 1.5 0 0 0 5 14.5h1" fill="none" stroke="${c}" stroke-width="1.6"/>`,
    file_text:  (c) => `<path d="M6 2.8h8l4 4v14.4H6z" fill="#ffffff" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 2.8v4h4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M8.6 11h6.8M8.6 14h6.8M8.6 17h4.6" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    chat_lines: (c) => `<path d="M4.5 4.2h15a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2H11l-4.6 3.4v-3.4h-1.9a2 2 0 0 1-2-2V6.2a2 2 0 0 1 2-2z" fill="#ffffff" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 8.4h10M7 11.6h7.4" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
    doc_bars:   (c) => `<path d="M6 2.8h8l4 4v14.4H6z" fill="#ffffff" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 2.8v4h4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M9 17v-2.6M12 17v-5M15 17v-3.6" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
    stop_octagon: (c, accent) => `<path d="M8.2 3h7.6L21 8.2v7.6L15.8 21H8.2L3 15.8V8.2L8.2 3z" fill="#ffffff" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/><rect x="9" y="9" width="6" height="6" rx="1.2" fill="${accent || c}"/>`,
    hand:       (c) => `<path d="M9 11.4V5.2a1.6 1.6 0 0 1 3.2 0v5.6m0-.4V4.4a1.6 1.6 0 0 1 3.2 0v6.4m0-.4V6.6a1.6 1.6 0 0 1 3.2 0V14c0 3.8-2.6 6.6-6.4 6.6-3 0-4.8-1.4-6.4-4.2l-1.9-3.4a1.6 1.6 0 0 1 2.7-1.7L9 13.4" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>`,
    clipboard:  (c) => `<rect x="5" y="4.6" width="14" height="16.4" rx="2" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="8.6" y="2.6" width="6.8" height="4" rx="1.4" fill="#ffffff" stroke="${c}" stroke-width="1.5"/><path d="M8.6 11.5h6.8M8.6 15.4h4.6" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`,
  };

  // ===== Bundled Brand Marks (Simple Icons, CC0-1.0) for the `logo` primitive =====
  const LOGOS = /* __LOGOS__ */ {};

  // ===== Rich Multi-Colour Vector Illustrations (24×24 coordinate space) =====
  // Each illustration is a flat set of native shapes (no nested groups, gradients, filters or
  // arcs) so the same fragment exports cleanly through the native PPTX fragment path.
  const hexRgb = (h) => {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(h || "").trim());
    if (!m) return null;
    let s = m[1];
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  };
  const rgbHex = (r, g, b) => "#" + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mixHex = (a, b, t) => {
    const A = hexRgb(a), B = hexRgb(b);
    if (!A || !B) return a;
    return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  };
  const lighten = (c, t) => mixHex(c, "#ffffff", t);
  const darken = (c, t) => mixHex(c, "#0f172a", t);
  const f2 = (v) => Number(v).toFixed(2);
  // Same-hue saturated accent derived from a pastel fill (panel title_style=line/text).
  const saturateHex = (hex, s = 0.62, l = 0.44) => {
    const rgb = hexRgb(hex);
    if (!rgb) return hex;
    const [r, g, b] = rgb.map(v => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d > 1e-6) h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
    h /= 6;
    const hue2 = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return rgbHex(hue2(p, q, h + 1 / 3) * 255, hue2(p, q, h) * 255, hue2(p, q, h - 1 / 3) * 255);
  };
  // Midpoint + tangent of an SVG path (for line/path label= placement).
  // Orthogonal connectors with 90-degree elbows read as "wires", not hand-routed arrows, until the
  // corners are rounded. `path.round=<px>` (topconf default 6) turns every interior corner of an
  // M/L/H/V polyline into a quadratic fillet; curved paths are left untouched.
  const roundOrthoPath = (d, r) => {
    if (!(r > 0)) return null;
    const toks = String(d || "").match(/[A-Za-z]|[+-]?(?:\d+\.?\d*|\.\d+)/g) || [];
    const pts = [];
    let i = 0, cmd = null, cx = 0, cy = 0;
    while (i < toks.length) {
      if (/^[A-Za-z]$/.test(toks[i])) cmd = toks[i++];
      if (cmd === "M" || cmd === "L") { if (i + 2 > toks.length) return null; cx = Number(toks[i++]); cy = Number(toks[i++]); pts.push([cx, cy]); if (cmd === "M") cmd = "L"; }
      else if (cmd === "H") { if (i + 1 > toks.length) return null; cx = Number(toks[i++]); pts.push([cx, cy]); }
      else if (cmd === "V") { if (i + 1 > toks.length) return null; cy = Number(toks[i++]); pts.push([cx, cy]); }
      else return null;
    }
    if (pts.length < 3) return null;
    const p = [pts[0]];
    for (let k = 1; k < pts.length; k++) if (Math.hypot(pts[k][0] - p[p.length - 1][0], pts[k][1] - p[p.length - 1][1]) > 1e-6) p.push(pts[k]);
    if (p.length < 3) return null;
    const fx = (v) => String(Math.round(v * 100) / 100);
    let out = `M ${fx(p[0][0])} ${fx(p[0][1])}`;
    for (let k = 1; k < p.length - 1; k++) {
      const a = p[k - 1], b = p[k], c = p[k + 1];
      const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
      const l1 = Math.hypot(v1[0], v1[1]), l2 = Math.hypot(v2[0], v2[1]);
      if (!l1 || !l2) { out += ` L ${fx(b[0])} ${fx(b[1])}`; continue; }
      const bend = Math.abs(v1[0] * v2[1] - v1[1] * v2[0]) / (l1 * l2);
      if (bend < 0.1) { out += ` L ${fx(b[0])} ${fx(b[1])}`; continue; }
      const rr = Math.min(r, l1 / 2, l2 / 2);
      const p1 = [b[0] + (v1[0] / l1) * rr, b[1] + (v1[1] / l1) * rr];
      const p2 = [b[0] + (v2[0] / l2) * rr, b[1] + (v2[1] / l2) * rr];
      out += ` L ${fx(p1[0])} ${fx(p1[1])} Q ${fx(b[0])} ${fx(b[1])} ${fx(p2[0])} ${fx(p2[1])}`;
    }
    out += ` L ${fx(p[p.length - 1][0])} ${fx(p[p.length - 1][1])}`;
    return out;
  };
  const pathMidpoint = (d) => {
    let cmds;
    try { cmds = nativePath(String(d || "")); } catch (_) { return null; }
    const pts = [];
    let cx = 0, cy = 0, sx = 0, sy = 0;
    const push = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) pts.push([x, y]); };
    for (const [op, coords] of cmds) {
      if (op === "moveTo") { [cx, cy] = coords[0]; sx = cx; sy = cy; push(cx, cy); }
      else if (op === "lnTo") { [cx, cy] = coords[0]; push(cx, cy); }
      else if (op === "cubicBezTo") {
        const [p1, p2, p3] = coords;
        for (let k = 1; k <= 8; k++) {
          const t = k / 8, u = 1 - t;
          push(u * u * u * cx + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * cy + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]);
        }
        [cx, cy] = p3;
      } else if (op === "quadBezTo") {
        const [p1, p2] = coords;
        for (let k = 1; k <= 8; k++) {
          const t = k / 8, u = 1 - t;
          push(u * u * cx + 2 * u * t * p1[0] + t * t * p2[0], u * u * cy + 2 * u * t * p1[1] + t * t * p2[1]);
        }
        [cx, cy] = p2;
      } else if (op === "close") { push(sx, sy); cx = sx; cy = sy; }
    }
    if (!pts.length) return null;
    if (pts.length === 1) return { x: pts[0][0], y: pts[0][1], dx: 1, dy: 0 };
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (len > 1e-6) { segs.push([pts[i - 1], pts[i], len]); total += len; }
    }
    if (!total) return { x: pts[0][0], y: pts[0][1], dx: 1, dy: 0 };
    let acc = 0;
    for (const [p0, p1, len] of segs) {
      if (acc + len >= total / 2) {
        const t = (total / 2 - acc) / len;
        return { x: p0[0] + (p1[0] - p0[0]) * t, y: p0[1] + (p1[1] - p0[1]) * t, dx: p1[0] - p0[0], dy: p1[1] - p0[1] };
      }
      acc += len;
    }
    const last = segs[segs.length - 1];
    return { x: last[1][0], y: last[1][1], dx: last[1][0] - last[0][0], dy: last[1][1] - last[0][1] };
  };

  const ILLUSTRATION_DEFAULTS = {
    robot:       { color: "#f97316", accent: "#38bdf8", fill: "#fff7ed" },
    book:        { color: "#2563eb", accent: "#f59e0b", fill: "#ffffff" },
    network:     { color: "#6366f1", accent: "#f59e0b", fill: "#c7d2fe" },
    search_tree: { color: "#0ea5e9", accent: "#f97316", fill: "#bae6fd" },
    document:    { color: "#3b82f6", accent: "#f59e0b", fill: "#ffffff" },
    database:    { color: "#0d9488", accent: "#f59e0b", fill: "#5eead4" },
    brain:       { color: "#ec4899", accent: "#8b5cf6", fill: "#fbcfe8" },
    magnifier:   { color: "#2563eb", accent: "#f59e0b", fill: "#dbeafe" },
    lightbulb:   { color: "#f59e0b", accent: "#fde047", fill: "#fef3c7" },
    chart:       { color: "#10b981", accent: "#f97316", fill: "#ffffff" },
    gear:        { color: "#64748b", accent: "#f59e0b", fill: "#f1f5f9" },
    cloud:       { color: "#38bdf8", accent: "#6366f1", fill: "#bae6fd" },
    server:      { color: "#475569", accent: "#22c55e", fill: "#f1f5f9" },
    user:        { color: "#6366f1", accent: "#f59e0b", fill: "#eef2ff" },
    folder:      { color: "#f59e0b", accent: "#3b82f6", fill: "#ffffff" },
    flask:       { color: "#8b5cf6", accent: "#22c55e", fill: "#ede9fe" },
    quadrant:    { color: "#6366f1", accent: "#f59e0b", fill: "#ffffff" },
    radial:      { color: "#0ea5e9", accent: "#f97316", fill: "#e0f2fe" },
    stack_cards: { color: "#6366f1", accent: "#f59e0b", fill: "#eef2ff" },
    photo_frame: { color: "#38bdf8", accent: "#f59e0b", fill: "#ffffff" },
    render_grid: { color: "#6366f1", accent: "#f97316", fill: "#ffffff" },
    waveform:    { color: "#0ea5e9", accent: "#8b5cf6", fill: "#f0f9ff" },
    point_cloud: { color: "#6366f1", accent: "#f43f5e", fill: "#eef2ff" },
    matrix:      { color: "#0d9488", accent: "#f59e0b", fill: "#ffffff" },
    file_stack:  { color: "#3b82f6", accent: "#f59e0b", fill: "#ffffff" },
    step_badge:  { color: "#2563eb", accent: "#f59e0b", fill: "#dbeafe" },
    molecule:    { color: "#2563eb", accent: "#f97316", fill: "#dbeafe" },
    code_window: { color: "#334155", accent: "#f59e0b", fill: "#ffffff" },
    ui_window:   { color: "#2563eb", accent: "#f59e0b", fill: "#ffffff" },
    doc_stack:   { color: "#3b82f6", accent: "#f59e0b", fill: "#ffffff" },
    pcap_stack:  { color: "#3b82f6", accent: "#f59e0b", fill: "#ffffff" },
    packet_dots: { color: "#16a34a", accent: "#dc2626", fill: "#ffffff" },
    agent_doc:   { color: "#e2e8f0", accent: "#38bdf8", fill: "#ffffff" },
    doc_row:     { color: "#3b82f6", accent: "#f59e0b", fill: "#ffffff" },
  };

  const ILLUSTRATIONS = {
    robot: (c, a, f, sw) => {
      const ol = "#1e293b", light = lighten(c, 0.28), face = f;
      return `<line x1="12" y1="2.6" x2="12" y2="5.2" stroke="${ol}" stroke-width="${sw}" stroke-linecap="round"/>` +
        `<circle cx="12" cy="1.9" r="1.15" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<rect x="2.4" y="8.4" width="2" height="4.2" rx="1" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<rect x="19.6" y="8.4" width="2" height="4.2" rx="1" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<rect x="4.2" y="5.2" width="15.6" height="10.6" rx="3.2" fill="${c}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="6.4" y="7.2" width="11.2" height="6.6" rx="2.2" fill="${face}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<circle cx="9.3" cy="10.2" r="1.55" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="14.7" cy="10.2" r="1.55" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="9.5" cy="10.4" r="0.72" fill="${ol}"/>` +
        `<circle cx="14.5" cy="10.4" r="0.72" fill="${ol}"/>` +
        `<path d="M9.2 12.2 Q12 14.2 14.8 12.2" fill="none" stroke="${ol}" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<rect x="6" y="15.6" width="12" height="5.2" rx="2.2" fill="${light}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<circle cx="12" cy="18.2" r="1.35" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<line x1="6.2" y1="17.2" x2="3.6" y2="19.4" stroke="${ol}" stroke-width="${sw}" stroke-linecap="round"/>` +
        `<line x1="17.8" y1="17.2" x2="20.4" y2="19.4" stroke="${ol}" stroke-width="${sw}" stroke-linecap="round"/>` +
        `<circle cx="3.2" cy="19.8" r="1.1" fill="${c}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<circle cx="20.8" cy="19.8" r="1.1" fill="${c}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<circle cx="8" cy="21.6" r="1.9" fill="${ol}"/><circle cx="8" cy="21.6" r="0.75" fill="#cbd5e1"/>` +
        `<circle cx="16" cy="21.6" r="1.9" fill="${ol}"/><circle cx="16" cy="21.6" r="0.75" fill="#cbd5e1"/>`;
    },
    book: (c, a, f, sw) => {
      const ol = "#1e293b", dark = darken(c, 0.22);
      return `<rect x="4" y="3" width="16" height="18" rx="2.2" fill="${dark}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="6" y="4.4" width="13.6" height="15.2" rx="1.2" fill="${f}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<line x1="17.2" y1="7.6" x2="19.2" y2="7.6" stroke="#cbd5e1" stroke-width="${sw * 0.7}"/>` +
        `<line x1="17.2" y1="10.6" x2="19.2" y2="10.6" stroke="#cbd5e1" stroke-width="${sw * 0.7}"/>` +
        `<line x1="17.2" y1="13.6" x2="19.2" y2="13.6" stroke="#cbd5e1" stroke-width="${sw * 0.7}"/>` +
        `<line x1="17.2" y1="16.6" x2="19.2" y2="16.6" stroke="#cbd5e1" stroke-width="${sw * 0.7}"/>` +
        `<rect x="4" y="3" width="12.8" height="18" rx="2.2" fill="${c}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="4" y="3" width="2.4" height="18" rx="1.2" fill="${dark}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<line x1="8.4" y1="8.2" x2="14.2" y2="8.2" stroke="#ffffff" stroke-width="${sw * 0.9}" stroke-linecap="round"/>` +
        `<line x1="8.4" y1="10.8" x2="13" y2="10.8" stroke="#ffffff" stroke-width="${sw * 0.9}" stroke-linecap="round"/>` +
        `<circle cx="10.8" cy="14.8" r="1.8" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<path d="M12.8 3 h2.4 v7.4 l-1.2 -1.5 l-1.2 1.5 z" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}" stroke-linejoin="round"/>`;
    },
    network: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const n = Math.max(3, Math.min(12, Math.round(num(attrs && attrs.n, 6))));
      const c0 = n <= 4 ? Math.ceil(n / 2) : Math.ceil(n / 3);
      const c1 = n <= 4 ? n - c0 : Math.ceil((n - c0) / 2);
      const cols = n <= 4 ? [c0, c1] : [c0, c1, n - c0 - c1];
      const xs = cols.length === 2 ? [6, 18] : [4.2, 12, 19.8];
      const layers = cols.map((cnt, j) => {
        const ys = [];
        for (let i = 0; i < cnt; i++) ys.push(cnt === 1 ? 12 : 4.6 + i * (14.8 / (cnt - 1)));
        return { x: xs[j], ys };
      });
      const r = cols.some(cnt => cnt >= 4) ? 1.7 : 2.05;
      const fills = [c, a, f, darken(c, 0.12)];
      let edges = "", nodes = "";
      for (let j = 0; j < layers.length - 1; j++) {
        layers[j].ys.forEach(y1 => layers[j + 1].ys.forEach(y2 => {
          edges += `<line x1="${layers[j].x}" y1="${y1.toFixed(2)}" x2="${layers[j + 1].x}" y2="${y2.toFixed(2)}" stroke="#94a3b8" stroke-width="${sw * 0.65}" stroke-opacity="0.75"/>`;
        }));
      }
      let k = 0;
      layers.forEach((L, j) => L.ys.forEach(y => {
        const fill = fills[k % fills.length];
        nodes += `<circle cx="${L.x}" cy="${y.toFixed(2)}" r="${r}" fill="${fill}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
          `<circle cx="${(L.x - r * 0.28).toFixed(2)}" cy="${(y - r * 0.28).toFixed(2)}" r="${(r * 0.3).toFixed(2)}" fill="#ffffff" fill-opacity="0.65"/>`;
        k++;
      }));
      return edges + nodes;
    },
    search_tree: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const depth = Math.max(1, Math.min(3, Math.round(num(attrs && attrs.depth, 2))));
      const hl = String((attrs && attrs.highlight) || "").toLowerCase();
      const levels = [];
      for (let l = 0; l <= depth; l++) {
        const cnt = 1 << l, y = 3.2 + l * (18.2 / depth), xs = [];
        for (let i = 0; i < cnt; i++) xs.push(cnt === 1 ? 12 : 2.6 + i * (18.8 / (cnt - 1)));
        levels.push({ y, xs });
      }
      const hlNodes = new Set(), hlEdges = new Set();
      if (hl === "left" || hl === "right") {
        let idx = 0;
        hlNodes.add("0:0");
        for (let l = 0; l < depth; l++) {
          const ci = idx * 2 + (hl === "right" ? 1 : 0);
          hlEdges.add(`${l}:${idx}->${ci}`);
          hlNodes.add(`${l + 1}:${ci}`);
          idx = ci;
        }
      }
      let edges = "", hlEdgesSvg = "", nodes = "", hlNodesSvg = "";
      for (let l = 0; l < depth; l++) {
        levels[l].xs.forEach((px, pi) => {
          [pi * 2, pi * 2 + 1].forEach(ci => {
            const cx = levels[l + 1].xs[ci], cy = levels[l + 1].y, py = levels[l].y;
            const seg = (stroke, w) => `<line x1="${px.toFixed(2)}" y1="${py.toFixed(2)}" x2="${cx.toFixed(2)}" y2="${cy.toFixed(2)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
            if (hlEdges.has(`${l}:${pi}->${ci}`)) hlEdgesSvg += seg(a, sw * 1.15);
            else edges += seg("#94a3b8", sw * 0.75);
          });
        });
      }
      for (let l = 0; l <= depth; l++) {
        const r = Math.max(1.15, 2.25 - l * 0.32);
        levels[l].xs.forEach((x, i) => {
          const y = levels[l].y, on = hlNodes.has(`${l}:${i}`);
          const fill = on ? a : (l === depth ? f : c);
          const node = `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r.toFixed(2)}" fill="${fill}" stroke="${ol}" stroke-width="${sw * (on ? 0.9 : 0.8)}"/>`;
          if (on) hlNodesSvg += node; else nodes += node;
        });
      }
      return edges + hlEdgesSvg + nodes + hlNodesSvg;
    },
    document: (c, a, f, sw) => {
      const ol = "#1e293b";
      return `<path d="M5 2.4 h8.8 l5.2 5.2 v13.2 q0 1.6 -1.6 1.6 h-12.4 q-1.6 0 -1.6 -1.6 v-16.8 q0 -1.6 1.6 -1.6 z" fill="${f}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<path d="M13.8 2.4 v3.8 q0 1.4 1.4 1.4 h3.8 z" fill="${lighten(c, 0.55)}" stroke="${ol}" stroke-width="${sw * 0.8}" stroke-linejoin="round"/>` +
        `<rect x="6.6" y="6.4" width="5.4" height="2.1" rx="1.05" fill="${c}"/>` +
        `<line x1="6.6" y1="11.4" x2="17.2" y2="11.4" stroke="#94a3b8" stroke-width="${sw * 0.85}" stroke-linecap="round"/>` +
        `<line x1="6.6" y1="14" x2="17.2" y2="14" stroke="#94a3b8" stroke-width="${sw * 0.85}" stroke-linecap="round"/>` +
        `<line x1="6.6" y1="16.6" x2="14.4" y2="16.6" stroke="#94a3b8" stroke-width="${sw * 0.85}" stroke-linecap="round"/>` +
        `<circle cx="16.6" cy="18.4" r="2.1" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.75}"/>` +
        `<path d="M15.6 18.4 l0.7 0.7 l1.3 -1.4" fill="none" stroke="#ffffff" stroke-width="${sw * 0.85}" stroke-linecap="round" stroke-linejoin="round"/>`;
    },
    database: (c, a, f, sw) => {
      const ol = "#1e293b", top = f, dark = darken(c, 0.15);
      return `<path d="M4.5 5.6 v12.6 c0 1.7 3.4 3.1 7.5 3.1 s7.5 -1.4 7.5 -3.1 v-12.6 z" fill="${c}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<path d="M4.5 11.2 c0 1.7 3.4 3.1 7.5 3.1 s7.5 -1.4 7.5 -3.1" fill="none" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<path d="M4.5 15.8 c0 1.7 3.4 3.1 7.5 3.1 s7.5 -1.4 7.5 -3.1" fill="none" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<ellipse cx="12" cy="5.6" rx="7.5" ry="3.1" fill="${top}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<ellipse cx="12" cy="5.6" rx="4.6" ry="1.7" fill="${dark}" fill-opacity="0.35"/>` +
        `<circle cx="15.6" cy="9.2" r="0.75" fill="${a}"/><circle cx="15.6" cy="13.8" r="0.75" fill="${a}"/><circle cx="15.6" cy="18.4" r="0.75" fill="${a}"/>` +
        `<path d="M6.6 8.4 v8.8" stroke="#ffffff" stroke-opacity="0.35" stroke-width="${sw * 1.3}" stroke-linecap="round"/>`;
    },
    brain: (c, a, f, sw) => {
      const ol = "#1e293b";
      return `<path d="M12 4.2 C10.8 2.6 8.2 2.4 6.8 4 C4.6 4 3 5.8 3.2 8 C1.8 9.2 1.8 11.6 3.2 12.8 C2.8 15.2 4.6 17.4 7 17.6 C7.6 19.6 9.8 20.6 11.6 19.6 C11.9 19.4 12 19.1 12 18.8 Z" fill="${c}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<path d="M12 4.2 C13.2 2.6 15.8 2.4 17.2 4 C19.4 4 21 5.8 20.8 8 C22.2 9.2 22.2 11.6 20.8 12.8 C21.2 15.2 19.4 17.4 17 17.6 C16.4 19.6 14.2 20.6 12.4 19.6 C12.1 19.4 12 19.1 12 18.8 Z" fill="${a}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<line x1="12" y1="4.4" x2="12" y2="18.6" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<path d="M7.4 7.4 C8.6 6.8 9.4 8 8.6 8.8 C7.8 9.6 8.8 10.6 9.8 10.2" fill="none" stroke="#ffffff" stroke-opacity="0.8" stroke-width="${sw * 0.9}" stroke-linecap="round"/>` +
        `<path d="M16.6 7.4 C15.4 6.8 14.6 8 15.4 8.8 C16.2 9.6 15.2 10.6 14.2 10.2" fill="none" stroke="#ffffff" stroke-opacity="0.8" stroke-width="${sw * 0.9}" stroke-linecap="round"/>` +
        `<path d="M6 11.4 C7.2 11 8 12 7.4 12.9" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<path d="M18 11.4 C16.8 11 16 12 16.6 12.9" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<path d="M8.6 14.6 C9.6 14 10.6 14.8 10.4 15.8" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<path d="M15.4 14.6 C14.4 14 13.4 14.8 13.6 15.8" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<circle cx="7.2" cy="13.8" r="1" fill="${f}" stroke="${ol}" stroke-width="${sw * 0.6}"/>` +
        `<circle cx="16.8" cy="13.8" r="1" fill="${lighten(a, 0.45)}" stroke="${ol}" stroke-width="${sw * 0.6}"/>`;
    },
    magnifier: (c, a, f, sw) => {
      const ol = "#1e293b", lens = f;
      return `<line x1="15.4" y1="15.4" x2="21" y2="21" stroke="${ol}" stroke-width="${sw * 3.1}" stroke-linecap="round"/>` +
        `<line x1="15.4" y1="15.4" x2="21" y2="21" stroke="${c}" stroke-width="${sw * 1.7}" stroke-linecap="round"/>` +
        `<circle cx="10.4" cy="10.4" r="7.2" fill="${lens}" stroke="${ol}" stroke-width="${sw * 1.15}"/>` +
        `<circle cx="10.4" cy="10.4" r="5.6" fill="none" stroke="${c}" stroke-width="${sw * 0.7}" stroke-opacity="0.55"/>` +
        `<path d="M6.4 8.2 C6.9 6.9 8 5.9 9.3 5.5" fill="none" stroke="#ffffff" stroke-width="${sw * 1.2}" stroke-linecap="round"/>` +
        `<path d="M10.4 7.2 l1.05 2.15 l2.15 1.05 l-2.15 1.05 l-1.05 2.15 l-1.05 -2.15 l-2.15 -1.05 l2.15 -1.05 z" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.7}" stroke-linejoin="round"/>`;
    },
    lightbulb: (c, a, f, sw) => {
      const ol = "#1e293b";
      return `<circle cx="12" cy="9.6" r="8.4" fill="${f}" fill-opacity="0.6"/>` +
        `<line x1="12" y1="1.2" x2="12" y2="2.4" stroke="${c}" stroke-width="${sw * 1.1}" stroke-linecap="round"/>` +
        `<line x1="5.4" y1="3.2" x2="6.4" y2="4.2" stroke="${c}" stroke-width="${sw * 1.1}" stroke-linecap="round"/>` +
        `<line x1="18.6" y1="3.2" x2="17.6" y2="4.2" stroke="${c}" stroke-width="${sw * 1.1}" stroke-linecap="round"/>` +
        `<line x1="2.2" y1="8.4" x2="3.6" y2="8.4" stroke="${c}" stroke-width="${sw * 1.1}" stroke-linecap="round"/>` +
        `<line x1="21.8" y1="8.4" x2="20.4" y2="8.4" stroke="${c}" stroke-width="${sw * 1.1}" stroke-linecap="round"/>` +
        `<path d="M12 3.4 C8.5 3.4 5.7 6.2 5.7 9.7 C5.7 11.8 6.8 13.4 8.1 14.5 C8.9 15.2 9.4 16.1 9.5 17.1 h5 c0.1 -1 0.6 -1.9 1.4 -2.6 C17.2 13.4 18.3 11.8 18.3 9.7 C18.3 6.2 15.5 3.4 12 3.4 z" fill="${a}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<path d="M8.5 8.4 C8.9 6.9 10.1 5.7 11.6 5.4" fill="none" stroke="#ffffff" stroke-width="${sw * 1.15}" stroke-linecap="round" stroke-opacity="0.85"/>` +
        `<path d="M10.2 12.6 l1.8 -2.1 l1.8 2.1" fill="none" stroke="${ol}" stroke-width="${sw * 0.85}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<rect x="9.2" y="17.2" width="5.6" height="2.1" rx="0.8" fill="${c}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<rect x="9.8" y="19.5" width="4.4" height="1.8" rx="0.8" fill="${darken(c, 0.15)}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<rect x="10.6" y="21.5" width="2.8" height="1.2" rx="0.6" fill="${ol}"/>`;
    },
    chart: (c, a, f, sw) => {
      const ol = "#1e293b";
      return `<rect x="2.4" y="3.2" width="19.2" height="17.6" rx="2.6" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<line x1="5" y1="8.2" x2="19" y2="8.2" stroke="#e2e8f0" stroke-width="${sw * 0.7}"/>` +
        `<line x1="5" y1="12.2" x2="19" y2="12.2" stroke="#e2e8f0" stroke-width="${sw * 0.7}"/>` +
        `<line x1="5" y1="16.2" x2="19" y2="16.2" stroke="#e2e8f0" stroke-width="${sw * 0.7}"/>` +
        `<rect x="5.2" y="13.6" width="2.7" height="4.8" rx="0.6" fill="${lighten(c, 0.5)}" stroke="${ol}" stroke-width="${sw * 0.65}"/>` +
        `<rect x="8.9" y="10.8" width="2.7" height="7.6" rx="0.6" fill="${c}" stroke="${ol}" stroke-width="${sw * 0.65}"/>` +
        `<rect x="12.6" y="12.4" width="2.7" height="6" rx="0.6" fill="${lighten(c, 0.25)}" stroke="${ol}" stroke-width="${sw * 0.65}"/>` +
        `<rect x="16.3" y="8.8" width="2.7" height="9.6" rx="0.6" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.65}"/>` +
        `<polyline points="6.5,10.6 10.2,7.6 13.9,9.4 17.6,5.6" fill="none" stroke="${ol}" stroke-width="${sw * 1.05}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<circle cx="6.5" cy="10.6" r="0.95" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="10.2" cy="7.6" r="0.95" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="13.9" cy="9.4" r="0.95" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="17.6" cy="5.6" r="0.95" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<line x1="4.6" y1="18.4" x2="19.6" y2="18.4" stroke="${ol}" stroke-width="${sw * 0.85}" stroke-linecap="round"/>`;
    },
    gear: (c, a, f, sw) => {
      const ol = "#1e293b";
      const gearPts = (cx, cy, rOut, rIn, teeth) => {
        const pts = [];
        for (let k = 0; k < teeth; k++) {
          const base = (k * 2 * Math.PI) / teeth, step = (2 * Math.PI) / teeth;
          const angs = [base - step * 0.26, base - step * 0.15, base + step * 0.15, base + step * 0.26];
          const rads = [rIn, rOut, rOut, rIn];
          angs.forEach((ang, i) => pts.push([cx + Math.cos(ang) * rads[i], cy + Math.sin(ang) * rads[i]]));
        }
        return pts.map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ");
      };
      return `<polygon points="${gearPts(19.2, 19.2, 3.9, 2.8, 6)}" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.85}" stroke-linejoin="round"/>` +
        `<circle cx="19.2" cy="19.2" r="1.25" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.75}"/>` +
        `<polygon points="${gearPts(10.2, 10.2, 9.2, 7.1, 8)}" fill="${c}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<circle cx="10.2" cy="10.2" r="5.2" fill="${f}" stroke="${ol}" stroke-width="${sw * 0.85}"/>` +
        `<circle cx="10.2" cy="10.2" r="2.3" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.85}"/>` +
        `<path d="M6.4 7.4 C7.2 5.8 8.6 4.8 10.2 4.6" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="${sw * 1.1}" stroke-linecap="round"/>`;
    },
    cloud: (c, a, f, sw) => {
      const ol = "#1e293b", cloudFill = f;
      return `<path d="M6.6 14.4 h10.8 C20.2 14.4 22.2 12.4 22.2 9.9 C22.2 7.5 20.3 5.6 17.9 5.6 C17.6 5.6 17.3 5.6 17 5.7 C16.1 3.6 14 2.2 11.6 2.2 C8.4 2.2 5.8 4.7 5.6 7.9 C3.8 8.3 2.4 9.9 2.4 11.9 C2.4 13.4 3.3 14.4 4.6 14.4 Z" fill="${cloudFill}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<path d="M7.4 11.6 C7.4 10.4 8.2 9.5 9.4 9.3" fill="none" stroke="#ffffff" stroke-width="${sw * 1.1}" stroke-linecap="round" stroke-opacity="0.8"/>` +
        `<rect x="6.2" y="15.8" width="11.6" height="5.8" rx="1.4" fill="#ffffff" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="7.6" y="17" width="8.8" height="1.5" rx="0.75" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.6}"/>` +
        `<rect x="7.6" y="19.2" width="8.8" height="1.5" rx="0.75" fill="${lighten(a, 0.45)}" stroke="${ol}" stroke-width="${sw * 0.6}"/>` +
        `<circle cx="8.6" cy="17.75" r="0.42" fill="#ffffff"/><circle cx="8.6" cy="19.95" r="0.42" fill="#ffffff"/>` +
        `<circle cx="15.4" cy="17.75" r="0.42" fill="#ffffff"/><circle cx="15.4" cy="19.95" r="0.42" fill="#ffffff"/>`;
    },
    server: (c, a, f, sw) => {
      const ol = "#1e293b";
      const unit = (y, fill) => `<rect x="5.6" y="${y}" width="12.8" height="4.4" rx="1.2" fill="${fill}" stroke="${ol}" stroke-width="${sw * 0.85}"/>` +
        `<line x1="7.4" y1="${y + 1.5}" x2="10.4" y2="${y + 1.5}" stroke="#ffffff" stroke-opacity="0.55" stroke-width="${sw * 0.75}" stroke-linecap="round"/>` +
        `<line x1="7.4" y1="${y + 2.9}" x2="10.4" y2="${y + 2.9}" stroke="#ffffff" stroke-opacity="0.55" stroke-width="${sw * 0.75}" stroke-linecap="round"/>` +
        `<circle cx="14.2" cy="${y + 2.2}" r="0.72" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.5}"/>` +
        `<circle cx="16.2" cy="${y + 2.2}" r="0.72" fill="${lighten(a, 0.45)}" stroke="${ol}" stroke-width="${sw * 0.5}"/>`;
      return `<rect x="4" y="2.4" width="16" height="19.2" rx="2.2" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>` +
        unit(4.2, lighten(c, 0.18)) + unit(9.8, c) + unit(15.4, darken(c, 0.12)) +
        `<rect x="6.4" y="21.6" width="2.6" height="1.1" rx="0.5" fill="${ol}"/>` +
        `<rect x="15" y="21.6" width="2.6" height="1.1" rx="0.5" fill="${ol}"/>`;
    },
    user: (c, a, f, sw) => {
      const ol = "#1e293b", skin = "#fcd9b6", hair = darken(c, 0.35);
      return `<rect x="2.4" y="2.4" width="19.2" height="19.2" rx="4.6" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<path d="M5.6 21.6 v-1.4 c0 -3.5 2.9 -5.9 6.4 -5.9 s6.4 2.4 6.4 5.9 v1.4 z" fill="${c}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<path d="M10.3 14.6 l1.7 2.1 l1.7 -2.1" fill="none" stroke="${ol}" stroke-width="${sw * 0.75}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<circle cx="12" cy="9.4" r="3.9" fill="${skin}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<path d="M8.1 8.9 C8.1 6.7 9.8 5.2 12 5.2 C14.2 5.2 15.9 6.7 15.9 8.9 C15.1 7.7 13.7 7.1 12 7.1 C10.3 7.1 8.9 7.7 8.1 8.9 Z" fill="${hair}" stroke="${ol}" stroke-width="${sw * 0.75}" stroke-linejoin="round"/>` +
        `<circle cx="10.5" cy="9.8" r="0.42" fill="${ol}"/><circle cx="13.5" cy="9.8" r="0.42" fill="${ol}"/>` +
        `<path d="M11 11.4 Q12 12.2 13 11.4" fill="none" stroke="${ol}" stroke-width="${sw * 0.65}" stroke-linecap="round"/>` +
        `<circle cx="12" cy="17.8" r="1.15" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.65}"/>`;
    },
    folder: (c, a, f, sw) => {
      const ol = "#1e293b", front = lighten(c, 0.22);
      return `<path d="M3 6.2 C3 5.2 3.8 4.4 4.8 4.4 h4.4 l2.1 2.3 h7.9 C20.2 6.7 21 7.5 21 8.5 v10.2 C21 19.8 20.2 20.6 19.2 20.6 H4.8 C3.8 20.6 3 19.8 3 18.8 Z" fill="${c}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<rect x="6.6" y="6.6" width="11" height="4.6" rx="0.9" fill="${f}" stroke="${ol}" stroke-width="${sw * 0.75}"/>` +
        `<line x1="8.4" y1="8.2" x2="14.6" y2="8.2" stroke="#cbd5e1" stroke-width="${sw * 0.7}" stroke-linecap="round"/>` +
        `<line x1="8.4" y1="9.7" x2="12.8" y2="9.7" stroke="#cbd5e1" stroke-width="${sw * 0.7}" stroke-linecap="round"/>` +
        `<rect x="3" y="9.6" width="18" height="11" rx="1.8" fill="${front}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="8.6" y="12.6" width="6.8" height="2.4" rx="1.2" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="10.4" cy="13.8" r="0.45" fill="#ffffff"/><circle cx="12" cy="13.8" r="0.45" fill="#ffffff"/><circle cx="13.6" cy="13.8" r="0.45" fill="#ffffff"/>`;
    },
    flask: (c, a, f, sw) => {
      const ol = "#1e293b", glass = f, liquid = a;
      return `<circle cx="15.2" cy="3.2" r="0.85" fill="${a}" fill-opacity="0.75" stroke="${ol}" stroke-width="${sw * 0.55}"/>` +
        `<circle cx="17.2" cy="1.5" r="0.55" fill="${a}" fill-opacity="0.6" stroke="${ol}" stroke-width="${sw * 0.5}"/>` +
        `<path d="M9.4 6.4 h5.2 v3.4 l4.7 8.3 C20.2 19.7 19.2 21.4 17.4 21.4 H6.6 C4.8 21.4 3.8 19.7 4.7 18.1 l4.7 -8.3 z" fill="${glass}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<path d="M7.5 14.2 h9 l2.3 4.1 C19.4 19.4 18.8 20.4 17.6 20.4 H6.4 C5.2 20.4 4.6 19.4 5.2 18.3 z" fill="${liquid}" stroke="${ol}" stroke-width="${sw * 0.75}" stroke-linejoin="round"/>` +
        `<circle cx="10.4" cy="16.8" r="0.85" fill="#ffffff" fill-opacity="0.75"/>` +
        `<circle cx="13.6" cy="18.2" r="0.65" fill="#ffffff" fill-opacity="0.7"/>` +
        `<circle cx="12.2" cy="15.4" r="0.5" fill="#ffffff" fill-opacity="0.7"/>` +
        `<path d="M9.6 11.2 l-1.9 3.4" fill="none" stroke="#ffffff" stroke-width="${sw * 1.1}" stroke-linecap="round" stroke-opacity="0.9"/>` +
        `<rect x="8.2" y="5.6" width="7.6" height="1.7" rx="0.85" fill="${lighten(c, 0.35)}" stroke="${ol}" stroke-width="${sw * 0.8}"/>`;
    },
    quadrant: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const x0 = 4.2, y0 = 4.2, gap = 0.8, cell = 7.6;
      const tints = [lighten(c, 0.78), lighten(a, 0.78), lighten(c, 0.55), lighten(a, 0.55)];
      const dots = [
        [[5.5, 5.6], [6.4, 5.4], [5.4, 6.9]],
        [[18.5, 5.6], [17.6, 5.4], [18.6, 6.9]],
        [[5.5, 18.4], [6.4, 18.6], [5.4, 17.1]],
        [[18.5, 18.4], [17.6, 18.6], [18.6, 17.1]],
      ];
      let s = `<rect x="2" y="2" width="20" height="20" rx="3" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>`;
      for (let i = 0; i < 4; i++) {
        const qx = x0 + (i % 2) * (cell + gap), qy = y0 + Math.floor(i / 2) * (cell + gap);
        s += `<rect x="${f2(qx)}" y="${f2(qy)}" width="${cell}" height="${cell}" rx="1.3" fill="${tints[i]}" stroke="${ol}" stroke-width="${sw * 0.55}"/>`;
        const dotFill = i % 2 === 0 ? darken(c, 0.15) : darken(a, 0.15);
        for (const [dx, dy] of dots[i]) s += `<circle cx="${dx}" cy="${dy}" r="0.55" fill="${dotFill}" fill-opacity="0.75"/>`;
      }
      s += `<line x1="12" y1="3.2" x2="12" y2="20.8" stroke="${ol}" stroke-width="${sw * 0.7}" stroke-linecap="round"/>` +
        `<line x1="3.2" y1="12" x2="20.8" y2="12" stroke="${ol}" stroke-width="${sw * 0.7}" stroke-linecap="round"/>` +
        `<circle cx="12" cy="12" r="2.7" fill="${c}" stroke="${ol}" stroke-width="${sw * 0.9}"/>` +
        `<circle cx="12" cy="12" r="1.25" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.55}"/>` +
        `<circle cx="11.6" cy="11.6" r="0.4" fill="#ffffff" fill-opacity="0.8"/>`;
      if (attrs && attrs.labels) {
        const labs = String(attrs.labels).split(",").map(v => v.trim()).slice(0, 4);
        const centers = [[7.8, 7.8], [16.2, 7.8], [7.8, 16.2], [16.2, 16.2]];
        labs.forEach((lb, i) => {
          if (!lb) return;
          const txt = lb.length > 5 ? lb.slice(0, 5) : lb;
          s += `<text x="${centers[i][0]}" y="${centers[i][1] + 0.9}" text-anchor="middle" font-family="${FONT_SANS}" font-size="2.5" font-weight="700" fill="${ol}">${esc(txt)}</text>`;
        });
      }
      return s;
    },
    radial: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const n = Math.max(4, Math.min(10, Math.round(num(attrs && attrs.n, 6))));
      const cx = 12, cy = 12, R = 8.1;
      const fills = [a, c, lighten(a, 0.35), darken(c, 0.12)];
      let lines = "", nodes = "";
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const nx = cx + Math.cos(ang) * R, ny = cy + Math.sin(ang) * R;
        lines += `<line x1="${f2(cx + Math.cos(ang) * 3.6)}" y1="${f2(cy + Math.sin(ang) * 3.6)}" x2="${f2(nx)}" y2="${f2(ny)}" stroke="${lighten(c, 0.35)}" stroke-width="${sw * 0.75}" stroke-linecap="round"/>`;
      }
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const nx = cx + Math.cos(ang) * R, ny = cy + Math.sin(ang) * R;
        const fill = fills[i % fills.length];
        nodes += `<circle cx="${f2(nx)}" cy="${f2(ny)}" r="1.85" fill="${fill}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
          `<circle cx="${f2(nx - 0.5)}" cy="${f2(ny - 0.5)}" r="0.5" fill="#ffffff" fill-opacity="0.7"/>`;
      }
      return `<circle cx="12" cy="12" r="${R}" fill="none" stroke="${lighten(c, 0.55)}" stroke-width="${sw * 0.55}" stroke-dasharray="1.2 1.4"/>` +
        lines +
        `<circle cx="12" cy="12" r="3.5" fill="${c}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<circle cx="12" cy="12" r="1.7" fill="${f}" stroke="${ol}" stroke-width="${sw * 0.65}"/>` +
        `<circle cx="11.4" cy="11.4" r="0.55" fill="#ffffff" fill-opacity="0.75"/>` +
        nodes;
    },
    stack_cards: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const n = Math.max(2, Math.min(5, Math.round(num(attrs && attrs.n, 3))));
      const w = 12.6, h = 14.6;
      let s = "";
      for (let i = 0; i < n; i++) {
        const t = n > 1 ? i / (n - 1) : 1;
        const off = (i - (n - 1) / 2) * 1.55;
        const cx = 12 + off, cy = 12 + off;
        const rot = -(n - 1 - i) * 4.2;
        const fill = t >= 1 ? c : mixHex(f, c, t);
        s += `<rect x="${f2(cx - w / 2)}" y="${f2(cy - h / 2)}" width="${w}" height="${h}" rx="1.7" fill="${fill}" stroke="${ol}" stroke-width="${sw * 0.85}" transform="rotate(${f2(rot)} ${f2(cx)} ${f2(cy)})"/>`;
      }
      s += `<circle cx="9.2" cy="9.2" r="1.5" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.65}"/>` +
        `<circle cx="8.8" cy="8.8" r="0.45" fill="#ffffff" fill-opacity="0.75"/>` +
        `<line x1="8.2" y1="12.4" x2="15.8" y2="12.4" stroke="#ffffff" stroke-opacity="0.8" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<line x1="8.2" y1="14.4" x2="14.2" y2="14.4" stroke="#ffffff" stroke-opacity="0.65" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<line x1="8.2" y1="16.4" x2="12.8" y2="16.4" stroke="#ffffff" stroke-opacity="0.5" stroke-width="${sw * 0.8}" stroke-linecap="round"/>`;
      return s;
    },
    photo_frame: (c, a, f, sw) => {
      const ol = "#1e293b";
      const px = 4.2, py = 5.4, pw = 15.6, ph = 11.6, horizon = 13.8;
      const sky = [lighten(c, 0.78), lighten(c, 0.58), lighten(c, 0.36), lighten(c, 0.16)];
      const bandH = (horizon - py) / sky.length;
      let s = `<rect x="3" y="4.2" width="19.6" height="17.2" rx="1.8" fill="#0f172a" fill-opacity="0.16"/>` +
        `<rect x="2.2" y="3.4" width="19.6" height="17.2" rx="1.8" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${sky[0]}"/>`;
      sky.forEach((col, i) => {
        s += `<rect x="${px}" y="${f2(py + i * bandH)}" width="${pw}" height="${f2(bandH + 0.02)}" fill="${col}"/>`;
      });
      s += `<circle cx="15.6" cy="8.6" r="2.7" fill="${a}" fill-opacity="0.25"/>` +
        `<circle cx="15.6" cy="8.6" r="1.75" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.55}"/>` +
        `<circle cx="15.1" cy="8.1" r="0.45" fill="#ffffff" fill-opacity="0.8"/>` +
        `<polygon points="${px},${horizon} 7.6,9.4 9.6,11.6 11.8,8.8 15.2,${horizon}" fill="${darken(c, 0.32)}" stroke="${ol}" stroke-width="${sw * 0.55}" stroke-linejoin="round"/>` +
        `<polygon points="${px},${horizon} 6.4,11.4 8.8,12.8 12.2,10.2 16.4,${horizon}" fill="${darken(c, 0.52)}" stroke="${ol}" stroke-width="${sw * 0.55}" stroke-linejoin="round"/>` +
        `<rect x="${px}" y="${horizon}" width="${pw}" height="${f2(py + ph - horizon)}" fill="${lighten(c, 0.28)}" stroke="${ol}" stroke-width="${sw * 0.55}"/>` +
        `<line x1="6.6" y1="15.2" x2="10.4" y2="15.2" stroke="#ffffff" stroke-opacity="0.65" stroke-width="${sw * 0.6}" stroke-linecap="round"/>` +
        `<line x1="12.8" y1="16" x2="17.4" y2="16" stroke="#ffffff" stroke-opacity="0.5" stroke-width="${sw * 0.6}" stroke-linecap="round"/>` +
        `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="none" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<rect x="8.2" y="18.4" width="7.6" height="1.1" rx="0.55" fill="#cbd5e1"/>`;
      return s;
    },
    render_grid: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const n = Math.max(2, Math.min(4, Math.round(num(attrs && attrs.n, 2))));
      const cols = Math.max(2, Math.min(4, Math.round(num(attrs && attrs.cols, n))));
      const rows = Math.max(2, Math.min(4, Math.round(num(attrs && attrs.rows, n))));
      const pad = 1.8, gap = 0.6;
      const gw = 24 - pad * 2, gh = 24 - pad * 2;
      const tw = (gw - gap * (cols - 1)) / cols, th = (gh - gap * (rows - 1)) / rows;
      const palette = [
        c, a, mixHex(c, "#8b5cf6", 0.55), mixHex(a, "#10b981", 0.5),
        mixHex(c, "#ec4899", 0.5), mixHex(a, "#0ea5e9", 0.5),
        darken(c, 0.12), mixHex(c, a, 0.5), mixHex(a, "#f97316", 0.45),
      ];
      let s = `<rect x="1.2" y="1.2" width="21.6" height="21.6" rx="1.4" fill="${f}" stroke="${ol}" stroke-width="${f2(sw * 0.8)}"/>`;
      // A rendered-sample grid: each tile is a soft downscaled-looking image (sky band, low-opacity
      // sun, horizon hill, darker foreground) separated by a thin white gutter, not a cartoon icon.
      for (let i = 0; i < cols * rows; i++) {
        const col = i % cols, row = Math.floor(i / cols);
        const x = pad + col * (tw + gap), y = pad + row * (th + gap);
        const base = palette[i % palette.length];
        const sky0 = lighten(base, 0.74), sky1 = lighten(base, 0.42), ground = darken(base, 0.12);
        const hz = y + th * (0.54 + 0.08 * (((i * 7) % 3) / 2));
        const sunX = x + tw * (0.6 + 0.14 * ((i * 3) % 2)), sunY = y + th * (0.3 + 0.05 * (i % 3));
        const ridge = hz - th * (0.12 + 0.05 * (i % 2));
        s += `<rect data-tile="1" x="${f2(x)}" y="${f2(y)}" width="${f2(tw)}" height="${f2(th)}" fill="${sky0}"/>` +
          `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(tw)}" height="${f2((hz - y) * 0.62)}" fill="${sky1}" fill-opacity="0.7"/>` +
          `<circle cx="${f2(sunX)}" cy="${f2(sunY)}" r="${f2(th * 0.12)}" fill="#ffffff" fill-opacity="0.6"/>` +
          `<path d="M ${f2(x)} ${f2(hz)} Q ${f2(x + tw * 0.3)} ${f2(ridge)} ${f2(x + tw * 0.58)} ${f2(hz)} T ${f2(x + tw)} ${f2(hz - th * 0.03)} L ${f2(x + tw)} ${f2(y + th)} L ${f2(x)} ${f2(y + th)} Z" fill="${ground}" fill-opacity="0.82"/>` +
          `<rect x="${f2(x)}" y="${f2(y + th * 0.8)}" width="${f2(tw)}" height="${f2(th * 0.2)}" fill="${darken(base, 0.32)}" fill-opacity="0.5"/>` +
          `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(tw)}" height="${f2(th)}" fill="none" stroke="${ol}" stroke-width="${f2(sw * 0.3)}" stroke-opacity="0.45"/>`;
      }
      return s;
    },
    waveform: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const bars = Math.max(6, Math.min(40, Math.round(num(attrs && attrs.bars, 18))));
      const x0 = 3.6, x1 = 20.4, cy = 12, maxH = 7.4;
      const pitch = (x1 - x0) / bars, bw = Math.max(0.16, pitch * 0.56);
      let s = `<rect x="2" y="2.4" width="20" height="19.2" rx="3" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<line x1="${x0}" y1="${cy}" x2="${x1}" y2="${cy}" stroke="${lighten(c, 0.45)}" stroke-width="${sw * 0.55}" stroke-linecap="round"/>`;
      for (let i = 0; i < bars; i++) {
        const t = bars > 1 ? i / (bars - 1) : 0.5;
        const env = 0.28 + 0.72 * Math.pow(Math.sin(Math.PI * t), 0.65);
        const wob = 0.58 + 0.42 * Math.abs(Math.sin(i * 1.73 + 0.6));
        const h = Math.max(0.55, maxH * env * wob);
        const x = x0 + i * pitch + (pitch - bw) / 2;
        s += `<rect x="${f2(x)}" y="${f2(cy - h)}" width="${f2(bw)}" height="${f2(h * 2)}" rx="${f2(Math.min(bw / 2, 0.35))}" fill="${mixHex(c, a, t)}" stroke="${ol}" stroke-width="${sw * 0.35}"/>`;
      }
      return s;
    },
    point_cloud: (c, a, f, sw) => {
      const ol = "#1e293b";
      const ox = 5.4, oy = 18.6, ax = 21.2, ay = 3.2, azx = 10.2, azy = 14.4;
      let s = `<circle cx="12.6" cy="11.4" r="8.4" fill="${f}" fill-opacity="0.75"/>` +
        `<line x1="${ox}" y1="${oy}" x2="${ax}" y2="${oy}" stroke="#64748b" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<line x1="${ox}" y1="${oy}" x2="${ox}" y2="${ay}" stroke="#64748b" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<line x1="${ox}" y1="${oy}" x2="${azx}" y2="${azy}" stroke="#64748b" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<polygon points="${ax},${oy} ${f2(ax - 1.5)},${f2(oy - 0.75)} ${f2(ax - 1.5)},${f2(oy + 0.75)}" fill="#64748b"/>` +
        `<polygon points="${ox},${ay} ${f2(ox - 0.75)},${f2(ay + 1.5)} ${f2(ox + 0.75)},${f2(ay + 1.5)}" fill="#64748b"/>` +
        `<polygon points="${azx},${azy} ${f2(azx - 1.25)},${f2(azy - 0.35)} ${f2(azx - 0.35)},${f2(azy - 1.25)}" fill="#64748b"/>`;
      const raw = [];
      for (let i = 0; i < 22; i++) {
        raw.push({
          u: Math.abs(Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1,
          v: Math.abs(Math.sin(i * 78.233 + 2.7) * 43758.5453) % 1,
          w: Math.abs(Math.sin(i * 37.719 + 0.9) * 43758.5453) % 1,
          i,
        });
      }
      const wmin = Math.min(...raw.map(p => p.w)), wmax = Math.max(...raw.map(p => p.w));
      const pts = raw.map(p => {
        const z = (p.w - wmin) / (wmax - wmin || 1);
        return {
          x: 12.8 + (p.u * 2 - 1) * 6.2 + (z - 0.5) * 1.8,
          y: 11.2 - (p.v * 2 - 1) * 5.0 + (z - 0.5) * 1.4,
          z, i: p.i,
        };
      });
      pts.sort((p, q) => p.z - q.z);
      for (const p of pts) {
        const r = 0.45 + p.z * 0.85;
        const fill = p.i % 6 === 0 ? a : mixHex(lighten(c, 0.55), c, p.z);
        s += `<circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="${f2(r)}" fill="${fill}" fill-opacity="0.9" stroke="${ol}" stroke-width="${sw * 0.35}"/>`;
      }
      return s;
    },
    matrix: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const n = Math.max(3, Math.min(6, Math.round(num(attrs && attrs.n, 4))));
      const gx = 4.6, gy = 4.6, gw = 15.8;
      const pitch = gw / n, gap = n >= 5 ? 0.3 : 0.4, cell = pitch - gap;
      let s = `<rect x="2" y="2" width="20" height="20" rx="2.6" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<line x1="3.9" y1="${gy}" x2="3.9" y2="${f2(gy + gw)}" stroke="${ol}" stroke-width="${sw * 0.65}" stroke-linecap="round"/>` +
        `<line x1="${gx}" y1="3.9" x2="${f2(gx + gw)}" y2="3.9" stroke="${ol}" stroke-width="${sw * 0.65}" stroke-linecap="round"/>`;
      for (let i = 0; i < n; i++) {
        const cy = gy + i * pitch + pitch / 2, cx = gx + i * pitch + pitch / 2;
        s += `<line x1="2.9" y1="${f2(cy)}" x2="3.9" y2="${f2(cy)}" stroke="${ol}" stroke-width="${sw * 0.6}" stroke-linecap="round"/>` +
          `<line x1="${f2(cx)}" y1="2.9" x2="${f2(cx)}" y2="3.9" stroke="${ol}" stroke-width="${sw * 0.6}" stroke-linecap="round"/>`;
      }
      for (let r = 0; r < n; r++) {
        for (let col = 0; col < n; col++) {
          const v = 0.5 + 0.5 * Math.sin(r * 2.3 + col * 1.7 + 0.6);
          const fill = v > 0.82 ? a : mixHex(lighten(c, 0.78), darken(c, 0.18), v);
          const x = gx + col * pitch + gap / 2, y = gy + r * pitch + gap / 2;
          s += `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(cell)}" height="${f2(cell)}" rx="0.45" fill="${fill}" stroke="${ol}" stroke-width="${sw * 0.45}"/>`;
        }
      }
      return s;
    },
    file_stack: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const n = Math.max(3, Math.min(4, Math.round(num(attrs && attrs.n, 3))));
      const w = 12.2, h = 15.4, fold = 2.8;
      let s = "";
      for (let i = n - 1; i >= 0; i--) {
        const x = 3.2 + i * 1.6, y = 6.2 - i * 1.6;
        const fill = i === 0 ? f : mixHex(f, c, 0.16 + (n - 1 - i) * 0.14);
        s += `<path d="M ${f2(x)} ${f2(y)} h ${f2(w - fold)} l ${f2(fold)} ${f2(fold)} v ${f2(h - fold - 1.2)} q 0 1.2 -1.2 1.2 h ${f2(-(w - 2.4))} q -1.2 0 -1.2 -1.2 v ${f2(-(h - 2.4))} q 0 -1.2 1.2 -1.2 z" fill="${fill}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<path d="M ${f2(x + w - fold)} ${f2(y)} l ${f2(fold)} ${f2(fold)} h ${f2(-fold)} z" fill="${lighten(c, 0.5)}" stroke="${ol}" stroke-width="${sw * 0.75}" stroke-linejoin="round"/>`;
        if (i === 0) {
          s += `<rect x="${f2(x + 1.4)}" y="${f2(y + 1.5)}" width="${f2(w - fold - 2.2)}" height="1.9" rx="0.95" fill="${c}"/>` +
            `<line x1="${f2(x + 1.4)}" y1="${f2(y + 5.8)}" x2="${f2(x + w - 1.6)}" y2="${f2(y + 5.8)}" stroke="#94a3b8" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
            `<line x1="${f2(x + 1.4)}" y1="${f2(y + 8.2)}" x2="${f2(x + w - 1.6)}" y2="${f2(y + 8.2)}" stroke="#94a3b8" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
            `<line x1="${f2(x + 1.4)}" y1="${f2(y + 10.6)}" x2="${f2(x + w - 1.6)}" y2="${f2(y + 10.6)}" stroke="#94a3b8" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
            `<line x1="${f2(x + 1.4)}" y1="${f2(y + 12.8)}" x2="${f2(x + w - 4.2)}" y2="${f2(y + 12.8)}" stroke="#94a3b8" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
            `<circle cx="${f2(x + w - 2.5)}" cy="${f2(y + h - 2.5)}" r="1.45" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.65}"/>`;
        } else {
          s += `<line x1="${f2(x + 1.4)}" y1="${f2(y + 5.6)}" x2="${f2(x + w - 1.6)}" y2="${f2(y + 5.6)}" stroke="#cbd5e1" stroke-width="${sw * 0.7}" stroke-linecap="round"/>` +
            `<line x1="${f2(x + 1.4)}" y1="${f2(y + 8.0)}" x2="${f2(x + w - 1.6)}" y2="${f2(y + 8.0)}" stroke="#cbd5e1" stroke-width="${sw * 0.7}" stroke-linecap="round"/>`;
        }
      }
      return s;
    },
    agent_doc: (c, a, f, sw) => {
      const ol = "#1e293b", light = lighten(c, 0.28), face = f;
      return `<line x1="10" y1="2.4" x2="10" y2="5" stroke="${ol}" stroke-width="${sw}" stroke-linecap="round"/>` +
        `<circle cx="10" cy="1.7" r="1.1" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<rect x="1.5" y="7.6" width="1.9" height="4" rx="0.95" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<rect x="16.4" y="7.6" width="1.9" height="4" rx="0.95" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<rect x="3.1" y="4.8" width="13" height="9.6" rx="3" fill="${c}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="4.9" y="6.6" width="9.4" height="6" rx="2" fill="${face}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<circle cx="7.5" cy="9.4" r="1.35" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="11.9" cy="9.4" r="1.35" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="7.7" cy="9.6" r="0.66" fill="${ol}"/><circle cx="11.7" cy="9.6" r="0.66" fill="${ol}"/>` +
        `<path d="M7.5 11.2 Q9.7 12.8 11.9 11.2" fill="none" stroke="${ol}" stroke-width="${sw * 0.8}" stroke-linecap="round"/>` +
        `<rect x="5" y="14.4" width="10.4" height="4.6" rx="2" fill="${light}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<circle cx="10.2" cy="16.7" r="1.2" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<line x1="5.2" y1="15.9" x2="3" y2="18" stroke="${ol}" stroke-width="${sw}" stroke-linecap="round"/>` +
        `<circle cx="2.7" cy="18.4" r="1.05" fill="${c}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<polygon points="16.18,9.98 23.02,11.44 21.06,20.63 14.22,19.17" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.9}" stroke-linejoin="round"/>` +
        `<path d="M16.9 13.6 L21.4 14.6 M16.5 15.6 L21.0 16.6 M16.1 17.6 L19.4 18.3" stroke="${ol}" stroke-width="${sw * 0.7}" stroke-linecap="round"/>` +
        `<circle cx="16.2" cy="14.4" r="1.05" fill="${c}" stroke="${ol}" stroke-width="${sw * 0.7}"/>`;
    },
    doc_row: (c, a, f, sw) => {
      const ol = "#1e293b";
      const doc = (x, fill) => `<path d="M${x} 4.4h6.4l2.4 2.4v13.2H${x}z" fill="${fill}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<path d="M${x + 6.4} 4.4v2.6h2.4" fill="none" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<path d="M${x + 1.8} 10.4h5.4M${x + 1.8} 13h5.4M${x + 1.8} 15.6h3.4" stroke="${ol}" stroke-width="${sw * 0.8}" stroke-linecap="round"/>`;
      return doc(1.4, f) + doc(9.6, f) +
        `<circle cx="20" cy="13.6" r="0.85" fill="${ol}"/><circle cx="22" cy="13.6" r="0.85" fill="${ol}"/>`;
    },
    step_badge: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const r = Math.max(5, Math.min(11, num(attrs && attrs.r, 9.2)));
      const raw = attrs && attrs.text !== undefined ? String(attrs.text) : String(Math.max(1, Math.round(num(attrs && attrs.n, 1))));
      const txt = raw.slice(0, 3);
      const fs = txt.length >= 3 ? r * 0.78 : txt.length === 2 ? r * 0.95 : r * 1.15;
      const rgb = hexRgb(c) || [37, 99, 235];
      const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
      const tc = lum < 0.62 ? "#ffffff" : ol;
      return `<circle cx="12" cy="12" r="${f2(r)}" fill="${c}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<circle cx="12" cy="12" r="${f2(Math.max(1, r - 1.1))}" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="${sw * 0.6}"/>` +
        `<text x="12" y="${f2(12 + fs * 0.35)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${f2(fs)}" font-weight="700" fill="${tc}">${esc(txt)}</text>`;
    },
    molecule: (c, a, f, sw) => {
      const ol = "#1e293b";
      const ring = [[12, 4.2], [18.6, 8], [18.6, 16], [12, 19.8], [5.4, 16], [5.4, 8]];
      let s = "";
      for (let i = 0; i < 6; i++) {
        const p = ring[i], q = ring[(i + 1) % 6];
        s += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${ol}" stroke-width="${sw * 1.1}" stroke-linecap="round"/>`;
      }
      s += `<line x1="18.6" y1="8" x2="22.2" y2="5.6" stroke="${ol}" stroke-width="${sw}"/>` +
        `<line x1="5.4" y1="16" x2="1.8" y2="18.4" stroke="${ol}" stroke-width="${sw}"/>` +
        `<line x1="12" y1="19.8" x2="12" y2="22.6" stroke="${ol}" stroke-width="${sw}"/>`;
      ring.forEach((p, i) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="1.9" fill="${i % 2 ? f : c}" stroke="${ol}" stroke-width="${sw * 0.9}"/>`; });
      s += `<circle cx="22.2" cy="5.6" r="1.5" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<circle cx="1.8" cy="18.4" r="1.5" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.8}"/>` +
        `<circle cx="12" cy="22.6" r="1.3" fill="${c}" stroke="${ol}" stroke-width="${sw * 0.8}"/>`;
      return s;
    },
    code_window: (c, a, f, sw) => {
      const ol = "#1e293b";
      let s = `<rect x="2" y="3.5" width="20" height="17" rx="2.2" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="2" y="3.5" width="20" height="4.2" rx="2.2" fill="${c}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="2" y="5.6" width="20" height="2.1" fill="${c}"/>` +
        `<circle cx="4.6" cy="5.6" r="0.8" fill="#ffffff"/><circle cx="7" cy="5.6" r="0.8" fill="#ffffff"/><circle cx="9.4" cy="5.6" r="0.8" fill="#ffffff"/>`;
      const rows = [[4.6, 7.2, 5.5], [6.2, 10.4, 7.5], [7.8, 8.2, 4.2], [9.4, 11.6, 6.4], [11, 6.8, 5.2], [12.6, 9.6, 7.8], [14.2, 7.4, 4.6], [15.8, 10.8, 5.8]];
      rows.forEach((r, i) => {
        s += `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="1.15" rx="0.55" fill="${i === 2 ? a : c}" fill-opacity="${i === 2 ? 0.9 : 0.55}"/>`;
      });
      return s;
    },
    ui_window: (c, a, f, sw, attrs) => {
      // Browser / app window: title bar with traffic lights, URL pill, sidebar, hero media card,
      // text lines, a primary button and a pointer — the "real screenshot" stand-in for UI papers.
      const ol = "#1e293b", bar = lighten(c, 0.72);
      let s = `<rect x="1.6" y="2.6" width="20.8" height="18.8" rx="2" fill="${f}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="1.6" y="2.6" width="20.8" height="4" rx="2" fill="${bar}" stroke="${ol}" stroke-width="${sw}"/>` +
        `<rect x="1.6" y="4.7" width="20.8" height="1.9" fill="${bar}"/>` +
        `<circle cx="3.9" cy="4.6" r="0.82" fill="${a}"/><circle cx="6.1" cy="4.6" r="0.82" fill="${lighten(a, 0.35)}"/><circle cx="8.3" cy="4.6" r="0.82" fill="${lighten(c, 0.4)}"/>` +
        `<rect x="10.2" y="3.35" width="10.4" height="2.5" rx="1.25" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.55}"/>` +
        `<circle cx="11.7" cy="4.6" r="0.45" fill="${c}" fill-opacity="0.7"/>` +
        `<rect x="12.6" y="4.25" width="6.6" height="0.7" rx="0.35" fill="${c}" fill-opacity="0.4"/>` +
        `<rect x="2.9" y="7.6" width="4.5" height="12.6" rx="0.8" fill="${lighten(c, 0.86)}" stroke="${ol}" stroke-width="${sw * 0.6}"/>` +
        `<rect x="3.6" y="9.2" width="3.1" height="0.9" rx="0.45" fill="${a}" fill-opacity="0.9"/>` +
        `<rect x="3.6" y="11.1" width="3.1" height="0.9" rx="0.45" fill="${c}" fill-opacity="0.45"/>` +
        `<rect x="3.6" y="13" width="2.3" height="0.9" rx="0.45" fill="${c}" fill-opacity="0.45"/>` +
        `<rect x="3.6" y="14.9" width="2.8" height="0.9" rx="0.45" fill="${c}" fill-opacity="0.45"/>` +
        `<rect x="8.5" y="7.6" width="6.4" height="5.5" rx="0.8" fill="${lighten(c, 0.55)}" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<circle cx="10.3" cy="9.4" r="0.85" fill="${a}"/>` +
        `<path d="M 8.9 12.3 L 11 10.3 L 12.7 12 L 13.8 11 L 14.7 12.3 Z" fill="${lighten(c, 0.2)}" stroke="${ol}" stroke-width="${sw * 0.45}" stroke-linejoin="round"/>` +
        `<rect x="15.4" y="7.6" width="5.4" height="5.5" rx="0.8" fill="#ffffff" stroke="${ol}" stroke-width="${sw * 0.7}"/>` +
        `<rect x="16.2" y="8.7" width="3.8" height="0.9" rx="0.45" fill="${c}" fill-opacity="0.55"/>` +
        `<rect x="16.2" y="10.4" width="2.9" height="0.8" rx="0.4" fill="${c}" fill-opacity="0.35"/>` +
        `<rect x="16.2" y="11.9" width="3.4" height="0.8" rx="0.4" fill="${c}" fill-opacity="0.35"/>` +
        `<rect x="8.5" y="14" width="12.3" height="1" rx="0.5" fill="${c}" fill-opacity="0.4"/>` +
        `<rect x="8.5" y="15.8" width="9.6" height="1" rx="0.5" fill="${c}" fill-opacity="0.34"/>` +
        `<rect x="8.5" y="17.6" width="6.2" height="1" rx="0.5" fill="${c}" fill-opacity="0.28"/>` +
        `<rect x="8.5" y="19" width="4.4" height="1.9" rx="0.95" fill="${a}" stroke="${ol}" stroke-width="${sw * 0.5}"/>`;
      // Predicted click target: `focus="u0,v0,u1,v1"` draws a highlight box over the window content
      // (normalised 0..1 to the window frame) and `cursor="u,v"` places the pointer arrow — the
      // red bounding box + pointer that UI-agent papers put on the observation screenshot.
      const WX = 1.6, WY = 2.6, WW = 20.8, WH = 18.8;
      const ux = (u) => WX + Math.max(0, Math.min(1, Number(u))) * WW;
      const uy = (v) => WY + Math.max(0, Math.min(1, Number(v))) * WH;
      const fRaw = String((attrs && attrs.focus) || "").split(",").map(Number);
      if (fRaw.length === 4 && fRaw.every(Number.isFinite)) {
        const fx0 = Math.min(ux(fRaw[0]), ux(fRaw[2])), fx1 = Math.max(ux(fRaw[0]), ux(fRaw[2]));
        const fy0 = Math.min(uy(fRaw[1]), uy(fRaw[3])), fy1 = Math.max(uy(fRaw[1]), uy(fRaw[3]));
        const fcol = (attrs && attrs.focus_color) || "#dc2626";
        s += `<rect x="${f2(fx0)}" y="${f2(fy0)}" width="${f2(Math.max(1, fx1 - fx0))}" height="${f2(Math.max(1, fy1 - fy0))}" rx="0.4" fill="${fcol}" fill-opacity="0.16" stroke="${fcol}" stroke-width="${f2(Math.max(0.35, sw * 1.9))}"/>`;
      }
      const cRaw = String((attrs && attrs.cursor) || "").split(",").map(Number);
      if (!(cRaw.length === 2 && cRaw.every(Number.isFinite))) s += `<polygon points="15.6,15.2 15.6,18.72 16.59,17.84 17.25,19.38 17.8,19.16 17.14,17.62 18.24,17.62" fill="${ol}" stroke="#ffffff" stroke-width="${sw * 0.45}" stroke-linejoin="round"/>`;
      if (cRaw.length === 2 && cRaw.every(Number.isFinite)) {
        const px = ux(cRaw[0]), py = uy(cRaw[1]);
        const ccol = (attrs && attrs.cursor_color) || ol;
        const cs = (m) => m.map(([dx, dy]) => `${f2(px + dx)},${f2(py + dy)}`).join(" ");
        s += `<polygon points="${cs([[0, 0], [0, 2.1], [0.62, 1.56], [1.02, 2.5], [1.36, 2.35], [0.96, 1.42], [1.68, 1.42]])}" fill="${ccol}" stroke="#ffffff" stroke-width="${f2(Math.max(0.3, sw * 0.6))}" stroke-linejoin="round"/>`;
      }
      return s;
    },
    doc_stack: (c, a, f, sw) => {
      const ol = "#1e293b";
      let s = "";
      for (let i = 2; i >= 0; i--) {
        const x = 3.2 + i * 1.9, y = 2.6 + i * 1.6, w = 12.4, h = 15.6;
        s += `<path d="M ${x} ${y} H ${x + w - 2.6} L ${x + w} ${y + 2.6} V ${y + h} H ${x} Z" fill="${i === 0 ? f : lighten(f, 0.12 * i)}" stroke="${ol}" stroke-width="${sw}"/>` +
          `<path d="M ${x + w - 2.6} ${y} V ${y + 2.6} H ${x + w}" fill="none" stroke="${ol}" stroke-width="${sw * 0.8}"/>`;
        if (i === 0) {
          s += `<rect x="${x + 1.6}" y="${y + 4.2}" width="7.4" height="1.1" rx="0.55" fill="${c}" fill-opacity="0.7"/>` +
            `<rect x="${x + 1.6}" y="${y + 6.8}" width="8.8" height="1.1" rx="0.55" fill="${c}" fill-opacity="0.45"/>` +
            `<rect x="${x + 1.6}" y="${y + 9.4}" width="6.2" height="1.1" rx="0.55" fill="${c}" fill-opacity="0.45"/>` +
            `<rect x="${x + 1.6}" y="${y + 12}" width="4.4" height="1.1" rx="0.55" fill="${a}" fill-opacity="0.8"/>`;
        }
      }
      return s;
    },
    pcap_stack: (c, a, f, sw) => {
      const ol = "#1e293b";
      let s = "";
      for (let i = 3; i >= 0; i--) {
        const x = 2.6 + i * 1.5, y = 2.2 + i * 1.5, w = 12.6, h = 15.2;
        s += `<path d="M ${x} ${y} H ${x + w - 2.4} L ${x + w} ${y + 2.4} V ${y + h} H ${x} Z" fill="${i === 0 ? f : lighten(f, 0.1 * i)}" stroke="${ol}" stroke-width="${sw}"/>` +
          `<path d="M ${x + w - 2.4} ${y} V ${y + 2.4} H ${x + w}" fill="none" stroke="${ol}" stroke-width="${sw * 0.8}"/>`;
        if (i === 0) {
          s += `<rect x="${x + 1.5}" y="${y + 3.6}" width="6.6" height="2.4" rx="0.8" fill="${c}" fill-opacity="0.85"/>` +
            `<rect x="${x + 1.5}" y="${y + 7.4}" width="9.4" height="1.05" rx="0.5" fill="${c}" fill-opacity="0.45"/>` +
            `<rect x="${x + 1.5}" y="${y + 9.8}" width="7.6" height="1.05" rx="0.5" fill="${c}" fill-opacity="0.45"/>` +
            `<rect x="${x + 1.5}" y="${y + 12.2}" width="5.4" height="1.05" rx="0.5" fill="${a}" fill-opacity="0.8"/>`;
        }
      }
      return s;
    },
    packet_dots: (c, a, f, sw, attrs) => {
      const ol = "#1e293b";
      const n = Math.max(4, Math.min(12, Math.round(num(attrs && attrs.n, 8))));
      const cols = ["#16a34a", "#dc2626", "#2563eb"];
      let s = "";
      for (let i = 0; i < n; i++) {
        const cx = 2.6 + (i % 6) * 3.7, cy = 6 + Math.floor(i / 6) * 5.4;
        const col = i % 3 === 0 ? cols[1] : i % 3 === 1 ? cols[0] : cols[2];
        s += `<circle cx="${cx}" cy="${cy}" r="1.7" fill="${col}" stroke="${ol}" stroke-width="${sw * 0.8}"/>`;
      }
      s += `<path d="M 2.6 17.6 H 21.4" stroke="${ol}" stroke-width="${sw * 0.8}" stroke-dasharray="1.6 1.4"/>`;
      return s;
    },
  };

  // ===== Presets (v5.0) =====
  const PRESETS = {
    autolayout_demo: `# Semagram v7.0 — 自动排版 (row/col) + Radar 雷达图 + 工程图标演示
canvas w=960 h=340 bg=#ffffff

text x=480 y=32 size=16 weight=bold font=sans align=middle color=#0f172a text="Auto-Layout Pipeline & Quantitative Radar (v7.0)"

# Left-to-Right pipeline using declarative row container (ZERO manual x/y per node!)
row x=48 y=68 gap=28 align=center
  rect id=al_in w=126 h=54 rx=8 fill=#eff6ff stroke=#2f62b5 sw=1.4 label="Raw Events" label_size=12.5 label_color=#1e3a8a font=sans weight=bold
  rect id=al_enc w=136 h=54 rx=8 fill=#dcfce7 stroke=#4f8130 sw=1.4 label="Semantic + Mem" label_size=12.5 label_color=#14532d font=sans weight=bold
  rect id=al_ret w=136 h=54 rx=8 fill=#ffedd5 stroke=#b45309 sw=1.4 label="Dual Retrieval" label_size=12.5 label_color=#78350f font=sans weight=bold
  rect id=al_out w=116 h=54 rx=8 fill=#1e293b stroke=#0f172a sw=1.4 label="Rankings" label_size=12.5 label_color=#ffffff font=sans weight=bold
end
edge al_in -> al_enc color=#2f62b5 sw=1.6
edge al_enc -> al_ret color=#4f8130 sw=1.6
edge al_ret -> al_out color=#b45309 sw=1.6

# Engineering Stack using declarative col container
text x=132 y=168 size=12.5 weight=bold font=sans align=middle color=#334155 text="System Modules (col)"
col x=66 y=184 gap=12
  rect id=sys_db w=132 h=34 rx=6 fill=#f8fafc stroke=#475569 sw=1.1 label="Event Store" label_size=11.8 font=sans weight=bold
  rect id=sys_gpu w=132 h=34 rx=6 fill=#f8fafc stroke=#475569 sw=1.1 label="GPU Worker" label_size=11.8 font=sans weight=bold
  rect id=sys_clk w=132 h=34 rx=6 fill=#f8fafc stroke=#475569 sw=1.1 label="Time Mask" label_size=11.8 font=sans weight=bold
end

# Icons strip
icon name=db cx=240 cy=201 r=14 color=#2f62b5
icon name=gpu cx=240 cy=247 r=14 color=#4f8130
icon name=clock cx=240 cy=293 r=14 color=#b45309
icon name=lock cx=292 cy=247 r=14 color=#b91c1c

# Publication Radar Chart (figures4papers style)
text x=730 y=156 size=12.8 weight=bold font=sans align=middle color=#0f172a text="MER-TKGR vs. Backbone"
radar cx=730 cy=244 r=64 axes="MRR,H@1,H@3,H@10,Unk" series="0.86,0.78,0.88,0.92,0.84|#2f62b5;0.60,0.52,0.62,0.70,0.58|#94a3b8"

rect x=350 y=200 w=210 h=96 rx=10 fill=#f8fafc stroke=#cbd5e1 sw=1.1
text x=455 y=228 size=12 weight=bold font=sans align=middle color=#0f172a text="v7.0 New Capabilities"
text x=455 y=252 size=11.8 font=sans align=middle color=#334155 text="row / col Auto-Layout"
text x=455 y=274 size=11.8 font=sans align=middle color=#334155 text="Native Editable PPTX"`,

    mer_tkgr: `# Semagram v6.2 — MER-TKGR Overview (ICLR 2026) · 矢量比例修复 + 全公式渲染版
canvas w=1180 h=606 bg=#ffffff

# ==================== ROW 1: SEMANTIC ANCHORING (SAGE GREEN) ====================
zone id=z_sa x=52 y=12 w=1108 h=188 rx=14 stroke=#4f8130 fill=#fafdf7 dash="7,4" sw=1.5 layer=back
banner id=bn_sa target=z_sa side=left w=30 label="Semantic Anchoring" fill=#4f8130

# 1A. All Entities Bubble
circle id=sa_ents cx=144 cy=104 r=62 fill=#f8fafc stroke=#1e293b sw=1.35
dot cx=126 cy=68 r=7.5 fill=#3b82b6 stroke=#0f172a sw=1.05
dot cx=162 cy=74 r=7.5 fill=#3b82b6 stroke=#0f172a sw=1.05
dot cx=108 cy=96 r=7.5 fill=#9f7ec0 stroke=#0f172a sw=1.05
dot cx=142 cy=96 r=7.5 fill=#f5d76e stroke=#0f172a sw=1.05
dot cx=178 cy=98 r=7.5 fill=#f5d76e stroke=#0f172a sw=1.05
dot cx=112 cy=128 r=7.5 fill=#9f7ec0 stroke=#0f172a sw=1.05
dot cx=146 cy=122 r=7.5 fill=#3b82b6 stroke=#0f172a sw=1.05
dot cx=176 cy=130 r=7.5 fill=#9f7ec0 stroke=#0f172a sw=1.05
dot cx=136 cy=148 r=7.5 fill=#f5d76e stroke=#0f172a sw=1.05
text x=144 y=187 size=12.2 weight=bold font=sans align=middle color=#1e293b text="All Entities"

block_arrow x=218 y=86 w=40 h=34 dir=right c0=#e2f0d9 c1=#8fbc7c

# 1B. Multi-layer Frozen Text Encoder
rect x=272 y=46 w=14 h=114 rx=5 fill=#e0effa stroke=#1e3a8a sw=1.1
rect x=290 y=46 w=14 h=114 rx=5 fill=#cce5f6 stroke=#1e3a8a sw=1.1
rect id=sa_enc x=308 y=46 w=34 h=114 rx=7 fill=#b8dbf2 stroke=#1e293b sw=1.3 label="Frozen" sub="BERT" rot=-90
text x=307 y=34 size=12.2 weight=bold font=sans align=middle color=#1e293b text="Text Encoder"

block_arrow x=354 y=86 w=38 h=34 dir=right c0=#e2f0d9 c1=#8fbc7c

# 1C. Spacious 2.5D Token Embeddings Stack
text x=446 y=34 size=12.2 weight=bold font=sans align=middle color=#1e293b text="Token Embeddings"
slab id=sa_tok x=406 y=46 w=78 h=116 n=6 cap=18 tilt=0.22 colors="#edf4fb,#d6e7f7,#b2d2ef,#82b4e2,#4c90cc,#2b73b5" stroke=#1e293b sw=0.85 labels="t1,t2,t3,t4,t5,tn" label_pos=cap label_size=8.2

# Mean Pooling ellipse
ellipse cx=566 cy=104 rx=48 ry=42 fill=#e0e7ff opacity=0.65 stroke=#6366f1 sw=1.0 dash="4,3"
dot cx=548 cy=92 r=7.5 fill=#818cf8 stroke=#1e1b4b sw=1.0
dot cx=578 cy=90 r=7.5 fill=#60a5fa stroke=#1e3a8a sw=1.0
dot cx=564 cy=120 r=7.5 fill=#a78bfa stroke=#1e1b4b sw=1.0
text x=566 y=46 size=12 weight=bold font=sans align=middle color=#312e81 text="Mean Pooling"

path d="M 488 104 L 516 104" stroke=#334155 sw=1.4 arrow=end
path d="M 616 104 L 664 104" stroke=#334155 sw=1.45 arrow=end
math x=638 y=94 size=13 weight=bold align=middle color=#1e3a8a expr="z_e"

# 1D. Residual Calibration (NOW TRUE VERTICAL 18x90 VECTORS!)
text x=862 y=34 size=12.5 weight=bold font=sans align=middle color=#1e293b text="Residual Calibration"
vec id=sa_vraw x=668 y=58 n=5 cw=18 ch=18 dir=v colors="#e0f2fe,#bae6fd,#7dd3fc,#38bdf8,#0284c7" stroke=#1e293b sw=0.95
rect id=sa_matp x=724 y=69 w=56 h=68 rx=7 fill=#eef2ff stroke=#3730a3 sw=1.3 label="P" label_size=18 label_color=#1e1b4b font=serif weight=bold
path d="M 686 103 L 722 103" stroke=#3730a3 sw=1.35 arrow=end
# Clean residual skip path ABOVE the vertical vector!
path d="M 677 58 L 677 45 L 826 45 L 826 84" stroke=#0284c7 sw=1.35 arrow=end

circle id=sa_add cx=826 cy=103 r=17 fill=#ffffff stroke=#0f172a sw=1.6 label="+" label_size=19 label_color=#0f172a font=sans weight=bold
path d="M 780 103 L 807 103" stroke=#3730a3 sw=1.35 arrow=end

rect id=sa_l2 x=872 y=81 w=78 h=44 rx=8 fill=#eff6ff stroke=#2f62b5 sw=1.3 label="L2-Norm" label_size=12.2 label_color=#1e3a8a font=sans weight=bold
path d="M 843 103 L 870 103" stroke=#0f172a sw=1.4 arrow=end
path d="M 950 103 L 980 103" stroke=#2f62b5 sw=1.4 arrow=end

vec id=sa_vout x=984 y=58 n=5 cw=18 ch=18 dir=v colors="#dbeafe,#93c5fd,#60a5fa,#3b82b6,#1d4ed8" stroke=#1e293b sw=0.95
star cx=1068 cy=103 r=16 fill=#fef3c7 stroke=#b45309 sw=1.4
path d="M 1002 103 L 1049 103" stroke=#2f62b5 sw=1.4 arrow=end
math x=1068 y=138 size=13.5 weight=bold align=middle color=#1e3a8a expr="\\hat{z}_e^{sem}"
math x=862 y=172 size=13 weight=bold align=middle color=#1e293b expr="\\hat{z}_e = ||z_e + P z_e||_2"

# ==================== ROW 2: TKG STREAM (LEFT) + MEMORY EVOLUTION (SIENNA) ====================
# 2A. 2.5D Tilted TKG Snapshots (rendered math labels G_0, G_1, G_q!)
poly pts="54,246 136,224 136,350 54,372" fill=#ffffff stroke=#1e293b sw=1.3
dot cx=76 cy=276 r=6 fill=#2b7bb9 stroke=#0f172a sw=1.0
dot cx=112 cy=262 r=6 fill=#2b7bb9 stroke=#0f172a sw=1.0
dot cx=92 cy=314 r=6 fill=#2b7bb9 stroke=#0f172a sw=1.0
path d="M 82 273 L 106 265" stroke=#2b7bb9 sw=1.2 arrow=end
path d="M 79 282 L 89 308" stroke=#475569 sw=1.1 arrow=end
math x=95 y=354 size=13.5 weight=bold align=middle expr="G_0"

poly pts="146,246 228,224 228,350 146,372" fill=#ffffff stroke=#1e293b sw=1.3
dot cx=168 cy=272 r=6 fill=#2b7bb9 stroke=#0f172a sw=1.0
dot cx=204 cy=290 r=6 fill=#9f7ec0 stroke=#0f172a sw=1.0
dot cx=176 cy=322 r=6 fill=#2b7bb9 stroke=#0f172a sw=1.0
path d="M 174 276 L 198 288" stroke=#7c3aed sw=1.2 arrow=end
path d="M 199 295 L 182 317" stroke=#2b7bb9 sw=1.1 arrow=end
math x=187 y=354 size=13.5 weight=bold align=middle expr="G_1"

poly pts="238,246 322,224 322,350 238,372" fill=#ffffff stroke=#1e293b sw=1.3
dot cx=262 cy=268 r=6.5 fill=#f5d76e stroke=#0f172a sw=1.1
dot cx=298 cy=276 r=6 fill=#2b7bb9 stroke=#0f172a sw=1.0
dot cx=266 cy=320 r=6 fill=#9f7ec0 stroke=#0f172a sw=1.0
dot cx=304 cy=318 r=6.5 fill=#f5d76e stroke=#0f172a sw=1.1
path d="M 268 270 L 291 275" stroke=#d9534f sw=1.2 dash="3,2" arrow=end
path d="M 272 320 L 297 318" stroke=#7c3aed sw=1.2 dash="3,2" arrow=end
math x=280 y=354 size=13.5 weight=bold align=middle expr="G_q"

block_arrow x=166 y=200 w=34 h=28 dir=up c0=#e2f0d9 c1=#8fbc7c
block_arrow x=332 y=278 w=42 h=36 dir=right c0=#f8d7da c1=#d97777
text x=188 y=388 size=12 weight=bold font=sans align=middle color=#334155 text="Temporal Event Stream"

zone id=z_me x=384 y=214 w=776 h=176 rx=14 stroke=#8c3d15 fill=#fffcf7 dash="7,4" sw=1.5 layer=back
banner id=bn_me target=z_me side=left w=30 label="Memory Evolution" fill=#8c3d15

# 2B. Event Chain -> TRUE vertical 3-slot vec [c_e, r_e, τ] -> MLP_enc
text x=486 y=236 size=12.2 weight=bold font=sans align=middle color=#1e293b text="Event Encoding"
dot cx=438 cy=292 r=8 fill=#9f7ec0 stroke=#0f172a sw=1.05
dot cx=474 cy=292 r=8 fill=#3b82b6 stroke=#0f172a sw=1.05
dot cx=510 cy=292 r=8 fill=#f5d76e stroke=#0f172a sw=1.05
path d="M 446 292 L 465 292" stroke=#4f8130 sw=1.4 arrow=end
path d="M 482 292 L 501 292" stroke=#d9534f sw=1.4 arrow=end
math x=474 y=326 size=12.5 weight=bold align=middle color=#475569 expr="c_e, r_e, \\tau"

vec id=me_invec x=530 y=258 n=3 cw=20 ch=23 dir=v colors="#c7d2fe,#fde68a,#bbf7d0" stroke=#1e293b sw=0.95
rect id=me_mlp x=570 y=258 w=42 h=69 rx=8 fill=#ffedd5 stroke=#8c3d15 sw=1.3 label="MLP" rot=-90
path d="M 550 292 L 568 292" stroke=#8c3d15 sw=1.4 arrow=end

# 2C. Spacious 2.5D Power-Law Buffer
text x=686 y=236 size=12.2 weight=bold font=sans align=middle color=#1e293b text="Power-Law Buffer (K=16)"
slab id=me_buf x=636 y=252 w=94 h=96 n=6 cap=18 tilt=0.22 colors="#f8fafc,#e5e7eb,#fde68a,#fbbf24,#f59e0b,#b45309" stroke=#451a03 sw=0.85 labels="t1,t2,...,tk,...,tK" label_pos=cap label_size=8.0
path d="M 612 292 L 634 292" stroke=#8c3d15 sw=1.4 arrow=end

# 2D. Clean Power-Law Recency Kernel Curve with Axes
rect id=me_kbox x=760 y=250 w=140 h=98 rx=8 fill=#ffffff stroke=#8c3d15 sw=1.2
text x=830 y=268 size=11.8 weight=bold font=sans align=middle color=#78350f text="Recency Kernel"
path d="M 778 278 L 778 324 L 884 324" stroke=#94a3b8 sw=1.0
curve x=780 y=278 w=102 h=44 c=#b45309 fill=#fef3c7 pts="0,0.92 0.14,0.60 0.30,0.38 0.52,0.22 0.78,0.14 1.0,0.09"
text x=830 y=340 size=11.8 font=sans align=middle color=#475569 text="recent ↔ long"
path d="M 732 298 L 758 298" stroke=#8c3d15 sw=1.4 arrow=end

# 2E. Per-Dimension Gate Fusion Visual (TRUE vertical output vec INSIDE z_me border!)
text x=1030 y=236 size=12.2 weight=bold font=sans align=middle color=#1e293b text="Dimension Gate"
vec id=me_vz x=930 y=254 n=5 cw=17 ch=14 dir=h colors="#dbeafe,#93c5fd,#60a5fa,#3b82b6,#1d4ed8" stroke=#1e293b sw=0.9
vec id=me_vg x=930 y=290 n=5 cw=17 ch=14 dir=h colors="#f3e8ff,#d8b4fe,#c084fc,#9333ea,#6b21a8" stroke=#1e293b sw=0.9
vec id=me_vm x=930 y=326 n=5 cw=17 ch=14 dir=h colors="#dcfce7,#86efac,#4ade80,#22c55e,#15803d" stroke=#1e293b sw=0.9

circle id=me_mul cx=1052 cy=297 r=15 fill=#ffffff stroke=#8c3d15 sw=1.5 label="⊙" label_size=18 label_color=#78350f font=sans weight=bold
path d="M 900 297 L 926 297" stroke=#7c3aed sw=1.3 arrow=end
path d="M 1015 261 L 1052 261 L 1052 280" stroke=#1d4ed8 sw=1.2 arrow=end
path d="M 1015 297 L 1035 297" stroke=#7c3aed sw=1.2 arrow=end
path d="M 1015 333 L 1052 333 L 1052 314" stroke=#15803d sw=1.2 arrow=end

vec id=me_vout x=1096 y=254 n=5 cw=18 ch=17 dir=v colors="#ffedd5,#fed7aa,#fdba74,#f97316,#c2410c" stroke=#1e293b sw=0.95
path d="M 1067 297 L 1094 297" stroke=#8c3d15 sw=1.4 arrow=end
math x=1105 y=358 size=13 weight=bold align=middle color=#78350f expr="z_g(t)"

# ==================== ROW 3: DUAL-END ASYMMETRIC RETRIEVAL (STEEL BLUE) ====================
zone id=z_dr x=52 y=406 w=1108 h=184 rx=14 stroke=#2c5aa0 fill=#f7faff dash="7,4" sw=1.5 layer=back
banner id=bn_dr target=z_dr side=left w=30 label="Dual-End Retrieval" fill=#2c5aa0

# 3A. Subject vs. Candidate Visibility Mask (real math labels!)
text x=210 y=428 size=12.5 weight=bold font=sans align=middle color=#1e293b text="Asymmetric Time Mask"

dot cx=114 cy=466 r=9.5 fill=#3b82b6 stroke=#0f172a sw=1.15
vec id=dr_svec x=138 y=456 n=5 cw=28 ch=20 dir=h colors="#bfdbfe,#93c5fd,#60a5fa,#3b82b6,#1d4ed8" stroke=#1e293b sw=0.95
math x=210 y=494 size=12.2 weight=bold align=middle color=#1e3a8a expr="Subject: t_j \\le t"

dot cx=114 cy=532 r=9.5 fill=#f5d76e stroke=#0f172a sw=1.15
vec id=dr_cvec x=138 y=522 n=5 cw=28 ch=20 dir=h colors="#fef3c7,#fde68a,#fcd34d,#f59e0b,#e2e8f0" stroke=#1e293b sw=0.95
path d="M 250 522 L 278 542" stroke=#b91c1c sw=1.8
path d="M 278 522 L 250 542" stroke=#b91c1c sw=1.8
math x=210 y=562 size=12.2 weight=bold align=middle color=#991b1b expr="Candidate: t_j = t"

brace x=292 y=450 h=102 side=right stroke=#2c5aa0 sw=1.6

# 3B. Cold Boundary Case (TRUE vertical hollow detach vec + U·V hourglass!)
zone id=z_cold x=330 y=422 w=372 h=150 rx=10 stroke=#b91c1c fill=#fff6f6 dash="5,3" sw=1.35 layer=mid
math x=516 y=442 size=12.5 weight=bold align=middle color=#991b1b expr="Cold: \\tau_o(t) \\ge t"

vec id=dr_cempty x=348 y=466 n=4 cw=18 ch=15 dir=v colors="#f8fafc,#f1f5f9,#f8fafc,#f1f5f9" stroke=#b91c1c sw=1.0
text x=357 y=542 size=11.8 font=serif align=middle color=#991b1b text="detach"
# Stop-gradient double bar
path d="M 384 484 L 384 508" stroke=#b91c1c sw=1.6
path d="M 389 484 L 389 508" stroke=#b91c1c sw=1.6

poly pts="406,460 446,480 446,512 406,532" fill=#fee2e2 stroke=#b91c1c sw=1.3
math x=426 y=501 size=14 weight=bold align=middle color=#7f1d1d expr="V"

rect id=dr_bn x=460 y=481 w=36 h=30 rx=5 fill=#b91c1c stroke=#7f1d1d sw=1.2 label="r=8" label_size=11.8 label_color=#ffffff font=sans weight=bold

poly pts="510,480 550,460 550,532 510,512" fill=#fee2e2 stroke=#b91c1c sw=1.3
math x=530 y=501 size=14 weight=bold align=middle color=#7f1d1d expr="U"

circle id=dr_add cx=594 cy=496 r=16 fill=#ffffff stroke=#b91c1c sw=1.6 label="+" label_size=19 label_color=#991b1b font=sans weight=bold

path d="M 366 496 L 404 496" stroke=#b91c1c sw=1.25 arrow=end
path d="M 446 496 L 458 496" stroke=#b91c1c sw=1.25 arrow=end
path d="M 496 496 L 508 496" stroke=#b91c1c sw=1.25 arrow=end
path d="M 550 496 L 576 496" stroke=#b91c1c sw=1.25 arrow=end
# Clean residual skip ABOVE the vertical detach bar
path d="M 357 464 L 357 450 L 594 450 L 594 478" stroke=#b91c1c sw=1.2 dash="4,2" arrow=end

rect x=622 y=477 w=68 h=38 rx=6 fill=#ffffff stroke=#b91c1c sw=1.1
math x=656 y=501 size=12.5 weight=bold align=middle color=#991b1b expr="\\lambda = 2.0"
path d="M 610 496 L 620 496" stroke=#b91c1c sw=1.2 arrow=end
text x=516 y=560 size=11.8 font=sans align=middle color=#7f1d1d text="Warm columns untouched"

# 3C. Embedding Space Transfer + Shared Decoder Ranking
text x=834 y=428 size=12.2 weight=bold font=sans align=middle color=#1e293b text="Embedding Space"
rect x=724 y=438 w=220 h=126 rx=14 fill=#f8fafc stroke=#64748b sw=1.1 dash="5,3"
ellipse cx=784 cy=502 rx=48 ry=40 fill=#93c5fd opacity=0.45 stroke=#64748b sw=0.9 dash="3,2"
dot cx=768 cy=488 r=8 fill=#3b82b6 stroke=#0f172a sw=1.1
dot cx=796 cy=518 r=8 fill=#3b82b6 stroke=#0f172a sw=1.1
ellipse cx=896 cy=502 rx=34 ry=34 fill=#fde68a opacity=0.55 stroke=#64748b sw=0.9 dash="3,2"
dot cx=896 cy=502 r=8.5 fill=#f5d76e stroke=#0f172a sw=1.15
path d="M 776 489 Q 838 474 886 499" stroke=#7c3aed sw=1.6 dash="5,3" arrow=end
path d="M 804 518 Q 846 520 886 506" stroke=#7c3aed sw=1.6 dash="5,3" arrow=end
star cx=840 cy=460 r=10 fill=#e2e8f0 stroke=#475569 sw=1.15
path d="M 850 462 Q 880 472 892 492" stroke=#7c3aed sw=1.4 dash="4,2" arrow=end

text x=1064 y=428 size=12.2 weight=bold font=sans align=middle color=#1e293b text="Shared Decoder"
dot id=rk_q cx=986 cy=502 r=9 fill=#9f7ec0 stroke=#0f172a sw=1.15
rect x=1034 y=448 w=42 h=108 rx=12 fill=#f8fafc stroke=#1e293b sw=1.3
dot cx=1055 cy=468 r=8 fill=#3b82b6 stroke=#0f172a sw=1.05
dot cx=1055 cy=500 r=8 fill=#60a5fa stroke=#0f172a sw=1.05
dot cx=1055 cy=534 r=8 fill=#f5d76e stroke=#0f172a sw=1.05
path d="M 995 500 L 1031 468" stroke=#1e293b sw=1.3 arrow=end
path d="M 995 502 L 1031 500" stroke=#1e293b sw=1.3 arrow=end
path d="M 995 504 L 1031 534" stroke=#1e293b sw=1.3 arrow=end
path d="M 1076 500 L 1110 500" stroke=#1e293b sw=1.4 dash="3,2" arrow=end
math x=1132 y=506 size=14 weight=bold align=middle expr="L_{lp}"

text x=1056 y=578 size=11.8 font=sans align=middle color=#1e3a8a weight=bold text="+38.0% / +42.4% / +30.4% Emg MRR"`,

    tsne_case: `# Semagram v6.0 — 泛化测验：LogCL vs Ours (scatter + 多行/下划线文本 + ortho 路由 + 迁移模式)
canvas w=1186 h=394 bg=#ffffff

# --- LEFT: Two Dense Embedding Scatter Plots ---
text x=166 y=36 size=17 weight=normal align=middle text="LogCL"
scatter id=sc_log x=28 y=48 w=276 h=272 kind=separated c1=#2b7bb9 c2=#df5b5b alpha=0.68 r=1.18 n1=2600 n2=900 seed=7 stroke=#111827 sw=1.4
rect x=104 y=296 w=124 h=18 rx=4 fill=#ffffff stroke=#94a3b8 sw=0.85 label="Collapse Ratio: 0.0055" label_size=9.5 weight=normal font=sans

text x=456 y=36 size=17 weight=normal align=middle text="Ours"
scatter id=sc_ours x=318 y=48 w=276 h=272 kind=clustered c1=#2876b5 c2=#d95656 alpha=0.74 r=1.18 n=2200 seed=19 stroke=#111827 sw=1.4
rect x=394 y=296 w=124 h=18 rx=4 fill=#ffffff stroke=#94a3b8 sw=0.85 label="Collapse Ratio: 0.8677" label_size=9.5 weight=normal font=sans

# Red callout boxes A, B, C aligned strictly on Islands A, B, C inside Ours
rect id=box_a x=488 y=104 w=40 h=40 rx=0 fill=none stroke=#b91c1c sw=1.7
text x=494 y=96 size=14 weight=bold font=sans align=middle text="A"
rect id=box_b x=545 y=127 w=38 h=38 rx=0 fill=none stroke=#b91c1c sw=1.7
text x=564 y=119 size=14 weight=bold font=sans align=middle text="B"
rect id=box_c x=515 y=189 w=42 h=40 rx=0 fill=none stroke=#b91c1c sw=1.7
text x=520 y=252 size=14 weight=bold font=sans align=middle text="C"

# Bottom scatter legend
rect x=122 y=336 w=370 h=32 rx=4 fill=#ffffff stroke=#64748b sw=0.9
dot cx=144 cy=352 r=5.5 fill=#2471a8 stroke=#111827 sw=1.1
text x=158 y=357 size=14.5 text="Known Entities"
dot cx=312 cy=352 r=5.5 fill=#d9534f stroke=#111827 sw=1.1
text x=326 y=357 size=14.5 text="Emerging Entities"

# --- CENTER: Three Cluster Breakdown Cards ---
text x=735 y=34 size=15 weight=bold font=sans align=middle text="A. Country"
rect id=card_a x=612 y=46 w=246 h=66 rx=4 fill=#ffffff stroke=#475569 sw=1.05
text x=622 y=66 size=12.5 weight=bold font=sans color=#1964a6 text="1. France"
text x=622 y=85 size=12.5 weight=bold font=sans color=#1964a6 text="2. Canada"
text x=622 y=104 size=12.5 weight=bold font=sans color=#1964a6 text="3. The United States"

text x=735 y=142 size=15 weight=bold font=sans align=middle text="B. Civic & Parties"
rect id=card_b x=612 y=154 w=246 h=68 rx=4 fill=#ffffff stroke=#475569 sw=1.05
text x=622 y=174 size=12.5 weight=bold font=sans color=#1964a6 underline=1 text="1. Prime Minister (Romania)"
text x=622 y=193 size=12.5 weight=bold font=sans color=#1964a6 text="2. Officials (Mexico)"
text x=622 y=212 size=12.5 weight=bold font=sans color=#cd4949 underline=1 text="3. Presidential Candidate (Mexico)"

text x=735 y=252 size=15 weight=bold font=sans align=middle text="C. Citizen"
rect id=card_c x=612 y=264 w=246 h=66 rx=4 fill=#ffffff stroke=#475569 sw=1.05
text x=622 y=284 size=12.5 weight=bold font=sans color=#1964a6 text="1. Citizen (Nigeria)"
text x=622 y=303 size=12.5 weight=bold font=sans color=#cd4949 text="2. Student (Thailand)"
text x=622 y=322 size=12.5 weight=bold font=sans color=#1964a6 text="3. Children (Canada)"

# Crisp red orthogonal arrows A, B, C -> cards (zero overlap with labels A/B/C)
path d="M 508 104 L 508 74 L 610 74" stroke=#b91c1c sw=1.75 arrow=end
path d="M 564 165 L 564 188 L 610 188" stroke=#b91c1c sw=1.75 arrow=end
path d="M 536 229 L 536 298 L 610 298" stroke=#b91c1c sw=1.75 arrow=end

# --- RIGHT: Transferable Patterns Box + Query Prediction (wide 92px arrow gap) ---
zone id=z_tp x=890 y=44 w=276 h=176 rx=14 stroke=#111827 fill=#ffffff dash="6,4" sw=1.6 layer=back
text x=1028 y=70 size=17 weight=bold align=middle text="Transferable Patterns"

rect id=tp1l x=899 y=84 w=94 h=44 rx=8 fill=#ffffff stroke=#111827 sw=1.1 label="B1 Prime Minister\\n(Romania)" label_size=10 label_color=#1964a6 font=sans weight=bold
rect id=tp1r x=1085 y=84 w=72 h=44 rx=8 fill=#ffffff stroke=#111827 sw=1.1 label="Gov\\n(Romania)" label_size=10 label_color=#1964a6 font=sans weight=bold
edge tp1l -> tp1r color=#2357a8 sw=1.35
math x=1039 y=97 size=13.5 weight=bold align=middle expr="t_{q-2}"
text x=1039 y=124 size=11.8 lh=1.12 font=sans align=middle text="Make\\nstatement"

rect id=tp2l x=899 y=154 w=94 h=44 rx=8 fill=#ffffff stroke=#111827 sw=1.1 label="B2 Officials\\n(Mexico)" label_size=10 label_color=#1964a6 font=sans weight=bold
rect id=tp2r x=1085 y=154 w=72 h=44 rx=8 fill=#ffffff stroke=#111827 sw=1.1 label="Gov\\n(Mexico)" label_size=10 label_color=#1964a6 font=sans weight=bold
edge tp2l -> tp2r color=#2357a8 sw=1.35
math x=1039 y=167 size=12 weight=bold align=middle expr="t_{q-4}, t_{q-5}"
text x=1039 y=194 size=11.8 lh=1.12 font=sans align=middle text="Make\\nstatement"

# Support downward gradient block arrow
text x=986 y=246 size=14 align=middle text="support"
block_arrow x=1020 y=228 w=38 h=38 dir=down c0=#e6eefc c1=#8fb0ea

# Bottom Prediction Row
rect id=tp3l x=899 y=274 w=94 h=46 rx=8 fill=#ffffff stroke=#111827 sw=1.1 label="B3 Presidential\\nCandidate\\n(Mexico)" label_size=9.5 label_color=#cd4949 font=sans weight=bold
rect id=tp3r x=1085 y=274 w=72 h=46 rx=8 fill=#ffffff stroke=#111827 sw=1.1 label="?" label_size=18 label_color=#1964a6 font=sans weight=bold
edge tp3l -> tp3r color=#2357a8 sw=1.35
math x=1039 y=288 size=13.5 weight=bold align=middle expr="t_{q}"
text x=1039 y=315 size=11.8 lh=1.12 font=sans align=middle text="Make\\nstatement"

text x=1028 y=354 size=15.5 align=middle text="Predict Result: {#1964a6:Gov(Mexico)}"

# Orthogonal transfer links starting cleanly from Card B RIGHT edge (x=858) -> zero overlap with text
path d="M 858 172 L 876 172 L 876 106 L 897 106" stroke=#1d5fa7 sw=1.65 arrow=end
path d="M 858 210 L 876 210 L 876 297 L 897 297" stroke=#b91c1c sw=1.7 arrow=end`,

    transfir_v5: `# Semagram v5.0 — TransFIR Official Figure 3 (ICLR 2026)
# 演示: 相对锚点 (x=id.r+N) + banner 等高约束 + 边标签/halo + 命名 SVG 图层 + 真高斯模糊
canvas w=1160 h=622 bg=bg

# --- ROW 1: CLASSIFICATION ---
zone id=z_cls x=54 y=12 w=1092 h=202 rx=14 stroke=clsGreen fill=bg dash="7,4" sw=1.5 layer=back
banner id=bn_cls target=z_cls side=left w=34 label="Classification" fill=clsGreen

text x=212 y=33 size=14.5 weight=700 align=middle text="Textual Encoding"
icon name=lock x=154 y=39 size=14 color=#0ea5e9
text x=216 y=51 size=14 weight=700 align=middle text="({#0b7db1:Frozen})"
text x=608 y=33 size=14.5 weight=700 align=middle text="Codebook Quantize"
icon name=flame x=544 y=39 size=14 color=#dc2626
text x=612 y=51 size=14 weight=700 align=middle text="({#dc2626:Trainable})"
text x=995 y=33 size=14.5 weight=700 align=middle text="Cluster Classification"

circle id=all_ent cx=212 cy=125 r=67 fill=bg stroke=ink sw=1.9
dot cx=180 cy=90 r=8.2 fill=known
dot cx=214 cy=78 r=8.2 fill=known
dot cx=246 cy=92 r=8.2 fill=known
dot cx=164 cy=124 r=8.2 fill=known
dot cx=182 cy=114 r=8.2 fill=query
dot cx=208 cy=110 r=8.2 fill=emerging
dot cx=232 cy=108 r=8.2 fill=query
dot cx=256 cy=124 r=8.2 fill=known
dot cx=180 cy=148 r=8.2 fill=emerging
dot cx=204 cy=136 r=8.2 fill=query
dot cx=222 cy=156 r=8.2 fill=known
dot cx=244 cy=164 r=8.2 fill=known
dot cx=198 cy=174 r=8.2 fill=known
text x=all_ent.cx y=207 size=13 align=middle text="All Entities"

block_arrow id=ba1 x=all_ent.r+11 y=104 w=60 h=42 dir=right c0=#e8f2e1 c1=#b0d29c stroke=#6b8e57
rect id=bert x=ba1.r+12 y=76 w=68 h=98 rx=10 fill=#deedf6 stroke=ink sw=1.4 rot=-90 label="BERT" sub="(Pretrained)"
block_arrow id=ba2 x=bert.r+12 y=104 w=58 h=42 dir=right c0=#e8f2e1 c1=#b0d29c stroke=#6b8e57

slab id=slab_emb x=ba2.r+8 y=58 w=62 h=136 n=8 cap=13 tilt=0.22 colors="#7baec0,#d9edf3,#3c879c,#a7d5e2,#7baec0,#a7d5e2,#2b7c93,#e2f2f7"

math x=658 y=74 size=13.5 weight=bold align=middle expr="argmin||h_{e} - c_{k}||"
path d="M 588 86 L 732 86" stroke=ink sw=1.6 arrow=end
block_arrow x=647 y=90 w=22 h=26 dir=up c0=#c9e1bc c1=#7ead62 stroke=#38761d
rect id=cb_box x=594 y=118 w=134 h=70 rx=7 fill=#ffffff stroke=#6aa84f sw=1.15
vec id=cb_left x=601 y=136 w=60 h=46 n=5 dir=h colors="#f7fbf5,#e3efdc,#cae2be,#a7ce93,#82b866" top_labels="1,2,3,4,5" top_weight=bold
text x=676 y=162 size=15 weight=bold align=middle color=#5d8049 text="···"
vec id=cb_right x=693 y=136 w=26 h=46 n=2 dir=h colors="#6ca652,#3d7723" top_labels=",K" top_weight=bold

slab id=slab_idx x=cb_box.r+12 y=58 w=62 h=136 n=8 cap=13 tilt=0.22 label_pos=cap label_rot=-90 label_size=8.5 weight=bold colors="#ede4cc,#c4d3b8,#cfd2e6,#d1dec5,#f0e8d0,#9ea3a8,#c3e0eb,#dce8d6" labels="7,4,1,4,7,10,5,3"
text x=852 y=96 size=12.5 weight=bold align=middle text="Mapping"
block_arrow id=ba3 x=slab_idx.r+10 y=104 w=54 h=42 dir=right c0=#ebe6f5 c1=#bfb1dc stroke=#7c6aa5

circle cx=995 cy=96 r=53 fill=#a5c1de alpha=0.68 stroke=ink sw=1.4
circle cx=950 cy=155 r=53 fill=#c3dfae alpha=0.68 stroke=ink sw=1.4
circle cx=1038 cy=155 r=53 fill=#f0dbba alpha=0.68 stroke=ink sw=1.4
text x=995 y=63 size=12.5 align=middle text="Cluster 1"
text x=942 y=126 size=12.5 align=middle text="Cluster $i$"
text x=1046 y=126 size=12.5 align=middle text="Cluster $K$"

dot id=v1a cx=972 cy=99 r=7 fill=known
dot id=v1b cx=995 cy=79 r=7 fill=query
dot id=v1c cx=1018 cy=95 r=7 fill=emerging
dot id=v1d cx=992 cy=117 r=7 fill=known
edge v1a -> v1b color=ink sw=1.2 arrow=none
edge v1b -> v1c color=ink sw=1.2 arrow=none
edge v1a -> v1d color=ink sw=1.2 arrow=none
edge v1d -> v1c color=ink sw=1.2 arrow=none
dot id=via cx=928 cy=159 r=7 fill=known
dot id=vib cx=951 cy=141 r=7 fill=known
dot id=vic cx=968 cy=165 r=7 fill=known
edge via -> vib color=ink sw=1.2 arrow=none
edge vib -> vic color=ink sw=1.2 arrow=none
edge via -> vic color=ink sw=1.2 arrow=none
dot id=vka cx=1018 cy=161 r=7 fill=query
dot id=vkb cx=1038 cy=141 r=7 fill=emerging
dot id=vkc cx=1058 cy=158 r=7 fill=emerging
edge vka -> vkb color=ink sw=1.2 arrow=none
edge vkb -> vkc color=ink sw=1.2 arrow=none
edge vka -> vkc color=ink sw=1.2 arrow=none

# --- ROW 2: TKG + REPRESENTATION ---
block_arrow x=189 y=z_cls.b w=46 h=38 dir=up c0=#e5f0dd c1=#9dc486 stroke=#5c8544
text x=26 y=322 size=17 weight=700 align=middle rot=90 text="TKG"

poly pts="64,282 146,258 146,358 64,382" fill=bg stroke=ink sw=1.4 alpha=0.92
dot id=g0a cx=82 cy=312 r=7.5 fill=known
dot id=g0b cx=116 cy=300 r=7.5 fill=known
dot id=g0c cx=88 cy=352 r=7.5 fill=known
dot id=g0d cx=126 cy=344 r=7.5 fill=known
edge g0a -> g0b color=#3b82c4 sw=1.4
edge g0a -> g0c color=#7c3aed sw=1.4
edge g0c -> g0d color=#f59e0b sw=1.4
math x=86 y=396 size=14.5 expr="G_{0}"

poly pts="160,282 242,258 242,358 160,382" fill=bg stroke=ink sw=1.4 alpha=0.92
dot id=g1a cx=192 cy=304 r=7.5 fill=known
dot id=g1b cx=218 cy=336 r=7.5 fill=known
dot id=g1c cx=184 cy=352 r=7.5 fill=known
edge g1a -> g1b color=#3b82c4 sw=1.4
edge g1a -> g1c color=#7c3aed sw=1.4
math x=184 y=396 size=14.5 expr="G_{1}"

poly pts="256,282 338,258 338,358 256,382" fill=bg stroke=ink sw=1.4 alpha=0.92
dot id=gia cx=284 cy=302 r=7.5 fill=known
dot id=gib cx=316 cy=314 r=7.5 fill=known
dot id=gic cx=278 cy=348 r=7.5 fill=known
dot id=gid cx=312 cy=346 r=7.5 fill=known
edge gia -> gib color=#7c3aed sw=1.4
edge gic -> gid color=#dc2626 sw=1.4
math x=276 y=396 size=14.5 expr="G_{i}"
text x=316 y=395 size=17 weight=700 text="···"

poly pts="352,282 434,258 434,358 352,382" fill=bg stroke=ink sw=1.4 alpha=0.92
dot id=gqa cx=378 cy=294 r=7.5 fill=emerging label="?"
dot id=gqb cx=404 cy=322 r=7.5 fill=query
dot id=gqc cx=420 cy=304 r=7.5 fill=known label="?"
dot id=gqd cx=376 cy=352 r=7.5 fill=query
dot id=gqe cx=418 cy=356 r=7.5 fill=known label="?"
edge gqa -> gqb color=#7c3aed sw=1.4 dash="3,2"
edge gqd -> gqe color=#0ea5e9 sw=1.4 dash="3,2"
math x=374 y=396 size=14.5 expr="G_{q}"

block_arrow x=80 y=310 w=338 h=26 dir=right c0=#cbd5e1 c1=#64748b alpha=0.35
dot cx=76 cy=413 r=6 fill=known
text x=88 y=417 size=12 text="Known"
dot cx=172 cy=413 r=6 fill=emerging
text x=184 y=417 size=12 text="Emerging"
dot cx=278 cy=413 r=6 fill=query
text x=290 y=417 size=12 text="Query"

block_arrow x=444 y=300 w=48 h=46 dir=right c0=#f3d6d0 c1=#a34832 stroke=repBrown

zone id=z_rep x=546 y=240 w=600 h=172 rx=14 stroke=repBrown fill=bg dash="7,4" sw=1.5 layer=back
banner id=bn_rep target=z_rep side=left w=34 label="Representation" fill=repBrown

text x=688 y=264 size=14.5 weight=700 align=middle text="Chain Construction"
text x=948 y=264 size=14.5 weight=700 align=middle text="Encoding"
ellipse cx=610 cy=334 rx=48 ry=52 fill=query alpha=0.45 blur=14 stroke=#94a3b8 sw=0.8 layer=back
dot cx=594 cy=312 r=8 fill=query
dot cx=624 cy=348 r=8 fill=query
path d="M 664 334 L 704 334" stroke=ink sw=1.8 arrow=end

text x=762 y=296 size=12 align=middle text="$t_1$"
text x=804 y=296 size=12 align=middle text="$t_2$"
dot id=ic1a cx=724 cy=310 r=7 fill=query
dot id=ic1b cx=762 cy=310 r=7 fill=known
dot id=ic1c cx=802 cy=310 r=7 fill=known
edge ic1a -> ic1b color=#3b82c4 sw=1.8
edge ic1b -> ic1c color=#7c3aed sw=1.8
path d="M 836 310 L 810 310" stroke=#16a34a sw=1.8 arrow=end
text x=766 y=336 size=15 weight=700 align=middle text="···"
dot id=ic2a cx=724 cy=356 r=7 fill=query
dot id=ic2b cx=762 cy=356 r=7 fill=known
dot id=ic2c cx=802 cy=356 r=7 fill=known
edge ic2a -> ic2b color=#f59e0b sw=1.8
edge ic2b -> ic2c color=#7c3aed sw=1.8
path d="M 836 356 L 810 356" stroke=#16a34a sw=1.8 arrow=end
text x=766 y=384 size=12.5 align=middle text="Interaction Chain"
path d="M 846 334 L 876 334" stroke=ink sw=1.8 arrow=end

vec id=srot x=884 y=282 w=24 h=104 n=4 dir=v colors="#a78bfa,#93c5fd,#60a5fa,#cbd5e1" labels="s,r,o,t"
path d="M 910 282 L 966 282" stroke=ink sw=1.2 dash="4,3"
path d="M 910 386 L 966 308" stroke=ink sw=1.2 dash="4,3"
math x=938 y=322 size=13 align=middle expr="f(·)"
vec id=xvec x=968 y=282 w=32 h=104 n=4 dir=v colors="#fbcfe8,#f9a8d4,#f472b6,#f43f5e" labels="x₁,x₂,···,xₙ"

path d="M 1004 334 L 1032 334" stroke=ink sw=1.8 arrow=end
rect id=tfmer x=1036 y=282 w=44 h=104 rx=9 fill=#f3e8f8 stroke=ink sw=1.4 rot=-90 label="Transformer"
path d="M 1084 334 L 1110 334" stroke=ink sw=1.8 arrow=end
math x=1124 y=282 size=13.5 weight=bold align=middle expr="h^{IC}_{e_{q}}"
vec x=1115 y=296 w=18 h=92 n=5 dir=v colors="#5b21b6,#7c3aed,#8b5cf6,#a78bfa,#ddd6fe"

# --- ROW 3: GENERALIZATION ---
zone id=z_gen x=54 y=424 w=1092 h=184 rx=14 stroke=genBlue fill=bg dash="7,4" sw=1.5 layer=back
banner id=bn_gen target=z_gen side=left w=34 label="Generalization" fill=genBlue

text x=196 y=446 size=14.5 weight=700 align=middle text="Cluster Pooling"
text x=642 y=446 size=14.5 weight=700 align=middle text="Pattern Transfer"
text x=1024 y=446 size=14.5 weight=700 align=middle text="Ranking"

circle cx=148 cy=516 r=54 fill=#f0dbba alpha=0.82 stroke=ink sw=1.3
circle cx=139 cy=518 r=54 fill=#c3dfae alpha=0.84 stroke=ink sw=1.3
circle cx=130 cy=522 r=54 fill=#a5c1de stroke=ink sw=1.4
text x=130 y=488 size=12.5 align=middle text="Cluster 1"
dot id=cp1 cx=108 cy=518 r=7.5 fill=known
dot id=cp2 cx=126 cy=504 r=7.5 fill=query
dot id=cp3 cx=148 cy=512 r=7.5 fill=query
dot id=cp4 cx=104 cy=544 r=7.5 fill=known
dot id=cp5 cx=132 cy=546 r=7.5 fill=known
dot id=cp6 cx=156 cy=548 r=7.5 fill=emerging
edge cp1 -> cp2 color=ink sw=1.2 arrow=none
edge cp2 -> cp3 color=ink sw=1.2 arrow=none
edge cp1 -> cp4 color=ink sw=1.2 arrow=none
edge cp4 -> cp5 color=ink sw=1.2 arrow=none
edge cp5 -> cp6 color=ink sw=1.2 arrow=none
edge cp3 -> cp6 color=ink sw=1.2 arrow=none

ellipse cx=244 cy=494 rx=34 ry=30 fill=query alpha=0.48 blur=11 stroke=#94a3b8 sw=0.6
dot cx=234 cy=482 r=7.5 fill=query
dot cx=256 cy=506 r=7.5 fill=query
text x=316 y=482 size=12.5 align=middle text="pooling"
path d="M 284 494 L 348 494" stroke=ink sw=1.6 arrow=end
star cx=372 y=494 r=15 fill=#e2e8f0 stroke=#64748b sw=1.3

math x=212 y=552 size=12.5 weight=bold expr="c^{dyn}_{i} = \\frac{1}{|Q_{i}|} \\sum_{e∈Q_{i}} h^{IC}_{e_{q}},"
math x=220 y=590 size=12 weight=bold expr="Q_{i} = {e_{q} ∈ ℰ | π(e_{q}) = i}."

dot cx=438 cy=476 r=8.5 fill=emerging
vec x=456 y=468 w=105 h=17 n=5 dir=h colors="#f8fafc,#dbeafe,#93c5fd,#60a5fa,#3b82c4"
star cx=438 cy=526 r=10 fill=#ede9fe stroke=#6d28d9 sw=1.2
vec x=456 y=518 w=105 h=17 n=5 dir=h colors="#f3e8ff,#d8b4fe,#a78bfa,#7c3aed,#6d28d9"
dot cx=438 cy=576 r=8.5 fill=known
vec x=456 y=568 w=105 h=17 n=5 dir=h colors="#f8fafc,#e0e7ff,#c7d2fe,#93c5fd,#60a5fa"

path d="M 508 514 L 508 489" stroke=#dc2626 sw=2.1 arrow=end
text x=484 y=509 size=20 weight=bold align=middle text="⊕"
text x=536 y=506 size=12 align=middle text="Fusion"
path d="M 508 538 L 508 564" stroke=#dc2626 sw=2.1 arrow=end
text x=484 y=559 size=20 weight=bold align=middle text="⊕"
text x=536 y=556 size=12 align=middle text="Fusion"
brace x=572 y=468 h=116 dir=right stroke=ink sw=1.6

zone x=614 y=466 w=240 h=118 rx=24 stroke=#64748b fill=#f8fafc dash="5,4" sw=1.2 layer=back
ellipse cx=682 cy=526 rx=54 ry=46 fill=known alpha=0.45 blur=14 stroke=#94a3b8 sw=0.8 dash="3,2"
ellipse cx=806 cy=526 rx=34 ry=30 fill=#f59e0b alpha=0.46 blur=12 stroke=#94a3b8 sw=0.8 dash="3,2"
dot id=eb1 cx=672 cy=506 r=8.5 fill=known
dot id=eb2 cx=686 cy=548 r=8.5 fill=known
dot id=ey1 cx=806 cy=524 r=8.5 fill=emerging
star id=est cx=754 cy=482 r=11 fill=#e2e8f0 stroke=#64748b sw=1.2
edge eb1 -> est color=#64748b sw=1.1 dash="3,2" curve=-10 arrow=none
edge est -> ey1 color=#7c3aed sw=1.3 dash="3,2" curve=-14
edge eb1 -> ey1 color=#7c3aed sw=1.3 dash="3,2" curve=-6
edge eb2 -> ey1 color=#7c3aed sw=1.3 dash="3,2" curve=12
text x=754 y=566 size=12 align=middle color=#7f6a9a text="Transfer to"
text x=734 y=600 size=13 align=middle text="Embedding Space"

dot id=rq cx=924 cy=524 r=8.5 fill=query
text x=956 y=476 size=12 align=middle text="scoring"
rect x=1004 y=462 w=34 h=118 rx=11 fill=#eef2f6 stroke=ink sw=1.45
dot id=rc1 cx=1021 cy=482 r=8 fill=known
dot id=rc2 cx=1021 cy=510 r=8 fill=known
text x=1021 y=540 size=16 weight=700 align=middle text="⋮"
dot id=rc3 cx=1021 cy=562 r=8 fill=emerging
edge rq -> rc1 color=ink sw=1.3
edge rq -> rc2 color=ink sw=1.3
edge rq -> rc3 color=ink sw=1.3
path d="M 1042 524 L 1084 524" stroke=ink sw=1.6 dash="5,4" arrow=end
math x=1112 y=528 size=17 weight=bold expr="ℒ_{lp}"
math x=930 y=578 size=12.5 align=middle expr="(e_{q}, r_{q}, ?, t_{q})"
text x=1021 y=600 size=13 align=middle text="Candidates"`,

    macro_tkg: `# Semagram v5.0 — def/use 组件宏复用示范（定义一次，无限实例）
canvas w=900 h=320 bg=bg

def slice tag=G0 ox=0 col=known
  poly pts="\${ox},92 \${ox+140},52 \${ox+140},202 \${ox},242" fill=bg stroke=ink sw=1.5 alpha=0.92
  dot id=n1 cx=\${ox+42} cy=128 r=9 fill=\${col}
  dot id=n2 cx=\${ox+96} cy=114 r=9 fill=query
  dot id=n3 cx=\${ox+56} cy=196 r=9 fill=emerging
  edge n1 -> n2 color=\${col} sw=1.6
  edge n2 -> n3 color=accent sw=1.6
  text x=\${ox+68} y=266 size=14 weight=700 align=middle text="\${tag}"

zone id=z_m x=34 y=24 w=832 h=272 rx=14 stroke=genBlue fill=bg dash="7,4" sw=1.5 layer=back
banner target=z_m side=left w=30 label="Macro Slices" fill=genBlue

text x=450 y=50 size=15 weight=700 align=middle text="def / use 宏复用：定义一次，3 行展开 3 组子图（带独立命名空间）"
use slice id=s1 tag="t = 0" ox=96 col=known
use slice id=s2 tag="t = 1" ox=360 col=clsGreen
use slice id=s3 tag="t = q" ox=624 col=repBrown

block_arrow x=258 y=132 w=78 h=34 dir=right c0=#dbeafe c1=#60a5fa stroke=genBlue
block_arrow x=522 y=132 w=78 h=34 dir=right c0=#dcfce7 c1=#4ade80 stroke=clsGreen
text x=450 y=296 size=11.5 align=middle color=muted text="试试点击「代码 DSL」修改 def slice 模板，3 个切片将同步更新"`,

    nature_plot: `# Semagram v5.0 — Nature 风格科研数据图原语（curve / bars / heatmap / icon）
canvas w=980 h=380 bg=bg

zone id=z_fig x=48 y=24 w=904 h=332 rx=14 stroke=clsGreen fill=bg sw=1.3 layer=back
banner target=z_fig side=left w=30 label="Results" fill=clsGreen

text x=204 y=56 size=14 weight=700 align=middle text="a. Training Loss (95% CI)"
icon name=check x=98 y=43 size=15 color=clsGreen
curve x=78 y=74 w=256 h=208 values="0.92,0.71,0.54,0.41,0.33,0.28,0.24" ci="0.06,0.08,0.07,0.05,0.04,0.03,0.03" labels="0,2,4,6,8,10,12" color=clsGreen ylabel="Loss" xlabel="Epoch"

text x=498 y=56 size=14 weight=700 align=middle text="b. Benchmark MRR"
bars x=374 y=74 w=248 h=208 values="42,58,64,79" err="3,4,2.5,2" labels="Base,GNN,Dyn,Ours" colors="#94a3b8,#60a5fa,#a78bfa,#00a087"

text x=788 y=56 size=14 weight=700 align=middle text="c. Attention Heatmap"
heatmap x=676 y=82 w=224 h=192 cols=6 rows=5 palette=viridis labels="h1,h2,h3,h4,h5,h6"

text x=498 y=322 size=12 align=middle color=muted text="零外部图表库 · 100% 纯矢量 SVG 输出 · 一键切换 Nature / Science / NeurIPS / Dark 主题"`,

    transformer_v5: `# Semagram v5.0 — 泛化验证：Transformer Block（锚点 + 边标签 + halo + 图标）
canvas w=900 h=340 bg=bg

zone id=z_enc x=58 y=28 w=808 h=284 rx=14 stroke=genBlue fill=bg dash="7,4" sw=1.5 layer=back
banner target=z_enc side=left w=34 label="Transformer ×L" fill=genBlue

text x=164 y=60 size=14 weight=700 align=middle text="Input Tokens"
text x=382 y=60 size=14 weight=700 align=middle text="Multi-Head Attention"
text x=654 y=60 size=14 weight=700 align=middle text="Feed-Forward & Norm"

vec id=toks x=114 y=126 w=100 h=24 n=4 dir=h colors="#e0e7ff,#c7d2fe,#a5b4fc,#818cf8" labels="t₁,t₂,t₃,t₄"
text x=toks.cx y=176 size=12 align=middle text="({#2563eb:Positional Embed})"
block_arrow id=a1 x=toks.r+16 y=118 w=50 h=38 dir=right c0=#e0e7ff c1=#818cf8 stroke=#4338ca

rect id=mha x=a1.r+16 y=96 w=170 h=84 rx=10 fill=#dbeafe stroke=ink sw=1.5 label="Scaled Dot-Product" sub="Q, K, V Projections"
icon name=cpu x=mha.r-26 y=mha.t+8 size=16 color=genBlue
math x=mha.cx y=214 size=13 align=middle expr="Attn(Q,K,V) = softmax(\\frac{QK^{T}}{√d_{k}}) V"

block_arrow id=a2 x=mha.r+16 y=118 w=50 h=38 dir=right c0=#d1fae5 c1=#6ee7b7 stroke=#059669
rect id=ffn x=a2.r+16 y=96 w=142 h=84 rx=10 fill=#dcfce7 stroke=ink sw=1.5 label="SwiGLU FFN" sub="LayerNorm + Dropout"

edge toks -> ffn color=#dc2626 sw=1.8 dash="5,3" curve=-78 halo=1 label="Residual Skip (+)"
path d="M 698 138 L 742 138" stroke=ink sw=1.7 arrow=end
vec id=hid x=748 y=96 w=32 h=88 n=4 dir=v colors="#6d28d9,#8b5cf6,#a78bfa,#ddd6fe" labels="h₁,h₂,h₃,h₄"
text x=hid.cx y=230 size=12.5 align=middle text="Hidden States"
ellipse cx=hid.cx cy=hid.cy rx=36 ry=58 fill=accent alpha=0.18 blur=12 layer=back
text x=hid.cx y=268 size=11 align=middle color=muted text="拖任意带 id 节点可直改坐标"`
  };

  // ===== Attribute Parser & Macro Expander =====
  function parseAttrs(str) {
    const out = Object.create(null);
    const re = /([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*("([^"]*)"|'([^']*)'|(\S+))/g;
    let m;
    while ((m = re.exec(str))) out[m[1]] = m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : m[5]);
    return out;
  }

  function expandLayoutContainers(lines, lineNos, macroOf) {
    const nos = lineNos || lines.map((_, i) => i + 1);
    const mos = macroOf || lines.map(() => null);
    const out = [], outNos = [], outMacro = [];
    const push = (line, no, mo) => { out.push(line); outNos.push(no); outMacro.push(mo || null); };
    let i = 0;
    while (i < lines.length) {
      const ln = lines[i].trim();
      const m = ln.match(/^(row|col|grid|stack|dag)\b(.*)$/);
      if (!m) { push(lines[i], nos[i], mos[i]); i++; continue; }
      const kind = m[1], a = parseAttrs(m[2] || "");
      const gap = num(a.gap, 16);
      const gapX = num(a.gapx, gap), gapY = num(a.gapy, gap);
      const cols = Math.max(1, Math.round(num(a.cols, 2)));
      const dx = num(a.dx, 10), dy = num(a.dy, 10);
      // stack direction helpers: dir=down-right|down-left|up-right|up-left fixes the sign of (dx, dy);
      // front=first draws the first child on top (later children recede behind), front=last is the classic order.
      let sdx = dx, sdy = dy;
      const sdir = String(a.dir || "").toLowerCase();
      if (sdir) {
        if (sdir.includes("left")) sdx = -Math.abs(dx); else if (sdir.includes("right")) sdx = Math.abs(dx);
        if (sdir.includes("up")) sdy = -Math.abs(dy); else if (sdir.includes("down")) sdy = Math.abs(dy);
      }
      const frontFirst = kind === "stack" && /^(first|front|top|0)$/.test(String(a.front || "").toLowerCase());
      const startX = num(a.x, 40) + num(a.pad, 0);
      const startY = num(a.y, 40) + num(a.pad, 0);
      let curX = startX, curY = startY;
      const body = [];
      i++;
      while (i < lines.length && lines[i].trim() !== "end") {
        if (lines[i].trim() && !lines[i].trim().startsWith("#")) body.push({ text: lines[i].trim(), no: nos[i], mo: mos[i] });
        i++;
      }
      if (i < lines.length && lines[i].trim() === "end") i++;
      if (kind === "dag") {
        // Topological longest-path layered DAG auto-layout (cycle-safe)
        const nodes = [];
        const nodeMap = new Map();
        const links = [];
        body.forEach(bl => {
          const nm = bl.text.match(/^node\s+([a-zA-Z0-9_]+)\b(.*)$/);
          if (nm) {
            const na = parseAttrs(nm[2] || "");
            const nw = num(na.w, 120), nh = num(na.h, 42);
            const obj = { id: nm[1], rest: nm[2] || "", attrs: na, w: nw, h: nh, layer: 0, no: bl.no };
            nodes.push(obj);
            nodeMap.set(obj.id, obj);
            return;
          }
          const lm = bl.text.match(/^link\s+([a-zA-Z0-9_]+)\s*->\s*([a-zA-Z0-9_]+)\b(.*)$/);
          if (lm) links.push({ from: lm[1], to: lm[2], rest: lm[3] || "", no: bl.no });
        });
        // Relax layers up to |V| passes (cycle-safe)
        for (let pass = 0; pass < nodes.length + 1; pass++) {
          let changed = false;
          links.forEach(lk => {
            const u = nodeMap.get(lk.from), v = nodeMap.get(lk.to);
            if (u && v && v.layer < u.layer + 1 && u.layer + 1 <= nodes.length) {
              v.layer = u.layer + 1;
              changed = true;
            }
          });
          if (!changed) break;
        }
        const layers = [];
        nodes.forEach(nd => {
          if (!layers[nd.layer]) layers[nd.layer] = [];
          layers[nd.layer].push(nd);
        });
        const maxLayerH = Math.max(0, ...layers.map(ly => ly.reduce((s, n) => s + n.h, 0) + Math.max(0, ly.length - 1) * gapY));
        let lx = startX;
        layers.forEach(ly => {
          if (!ly || !ly.length) return;
          const colW = Math.max(...ly.map(n => n.w));
          const colH = ly.reduce((s, n) => s + n.h, 0) + Math.max(0, ly.length - 1) * gapY;
          let lyY = startY + (maxLayerH - colH) / 2;
          ly.forEach(n => {
            const fill = n.attrs.fill ? "" : " fill=#f8fafc";
            const stroke = n.attrs.stroke ? "" : " stroke=#475569";
            const rx = n.attrs.rx ? "" : " rx=8";
            push(`rect id=${n.id}${n.rest}${fill}${stroke}${rx} x=${(lx + (colW - n.w) / 2).toFixed(1)} y=${lyY.toFixed(1)}`, n.no);
            lyY += n.h + gapY;
          });
          lx += colW + gapX;
        });
        links.forEach(lk => {
          const tail = lk.rest && lk.rest.trim() ? ` ${lk.rest.trim()}` : "";
          push(`edge ${lk.from} -> ${lk.to}${tail}`, lk.no);
        });
        continue;
      }
      let maxH = 0, maxW = 0;
      const placed = body.map(bl => {
        const sp = bl.text.match(/^([a-z_]+)\b(.*)$/);
        if (!sp) return { line: bl.text, w: 0, h: 0, no: bl.no };
        const ba = parseAttrs(sp[2] || "");
        const iconSize = sp[1] === "icon" ? num(ba.size, 21.6) : sp[1] === "illustration" ? num(ba.size, 96) : null;
        const bw = sp[1] === "circle" ? num(ba.r, 20) * 2 : iconSize !== null ? num(ba.w, iconSize) : num(ba.w, 100);
        const bh = sp[1] === "circle" ? num(ba.r, 20) * 2 : iconSize !== null ? num(ba.h, iconSize) : num(ba.h, 44);
        maxW = Math.max(maxW, bw); maxH = Math.max(maxH, bh);
        return { cmd: sp[1], rest: sp[2] || "", attrs: ba, w: bw, h: bh, no: bl.no };
      });
      // For grid, compute max cell width/height per column/row for crisp alignment
      const colWidths = [], rowHeights = [];
      if (kind === "grid") {
        let idx = 0;
        placed.forEach(it => {
          if (!it.cmd) return;
          const r = Math.floor(idx / cols), c = idx % cols;
          colWidths[c] = Math.max(colWidths[c] || 0, it.w);
          rowHeights[r] = Math.max(rowHeights[r] || 0, it.h);
          idx++;
        });
      }
      let gIdx = 0;
      const stackOut = [];
      placed.forEach((it, rawIdx) => {
        if (!it.cmd) { push(it.line, it.no, it.mo); return; }
        let px = curX, py = curY;
        if (kind === "row") {
          py = a.align === "center" ? curY + (maxH - it.h) / 2 : curY;
          curX += it.w + gap;
        } else if (kind === "col") {
          px = a.align === "center" ? curX + (maxW - it.w) / 2 : curX;
          curY += it.h + gap;
        } else if (kind === "grid") {
          const r = Math.floor(gIdx / cols), c = gIdx % cols;
          px = startX;
          for (let cc = 0; cc < c; cc++) px += (colWidths[cc] || 0) + gapX;
          py = startY;
          for (let rr = 0; rr < r; rr++) py += (rowHeights[rr] || 0) + gapY;
          gIdx++;
        } else if (kind === "stack") {
          px = startX + rawIdx * sdx;
          py = startY + rawIdx * sdy;
        }
        let line;
        if (it.cmd === "circle") {
          line = `${it.cmd}${it.rest} cx=${(px + it.w / 2).toFixed(1)} cy=${(py + it.h / 2).toFixed(1)}`;
        } else {
          line = `${it.cmd}${it.rest} x=${px.toFixed(1)} y=${py.toFixed(1)}`;
        }
        if (kind === "stack") stackOut.push({ line, no: it.no, mo: it.mo }); else push(line, it.no, it.mo);
      });
      if (kind === "stack") {
        if (frontFirst) stackOut.reverse();
        stackOut.forEach(s => push(s.line, s.no, s.mo));
      }
    }
    return { lines: out, lineNos: outNos, macroOf: outMacro };
  }

  // Arithmetic inside macro placeholders: ${x+cw*2}, ${y-h/2}, ${(w-gap)/2}.
  function evalMacroExpr(expr, env) {
    const toks = String(expr).match(/\d+(?:\.\d+)?|[A-Za-z_][A-Za-z0-9_]*|[+\-*/()]/g);
    if (!toks || toks.join("") !== String(expr).replace(/\s+/g, "")) return null;
    let pos = 0;
    const peek = () => toks[pos];
    const factor = () => {
      const t = toks[pos++];
      if (t === "(") { const v = sum(); if (toks[pos] === ")") pos++; return v; }
      if (t === "-") return -factor();
      if (/^\d/.test(t)) return Number(t);
      if (t in env) { const n = Number(env[t]); if (Number.isFinite(n)) return n; }
      throw new Error("bad");
    };
    const term = () => { let v = factor(); while (peek() === "*" || peek() === "/") { const op = toks[pos++]; const r = factor(); v = op === "*" ? v * r : v / r; } return v; };
    const sum = () => { let v = term(); while (peek() === "+" || peek() === "-") { const op = toks[pos++]; const r = term(); v = op === "+" ? v + r : v - r; } return v; };
    try { const v = sum(); return pos === toks.length && Number.isFinite(v) ? v : null; } catch { return null; }
  }
  function expandMacros(code, lineMap) {
    const lines = code.split(/\r?\n/);
    const macros = Object.create(null);
    const out = [], outNos = [], outMacro = [];
    const noOf = i => (lineMap && lineMap[i]) || i + 1;
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], tr = raw.trim();
      if (tr.startsWith("def ")) {
        const parts = tr.slice(4).trim().split(/\s+/);
        const name = parts[0];
        const defaults = parseAttrs(parts.slice(1).join(" "));
        const body = [];
        while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || !lines[i + 1].trim())) {
          i++;
          if (lines[i].trim()) body.push({ text: lines[i].trim(), no: noOf(i) });
        }
        if (i + 1 < lines.length && lines[i + 1].trim() === "end") i++;
        macros[name] = { defaults, body };
        continue;
      }
      if (tr.startsWith("use ")) {
        const parts = tr.slice(4).trim().split(/\s+/);
        const name = parts[0];
        const args = parseAttrs(parts.slice(1).join(" "));
        const mac = macros[name];
        if (!mac) { out.push(raw); outNos.push(noOf(i)); outMacro.push(null); continue; }
        const pfx = args.id ? args.id + "_" : name + "_" + i + "_";
        const merged = { ...mac.defaults, ...args };
        // Collect local IDs defined inside macro body for clean namespacing
        const localIds = new Set();
        mac.body.forEach(bl => {
          const idm = bl.text.match(/\bid=([A-Za-z0-9_]+)/);
          if (idm) localIds.add(idm[1]);
        });
        const origin = { name, useLine: noOf(i), bodyLine: null };
        mac.body.forEach(bl => {
          let s = bl.text.replace(/\$\{([^}]+)\}/g, (_, expr) => {
            const ex = expr.trim();
            if (ex in merged) return merged[ex];
            const v = evalMacroExpr(ex, merged);
            return v === null ? ex : String(Number(v.toFixed(4)));
          });
          localIds.forEach(lid => {
            s = s.replace(new RegExp(`\\bid=${lid}\\b`, "g"), `id=${pfx}${lid}`);
            s = s.replace(new RegExp(`\\b${lid}\\b(?=\\s*->)`, "g"), `${pfx}${lid}`);
            s = s.replace(new RegExp(`(->\\s*)${lid}\\b`, "g"), `$1${pfx}${lid}`);
          });
          out.push(s);
          outNos.push(bl.no);
          outMacro.push({ ...origin, bodyLine: bl.no });
        });
        continue;
      }
      out.push(raw);
      outNos.push(noOf(i));
      outMacro.push(null);
    }
    return { code: out.join("\n"), lines: outNos, macroOf: outMacro };
  }

  // Preserve literal line breaks inside quoted DSL attributes before macro/layout expansion.
  function normalizeMultiline(code) {
    let out = "", quote = "", waitingValue = false, comment = false, lineStart = true;
    const lineMap = [1];
    let origLine = 1;
    for (let i = 0; i < code.length; i++) {
      const c = code[i];
      if (comment) { out += c; if (c === "\n") { comment = false; lineStart = true; origLine++; lineMap.push(origLine); } continue; }
      if (quote) {
        if (c === quote && code[i-1] !== "\\") quote = "";
        if (c === "\r" && code[i+1] === "\n") continue;
        if (c === "\n") { origLine++; out += "\\n"; continue; }
        out += c;
        continue;
      }
      if (lineStart && c === "#") { comment = true; out += c; continue; }
      if (c === "\n") { waitingValue = false; lineStart = true; origLine++; lineMap.push(origLine); out += c; continue; }
      if (!/\s/.test(c)) lineStart = false;
      if (waitingValue && (c === '"' || c === "'")) { quote = c; waitingValue = false; }
      else if (c === "=") waitingValue = true;
      else if (!/\s/.test(c)) waitingValue = false;
      out += c;
    }
    return { code: out, unterminated: Boolean(quote), lineMap };
  }
  function parseDSL(code) {
    const normalized = normalizeMultiline(code);
    const mx = expandMacros(normalized.code, normalized.lineMap);
    const lx = expandLayoutContainers(mx.code.split(/\r?\n/), mx.lines, mx.macroOf);
    const expanded = lx.lines.join("\n");
    const lineNos = lx.lineNos;
    const macroOf = lx.macroOf || [];
    const canvas = { w: 1160, h: 622, bg: "bg" };
    const items = [], edges = [], errors = normalized.unterminated ? ["Unterminated quoted DSL attribute"] : [];
    const byId = new Map();

    expanded.split(/\r?\n/).forEach((raw, idx) => {
      const line = raw.trim();
      const srcLine = lineNos[idx] || idx + 1;
      if (!line || line.startsWith("#")) return;
      if (line.startsWith("canvas ")) {
        const a = parseAttrs(line.slice(7));
        canvas.w = num(a.w, canvas.w); canvas.h = num(a.h, canvas.h); canvas.bg = a.bg || canvas.bg; canvas.font = a.font || canvas.font || "";
        if (a.profile) canvas.profile = a.profile;
        if (a.figure) canvas.figure = a.figure;
        if (a.detail) canvas.detail = a.detail;
        if (a.rect_rx !== undefined) canvas.rect_rx = a.rect_rx;
        if (a.zone_rx !== undefined) canvas.zone_rx = a.zone_rx;
        if (a.blur !== undefined) canvas.blur = num(a.blur, 0);
        if (a.snap !== undefined) canvas.snap = Math.max(1, num(a.snap, 4));
        return;
      }
      if (line.startsWith("style ")) {
        // Editable style tokens: `style rect.stroke=#cbd5e1 rect.sw=0.9 text.font=arial` or
        // `style profile=topconf`. Keys may contain dots, so parse them directly.
        canvas.tokens = canvas.tokens || {};
        for (const m of line.slice(6).matchAll(/([a-zA-Z_][a-zA-Z0-9_.]*)\s*=\s*("([^"]*)"|'([^']*)'|(\S+))/g)) {
          canvas.tokens[m[1]] = m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : m[5]);
        }
        return;
      }
      if (line.startsWith("edge ")) {
        const m = line.match(/^edge\s+(\S+)\s*->\s*(\S+)(.*)$/);
        if (!m) { errors.push(`L${srcLine}: 无法解析 edge`); return; }
        edges.push({ line: srcLine, from: m[1], to: m[2], attrs: parseAttrs(m[3] || "") });
        return;
      }
      const sp = line.indexOf(" ");
      if (sp === -1) { errors.push(`L${srcLine}: 缺少属性 (${line})`); return; }
      const type = line.slice(0, sp);
      const attrs = parseAttrs(line.slice(sp + 1));
      const item = { type, attrs, id: attrs.id || null, line: srcLine };
      if (macroOf[idx]) item.macro = macroOf[idx];
      items.push(item);
      if (item.id) byId.set(item.id, item);
    });
    // canvas snap=<n>: round geometry to a grid so hand-placed boxes share edges and gaps.
    // Data atoms keep their exact plot box; element-level snap=0/1 overrides either way.
    if (canvas.snap) {
      const g = canvas.snap, keys = ["x", "y", "w", "h", "cx", "cy", "x1", "y1", "x2", "y2"];
      items.forEach(it => {
        const sv = it.attrs.snap === undefined ? "" : String(it.attrs.snap).trim().toLowerCase();
        const explicitOff = /^(0|false|no|off)$/.test(sv), explicitOn = /^(1|true|yes|on)$/.test(sv);
        if (explicitOff || (!explicitOn && SNAP_EXEMPT.has(it.type))) return;
        for (const k of keys) {
          const v = it.attrs[k];
          if (v !== undefined && Number.isFinite(Number(v))) it.attrs[k] = String(Math.round(Number(v) / g) * g);
        }
      });
    }
    return { canvas, items, edges, byId, errors };
  }

  // ===== Relative Anchor & Constraint Solver (3-pass safe arithmetic, zero eval) =====
  function getBox(it) {
    const a = it.attrs;
    if (it.type === "circle" || it.type === "dot" || it.type === "star" || (it.type === "op" && !a.rx && !a.ry)) {
      const r = num(a.r, it.type === "op" ? 13 : 7), cx = num(a.cx), cy = num(a.cy);
      return { l: cx - r, r: cx + r, t: cy - r, b: cy + r, cx, cy, w: r * 2, h: r * 2 };
    }
    if (it.type === "ellipse" || it.type === "op") {
      const rx = num(a.rx, num(a.r, 20)), ry = num(a.ry, num(a.r, 14)), cx = num(a.cx), cy = num(a.cy);
      return { l: cx - rx, r: cx + rx, t: cy - ry, b: cy + ry, cx, cy, w: rx * 2, h: ry * 2 };
    }
    if (it.type === "hop_graph") {
      const cx = num(a.cx, 120), cy = num(a.cy, 120), rings = Math.max(1, Math.round(num(a.rings, 2))), rStep = num(a.r_step, 42), r = rings * rStep + 14;
      return { l: cx - r, r: cx + r, t: cy - r, b: cy + r, cx, cy, w: r * 2, h: r * 2 };
    }
    if (it.type === "dot_row") {
      const x = num(a.x), y = num(a.y), n = Math.max(1, Math.round(num(a.n, 5))), r = Math.max(1, num(a.r, 5)), gap = num(a.gap, 14);
      const l = x - r, rr = x + (n - 1) * gap + r, t = y - r, b = y + r + (a.labels ? num(a.label_size, 10.5) + 4 : 0);
      return { l, r: rr, t, b, cx: (l + rr) / 2, cy: (t + b) / 2, w: rr - l, h: b - t };
    }
    if (it.type === "chip_row") {
      const x = num(a.x), y = num(a.y), w = num(a.w, 44), h = num(a.h, 22), gap = num(a.gap, 6);
      const n = Math.max(1, String(a.items || a.labels || "a,b,c").split(",").filter(v => v.trim()).length);
      const ww = n * w + (n - 1) * gap;
      return { l: x, r: x + ww, t: y, b: y + h, cx: x + ww / 2, cy: y + h / 2, w: ww, h };
    }
    if (it.type === "legend") {
      const lx = num(a.x), ly = num(a.y), ldir = String(a.dir || "row").toLowerCase();
      const items = String(a.items || a.labels || "").split(",").map(v => v.trim()).filter(Boolean);
      const lsz = num(a.size, tok("legend.size", 11)), swatch = num(a.swatch, lsz * 0.95), lgap = num(a.gap, lsz * 0.45), litem = num(a.item_gap, lsz * 1.4);
      if (ldir === "col") {
        const h = Math.max(lsz, items.length * lsz * num(a.lh, 1.5));
        const w = swatch + lgap + Math.max(0, ...items.map(t => measureW(t, lsz, FONT_SANS, "400")));
        return { l: lx, r: lx + w, t: ly, b: ly + h, cx: lx + w / 2, cy: ly + h / 2, w, h };
      }
      const w = Math.max(0, items.reduce((acc, t) => acc + swatch + lgap + measureW(t, lsz, FONT_SANS, "400") + litem, -litem));
      return { l: lx, r: lx + w, t: ly, b: ly + lsz, cx: lx + w / 2, cy: ly + lsz / 2, w, h: lsz };
    }
    if (it.type === "logo") {
      const lx = num(a.x), ly = num(a.y), lsz = num(a.size, num(a.w, num(a.h, 24)));
      return { l: lx, r: lx + lsz, t: ly, b: ly + lsz, cx: lx + lsz / 2, cy: ly + lsz / 2, w: lsz, h: lsz };
    }
    if (it.type === "code") {
      const x = num(a.x), y = num(a.y), w = num(a.w, 260), h = num(a.h, 0);
      const csz = num(a.size, 11), lh = csz * 1.32, pad = num(a.pad, 9);
      const lines = String(a.lines || a.code || "").split(/\\n|\n/);
      const titleH = a.title ? csz * 1.9 : 0;
      const boxH = h > 0 ? h : titleH + pad * 2 + Math.max(1, lines.length) * lh;
      return { l: x, r: x + w, t: y, b: y + boxH, cx: x + w / 2, cy: y + boxH / 2, w, h: boxH };
    }
    if (it.type === "table") {
      const x = num(a.x), y = num(a.y), w = num(a.w, 300);
      const cols = String(a.cols || a.columns || "").split(",").filter(v => v.trim());
      const rows = String(a.rows || a.data || "").split(";").filter(v => v.trim());
      const tsz = num(a.size, 11), rh = num(a.row_h, tsz * 2.0);
      const nrow = rows.length + (a.header !== "0" && cols.length ? 1 : 0);
      const boxH = num(a.h, nrow * rh);
      return { l: x, r: x + w, t: y, b: y + boxH, cx: x + w / 2, cy: y + boxH / 2, w, h: boxH };
    }
    const x = num(a.x), y = num(a.y), w = num(a.w, 40), h = num(a.h, 40);
    return { l: x, r: x + w, t: y, b: y + h, cx: x + w / 2, cy: y + h / 2, w, h };
  }

  function resolveValue(val, byId) {
    if (typeof val !== "string") return val;
    const m = val.match(/^([A-Za-z_][A-Za-z0-9_]*)\.(l|r|t|b|cx|cy|w|h)(?:\s*([+\-])\s*(\d+(?:\.\d+)?))?$/);
    if (!m) return val;
    const ref = byId.get(m[1]);
    if (!ref) return val;
    const box = getBox(ref);
    let out = box[m[2]];
    if (m[3]) out += (m[3] === "+" ? 1 : -1) * Number(m[4]);
    return String(Number(out.toFixed(1)));
  }

  function solveConstraints(doc) {
    const { items, byId } = doc;
    const done = new Set(), visiting = new Set();
    function visit(it) {
      if (done.has(it)) return;
      if (visiting.has(it)) { doc.errors.push(`L${it.line}: cyclic anchor dependency`); return; }
      visiting.add(it);
      const a = it.attrs;
      for (const k of ["x", "y", "cx", "cy", "w", "h"]) {
        if (typeof a[k] !== "string") continue;
        const m = a[k].match(/^([A-Za-z_][A-Za-z0-9_]*)\.(l|r|t|b|cx|cy|w|h)(?:\s*[+\-]\s*\d+(?:\.\d+)?)?$/);
        if (!m) continue;
        const ref = byId.get(m[1]);
        if (!ref) { doc.errors.push(`L${it.line}: unknown anchor ${m[1]}`); continue; }
        visit(ref); a[k] = resolveValue(a[k], byId);
      }
      if (it.type === "banner" && a.target) {
        const t = byId.get(a.target);
        if (t) { visit(t); const bw = num(a.w, 34); a.y = t.attrs.y; a.h = t.attrs.h;
          a.x = a.side === "right" ? String(num(t.attrs.x) + num(t.attrs.w) + 6) : String(num(t.attrs.x) - bw - 6);
        } else doc.errors.push(`L${it.line}: unknown banner target ${a.target}`);
      }
      // Explicit opt-in for movable labels. Fixed coordinates and replica scenes are unchanged.
      if (it.type==='text' && a.avoid==='1') {
        const fixed=items.filter(t=>t!==it && ((t.type==='text' && t.attrs.avoid!=='1') || (t.type!=='text' && t.attrs.obstacle==='1')));
        for (const obstacle of fixed) visit(obstacle);
        const bounds=t=>{
          const b=t.attrs,size=num(b.size,12.5),width=measureW(b.text||'',size,/sans|arial/i.test(b.font||doc.canvas.font)?FONT_SANS:FONT_SERIF,parseWeight(b.weight,'400'));
          const x=num(b.x)-(b.align==='middle'?width/2:b.align==='end'?width:0);
          return {x,r:x+width,y:num(b.y)-size,b:num(b.y)+size*.25};
        };
        const boxes=[...done].filter(t=>t.type==='text'||t.attrs.obstacle==='1').map(t=>{
          if (t.type==='text')return bounds(t);
          const {l,r,t:top,b}=getBox(t);return {x:l,r,y:top,b};
        }),initial=num(a.y),gap=Math.max(0,num(a.gap,2));
        const size=num(a.size,12.5), b=bounds(it);
        const options=[initial,...boxes.flatMap(t=>[t.y-gap-size*.25,t.b+gap+size])].sort((u,v)=>Math.abs(u-initial)-Math.abs(v-initial));
        const y=options.find(y=>b.x>=0 && b.r<=doc.canvas.w && y>=size && y+size*.25<=doc.canvas.h && boxes.every(t=>b.r<=t.x || b.x>=t.r || y-size>=t.b+gap || y+size*.25<=t.y-gap));
        if(y===undefined)doc.errors.push(`L${it.line}: no feasible label position`);else a.y=y;
      }
      visiting.delete(it); done.add(it);
    }
    items.forEach(visit);
  }

  // ===== Real Shape Boundary Intersection =====
  // Search a rectilinear visibility grid. Preserve incoming direction to price bends.
  function routeOrthogonal(source,target,blocks,canvas,pad,fromPort,toPort,prior=[]) {
    const ports=(b,port)=>Object.entries({left:[b.l,b.cy],right:[b.r,b.cy],top:[b.cx,b.t],bottom:[b.cx,b.b]})
      .filter(([k])=>!port||k===port).map(([,point])=>point);
    const start=ports(source,fromPort),end=ports(target,toPort);
    const boxes=[source,target,...blocks.map(b=>({l:b.l-pad,r:b.r+pad,t:b.t-pad,b:b.b+pad}))];
    const outward=(b,n,p)=>n.x===b.l&&p.x<n.x||n.x===b.r&&p.x>n.x||n.y===b.t&&p.y<n.y||n.y===b.b&&p.y>n.y;
    const axis=(values,max)=>[...new Set(values.filter(v=>v>=0&&v<=max))].sort((a,b)=>a-b);
    const xs=axis(boxes.flatMap(b=>[b.l,b.r]).concat(source.cx,target.cx,source.l-pad,source.r+pad,target.l-pad,target.r+pad),canvas.w);
    const ys=axis(boxes.flatMap(b=>[b.t,b.b]).concat(source.cy,target.cy,source.t-pad,source.b+pad,target.t-pad,target.b+pad),canvas.h);
    const work=xs.length*ys.length*(boxes.length+prior.length);
    if(work>8000000) return null;
    // Add bypass lanes when the grid budget permits. Prior paths are soft costs.
    if(prior.length){
      const lanes=(coords,dir,max)=>axis(coords.concat(prior.filter(s=>s.dir===dir).flatMap(s=>[s.fixed-pad,s.fixed+pad])),max);
      const xx=lanes(xs,2,canvas.w), yy=lanes(ys,1,canvas.h);
      if(xx.length*yy.length*(boxes.length+prior.length)<=8000000){
        xs.splice(0,xs.length,...xx); ys.splice(0,ys.length,...yy);
      }
    }
    const graph=new Map(),columns=[];
    const link=(a,b,dir)=>{
      if(!a||boxes.some(o=>dir===1 ? a.y>o.t&&a.y<o.b&&a.x<o.r&&b.x>o.l : a.x>o.l&&a.x<o.r&&a.y<o.b&&b.y>o.t))return;
      let cost=b.x-a.x+b.y-a.y;
      const fixed=dir===1?a.y:a.x, lo=dir===1?a.x:a.y, hi=dir===1?b.x:b.y;
      for(const s of prior){
        if(dir===s.dir){
          const overlap=Math.max(0,Math.min(hi,s.hi)-Math.max(lo,s.lo));
          cost+=4*overlap*Math.max(0,1-Math.abs(fixed-s.fixed)/pad);
        } else if(fixed>s.lo && fixed<s.hi && s.fixed>=lo && s.fixed<=hi){
          // Two grid edges can meet exactly at one crossing.
          cost+=pad*(s.fixed===lo || s.fixed===hi ? 10 : 20);
        }
      }
      a.edges.push([b,dir,cost]); b.edges.push([a,dir,cost]);
    };
    for(const y of ys){
      let prev;
      for(const x of xs){
        if(boxes.some(b=>x>b.l&&x<b.r&&y>b.t&&y<b.b))continue;
        const node={x,y,edges:[],best:[]};graph.set(`${x},${y}`,node);
        link(prev,node,1);link(columns[x],node,2);prev=columns[x]=node;
      }
    }
    const queue=[];
    function offer(node,dir,cost,parent){
      if(!node||node.best[dir]<=cost)return;
      node.best[dir]=cost;
      let lo=0,hi=queue.length;
      while(lo<hi){const mid=(lo+hi)>>1;if(queue[mid].cost>=cost)lo=mid+1;else hi=mid;}
      queue.splice(lo,0,{node,dir,cost,parent});
    }
    for(const p of start)offer(graph.get(p.join(',')),0,0,null);
    while(queue.length){
      const state=queue.pop(),{node,dir,cost}=state;
      if(cost!==node.best[dir])continue;
      if(dir && end.some(([x,y])=>node.x===x&&node.y===y) && outward(target,node,state.parent.node)){
        const points=[];let last=-1;
        for(let s=state;s;s=s.parent){if(last!==s.dir)points.push([s.node.x,s.node.y]);last=s.dir;}
        return points.reverse();
      }
      for(const [next,d,len] of node.edges){
        if(!dir&&!outward(source,node,next))continue;
        if(state.parent?.node===next)continue;
        offer(next,d,cost+len+(dir&&dir!==d?pad*2:0),state);
      }
    }
    return null;
  }
  function getCenter(it) { const b = getBox(it); return { x: b.cx, y: b.cy }; }
  function clipToBoundary(it, target) {
    const c = getCenter(it);
    const dx = target.x - c.x, dy = target.y - c.y;
    const len = Math.hypot(dx, dy) || 1;
    const a = it.attrs;
    if (it.type === "circle" || it.type === "dot" || it.type === "star" || (it.type === "op" && !a.rx && !a.ry)) {
      const r = num(a.r, it.type === "op" ? 13 : 7) + num(a.sw, 1.3) * 0.5;
      return { x: c.x + (dx / len) * r, y: c.y + (dy / len) * r };
    }
    if (it.type === "ellipse" || it.type === "op") {
      const rx = num(a.rx, num(a.r, 20)), ry = num(a.ry, num(a.r, 14));
      const t = 1 / Math.hypot(dx / rx, dy / ry);
      return { x: c.x + dx * t, y: c.y + dy * t };
    }
    const hw = num(a.w, 40) / 2, hh = num(a.h, 40) / 2;
    const tx = Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : Infinity;
    const ty = Math.abs(dy) > 1e-6 ? hh / Math.abs(dy) : Infinity;
    const t = Math.min(tx, ty);
    return { x: c.x + dx * t, y: c.y + dy * t };
  }

  // ===== Rich Text & Structured SVG Math Layout =====
  function renderRichSpans(str) {
    let out = "", i = 0;
    while (i < str.length) {
      if (str[i] === "{") {
        const end = str.indexOf("}", i);
        if (end !== -1) {
          const inner = str.slice(i + 1, end), cp = inner.indexOf(":");
          if (cp !== -1) {
            const key = inner.slice(0, cp), val = inner.slice(cp + 1);
            out += key === "u" ? `<tspan text-decoration="underline">${esc(val)}</tspan>`
              : key === "b" ? `<tspan font-weight="700">${esc(val)}</tspan>`
              : `<tspan fill="${esc(key)}">${esc(val)}</tspan>`;
            i = end + 1; continue;
          }
        }
      }
      if (str[i] === "\\" && (str[i + 1] === "$" || str[i + 1] === "{" || str[i + 1] === "}")) { out += esc(str[i + 1]); i += 2; continue; }
      if (str[i] === "$") {
        const end = str.indexOf("$", i + 1);
        if (end !== -1) { out += `<tspan font-style="italic">${esc(str.slice(i + 1, end))}</tspan>`; i = end + 1; continue; }
      }
      out += esc(str[i]); i++;
    }
    return out;
  }

  function readBraced(str, start) {
    if (str[start] !== "{") return null;
    let depth = 0;
    for (let i = start; i < str.length; i++) {
      if (str[i] === "{") depth++;
      else if (str[i] === "}") { depth--; if (depth === 0) return { val: str.slice(start + 1, i), end: i + 1 }; }
    }
    return null;
  }

  // LaTeX command tables for `math`. A single left-to-right pass expands each command by its whole
  // name, so `\times` can never be eaten by `\tau` and `\triangleq` is not `\triangle` + `q`. Sizing
  // and spacing commands are dropped, aliases fold onto the renderer's canonical commands, escaped
  // punctuation keeps its glyph (`\%` → `%`), `\\` between rows becomes a row break, and an unknown
  // command renders as its upright name instead of leaking a literal backslash into the figure.
  const MATH_CMD_SYMBOL = {
    // lowercase Greek
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", theta: "θ",
    vartheta: "ϑ", lambda: "λ", mu: "μ", pi: "π", varpi: "ϖ", rho: "ρ", varrho: "ϱ", sigma: "σ",
    varsigma: "ς", tau: "τ", phi: "φ", varphi: "φ", psi: "ψ", omega: "ω", kappa: "κ", chi: "χ",
    zeta: "ζ", eta: "η", iota: "ι", nu: "ν", xi: "ξ", upsilon: "υ", imath: "ı", jmath: "ȷ",
    // uppercase Greek
    Delta: "Δ", Sigma: "Σ", Omega: "Ω", Phi: "Φ", Gamma: "Γ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ",
    Pi: "Π", Upsilon: "Υ", Psi: "Ψ", Alpha: "Α", Beta: "Β", Epsilon: "Ε", Zeta: "Ζ", Eta: "Η",
    Iota: "Ι", Kappa: "Κ", Mu: "Μ", Nu: "Ν", Rho: "Ρ", Tau: "Τ", Chi: "Χ",
    // relations and operators
    leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", approx: "≈", equiv: "≡",
    propto: "∝", sim: "∼", simeq: "≃", cong: "≅", ll: "≪", gg: "≫", prec: "≺", succ: "≻",
    subseteq: "⊆", subset: "⊂", supseteq: "⊇", supset: "⊃", in: "∈", notin: "∉", ni: "∋",
    mid: "|", parallel: "∥", perp: "⊥", triangleq: "≜", coloneqq: "≔", doteq: "≐",
    models: "⊨", vdash: "⊢", dashv: "⊣", times: "×", div: "÷", pm: "±", mp: "∓", cdot: "·",
    ast: "∗", star: "⋆", circ: "∘", bullet: "•", oplus: "⊕", ominus: "⊖", otimes: "⊗",
    oslash: "⊘", odot: "⊙", cup: "∪", cap: "∩", setminus: "∖", smallsetminus: "∖", uplus: "⊎",
    sqcup: "⊔", sqcap: "⊓", wedge: "∧", vee: "∨", land: "∧", lor: "∨", neg: "¬", lnot: "¬",
    forall: "∀", exists: "∃", nexists: "∄", emptyset: "∅", varnothing: "∅", infty: "∞",
    partial: "∂", nabla: "∇", ell: "ℓ", hbar: "ℏ", Re: "ℜ", Im: "ℑ", aleph: "ℵ", wp: "℘",
    angle: "∠", measuredangle: "∡", triangle: "△", bigtriangleup: "△", bigtriangledown: "▽",
    square: "□", Box: "□", blacksquare: "■", diamond: "◇", Diamond: "◇", lozenge: "◊",
    clubsuit: "♣", diamondsuit: "♢", heartsuit: "♡", spadesuit: "♠", prime: "′", degree: "°",
    top: "⊤", bot: "⊥", dots: "…", ldots: "…", cdots: "⋯", vdots: "⋮", ddots: "⋱",
    therefore: "∴", because: "∵", colon: ":", lvert: "|", rvert: "|", vert: "|", lVert: "‖",
    rVert: "‖", Vert: "‖", langle: "⟨", rangle: "⟩", lfloor: "⌊", rfloor: "⌋", lceil: "⌈",
    rceil: "⌉", lbrace: "{", rbrace: "}", lgroup: "⟮", rgroup: "⟯", ulcorner: "⌜",
    urcorner: "⌝", llcorner: "⌞", lrcorner: "⌟", surd: "√", checkmark: "✓",
    // arrows
    leftarrow: "←", rightarrow: "→", Leftarrow: "⇐", Rightarrow: "⇒", Leftrightarrow: "⇔",
    leftrightarrow: "↔", longleftarrow: "⟵", longrightarrow: "⟶", Longleftarrow: "⟸",
    Longrightarrow: "⟹", Longleftrightarrow: "⟺", mapsto: "↦", longmapsto: "⟼",
    hookrightarrow: "↪", hookleftarrow: "↩", uparrow: "↑", downarrow: "↓", Uparrow: "⇑",
    Downarrow: "⇓", updownarrow: "↕", to: "→", gets: "←", iff: "⇔", implies: "⟹",
    impliedby: "⟸", rightleftharpoons: "⇌", leftharpoonup: "↼", rightharpoonup: "⇀",
    leadsto: "⇝", nearrow: "↗", searrow: "↘", swarrow: "↙", nwarrow: "↖",
    // integrals, big operators and misc
    int: "∫", iint: "∬", iiint: "∭", oint: "∮", bigoplus: "⨁", bigotimes: "⨂", bigodot: "⨀",
    bigvee: "⋁", bigwedge: "⋀", biguplus: "⨄", dagger: "†", ddagger: "‡", wr: "≀", amalg: "⨿",
    flat: "♭", natural: "♮", sharp: "♯", copyright: "©", pounds: "£", euro: "€", micro: "µ",
    ohm: "Ω", S: "§", P: "¶",
  };
  const MATH_CMD_DROP = new Set([
    "left", "right", "middle", "big", "Big", "bigg", "Bigg", "bigl", "bigr", "Bigl", "Bigr",
    "biggl", "biggr", "Biggl", "Biggr", "displaystyle", "textstyle", "scriptstyle",
    "scriptscriptstyle", "limits", "nolimits", "nonumber", "notag", "mathstrut", "strut",
    "allowbreak", "relax", "hfill", "vphantom", "smash", "mathclap",
  ]);
  const MATH_CMD_ALIAS = {
    tfrac: "frac", dfrac: "frac", cfrac: "frac", boldsymbol: "mathbf", bm: "mathbf",
    pmb: "mathbf", textrm: "mathrm", textnormal: "text", textbf: "mathbf", textit: "mathit",
    mbox: "text", operatorname: "operatorname", mathsf: "mathsf", mathtt: "mathtt",
    mathop: "mathrm", substack: "mathrm",
  };
  const MATH_CMD_KEEP = new Set([
    "frac", "sqrt", "text", "mathrm", "mathbf", "mathit", "mathcal", "mathbb", "mathsf",
    "mathtt", "operatorname", "hat", "widehat", "bar", "overline", "tilde", "widetilde",
    "vec", "dot", "ddot", "check", "breve", "underline", "overset", "underset", "stackrel",
    "underbrace", "overbrace", "xrightarrow", "xleftarrow", "xleftrightarrow", "textcolor",
    "begin", "end", "sum", "prod", "bigcup", "bigcap", "coprod",
  ]);
  const MATH_FUNCS = new Set([
    "log", "ln", "lg", "exp", "sin", "cos", "tan", "cot", "sec", "csc", "sinh", "cosh",
    "tanh", "arcsin", "arccos", "arctan", "max", "min", "arg", "argmax", "argmin", "softmax",
    "sigmoid", "det", "lim", "sup", "inf", "Pr", "dim", "mod", "gcd", "deg", "ker", "tr",
    "var", "cov", "rank", "diag", "topk",
  ]);
  function normalizeMathSymbols(expr) {
    let s = String(expr || "");
    // `\\` before a letter is an escaped command (legacy `\\alpha`); anywhere else it is a row break.
    s = s.replace(/\\\\(?=[A-Za-z])/g, "\\").replace(/\\\\/g, "\u0001");
    let out = "";
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch !== "\\") { out += ch; continue; }
      const next = s[i + 1];
      if (next === undefined) { out += " "; continue; }
      if (!/[A-Za-z]/.test(next)) {
        if (next === " " || next === "," || next === ";" || next === ":" || next === ">" || next === "/") { out += " "; i++; continue; }
        if (next === "!" || next === "-") { i++; continue; }
        if (next === "|") { out += "‖"; i++; continue; }
        out += next; i++; continue;
      }
      let j = i + 1;
      while (j < s.length && /[A-Za-z]/.test(s[j])) j++;
      const name = s.slice(i + 1, j);
      if (name === "begin" || name === "end") {
        const m = /^\s*\{([A-Za-z*]+)\}/.exec(s.slice(j));
        if (m) { out += "\\" + name + "{" + m[1] + "}"; i = j + m[0].length - 1; continue; }
        i = j - 1; continue;
      }
      if (s[j] === "*" && (name === "operatorname" || name === "sum" || name === "prod" || name === "lim")) j++;
      if (name === "left" || name === "right" || name === "middle") {
        // `\left.` / `\right.` is an invisible delimiter: drop the dot with the command.
        let k = j;
        while (s[k] === " ") k++;
        if (s[k] === ".") j = k + 1;
        i = j - 1; continue;
      }
      if (name === "quad" || name === "qquad") { out += name === "qquad" ? "  " : " "; i = j - 1; continue; }
      if (name === "hspace" || name === "hspace*" || name === "kern" || name === "mkern" || name === "mskip") {
        const hm = /^\s*\{[^}]*\}/.exec(s.slice(j));
        out += " ";
        i = hm ? j + hm[0].length - 1 : j - 1;
        continue;
      }
      if (MATH_CMD_DROP.has(name)) { i = j - 1; continue; }
      const alias = MATH_CMD_ALIAS[name];
      if (alias) { out += "\\" + alias; i = j - 1; continue; }
      if (MATH_CMD_KEEP.has(name)) { out += "\\" + name; i = j - 1; continue; }
      if (MATH_FUNCS.has(name)) { out += name; i = j - 1; continue; }
      if (Object.prototype.hasOwnProperty.call(MATH_CMD_SYMBOL, name)) { out += MATH_CMD_SYMBOL[name]; i = j - 1; continue; }
      // Unknown command. A name that starts with a known symbol command (neq+i, partial+v)
      // is a typo for that command followed by letters: split off the known prefix so the glyph
      // survives. Anything else renders as its upright name — never as a literal backslash.
      let split = -1;
      for (let k = name.length - 1; k >= 1; k--) {
        if (Object.prototype.hasOwnProperty.call(MATH_CMD_SYMBOL, name.slice(0, k))) { split = k; break; }
      }
      if (split > 0) { out += MATH_CMD_SYMBOL[name.slice(0, split)] + name.slice(split); i = j - 1; continue; }
      out += name; i = j - 1;
    }
    return out;
  }
  // ===== Native PowerPoint equation (OMML) for the LaTeX subset used by `math` =====
  // Produces Office Math Markup so PowerPoint keeps formulas as real editable equations
  // (Insert > Equation) instead of plain text runs. Supports groups, sub/superscripts,
  // \frac, \sqrt, \hat, \sum/\prod, \text, and the symbols handled by normalizeMathSymbols.
  function ommlEsc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function ommlRun(text, o) {
    if (!text) return "";
    const italic = o.italic !== undefined ? o.italic : /^[A-Za-zα-ω]$/.test(text);
    const sty = o.bold ? (italic ? "bi" : "b") : (italic ? "i" : "p");
    const script = o.script ? `<m:scr m:val="${o.script}"/>` : "";
    return `<m:r><m:rPr>${script}<m:sty m:val="${sty}"/></m:rPr><a:rPr lang="en-US" sz="${Math.round(o.sz * 75)}" b="${o.bold ? 1 : 0}" i="${italic ? 1 : 0}"><a:solidFill><a:srgbClr val="${o.color}"/></a:solidFill><a:latin typeface="Cambria Math"/><a:ea typeface="宋体"/><a:cs typeface="Cambria Math"/></a:rPr><m:t xml:space="preserve">${ommlEsc(text)}</m:t></m:r>`;
  }
  function latexToOmml(expr, o = {}) {
    const opt = { sz: o.sz || 13, color: o.color || "111827", bold: !!o.bold };
    const FUNCS = /^(sin|cos|tan|cot|sec|csc|sinh|cosh|tanh|arcsin|arccos|arctan|softmax|sigmoid|exp|log|ln|max|min|argmin|argmax|mean|det|dim|sup|inf|lim|Re|Im)$/;
    const parse = (str) => {
      let i = 0;
      const readArg = () => {
        while (str[i] === " ") i++;
        if (str[i] === "{") {
          let depth = 0, st = i + 1;
          for (let j = i; j < str.length; j++) {
            if (str[j] === "{") depth++;
            else if (str[j] === "}") { depth--; if (depth === 0) { const val = str.slice(st, j); i = j + 1; return val; } }
          }
          const val = str.slice(st); i = str.length; return val;
        }
        const c = str[i] || ""; i++; return c;
      };
      const wrap = (base, sub, sup) => {
        if (sub !== null && sup !== null) return `<m:sSubSup><m:e>${base}</m:e><m:sub>${sub}</m:sub><m:sup>${sup}</m:sup></m:sSubSup>`;
        if (sub !== null) return `<m:sSub><m:e>${base}</m:e><m:sub>${sub}</m:sub></m:sSub>`;
        if (sup !== null) return `<m:sSup><m:e>${base}</m:e><m:sup>${sup}</m:sup></m:sSup>`;
        return base;
      };
      const readScripts = () => {
        let sub = null, sup = null;
        while (str[i] === "_" || str[i] === "^") {
          const k = str[i++], arg = readArg();
          if (k === "_") sub = parse(arg); else sup = parse(arg);
          while (str[i] === " ") i++;
        }
        return [sub, sup];
      };
      let out = "";
      while (i < str.length) {
        const ch = str[i];
        if (ch === " " || ch === "}" || ch === "&" || ch === "\u0001") { i++; continue; }
        let atom = "";
        if (ch === "{") {
          const inner = readArg();
          atom = `<m:d><m:dPr><m:begChr m:val="{"/><m:endChr m:val="}"/></m:dPr><m:e>${parse(inner)}</m:e></m:d>`;
        } else if (ch === "\\") {
          const m = /^\\([A-Za-z]+)/.exec(str.slice(i));
          const cmd = m ? m[1] : "";
          if (cmd === "frac") {
            i += 5; const num = readArg(), den = readArg();
            atom = `<m:f><m:num>${parse(num)}</m:num><m:den>${parse(den)}</m:den></m:f>`;
          } else if (cmd === "sqrt") {
            i += 5; const inner = readArg();
            atom = `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${parse(inner)}</m:e></m:rad>`;
          } else if (cmd === "hat" || cmd === "widehat" || cmd === "bar" || cmd === "overline" || cmd === "tilde" || cmd === "widetilde" || cmd === "vec" || cmd === "dot" || cmd === "ddot" || cmd === "check" || cmd === "breve" || cmd === "underline") {
            i += cmd.length + 1; const inner = readArg();
            const chr = { hat: "\u0302", widehat: "\u0302", bar: "\u0304", overline: "\u0305", tilde: "\u0303", widetilde: "\u0303", vec: "\u20d7", dot: "\u0307", ddot: "\u0308", check: "\u030c", breve: "\u0306", underline: "\u0332" }[cmd];
            atom = `<m:acc><m:accPr><m:chr m:val="${chr}"/></m:accPr><m:e>${parse(inner)}</m:e></m:acc>`;
          } else if (cmd === "text" || cmd === "mathrm" || cmd === "operatorname" || cmd === "mathbf" || cmd === "mathit" || cmd === "mathsf" || cmd === "mathtt") {
            i += cmd.length + 1; const inner = readArg();
            atom = ommlRun(inner, { ...opt, italic: cmd === "mathit", bold: opt.bold || cmd === "mathbf" });
          } else if (cmd === "mathcal" || cmd === "mathscr" || cmd === "mathbb") {
            i += cmd.length + 1; const inner = readArg();
            atom = /^[A-Za-z]+$/.test(inner) ? ommlRun(inner, { ...opt, italic: false, script: cmd === "mathbb" ? "double-struck" : "script" }) : parse(inner);
          } else if (cmd === "overset" || cmd === "underset" || cmd === "stackrel") {
            i += cmd.length + 1;
            const top = readArg(), base = readArg();
            const tag = cmd === "underset" ? "m:limLow" : "m:limUpp";
            atom = `<${tag}><m:e>${parse(base)}</m:e><m:lim>${parse(top)}</m:lim></${tag}>`;
          } else if (cmd === "underbrace" || cmd === "overbrace") {
            i += cmd.length + 1;
            const inner = readArg();
            const [sub, sup] = readScripts();
            const chr = cmd === "underbrace" ? "\u23df" : "\u23de";
            let acc = `<m:groupChr><m:groupChrPr><m:chr m:val="${chr}"/><m:pos m:val="${cmd === "underbrace" ? "bot" : "top"}"/></m:groupChrPr><m:e>${parse(inner)}</m:e></m:groupChr>`;
            if (sub !== null) acc = `<m:limLow><m:e>${acc}</m:e><m:lim>${sub}</m:lim></m:limLow>`;
            if (sup !== null) acc = `<m:limUpp><m:e>${acc}</m:e><m:lim>${sup}</m:lim></m:limUpp>`;
            atom = acc;
          } else if (cmd === "xrightarrow" || cmd === "xleftarrow" || cmd === "xleftrightarrow") {
            i += cmd.length + 1;
            if (str[i] === "[") { const close = str.indexOf("]", i); if (close > 0) i = close + 1; }
            while (str[i] === " ") i++;
            const lab = readArg();
            const arrow = cmd === "xleftarrow" ? "\u27f5" : cmd === "xleftrightarrow" ? "\u27f7" : "\u27f6";
            atom = lab ? `<m:sSup><m:e>${ommlRun(arrow, { ...opt, italic: false })}</m:e><m:sup>${parse(lab)}</m:sup></m:sSup>` : ommlRun(arrow, { ...opt, italic: false });
          } else if (cmd === "textcolor") {
            i += cmd.length + 1;
            readArg();
            atom = parse(readArg());
          } else if (cmd === "begin") {
            i += cmd.length + 1;
            const env = readArg();
            const endTok = "\\end{" + env + "}";
            let e2 = str.indexOf(endTok, i);
            if (e2 < 0) e2 = str.length;
            const body = str.slice(i, e2);
            i = Math.min(str.length, e2 + endTok.length);
            const rows = body.split("\u0001").map((r) => r.replace(/&/g, " ").trim());
            atom = rows.length > 1 ? `<m:eqArr>${rows.map((r) => `<m:e>${parse(r)}</m:e>`).join("")}</m:eqArr>` : parse(rows[0] || "");
          } else if (cmd === "end") {
            i += cmd.length + 1;
            readArg();
            atom = "";
          } else if (cmd === "sum" || cmd === "prod" || cmd === "bigcup" || cmd === "bigcap" || cmd === "coprod") {
            i += cmd.length + 1;
            const [sub, sup] = readScripts();
            const body = parse(str.slice(i)); i = str.length;
            const chrN = { sum: "∑", prod: "∏", bigcup: "⋃", bigcap: "⋂", coprod: "∐" }[cmd];
            atom = `<m:nary><m:naryPr><m:chr m:val="${chrN}"/><m:limLoc m:val="${sub || sup ? "undOvr" : "subSup"}"/><m:subHide m:val="${sub ? 0 : 1}"/><m:supHide m:val="${sup ? 0 : 1}"/></m:naryPr><m:sub>${sub || ""}</m:sub><m:sup>${sup || ""}</m:sup><m:e>${body}</m:e></m:nary>`;
            out += atom;
            continue;
          } else if (m) {
            i += m[0].length;
            atom = ommlRun(cmd, { ...opt, italic: false });
          } else {
            const nxt = str[i + 1] || "";
            i += 2;
            if (/[,;:!> ]/.test(nxt)) { out += ommlRun(" ", { ...opt, italic: false }); continue; }
            atom = ommlRun(nxt, opt);
          }
        } else if (ch === "^" || ch === "_") {
          // leading script with no base: attach to an empty run
          const [sub, sup] = readScripts();
          out += wrap("", sub, sup);
          continue;
        } else {
          let j = i;
          while (j < str.length && !/[\s\\{}^_&]/.test(str[j])) j++;
          if (j === i) j++;
          const chunk = str.slice(i, j); i = j;
          const upright = FUNCS.test(chunk) || !/^[A-Za-zα-ω]+$/.test(chunk);
          atom = ommlRun(chunk, { ...opt, italic: !upright });
        }
        const [sub, sup] = readScripts();
        out += wrap(atom, sub, sup);
      }
      return out;
    };
    return parse(normalizeMathSymbols(expr || ""));
  }

  const SCRIPT_MAP = { A: "𝒜", B: "ℬ", C: "𝒞", D: "𝒟", E: "ℰ", F: "ℱ", G: "𝒢", H: "ℋ", I: "ℐ", J: "𝒥", K: "𝒦", L: "ℒ", M: "ℳ", N: "𝒩", O: "𝒪", P: "𝒫", Q: "𝒬", R: "ℛ", S: "𝒮", T: "𝒯", U: "𝒰", V: "𝒱", W: "𝒲", X: "𝒳", Y: "𝒴", Z: "𝒵", e: "ℯ", g: "ℊ", o: "ℴ" };
  const BLACKBOARD_MAP = { A: "𝔸", B: "𝔹", C: "ℂ", D: "𝔻", E: "𝔼", F: "𝔽", G: "𝔾", H: "ℍ", I: "𝕀", J: "𝕁", K: "𝕂", L: "𝕃", M: "𝕄", N: "ℕ", O: "𝕆", P: "ℙ", Q: "ℚ", R: "ℝ", S: "𝕊", T: "𝕋", U: "𝕌", V: "𝕍", W: "𝕎", X: "𝕏", Y: "𝕐", Z: "ℤ" };
  function layoutMathToken(expr, size, x, y, ink, weight = "400", upright = false, font = MATH_FONT, scr = null) {
    const sc = scr || { scale: 0.64, drop: 0.24, raise: 0.42 };
    expr = normalizeMathSymbols(expr);
    const fwStr = parseWeight(weight, "400");
    const isBold = Number(fwStr) >= 600;
    let cx = x, i = 0, svg = "";
    while (i < expr.length) {
      if (/\s/.test(expr[i])) { cx += size * 0.28; i++; continue; }
      const styleCmd = /^\\(mathcal|mathbb|mathrm|mathbf|mathit|text|operatorname|mathsf|mathtt)\{/.exec(expr.slice(i));
      if (styleCmd) {
        const b = readBraced(expr, i + styleCmd[0].length - 1);
        if (b) {
          const cmd = styleCmd[1];
          if (cmd === "mathcal" || cmd === "mathbb") {
            const map = cmd === "mathcal" ? SCRIPT_MAP : BLACKBOARD_MAP;
            const out = [...b.val].map(ch => map[ch] || ch).join("");
            const bw = measureW(out, size, font, fwStr, "normal");
            svg += `<text x="${cx.toFixed(1)}" y="${y.toFixed(1)}" font-family="${font}" font-weight="${fwStr}" font-style="normal" font-size="${size}" fill="${ink}">${esc(out)}</text>`;
            cx += bw; i = b.end;
          } else if (cmd === "mathit") {
            const bw = measureW(b.val, size, font, fwStr, "italic");
            svg += `<text x="${cx.toFixed(1)}" y="${y.toFixed(1)}" font-family="${font}" font-weight="${fwStr}" font-style="italic" font-size="${size}" fill="${ink}">${esc(b.val)}</text>`;
            cx += bw; i = b.end;
          } else {
            const inner = layoutMathToken(b.val, size, cx, y, ink, cmd === "mathbf" ? "700" : fwStr, true, font, sc);
            svg += inner.svg; cx += inner.w; i = b.end;
          }
          // A styled group may carry its own super/subscript: \mathcal{L}_{g}, \mathbf{x}^{2}
          let styleW = 0;
          while (i < expr.length && (expr[i] === "^" || expr[i] === "_")) {
            const isSup = expr[i] === "^"; i++;
            let arg = "", endIdx = i;
            if (expr[i] === "{") { const sb = readBraced(expr, i); if (sb) { arg = sb.val; endIdx = sb.end; } }
            else if (i < expr.length) { arg = expr[i]; endIdx = i + 1; }
            const sL = layoutMathToken(arg, size * sc.scale, cx + 1, y + (isSup ? -size * sc.raise : size * sc.drop), ink, fwStr, upright, font, sc);
            svg += sL.svg; styleW = Math.max(styleW, sL.w + 1.5); i = endIdx;
          }
          cx += styleW;
          continue;
        }
      }
      // Accents are drawn as strokes over the base glyph: a font's combining mark sits off-centre
      // and scales with the glyph's own metrics, so the hat/bar/tilde/vec never lands where the
      // reference puts it. Strokes centre on the base advance and clear the x-height or cap-height.
      const accentCmd = /^\\(widehat|widetilde|overline|underline|hat|bar|tilde|vec|ddot|dot|check|breve)\{/.exec(expr.slice(i));
      if (accentCmd) {
        const cmd = accentCmd[1];
        const hB = readBraced(expr, i + accentCmd[0].length - 1);
        if (hB) {
          const inner = layoutMathToken(hB.val, size, 0, 0, ink, fwStr, upright, font, sc);
          svg += `<g transform="translate(${cx.toFixed(1)}, ${y.toFixed(1)})">${inner.svg}</g>`;
          const acx = cx + inner.w * 0.5;
          const sw = Math.max(0.9, size * 0.085);
          const tall = /^[A-Z0-9]/.test(hB.val.trim());
          const lift = tall ? 0.95 : 0.72;
          if (cmd === "bar" || cmd === "overline") {
            const bw = Math.max(size * 0.42, inner.w * (cmd === "overline" ? 0.92 : 0.78));
            svg += `<line x1="${(acx - bw / 2).toFixed(1)}" y1="${(y - size * lift).toFixed(1)}" x2="${(acx + bw / 2).toFixed(1)}" y2="${(y - size * lift).toFixed(1)}" stroke="${ink}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`;
          } else if (cmd === "underline") {
            const uw = Math.max(size * 0.42, inner.w * 0.92);
            svg += `<line x1="${(acx - uw / 2).toFixed(1)}" y1="${(y + size * 0.18).toFixed(1)}" x2="${(acx + uw / 2).toFixed(1)}" y2="${(y + size * 0.18).toFixed(1)}" stroke="${ink}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`;
          } else if (cmd === "hat" || cmd === "widehat") {
            const hw = Math.max(size * 0.46, inner.w * (cmd === "widehat" ? 0.92 : 0.62));
            const top = y - size * lift;
            svg += `<path d="M ${(acx - hw / 2).toFixed(1)} ${(top + hw * 0.34).toFixed(1)} L ${acx.toFixed(1)} ${top.toFixed(1)} L ${(acx + hw / 2).toFixed(1)} ${(top + hw * 0.34).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
          } else if (cmd === "tilde" || cmd === "widetilde") {
            const tw = Math.max(size * 0.46, inner.w * (cmd === "widetilde" ? 0.94 : 0.66));
            const ty = y - size * lift;
            svg += `<path d="M ${(acx - tw / 2).toFixed(1)} ${(ty + size * 0.05).toFixed(1)} Q ${(acx - tw / 4).toFixed(1)} ${(ty - size * 0.11).toFixed(1)} ${acx.toFixed(1)} ${ty.toFixed(1)} T ${(acx + tw / 2).toFixed(1)} ${(ty - size * 0.04).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`;
          } else if (cmd === "dot" || cmd === "ddot") {
            const dr = Math.max(0.85, size * 0.075), top = y - size * lift;
            const dots = cmd === "ddot" ? [-size * 0.2, size * 0.2] : [0];
            svg += dots.map((dx) => `<circle cx="${(acx + dx).toFixed(1)}" cy="${top.toFixed(1)}" r="${dr.toFixed(2)}" fill="${ink}"/>`).join("");
          } else if (cmd === "check") {
            const cw = Math.max(size * 0.42, inner.w * 0.62), top = y - size * lift;
            svg += `<path d="M ${(acx - cw / 2).toFixed(1)} ${(top - size * 0.04).toFixed(1)} L ${acx.toFixed(1)} ${(top + size * 0.16).toFixed(1)} L ${(acx + cw / 2).toFixed(1)} ${(top - size * 0.04).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
          } else if (cmd === "breve") {
            const bw2 = Math.max(size * 0.42, inner.w * 0.62), top = y - size * lift;
            svg += `<path d="M ${(acx - bw2 / 2).toFixed(1)} ${(top + size * 0.12).toFixed(1)} Q ${acx.toFixed(1)} ${(top - size * 0.16).toFixed(1)} ${(acx + bw2 / 2).toFixed(1)} ${(top + size * 0.12).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`;
          } else {
            const vw = Math.max(size * 0.5, inner.w * 0.72);
            const vy = y - size * lift;
            svg += `<path d="M ${(acx - vw / 2).toFixed(1)} ${vy.toFixed(1)} L ${(acx + vw / 2).toFixed(1)} ${vy.toFixed(1)} M ${(acx + vw / 2 - size * 0.2).toFixed(1)} ${(vy - size * 0.12).toFixed(1)} L ${(acx + vw / 2).toFixed(1)} ${vy.toFixed(1)} L ${(acx + vw / 2 - size * 0.2).toFixed(1)} ${(vy + size * 0.12).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
          }
          cx += inner.w; i = hB.end;
          let exW = 0;
          while (i < expr.length && (expr[i] === "^" || expr[i] === "_")) {
            const isSup = expr[i] === "^"; i++;
            let arg = "";
            if (expr[i] === "{") { const b = readBraced(expr, i); arg = b ? b.val : ""; i = b ? b.end : i + 1; }
            else { arg = expr[i] || ""; i++; }
            const subL = layoutMathToken(arg, size * sc.scale, 0, 0, ink, fwStr, upright, font, sc);
            svg += `<g transform="translate(${cx.toFixed(1)}, ${(y + (isSup ? -size * sc.raise : size * sc.drop)).toFixed(1)})">${subL.svg}</g>`;
            exW = Math.max(exW, subL.w);
          }
          cx += exW; continue;
        }
      }
      if (expr.startsWith("\\sqrt{", i)) {
        const sB = readBraced(expr, i + 5);
        if (sB) {
          const inL = layoutMathToken(sB.val, size * 0.92, 0, 0, ink, fwStr, upright, font, sc);
          const rw = inL.w + 4;
          svg += `<path d="M ${(cx).toFixed(1)} ${(y - size * 0.25).toFixed(1)} L ${(cx + 3).toFixed(1)} ${(y + size * 0.12).toFixed(1)} L ${(cx + 7).toFixed(1)} ${(y - size * 0.85).toFixed(1)} L ${(cx + 9 + rw).toFixed(1)} ${(y - size * 0.85).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="${isBold ? 1.25 : 0.95}"/>`;
          svg += `<g transform="translate(${(cx + 10).toFixed(1)}, ${y.toFixed(1)})">${inL.svg}</g>`;
          cx += rw + 12; i = sB.end; continue;
        }
      }
      if (expr.startsWith("\\frac{", i)) {
        const nB = readBraced(expr, i + 5);
        const dB = nB ? readBraced(expr, nB.end) : null;
        if (nB && dB) {
          const subSz = size * 0.78;
          const nL = layoutMathToken(nB.val, subSz, 0, 0, ink, fwStr, upright, font, sc);
          const dL = layoutMathToken(dB.val, subSz, 0, 0, ink, fwStr, upright, font, sc);
          const fw = Math.max(nL.w, dL.w) + 6;
          svg += `<g transform="translate(${(cx + (fw - nL.w) / 2).toFixed(1)}, ${(y - size * 0.72).toFixed(1)})">${nL.svg}</g>`;
          svg += `<line x1="${cx.toFixed(1)}" y1="${(y - size * 0.32).toFixed(1)}" x2="${(cx + fw).toFixed(1)}" y2="${(y - size * 0.32).toFixed(1)}" stroke="${ink}" stroke-width="${isBold ? 1.25 : 0.95}"/>`;
          svg += `<g transform="translate(${(cx + (fw - dL.w) / 2).toFixed(1)}, ${(y + size * 0.44).toFixed(1)})">${dL.svg}</g>`;
          cx += fw + 3; i = dB.end; continue;
        }
      }
      // \textcolor{name|#hex}{...}: colour a sub-expression with a named or hex colour.
      const colorCmd = /^\\textcolor\{/.exec(expr.slice(i));
      if (colorCmd) {
        const cB = readBraced(expr, i + 10);
        const vB = cB ? readBraced(expr, cB.end) : null;
        if (cB && vB) {
          const named = { red: "#dc2626", blue: "#2563eb", green: "#15803d", orange: "#ea580c", yellow: "#ca8a04", purple: "#7c3aed", gray: "#475569", grey: "#475569", black: "#111827", white: "#ffffff", teal: "#0f766e", brown: "#92400e", pink: "#db2777", cyan: "#0891b2", magenta: "#c026d3", olive: "#65740f", darkred: "#991b1b", darkblue: "#1e3a8a", darkgreen: "#166534", violet: "#7c3aed", navy: "#1e3a8a" };
          const raw = cB.val.trim();
          const col = /^#[0-9a-fA-F]{3,6}$/.test(raw) ? raw : (named[raw.toLowerCase()] || ink);
          const inner = layoutMathToken(vB.val, size, cx, y, col, fwStr, upright, font, sc);
          svg += inner.svg; cx += inner.w; i = vB.end; continue;
        }
      }
      // \overset{a}{b} / \underset{a}{b} / \stackrel{a}{b}: stack a small label over or under b.
      const stackCmd = /^\\(overset|underset|stackrel)\{/.exec(expr.slice(i));
      if (stackCmd) {
        const tB = readBraced(expr, i + stackCmd[0].length - 1);
        const bB = tB ? readBraced(expr, tB.end) : null;
        if (tB && bB) {
          const bL = layoutMathToken(bB.val, size, 0, 0, ink, fwStr, upright, font, sc);
          const tL = layoutMathToken(tB.val, size * 0.66, 0, 0, ink, fwStr, true, font, sc);
          const w = Math.max(bL.w, tL.w);
          const over = stackCmd[1] !== "underset";
          svg += `<g transform="translate(${(cx + (w - tL.w) / 2).toFixed(1)}, ${(y + (over ? -size * 1.02 : size * 1.05)).toFixed(1)})">${tL.svg}</g>`;
          svg += `<g transform="translate(${(cx + (w - bL.w) / 2).toFixed(1)}, ${y.toFixed(1)})">${bL.svg}</g>`;
          cx += w; i = bB.end; continue;
        }
      }
      // \underbrace{...}_{label} / \overbrace{...}^{label}: brace under/over a group with its label.
      const braceCmd = /^\\(underbrace|overbrace)\{/.exec(expr.slice(i));
      if (braceCmd) {
        const bB = readBraced(expr, i + braceCmd[0].length - 1);
        if (bB) {
          const inner = layoutMathToken(bB.val, size, 0, 0, ink, fwStr, upright, font, sc);
          const w = Math.max(inner.w, size * 0.9);
          const over = braceCmd[1] === "overbrace";
          const by = over ? y - size * 1.02 : y + size * 0.42;
          const d = size * 0.28, r = Math.min(size * 0.3, w / 4);
          const x0 = cx, x1 = cx + w, xm = cx + w / 2, dir = over ? -1 : 1;
          svg += `<g transform="translate(${(cx + (w - inner.w) / 2).toFixed(1)}, ${y.toFixed(1)})">${inner.svg}</g>`;
          svg += `<path d="M ${x0.toFixed(1)} ${by.toFixed(1)} Q ${x0.toFixed(1)} ${(by + dir * d).toFixed(1)} ${(x0 + r).toFixed(1)} ${(by + dir * d).toFixed(1)} L ${(xm - r).toFixed(1)} ${(by + dir * d).toFixed(1)} Q ${xm.toFixed(1)} ${(by + dir * d).toFixed(1)} ${xm.toFixed(1)} ${(by + dir * 2 * d).toFixed(1)} Q ${xm.toFixed(1)} ${(by + dir * d).toFixed(1)} ${(xm + r).toFixed(1)} ${(by + dir * d).toFixed(1)} L ${(x1 - r).toFixed(1)} ${(by + dir * d).toFixed(1)} Q ${x1.toFixed(1)} ${(by + dir * d).toFixed(1)} ${x1.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="${ink}" stroke-width="${Math.max(0.9, size * 0.075).toFixed(2)}" stroke-linecap="round"/>`;
          cx += w; i = bB.end;
          while (i < expr.length && (expr[i] === "^" || expr[i] === "_")) {
            const isSup = expr[i] === "^"; i++;
            let arg = "", endIdx = i;
            if (expr[i] === "{") { const sb = readBraced(expr, i); if (sb) { arg = sb.val; endIdx = sb.end; } }
            else if (i < expr.length) { arg = expr[i]; endIdx = i + 1; }
            const lL = layoutMathToken(arg, size * 0.68, 0, 0, ink, fwStr, upright, font, sc);
            const ly = isSup ? by - size * 0.78 : by + size * 0.98;
            svg += `<g transform="translate(${(cx - w / 2 - lL.w / 2).toFixed(1)}, ${ly.toFixed(1)})">${lL.svg}</g>`;
            i = endIdx;
          }
          continue;
        }
      }
      // \xrightarrow{label} / \xleftarrow{label}: an arrow with its label set above the shaft.
      const xarrowCmd = /^\\(xrightarrow|xleftarrow|xleftrightarrow)\s*(\[[^\]]*\])?\s*\{/.exec(expr.slice(i));
      if (xarrowCmd) {
        const bB = readBraced(expr, i + xarrowCmd[0].length - 1);
        if (bB) {
          const lab = bB.val ? layoutMathToken(bB.val, size * 0.62, 0, 0, ink, fwStr, upright, font, sc) : null;
          const aw = Math.max(size * 1.6, lab ? lab.w + size * 0.6 : 0);
          const ay = y - size * 0.26, x0 = cx + 2, x1 = cx + aw - 2;
          const swA = Math.max(1, size * 0.07), hs = Math.max(3.5, size * 0.26);
          const left = xarrowCmd[1] === "xleftarrow", both = xarrowCmd[1] === "xleftrightarrow";
          svg += `<line x1="${x0.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="${ink}" stroke-width="${swA.toFixed(2)}"/>`;
          if (!left) svg += `<path d="M ${x1.toFixed(1)} ${ay.toFixed(1)} L ${(x1 - hs).toFixed(1)} ${(ay - hs * 0.62).toFixed(1)} L ${(x1 - hs).toFixed(1)} ${(ay + hs * 0.62).toFixed(1)} Z" fill="${ink}"/>`;
          if (left || both) svg += `<path d="M ${x0.toFixed(1)} ${ay.toFixed(1)} L ${(x0 + hs).toFixed(1)} ${(ay - hs * 0.62).toFixed(1)} L ${(x0 + hs).toFixed(1)} ${(ay + hs * 0.62).toFixed(1)} Z" fill="${ink}"/>`;
          if (lab) svg += `<g transform="translate(${(cx + (aw - lab.w) / 2).toFixed(1)}, ${(ay - size * 0.62).toFixed(1)})">${lab.svg}</g>`;
          cx += aw + 3; i = bB.end; continue;
        }
      }
      // \begin{aligned} / \begin{cases} / \begin{pmatrix} … \end{…}: row-broken environments.
      const beginCmd = /^\\begin\{([A-Za-z*]+)\}/.exec(expr.slice(i));
      if (beginCmd) {
        const env = beginCmd[1];
        const endTok = "\\end{" + env + "}";
        const endIdx = expr.indexOf(endTok, i + beginCmd[0].length);
        const body = endIdx >= 0 ? expr.slice(i + beginCmd[0].length, endIdx) : expr.slice(i + beginCmd[0].length);
        const rows = body.split("\u0001").map((r) => r.replace(/^\s+|\s+$/g, ""));
        const isCases = /cases|dcases/.test(env), isMatrix = /matrix/.test(env);
        const cells = rows.map((r) => r.split("&").map((c) => c.trim()));
        const nCols = Math.max(1, ...cells.map((c) => c.length));
        const cellSize = rows.length > 1 ? size * 0.94 : size;
        const laid = cells.map((cols) => cols.map((c) => layoutMathToken(c, cellSize, 0, 0, ink, fwStr, upright, font, sc)));
        const colW = new Array(nCols).fill(0);
        laid.forEach((cols) => cols.forEach((L, ci) => { colW[ci] = Math.max(colW[ci], L.w); }));
        const colGap = size * (isCases ? 1.0 : 0.75);
        const rowGap = size * 1.42;
        const fenceW = isCases ? size * 0.62 : (isMatrix && /[pbvB]matrix/.test(env) ? size * 0.5 : 0);
        const bodyW = colW.reduce((acc, w2) => acc + w2, 0) + colGap * (nCols - 1);
        const totalW = fenceW + bodyW;
        const y0 = rows.length > 1 ? y - (rows.length - 1) * rowGap * 0.5 : y;
        if (isCases) {
          const top = y0 - cellSize * 0.95, bot = y0 + (rows.length - 1) * rowGap + cellSize * 0.28, mid = (top + bot) / 2;
          const fx = cx + size * 0.18, fw2 = size * 0.26;
          svg += `<path d="M ${(fx + fw2).toFixed(1)} ${top.toFixed(1)} Q ${fx.toFixed(1)} ${top.toFixed(1)} ${fx.toFixed(1)} ${(top + (mid - top) * 0.5).toFixed(1)} L ${fx.toFixed(1)} ${(mid - size * 0.14).toFixed(1)} Q ${fx.toFixed(1)} ${mid.toFixed(1)} ${(fx - size * 0.12).toFixed(1)} ${mid.toFixed(1)} Q ${fx.toFixed(1)} ${mid.toFixed(1)} ${fx.toFixed(1)} ${(mid + size * 0.14).toFixed(1)} L ${fx.toFixed(1)} ${(bot - (bot - mid) * 0.5).toFixed(1)} Q ${fx.toFixed(1)} ${bot.toFixed(1)} ${(fx + fw2).toFixed(1)} ${bot.toFixed(1)}" fill="none" stroke="${ink}" stroke-width="${Math.max(0.9, size * 0.075).toFixed(2)}" stroke-linecap="round"/>`;
        } else if (isMatrix && /[pbvB]matrix/.test(env)) {
          const open = /pmatrix/.test(env) ? "(" : /bmatrix/.test(env) ? "[" : /Bmatrix/.test(env) ? "{" : "|";
          const close = /pmatrix/.test(env) ? ")" : /bmatrix/.test(env) ? "]" : /Bmatrix/.test(env) ? "}" : "|";
          const top = y0 - cellSize * 0.95, bot = y0 + (rows.length - 1) * rowGap + cellSize * 0.3;
          const fsz = Math.max(cellSize * 1.1, (bot - top) * 0.95);
          svg += `<text x="${(cx + size * 0.05).toFixed(1)}" y="${(y0 + (rows.length - 1) * rowGap * 0.5 + cellSize * 0.3).toFixed(1)}" font-family="${font}" font-weight="${fwStr}" font-size="${fsz.toFixed(1)}" fill="${ink}">${esc(open)}</text>`;
          svg += `<text x="${(cx + totalW - size * 0.32).toFixed(1)}" y="${(y0 + (rows.length - 1) * rowGap * 0.5 + cellSize * 0.3).toFixed(1)}" font-family="${font}" font-weight="${fwStr}" font-size="${fsz.toFixed(1)}" fill="${ink}">${esc(close)}</text>`;
        }
        laid.forEach((cols, ri) => {
          const ry = y0 + ri * rowGap;
          let xcur = cx + fenceW;
          let colOff = 0;
          cols.forEach((L, ci) => {
            const cw = colW[ci];
            const align = isCases || isMatrix ? "left" : (ci % 2 === 0 ? "right" : "left");
            const dx = align === "right" ? cw - L.w : align === "center" ? (cw - L.w) / 2 : 0;
            svg += `<g transform="translate(${(xcur + colOff + dx).toFixed(1)}, ${ry.toFixed(1)})">${L.svg}</g>`;
            colOff += cw + colGap;
          });
        });
        cx += totalW; i = endIdx >= 0 ? endIdx + endTok.length : expr.length; continue;
      }
      // Big operators: \sum, \prod, \bigcup, \bigcap, \coprod — limits above/below when scripted.
      const bigOpM = /^\\(sum|prod|bigcup|bigcap|coprod)(?![A-Za-z])/.exec(expr.slice(i));
      if (bigOpM) {
        const opGlyph = { sum: "∑", prod: "∏", bigcup: "⋃", bigcap: "⋂", coprod: "∐" }[bigOpM[1]];
        let k = i + bigOpM[0].length, sub = null, sup = null;
        const readLim = () => {
          while (expr[k] === " ") k++;
          if (expr[k] === "{") { const b = readBraced(expr, k); if (b) { k = b.end; return b.val; } }
          if (k < expr.length && expr[k] !== "\\" && !/[{}^_]/.test(expr[k])) { const ch = expr[k]; k++; return ch; }
          return "";
        };
        while (expr[k] === "_" || expr[k] === "^") {
          const which = expr[k]; k++;
          const arg = readLim();
          if (which === "_") sub = arg; else sup = arg;
        }
        if (sub !== null || sup !== null) {
          const subSz = size * 0.62;
          const subL = sub !== null ? layoutMathToken(sub, subSz, 0, 0, ink, fwStr, upright, font, sc) : null;
          const supL = sup !== null ? layoutMathToken(sup, subSz, 0, 0, ink, fwStr, upright, font, sc) : null;
          const gw = measureW(opGlyph, size * 1.48, font, fwStr);
          const bw = Math.max(gw, subL ? subL.w : 0, supL ? supL.w : 0);
          svg += `<text x="${(cx + bw / 2).toFixed(1)}" y="${(y + size * 0.14).toFixed(1)}" text-anchor="middle" font-family="${font}" font-weight="${fwStr}" font-size="${(size * 1.48).toFixed(1)}" fill="${ink}">${opGlyph}</text>`;
          if (subL) svg += `<g transform="translate(${(cx + (bw - subL.w) / 2).toFixed(1)}, ${(y + size * 0.92).toFixed(1)})">${subL.svg}</g>`;
          if (supL) svg += `<g transform="translate(${(cx + (bw - supL.w) / 2).toFixed(1)}, ${(y - size * 1.05).toFixed(1)})">${supL.svg}</g>`;
          cx += bw + 4; i = k; continue;
        }
        const gw = measureW(opGlyph, size * 1.2, font, fwStr);
        svg += `<text x="${cx.toFixed(1)}" y="${(y + size * 0.06).toFixed(1)}" font-family="${font}" font-weight="${fwStr}" font-size="${(size * 1.2).toFixed(1)}" fill="${ink}">${opGlyph}</text>`;
        cx += gw + 1; i = k; continue;
      }
      if (expr[i] === "\u0001") { i++; continue; }
      if (expr[i] === "{" || expr[i] === "}") {
        const bw = measureW(expr[i], size, font, fwStr);
        svg += `<text x="${cx.toFixed(1)}" y="${y.toFixed(1)}" font-family="${font}" font-weight="${fwStr}" font-size="${size}" fill="${ink}">${esc(expr[i])}</text>`;
        cx += bw; i++;
        // A braced group may carry its own super/subscript: {X}^{L}_{l=1}
        let grpW = 0;
        while (i < expr.length && (expr[i] === "^" || expr[i] === "_")) {
          const isSup = expr[i] === "^";
          i++;
          let arg = "", endIdx = i;
          if (expr[i] === "{") {
            const b = readBraced(expr, i);
            if (b) { arg = b.val; endIdx = b.end; }
          } else if (i < expr.length) {
            arg = expr[i]; endIdx = i + 1;
          }
          const sL = layoutMathToken(arg, size * sc.scale, cx + 1, y + (isSup ? -size * sc.raise : size * sc.drop), ink, fwStr, upright, font, sc);
          svg += sL.svg; grpW = Math.max(grpW, sL.w + 1.5); i = endIdx;
        }
        cx += grpW;
        continue;
      }
      // A backslash that survived every branch above is an unhandled command: render its name
      // upright instead of letting a literal backslash through into the figure.
      if (expr[i] === "\\") {
        const fb = /^\\([A-Za-z]+)\*?/.exec(expr.slice(i));
        if (fb) {
          const bwF = measureW(fb[1], size, font, fwStr, "normal");
          svg += `<text x="${cx.toFixed(1)}" y="${y.toFixed(1)}" font-family="${font}" font-weight="${fwStr}" font-style="normal" font-size="${size}" fill="${ink}">${esc(fb[1])}</text>`;
          cx += bwF; i += fb[0].length; continue;
        }
        i++; continue;
      }
      // Read base symbol run up to whitespace, brace, backslash, ^, or _
      let j = i;
      while (j < expr.length && !/[\s\\{}^_]/.test(expr[j])) j++;
      if (j === i) { j++; }
      const baseRaw = expr.slice(i, j);
      // A hyphen in math is a minus sign; the ASCII hyphen is a text glyph and reads too short.
      const base = upright ? baseRaw : baseRaw.replace(/-/g, "−");
      const isVar = !upright && (/^[A-Za-z]$/.test(base) || (/^[A-Za-z]+$/.test(base) && base.length <= 2));
      const fStyle = isVar ? "italic" : "normal";
      const bw = measureW(base, size, font, fwStr, fStyle);
      svg += `<text x="${cx.toFixed(1)}" y="${y.toFixed(1)}" font-family="${font}" font-weight="${fwStr}" font-style="${fStyle}" font-size="${size}" fill="${ink}">${esc(base)}</text>`;
      cx += bw; i = j;
      let extraW = 0;
      while (i < expr.length && (expr[i] === "^" || expr[i] === "_")) {
        const isSup = expr[i] === "^";
        i++;
        let arg = "", endIdx = i;
        if (expr[i] === "{") {
          const b = readBraced(expr, i);
          if (b) { arg = b.val; endIdx = b.end; }
        } else if (i < expr.length) {
          arg = expr[i]; endIdx = i + 1;
        }
        const sL = layoutMathToken(arg, size * sc.scale, cx + 1, y + (isSup ? -size * sc.raise : size * sc.drop), ink, fwStr, upright, font, sc);
        svg += sL.svg; extraW = Math.max(extraW, sL.w + 1.5); i = endIdx;
      }
      cx += extraW;
    }
    return { svg, w: cx - x };
  }

  // ===== Geometry & Print Readability Linter =====
  function runLint(doc, theme) {
    const warns = [];
    const { canvas, items, edges, byId } = doc;
    // Out-of-canvas check
    items.forEach(it => {
      if (it.type === "text" || it.type === "math") {
        const px = num(it.attrs.x), py = num(it.attrs.y);
        if (px < 0 || px > canvas.w || py < 0 || py > canvas.h) warns.push(`越界: ${it.type} (${px},${py})`);
        // Print readability check at single-column 240pt scale (~0.21..0.3 scale for wide figs)
        const sz = num(it.attrs.size, 12.5);
        const ptDouble = sz * (504 / canvas.w);
        const plain = String(it.attrs.text || it.attrs.expr || "").replace(/\{(?:#[0-9a-fA-F]{3,6}|u|b):([^}]*)\}/g, "$1");
        if (canvas.profile !== 'screen' && ptDouble < 5.0) warns.push(`字号偏小: "${plain.slice(0,12)}" 双栏仅 ${ptDouble.toFixed(1)}pt`);
        // A label that runs past the canvas edge is clipped in the export, not just crowded.
        if (it.type === "text" && plain) {
          const rawFont = String(it.attrs.font || "").trim();
          const fkw = (f) => f === "times" || f === "serif" ? FONT_SERIF : f === "sans" || f === "arial" ? FONT_SANS : f === "math" ? MATH_FONT : null;
          const ff = fkw(rawFont.toLowerCase()) || rawFont || fkw(String(canvas.font || "").toLowerCase()) || String(canvas.font || "") || FONT_SANS;
          const wt = parseWeight(it.attrs.weight, "400");
          const lines = plain.split(/\\n|\n/);
          const wMax = Math.max(...lines.map(l => measureW(l, sz, ff, wt, /^(1|true|yes)$/i.test(String(it.attrs.italic ?? "")) ? "italic" : "normal")));
          const sx = it.attrs.scale_x !== undefined ? num(it.attrs.scale_x, 1) : 1;
          const left = it.attrs.align === "middle" ? px - wMax * sx / 2 : it.attrs.align === "end" ? px - wMax * sx : px;
          if (left + wMax * sx > canvas.w + 1.5 || left < -1.5) warns.push(`越界: text "${plain.slice(0,12)}" 超出画布 (${left.toFixed(0)}..${(left + wMax * sx).toFixed(0)})`);
        }
      }
    });
    // Duplicate ID check & missing dataset reference check
    const seenIds = new Set();
    items.forEach(it => {
      if (it.id) {
        if (seenIds.has(it.id)) warns.push(`重复 ID: ${it.id}`);
        seenIds.add(it.id);
      }
      if (it.type === "scatter" && it.attrs.data && !String(it.attrs.data).trim().startsWith("[") && !_datasets[it.attrs.data]) {
        warns.push(`未找到数据集: ${it.attrs.data}`);
      }
      if (it.type === "icon") {
        const nm = String(it.attrs.kind || it.attrs.name || "cpu").toLowerCase();
        if (!ICONS[nm] && !["db", "gpu", "server", "lock", "clock", "chart"].includes(nm)) warns.push(`未知 icon kind: ${nm}（已回退为 cpu）`);
      }
    });
    // Missing edge references
    edges.forEach(e => {
      if (!byId.has(e.from) || !byId.has(e.to)) warns.push(`悬空连线: ${e.from} -> ${e.to}`);
    });
    // Check dot-to-dot collisions
    const dots = items.filter(i => i.type === "dot");
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const d = Math.hypot(num(dots[i].attrs.cx) - num(dots[j].attrs.cx), num(dots[i].attrs.cy) - num(dots[j].attrs.cy));
        if (d < num(dots[i].attrs.r, 7) + num(dots[j].attrs.r, 7) - 1) {
          warns.push(`节点重叠: (${dots[i].attrs.cx},${dots[i].attrs.cy}) 与 (${dots[j].attrs.cx},${dots[j].attrs.cy})`);
        }
      }
    }
    // Label-to-label bounding-box collision detection (text & math)
    const boxes = [];
    items.forEach(it => {
      if (it.type !== "text" && it.type !== "math") return;
      const a = it.attrs, sz = num(a.size, 12.5);
      const raw = String(it.type === "math" ? a.expr : a.text || "").split(/\\n|\n/)[0];
      // Measure the text a reader sees: inline colour markup ({#hex:...}) and $...$ delimiters are
      // not glyphs, and counting them made every coloured label look far wider than it renders.
      const vis = it.type === "math" ? raw.replace(/\[a-zA-Z]+|[{}^_]/g, "") : raw.replace(/\{#([^:}]+):([^}]*)\}/g, "$2").replace(/\$([^$]*)\$/g, "$1");
      const family = /sans|arial/i.test(a.font || "") ? FONT_SANS : MATH_FONT;
      const tw = Math.max(12, it.type === "math" ? vis.length * sz * 0.38 : measureW(vis, sz, family, parseWeight(a.weight, "400")));
      const ax = a.align === "middle" ? num(a.x) - tw / 2 : a.align === "end" ? num(a.x) - tw : num(a.x);
      const ay = num(a.y) - sz * 0.8;
      boxes.push({ lbl: `L${it.line} ${vis.slice(0,14)}`, x1: ax, y1: ay, x2: ax + tw, y2: ay + sz * 0.95 });
    });
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const A = boxes[i], B = boxes[j];
        const ox = Math.min(A.x2, B.x2) - Math.max(A.x1, B.x1);
        const oy = Math.min(A.y2, B.y2) - Math.max(A.y1, B.y1);
        if (ox > 8 && oy > 5) warns.push(`文字可能重叠: "${A.lbl}" 与 "${B.lbl}"`);
      }
    }
    if (theme) warns.push(...contrastLint(doc, theme));
    return warns;
  }

  // Contrast lint: every text run must reach the WCAG ratio for its size against the fill it
  // actually lands on — the topmost solid shape behind it in paint order, else the canvas.
  function contrastLint(doc, theme) {
    const warns = [];
    const canvasBg = parseColor(resolveColor(doc.canvas.bg, theme, theme.bg));
    if (!canvasBg) return warns;
    const layerRank = (a) => (a.layer === "back" ? 0 : a.layer === "front" ? 2 : 1);
    const shapeBox = (it) => {
      const a = it.attrs || {}, t = it.type;
      if (t === "circle" || t === "dot" || t === "star") { const r = num(a.r, 0); return [num(a.cx) - r, num(a.cy) - r, num(a.cx) + r, num(a.cy) + r]; }
      if (t === "ellipse" || t === "op") { const rx = num(a.rx, 0), ry = num(a.ry, 0); return [num(a.cx) - rx, num(a.cy) - ry, num(a.cx) + rx, num(a.cy) + ry]; }
      if (t === "poly") {
        const pts = String(a.pts || "").trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite));
        if (pts.length < 3) return null;
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      }
      if (t === "vec") { const n = num(a.n, 1), cw = num(a.cw, 12), ch = num(a.ch, 12); return [num(a.x), num(a.y), num(a.x) + ((a.dir || "h") === "h" ? n * cw : cw), num(a.y) + ((a.dir || "h") === "h" ? ch : n * ch)]; }
      if (t === "illustration") { const s = num(a.size, num(a.w, num(a.h, 96))); return [num(a.x), num(a.y), num(a.x) + num(a.w, s), num(a.y) + num(a.h, s)]; }
      if (t === "vec_col") { const r = num(a.r, 5), gap = num(a.gap, 14), n = num(a.n, 1); return [num(a.x) - r, num(a.y) - r, num(a.x) + r, num(a.y) + (n - 1) * gap + r]; }
      if (a.x !== undefined && a.y !== undefined && a.w !== undefined && a.h !== undefined) { const x = num(a.x), y = num(a.y); return [x, y, x + num(a.w), y + num(a.h)]; }
      return null;
    };
    const shapes = [], texts = [];
    doc.items.forEach((it, idx) => {
      const a = it.attrs || {};
      if (a.hidden === "1") return;
      if (it.type === "text" || it.type === "math") { texts.push({ it, a }); return; }
      if (it.type === "path" || it.type === "brace" || it.type === "line") return;
      const fillAttr = it.type === "rsi_atom" ? (a.fill ?? a.color) : it.type === "icon" ? a.color : a.fill;
      if (fillAttr === undefined || fillAttr === null || fillAttr === "") return;
      const fill = parseColor(resolveColor(fillAttr, theme, null));
      if (!fill) return;
      const box = shapeBox(it);
      if (box) shapes.push({ box, fill, alpha: num(a.opacity, 1), rank: layerRank(a), idx });
    });
    shapes.sort((p, q) => p.rank - q.rank || p.idx - q.idx);
    const contains = (s, b) => s[0] <= b[0] + 0.5 && s[1] <= b[1] + 0.5 && s[2] >= b[2] - 0.5 && s[3] >= b[3] - 0.5;
    const inside = (s, x, y) => x >= s[0] && x <= s[2] && y >= s[1] && y <= s[3];
    for (const { it, a } of texts) {
      const size = num(a.size, it.type === "math" ? 13 : 12.5);
      const weight = parseWeight(a.weight, "400");
      const required = requiredContrast(size, weight);
      const raw = String(it.type === "math" ? a.expr ?? "" : a.text ?? "");
      const plain = raw.replace(/\{#([^:}]+):([^}]*)\}/g, "$2").replace(/\$([^$]*)\$/g, "$1");
      const lines = plain.split(/\\n|\n/);
      const family = /sans|arial/i.test(a.font || "") ? FONT_SANS : MATH_FONT;
      const tw = Math.max(1, ...lines.map(l => measureW(l, size, family, weight)));
      const x = num(a.x), y = num(a.y);
      const left = a.align === "middle" ? x - tw / 2 : a.align === "end" ? x - tw : x;
      const box = [left, y - size, left + tw, y + (lines.length - 1) * size * 1.15 + size * 0.25];
      const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
      let behind = null;
      for (const s of shapes) if (contains(s.box, box) || inside(s.box, cx, cy)) behind = s;
      const bg = behind ? blend({ ...behind.fill, a: (behind.fill.a ?? 1) * behind.alpha }, canvasBg) : canvasBg;
      const inks = [resolveColor(a.color, theme, theme.ink)];
      const re = /\{#([^:}]+):([^}]*)\}/g; let m;
      while ((m = re.exec(raw))) inks.push(m[1].startsWith("#") || /^rgb/i.test(m[1]) ? m[1] : "#" + m[1]);
      for (const ink of inks) {
        const fg = parseColor(ink);
        if (!fg) continue;
        const ratio = contrastRatio(fg, bg);
        if (ratio < required - 1e-9) {
          warns.push(`对比度不足: "${plain.slice(0, 16)}" ${toHex(fg)} on ${toHex(bg)} ${ratio.toFixed(2)}:1 < ${required}:1`);
          break;
        }
      }
    }
    return warns;
  }

  // ===== Colormap Helper for Heatmaps =====
  function cmap(t, name = "viridis") {
    t = Math.max(0, Math.min(1, t));
    if (name === "viridis") {
      const r = Math.round(68 + 185 * Math.pow(t, 1.3));
      const g = Math.round(1 + 210 * t);
      const b = Math.round(84 + 120 * Math.sin(t * Math.PI * 0.85));
      return `rgb(${r},${g},${b})`;
    }
    const r = Math.round(255 * Math.min(1, t * 1.4));
    const g = Math.round(255 * Math.pow(t, 1.6));
    const b = Math.round(255 * (1 - t * 0.8));
    return `rgb(${r},${g},${b})`;
  }

  // ===== SVG Compiler (Named Groups + Layers + Themes) =====
  const DETAIL_RANK = { low: 1, medium: 2, high: 3, ultra: 4 };
  function passesDetail(attrs, activeRank) {
    if (!attrs || !attrs.detail) return true;
    const req = DETAIL_RANK[String(attrs.detail).toLowerCase()] || 1;
    return req <= activeRank;
  }

  function canvasValid(c) { return Number.isFinite(c.w) && Number.isFinite(c.h) && c.w > 0 && c.h > 0 && c.w <= 20000 && c.h <= 20000; }
  function compile(code, opts = {}) {
    const themeName = (typeof opts.theme === "string" ? opts.theme : null) || "original";
    const themeBase = opts.ink && opts.bg ? opts : (THEMES[themeName] || THEMES.original);
    const showGrid = Boolean(opts.grid);
    const doc = parseDSL(code);
    // Style tokens: STYLE_TOKENS defaults < profile < document `tokens` < compile opts.tokens.
    // Generated figures (canvas figure=method|data) default to the topconf profile; replication
    // canvases keep the legacy defaults. `tokens profile=legacy` opts out.
    const docTokens = doc.canvas.tokens || {};
    const profileName = String(docTokens.profile || (opts.tokens && opts.tokens.profile) || opts.profile || (doc.canvas.figure ? "topconf" : "")).toLowerCase();
    const tokens = { ...STYLE_TOKENS, ...(STYLE_PROFILES[profileName] || {}), ...docTokens, ...(opts.tokens || {}) };
    delete tokens.profile;
    const tok = (k, d) => (tokens[k] !== undefined && tokens[k] !== "" ? tokens[k] : d);
    const theme = { ...themeBase };
    for (const k of THEME_KEYS) if (tokens[k] !== undefined && tokens[k] !== "") theme[k] = tokens[k];
    const tokColor = (k, d) => resolveColor(tok(k, d), theme, theme.ink);
    const detailName = String(opts.detail || doc.canvas.detail || "medium").toLowerCase();
    const activeDetailRank = DETAIL_RANK[detailName] || 2;
    solveConstraints(doc);
    // Relative anchors resolve after the parse-time snap pass; snap text/math anchors again so
    // labels placed from another box's edge still land on the grid.
    if (doc.canvas.snap) {
      const g = doc.canvas.snap;
      for (const it of doc.items) {
        if (it.type !== "text" && it.type !== "math") continue;
        if (/^(0|false|no|off)$/i.test(String(it.attrs.snap ?? "").trim())) continue;
        for (const k of ["x", "y"]) {
          const v = it.attrs[k];
          if (v !== undefined && Number.isFinite(Number(v))) it.attrs[k] = String(Math.round(Number(v) / g) * g);
        }
      }
    }
    const preflightWarnings = runLint(doc, theme);
    if (!(canvasValid(doc.canvas))) doc.errors.push("Invalid canvas dimensions (must be positive and <= 20000)");
    doc.items = doc.items.filter(it => it.attrs.hidden!=='1' && passesDetail(it.attrs, activeDetailRank));
    const visibleIds = new Set(doc.items.filter(it => it.id).map(it => it.id));
    doc.edges = doc.edges.filter(e => e.attrs.hidden!=='1' && passesDetail(e.attrs, activeDetailRank) && visibleIds.has(e.from) && visibleIds.has(e.to));
    doc.byId = new Map(doc.items.filter(it => it.id).map(it => [it.id, it]));
    const { canvas, items, edges, byId, errors } = doc;
    const bg = resolveColor(canvas.bg, theme, theme.bg);
    const canvasFontRaw = String(canvas.font || "").trim();
    const canvasFont = canvasFontRaw.toLowerCase();
    const fontKeyword = (f) => f === "times" || f === "serif" ? FONT_SERIF : f === "sans" || f === "arial" ? FONT_SANS : f === "math" ? MATH_FONT : null;
    const textFont = (a) => {
      // A known keyword maps to the declared faces; any other value is a literal font-family
      // (e.g. font="Comic Sans MS"), so a replica can match a reference's non-Arial/Times face.
      const raw = String(a.font || "").trim();
      const kw = fontKeyword(raw.toLowerCase());
      if (kw) return kw;
      if (raw) return raw;
      const ckw = fontKeyword(canvasFont);
      if (ckw) return ckw;
      if (canvasFontRaw) return canvasFontRaw;
      return fontKeyword(String(tok("text.font", "math")).toLowerCase()) || MATH_FONT;
    };
    // line/path label=: small label at the arrow midpoint (white halo or label_bg= pill).
    const arrowLabelSvg = (a, mx, my, dx, dy) => {
      if (!a.label) return "";
      const lsz = num(a.label_size, 10.5), lcol = resolveColor(a.label_color, theme, "#111827");
      const ff = textFont(a), lwt = parseWeight(a.weight, "600");
      const txt = String(a.label);
      const tw = measureW(txt, lsz, ff, lwt);
      const off = num(a.label_offset, 10);
      const pos = String(a.label_pos || "auto").toLowerCase();
      const side = pos === "auto" ? (Math.abs(dx) >= Math.abs(dy) ? "above" : "right") : pos;
      let lx, ly, anchor;
      if (side === "below") { lx = mx; ly = my + off + lsz * 0.8; anchor = "middle"; }
      else if (side === "left") { lx = mx - off; ly = my + lsz * 0.35; anchor = "end"; }
      else if (side === "right") { lx = mx + off; ly = my + lsz * 0.35; anchor = "start"; }
      else { lx = mx; ly = my - off; anchor = "middle"; }
      const left = anchor === "middle" ? lx - tw / 2 : anchor === "end" ? lx - tw : lx;
      const top = ly - lsz * 0.82;
      let out = "";
      if (a.label_bg && String(a.label_bg).toLowerCase() !== "none") {
        const bgc = resolveColor(a.label_bg, theme, "#ffffff");
        const bst = a.label_stroke && a.label_stroke !== "none" ? ` stroke="${resolveColor(a.label_stroke, theme, theme.ink)}" stroke-width="${num(a.label_sw, 0.8)}"` : "";
        out += `<rect x="${(left - 4).toFixed(1)}" y="${(top - 2.5).toFixed(1)}" width="${(tw + 8).toFixed(1)}" height="${(lsz * 1.15 + 5).toFixed(1)}" rx="${num(a.label_rx, 4)}" fill="${bgc}"${bst}/>`;
      } else {
        const hw = num(a.label_halo_width, 3);
        out += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family="${ff}" font-size="${lsz}" font-weight="${lwt}" fill="#ffffff" stroke="#ffffff" stroke-width="${hw}" stroke-linejoin="round">${esc(txt)}</text>`;
      }
      out += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family="${ff}" font-size="${lsz}" font-weight="${lwt}" fill="${lcol}">${esc(txt)}</text>`;
      return out;
    };
    const lintWarnings = [...new Set([...preflightWarnings, ...runLint(doc, theme)])];
    const missingAtoms = new Set();

    let defs = `
      <filter id="f_blur11" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5.5"/></filter>
      <filter id="f_blur12" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6.5"/></filter>
      <filter id="f_blur14" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8.5"/></filter>
      <filter id="f_soft" x="-12%" y="-12%" width="124%" height="130%"><feDropShadow dx="0" dy="2.5" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.10"/></filter>`;
    const arrowColors = new Set([theme.ink, "#b45309", "#475569", "#d97706", "#1e293b", "#111827", "#dc2626", "#7c3aed", "#3b82c4", "#f59e0b", "#16a34a", "#0ea5e9", "#64748b"]);
    edges.forEach(e => arrowColors.add(resolveColor(e.attrs.color, theme, theme.ink)));
    items.filter(i => i.type === "path").forEach(i => arrowColors.add(resolveColor(i.attrs.stroke, theme, theme.ink)));
    items.forEach(i => { if (i.attrs && i.attrs.arrow_color) arrowColors.add(resolveColor(i.attrs.arrow_color, theme, theme.ink)); });
    const arrowMarkers = new Set();
    const arrowMarker = (c, size, width, units) => {
      const sz = Math.max(1, Number(size) || num(tok("arrow.size", 6), 6));
      const wd = Math.max(0.2, Number(width) || 1);
      const px = String(units || "").toLowerCase() === "px";
      const base = `arr_${c.replace(/[^a-zA-Z0-9]/g, "")}`;
      const id = (sz === 6 && wd === 1 && !px ? base : wd === 1 ? `${base}_${String(sz).replace(/\./g, "_")}` : `${base}_${String(sz).replace(/\./g, "_")}_${String(wd).replace(/\./g, "_")}`) + (px ? "_px" : "");
      if (!arrowMarkers.has(id)) {
        arrowMarkers.add(id);
        const half = num(tok("arrow.head", 3.6), 3.6) * wd;
        // Default markerUnits scales the head with stroke-width; arrow_units=px pins it to
        // user units so arrow_size is an absolute pixel size independent of sw.
        defs += `<marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="${sz}" markerHeight="${sz}"${px ? ` markerUnits="userSpaceOnUse"` : ""} orient="auto-start-reverse"><path d="M 0 ${(5 - half).toFixed(2)} L 9 5 L 0 ${(5 + half).toFixed(2)} z" fill="${c}"/></marker>`;
      }
      return id;
    };
    for (const c of arrowColors) arrowMarker(c, num(tok("arrow.size", 6), 6));
    // Soft-edge filter for `blur=<px>`: the reference is a raster export, so a replica may need a
    // small blur to match its edge softness instead of a crisp vector edge.
    const blurFilters = new Set();
    let blurBoxIdx = 0;
    // A zero-height/zero-width element (horizontal or vertical line/path) collapses the default
    // objectBoundingBox filter region, which clips arrow markers and the blur itself. Give those
    // elements an explicit userSpaceOnUse region padded by 4*sigma plus room for the marker.
    const blurFilterBox = (px, x0, y0, x1, y1) => {
      const v = blurSigma(px);
      if (!v) return "";
      const pad = Math.ceil(v * 4 + 14);
      const id = `fbb_${blurBoxIdx++}`;
      defs += `<filter id="${id}" filterUnits="userSpaceOnUse" x="${(Math.min(x0, x1) - pad).toFixed(1)}" y="${(Math.min(y0, y1) - pad).toFixed(1)}" width="${(Math.abs(x1 - x0) + pad * 2).toFixed(1)}" height="${(Math.abs(y1 - y0) + pad * 2).toFixed(1)}"><feGaussianBlur stdDeviation="${v}"/></filter>`;
      return id;
    };
    const blurFilter = (px) => {
      const v = blurSigma(px);
      if (!v) return "";
      const id = `fb_${String(v).replace(/\./g, "_")}`;
      if (!blurFilters.has(id)) {
        blurFilters.add(id);
        defs += `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${v}"/></filter>`;
      }
      return id;
    };
    const hasBlur = (a) => blurSigma(a.blur) > 0;
    // Configurable drop shadow. The filter region is userSpaceOnUse and padded by the offset plus
    // 3*sigma so Inkscape never clips the shadow (objectBoundingBox regions collapse on thin text).
    let shadowIdx = 0;
    const shadowFilter = (spec, x0, y0, x1, y1) => {
      const pad = Math.ceil(Math.max(Math.abs(spec.dx), Math.abs(spec.dy)) + spec.blur * 3 + 4);
      const id = `sh_${shadowIdx++}`;
      const fx = (Math.min(x0, x1) - pad).toFixed(1), fy = (Math.min(y0, y1) - pad).toFixed(1);
      const fw = (Math.abs(x1 - x0) + pad * 2).toFixed(1), fh = (Math.abs(y1 - y0) + pad * 2).toFixed(1);
      defs += `<filter id="${id}" filterUnits="userSpaceOnUse" x="${fx}" y="${fy}" width="${fw}" height="${fh}" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${spec.blur}"/><feOffset dx="${spec.dx}" dy="${spec.dy}" result="off"/><feFlood flood-color="#0f172a" flood-opacity="${spec.opacity}"/><feComposite in2="off" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
      return id;
    };
    const withShadow = (inner, a, x0, y0, x1, y1) => {
      const sh = shadowSpec(a.shadow);
      return sh && inner ? `<g filter="url(#${shadowFilter(sh, x0, y0, x1, y1)})">${inner}</g>` : inner;
    };
    const textBox = (a, x, y, sz, ff, wt, rawTxt, rot) => {
      const parts = String(rawTxt).split(/\\n|\n/);
      const tw = Math.max(sz, ...parts.map(p => measureW(p, sz, ff, wt)));
      const th = sz * 1.2 * parts.length;
      if (rot) { const R = Math.max(tw, th) * 0.75 + sz; return [x - R, y - R, x + R, y + R]; }
      const anchor = a.align === "middle" ? "middle" : a.align === "end" ? "end" : "start";
      const x0 = anchor === "middle" ? x - tw / 2 : anchor === "end" ? x - tw : x;
      return [x0, y - sz * 1.05, x0 + tw, y + sz * 0.4 + (parts.length - 1) * sz * 1.15];
    };

    const layers = { back: [], mid: [], front: [] };
    let gradIdx = 0;
    // Surface patterns (`pattern=hatch|hatch45|cross|dots|grid|stripes|noise`) drawn as a tiled
    // `<pattern>` overlay on rect/panel/zone/poly. PPTX export keeps the flat fill and records a
    // `pattern` approximation.
    const patternIds = new Map();
    const patternMark = (a, theme) => {
      const p = String(a.pattern || "").toLowerCase();
      if (!p || p === "none") return null;
      const gap = Math.max(2.5, num(a.pattern_gap, 7)), psw = Math.max(0.4, num(a.pattern_sw, 0.8));
      const col = resolveColor(a.pattern_color, theme, "#111827");
      const op = num(a.pattern_opacity, 0.5);
      const ang = num(a.pattern_angle, 0);
      const key = [p, gap, psw, col, ang].join("|");
      let id = patternIds.get(key);
      if (!id) {
        id = `pt_${patternIds.size}`;
        patternIds.set(key, id);
        const g = gap, h = gap / 2;
        let inner = "";
        if (p === "hatch") inner = `<path d="M 0 ${f2(h)} L ${f2(g)} ${f2(h)}" fill="none" stroke="${col}" stroke-width="${psw}" data-prim="pattern"/>`;
        else if (p === "hatch45" || p === "diag") inner = `<path d="M 0 ${f2(g)} L ${f2(g)} 0" fill="none" stroke="${col}" stroke-width="${psw}" data-prim="pattern"/>`;
        else if (p === "cross") inner = `<path d="M 0 ${f2(h)} L ${f2(g)} ${f2(h)} M ${f2(h)} 0 L ${f2(h)} ${f2(g)}" fill="none" stroke="${col}" stroke-width="${psw}" data-prim="pattern"/>`;
        else if (p === "dots") inner = `<circle cx="${f2(h)}" cy="${f2(h)}" r="${f2(Math.max(0.6, psw * 0.95))}" fill="${col}" data-prim="pattern"/>`;
        else if (p === "grid") inner = `<path d="M ${f2(g)} 0 L 0 0 L 0 ${f2(g)}" fill="none" stroke="${col}" stroke-width="${psw}" data-prim="pattern"/>`;
        else if (p === "stripes") inner = `<path d="M 0 ${f2(g)} L ${f2(g)} 0" fill="none" stroke="${col}" stroke-width="${f2(Math.max(psw, g * 0.36))}" data-prim="pattern"/>`;
        else if (p === "noise") {
          const pts = [[0.14, 0.22], [0.62, 0.12], [0.84, 0.46], [0.34, 0.58], [0.08, 0.82], [0.72, 0.78], [0.46, 0.94]];
          inner = pts.map(([u, v], i) => `<circle cx="${f2(u * g)}" cy="${f2(v * g)}" r="${f2(Math.max(0.45, psw * (i % 2 ? 0.7 : 0.95)))}" fill="${col}" data-prim="pattern"/>`).join("");
        } else return null;
        defs += `<pattern id="${id}" width="${f2(g)}" height="${f2(g)}" patternUnits="userSpaceOnUse"${ang ? ` patternTransform="rotate(${ang})"` : ""}>${inner}</pattern>`;
      }
      return { attr: `url(#${id})`, op };
    };
    const patternOverlay = (a, theme, x, y, w, h, rx) => {
      const pm = patternMark(a, theme);
      if (!pm) return "";
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ""} fill="${pm.attr}" opacity="${pm.op}" pointer-events="none" data-prim="pattern"/>`;
    };
    const patternPoly = (a, theme, pts) => {
      const pm = patternMark(a, theme);
      if (!pm) return "";
      return `<polygon points="${esc(pts)}" fill="${pm.attr}" opacity="${pm.op}" pointer-events="none" data-prim="pattern"/>`;
    };
    // Obstacles for `line ... route=ortho`: opaque solid shapes (not panels/zones, not huge
    // containers). The router inflates them by the clearance and searches a sparse grid built
    // from the endpoints and the inflated obstacle edges.
    const routeObstacles = [];
    items.forEach((it) => {
      const a = it.attrs || {};
      if (!/^(rect|circle|ellipse|poly)$/.test(it.type)) return;
      if (/^(1|true|yes)$/i.test(String(a.hidden ?? ""))) return;
      const fill = a.fill === undefined ? null : String(a.fill);
      if (fill === null || fill === "none" || fill === "transparent") return;
      if (a.opacity !== undefined && num(a.opacity, 1) < 0.85) return;
      let b = null;
      if (it.type === "rect") { const x = num(a.x), y = num(a.y), w = num(a.w), h = num(a.h); b = [x, y, x + w, y + h]; }
      else if (it.type === "circle") { const cx = num(a.cx), cy = num(a.cy), r = num(a.r, 4); b = [cx - r, cy - r, cx + r, cy + r]; }
      else if (it.type === "ellipse") { const cx = num(a.cx), cy = num(a.cy), rx = num(a.rx, 6), ry = num(a.ry, 4); b = [cx - rx, cy - ry, cx + rx, cy + ry]; }
      else if (it.type === "poly") {
        const pts = String(a.pts || "").trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite));
        if (pts.length >= 3) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
      }
      if (b && b.every(Number.isFinite) && (b[2] - b[0]) * (b[3] - b[1]) < canvas.w * canvas.h * 0.25) routeObstacles.push(b);
    });
    const routeOrtho = (x1, y1, x2, y2, clearance) => {
      const pad = clearance;
      const near = (b, x, y) => x >= b[0] - 2 && x <= b[2] + 2 && y >= b[1] - 2 && y <= b[3] + 2;
      const obs = routeObstacles.filter(b => !near(b, x1, y1) && !near(b, x2, y2)).map(b => [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad]);
      const xs = [...new Set([x1, x2, ...obs.flatMap(b => [b[0], b[2]])])].sort((p, q) => p - q);
      const ys = [...new Set([y1, y2, ...obs.flatMap(b => [b[1], b[3]])])].sort((p, q) => p - q);
      const nx = xs.length, ny = ys.length;
      const blocked = (xa, ya, xb, yb) => obs.some(b => {
        if (Math.abs(ya - yb) < 1e-6) return ya > b[1] + 0.01 && ya < b[3] - 0.01 && Math.max(xa, xb) > b[0] + 0.01 && Math.min(xa, xb) < b[2] - 0.01;
        return xa > b[0] + 0.01 && xa < b[2] - 0.01 && Math.max(ya, yb) > b[1] + 0.01 && Math.min(ya, yb) < b[3] - 0.01;
      });
      const ix = xs.indexOf(x1), iy = ys.indexOf(y1), jx = xs.indexOf(x2), jy = ys.indexOf(y2);
      if (ix < 0 || iy < 0 || jx < 0 || jy < 0) return null;
      const key = (i, j, d) => `${i},${j},${d}`;
      const dist = new Map(), prev = new Map();
      const pq = [[0, ix, iy, 2]];
      dist.set(key(ix, iy, 2), 0);
      let goal = null;
      while (pq.length) {
        pq.sort((p, q) => p[0] - q[0]);
        const [cost, i, j, d] = pq.shift();
        if (cost > (dist.get(key(i, j, d)) ?? Infinity)) continue;
        if (i === jx && j === jy) { goal = [i, j, d]; break; }
        for (const [di, dj, nd] of [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]]) {
          const ni = i + di, nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
          if (blocked(xs[i], ys[j], xs[ni], ys[nj])) continue;
          const nc = cost + Math.abs(xs[ni] - xs[i]) + Math.abs(ys[nj] - ys[j]) + (d !== 2 && d !== nd ? 12 : 0);
          const k = key(ni, nj, nd);
          if (nc < (dist.get(k) ?? Infinity)) { dist.set(k, nc); prev.set(k, [i, j, d]); pq.push([nc, ni, nj, nd]); }
        }
      }
      if (!goal) return null;
      const pts = [];
      let cur = goal;
      while (cur) {
        pts.push([xs[cur[0]], ys[cur[1]]]);
        const p = prev.get(key(cur[0], cur[1], cur[2]));
        cur = p ? [p[0], p[1], p[2]] : null;
      }
      pts.reverse();
      const out = [pts[0]];
      for (let k = 1; k < pts.length - 1; k++) {
        const a = out[out.length - 1], b = pts[k], c = pts[k + 1];
        if ((Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(b[0] - c[0]) < 1e-6) || (Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(b[1] - c[1]) < 1e-6)) continue;
        out.push(b);
      }
      out.push(pts[pts.length - 1]);
      return out;
    };

    items.forEach((it) => {
      const a = it.attrs;
      const ly = a.layer === "back" ? "back" : a.layer === "front" ? "front" : "mid";
      const wrapId = it.id ? ` id="node_${esc(it.id)}" data-id="${esc(it.id)}"` : "";
      let s = "";

      if (_customPrimitives[it.type]) {
        s = _customPrimitives[it.type](a, theme, { esc, num, resolveColor });
      } else switch (it.type) {
        case "zone": {
          const zx = num(a.x), zy = num(a.y), zw = num(a.w), zh = num(a.h);
          const dash = (a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : "") + (a.dashoffset !== undefined ? ` stroke-dashoffset="${num(a.dashoffset)}"` : "");
          const zbox = `<rect x="${zx}" y="${zy}" width="${zw}" height="${zh}" rx="${num(a.rx, tok("zone.rx", 12))}" fill="${resolveColor(a.fill, theme, tokColor("zone.fill", "bg"))}" stroke="${resolveColor(a.stroke, theme, tokColor("zone.stroke", "muted"))}" stroke-width="${num(a.sw, tok("zone.sw", 1.4))}"${dash} data-prim="zone"/>`;
          s = withShadow(zbox, a, zx, zy, zx + zw, zy + zh);
          s += patternOverlay(a, theme, zx, zy, zw, zh, num(a.rx, tok("zone.rx", 12)));
          break;
        }
        case "banner": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 34), h = num(a.h, 180);
          s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${resolveColor(a.fill, theme, theme.clsGreen)}"/><text transform="translate(${x + w / 2 + 5}, ${y + h / 2}) rotate(-90)" text-anchor="middle" font-family="${MATH_FONT}" font-size="${num(a.size, 15.5)}" font-weight="700" fill="#ffffff" letter-spacing="0.4">${esc(a.label || "")}</text>`;
          break;
        }
        case "circle": {
          const cx = num(a.cx), cy = num(a.cy), r = num(a.r, 20);
          const op = a.alpha ? ` fill-opacity="${num(a.alpha)}"` : "";
          const blur = hasBlur(a) ? ` filter="url(#${blurFilter(a.blur)})"` : "";
          const eop = a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : "";
          const dash = (a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : "") + (a.dashoffset !== undefined ? ` stroke-dashoffset="${num(a.dashoffset)}"` : "");
          const rg = radialGradSpec(a.fill);
          let fillAttr;
          if (rg) {
            const gid = `rg_${gradIdx++}`, c0 = resolveColor(rg.c0, theme, theme.bg), c1 = resolveColor(rg.c1, theme, theme.bg);
            defs += `<radialGradient id="${gid}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${c0}"/><stop offset="100%" stop-color="${c1}"/></radialGradient>`;
            fillAttr = `url(#${gid})`;
          } else fillAttr = resolveColor(a.fill, theme, tokColor("circle.fill", "bg"));
          const cbox = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fillAttr}"${op} stroke="${resolveColor(a.stroke, theme, tokColor("circle.stroke", "ink"))}" stroke-width="${num(a.sw, tok("circle.sw", 1.5))}"${dash}${blur}${eop} data-prim="circle"/>`;
          s = withShadow(cbox, a, cx - r, cy - r, cx + r, cy + r);
          break;
        }
        case "dot": {
          const cx = num(a.cx), cy = num(a.cy), r = num(a.r, 7);
          s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${resolveColor(a.fill, theme, tokColor("dot.fill", "known"))}" stroke="${resolveColor(a.stroke, theme, tokColor("dot.stroke", "ink"))}" stroke-width="${num(a.sw, tok("dot.sw", 1.35))}" data-prim="dot"/>`;
          if (a.label) s += `<text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-family="${MATH_FONT}" font-size="10" font-weight="700" fill="#111827">${esc(a.label)}</text>`;
          break;
        }
        case "ellipse": {
          const fc = resolveColor(a.fill, theme, tokColor("ellipse.fill", "query")), al = num(a.alpha, 0.45);
          const rot = num(a.rot, 0);
          const ecx = num(a.cx), ecy = num(a.cy), erx = num(a.rx, 40), ery = num(a.ry, 30);
          const tf = rot ? ` transform="rotate(${rot} ${ecx} ${ecy})"` : "";
          const rg = radialGradSpec(a.fill);
          let inner = "";
          if (String(a.fill || "").toLowerCase() === "none") {
            inner = "";
          } else if (rg) {
            const gid = `rg_${gradIdx++}`, c0 = resolveColor(rg.c0, theme, theme.bg), c1 = resolveColor(rg.c1, theme, theme.bg);
            defs += `<radialGradient id="${gid}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${c0}"/><stop offset="100%" stop-color="${c1}"/></radialGradient>`;
            const op = a.opacity !== undefined ? ` fill-opacity="${num(a.opacity)}"` : "";
            inner = `<ellipse cx="${ecx}" cy="${ecy}" rx="${erx}" ry="${ery}" fill="url(#${gid})"${op}${tf} data-prim="ellipse"/>`;
          } else if (a.solid === "1") {
            const op = a.opacity !== undefined ? ` fill-opacity="${num(a.opacity)}"` : "";
            inner = `<ellipse cx="${ecx}" cy="${ecy}" rx="${erx}" ry="${ery}" fill="${fc}"${op}${tf} data-prim="ellipse"/>`;
          } else {
            const gid = `rg_${gradIdx++}`;
            defs += `<radialGradient id="${gid}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${fc}" stop-opacity="${al}"/><stop offset="100%" stop-color="${fc}" stop-opacity="0.03"/></radialGradient>`;
            inner = `<ellipse cx="${ecx}" cy="${ecy}" rx="${erx}" ry="${ery}" fill="url(#${gid})"${tf} data-prim="ellipse"/>`;
          }
          if (a.stroke) inner += `<ellipse cx="${ecx}" cy="${ecy}" rx="${erx}" ry="${ery}" fill="none" stroke="${resolveColor(a.stroke, theme)}" stroke-width="${num(a.sw, tok("ellipse.sw", 0.8))}"${a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : ""}${a.dashoffset !== undefined ? ` stroke-dashoffset="${num(a.dashoffset)}"` : ""}${tf} data-prim="ellipse"/>`;
          // blur= is a pixel sigma on the whole ellipse (fill and stroke), like every other atom;
          // the old quantised glow filter turned blur=0.3 into sigma 5.5.
          if (hasBlur(a) && inner) inner = `<g filter="url(#${blurFilterBox(a.blur, ecx - erx, ecy - ery, ecx + erx, ecy + ery)})">${inner}</g>`;
          s = withShadow(inner, a, ecx - erx, ecy - ery, ecx + erx, ecy + ery);
          break;
        }
        case "rect": {
          const x = num(a.x), y = num(a.y), w = num(a.w), h = num(a.h);
          // fill=c0->c1 paints a linear gradient (dir=right|down|left|up, default right).
          const grad = /^(.+?)->(.+)$/.exec(String(a.fill || ""));
          let fillAttr;
          if (grad) {
            const gid = `lg_${gradIdx++}`, c0 = resolveColor(grad[1], theme, theme.bg), c1 = resolveColor(grad[2], theme, theme.bg);
            const gdir = String(a.dir || "right").toLowerCase();
            const gx1 = gdir === "left" ? "100%" : "0%", gx2 = gdir === "left" ? "0%" : (gdir === "up" || gdir === "down") ? "0%" : "100%";
            const gy1 = gdir === "up" ? "100%" : "0%", gy2 = gdir === "up" ? "0%" : gdir === "down" ? "100%" : "0%";
            defs += `<linearGradient id="${gid}" x1="${gx1}" y1="${gy1}" x2="${gx2}" y2="${gy2}"><stop offset="0%" stop-color="${c0}"/><stop offset="100%" stop-color="${c1}"/></linearGradient>`;
            fillAttr = `url(#${gid})`;
          } else fillAttr = resolveColor(a.fill, theme, tokColor("rect.fill", "bg"));
          const rbox = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${num(a.rx, num(doc.canvas.rect_rx, tok("rect.rx", 8)))}" fill="${fillAttr}" stroke="${resolveColor(a.stroke, theme, tokColor("rect.stroke", "ink"))}" stroke-width="${num(a.sw, tok("rect.sw", 1.3))}"${a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : ""}${a.dashoffset !== undefined ? ` stroke-dashoffset="${num(a.dashoffset)}"` : ""}${a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : ""}${a.semantic ? ` data-semantic="${esc(a.semantic)}"` : ""} data-prim="rect"/>`;
          s = hasBlur(a) ? `<g filter="url(#${blurFilter(a.blur)})">${rbox}</g>` : rbox;
          s = withShadow(s, a, x, y, x + w, y + h);
          s += patternOverlay(a, theme, x, y, w, h, num(a.rx, num(doc.canvas.rect_rx, tok("rect.rx", 8))));
          if (a.label) {
            const cx = x + w / 2, cy = y + h / 2, rot = num(a.rot, 0);
            if (rot !== 0) {
              const rsz = num(a.label_size, a.sub ? 13.5 : 13), rcol = resolveColor(a.label_color, theme, "#111827");
              if (a.sub) {
                s += `<text transform="translate(${cx - 4}, ${cy}) rotate(${rot})" text-anchor="middle" font-family="${MATH_FONT}" font-size="${rsz}" font-weight="700" fill="${rcol}">${esc(a.label)}</text><text transform="translate(${cx + 13}, ${cy}) rotate(${rot})" text-anchor="middle" font-family="${MATH_FONT}" font-size="${num(a.label_size, 12) - 1.5}" fill="${rcol}">${esc(a.sub)}</text>`;
              } else {
                s += `<text transform="translate(${cx + 4}, ${cy}) rotate(${rot})" text-anchor="middle" font-family="${MATH_FONT}" font-size="${rsz}" font-weight="700" fill="${rcol}">${esc(a.label)}</text>`;
              }
            } else {
              const ff = textFont(a);
              const lsz = num(a.label_size, 12.5), lcol = resolveColor(a.label_color, theme, "#111827"), lwt = parseWeight(a.weight, "700");
              const lparts = String(a.label).split(/\\n|\n/);
              if (lparts.length > 1) {
                const lh = lsz * 1.24, y0 = cy - ((lparts.length - 1) * lh) / 2 + lsz * 0.34;
                s += `<text text-anchor="middle" font-family="${ff}" font-size="${lsz}" font-weight="${lwt}" fill="${lcol}">` + lparts.map((pt, idx) => `<tspan x="${cx}" y="${(y0 + idx * lh).toFixed(1)}">${esc(pt)}</tspan>`).join("") + `</text>`;
              } else {
                s += `<text x="${cx}" y="${cy + (a.sub ? -3 : lsz * 0.35)}" text-anchor="middle" font-family="${ff}" font-size="${lsz}" font-weight="${lwt}" fill="${lcol}">${esc(a.label)}</text>`;
              }
              if (a.sub) s += `<text x="${cx}" y="${cy + 14}" text-anchor="middle" font-family="${ff}" font-size="10.5" fill="#475569">${esc(a.sub)}</text>`;
            }
          }
          break;
        }
        case "panel": {
          // Pastel teaser panel: rounded fill + thin border + optional title.
          // title_style=bar (default) draws a saturated header bar (dashboard style);
          // text = dark title + optional thin accent underline; line = 3.5px top accent line + dark title.
          const x = num(a.x), y = num(a.y), w = num(a.w, 220), h = num(a.h, 120);
          // style=paper: flat fill, no border, square corners, no shadow (top-conference figure default).
          const paper = String(a.style || "").toLowerCase() === "paper";
          const fl = resolveColor(a.fill, theme, paper ? "#f1f5f9" : tokColor("panel.fill", "#f8fafc"));
          const st = paper && !a.stroke ? "none" : resolveColor(a.stroke, theme, tokColor("panel.stroke", "#cbd5e1"));
          const sw = num(a.sw, paper ? 0 : tok("panel.sw", 1.2)), rx = num(a.rx, paper ? 0 : tok("panel.rx", 12));
          const dash = a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : "";
          const box = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fl}"${st !== "none" ? ` stroke="${st}" stroke-width="${sw}"` : ""}${dash}${a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : ""} data-prim="panel"/>`;
          let ps = paper && !a.shadow ? box : withShadow(box, a, x, y, x + w, y + h);
          ps += patternOverlay(a, theme, x, y, w, h, rx);
          if (a.title) {
            const tsz = num(a.title_size, num(a.size, 13.5)), pad = num(a.pad, 12), center = a.title_align === "center";
            const tstyle = String(a.title_style || tok("panel.title_style", "bar")).toLowerCase();
            const tcol = resolveColor(a.title_color, theme, "#1e293b");
            const titleX = center ? x + w / 2 : x + pad, anchor = center ? "middle" : "start";
            const titleW = measureW(String(a.title), tsz, FONT_SANS, parseWeight(a.weight, "700"));
            const derivedAccent = () => {
              if (a.accent) return resolveColor(a.accent, theme, "#1d4ed8");
              const srgb = hexRgb(st);
              if (srgb) {
                const chroma = (Math.max(...srgb) - Math.min(...srgb)) / 255;
                const lum = (0.299 * srgb[0] + 0.587 * srgb[1] + 0.114 * srgb[2]) / 255;
                if (chroma >= 0.25 && lum < 0.85) return st;
              }
              return saturateHex(fl);
            };
            if (tstyle === "bar") {
              const barH = Math.max(24, num(a.bar_h, tsz * 1.9));
              const barFill = a.bar_color ? resolveColor(a.bar_color, theme, "#1d4ed8") : (a.accent ? resolveColor(a.accent, theme, "#1d4ed8") : saturateHex(fl));
              const rgb = hexRgb(barFill) || [30, 64, 175];
              const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
              const barTcol = a.title_color ? tcol : (lum < 0.62 ? "#ffffff" : "#111827");
              ps += `<rect x="${x}" y="${y}" width="${w}" height="${barH.toFixed(1)}" rx="${rx}" fill="${barFill}"/>` +
                `<rect x="${x}" y="${(y + barH / 2).toFixed(1)}" width="${w}" height="${(barH / 2).toFixed(1)}" fill="${barFill}"/>` +
                `<text x="${titleX.toFixed(1)}" y="${(y + barH / 2 + tsz * 0.35).toFixed(1)}" text-anchor="${anchor}" font-family="${FONT_SANS}" font-size="${tsz}" font-weight="${parseWeight(a.weight, "700")}" fill="${barTcol}">${esc(a.title)}</text>`;
            } else if (tstyle === "line") {
              const accent = derivedAccent();
              const lineW = Math.max(8, w - rx * 2);
              ps += `<rect x="${(x + rx).toFixed(1)}" y="${(y + 1.5).toFixed(1)}" width="${lineW.toFixed(1)}" height="3.5" rx="1.75" fill="${accent}"/>` +
                `<text x="${titleX.toFixed(1)}" y="${(y + pad + tsz * 0.82 + 2).toFixed(1)}" text-anchor="${anchor}" font-family="${FONT_SANS}" font-size="${tsz}" font-weight="${parseWeight(a.weight, "700")}" fill="${tcol}">${esc(a.title)}</text>`;
            } else {
              ps += `<text x="${titleX.toFixed(1)}" y="${(y + pad + tsz * 0.82).toFixed(1)}" text-anchor="${anchor}" font-family="${FONT_SANS}" font-size="${tsz}" font-weight="${parseWeight(a.weight, "700")}" fill="${tcol}">${esc(a.title)}</text>`;
              if (a.accent) {
                const aw = Math.min(Math.max(16, num(a.accent_w, titleW)), Math.max(8, w - pad * 2));
                const ax = center ? x + w / 2 - aw / 2 : x + pad;
                ps += `<rect x="${ax.toFixed(1)}" y="${(y + pad + tsz * 0.82 + 5).toFixed(1)}" width="${aw.toFixed(1)}" height="2" rx="1" fill="${resolveColor(a.accent, theme, "#1d4ed8")}"/>`;
              }
            }
          }
          s = ps;
          break;
        }
        case "poly": {
          const pbox = `<polygon points="${esc(a.pts)}" fill="${resolveColor(a.fill, theme, tokColor("poly.fill", "bg"))}"${a.alpha ? ` fill-opacity="${num(a.alpha)}"` : ""} stroke="${resolveColor(a.stroke, theme, tokColor("poly.stroke", "ink"))}" stroke-width="${num(a.sw, tok("poly.sw", 1.3))}" stroke-linejoin="round"${a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : ""} data-prim="poly"/>`;
          let ps = hasBlur(a) ? `<g filter="url(#${blurFilter(a.blur)})">${pbox}</g>` : pbox;
          const pn = String(a.pts || "").trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite));
          if (pn.length) {
            const xs = pn.map(p => p[0]), ys = pn.map(p => p[1]);
            ps = withShadow(ps, a, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
            ps += patternPoly(a, theme, a.pts);
          }
          s = ps;
          break;
        }
        case "star": {
          const sx = num(a.cx), sy = num(a.cy), r = num(a.r, 12), r2 = r * 0.42, pts = [];
          for (let k = 0; k < 10; k++) { const ang = (-90 + k * 36) * Math.PI / 180, rr = k % 2 === 0 ? r : r2; pts.push(`${(sx + Math.cos(ang) * rr).toFixed(1)},${(sy + Math.sin(ang) * rr).toFixed(1)}`); }
          s = `<polygon points="${pts.join(" ")}" fill="${resolveColor(a.fill, theme, "#e2e8f0")}" stroke="${resolveColor(a.stroke, theme, "#64748b")}" stroke-width="${num(a.sw, 1.2)}" stroke-linejoin="round"/>`;
          break;
        }
        case "brace": {
          const bst = resolveColor(a.stroke, theme, theme.ink), bsw = num(a.sw, 1.5);
          const hasSpanX = a.x1 !== undefined && a.x2 !== undefined;
          const hasSpanY = a.y1 !== undefined && a.y2 !== undefined;
          if (hasSpanX || hasSpanY) {
            // Span form: horizontal `brace x1=.. x2=.. y=..` (side=top|bottom) or vertical
            // `brace x=.. y1=.. y2=..` (side=left|right). `depth` (alias `size`) is the brace
            // depth; the curve opens toward the content and the cusp points at the label.
            const depth = Math.max(4, num(a.depth, num(a.size, 12)));
            const lsz = num(a.label_size, tok("text.size", 12));
            const lcol = resolveColor(a.label_color, theme, tokColor("text.color", "ink"));
            const ff = textFont(a);
            let d, lx, ly, anchor = "middle", rot = num(a.label_rot, 0);
            if (hasSpanX) {
              const xa = Math.min(num(a.x1), num(a.x2)), xb = Math.max(num(a.x1), num(a.x2));
              const y0 = num(a.y, num(a.y1, 0));
              const side = String(a.side || (a.dir === "up" ? "top" : "bottom")).toLowerCase();
              const sgn = side === "top" ? -1 : 1;
              const mid = (xa + xb) / 2, r = Math.min(depth, Math.max(2, (xb - xa) / 4));
              const band = y0 + sgn * depth * 0.5, tip = y0 + sgn * depth;
              d = `M ${f2(xa)} ${f2(y0)} C ${f2(xa)} ${f2(band)} ${f2(xa + r * 0.5)} ${f2(band)} ${f2(xa + r)} ${f2(band)} L ${f2(mid - r)} ${f2(band)} C ${f2(mid - r * 0.5)} ${f2(band)} ${f2(mid)} ${f2(band)} ${f2(mid)} ${f2(tip)} C ${f2(mid)} ${f2(band)} ${f2(mid + r * 0.5)} ${f2(band)} ${f2(mid + r)} ${f2(band)} L ${f2(xb - r)} ${f2(band)} C ${f2(xb - r * 0.5)} ${f2(band)} ${f2(xb)} ${f2(band)} ${f2(xb)} ${f2(y0)}`;
              lx = mid; ly = sgn > 0 ? tip + lsz + 4 : tip - 4;
            } else {
              const ya = Math.min(num(a.y1), num(a.y2)), yb = Math.max(num(a.y1), num(a.y2));
              const x0 = num(a.x, 0);
              const side = String(a.side || (a.dir === "left" ? "left" : "right")).toLowerCase();
              const sgn = side === "left" ? -1 : 1;
              const mid = (ya + yb) / 2, r = Math.min(depth, Math.max(2, (yb - ya) / 4));
              const band = x0 + sgn * depth * 0.5, tip = x0 + sgn * depth;
              d = `M ${f2(x0)} ${f2(ya)} C ${f2(band)} ${f2(ya)} ${f2(band)} ${f2(ya + r * 0.5)} ${f2(band)} ${f2(ya + r)} L ${f2(band)} ${f2(mid - r)} C ${f2(band)} ${f2(mid - r * 0.5)} ${f2(band)} ${f2(mid)} ${f2(tip)} ${f2(mid)} C ${f2(band)} ${f2(mid)} ${f2(band)} ${f2(mid + r * 0.5)} ${f2(band)} ${f2(mid + r)} L ${f2(band)} ${f2(yb - r)} C ${f2(band)} ${f2(yb - r * 0.5)} ${f2(band)} ${f2(yb)} ${f2(x0)} ${f2(yb)}`;
              lx = tip + sgn * (lsz * 0.55); ly = mid + lsz * 0.35; anchor = sgn > 0 ? "start" : "end";
            }
            s = `<path d="${d}" fill="none" stroke="${bst}" stroke-width="${bsw}" stroke-linecap="round" data-prim="brace"/>`;
            if (a.label) {
              const tr = rot !== 0 ? ` transform="rotate(${rot} ${f2(lx)} ${f2(ly)})"` : "";
              s += `<text x="${f2(lx)}" y="${f2(ly)}" text-anchor="${anchor}" font-family="${ff}" font-size="${lsz}" fill="${lcol}"${tr}>${esc(a.label)}</text>`;
            }
            break;
          }
          const x = num(a.x), y = num(a.y), dir = String(a.dir || "right").toLowerCase();
          if (dir === "up" || dir === "down") {
            const w = num(a.w, 100), d = num(a.h, 24) * (dir === "up" ? -1 : 1), mx = x + w / 2;
            s = `<path d="M ${x} ${y} Q ${x} ${y + d * 0.65} ${x + w * 0.25} ${y + d * 0.65} Q ${mx} ${y + d * 0.65} ${mx} ${y + d} Q ${mx} ${y + d * 0.65} ${x + w * 0.75} ${y + d * 0.65} Q ${x + w} ${y + d * 0.65} ${x + w} ${y}" fill="none" stroke="${resolveColor(a.stroke, theme, theme.ink)}" stroke-width="${num(a.sw, 1.5)}" stroke-linecap="round"/>`;
            break;
          }
          const h = num(a.h, 100), w = 24 * (dir === "left" ? -1 : 1), my = y + h / 2;
          s = `<path d="M ${x} ${y} Q ${x + w * 0.65} ${y} ${x + w * 0.65} ${y + h * 0.25} Q ${x + w * 0.65} ${my} ${x + w} ${my} Q ${x + w * 0.65} ${my} ${x + w * 0.65} ${y + h * 0.75} Q ${x + w * 0.65} ${y + h} ${x} ${y + h}" fill="none" stroke="${resolveColor(a.stroke, theme, theme.ink)}" stroke-width="${num(a.sw, 1.5)}" stroke-linecap="round"/>`;
          break;
        }
        case "block_arrow": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 50), h = num(a.h, 34), dir = a.dir || "right";
          const gid = `ba_${gradIdx++}`, c0 = resolveColor(a.c0 || a.fill, theme, "#d9ead3"), c1 = resolveColor(a.c1 || a.fill, theme, "#93c47d"), al = a.alpha !== undefined ? num(a.alpha) : 1;
          defs += `<linearGradient id="${gid}" x1="${dir==="left"?"100%":"0%"}" y1="${dir==="up"?"100%":"0%"}" x2="${dir==="right"?"100%":"0%"}" y2="${dir==="down"?"100%":"0%"}"><stop offset="0%" stop-color="${c0}" stop-opacity="${al}"/><stop offset="100%" stop-color="${c1}" stop-opacity="${al}"/></linearGradient>`;
          let pts = "";
          if (dir === "right") { const hx = x + w * 0.62, my = y + h / 2, sh = h * 0.26; pts = `${x},${my-sh} ${hx},${my-sh} ${hx},${y} ${x+w},${my} ${hx},${y+h} ${hx},${my+sh} ${x},${my+sh}`; }
          else if (dir === "up") { const hy = y + h * 0.38, mx = x + w / 2, sw = w * 0.26; pts = `${mx-sw},${y+h} ${mx-sw},${hy} ${x},${hy} ${mx},${y} ${x+w},${hy} ${mx+sw},${hy} ${mx+sw},${y+h}`; }
          else if (dir === "down") { const hy = y + h * 0.62, mx = x + w / 2, sw = w * 0.26; pts = `${mx-sw},${y} ${mx-sw},${hy} ${x},${hy} ${mx},${y+h} ${x+w},${hy} ${mx+sw},${hy} ${mx+sw},${y}`; }
          else { const hx = x + w * 0.38, my = y + h / 2, sh = h * 0.26; pts = `${x+w},${my-sh} ${hx},${my-sh} ${hx},${y} ${x},${my} ${hx},${y+h} ${hx},${my+sh} ${x+w},${my+sh}`; }
          s = `<polygon points="${pts}" fill="url(#${gid})"${a.stroke ? ` stroke="${resolveColor(a.stroke, theme)}" stroke-width="${num(a.sw, 1.1)}"` : ""} stroke-linejoin="round"/>`;
          break;
        }
        case "vec": {
          const x = num(a.x), y = num(a.y), n = Math.max(1, num(a.n, 5)), isH = (a.dir || "h") === "h";
          const hasCW = a.cw !== undefined, hasCH = a.ch !== undefined;
          const cw = isH ? (hasCW ? num(a.cw) : num(a.w, 80) / n) : (hasCW ? num(a.cw) : num(a.w, 22));
          const ch = isH ? (hasCH ? num(a.ch) : num(a.h, 20)) : (hasCH ? num(a.ch) : num(a.h, 90) / n);
          const cols = (a.colors || "#dbeafe,#93c5fd,#60a5fa").split(","), labs = a.labels ? a.labels.split(",") : [], tlabs = a.top_labels ? a.top_labels.split(",") : [];
          for (let i = 0; i < n; i++) {
            const rx = isH ? x + i * cw : x, ry = isH ? y : y + i * ch;
            s += `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${cols[i % cols.length]}" stroke="${tokColor("vec.stroke", "ink")}" stroke-width="${num(a.sw, tok("vec.sw", 0.95))}" data-prim="vec"/>`;
            const vw = parseWeight(a.weight, "600"), lsz = num(a.label_size, tok("vec.label_size", 11.5));
            const vcol = resolveColor(a.label_color, theme, tokColor("vec.label_color", "#111827"));
            const vtcol = resolveColor(a.top_color, theme, tokColor("vec.top_color", "ink"));
            if (labs[i]) s += `<text x="${(rx + cw / 2).toFixed(1)}" y="${(ry + ch / 2 + lsz * 0.34).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="${lsz}" font-weight="${vw}" font-style="italic" fill="${vcol}">${esc(labs[i])}</text>`;
            if (tlabs[i]) s += `<text x="${(rx + cw / 2).toFixed(1)}" y="${(ry - 4).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="${num(a.top_size, tok("vec.top_size", 10.5))}" font-weight="${parseWeight(a.top_weight, vw)}" fill="${vtcol}">${esc(tlabs[i])}</text>`;
          }
          break;
        }
        case "slab": {
          // Generic 2.5D elongated horizontal bar stack: wide slanted side face + top ridge + vertical end-cap
          const x = num(a.x), y = num(a.y), w = num(a.w, 66), h = num(a.h, 128), n = Math.max(1, num(a.n, 8));
          const cols = (a.colors || "#93c5fd,#e0f2fe").split(","), labs = a.labels ? a.labels.split(",") : [];
          const cap = Math.max(10, Math.min(w * 0.45, num(a.cap, 14)));
          const tilt = Math.max(0, Math.min(0.55, num(a.tilt, 0.24)));
          const dy = Math.round(h * tilt), bodyH = Math.max(24, h - dy), sh = bodyH / n;
          const dx = w - cap;
          const lPos = a.label_pos || "cap", lRot = num(a.label_rot, lPos === "cap" ? -90 : 0);
          const lSz = num(a.label_size, lPos === "cap" ? tok("slab.label_size", 8.5) : tok("slab.side_label_size", 9.5)), lWt = parseWeight(a.weight, "700");
          const lcol = resolveColor(a.label_color, theme, tokColor("slab.label_color", "#111827"));
          const capX = x + dx;
          // Closed watertight top face: shares exact edges with side face top and end-cap top
          const topC = cols[0];
          s += `<polygon points="${x.toFixed(1)},${y.toFixed(1)} ${(x + cap).toFixed(1)},${y.toFixed(1)} ${(capX + cap).toFixed(1)},${(y + dy).toFixed(1)} ${capX.toFixed(1)},${(y + dy).toFixed(1)}" fill="${topC}" fill-opacity="0.86" stroke="${tokColor("slab.stroke", "ink")}" stroke-width="${num(a.sw, tok("slab.sw", 0.8))}" stroke-linejoin="round" data-prim="slab"/>`;
          for (let i = 0; i < n; i++) {
            const oy = y + i * sh, c = cols[i % cols.length];
            // Wide slanted side bar (long horizontal bar in perspective)
            s += `<polygon points="${x.toFixed(1)},${oy.toFixed(1)} ${capX.toFixed(1)},${(oy + dy).toFixed(1)} ${capX.toFixed(1)},${(oy + dy + sh).toFixed(1)} ${x.toFixed(1)},${(oy + sh).toFixed(1)}" fill="${c}" stroke="${tokColor("slab.stroke", "ink")}" stroke-width="${num(a.sw, tok("slab.sw", 0.75))}" stroke-linejoin="round" data-prim="slab"/>`;
            // Vertical right end-cap face
            const cy0 = oy + dy;
            s += `<rect x="${capX.toFixed(1)}" y="${cy0.toFixed(1)}" width="${cap.toFixed(1)}" height="${sh.toFixed(1)}" fill="${c}" fill-opacity="0.95" stroke="${tokColor("slab.stroke", "ink")}" stroke-width="${num(a.sw, tok("slab.sw", 0.75))}" data-prim="slab"/>`;
            if (labs[i]) {
              const lx = lPos === "cap" ? capX + cap / 2 : x + dx / 2;
              const ly = lPos === "cap" ? cy0 + sh / 2 : oy + dy / 2 + sh / 2;
              const tr = lRot !== 0 ? ` transform="translate(${lx.toFixed(1)}, ${ly.toFixed(1)}) rotate(${lRot})"` : "";
              s += `<text${tr} x="${lRot !== 0 ? 0 : lx.toFixed(1)}" y="${lRot !== 0 ? 3 : (ly + lSz * 0.34).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="${lSz}" font-weight="${lWt}" fill="${lcol}">${esc(labs[i])}</text>`;
            }
          }
          break;
        }
        case "icon": {
          // `ref=<text-id>` anchors an inline icon to the text label it annotates: the icon takes the
          // label's font size (override with `size=` or `icon_scale=`), sits on the label's line box
          // centre, and is placed just before (`pos=left`, default) or after (`pos=right`) the text run
          // with `gap=` px of air. Header / row icons then stay aligned when the label is edited or moved.
          let refX = NaN, refY = NaN, refSz;
          if (a.ref) {
            const refIt = byId.get(String(a.ref));
            const ra = refIt && refIt.attrs;
            if (!refIt || refIt.type !== "text") { errors.push(`L${it.line}: icon ref=${a.ref} must point at a text item`); break; }
            const rsz = num(ra.size, 12.5), rff = textFont(ra), rwt = parseWeight(ra.weight, "400");
            const rtxt = String(ra.text || "").split(/\\n|\n/)[0];
            const rtw = measureW(rtxt, rsz, rff, rwt);
            const rx0 = num(ra.x, 0), ry0 = num(ra.y, 0);
            const rleft = ra.align === "middle" ? rx0 - rtw / 2 : ra.align === "end" ? rx0 - rtw : rx0;
            // `media=1` marks a standalone media glyph (a document / flask / robot icon that depicts an
            // object on its own, not an inline chip beside running text): paper figures draw those at
            // ~1.8x the adjacent label size, so that is the default when no size is given.
            const mediaGlyph = /^(1|true|on)$/i.test(String(a.media || ""));
            const isz = a.size !== undefined ? num(a.size) : rsz * num(a.icon_scale, mediaGlyph ? 1.8 : 1);
            const gap = num(a.gap, 6), pos = String(a.pos || "left").toLowerCase();
            refX = (pos === "right" ? rleft + rtw + gap : rleft - gap - isz) + num(a.dx, 0);
            refY = ry0 - rsz * 0.35 - isz / 2 + num(a.dy, 0);
            refSz = isz;
          }
          // `kind` is the documented attribute name; `name` is accepted as an alias.
          const nm = a.kind || a.name || "cpu", fn = ICONS[nm] || ICONS.cpu, sz = refSz !== undefined ? refSz : num(a.size, num(a.r, 12) * 1.8), baseCol = resolveColor(a.color, theme, theme.ink);
          const accent = a.accent ? resolveColor(a.accent, theme, baseCol) : undefined;
          const style = String(a.style || "line").toLowerCase();
          const cx = Number.isFinite(refX) ? refX + sz / 2 : num(a.cx, num(a.x, 0)), cy = Number.isFinite(refY) ? refY + sz / 2 : num(a.cy, num(a.y, 0)), r = num(a.r, sz * 0.5);
          // Large icons get proportionally heavier strokes so they do not read as thin at 48–160px.
          const boost = sz >= 40 ? Math.min(1.4, 1 + (sz - 40) / 100) : 1;
          const boostSw = (markup) => boost === 1 ? markup : markup.replace(/stroke-width="([\d.]+)"/g, (m, v) => `stroke-width="${(Number(v) * boost).toFixed(2)}"`);
          const tile = (fill) => `<rect x="1" y="1" width="22" height="22" rx="5.5" fill="${fill}"/>`;
          const special = ["db","gpu","server","lock","clock","chart"].includes(nm);
          const col = special && style === "filled" ? "#ffffff" : baseCol;
          if (special) {
            let inner = "";
            if (style === "duotone" || style === "filled") {
              const tr = r * 1.08, tf = style === "filled" ? baseCol : lighten(baseCol, 0.82);
              inner += `<rect x="${(cx - tr).toFixed(1)}" y="${(cy - tr).toFixed(1)}" width="${(tr * 2).toFixed(1)}" height="${(tr * 2).toFixed(1)}" rx="${(r * 0.42).toFixed(1)}" fill="${tf}"/>`;
            }
            if (nm === "db") {
              inner += `<ellipse cx="${cx}" cy="${cy - r * 0.45}" rx="${r * 0.72}" ry="${r * 0.28}" fill="${col}" fill-opacity="0.2" stroke="${col}" stroke-width="1.4"/>` +
                       `<path d="M ${cx - r * 0.72} ${cy - r * 0.45} L ${cx - r * 0.72} ${cy + r * 0.45} A ${r * 0.72} ${r * 0.28} 0 0 0 ${cx + r * 0.72} ${cy + r * 0.45} L ${cx + r * 0.72} ${cy - r * 0.45}" fill="${col}" fill-opacity="0.12" stroke="${col}" stroke-width="1.4"/>`;
            } else if (nm === "gpu" || nm === "server") {
              inner += `<rect x="${cx - r * 0.8}" y="${cy - r * 0.55}" width="${r * 1.6}" height="${r * 1.1}" rx="3" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="1.4"/>` +
                       `<line x1="${cx - r * 0.55}" y1="${cy - r * 0.15}" x2="${cx + r * 0.55}" y2="${cy - r * 0.15}" stroke="${col}" stroke-width="1.2"/>` +
                       `<circle cx="${cx + r * 0.42}" cy="${cy + r * 0.22}" r="${r * 0.14}" fill="${col}"/>`;
            } else if (nm === "lock") {
              inner += `<path d="M ${cx - r * 0.35} ${cy - r * 0.1} L ${cx - r * 0.35} ${cy - r * 0.45} A ${r * 0.35} ${r * 0.35} 0 0 1 ${cx + r * 0.35} ${cy - r * 0.45} L ${cx + r * 0.35} ${cy - r * 0.1}" fill="none" stroke="${col}" stroke-width="1.4"/>` +
                       `<rect x="${cx - r * 0.55}" y="${cy - r * 0.1}" width="${r * 1.1}" height="${r * 0.8}" rx="2.5" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1.4"/>`;
            } else if (nm === "clock") {
              inner += `<circle cx="${cx}" cy="${cy}" r="${r * 0.78}" fill="${col}" fill-opacity="0.12" stroke="${col}" stroke-width="1.4"/>` +
                       `<path d="M ${cx} ${cy - r * 0.45} L ${cx} ${cy} L ${cx + r * 0.35} ${cy + r * 0.2}" fill="none" stroke="${col}" stroke-width="1.4" stroke-linecap="round"/>`;
            } else if (nm === "chart") {
              const bw = r * 0.3, gap = r * 0.16, x0 = cx - r * 0.62, base = cy + r * 0.55;
              inner += `<path d="M ${x0 - r * 0.12} ${cy - r * 0.62} L ${x0 - r * 0.12} ${base} L ${cx + r * 0.78} ${base}" fill="none" stroke="${col}" stroke-width="1.4" stroke-linecap="round"/>` +
                       `<rect x="${x0}" y="${base - r * 0.5}" width="${bw}" height="${r * 0.5}" rx="1.5" fill="${col}" fill-opacity="0.35" stroke="${col}" stroke-width="1.1"/>` +
                       `<rect x="${x0 + bw + gap}" y="${base - r * 0.95}" width="${bw}" height="${r * 0.95}" rx="1.5" fill="${col}" fill-opacity="0.55" stroke="${col}" stroke-width="1.1"/>` +
                       `<rect x="${x0 + (bw + gap) * 2}" y="${base - r * 0.72}" width="${bw}" height="${r * 0.72}" rx="1.5" fill="${col}" fill-opacity="0.75" stroke="${col}" stroke-width="1.1"/>`;
            }
            s = `<g data-prim="icon" data-kind="${esc(nm)}">${boostSw(inner)}</g>`;
          } else {
            const glyph = style === "duotone" ? tile(lighten(baseCol, 0.82)) + fn(baseCol, accent)
              : style === "filled" ? tile(baseCol) + fn("#ffffff", accent || "#ffffff")
              : fn(baseCol, accent);
            s = `<g data-prim="icon" transform="translate(${Number.isFinite(refX) ? refX : num(a.x)}, ${Number.isFinite(refY) ? refY : num(a.y)}) scale(${(sz / 24).toFixed(3)})">${boostSw(glyph)}</g>`;
          }
          break;
        }
        case "illustration": {
          const nm = String(a.kind || a.name || "robot").toLowerCase();
          const fn = ILLUSTRATIONS[nm];
          if (!fn) { errors.push(`L${it.line}: unknown illustration kind ${nm}`); break; }
          const def = ILLUSTRATION_DEFAULTS[nm] || {};
          const size = num(a.size, num(a.w, num(a.h, 96)));
          const sx = num(a.w, size) / 24, sy = num(a.h, size) / 24;
          const scale = Math.min(sx, sy);
          const x = num(a.x, 0), y = num(a.y, 0);
          const c = resolveColor(a.color, theme, def.color || theme.known);
          const ac = resolveColor(a.accent, theme, def.accent || "#1e293b");
          const fl = resolveColor(a.fill, theme, def.fill || "#f8fafc");
          // Keep the rendered stroke near 2px across 48–160px instead of thinning at small sizes.
          const sw = Math.max(0.32, Math.min(1.5, 2.0 / scale));
          const body = fn(c, ac, fl, sw, a).replace(/stroke-width="([\d.]+)"/g, (m, v) => `stroke-width="${Number(v).toFixed(2)}"`);
          const op = a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : "";
          const inner = `<g transform="translate(${x}, ${y}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})" data-prim="illustration" data-kind="${esc(nm)}"${op}>${body}</g>`;
          s = withShadow(inner, a, x, y, x + size, y + size);
          break;
        }
        case "box3d": {
          // Extruded 3D pastel milestone slab (paper teaser / hero pipeline bar style)
          const x = num(a.x), y = num(a.y), w = num(a.w, 160), h = num(a.h, 46), depth = num(a.depth, 10);
          const fl = resolveColor(a.fill, theme, "#dbeafe"), st = resolveColor(a.stroke, theme, tokColor("box3d.stroke", "#1f2937"));
          const topC = resolveColor(a.top, theme, fl), sideC = resolveColor(a.side, theme, fl);
          const sw = num(a.sw, tok("box3d.sw", 1.3)), bsh = a.shadow === "0" ? null : (shadowSpec(a.shadow) || DEFAULT_SHADOW);
          const filt = bsh ? ` filter="url(#${shadowFilter(bsh, x, y - depth, x + w + depth, y + h)})"` : "";
          const topPoly = `${x},${y} ${x+depth},${y-depth} ${x+w+depth},${y-depth} ${x+w},${y}`;
          const sidePoly = `${x+w},${y} ${x+w+depth},${y-depth} ${x+w+depth},${y+h-depth} ${x+w},${y+h}`;
          s = `<g${filt}>` +
              `<polygon points="${topPoly}" fill="${topC}" fill-opacity="0.72" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round" data-prim="box3d"/>` +
              `<polygon points="${sidePoly}" fill="${sideC}" fill-opacity="0.88" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round" data-prim="box3d"/>` +
              `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fl}" stroke="${st}" stroke-width="${sw}" data-prim="box3d"/>`;
          if (a.label) {
            const sz = num(a.label_size, tok("box3d.label_size", 11.5)), lc = resolveColor(a.label_color, theme, tokColor("box3d.label_color", "#0f172a"));
            const ff = textFont(a);
            const parts = String(a.label).split(/\\n|\n/);
            const lh = sz * 1.22, y0 = y + h / 2 - ((parts.length - 1) * lh) / 2 + sz * 0.34;
            s += `<text text-anchor="middle" font-family="${ff}" font-size="${sz}" font-weight="${parseWeight(a.weight, "700")}" fill="${lc}">` +
                 parts.map((pt, i) => `<tspan x="${(x + w / 2).toFixed(1)}" y="${(y0 + i * lh).toFixed(1)}">${renderRichSpans(pt)}</tspan>`).join("") + `</text>`;
          }
          // Optional directional chevron pointer up/down into zones
          if (a.ptr === "up") {
            const px = x + w / 2, py = y - depth;
            s += `<polygon points="${px-12},${py} ${px+12},${py} ${px},${py-12}" fill="${topC}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>`;
          } else if (a.ptr === "down") {
            const px = x + w / 2, py = y + h;
            s += `<polygon points="${px-12},${py} ${px+12},${py} ${px},${py+12}" fill="${fl}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>`;
          }
          s += `</g>`;
          break;
        }
        case "asset": {
          // Hybrid vector + raster sticker/illustration asset (auto-inlined by CLI as base64 data URI)
          const x = num(a.x), y = num(a.y), w = num(a.w, 120), h = num(a.h, 120);
          const fit = a.fit === "cover" ? "xMidYMid slice" : a.fit === "stretch" ? "none" : "xMidYMid meet";
          const src = String(a.src || "");
          const uri = (window._semagramMedia && window._semagramMedia[src]) || (src.startsWith("data:") ? src : src);
          const ash = shadowSpec(a.shadow);
          const frameOn = /^(1|true|yes)$/i.test(String(a.frame ?? "0"));
          const clipMode = String(a.clip || (frameOn ? "round" : "")).toLowerCase();
          if (uri && (uri.startsWith("data:") || uri.endsWith(".png") || uri.endsWith(".jpg") || uri.endsWith(".jpeg") || uri.endsWith(".webp") || uri.endsWith(".svg"))) {
            const cid = clipMode === "round" || clipMode === "circle" ? `cp_${Math.round(x)}_${Math.round(y)}_${Math.round(w)}` : "";
            const clipDef = clipMode === "circle"
              ? `<clipPath id="${cid}"><ellipse cx="${x+w/2}" cy="${y+h/2}" rx="${w/2}" ry="${h/2}"/></clipPath>`
              : clipMode === "round"
              ? `<clipPath id="${cid}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${num(a.rx, 10)}"/></clipPath>`
              : "";
            const cp = cid ? ` clip-path="url(#${cid})"` : "";
            const aOp = a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : "";
            const aBlur = hasBlur(a) ? ` filter="url(#${blurFilterBox(a.blur, x, y, x + w, y + h)})"` : "";
            const slotSem = { photo_sample: "asset_thumbnail", teaser_sample: "asset_thumbnail", data_bitmap: "asset_data", logo: "asset_logo", icon: "asset_logo", illustration: "asset_logo" };
            const sem = a.semantic ? (slotSem[String(a.semantic)] || String(a.semantic)) : "";
            const img = `<image href="${esc(uri)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${fit}"${sem ? ` data-semantic="${esc(sem)}"` : ""}${cp}${aOp}${aBlur}/>`;
            let out = `${clipDef}${ash ? `<g filter="url(#${shadowFilter(ash, x, y, x + w, y + h)})">${img}</g>` : img}`;
            if (frameOn) out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${clipMode === "round" ? num(a.rx, 10) : 0}" fill="none" stroke="${resolveColor(a.frame_color, theme, tokColor("asset.frame_color", "#1e293b"))}" stroke-width="${num(a.frame_sw, tok("asset.frame_sw", 1.2))}" data-prim="asset_frame"/>`;
            const cap = a.caption || a.label;
            if (cap) {
              const csz = num(a.caption_size, tok("text.size", 12)), ccol = resolveColor(a.caption_color, theme, "#334155");
              out += `<text x="${(x + w / 2).toFixed(1)}" y="${(y + h + csz + 4).toFixed(1)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${csz}" fill="${ccol}">${esc(cap)}</text>`;
            }
            s = out;
          } else {
            missingAtoms.add(`asset:${a.name || src || "missing"}`);
            s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#fef3c7" stroke="#d97706" stroke-dasharray="4,3"/>` +
                `<text x="${x+w/2}" y="${y+h/2+3}" text-anchor="middle" font-size="9.5" fill="#92400e">AI Asset: ${esc(a.name || src || "missing")}</text>`;
          }
          break;
        }
        case "logo": {
          // Bundled vector brand mark (Simple Icons path, 24×24). style=mono paints the mark in the
          // brand colour; style=tile|filled puts a white mark on a rounded brand-colour tile.
          const nm = String(a.name || a.brand || a.kind || "").toLowerCase().replace(/\s+/g, "");
          const def = LOGOS[nm];
          const lx = num(a.x), ly = num(a.y), lsz = num(a.size, num(a.w, num(a.h, 24)));
          const lstyle = String(a.style || "mono").toLowerCase();
          const brand = def ? def.color : "#64748b";
          const onTile = lstyle === "tile" || lstyle === "filled";
          const lcol = a.color ? resolveColor(a.color, theme, brand) : (onTile ? "#ffffff" : brand);
          const lrx = num(a.rx, onTile ? lsz * 0.22 : lsz * 0.12);
          const ltf = a.tile_fill ? resolveColor(a.tile_fill, theme, brand) : brand;
          let lbody;
          if (def) {
            if (onTile) {
              const inset = lsz * 0.19;
              lbody = `<rect x="${lx}" y="${ly}" width="${lsz}" height="${lsz}" rx="${lrx.toFixed(1)}" fill="${ltf}"/>` +
                `<g transform="translate(${(lx + inset).toFixed(2)}, ${(ly + inset).toFixed(2)}) scale(${((lsz - inset * 2) / 24).toFixed(4)})"><path d="${def.d}" fill="${lcol}"/></g>`;
            } else {
              lbody = `<g transform="translate(${lx}, ${ly}) scale(${(lsz / 24).toFixed(4)})"><path d="${def.d}" fill="${lcol}"/></g>`;
            }
          } else {
            errors.push(`L${it.line}: unknown logo ${nm || "(empty)"}`);
            lbody = `<rect x="${lx}" y="${ly}" width="${lsz}" height="${lsz}" rx="${lrx.toFixed(1)}" fill="#e2e8f0" stroke="#94a3b8" stroke-dasharray="3,2"/>` +
              `<text x="${(lx + lsz / 2).toFixed(1)}" y="${(ly + lsz * 0.66).toFixed(1)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${(lsz * 0.42).toFixed(1)}" font-weight="700" fill="#475569">${esc((nm || "?").slice(0, 1).toUpperCase())}</text>`;
          }
          if (a.label) {
            const lbsz = num(a.label_size, tok("text.size", 12)), lbc = resolveColor(a.label_color, theme, tokColor("text.color", "ink"));
            const lgap = num(a.label_gap, 3);
            lbody += `<text x="${(lx + lsz / 2).toFixed(1)}" y="${(ly + lsz + lbsz + lgap).toFixed(1)}" text-anchor="middle" font-family="${textFont(a)}" font-size="${lbsz}" fill="${lbc}">${esc(a.label)}</text>`;
          }
          s = withShadow(`<g data-prim="logo" data-brand="${esc(nm)}">${lbody}</g>`, a, lx, ly, lx + lsz, ly + lsz);
          break;
        }
        case "photo": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 120), h = num(a.h, 90);
          const uri = (window._semagramMedia && window._semagramMedia[a.src]) || (a.src && a.src.startsWith("data:") ? a.src : "");
          if (uri) {
            const fit = a.fit === "meet" ? "xMidYMid meet" : a.fit === "stretch" ? "none" : "xMidYMid slice";
            const clipMode = String(a.clip || "").toLowerCase();
            const frameOn = /^(1|true|yes)$/i.test(String(a.frame ?? "0"));
            const rx = num(a.rx, 10);
            const cid = clipMode === "round" || clipMode === "circle" ? `ph_${Math.round(x)}_${Math.round(y)}_${Math.round(w)}_${Math.round(h)}` : "";
            const clipDef = clipMode === "circle"
              ? `<clipPath id="${cid}"><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}"/></clipPath>`
              : clipMode === "round"
              ? `<clipPath id="${cid}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath>`
              : "";
            const slotSem = { photo_sample: "asset_thumbnail", teaser_sample: "asset_thumbnail", data_bitmap: "asset_data", logo: "asset_logo", icon: "asset_logo", illustration: "asset_logo" };
            const sem = a.semantic ? (slotSem[String(a.semantic)] || String(a.semantic)) : "";
            let out = `${clipDef}<image href="${esc(uri)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${fit}"${cid ? ` clip-path="url(#${cid})"` : ""}${sem ? ` data-semantic="${esc(sem)}"` : ""}/>`;
            if (frameOn) out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${clipMode === "round" ? rx : 0}" fill="none" stroke="${resolveColor(a.frame_color, theme, tokColor("asset.frame_color", "#1e293b"))}" stroke-width="${num(a.frame_sw, tok("asset.frame_sw", 1.2))}" data-prim="photo_frame"/>`;
            const cap = a.caption || a.label;
            if (cap) {
              const csz = num(a.caption_size, tok("text.size", 12)), ccol = resolveColor(a.caption_color, theme, "#334155");
              out += `<text x="${(x + w / 2).toFixed(1)}" y="${(y + h + csz + 4).toFixed(1)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${csz}" fill="${ccol}">${esc(cap)}</text>`;
            }
            s = withShadow(out, a, x, y, x + w, y + h);
          } else s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#e2e8f0" stroke="${theme.muted}" stroke-dasharray="4,3"/><text x="${x+w/2}" y="${y+h/2+4}" text-anchor="middle" font-size="11" fill="${theme.muted}">点击顶栏「插图」</text>`;
          break;
        }
        case "radar": {
          // Publication-quality multi-series radar chart (figures4papers style)
          const cx = num(a.cx, num(a.x, 120) + 90), cy = num(a.cy, num(a.y, 120) + 90);
          const rad = num(a.r, 68);
          const axes = (a.axes || "A,B,C,D,E").split(",").map(s => s.trim());
          const k = Math.max(3, axes.length);
          const levels = Math.max(2, num(a.levels, 4));
          const angleAt = i => -Math.PI / 2 + (2 * Math.PI * i) / k;
          // Concentric polygon grid
          for (let lv = 1; lv <= levels; lv++) {
            const rr = (rad * lv) / levels;
            const pts = Array.from({ length: k }, (_, i) => {
              const ang = angleAt(i);
              return `${(cx + Math.cos(ang) * rr).toFixed(1)},${(cy + Math.sin(ang) * rr).toFixed(1)}`;
            }).join(" ");
            s += `<polygon points="${pts}" fill="${lv === levels ? "#f8fafc" : "none"}" stroke="#cbd5e1" stroke-width="${lv === levels ? 1.1 : 0.8}" data-prim="radar"/>`;
          }
          // Spokes + axis labels
          axes.forEach((lbl, i) => {
            const ang = angleAt(i);
            const ex = cx + Math.cos(ang) * rad, ey = cy + Math.sin(ang) * rad;
            const lx = cx + Math.cos(ang) * (rad + 14), ly = cy + Math.sin(ang) * (rad + 14) + 4;
            const ta = Math.abs(Math.cos(ang)) < 0.2 ? "middle" : (Math.cos(ang) > 0 ? "start" : "end");
            s += `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#cbd5e1" stroke-width="0.8"/>`;
            s += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${ta}" font-family="${FONT_SANS}" font-size="${num(a.label_size, 11.5)}" font-weight="600" fill="${theme.ink}">${esc(lbl)}</text>`;
          });
          // Series polygons: "v1,v2,...|#color;v1,v2,...|#color"
          const seriesRaw = (a.series || "0.8,0.7,0.9,0.85,0.75|#2f62b5;0.5,0.55,0.6,0.52,0.48|#94a3b8").split(";");
          seriesRaw.forEach(sr => {
            const [valsStr, colRaw] = sr.split("|");
            const vals = (valsStr || "").split(",").map(v => Math.max(0, Math.min(1, Number(v) || 0)));
            const col = resolveColor(colRaw, theme, "#2f62b5");
            const pts = Array.from({ length: k }, (_, i) => {
              const ang = angleAt(i), v = vals[i] ?? 0;
              return `${(cx + Math.cos(ang) * rad * v).toFixed(1)},${(cy + Math.sin(ang) * rad * v).toFixed(1)}`;
            }).join(" ");
            s += `<polygon points="${pts}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1.8" stroke-linejoin="round" data-prim="radar"/>`;
            vals.forEach((v, i) => {
              if (i >= k) return;
              const ang = angleAt(i);
              s += `<circle cx="${(cx + Math.cos(ang) * rad * v).toFixed(1)}" cy="${(cy + Math.sin(ang) * rad * v).toFixed(1)}" r="3.2" fill="${col}" stroke="#ffffff" stroke-width="0.9" data-prim="radar"/>`;
            });
          });
          break;
        }
        case "donut":
        case "pie": {
          const cx = num(a.cx, num(a.x, 0) + num(a.r, 40)), cy = num(a.cy, num(a.y, 0) + num(a.r, 40));
          const r = Math.max(1, num(a.r, 40));
          const ri = a.ri !== undefined ? Math.max(0, Math.min(r, num(a.ri, 0))) : (it.type === "pie" ? 0 : r * 0.55);
          const vals = String(a.values || "1,1,1,1").split(/[;,\s]+/).map(Number).filter(v => Number.isFinite(v) && v > 0);
          const cols = String(a.colors || "#2f62b5,#e08a3c,#5aa469,#c0504d,#8064a2,#4bacc6").split(",").map(c => c.trim());
          const start = num(a.start, -90), gap = Math.max(0, num(a.gap, 0));
          const st = a.stroke !== undefined ? resolveColor(a.stroke, theme, "#ffffff") : "#ffffff";
          const sw = num(a.sw, 1);
          const labels = a.labels ? String(a.labels).split(",") : null;
          const pct = /^(1|true|yes)$/i.test(String(a.pct ?? ""));
          const total = vals.reduce((p, q) => p + q, 0) || 1;
          const pt = (ang, rad) => [cx + Math.cos(ang * Math.PI / 180) * rad, cy + Math.sin(ang * Math.PI / 180) * rad];
          let acc = start;
          vals.forEach((v, i) => {
            const sweep = (v / total) * 360;
            const a0 = acc + gap / 2, a1 = acc + sweep - gap / 2;
            acc += sweep;
            if (a1 <= a0) return;
            const col = resolveColor(cols[i % cols.length], theme, "#2f62b5");
            const large = a1 - a0 > 180 ? 1 : 0;
            const [ox0, oy0] = pt(a0, r), [ox1, oy1] = pt(a1, r);
            let d = `M ${ox0.toFixed(1)} ${oy0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)}`;
            if (ri > 0) {
              const [ix1, iy1] = pt(a1, ri), [ix0, iy0] = pt(a0, ri);
              d += ` L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${ri} ${ri} 0 ${large} 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z`;
            } else {
              d += ` L ${cx.toFixed(1)} ${cy.toFixed(1)} Z`;
            }
            s += `<path d="${d}" fill="${col}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>`;
            const mid = (a0 + a1) / 2;
            const lr = a.label_out ? r + num(a.label_gap, 12) : (r + ri) / 2;
            const [lx, ly] = pt(mid, lr);
            const txt = labels && labels[i] !== undefined ? labels[i] : (pct ? `${Math.round((v / total) * 100)}%` : "");
            if (txt) {
              const anchor = a.label_out ? (Math.cos(mid * Math.PI / 180) >= 0 ? "start" : "end") : "middle";
              s += `<text x="${lx.toFixed(1)}" y="${(ly + num(a.label_size, 10) * 0.35).toFixed(1)}" text-anchor="${anchor}" font-family="${FONT_SANS}" font-size="${num(a.label_size, 10)}" fill="${resolveColor(a.label_color, theme, theme.ink)}">${esc(txt)}</text>`;
            }
          });
          if (a.center) s += `<text x="${cx.toFixed(1)}" y="${(cy + num(a.center_size, 13) * 0.35).toFixed(1)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${num(a.center_size, 13)}" font-weight="700" fill="${resolveColor(a.center_color, theme, theme.ink)}">${esc(a.center)}</text>`;
          break;
        }
        case "boxplot": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 220), h = num(a.h, 130);
          const rawGroups = String(a.data || "0.62,0.68,0.72,0.78,0.84;0.70,0.75,0.81,0.86,0.92").split(";").map(g => g.split(",").map(Number).filter(Number.isFinite).sort((p, q) => p - q)).filter(g => g.length >= 3);
          if (rawGroups.length) {
            const labs = a.labels ? a.labels.split(",") : rawGroups.map((_, i) => `G${i + 1}`);
            const cols = a.colors ? a.colors.split(",") : ["#64748b", theme.known, theme.clsGreen, theme.query];
            const allV = rawGroups.flat();
            const vMin = Math.min(...allV), vMax = Math.max(...allV);
            const padV = Math.max(1e-4, (vMax - vMin) * 0.14);
            const yLo = vMin - padV, yHi = vMax + padV, span = yHi - yLo;
            const ox = x + 32, oy = y + h - 22, pw = w - 42, ph = h - 32;
            const mapY = (val) => oy - ((val - yLo) / span) * ph;
            const quantile = (arr, q) => {
              const pos = (arr.length - 1) * q, base = Math.floor(pos), rest = pos - base;
              return arr[base + 1] !== undefined ? arr[base] + rest * (arr[base + 1] - arr[base]) : arr[base];
            };
            s += `<line x1="${ox}" y1="${y + 8}" x2="${ox}" y2="${oy}" stroke="${theme.ink}" stroke-width="1.15"/>`;
            s += `<line x1="${ox}" y1="${oy}" x2="${ox + pw}" y2="${oy}" stroke="${theme.ink}" stroke-width="1.15"/>`;
            // Subtle Y-axis min/max ticks
            s += `<text x="${ox - 5}" y="${(mapY(yHi - padV) + 3).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9" fill="${theme.muted}">${(yHi - padV).toFixed(2)}</text>`;
            s += `<text x="${ox - 5}" y="${(mapY(yLo + padV) + 3).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9" fill="${theme.muted}">${(yLo + padV).toFixed(2)}</text>`;
            const slot = pw / rawGroups.length;
            const boxW = Math.min(36, slot * 0.52);
            rawGroups.forEach((arr, idx) => {
              const cx = ox + slot * (idx + 0.5);
              const q1 = quantile(arr, 0.25), med = quantile(arr, 0.5), q3 = quantile(arr, 0.75);
              const mn = arr[0], mx = arr[arr.length - 1];
              const col = resolveColor(cols[idx % cols.length].trim(), theme, "#2563eb");
              // Whisker line + caps
              s += `<line x1="${cx.toFixed(1)}" y1="${mapY(mx).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${mapY(mn).toFixed(1)}" stroke="${col}" stroke-width="1.2"/>`;
              s += `<line x1="${(cx - boxW * 0.3).toFixed(1)}" y1="${mapY(mx).toFixed(1)}" x2="${(cx + boxW * 0.3).toFixed(1)}" y2="${mapY(mx).toFixed(1)}" stroke="${col}" stroke-width="1.2"/>`;
              s += `<line x1="${(cx - boxW * 0.3).toFixed(1)}" y1="${mapY(mn).toFixed(1)}" x2="${(cx + boxW * 0.3).toFixed(1)}" y2="${mapY(mn).toFixed(1)}" stroke="${col}" stroke-width="1.2"/>`;
              // IQR box
              const yTop = mapY(q3), yBot = mapY(q1);
              s += `<rect x="${(cx - boxW / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${boxW.toFixed(1)}" height="${Math.max(2, yBot - yTop).toFixed(1)}" rx="2.5" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1.35" data-prim="boxplot"/>`;
              // Median line
              const yMed = mapY(med);
              s += `<line x1="${(cx - boxW / 2).toFixed(1)}" y1="${yMed.toFixed(1)}" x2="${(cx + boxW / 2).toFixed(1)}" y2="${yMed.toFixed(1)}" stroke="${col}" stroke-width="2.2"/>`;
              // Label
              s += `<text x="${cx.toFixed(1)}" y="${(oy + 14).toFixed(1)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.ink}">${esc((labs[idx] || "").trim())}</text>`;
            });
          }
          break;
        }
        case "bars": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 220), h = num(a.h, 180);
          const vals = (a.values || "40,65,80").split(",").map(Number);
          const errs = a.err ? a.err.split(",").map(Number) : [];
          const labs = a.labels ? a.labels.split(",") : [];
          const cols = a.colors ? a.colors.split(",") : ["#94a3b8", theme.known, theme.query, theme.clsGreen];
          const maxV = Math.max(...vals.map((v, i) => v + (errs[i] || 0))) * 1.12 || 1;
          const blsz = num(a.label_size, tok("bars.label_size", 9.5)), blcol = resolveColor(a.label_color, theme, tokColor("bars.label_color", "muted"));
          const bvalcol = resolveColor(a.value_color, theme, tokColor("bars.value_color", "ink"));
          const bstRaw = String(tok("bars.stroke", "ink")).toLowerCase();
          const bstroke = bstRaw === "none" ? "" : ` stroke="${tokColor("bars.stroke", "ink")}" stroke-width="${num(a.sw, tok("bars.sw", 0.6))}"`;
          const baxis = tokColor("bars.axis", "ink"), baxisSw = num(a.axis_sw, tok("bars.axis_sw", 1.2)), brx = num(a.rx, tok("bars.rx", 2));
          if (String(a.dir || "").toLowerCase() === "h") {
            // Horizontal bars: category labels on the left, value at the bar end.
            const labelW = Math.max(0, num(a.label_w, 46));
            const hox = x + labelW, hoy = y + 8, hpw = Math.max(1, w - labelW - 10), hph = h - 16;
            const hstep = hph / vals.length, hbh = hstep * 0.62;
            s += `<line x1="${hox}" y1="${hoy}" x2="${hox}" y2="${hoy + hph}" stroke="${baxis}" stroke-width="${baxisSw}" data-prim="bars"/>`;
            vals.forEach((v, i) => {
              const bwid = (v / maxV) * hpw, by = hoy + i * hstep + (hstep - hbh) / 2;
              s += `<rect x="${hox}" y="${by.toFixed(1)}" width="${bwid.toFixed(1)}" height="${hbh.toFixed(1)}" rx="${brx}" fill="${cols[i % cols.length]}"${bstroke} data-prim="bars"/>`;
              if (!/^(0|false|no)$/i.test(String(a.value_labels ?? ""))) s += `<text x="${(hox + bwid + 4).toFixed(1)}" y="${(by + hbh / 2 + 3.2).toFixed(1)}" font-size="${blsz}" font-weight="600" fill="${bvalcol}">${v}</text>`;
              if (labs[i]) s += `<text x="${hox - 5}" y="${(by + hbh / 2 + 3.2).toFixed(1)}" text-anchor="end" font-size="${blsz}" fill="${blcol}">${esc(labs[i])}</text>`;
            });
            break;
          }
          const ox = x + 28, oy = y + h - 22, pw = w - 36, ph = h - 32;
          s += `<line x1="${ox}" y1="${y+6}" x2="${ox}" y2="${oy}" stroke="${baxis}" stroke-width="${baxisSw}" data-prim="bars"/>`;
          s += `<line x1="${ox}" y1="${oy}" x2="${ox+pw}" y2="${oy}" stroke="${baxis}" stroke-width="${baxisSw}" data-prim="bars"/>`;
          const step = pw / vals.length, bw = step * 0.62;
          vals.forEach((v, i) => {
            const bh = (v / maxV) * ph, bx = ox + i * step + (step - bw) / 2, by = oy - bh;
            s += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${brx}" fill="${cols[i % cols.length]}"${bstroke} data-prim="bars"/>`;
            if (errs[i]) {
              const eh = (errs[i] / maxV) * ph, mx = bx + bw / 2;
              s += `<line x1="${mx}" y1="${by-eh}" x2="${mx}" y2="${by+eh}" stroke="${baxis}" stroke-width="${baxisSw}"/><line x1="${mx-4}" y1="${by-eh}" x2="${mx+4}" y2="${by-eh}" stroke="${baxis}" stroke-width="${baxisSw}"/>`;
            }
            if (!/^(0|false|no)$/i.test(String(a.value_labels ?? ""))) s += `<text x="${(bx + bw / 2).toFixed(1)}" y="${(by - 5 - (errs[i] ? (errs[i]/maxV)*ph : 0)).toFixed(1)}" text-anchor="middle" font-size="${blsz}" font-weight="600" fill="${bvalcol}">${v}</text>`;
            if (labs[i]) s += `<text x="${(bx + bw / 2).toFixed(1)}" y="${oy + 14}" text-anchor="middle" font-size="${blsz}" fill="${blcol}">${esc(labs[i])}</text>`;
          });
          break;
        }
        case "grouped_bars": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 320), h = num(a.h, 200);
          const parseSeries = (raw) => String(raw || "").split(";").map(p => p.trim()).filter(Boolean).map(p => {
            const seg = p.split(":");
            const name = seg.length >= 2 ? seg[0].trim() : "";
            const vals = (seg.length >= 2 ? seg[1] : seg[0]).split(",").map(v => Number(v.trim())).filter(Number.isFinite);
            const color = seg.length >= 3 ? seg[2].trim() : "";
            return { name, vals, color };
          }).filter(sr => sr.vals.length);
          const series = parseSeries(a.series || "D1:78.4,75.2,76.8;D2:70.1,72.3,74.5");
          if (!series.length) { errors.push(`L${it.line}: grouped_bars needs series="name:v1,v2;..."`); break; }
          const nGroups = Math.max(...series.map(sr => sr.vals.length));
          const groups = a.groups ? String(a.groups).split(",").map(g => g.trim()) : Array.from({ length: nGroups }, (_, i) => String(i + 1));
          const parseErrs = () => {
            const raw = a.err;
            if (raw === undefined || raw === null || String(raw).trim() === "") return series.map(() => []);
            const txt = String(raw).trim();
            if (txt.includes(":")) {
              const map = new Map();
              txt.split(";").forEach(part => { const seg = part.split(":"); if (seg.length >= 2) map.set(seg[0].trim(), seg[1].split(",").map(Number)); });
              return series.map(sr => sr.vals.map((_, i) => { const v = map.get(sr.name)?.[i]; return Number.isFinite(v) ? v : 0; }));
            }
            const parts = txt.split(";").map(p => p.trim()).filter(Boolean);
            if (parts.length === series.length && parts.length > 1) {
              return series.map((sr, si) => sr.vals.map((_, i) => { const v = parts[si].split(",").map(Number)[i]; return Number.isFinite(v) ? v : 0; }));
            }
            const flat = txt.split(/[;,]/).map(Number).filter(Number.isFinite);
            if (flat.length === 1) return series.map(sr => sr.vals.map(() => flat[0]));
            let k = 0;
            return series.map(sr => sr.vals.map(() => { const v = flat[k++]; return Number.isFinite(v) ? v : 0; }));
          };
          const errs = parseErrs();
          const palette = [theme.known, theme.query, theme.clsGreen, "#b45309", "#7c3aed", "#0891b2", "#be123c", "#4d7c0f"];
          const customCols = a.colors ? String(a.colors).split(",").map(c => c.trim()).filter(Boolean) : [];
          const cols = series.map((sr, i) => resolveColor(sr.color || customCols[i % Math.max(1, customCols.length)] || palette[i % palette.length], theme, palette[i % palette.length]));
          const labelSize = num(a.label_size, tok("grouped_bars.label_size", 9.5)), labelCol = resolveColor(a.label_color, theme, tokColor("grouped_bars.label_color", "muted"));
          const gbvalcol = resolveColor(a.value_color, theme, tokColor("grouped_bars.value_color", "ink"));
          const gbstRaw = String(tok("grouped_bars.stroke", "ink")).toLowerCase();
          const gbstroke = gbstRaw === "none" ? "" : ` stroke="${tokColor("grouped_bars.stroke", "ink")}" stroke-width="${num(a.sw, tok("grouped_bars.sw", 0.5))}"`;
          const gbaxis = tokColor("grouped_bars.axis", "ink"), gbaxisSw = num(a.axis_sw, tok("grouped_bars.axis_sw", 1.2)), gbrx = num(a.rx, tok("grouped_bars.rx", 1.5)), gbgrid = tokColor("grouped_bars.grid", "#e2e8f0");
          const showValues = /^(1|true|yes|on)$/i.test(String(a.value_labels ?? "0"));
          const showGrid = /^(1|true|yes|on)$/i.test(String(a.grid ?? "0"));
          const showLegend = /^(1|true|yes|on)$/i.test(String(a.legend ?? "0"));
          const ylabel = a.ylabel ? String(a.ylabel) : "";
          const right = 12, top = showLegend ? 26 : 12, bottom = 24;
          let maxV = 0;
          series.forEach((sr, si) => sr.vals.forEach((v, gi) => { maxV = Math.max(maxV, v + (errs[si][gi] || 0)); }));
          let ymax = a.ymax !== undefined ? num(a.ymax, 0) : maxV * 1.12;
          if (!(ymax > 0)) ymax = maxV > 0 ? maxV * 1.12 : 1;
          const fmtTick = (v) => {
            const t = Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
            return t.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
          };
          const fmtVal = (v) => String(Number(v.toFixed(2)));
          const nTicks = Math.max(2, Math.min(8, Math.round(num(a.yticks, 5))));
          const tickVals = Array.from({ length: nTicks }, (_, k) => (ymax * k) / (nTicks - 1));
          const tickW = Math.max(...tickVals.map(tv => measureW(fmtTick(tv), labelSize, FONT_SANS)));
          const ylSpace = ylabel ? labelSize + 8 : 0;
          const left = Math.max(30, num(a.left, 34), tickW + 5 + ylSpace + (ylabel ? 6 : 8));
          const ox = x + left, oy = y + h - bottom, pw = Math.max(10, w - left - right), ph = Math.max(10, h - top - bottom);
          const mapY = (v) => oy - (v / ymax) * ph;
          for (let k = 0; k < nTicks; k++) {
            const tv = tickVals[k], ty = mapY(tv);
            if (showGrid && k > 0) s += `<line x1="${ox.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${(ox + pw).toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${gbgrid}" stroke-width="0.8"/>`;
            s += `<line x1="${(ox - 3).toFixed(1)}" y1="${ty.toFixed(1)}" x2="${ox.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${gbaxis}" stroke-width="0.8"/>`;
            s += `<text x="${(ox - 5).toFixed(1)}" y="${(ty + labelSize * 0.35).toFixed(1)}" text-anchor="end" font-size="${labelSize}" fill="${labelCol}">${fmtTick(tv)}</text>`;
          }
          s += `<line x1="${ox.toFixed(1)}" y1="${(y + top - 4).toFixed(1)}" x2="${ox.toFixed(1)}" y2="${oy.toFixed(1)}" stroke="${gbaxis}" stroke-width="${gbaxisSw}"/>`;
          s += `<line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${(ox + pw).toFixed(1)}" y2="${oy.toFixed(1)}" stroke="${gbaxis}" stroke-width="${gbaxisSw}"/>`;
          const slot = pw / nGroups, groupW = slot * 0.74, barW = Math.max(1, groupW / series.length);
          for (let gi = 0; gi < nGroups; gi++) {
            const gx = ox + gi * slot + (slot - groupW) / 2;
            for (let si = 0; si < series.length; si++) {
              const v = series[si].vals[gi];
              if (!Number.isFinite(v)) continue;
              const bx = gx + si * barW, by = mapY(v), bh = Math.max(0, oy - by), bw = Math.max(1, barW - 1);
              s += `<rect data-prim="bars" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${gbrx}" fill="${cols[si]}"${gbstroke}/>`;
              const ev = errs[si][gi] || 0;
              if (ev > 0) {
                const eTop = mapY(v + ev), eBot = mapY(Math.max(0, v - ev)), mx = bx + bw / 2;
                s += `<line x1="${mx.toFixed(1)}" y1="${eTop.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${eBot.toFixed(1)}" stroke="${gbaxis}" stroke-width="${gbaxisSw}"/>`;
                s += `<line x1="${(mx - 3.5).toFixed(1)}" y1="${eTop.toFixed(1)}" x2="${(mx + 3.5).toFixed(1)}" y2="${eTop.toFixed(1)}" stroke="${gbaxis}" stroke-width="${gbaxisSw}"/>`;
                s += `<line x1="${(mx - 3.5).toFixed(1)}" y1="${eBot.toFixed(1)}" x2="${(mx + 3.5).toFixed(1)}" y2="${eBot.toFixed(1)}" stroke="${gbaxis}" stroke-width="${gbaxisSw}"/>`;
              }
              if (showValues) s += `<text x="${(bx + bw / 2).toFixed(1)}" y="${(mapY(v + ev) - 4).toFixed(1)}" text-anchor="middle" font-size="${labelSize}" font-weight="600" fill="${gbvalcol}">${fmtVal(v)}</text>`;
            }
            if (groups[gi]) s += `<text x="${(ox + gi * slot + slot / 2).toFixed(1)}" y="${(oy + 14).toFixed(1)}" text-anchor="middle" font-size="${labelSize}" fill="${labelCol}">${esc(groups[gi])}</text>`;
          }
          if (ylabel) s += `<text transform="translate(${(x + 4 + labelSize / 2).toFixed(1)}, ${(y + top + ph / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" font-size="${labelSize}" fill="${labelCol}">${esc(ylabel)}</text>`;
          if (showLegend) {
            let lx = ox + pw;
            const ly = y + 12;
            for (let si = series.length - 1; si >= 0; si--) {
              const nm = series[si].name || `S${si + 1}`;
              const tw = measureW(nm, labelSize, FONT_SANS);
              lx -= tw;
              s += `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" font-size="${labelSize}" fill="${labelCol}">${esc(nm)}</text>`;
              lx -= 12;
              s += `<rect x="${lx.toFixed(1)}" y="${(ly - 5).toFixed(1)}" width="9" height="9" rx="1.5" fill="${cols[si]}"/>`;
              lx -= 10;
            }
          }
          break;
        }
        case "curve": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 240), h = num(a.h, 180);
          const clsz = num(a.label_size, tok("curve.label_size", 9.5)), clcol = resolveColor(a.label_color, theme, tokColor("curve.label_color", "muted"));
          const seriesRaw = a.series !== undefined ? String(a.series) : "";
          const palette = [theme.known, theme.query, theme.clsGreen, "#b45309", "#7c3aed", "#0891b2", "#be123c", "#4d7c0f"];
          const customCols = a.colors ? String(a.colors).split(",").map(c => c.trim()).filter(Boolean) : [];
          let series;
          if (seriesRaw.trim()) {
            series = seriesRaw.split(";").map(p => p.trim()).filter(Boolean).map((p, i) => {
              const seg = p.split(":");
              const name = seg.length >= 2 ? seg[0].trim() : `S${i + 1}`;
              const vals = (seg.length >= 2 ? seg[1] : seg[0]).split(",").map(v => Number(v.trim())).filter(Number.isFinite);
              const color = seg.length >= 3 && seg[2].trim() ? seg[2].trim() : (customCols[i % Math.max(1, customCols.length)] || palette[i % palette.length]);
              return { name, vals, color: resolveColor(color, theme, palette[i % palette.length]) };
            }).filter(sr => sr.vals.length);
          } else {
            const vals = (a.values || "0.9,0.6,0.4,0.3").split(",").map(Number);
            series = [{ name: a.label ? String(a.label) : "", vals, color: resolveColor(a.color, theme, theme.clsGreen) }];
          }
          if (!series.length) { errors.push(`L${it.line}: curve needs values= or series="name:v1,v2;..."`); break; }
          const multi = seriesRaw.trim() !== "";
          const ci = a.ci ? a.ci.split(",").map(Number) : [];
          const labs = a.labels ? a.labels.split(",") : [];
          const showAxes = !/^(0|false|no|off)$/i.test(String(a.axes ?? "1"));
          const showLegend = /^(1|true|yes|on)$/i.test(String(a.legend ?? "0"));
          const showMarker = !/^(0|false|no)$/i.test(String(a.marker ?? "1"));
          const markerR = Math.max(0, num(a.marker_r, num(a.marker_size, 3)));
          const lineSw = Math.max(0.1, num(a.line_sw, num(a.sw, 2.2)));
          const markerStroke = a.marker_stroke === undefined ? tok("curve.marker_stroke", "#ffffff") : (String(a.marker_stroke).toLowerCase() === "none" ? "" : resolveColor(a.marker_stroke, theme, "#fff"));
          const oy = y + h - 22, ph = h - 32 - (showLegend ? 16 : 0);
          const explicitMin = a.ymin !== undefined && a.ymin !== "", explicitMax = a.ymax !== undefined && a.ymax !== "";
          let ymin, ymax;
          if (explicitMin || explicitMax) {
            const all = series.flatMap(sr => sr.vals);
            ymin = explicitMin ? num(a.ymin) : Math.min(...all);
            ymax = explicitMax ? num(a.ymax) : Math.max(...all);
          } else if (multi) {
            const all = series.flatMap(sr => sr.vals);
            const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || Math.max(1e-6, Math.abs(hi) || 1);
            ymin = lo - span * 0.08; ymax = hi + span * 0.08;
          } else {
            ymin = 0;
            ymax = Math.max(...series[0].vals.map((v, i) => v + (ci[i] || 0))) * 1.1 || 1;
          }
          if (!(ymax > ymin)) ymax = ymin + 1;
          const fmtTick = (v) => {
            const t = Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
            return t.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
          };
          const ytickRaw = a.yticks ?? a.y_ticks;
          let yTicks = null;
          if (ytickRaw !== undefined && ytickRaw !== null && String(ytickRaw).trim() !== "") {
            const raw = String(ytickRaw).trim();
            const n = Math.max(2, Math.min(10, Math.round(Number(raw))));
            yTicks = /^[\d.]+$/.test(raw)
              ? Array.from({ length: n }, (_, i) => ymin + ((ymax - ymin) * i) / (n - 1))
              : raw.split(",").map(Number).filter(Number.isFinite);
          }
          const tickW = yTicks && yTicks.length ? Math.max(...yTicks.map(tv => measureW(fmtTick(tv), clsz, FONT_SANS))) : 0;
          const ylSpace = a.ylabel ? clsz + 8 : 0;
          const leftPad = Math.max(32, (tickW ? tickW + 5 : 0) + ylSpace + (a.ylabel ? 6 : 8));
          const ox = x + leftPad, pw = Math.max(10, w - leftPad - 10);
          const mapY = (v) => oy - ((v - ymin) / (ymax - ymin)) * ph;
          if (showAxes) s += `<line x1="${ox}" y1="${y+6}" x2="${ox}" y2="${oy}" stroke="${tokColor("curve.axis", "ink")}" stroke-width="${num(a.axis_sw, tok("curve.axis_sw", 1.2))}" data-prim="curve"/><line x1="${ox}" y1="${oy}" x2="${ox+pw}" y2="${oy}" stroke="${tokColor("curve.axis", "ink")}" stroke-width="${num(a.axis_sw, tok("curve.axis_sw", 1.2))}" data-prim="curve"/>`;
          if (yTicks) {
            for (const tv of yTicks) {
              const ty = mapY(tv);
              s += `<line x1="${(ox - 3).toFixed(1)}" y1="${ty.toFixed(1)}" x2="${ox}" y2="${ty.toFixed(1)}" stroke="${tokColor("curve.axis", "ink")}" stroke-width="0.8" data-prim="curve"/>`;
              s += `<text x="${(ox - 5).toFixed(1)}" y="${(ty + clsz * 0.35).toFixed(1)}" text-anchor="end" font-size="${clsz}" fill="${clcol}">${fmtTick(tv)}</text>`;
            }
          }
          series.forEach((sr, si) => {
            const vals = sr.vals;
            const pts = vals.map((v, i) => [ox + (i / Math.max(1, vals.length - 1)) * pw, mapY(v)]);
            if (si === 0 && ci.length === vals.length) {
              const up = vals.map((v, i) => `${pts[i][0].toFixed(1)},${mapY(v + ci[i]).toFixed(1)}`);
              const dn = vals.map((v, i) => `${pts[i][0].toFixed(1)},${mapY(Math.max(ymin, v - ci[i])).toFixed(1)}`).reverse();
              s += `<polygon points="${up.concat(dn).join(" ")}" fill="${sr.color}" fill-opacity="0.22" data-prim="curve"/>`;
            }
            s += `<polyline points="${pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ")}" fill="none" stroke="${sr.color}" stroke-width="${lineSw}" data-prim="curve"/>`;
            pts.forEach((p, i) => {
              if (showMarker && markerR > 0) s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${markerR}" fill="${sr.color}"${markerStroke ? ` stroke="${markerStroke}" stroke-width="${num(a.marker_sw, tok("curve.marker_sw", 0.9))}" data-prim="curve"` : " data-prim=\"curve\""}/>`;
              if (si === 0 && labs[i]) s += `<text x="${p[0].toFixed(1)}" y="${oy + 14}" text-anchor="middle" font-size="${clsz}" fill="${clcol}">${esc(labs[i])}</text>`;
            });
          });
          if (showLegend) {
            let lx = ox + pw;
            const ly = y + 12;
            for (let si = series.length - 1; si >= 0; si--) {
              const nm = series[si].name || `S${si + 1}`;
              const tw = measureW(nm, clsz, FONT_SANS);
              lx -= tw;
              s += `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" font-size="${clsz}" fill="${clcol}">${esc(nm)}</text>`;
              lx -= 16;
              s += `<line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${(lx + 12).toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${series[si].color}" stroke-width="${lineSw}"/>`;
              lx -= 8;
            }
          }
          if (a.xlabel) s += `<text x="${(ox + pw / 2).toFixed(1)}" y="${oy + 26}" text-anchor="middle" font-size="${clsz}" fill="${clcol}">${esc(a.xlabel)}</text>`;
          if (a.ylabel) s += `<text transform="translate(${(x + 4 + clsz / 2).toFixed(1)}, ${(y + ph / 2 + 6).toFixed(1)}) rotate(-90)" text-anchor="middle" font-size="${clsz}" fill="${clcol}">${esc(a.ylabel)}</text>`;
          break;
        }
        case "tokens": {
          // A row of token chips: the token sequence is the most repeated micro-visual in
          // architecture figures, so it is one atom instead of N rect+text pairs.
          const tx0 = num(a.x), ty0 = num(a.y), tw = num(a.w, 34), th = num(a.h, 20), tgap = num(a.gap, 4), trx = num(a.rx, tok("tokens.rx", 4));
          const titems = String(a.items || a.labels || "x_1,x_2,x_3").split(",").map(v => v.trim()).filter(Boolean);
          const tcols = a.item_colors
            ? String(a.item_colors).split(",").map(c => c.trim()).filter(Boolean).map(c => resolveColor(c, theme, "#e0f2fe"))
            : a.colors ? String(a.colors).split(",").map(c => c.trim()).filter(Boolean) : [resolveColor(a.fill, theme, "#e0f2fe")];
          const tst = a.stroke === "none" ? "none" : resolveColor(a.stroke, theme, tokColor("tokens.stroke", "ink")), tsw = num(a.sw, tok("tokens.sw", 1.2));
          const tsz = num(a.size, tok("tokens.size", 10.5)), tcol = resolveColor(a.color, theme, tokColor("tokens.color", "ink")), tff = textFont(a);
          titems.forEach((t, i) => {
            const bx = tx0 + i * (tw + tgap);
            s += `<rect x="${bx.toFixed(1)}" y="${ty0.toFixed(1)}" width="${tw}" height="${th}" rx="${trx}" fill="${tcols[i % tcols.length]}" stroke="${tst}" stroke-width="${tsw}"/>`;
            s += `<text x="${(bx + tw / 2).toFixed(1)}" y="${(ty0 + th / 2 + tsz * 0.36).toFixed(1)}" text-anchor="middle" font-family="${tff}" font-size="${tsz}" fill="${tcol}">${esc(t)}</text>`;
          });
          break;
        }
        case "legend": {
          // Legend row/column: a colour sample (swatch|line|dot) plus its label, so a figure can
          // name its palette once instead of repeating labels inside the diagram.
          const lx = num(a.x), ly = num(a.y), ldir = String(a.dir || "row").toLowerCase();
          const litems = String(a.items || a.labels || "").split(",").map(v => v.trim()).filter(Boolean);
          const lcols = String(a.colors || a.item_colors || "known,emerging,query").split(",").map(v => v.trim()).filter(Boolean).map(v => resolveColor(v, theme, "#e0f2fe"));
          const lsz = num(a.size, tok("legend.size", 11)), lcol = resolveColor(a.color, theme, tokColor("legend.color", "ink"));
          const lshape = String(a.shape || "swatch").toLowerCase();
          const lsw0 = num(a.swatch, lsz * 0.95), lgap = num(a.gap, lsz * 0.45), litem = num(a.item_gap, lsz * 1.4);
          const lst = a.stroke === "none" ? "none" : resolveColor(a.stroke, theme, tokColor("legend.stroke", "#1e293b")), lsw = num(a.sw, tok("legend.sw", 1));
          const lff = textFont(a), lwt = parseWeight(a.weight, "400");
          // shape=icon keys: `icons="snowflake,flame"` draws each key with the bundled icon set,
          // tinted by `colors` (default theme ink) — e.g. ❄ frozen / 🔥 trainable legends.
          const licons = String(a.icons || "").split(",").map(v => v.trim().toLowerCase());
          const sample = (col, sx, cy, i) => {
            if (lshape === "icon") {
              const fn = ICONS[licons[i] || "check"] || ICONS.check;
              const k = lsw0 / 24;
              return `<g data-prim="icon" transform="translate(${f2(sx)}, ${f2(cy - lsw0 / 2)}) scale(${k.toFixed(4)})">${fn(col)}</g>`;
            }
            if (lshape === "line") return `<line x1="${f2(sx)}" y1="${f2(cy)}" x2="${f2(sx + lsw0)}" y2="${f2(cy)}" stroke="${col}" stroke-width="${Math.max(1.4, lsw * 1.6).toFixed(1)}" stroke-linecap="round"/>`;
            if (lshape === "dot") return `<circle cx="${f2(sx + lsw0 / 2)}" cy="${f2(cy)}" r="${f2(lsw0 * 0.34)}" fill="${col}"${lst !== "none" ? ` stroke="${lst}" stroke-width="${lsw}"` : ""}/>`;
            return `<rect x="${f2(sx)}" y="${f2(cy - lsw0 * 0.36)}" width="${f2(lsw0)}" height="${f2(lsw0 * 0.72)}" rx="${f2(num(a.rx, 0))}" fill="${col}"${lst !== "none" ? ` stroke="${lst}" stroke-width="${lsw}"` : ""}/>`;
          };
          let cursor = 0;
          litems.forEach((it, i) => {
            const col = lcols[i % lcols.length];
            if (ldir === "col") {
              const yy = ly + cursor, cy = yy + lsz * 0.32;
              s += sample(col, lx, cy, i) + `<text x="${f2(lx + lsw0 + lgap)}" y="${f2(yy + lsz * 0.9)}" font-family="${lff}" font-size="${lsz}" font-weight="${lwt}" fill="${lcol}">${esc(it)}</text>`;
              cursor += lsz * num(a.lh, 1.5);
            } else {
              const xx = lx + cursor, cy = ly + lsz * 0.32;
              s += sample(col, xx, cy, i) + `<text x="${f2(xx + lsw0 + lgap)}" y="${f2(ly + lsz * 0.9)}" font-family="${lff}" font-size="${lsz}" font-weight="${lwt}" fill="${lcol}">${esc(it)}</text>`;
              cursor += lsw0 + lgap + measureW(it, lsz, lff, lwt) + litem;
            }
          });
          break;
        }
        case "dot_row": {
          // A row of dots for packet/token/sequence diagrams: n editable circles, optional
          // active indices (1-based) and labels under each dot.
          const dx0 = num(a.x), dy0 = num(a.y), dn = Math.max(1, Math.min(60, Math.round(num(a.n, 5))));
          const dr = Math.max(1, num(a.r, 5)), dgap = num(a.gap, 14);
          const dcols = String(a.colors || "#cbd5e1").split(",").map(v => v.trim()).filter(Boolean).map(v => resolveColor(v, theme, "#cbd5e1"));
          const dactCol = resolveColor(a.active_color, theme, "#1d4ed8");
          const dact = new Set(String(a.active || "").split(",").map(v => Number(v.trim())).filter(Number.isFinite));
          const dst = a.stroke === "none" ? "none" : resolveColor(a.stroke, theme, tokColor("dot_row.stroke", "#1e293b")), dsw = num(a.sw, tok("dot_row.sw", 1.2));
          const dlabs = a.labels ? String(a.labels).split(",").map(v => v.trim()) : [];
          const dlsz = num(a.label_size, tok("dot_row.label_size", 10.5)), dlcol = resolveColor(a.label_color, theme, tokColor("dot_row.label_color", "#475569")), dff = textFont(a);
          for (let i = 0; i < dn; i++) {
            const cx = dx0 + i * dgap, cy = dy0;
            const fill = dact.has(i + 1) ? dactCol : dcols[i % dcols.length];
            s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dr}" fill="${fill}"${dst !== "none" ? ` stroke="${dst}" stroke-width="${dsw}"` : ""}/>`;
            if (dlabs[i]) s += `<text x="${cx.toFixed(1)}" y="${(cy + dr + dlsz + 3).toFixed(1)}" text-anchor="middle" font-family="${dff}" font-size="${dlsz}" fill="${dlcol}">${esc(dlabs[i])}</text>`;
          }
          break;
        }
        case "chip_row": {
          // A row of coloured chips (token/field/tag sequence): rounded rect + centred text.
          const cx0 = num(a.x), cy0 = num(a.y), cw = num(a.w, 44), ch = num(a.h, 22), cgap = num(a.gap, 6), crx = num(a.rx, tok("chip_row.rx", 6));
          const citems = String(a.items || a.labels || "a,b,c").split(",").map(v => v.trim()).filter(Boolean);
          const ccolsRaw = a.colors || a.item_colors;
          const ccols = ccolsRaw ? String(ccolsRaw).split(",").map(v => v.trim()).filter(Boolean).map(v => resolveColor(v, theme, "#e0f2fe")) : [resolveColor(a.fill, theme, "#e0f2fe")];
          const cst = a.stroke === "none" ? "none" : resolveColor(a.stroke, theme, tokColor("chip_row.stroke", "#1e293b")), csw = num(a.sw, tok("chip_row.sw", 1.2));
          const csz = num(a.size, tok("chip_row.size", 11)), ccol = resolveColor(a.color, theme, tokColor("chip_row.color", "#111827")), cff = textFont(a), cwt = parseWeight(a.weight, "600");
          citems.forEach((t, i) => {
            const bx = cx0 + i * (cw + cgap);
            s += `<rect x="${bx.toFixed(1)}" y="${cy0.toFixed(1)}" width="${cw}" height="${ch}" rx="${crx}" fill="${ccols[i % ccols.length]}"${cst !== "none" ? ` stroke="${cst}" stroke-width="${csw}"` : ""}/>`;
            s += `<text x="${(bx + cw / 2).toFixed(1)}" y="${(cy0 + ch / 2 + csz * 0.35).toFixed(1)}" text-anchor="middle" font-family="${cff}" font-size="${csz}" font-weight="${cwt}" fill="${ccol}">${esc(t)}</text>`;
          });
          break;
        }
        case "code": {
          // Monospace code block with line numbers and light syntax colouring (a real paper artifact).
          const x = num(a.x), y = num(a.y), w = num(a.w, 260), h = num(a.h, 0);
          const csz = num(a.size, tok("code.size", 11)), lh = csz * 1.32, pad = num(a.pad, 9);
          const rawLines = String(a.lines || a.code || "").split(/\\n|\n/);
          const lines = rawLines.length ? rawLines : [""];
          const titleH = a.title ? csz * 1.9 : 0;
          const boxH = h > 0 ? h : titleH + pad * 2 + lines.length * lh;
          const cfill = resolveColor(a.fill, theme, tokColor("code.fill", "#f8fafc")), cst = a.stroke === "none" ? "none" : resolveColor(a.stroke, theme, tokColor("code.stroke", "#cbd5e1")), csw = num(a.sw, tok("code.sw", 1)), crx = num(a.rx, tok("code.rx", 6));
          const mono = "Consolas, 'Courier New', monospace";
          const kw = new Set(["def", "return", "for", "if", "else", "elif", "import", "from", "class", "while", "in", "not", "and", "or", "None", "True", "False", "lambda", "with", "as", "yield", "try", "except", "raise", "pass", "break", "continue", "self"]);
          const colorLine = (ln) => {
            const out = [];
            let i = 0;
            while (i < ln.length) {
              const ch = ln[i];
              if (ch === "#") { out.push(`<tspan fill="${tokColor("code.comment_color", "#64748b")}">${esc(ln.slice(i))}</tspan>`); break; }
              if (ch === '"' || ch === "'") {
                let j = i + 1; while (j < ln.length && ln[j] !== ch) j++;
                out.push(`<tspan fill="${tokColor("code.string_color", "#0f766e")}">${esc(ln.slice(i, Math.min(ln.length, j + 1)))}</tspan>`);
                i = Math.min(ln.length, j + 1); continue;
              }
              if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z_]/.test(ln[i - 1]))) {
                let j = i; while (j < ln.length && /[0-9._]/.test(ln[j])) j++;
                out.push(`<tspan fill="${tokColor("code.number_color", "#b45309")}">${esc(ln.slice(i, j))}</tspan>`); i = j; continue;
              }
              if (/[A-Za-z_]/.test(ch)) {
                let j = i; while (j < ln.length && /[A-Za-z0-9_]/.test(ln[j])) j++;
                const word = ln.slice(i, j);
                out.push(kw.has(word) ? `<tspan fill="${tokColor("code.keyword_color", "#1d4ed8")}" font-weight="700">${esc(word)}</tspan>` : esc(word));
                i = j; continue;
              }
              out.push(esc(ch)); i++;
            }
            return out.join("");
          };
          let cs = `<rect x="${x}" y="${y}" width="${w}" height="${boxH.toFixed(1)}" rx="${crx}" fill="${cfill}"${cst !== "none" ? ` stroke="${cst}" stroke-width="${csw}"` : ""}/>`;
          if (a.title) {
            const tfill = resolveColor(a.title_fill, theme, tokColor("code.title_fill", "#e2e8f0"));
            cs += `<rect x="${x}" y="${y}" width="${w}" height="${titleH.toFixed(1)}" rx="${crx}" fill="${tfill}"/>` +
              `<rect x="${x}" y="${(y + titleH / 2).toFixed(1)}" width="${w}" height="${(titleH / 2).toFixed(1)}" fill="${tfill}"/>` +
              `<text x="${(x + pad).toFixed(1)}" y="${(y + titleH * 0.68).toFixed(1)}" font-family="${mono}" font-size="${(csz * 0.92).toFixed(1)}" font-weight="700" fill="${tokColor("code.title_color", "#334155")}">${esc(a.title)}</text>`;
          }
          const numW = a.line_numbers === "0" ? 0 : csz * 1.9;
          const tcol = resolveColor(a.color, theme, tokColor("code.color", "#1e293b"));
          lines.forEach((ln, i) => {
            const ly = y + titleH + pad + csz * 0.82 + i * lh;
            if (numW) cs += `<text x="${(x + pad + numW - csz * 0.7).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="end" font-family="${mono}" font-size="${(csz * 0.88).toFixed(1)}" fill="${tokColor("code.lineno_color", "#94a3b8")}">${i + 1}</text>`;
            cs += `<text x="${(x + pad + numW).toFixed(1)}" y="${ly.toFixed(1)}" font-family="${mono}" font-size="${csz}" fill="${tcol}" xml:space="preserve">${colorLine(ln)}</text>`;
          });
          s = withShadow(cs, a, x, y, x + w, y + boxH);
          break;
        }
        case "table": {
          // Data table: header row + zebra rows + thin grid (a real paper artifact).
          const x = num(a.x), y = num(a.y), w = num(a.w, 300);
          const cols = String(a.cols || a.columns || "").split(",").map(v => v.trim()).filter(Boolean);
          const rowsRaw = String(a.rows || a.data || "").split(";").map(v => v.trim()).filter(Boolean);
          const rows = rowsRaw.map(r => r.split("|").map(c => c.trim()));
          const ncol = Math.max(cols.length, ...rows.map(r => r.length), 1);
          const tsz = num(a.size, tok("table.size", 11)), rh = num(a.row_h, tsz * 2.0), pad = num(a.pad, 6);
          const header = a.header !== "0" && cols.length > 0;
          const nrow = rows.length + (header ? 1 : 0);
          const boxH = num(a.h, nrow * rh);
          const cw = w / ncol;
          const tfill = resolveColor(a.fill, theme, tokColor("table.fill", "#ffffff")), hfill = resolveColor(a.header_fill, theme, tokColor("table.header_fill", "#e2e8f0"));
          const tst = a.stroke === "none" ? "none" : resolveColor(a.stroke, theme, tokColor("table.stroke", "#cbd5e1")), tsw = num(a.sw, tok("table.sw", 1)), trx = num(a.rx, tok("table.rx", 4));
          const align = String(a.align || "left").toLowerCase();
          const tcol = resolveColor(a.color, theme, tokColor("table.color", "#111827")), hcol = resolveColor(a.header_color, theme, tokColor("table.header_color", "#111827"));
          const ff = textFont(a), wt = parseWeight(a.weight, "400");
          let ts = `<rect x="${x}" y="${y}" width="${w}" height="${boxH.toFixed(1)}" rx="${trx}" fill="${tfill}"${tst !== "none" ? ` stroke="${tst}" stroke-width="${tsw}"` : ""}/>`;
          const drawRow = (cells, ri, isHead) => {
            const ry = y + ri * rh;
            if (isHead) ts += `<rect x="${x}" y="${ry.toFixed(1)}" width="${w}" height="${rh.toFixed(1)}" fill="${hfill}"/>`;
            else if (a.zebra !== "0" && ri % 2 === 0) ts += `<rect x="${x}" y="${ry.toFixed(1)}" width="${w}" height="${rh.toFixed(1)}" fill="${resolveColor(a.zebra_fill, theme, tokColor("table.zebra", "#f8fafc"))}"/>`;
            if (ri > 0 && tst !== "none") ts += `<line x1="${x}" y1="${ry.toFixed(1)}" x2="${(x + w).toFixed(1)}" y2="${ry.toFixed(1)}" stroke="${tst}" stroke-width="${tsw}"/>`;
            for (let ci = 0; ci < ncol; ci++) {
              const txt = cells[ci] !== undefined ? String(cells[ci]) : "";
              if (!txt) continue;
              const tx = align === "center" ? x + cw * (ci + 0.5) : align === "right" ? x + cw * (ci + 1) - pad : x + cw * ci + pad;
              const anchor = align === "center" ? "middle" : align === "right" ? "end" : "start";
              ts += `<text x="${tx.toFixed(1)}" y="${(ry + rh / 2 + tsz * 0.35).toFixed(1)}" text-anchor="${anchor}" font-family="${ff}" font-size="${tsz}" font-weight="${isHead ? "700" : wt}" fill="${isHead ? hcol : tcol}">${esc(txt)}</text>`;
            }
          };
          if (header) drawRow(cols, 0, true);
          rows.forEach((r, i) => drawRow(r, i + (header ? 1 : 0), false));
          s = withShadow(ts, a, x, y, x + w, y + boxH);
          break;
        }
        case "badge": {
          // Generic OSS-style badge: rounded label + centred text + optional leading icon.
          const bx = num(a.x), by = num(a.y), bh = num(a.h, 20);
          const bsz = num(a.size, tok("badge.size", 10.5)), bff = textFont(a), bwt = parseWeight(a.weight, "600");
          const btxt = String(a.text || a.label || "");
          const bpad = num(a.pad, 8);
          const iconName = a.icon || a.kind;
          const hasIcon = Boolean(iconName && ICONS[iconName]);
          const isz = hasIcon ? num(a.icon_size, Math.min(bh - 6, bsz * 1.25)) : 0;
          const tw = measureW(btxt, bsz, bff, bwt);
          const bw = a.w !== undefined ? num(a.w) : Math.max(bh, tw + bpad * 2 + (hasIcon ? isz + 4 : 0));
          const brx = num(a.rx, Math.min(bh / 2, 4));
          const bfill = resolveColor(a.fill, theme, tokColor("badge.fill", "#e2e8f0"));
          const bstroke = a.stroke && a.stroke !== "none" ? resolveColor(a.stroke, theme, theme.ink) : "none";
          const bsw = num(a.sw, 1);
          const bcol = resolveColor(a.color, theme, tokColor("badge.color", "ink"));
          s = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${brx}" fill="${bfill}"${bstroke !== "none" ? ` stroke="${bstroke}" stroke-width="${bsw}"` : ""}/>`;
          let btx = bx + bw / 2;
          if (hasIcon) {
            const ix = bx + bpad, iy = by + (bh - isz) / 2;
            s += `<g transform="translate(${ix.toFixed(1)}, ${iy.toFixed(1)}) scale(${(isz / 24).toFixed(3)})">${ICONS[iconName](resolveColor(a.icon_color, theme, bcol))}</g>`;
            btx = bx + bpad + isz + (bw - bpad * 2 - isz) / 2;
          }
          if (btxt) s += `<text x="${btx.toFixed(1)}" y="${(by + bh / 2 + bsz * 0.35).toFixed(1)}" text-anchor="middle" font-family="${bff}" font-size="${bsz}" font-weight="${bwt}" fill="${bcol}">${esc(btxt)}</text>`;
          break;
        }
        case "zoom_callout": {
          // Magnified inset callout: a source region on the main figure opens into a larger
          // detail panel through two diverging connector lines (a zoom cone). The target panel
          // is drawn as an empty framed inset so the author places the magnified detail inside.
          const sx = num(a.x), sy = num(a.y), sw0 = num(a.w, 60), sh0 = num(a.h, 40);
          const tx = num(a.tx, sx + sw0 + 80), ty = num(a.ty, sy), tw = num(a.tw, 200), th = num(a.th, 140);
          const col = resolveColor(a.stroke, theme, tokColor("zoom_callout.stroke", "#1d4ed8"));
          const lw = num(a.sw, tok("zoom_callout.sw", 1.2));
          const rx = Math.max(0, num(a.rx, 8));
          const dash = a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : "";
          const srcFill = a.src_fill ? resolveColor(a.src_fill, theme) : "none";
          const tgtFill = resolveColor(a.fill, theme, lighten(col, 0.92));
          const cone = !/^(0|false|no|none)$/i.test(String(a.cone ?? "1"));
          // Connector corners follow the dominant separation axis so the two lines never cross:
          // a target to the right/left joins the facing vertical edges, above/below the facing
          // horizontal edges.
          const sCx = sx + sw0 / 2, sCy = sy + sh0 / 2, tCx = tx + tw / 2, tCy = ty + th / 2;
          const ddx = tCx - sCx, ddy = tCy - sCy;
          let chosen;
          if (Math.abs(ddx) * (th + sh0) >= Math.abs(ddy) * (tw + sw0)) {
            chosen = ddx >= 0
              ? [[[sx + sw0, sy], [tx, ty]], [[sx + sw0, sy + sh0], [tx, ty + th]]]
              : [[[sx, sy], [tx + tw, ty]], [[sx, sy + sh0], [tx + tw, ty + th]]];
          } else {
            chosen = ddy >= 0
              ? [[[sx, sy + sh0], [tx, ty]], [[sx + sw0, sy + sh0], [tx + tw, ty]]]
              : [[[sx, sy], [tx, ty + th]], [[sx + sw0, sy], [tx + tw, ty + th]]];
          }
          let z = `<g data-prim="zoom_callout">`;
          if (cone) {
            const [a0, b0] = chosen[0], [a1, b1] = chosen[1];
            z += `<polygon points="${f2(a0[0])},${f2(a0[1])} ${f2(b0[0])},${f2(b0[1])} ${f2(b1[0])},${f2(b1[1])} ${f2(a1[0])},${f2(a1[1])}" fill="${col}" fill-opacity="0.07" stroke="none"/>`;
          }
          z += `<rect x="${f2(sx)}" y="${f2(sy)}" width="${f2(sw0)}" height="${f2(sh0)}" rx="${f2(Math.min(rx, 4))}" fill="${srcFill}" stroke="${col}" stroke-width="${lw}"${dash}/>`;
          z += `<rect x="${f2(tx)}" y="${f2(ty)}" width="${f2(tw)}" height="${f2(th)}" rx="${f2(rx)}" fill="${tgtFill}" stroke="${col}" stroke-width="${lw}"/>`;
          for (const [a0, b0] of chosen) {
            z += `<line x1="${f2(a0[0])}" y1="${f2(a0[1])}" x2="${f2(b0[0])}" y2="${f2(b0[1])}" stroke="${col}" stroke-width="${lw}" stroke-linecap="round"/>`;
          }
          const zlbl = String(a.label || a.title || "");
          if (zlbl) {
            const lsz = snapType(a.label_size, 12);
            const lcol = resolveColor(a.label_color, theme, col);
            const lwt = parseWeight(a.weight, "700");
            const lff = textFont(a);
            const lw2 = measureW(zlbl, lsz, lff, lwt);
            const lx = tx + 8, ly = ty + lsz + 6;
            z += `<rect x="${f2(lx - 4)}" y="${f2(ty + 4)}" width="${f2(lw2 + 8)}" height="${f2(lsz + 8)}" rx="4" fill="${tgtFill}" fill-opacity="0.92" stroke="none"/>`;
            z += `<text x="${f2(lx)}" y="${f2(ly)}" font-family="${lff}" font-size="${lsz}" font-weight="${lwt}" fill="${lcol}">${esc(zlbl)}</text>`;
          }
          z += `</g>`;
          s = z;
          break;
        }
        case "status_badge": {
          // Compact status pill: leading status glyph + short label, pastel fill + status ink.
          // Statuses: ok / fail / warn / info / frozen / train / ours / new / neutral.
          const STATUS = {
            ok:      { fill: "#e9f8ee", ink: "#166534", icon: "check" },
            fail:    { fill: "#fdecec", ink: "#b91c1c", icon: "cross" },
            warn:    { fill: "#fff6df", ink: "#b45309", icon: "warn" },
            info:    { fill: "#eaf2fd", ink: "#1d4ed8", icon: "bulb" },
            frozen:  { fill: "#eef2f7", ink: "#475569", icon: "lock" },
            train:   { fill: "#eaf2fd", ink: "#1d4ed8", icon: "flame" },
            ours:    { fill: "#fff6df", ink: "#b45309", icon: "star" },
            new:     { fill: "#f3ecfd", ink: "#6d28d9", icon: "lightning" },
            neutral: { fill: "#f1f5f9", ink: "#334155", icon: "tick" },
          };
          const stKey = String(a.status || "neutral").toLowerCase();
          const def = STATUS[stKey] || STATUS.neutral;
          const bx = num(a.x), by = num(a.y);
          const ssz = snapType(a.size, 12);
          const bh = Math.max(ssz + 8, num(a.h, ssz + 8));
          const sff = textFont(a), swt = parseWeight(a.weight, "600");
          const stxt = String(a.text || a.label || "");
          const iconName = a.icon || def.icon;
          const hasIcon = Boolean(iconName && ICONS[iconName]);
          const isz = hasIcon ? num(a.icon_size, Math.min(bh - 8, ssz * 1.05)) : 0;
          const spad = num(a.pad, 8), sgap = hasIcon ? num(a.gap, 4) : 0;
          const tw = measureW(stxt, ssz, sff, swt);
          const bw = a.w !== undefined ? num(a.w) : Math.max(bh, tw + spad * 2 + (hasIcon ? isz + sgap : 0));
          const srx = Math.min(num(a.rx, bh / 2), bh / 2);
          const sfill = resolveColor(a.fill, theme, def.fill);
          const sink = resolveColor(a.color, theme, def.ink);
          const sstroke = a.stroke && a.stroke !== "none" ? resolveColor(a.stroke, theme, def.ink) : "none";
          const ssw = num(a.sw, 0.8);
          let z = `<g data-prim="status_badge">`;
          z += `<rect x="${f2(bx)}" y="${f2(by)}" width="${f2(bw)}" height="${f2(bh)}" rx="${f2(srx)}" fill="${sfill}"${sstroke !== "none" ? ` stroke="${sstroke}" stroke-width="${ssw}"` : ""}/>`;
          let stx = bx + bw / 2;
          if (hasIcon) {
            const ix = bx + spad, iy = by + (bh - isz) / 2;
            z += `<g data-prim="icon" transform="translate(${f2(ix)}, ${f2(iy)}) scale(${(isz / 24).toFixed(3)})">${ICONS[iconName](sink)}</g>`;
            stx = bx + spad + isz + sgap + (bw - spad * 2 - isz - sgap) / 2;
          }
          if (stxt) z += `<text x="${f2(stx)}" y="${f2(by + bh / 2 + ssz * 0.35)}" text-anchor="middle" font-family="${sff}" font-size="${ssz}" font-weight="${swt}" fill="${sink}">${esc(stxt)}</text>`;
          z += `</g>`;
          s = z;
          break;
        }
        case "heatmap": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 200), h = num(a.h, 160);
          const cols = Math.max(1, Math.round(num(a.cols, 6))), rows = Math.max(1, Math.round(num(a.rows, 5)));
          const gap = Math.max(0, num(a.gap, tok("heatmap.gap", 1))), cellRx = Math.max(0, num(a.rx, tok("heatmap.cell_rx", 2))), pad = Math.max(0, num(a.pad, 18));
          const hlsz = num(a.label_size, tok("heatmap.label_size", 9.5)), hlcol = resolveColor(a.label_color, theme, tokColor("heatmap.label_color", "muted"));
          const labelPad = Math.max(0, num(a.label_pad, 4));
          // xlabels need a row under the grid; pad=0 must not push them past the heatmap bottom.
          const effPad = a.xlabels ? Math.max(pad, hlsz + labelPad) : pad;
          const cw = w / cols, ch = (h - effPad) / rows;
          const customCols = a.colors ? String(a.colors).split(",").map(c => c.trim()).filter(Boolean) : null;
          const cellColor = (v) => {
            if (!customCols || !customCols.length) return cmap(v, a.palette || "viridis");
            if (customCols.length === 1) return customCols[0];
            const t = v * (customCols.length - 1), i = Math.min(customCols.length - 2, Math.floor(t)), f = t - i;
            const p0 = parseColor(customCols[i]), p1 = parseColor(customCols[i + 1]);
            if (!p0 || !p1) return customCols[i];
            const mix = (k) => Math.round(p0[k] + (p1[k] - p0[k]) * f);
            return `rgb(${mix("r")},${mix("g")},${mix("b")})`;
          };
          // values="v0,v1,..." (row-major, ; or whitespace also separates) paints measured data;
          // without it the heatmap keeps its deterministic demo pattern.
          const vals = a.values !== undefined ? String(a.values).split(/[;,\s]+/).map(Number).filter(Number.isFinite) : null;
          const vlo = vals && vals.length ? (a.vmin !== undefined ? num(a.vmin) : Math.min(...vals)) : 0;
          const vhi = vals && vals.length ? (a.vmax !== undefined ? num(a.vmax) : Math.max(...vals)) : 1;
          const cellRgb = (v) => {
            if (!customCols || !customCols.length) { const c = parseColor(cmap(v, a.palette || "viridis")); return c ? [c.r, c.g, c.b] : [0, 0, 0]; }
            if (customCols.length === 1) { const c = parseColor(customCols[0]); return c ? [c.r, c.g, c.b] : [0, 0, 0]; }
            const t = v * (customCols.length - 1), i = Math.min(customCols.length - 2, Math.floor(t)), f = t - i;
            const p0 = parseColor(customCols[i]), p1 = parseColor(customCols[i + 1]);
            if (!p0 || !p1) { const c = parseColor(customCols[i]); return c ? [c.r, c.g, c.b] : [0, 0, 0]; }
            return [Math.round(p0.r + (p1.r - p0.r) * f), Math.round(p0.g + (p1.g - p0.g) * f), Math.round(p0.b + (p1.b - p0.b) * f)];
          };
          const valueAt = (r, c) => {
            let v;
            if (vals && vals.length) {
              const raw = vals[(r * cols + c) % vals.length];
              v = vhi > vlo ? (raw - vlo) / (vhi - vlo) : 0.5;
            } else v = (Math.sin(r * 1.1 + c * 0.9) * 0.5 + 0.5) * 0.8 + (r === c ? 0.2 : 0);
            return Math.max(0, Math.min(1, v));
          };
          // A dense grid with no gaps is one raster <image> (values stay in the source, the SVG stays
          // small); sparse grids keep one editable <rect> per cell.
          const dense = cols * rows > 256 && gap === 0 && cellRx === 0;
          let cellsSvg = "";
          if (dense) {
            const rgb = new Uint8Array(cols * rows * 3);
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
              const [R, G, B] = cellRgb(valueAt(r, c)), k = (r * cols + c) * 3;
              rgb[k] = R; rgb[k + 1] = G; rgb[k + 2] = B;
            }
            cellsSvg = `<image data-prim="heatmap" x="${x}" y="${y}" width="${w}" height="${(h - effPad).toFixed(1)}" preserveAspectRatio="none" href="${pngDataUri(cols, rows, rgb)}"/>`;
          } else {
            const cstRaw = a.cell_stroke !== undefined ? a.cell_stroke : tokColor("heatmap.cell_stroke", "none");
            const cst = cstRaw && String(cstRaw) !== "none" ? resolveColor(cstRaw, theme, "#111827") : "none";
            const csw = num(a.cell_sw, tok("heatmap.cell_sw", 0.8));
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
              cellsSvg += `<rect data-prim="heatmap" x="${(x + c * cw).toFixed(1)}" y="${(y + r * ch).toFixed(1)}" width="${(cw - gap).toFixed(1)}" height="${(ch - gap).toFixed(1)}" fill="${cellColor(valueAt(r, c))}" rx="${cellRx}"${cst !== "none" ? ` stroke="${cst}" stroke-width="${csw}"` : ""}/>`;
            }
          }
          // blur=<px> softens the cells so a crisp heatmap can match a JPEG/thumbnail reference.
          s += hasBlur(a) ? `<g filter="url(#${blurFilter(a.blur)})">${cellsSvg}</g>` : cellsSvg;
          // cell_labels=1 prints each cell's value on top of the grid (also in dense raster mode);
          // cell_label_color=auto picks dark/light ink from the cell's own luminance.
          const showCellLabels = /^(1|true|yes|on)$/i.test(String(a.cell_labels ?? "0"));
          if (showCellLabels) {
            const cellLabelSize = num(a.cell_label_size, Math.max(4, Math.min(9, Math.min(cw, ch) * 0.36)));
            const clRaw = a.cell_label_color !== undefined ? String(a.cell_label_color).trim() : "auto";
            const clAuto = !clRaw || clRaw.toLowerCase() === "auto";
            const clFixed = clAuto ? "" : resolveColor(clRaw, theme, "#111827");
            const fmtCell = (v) => Number.isFinite(v) ? String(Number(v.toFixed(2))) : "";
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
              const rgb = cellRgb(valueAt(r, c));
              const ink = clAuto ? (luminance({ r: rgb[0], g: rgb[1], b: rgb[2] }) > 0.45 ? tokColor("heatmap.cell_ink", "#111827") : tokColor("heatmap.cell_ink_light", "#ffffff")) : clFixed;
              const raw = vals && vals.length ? vals[(r * cols + c) % vals.length] : valueAt(r, c);
              s += `<text x="${(x + c * cw + cw / 2).toFixed(1)}" y="${(y + r * ch + ch / 2 + cellLabelSize * 0.35).toFixed(1)}" text-anchor="middle" font-size="${cellLabelSize}" fill="${ink}">${esc(fmtCell(raw))}</text>`;
            }
          }
          if (a.labels) a.labels.split(",").slice(0, cols).forEach((lb, c) => {
            s += `<text x="${(x + c * cw + cw / 2).toFixed(1)}" y="${y + h - 4}" text-anchor="middle" font-size="${hlsz}" fill="${hlcol}">${esc(lb)}</text>`;
          });
          // xlabels/ylabels name the columns/rows below and left of the grid; colorbar=1 adds a
          // vertical ramp with the value range, so a heatmap reads as a chart instead of a texture.
          if (a.xlabels) a.xlabels.split(",").slice(0, cols).forEach((lb, c) => {
            s += `<text x="${(x + c * cw + cw / 2).toFixed(1)}" y="${(y + h - effPad + hlsz + 2).toFixed(1)}" text-anchor="middle" font-size="${hlsz}" fill="${hlcol}">${esc(lb)}</text>`;
          });
          if (a.ylabels) a.ylabels.split(",").slice(0, rows).forEach((lb, r) => {
            s += `<text x="${(x - labelPad).toFixed(1)}" y="${(y + r * ch + ch / 2 + hlsz * 0.35).toFixed(1)}" text-anchor="end" font-size="${hlsz}" fill="${hlcol}">${esc(lb)}</text>`;
          });
          if (/^(1|true|yes)$/i.test(String(a.colorbar ?? ""))) {
            const cbx = x + w + 8, cbw = Math.max(2, num(a.colorbar_w, 8)), steps = 24, cbh = h - effPad;
            for (let k = 0; k < steps; k++) {
              const v = 1 - (k + 0.5) / steps;
              s += `<rect x="${cbx}" y="${(y + (k / steps) * cbh).toFixed(1)}" width="${cbw}" height="${(cbh / steps + 0.6).toFixed(1)}" fill="${cellColor(v)}"/>`;
            }
            // The title sits above the ramp; when the heatmap is too close to the canvas top to
            // lift it clear of the top tick, move it right of the ramp and push the top tick down.
            const cbTitle = a.colorbar_title ? String(a.colorbar_title) : "";
            const titleAbove = cbTitle && y - hlsz - 3 >= 2;
            const topTickShift = cbTitle && !titleAbove ? hlsz + 4 : 0;
            if (cbTitle) {
              if (titleAbove) s += `<text x="${(cbx + cbw / 2).toFixed(1)}" y="${(y - hlsz - 3).toFixed(1)}" text-anchor="middle" font-size="${hlsz}" fill="${hlcol}">${esc(cbTitle)}</text>`;
              else s += `<text x="${(cbx + cbw + 4).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="start" font-size="${hlsz}" fill="${hlcol}">${esc(cbTitle)}</text>`;
            }
            const tickRaw = a.colorbar_ticks;
            let ticks;
            if (tickRaw !== undefined && tickRaw !== null && String(tickRaw).trim() !== "") {
              const raw = String(tickRaw).trim();
              if (/^[\d.]+$/.test(raw)) {
                const n = Math.max(2, Math.min(10, Math.round(Number(raw))));
                ticks = Array.from({ length: n }, (_, i) => vlo + ((vhi - vlo) * i) / (n - 1));
              } else ticks = raw.split(",").map(Number).filter(Number.isFinite);
            } else ticks = [vhi, vlo];
            const fmtCb = (v) => String(Number(v.toFixed(2)));
            for (const tv of ticks) {
              const t = vhi > vlo ? (tv - vlo) / (vhi - vlo) : 0.5;
              const ty = y + (1 - t) * cbh + (topTickShift && t >= 1 - 1e-9 ? topTickShift : 0);
              s += `<line x1="${(cbx + cbw).toFixed(1)}" y1="${ty.toFixed(1)}" x2="${(cbx + cbw + 2.5).toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${hlcol}" stroke-width="0.8"/>`;
              s += `<text x="${(cbx + cbw + 4).toFixed(1)}" y="${(ty + hlsz * 0.35).toFixed(1)}" font-size="${hlsz}" fill="${hlcol}">${fmtCb(tv)}</text>`;
            }
          }
          break;
        }
        case "path": {
          const st = resolveColor(a.stroke, theme, tokColor("path.stroke", "ink")), mid = arrowMarker(a.arrow_color ? resolveColor(a.arrow_color, theme, theme.ink) : st, a.arrow_size, a.arrow_width, a.arrow_units);
          const mk = a.arrow === "end" ? ` marker-end="url(#${mid})"` : a.arrow === "both" ? ` marker-start="url(#${mid})" marker-end="url(#${mid})"` : "";
          const doff = a.dashoffset !== undefined ? ` stroke-dashoffset="${num(a.dashoffset)}"` : "";
          const cap = a.linecap ? esc(a.linecap) : "round";
          const join = a.linejoin ? String(a.linejoin).toLowerCase() : String(tok("path.join", "miter")).toLowerCase();
          const roundR = a.round !== undefined ? num(a.round, 0) : num(tok("path.round", 0), 0);
          const dOut = roundR > 0 ? (roundOrthoPath(a.d, roundR) || a.d) : a.d;
          const dNums = String(dOut || "").match(/-?\d+(?:\.\d+)?/g) || [];
          const dXs = dNums.filter((_, i) => i % 2 === 0).map(Number), dYs = dNums.filter((_, i) => i % 2 === 1).map(Number);
          const blur = hasBlur(a) ? ` filter="url(#${blurFilterBox(a.blur, dXs.length ? Math.min(...dXs) : 0, dYs.length ? Math.min(...dYs) : 0, dXs.length ? Math.max(...dXs) : 0, dYs.length ? Math.max(...dYs) : 0)})"` : "";
          const op = a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : "";
          const ovl = /^(1|true|yes)$/i.test(String(a.overlay ?? "")) ? ` data-overlay="1"` : "";
          const joinAttr = join && join !== "miter" ? ` stroke-linejoin="${esc(join)}"` : "";
          s = `<path d="${esc(dOut)}" fill="${a.fill ? resolveColor(a.fill, theme) : "none"}" stroke="${st}" stroke-width="${num(a.sw, tok("path.sw", 1.4))}"${a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : ""}${doff}${mk} stroke-linecap="${cap}"${joinAttr}${blur}${op}${ovl} data-prim="path"/>`;
          if (a.label) {
            const pm = pathMidpoint(dOut);
            if (pm) s += arrowLabelSvg(a, pm.x, pm.y, pm.dx, pm.dy);
          }
          break;
        }
        case "line": {
          const st = resolveColor(a.stroke, theme, tokColor("line.stroke", "ink")), mid = arrowMarker(a.arrow_color ? resolveColor(a.arrow_color, theme, theme.ink) : st, a.arrow_size, a.arrow_width, a.arrow_units);
          const mk = a.arrow === "end" ? ` marker-end="url(#${mid})"` : a.arrow === "both" ? ` marker-start="url(#${mid})" marker-end="url(#${mid})"` : "";
          const doff = a.dashoffset !== undefined ? ` stroke-dashoffset="${num(a.dashoffset)}"` : "";
          const cap = a.linecap ? esc(a.linecap) : "round";
          const blur = hasBlur(a) ? ` filter="url(#${blurFilterBox(a.blur, num(a.x1), num(a.y1), num(a.x2), num(a.y2))})"` : "";
          const op = a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : "";
          const ovl = /^(1|true|yes)$/i.test(String(a.overlay ?? "")) ? ` data-overlay="1"` : "";
          if (String(a.route || "").toLowerCase() === "ortho") {
            const pts = routeOrtho(num(a.x1), num(a.y1), num(a.x2), num(a.y2), a.clearance !== undefined ? num(a.clearance, 4) : 4);
            if (pts && pts.length >= 2) {
              const d = "M " + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ");
              const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
              const rblur = hasBlur(a) ? ` filter="url(#${blurFilterBox(a.blur, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))})"` : "";
              s = `<path d="${d}" fill="none" stroke="${st}" stroke-width="${num(a.sw, tok("line.sw", 1.4))}"${a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : ""}${doff}${mk} stroke-linecap="${cap}" stroke-linejoin="round"${rblur}${op}${ovl} data-prim="line"/>`;
              if (a.label) {
                const pm = pathMidpoint(d);
                if (pm) s += arrowLabelSvg(a, pm.x, pm.y, pm.dx, pm.dy);
              }
              break;
            }
          }
          s = `<line x1="${num(a.x1)}" y1="${num(a.y1)}" x2="${num(a.x2)}" y2="${num(a.y2)}" stroke="${st}" stroke-width="${num(a.sw, tok("line.sw", 1.4))}"${a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : ""}${doff}${mk} stroke-linecap="${cap}"${blur}${op}${ovl} data-prim="line"/>`;
          if (a.label) {
            const x1 = num(a.x1), y1 = num(a.y1), x2 = num(a.x2), y2 = num(a.y2);
            s += arrowLabelSvg(a, (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1);
          }
          break;
        }
        case "scatter": {
          // Generic seeded 2-class dense scatter plot (t-SNE / UMAP / embedding clouds)
          const x = num(a.x), y = num(a.y), w = num(a.w, 240), h = num(a.h, 240);
          const kind = a.kind || "clustered", seed0 = num(a.seed, 42);
          const c1 = resolveColor(a.c1, theme, "#2e86c1"), c2 = resolveColor(a.c2, theme, "#e16666");
          const al = num(a.alpha, 0.62), dr = num(a.r, 1.15);
          let seed = seed0 >>> 0;
          const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
          const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-6, rand()))) * Math.cos(2 * Math.PI * rand());
          const pushDot = (cx, cy, col, op) => {
            if (cx > x + 4 && cx < x + w - 4 && cy > y + 4 && cy < y + h - 4)
              dots += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dr}" fill="${col}" fill-opacity="${op.toFixed(2)}"/>`;
          };
          let dots = "";
          let boundRows = null;
          if (a.data) {
            if (_datasets[a.data]) boundRows = _datasets[a.data];
            else if (String(a.data).trim().startsWith("[")) {
              try { boundRows = JSON.parse(a.data); } catch (_) { boundRows = null; }
            }
          }
          if (boundRows && boundRows.length) {
            const pad = num(a.pad, 10);
            const xs = boundRows.map(r => Number(r[0])).filter(Number.isFinite);
            const ys = boundRows.map(r => Number(r[1])).filter(Number.isFinite);
            const minX = Math.min(...xs), maxX = Math.max(...xs), spanX = Math.max(1e-9, maxX - minX);
            const minY = Math.min(...ys), maxY = Math.max(...ys), spanY = Math.max(1e-9, maxY - minY);
            boundRows.forEach(r => {
              const rx = Number(r[0]), ry = Number(r[1]), cls = Number(r[2] || 0);
              if (!Number.isFinite(rx) || !Number.isFinite(ry)) return;
              const cx = x + pad + ((rx - minX) / spanX) * (w - pad * 2);
              const cy = y + h - pad - ((ry - minY) / spanY) * (h - pad * 2);
              pushDot(cx, cy, cls === 1 ? c2 : c1, al);
            });
          } else if (kind === "separated") {
            // Class 2 (emerging red) curved upper-left organic kidney lobe
            const redLobes = [
              [0.24, 0.34, 0.055, 0.058, 0.16],
              [0.29, 0.23, 0.072, 0.068, 0.22],
              [0.40, 0.16, 0.095, 0.062, 0.28],
              [0.52, 0.21, 0.078, 0.066, 0.22],
              [0.45, 0.27, 0.070, 0.048, 0.12]
            ];
            const n2 = num(a.n2, 900);
            for (let i = 0; i < n2; i++) {
              let rv = rand(), acc = 0, lb = redLobes[redLobes.length - 1];
              for (const l of redLobes) { acc += l[4]; if (rv <= acc) { lb = l; break; } }
              const rad = Math.pow(rand(), 0.62), ang = rand() * Math.PI * 2;
              const cx = x + w * (lb[0] + Math.cos(ang) * rad * lb[2]) + gauss() * w * 0.014;
              const cy = y + h * (lb[1] + Math.sin(ang) * rad * lb[3]) + gauss() * h * 0.014;
              const op = Math.min(0.95, al * (1.18 - 0.38 * rad + 0.14 * rand()));
              pushDot(cx, cy, c2, op);
            }
            // Class 1 (known blue) wide dense lower oval cloud with organic density pockets
            const n1 = num(a.n1, 2600);
            for (let i = 0; i < n1; i++) {
              const rad = Math.pow(rand(), 0.56), ang = rand() * Math.PI * 2;
              const wave = 1 + 0.05 * Math.sin(ang * 3 + 0.6) + 0.04 * Math.cos(ang * 5);
              const cx = x + w * 0.49 + Math.cos(ang) * rad * wave * w * 0.415 + gauss() * w * 0.018;
              const cy = y + h * 0.625 + Math.sin(ang) * rad * wave * h * 0.245 + gauss() * h * 0.016;
              const op = Math.min(0.95, al * (1.22 - 0.48 * rad + 0.15 * rand()));
              pushDot(cx, cy, c1, op);
            }
            // Subtle realistic stray emerging dot inside blue core
            for (let i = 0; i < 6; i++) {
              pushDot(x + w * 0.36 + gauss() * 2.2, y + h * 0.58 + gauss() * 2.2, c2, al * 0.9);
            }
          } else {
            // Clustered mixed red/blue islands (~19 irregular compact clusters with crisp whitespace)
            const islands = [
              // [fx, fy, rx, ry, countWeight, redRatio]
              [0.34, 0.11, 0.032, 0.052, 0.045, 0.44],
              [0.54, 0.18, 0.062, 0.058, 0.095, 0.40],
              [0.21, 0.28, 0.048, 0.038, 0.055, 0.42],
              [0.40, 0.36, 0.034, 0.042, 0.048, 0.46],
              [0.55, 0.36, 0.034, 0.038, 0.045, 0.45],
              [0.69, 0.28, 0.046, 0.044, 0.065, 0.42], // Island A
              [0.89, 0.36, 0.038, 0.038, 0.050, 0.45], // Island B
              [0.16, 0.52, 0.088, 0.070, 0.145, 0.42],
              [0.40, 0.51, 0.052, 0.050, 0.078, 0.44],
              [0.57, 0.49, 0.036, 0.046, 0.055, 0.41],
              [0.68, 0.56, 0.026, 0.034, 0.030, 0.40],
              [0.79, 0.59, 0.048, 0.046, 0.068, 0.43], // Island C
              [0.34, 0.69, 0.038, 0.040, 0.050, 0.42],
              [0.52, 0.69, 0.052, 0.050, 0.075, 0.43],
              [0.27, 0.81, 0.042, 0.030, 0.042, 0.42],
              [0.45, 0.82, 0.034, 0.034, 0.040, 0.42],
              [0.68, 0.85, 0.044, 0.042, 0.055, 0.41]
            ];
            const totalN = num(a.n, 2200);
            const sumW = islands.reduce((acc, it) => acc + it[4], 0);
            islands.forEach(([fx, fy, rx, ry, wt, rRatio]) => {
              const cnt = Math.max(20, Math.round((wt / sumW) * totalN));
              const subAng = rand() * Math.PI * 2;
              const sub1x = fx + Math.cos(subAng) * rx * 0.34, sub1y = fy + Math.sin(subAng) * ry * 0.34;
              const sub2x = fx - Math.cos(subAng) * rx * 0.34, sub2y = fy - Math.sin(subAng) * ry * 0.34;
              for (let i = 0; i < cnt; i++) {
                const useS = rand() < 0.35;
                const bx = useS ? (rand() < 0.5 ? sub1x : sub2x) : fx;
                const by = useS ? (rand() < 0.5 ? sub1y : sub2y) : fy;
                const rad = Math.pow(rand(), 0.62), ang = rand() * Math.PI * 2;
                const cx = x + w * (bx + Math.cos(ang) * rad * rx * 0.82) + gauss() * w * 0.006;
                const cy = y + h * (by + Math.sin(ang) * rad * ry * 0.82) + gauss() * h * 0.006;
                const op = Math.min(0.95, al * (1.20 - 0.36 * rad + 0.16 * rand()));
                pushDot(cx, cy, rand() < rRatio ? c2 : c1, op);
              }
            });
          }
          s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffffff" stroke="${resolveColor(a.stroke, theme, "#111827")}" stroke-width="${num(a.sw, 1.3)}"/>${dots}`;
          break;
        }
        case "text": {
          const x = num(a.x), y = num(a.y), rot = num(a.rot, 0);
          let sz = num(a.size, tok("text.size", 12.5));
          const anchor = a.align === "middle" ? "middle" : a.align === "end" ? "end" : "start";
          const ff = textFont(a);
          const sx = a.scale_x !== undefined ? num(a.scale_x, 1) : 1;
          const tr = rot !== 0
            ? ` transform="translate(${x}, ${y}) rotate(${rot})${sx !== 1 ? ` scale(${sx}, 1)` : ""}"`
            : (sx !== 1 ? ` transform="translate(${x}, ${y}) scale(${sx}, 1) translate(${-x}, ${-y})"` : "");
          const td = (a.underline ? ` text-decoration="underline"` : "") + (/^(1|true|yes)$/i.test(String(a.italic ?? "")) ? ` font-style="italic"` : "");
          const lsVal = a.letter_spacing !== undefined ? a.letter_spacing : a.ls;
          const ls = lsVal !== undefined ? ` letter-spacing="${num(lsVal)}"` : "";
          const blur = hasBlur(a) ? ` filter="url(#${blurFilter(a.blur)})"` : "";
          const wt = parseWeight(a.weight, "400");
          const rawTxt = String(a.text || "");
          const plainOf = (s) => s.replace(/\{#([^:}]+):([^}]*)\}/g, "$2").replace(/\$([^$]*)\$/g, "$1").replace(/\{(?:u|b):([^}]*)\}/g, "$1");
          let parts = rawTxt.split(/\\n|\n/);
          // wrap=<px>: break long labels at word boundaries so they stay inside their container.
          const wrapW = a.wrap !== undefined ? num(a.wrap, 0) : 0;
          if (wrapW > 0) {
            const outLines = [];
            for (const p of parts) {
              const words = p.split(/\s+/).filter(Boolean);
              let cur = "";
              for (const w of words) {
                const cand = cur ? cur + " " + w : w;
                if (cur && measureW(plainOf(cand), sz, ff, wt) > wrapW) { outLines.push(cur); cur = w; }
                else cur = cand;
              }
              if (cur) outLines.push(cur);
            }
            parts = outLines.length ? outLines : [""];
          }
          // maxw=<px>: shrink the font so the widest line fits the given width (never overflows).
          const maxw = a.maxw !== undefined ? num(a.maxw, 0) : 0;
          if (maxw > 0) {
            const widest = Math.max(...parts.map((p) => measureW(plainOf(p), sz, ff, wt)));
            if (widest > maxw) {
              sz = sz * (maxw / widest);
              // Snap the auto-shrunk size down to the nearest type-scale step (12/16/20/24/28) so
              // a fitted label never invents an off-scale size like 17.65.
              const snapped = [12, 16, 20, 24, 28].filter((v) => v <= sz + 0.01).pop();
              if (snapped) sz = snapped;
            }
          }
          // Faux-bold: a same-colour stroke behind the fill thickens glyph cores when the
          // reference face is heavier than any installed weight (paint-order keeps counters open).
          const tStroke = a.stroke && a.stroke !== "none"
            ? ` stroke="${resolveColor(a.stroke, theme, theme.ink)}" stroke-width="${num(a.sw, Math.max(0.2, sz * 0.03)).toFixed(2)}" stroke-linejoin="round" paint-order="stroke"`
            : "";
          const common = `${tr} text-anchor="${anchor}" font-family="${ff}" font-size="${sz}" font-weight="${wt}"${td}${ls}${blur}`;
          let body, pos;
          if (parts.length > 1) {
            const lh = sz * num(a.lh, 1.15);
            const y0 = (rot !== 0 ? 0 : y) - ((parts.length - 1) * lh) / 2;
            pos = "";
            body = parts.map((pt, i) => `<tspan x="${rot !== 0 ? 0 : x}" y="${(y0 + i * lh).toFixed(1)}">${renderRichSpans(pt)}</tspan>`).join("");
          } else {
            pos = ` x="${rot !== 0 ? 0 : x}" y="${rot !== 0 ? 0 : y}"`;
            body = renderRichSpans(parts[0]);
          }
          const main = `<text data-prim="text"${common}${pos} fill="${resolveColor(a.color, theme, tokColor("text.color", "ink"))}"${tStroke}>${body}</text>`;
          let out = main;
          // Halo: a same-colour stroked copy underneath the fill. Double-layer text is portable
          // across Inkscape, browsers and PDF, unlike relying on paint-order support.
          if (a.halo && a.halo !== "none") {
            const hc = resolveColor(a.halo, theme, "#ffffff");
            const hw = a.halo_width !== undefined ? num(a.halo_width) : Math.max(1.5, sz * 0.18);
            out = `<text${common}${pos} fill="${hc}" stroke="${hc}" stroke-width="${hw.toFixed(2)}" stroke-linejoin="round">${body}</text>` + main;
          }
          const sh = shadowSpec(a.shadow);
          if (sh) {
            const [x0, y0, x1, y1] = textBox(a, x, y, sz, ff, wt, parts.join("\n"), rot);
            out = `<g filter="url(#${shadowFilter(sh, x0, y0, x1, y1)})">${out}</g>`;
          }
          s = out;
          break;
        }
        case "bubble": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 260), h = num(a.h, 54), rx = Math.min(num(a.rx, 10), h / 2, w / 2);
          const fl = resolveColor(a.fill, theme, "#ffffff"), st = resolveColor(a.stroke, theme, "#0284c7"), sw = num(a.sw, 2.2);
          const tail = a.tail || "bl", tSz = num(a.tail_size, 11), tAt = Math.max(0.1, Math.min(0.9, num(a.tail_at, tail === "br" || tail === "tr" ? 0.8 : 0.18)));
          const dash = a.dash ? ` stroke-dasharray="${esc(a.dash)}"` : "";
          let tPath = "";
          if (tail === "bl") {
            const tx = x + w * tAt;
            tPath = `M ${(tx - 6).toFixed(1)} ${(y + h - 1).toFixed(1)} L ${(tx - tSz * 0.45).toFixed(1)} ${(y + h + tSz).toFixed(1)} L ${(tx + 12).toFixed(1)} ${(y + h - 1).toFixed(1)}`;
          } else if (tail === "br") {
            const tx = x + w * tAt;
            tPath = `M ${(tx - 12).toFixed(1)} ${(y + h - 1).toFixed(1)} L ${(tx + tSz * 0.45).toFixed(1)} ${(y + h + tSz).toFixed(1)} L ${(tx + 6).toFixed(1)} ${(y + h - 1).toFixed(1)}`;
          } else if (tail === "tl") {
            const tx = x + w * tAt;
            tPath = `M ${(tx - 6).toFixed(1)} ${(y + 1).toFixed(1)} L ${(tx - tSz * 0.45).toFixed(1)} ${(y - tSz).toFixed(1)} L ${(tx + 12).toFixed(1)} ${(y + 1).toFixed(1)}`;
          } else if (tail === "tr") {
            const tx = x + w * tAt;
            tPath = `M ${(tx - 12).toFixed(1)} ${(y + 1).toFixed(1)} L ${(tx + tSz * 0.45).toFixed(1)} ${(y - tSz).toFixed(1)} L ${(tx + 6).toFixed(1)} ${(y + 1).toFixed(1)}`;
          } else if (tail === "l") {
            const ty = y + h * num(a.tail_at, 0.5);
            tPath = `M ${(x + 1).toFixed(1)} ${(ty - 7).toFixed(1)} L ${(x - tSz).toFixed(1)} ${ty.toFixed(1)} L ${(x + 1).toFixed(1)} ${(ty + 7).toFixed(1)}`;
          } else if (tail === "r") {
            const ty = y + h * num(a.tail_at, 0.5);
            tPath = `M ${(x + w - 1).toFixed(1)} ${(ty - 7).toFixed(1)} L ${(x + w + tSz).toFixed(1)} ${ty.toFixed(1)} L ${(x + w - 1).toFixed(1)} ${(ty + 7).toFixed(1)}`;
          }
          s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fl}" stroke="${st}" stroke-width="${sw}"${dash}/>`;
          if (tPath && tail !== "none") {
            s += `<path d="${tPath} Z" fill="${fl}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"${dash}/>`;
            // Seamless inner cover over tail seam
            if (tail === "bl" || tail === "br") {
              const tx = x + w * tAt, x0 = tail === "bl" ? tx - 5 : tx - 11;
              s += `<line x1="${x0.toFixed(1)}" y1="${(y + h - 0.5).toFixed(1)}" x2="${(x0 + 16).toFixed(1)}" y2="${(y + h - 0.5).toFixed(1)}" stroke="${fl}" stroke-width="${(sw + 1.4).toFixed(1)}"/>`;
            } else if (tail === "tl" || tail === "tr") {
              const tx = x + w * tAt, x0 = tail === "tl" ? tx - 5 : tx - 11;
              s += `<line x1="${x0.toFixed(1)}" y1="${(y + 0.5).toFixed(1)}" x2="${(x0 + 16).toFixed(1)}" y2="${(y + 0.5).toFixed(1)}" stroke="${fl}" stroke-width="${(sw + 1.4).toFixed(1)}"/>`;
            }
          }
          if (a.label || a.text) {
            const sz = num(a.label_size, num(a.size, 12.5)), lc = resolveColor(a.label_color, theme, theme.ink);
            const ff = textFont(a);
            const align = a.align === "start" ? "start" : "middle";
            const tx = align === "start" ? x + num(a.pad, 14) : x + w / 2;
            const parts = String(a.label || a.text).split(/\\n|\n/);
            const lh = sz * num(a.lh, 1.3);
            const y0 = y + h / 2 - ((parts.length - 1) * lh) / 2 + sz * 0.34;
            s += `<text text-anchor="${align}" font-family="${ff}" font-size="${sz}" font-weight="${parseWeight(a.weight, "400")}" fill="${lc}">` +
                 parts.map((pt, i) => `<tspan x="${tx.toFixed(1)}" y="${(y0 + i * lh).toFixed(1)}">${renderRichSpans(pt)}</tspan>`).join("") + `</text>`;
          }
          break;
        }
        case "timeline": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 420), barH = num(a.bar_h, 14), axCol = resolveColor(a.color, theme, theme.ink);
          const rawSegs = String(a.segments || "2022-5|Apply|#fb923c;2024-1|Approve|#fde68a;2024-3|Deposit|#86efac").split(";").map(g => g.trim()).filter(Boolean);
          const n = Math.max(1, rawSegs.length), segW = w / n;
          const barY = y, axY = y + barH + 22;
          const ff = textFont(a);
          s = "";
          rawSegs.forEach((seg, i) => {
            const parts = seg.split("|");
            const date = (parts[0] || "").trim(), desc = (parts[1] || "").trim(), col = (parts[2] || "#93c5fd").trim();
            const sx = x + i * segW, mx = sx + segW / 2;
            s += `<rect x="${sx.toFixed(1)}" y="${barY}" width="${segW.toFixed(1)}" height="${barH}" fill="${col}" data-prim="timeline"/>`;
            s += `<line x1="${mx.toFixed(1)}" y1="${barY - 3}" x2="${mx.toFixed(1)}" y2="${barY + barH + 4}" stroke="${axCol}" stroke-width="1" stroke-dasharray="2.5,2.5" data-prim="timeline"/>`;
            if (i > 0) s += `<line x1="${sx.toFixed(1)}" y1="${axY - 4}" x2="${sx.toFixed(1)}" y2="${axY + 14}" stroke="${axCol}" stroke-width="1" stroke-dasharray="3,2.5" data-prim="timeline"/>`;
            if (date) s += `<text x="${mx.toFixed(1)}" y="${(axY - 5).toFixed(1)}" text-anchor="middle" font-family="${ff}" font-size="${num(a.size, 10.5)}" font-weight="600" fill="${axCol}" data-prim="timeline">${esc(date)}</text>`;
            if (desc) s += `<text x="${mx.toFixed(1)}" y="${(axY + 14).toFixed(1)}" text-anchor="middle" font-family="${ff}" font-size="${num(a.desc_size, 9.5)}" fill="${theme.muted}" data-prim="timeline">${esc(desc)}</text>`;
          });
          s += `<line x1="${x}" y1="${axY}" x2="${(x + w + 8).toFixed(1)}" y2="${axY}" stroke="${axCol}" stroke-width="1.5" data-prim="timeline"/>`;
          s += `<polygon points="${(x + w + 12).toFixed(1)},${axY} ${(x + w + 4).toFixed(1)},${axY - 4.2} ${(x + w + 4).toFixed(1)},${axY + 4.2}" fill="${axCol}" data-prim="timeline"/>`;
          break;
        }
        case "op": {
          const cx = num(a.cx), cy = num(a.cy), fl = resolveColor(a.fill, theme, "#ffffff"), st = resolveColor(a.stroke, theme, theme.ink), sw = num(a.sw, 1.5);
          const sym = String(a.sym || a.label || "+").replace(/^[xX*]$/, "×");
          const sz = num(a.size, 13.5), sc = resolveColor(a.color, theme, st);
          if (a.rx || a.ry) {
            const rx = num(a.rx, 20), ry = num(a.ry, 13);
            s = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fl}" stroke="${st}" stroke-width="${sw}"/>`;
          } else {
            const r = num(a.r, 13);
            s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fl}" stroke="${st}" stroke-width="${sw}"/>`;
          }
          s += `<text x="${cx}" y="${(cy + sz * 0.36).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="${sz}" font-weight="600" fill="${sc}">${esc(sym)}</text>`;
          break;
        }
        case "wave": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 64), h = num(a.h, 36), rx = num(a.rx, 8);
          const fl = resolveColor(a.fill, theme, tokColor("wave.fill", "#f8fafc")), st = resolveColor(a.stroke, theme, tokColor("wave.stroke", "#64748b")), wc = resolveColor(a.color, theme, "#16a34a");
          const pts = wavePoints(a, x, y, w, h);
          const d = pts.map((p, i) => (i === 0 ? "M " : " L ") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
          const waveSw = num(a.wave_sw, num(a.lw, 2));
          s = (waveFramed(a) ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fl}" stroke="${st}" stroke-width="${num(a.sw, tok("wave.sw", 1.3))}"/>` : "");
          if (/^(1|true|yes|on)$/i.test(String(a.area ?? ""))) {
            const g = waveGeom(a, x, y, w, h);
            const base = (a.area_base !== undefined && a.area_base !== "") ? num(a.area_base) : g.cy;
            const last = pts[pts.length - 1], first = pts[0];
            const ad = d + ` L ${last[0].toFixed(1)} ${base.toFixed(1)} L ${first[0].toFixed(1)} ${base.toFixed(1)} Z`;
            s += `<path d="${ad}" fill="${resolveColor(a.area_fill, theme, wc)}" fill-opacity="${num(a.area_opacity, 0.18)}" stroke="none"/>`;
          }
          s += `<path d="${d}" fill="none" stroke="${wc}" stroke-width="${waveSw}" stroke-linecap="round" stroke-linejoin="round"/>`;
          if (a.label) s += `<text x="${(x + w / 2).toFixed(1)}" y="${(y + h + 13).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="${num(a.label_size, tok("wave.label_size", 10))}" fill="${resolveColor(a.label_color, theme, tokColor("wave.label_color", "ink"))}">${esc(a.label)}</text>`;
          break;
        }
        case "hop_graph": {
          const cx = num(a.cx, 120), cy = num(a.cy, 120), rings = Math.max(1, Math.round(num(a.rings, 2))), rStep = num(a.r_step, 40);
          const cCols = String(a.colors || "#fda4af,#fdba74,#fde047,#e2e8f0").split(",").map(c => c.trim());
          const st = resolveColor(a.stroke, theme, "#1e293b"), nr = num(a.node_r, 8.5);
          s = "";
          for (let ri = rings; ri >= 1; ri--) {
            s += `<circle cx="${cx}" cy="${cy}" r="${ri * rStep}" fill="none" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3,2.5" data-prim="hop_graph"/>`;
          }
          const pts = [{ x: cx, y: cy, ring: 0, label: a.center_label || "" }];
          const counts = String(a.counts || "5,8").split(",").map(Number);
          for (let ri = 1; ri <= rings; ri++) {
            const cnt = Math.max(3, counts[ri - 1] || ri * 4), rr = ri * rStep;
            for (let k = 0; k < cnt; k++) {
              const ang = -Math.PI / 2 + (k * 2 * Math.PI) / cnt + (ri % 2) * 0.25;
              pts.push({ x: cx + Math.cos(ang) * rr, y: cy + Math.sin(ang) * rr, ring: ri, label: "" });
            }
          }
          const eLabels = a.edge_labels ? String(a.edge_labels).split(",").map(l => l.trim()) : [];
          let eIdx = 0;
          // Connect center to ring 1, ring 1 to adjacent & ring 2
          const r1 = pts.filter(p => p.ring === 1), r2 = pts.filter(p => p.ring === 2);
          const drawEdge = (p1, p2) => {
            const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy) || 1;
            const x1 = p1.x + (dx / len) * nr, y1 = p1.y + (dy / len) * nr;
            const x2 = p2.x - (dx / len) * (nr + 2), y2 = p2.y - (dy / len) * (nr + 2);
            s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${st}" stroke-width="1.05" marker-end="url(#arr_${st.replace(/[^a-zA-Z0-9]/g, "")})"/>`;
            if (eLabels.length) {
              const lb = eLabels[eIdx % eLabels.length];
              if (lb) s += `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${((y1 + y2) / 2 - 2.5).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="8.2" font-weight="600" fill="#1e293b">${esc(lb)}</text>`;
            }
            eIdx++;
          };
          r1.forEach(p => drawEdge(pts[0], p));
          for (let k = 0; k < r1.length; k++) if (k % 2 === 0) drawEdge(r1[k], r1[(k + 1) % r1.length]);
          r2.forEach((p, k) => {
            drawEdge(r1[k % r1.length], p);
            if (k % 2 === 1) drawEdge(p, r2[(k + 1) % r2.length]);
          });
          pts.forEach(p => {
            const fl = cCols[Math.min(p.ring, cCols.length - 1)] || "#fde047";
            s += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${nr}" fill="${fl}" stroke="${st}" stroke-width="1.2" data-prim="hop_graph"/>`;
            if (p.label) s += `<text x="${p.x.toFixed(1)}" y="${(p.y + 3.2).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="9.5" font-weight="700" fill="#1d4ed8">${esc(p.label)}</text>`;
          });
          if (a.ring_labels) {
            String(a.ring_labels).split(",").forEach((rl, i) => {
              const rr = (i + 1) * rStep;
              s += `<text x="${(cx + rr * 0.42).toFixed(1)}" y="${(cy + rr * 0.78).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="8.8" font-weight="600" fill="${i === 0 ? "#c2410c" : "#a16207"}">${esc(rl.trim())}</text>`;
            });
          }
          break;
        }
        case "vec_col": {
          const x = num(a.x), y = num(a.y), n = Math.max(2, Math.round(num(a.n, 5))), r = num(a.r, 5.5), gap = num(a.gap, 14);
          const fl = resolveColor(a.fill, theme, "#4ade80"), st = resolveColor(a.stroke, theme, "#1e293b");
          const h = (n - 1) * gap + r * 2 + 8, w = r * 2 + 8;
          s = `<rect x="${(x - w / 2).toFixed(1)}" y="${y}" width="${w}" height="${h}" rx="${(w / 2).toFixed(1)}" fill="#f8fafc" stroke="${st}" stroke-width="1.2" data-prim="vec_col"/>`;
          for (let i = 0; i < n; i++) {
            s += `<circle cx="${x}" cy="${(y + r + 4 + i * gap).toFixed(1)}" r="${r}" fill="${fl}" stroke="${st}" stroke-width="0.9" data-prim="vec_col"/>`;
          }
          if (a.label) s += `<text x="${x}" y="${(y + h + 14).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="${num(a.label_size, 11)}" font-weight="700" fill="${resolveColor(a.label_color, theme, st)}">${esc(a.label)}</text>`;
          break;
        }
        case "module": {
          const x = num(a.x), y = num(a.y), w = num(a.w, 220), h = num(a.h, 120), rx = num(a.rx, 8);
          const kind = String(a.kind || "transformer").toLowerCase();
          const st = resolveColor(a.stroke, theme, "#2563eb");
          const fl = resolveColor(a.fill, theme, "#f8fafc");
          const ac = resolveColor(a.accent, theme, st);
          const title = a.label || ({ bert: "BERT Encoder", transformer: "Transformer Block", vq: "VQ Codebook", ema: "EMA Memory", gate: "Adaptive Gate", convtranse: "ConvTransE", gru: "GRU Cell" }[kind] || "Module");
          const lvl = activeDetailRank; // 1=low, 2=medium, 3=high, 4=ultra
          const ff = textFont(a);
          const mid = `arr_${st.replace(/[^a-zA-Z0-9]/g, "")}`;
          const pad = 10, hdrH = 22;
          const bx = x + pad, by = y + hdrH + 4, bw = w - pad * 2, bh = h - hdrH - 12;
          const box = (rx0, ry0, rw, rh, t, bgC = "#ffffff", stC = st, fs = 8.4, fw = "600", tc = "#0f172a", rad = 4, dash = "") => {
            const ds = dash ? ` stroke-dasharray="${dash}"` : "";
            return `<rect x="${rx0.toFixed(1)}" y="${ry0.toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" rx="${rad}" fill="${bgC}" stroke="${stC}" stroke-width="1"${ds}/>` +
                   (t ? `<text x="${(rx0 + rw / 2).toFixed(1)}" y="${(ry0 + rh / 2 + fs * 0.34).toFixed(1)}" text-anchor="middle" font-family="${ff}" font-size="${fs}" font-weight="${fw}" fill="${tc}">${esc(t)}</text>` : "");
          };
          const arr = (x1, y1, x2, y2, col = st, dash = "", sw = 1.0) => {
            const ds = dash ? ` stroke-dasharray="${dash}"` : "";
            const am = `arr_${col.replace(/[^a-zA-Z0-9]/g, "")}`;
            return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${sw}"${ds} marker-end="url(#${am})"/>`;
          };
          const badge = lvl === 1 ? "L1" : lvl === 2 ? "L2" : lvl === 3 ? "L3" : "L4";

          // Outer high-craft card
          s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fl}" stroke="${st}" stroke-width="1.45"/>`;
          // Clean tinted header strip (keeps all 4 levels looking cohesive and publication-grade)
          s += `<rect x="${x}" y="${y}" width="${w}" height="${hdrH}" rx="${rx}" fill="${st}" fill-opacity="0.11"/>`;
          s += `<rect x="${x}" y="${y + hdrH - 6}" width="${w}" height="6" fill="${st}" fill-opacity="0.11"/>`;
          s += `<line x1="${x}" y1="${y + hdrH}" x2="${x + w}" y2="${y + hdrH}" stroke="${st}" stroke-opacity="0.28" stroke-width="0.9"/>`;
          s += `<text x="${x + 10}" y="${y + 15}" font-family="${ff}" font-size="10.2" font-weight="700" fill="${st}">${esc(title)}</text>`;
          s += `<rect x="${x + w - 26}" y="${y + 4.5}" width="19" height="13" rx="3" fill="${st}" fill-opacity="0.16"/>`;
          s += `<text x="${x + w - 16.5}" y="${y + 13.8}" text-anchor="middle" font-family="${ff}" font-size="7.6" font-weight="700" fill="${st}">${badge}</text>`;

          if (lvl === 1) {
            // LOW: Clean black-box architectural summary (purposeful, crisp, uncluttered)
            const sub = a.sub || ({ bert: "Frozen Text Encoder", transformer: "Sequence Self-Attention", vq: "Discrete Codebook Lookup", ema: "Exponential Moving Memory", gate: "Dynamic Fusion Gate", convtranse: "Convolutional Link Decoder", gru: "Gated Recurrent Unit" }[kind] || "Core Module");
            const pillW = Math.min(w - 28, Math.max(88, w * 0.62)), pillX = x + (w - pillW) / 2, pillY = y + hdrH + (h - hdrH) / 2 - 14;
            s += `<rect x="${pillX.toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW.toFixed(1)}" height="28" rx="6" fill="#ffffff" stroke="${st}" stroke-opacity="0.45" stroke-width="1"/>`;
            s += `<text x="${(x + w / 2).toFixed(1)}" y="${(pillY + 17.5).toFixed(1)}" text-anchor="middle" font-family="${ff}" font-size="9.6" font-weight="600" fill="#1e293b">${esc(sub)}</text>`;
          } else if (kind === "bert" || kind === "transformer") {
            if (lvl === 2) {
              // MEDIUM: 3-stage pipeline
              const sw = (bw - 24) / 3, sy = by + bh * 0.24, sh = Math.min(44, bh * 0.52);
              s += box(bx, sy, sw, sh, "Token + Pos", "#eff6ff", st, 8.2);
              s += arr(bx + sw, sy + sh / 2, bx + sw + 12, sy + sh / 2);
              s += box(bx + sw + 12, sy, sw, sh, "Self-Attn ×L", "#dbeafe", st, 8.2, "700");
              s += arr(bx + sw * 2 + 12, sy + sh / 2, bx + sw * 2 + 24, sy + sh / 2);
              s += box(bx + sw * 2 + 24, sy, sw, sh, "FFN + Pool", "#eff6ff", st, 8.2);
              s += `<text x="${x + w / 2}" y="${(sy + sh + 16).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="8.2" fill="#475569">x → [CLS] / h_e</text>`;
            } else if (lvl === 3) {
              // HIGH: Stacked Encoder Layer architecture (Emb -> MHA + Add&Norm -> FFN + Add&Norm -> Pool)
              const gap = 8, cw = bw - 8, ox = bx + 4;
              const rh = Math.min(20, (bh - gap * 4) / 4.2);
              const y0 = by + 2;
              s += box(ox, y0, cw, rh, "Token + Segment + Pos Emb", "#eff6ff", st, 7.6);
              s += arr(ox + cw / 2, y0 + rh, ox + cw / 2, y0 + rh + gap);
              const y1 = y0 + rh + gap;
              // Layer container frame
              s += `<rect x="${ox - 2}" y="${y1 - 3}" width="${cw + 4}" height="${rh * 2 + gap + 12}" rx="5" fill="#ffffff" stroke="${st}" stroke-width="0.9" stroke-dasharray="4,2.5"/>`;
              s += `<text x="${ox + cw - 2}" y="${y1 + rh * 2 + gap + 7}" text-anchor="end" font-family="${ff}" font-size="6.8" font-weight="700" fill="${st}">×L Layers</text>`;
              s += box(ox + 4, y1 + 1, cw - 8, rh, "Multi-Head Self-Attn (Q,K,V)", "#dbeafe", st, 7.5, "700");
              s += arr(ox + cw / 2, y1 + rh + 1, ox + cw / 2, y1 + rh + gap);
              s += box(ox + 4, y1 + rh + gap, cw - 8, rh - 1, "Add & LayerNorm → FFN", "#eff6ff", st, 7.4);
              const y3 = y1 + rh * 2 + gap + 14;
              if (y3 + rh <= y + h - 4) {
                s += arr(ox + cw / 2, y1 + rh * 2 + gap + 9, ox + cw / 2, y3);
                // Vector strip output
                const cells = 8, cw2 = Math.min(12, (cw - 38) / cells);
                s += `<text x="${ox + 18}" y="${y3 + rh * 0.66}" text-anchor="middle" font-family="${MATH_FONT}" font-size="8" font-weight="700" fill="${st}">h_e</text>`;
                for (let k = 0; k < cells; k++) s += `<rect x="${ox + 34 + k * cw2}" y="${y3 + 2}" width="${cw2 - 1}" height="${Math.max(8, rh - 4)}" fill="#60a5fa" fill-opacity="${(0.32 + 0.08 * (k % 5)).toFixed(2)}" stroke="${st}" stroke-width="0.6"/>`;
              }
            } else {
              // ULTRA: Full Transformer micro-circuit (WordPiece, W_Q/W_K/W_V, Softmax(QK^T/√d_k)V, residual skips, LN, GELU, dims)
              const ox = bx, iw = bw;
              const yTop = by;
              // Row 1: WordPiece + E_tok + E_pos
              const rw = (iw - 14) / 3;
              s += box(ox, yTop, rw, 15, "WordPiece", "#f8fafc", "#64748b", 6.6);
              s += box(ox + rw + 7, yTop, rw, 15, "E_tok + E_pos", "#eff6ff", st, 6.6, "700");
              s += box(ox + (rw + 7) * 2, yTop, rw, 15, "LayerNorm", "#f1f5f9", "#475569", 6.5);
              s += arr(ox + rw, yTop + 7.5, ox + rw + 7, yTop + 7.5, "#64748b", "", 0.8);
              s += arr(ox + rw * 2 + 7, yTop + 7.5, ox + rw * 2 + 14, yTop + 7.5, "#64748b", "", 0.8);
              // Dashed Encoder Layer frame
              const fy = yTop + 21, fh = Math.max(58, bh - 37);
              s += `<rect x="${ox}" y="${fy}" width="${iw}" height="${fh}" rx="5" fill="#ffffff" stroke="${st}" stroke-width="0.95" stroke-dasharray="4,2"/>`;
              // Q, K, V projections
              const qy = fy + 6, qw = (iw - 28) / 3;
              s += box(ox + 6, qy, qw, 14, "W_Q · X", "#dbeafe", st, 6.6, "700");
              s += box(ox + 14 + qw, qy, qw, 14, "W_K · X", "#dbeafe", st, 6.6, "700");
              s += box(ox + 22 + qw * 2, qy, qw, 14, "W_V · X", "#dbeafe", st, 6.6, "700");
              // Scaled Dot-Product Attention
              const ay = qy + 20;
              s += box(ox + 6, ay, iw - 12, 16, "Softmax(QKᵀ / √dₖ) · V  +  Residual", "#bfdbfe", st, 6.5, "700");
              s += arr(ox + 6 + qw / 2, qy + 14, ox + 6 + qw / 2, ay, st, "", 0.8);
              s += arr(ox + 14 + qw * 1.5, qy + 14, ox + 14 + qw * 1.5, ay, st, "", 0.8);
              s += arr(ox + 22 + qw * 2.5, qy + 14, ox + 22 + qw * 2.5, ay, st, "", 0.8);
              // FFN micro-strip: LN -> Linear -> GELU -> Linear -> Add&Norm
              const ly = ay + 22, lw = (iw - 24) / 3;
              s += box(ox + 6, ly, lw, 14, "Add & LN", "#f1f5f9", "#475569", 6.4);
              s += box(ox + 12 + lw, ly, lw, 14, "Linear→GELU", "#fef3c7", "#b45309", 6.3, "700");
              s += box(ox + 18 + lw * 2, ly, lw, 14, "Linear→LN", "#eff6ff", st, 6.3);
              s += arr(ox + 6 + lw, ly + 7, ox + 12 + lw, ly + 7, "#475569", "", 0.8);
              s += arr(ox + 12 + lw * 2, ly + 7, ox + 18 + lw * 2, ly + 7, "#b45309", "", 0.8);
              // Residual bypass curve
              s += `<path d="M ${ox + 3} ${qy + 7} L ${ox - 4} ${qy + 7} L ${ox - 4} ${ly + 7} L ${ox + 6} ${ly + 7}" fill="none" stroke="#dc2626" stroke-width="0.9" stroke-dasharray="2.5,1.5"/>`;
              // Bottom spec line
              s += `<text x="${x + w / 2}" y="${y + h - 5.5}" text-anchor="middle" font-family="${MATH_FONT}" font-size="7.1" fill="#334155">L=12 · H=12 · d=768 · d_ff=3072 · [frozen stop_grad]</text>`;
            }
          } else if (kind === "vq") {
            if (lvl === 2) {
              const sw = (bw - 20) / 2, sy = by + bh * 0.24, sh = Math.min(44, bh * 0.52);
              s += box(bx, sy, sw, sh, "Query h_e", "#eff6ff", st, 8.2);
              s += arr(bx + sw, sy + sh / 2, bx + sw + 20, sy + sh / 2);
              s += box(bx + sw + 20, sy, sw, sh, "Codebook C", "#dbeafe", st, 8.2, "700");
            } else if (lvl === 3) {
              const cw = 20, n = Math.max(4, Math.min(8, Math.floor((bw - 40) / (cw + 4)))), startX = bx + (bw - n * (cw + 4)) / 2;
              s += `<text x="${x + w / 2}" y="${by + 11}" text-anchor="middle" font-family="${ff}" font-size="7.6" font-weight="600" fill="#334155">Nearest-Neighbor Lookup  arg min ‖z - c_k‖₂</text>`;
              for (let k = 0; k < n; k++) {
                const hi = k === 2;
                s += `<rect x="${startX + k * (cw + 4)}" y="${by + 18}" width="${cw}" height="${Math.max(18, bh * 0.42)}" rx="3" fill="${hi ? st : "#dbeafe"}" fill-opacity="${hi ? "0.9" : "0.7"}" stroke="${st}" stroke-width="${hi ? "1.6" : "0.9"}"/>`;
                s += `<text x="${startX + k * (cw + 4) + cw / 2}" y="${by + 18 + Math.max(18, bh * 0.42) / 2 + 3}" text-anchor="middle" font-family="${MATH_FONT}" font-size="7.2" font-weight="700" fill="${hi ? "#ffffff" : "#1e3a8a"}">c${k}</text>`;
              }
              s += `<text x="${x + w / 2}" y="${y + h - 8}" text-anchor="middle" font-family="${MATH_FONT}" font-size="8" fill="${st}">ω_e · c_{π(e),t}</text>`;
            } else {
              const cw = 18, n = Math.max(5, Math.min(9, Math.floor((bw - 16) / (cw + 3)))), startX = bx + (bw - n * (cw + 3)) / 2;
              s += box(bx, by, bw * 0.46, 16, "z_e = Enc(x)", "#eff6ff", st, 6.8);
              s += box(bx + bw * 0.54, by, bw * 0.46, 16, "π(e)=argmin‖z−c_k‖²", "#dbeafe", st, 6.5, "700");
              s += arr(bx + bw * 0.46, by + 8, bx + bw * 0.54, by + 8, st, "", 0.8);
              const cy0 = by + 23, ch = Math.max(22, bh - 44);
              for (let k = 0; k < n; k++) {
                const hi = k === 3;
                s += `<rect x="${startX + k * (cw + 3)}" y="${cy0}" width="${cw}" height="${ch}" rx="3" fill="${hi ? "#1d4ed8" : "#bfdbfe"}" fill-opacity="${hi ? "0.95" : "0.65"}" stroke="${st}" stroke-width="${hi ? "1.5" : "0.8"}"/>`;
                s += `<text x="${startX + k * (cw + 3) + cw / 2}" y="${cy0 + ch / 2 + 2.8}" text-anchor="middle" font-family="${MATH_FONT}" font-size="6.8" font-weight="700" fill="${hi ? "#ffffff" : "#1e3a8a"}">c${k}</text>`;
              }
              s += `<text x="${x + w / 2}" y="${y + h - 5.5}" text-anchor="middle" font-family="${MATH_FONT}" font-size="6.9" fill="#334155">L_VQ = ‖sg[z]−c‖² + β‖z−sg[c]‖² · K=512</text>`;
            }
          } else if (kind === "ema") {
            if (lvl === 2) {
              const sw = (bw - 24) / 3, sy = by + bh * 0.24, sh = Math.min(40, bh * 0.52);
              s += box(bx, sy, sw, sh, "m^(τ-1)", "#fef3c7", st, 8);
              s += arr(bx + sw, sy + sh / 2, bx + sw + 12, sy + sh / 2, st);
              s += box(bx + sw + 12, sy, sw, sh, "EMA α", "#fde68a", st, 8, "700");
              s += arr(bx + sw * 2 + 12, sy + sh / 2, bx + sw * 2 + 24, sy + sh / 2, st);
              s += box(bx + sw * 2 + 24, sy, sw, sh, "m^(τ)", "#fcd34d", st, 8, "700");
            } else if (lvl === 3) {
              const sw = (bw - 22) / 3, rh = 20, y0 = by + 6;
              s += box(bx, y0, sw, rh, "m_e^(τ-1)", "#fef3c7", st, 7.6);
              s += box(bx + sw + 11, y0, sw, rh, "× α", "#ffffff", st, 7.8, "700");
              s += box(bx + sw * 2 + 22, y0, sw, rh, "× (1−α) x_e", "#fde68a", st, 7.2, "700");
              s += arr(bx + sw, y0 + rh / 2, bx + sw + 11, y0 + rh / 2, st, "", 0.9);
              s += `<circle cx="${x + w / 2}" cy="${y0 + rh + 20}" r="10" fill="#ffffff" stroke="${st}" stroke-width="1.2"/>`;
              s += `<text x="${x + w / 2}" y="${y0 + rh + 23.5}" text-anchor="middle" font-family="${MATH_FONT}" font-size="11" font-weight="700" fill="${st}">+</text>`;
              s += arr(bx + sw * 1.5 + 11, y0 + rh, x + w / 2, y0 + rh + 10, st, "", 0.9);
              s += arr(bx + sw * 2.5 + 22, y0 + rh, x + w / 2 + 8, y0 + rh + 14, st, "", 0.9);
              s += `<text x="${x + w / 2}" y="${y + h - 8}" text-anchor="middle" font-family="${MATH_FONT}" font-size="8" fill="#92400e">m_e^(τ) = α m_e^(τ-1) + (1−α) x_e^(τ)</text>`;
            } else {
              s += box(bx, by + 2, bw * 0.34, 18, "m_e^(τ-1)", "#fef3c7", st, 7.2);
              s += box(bx + bw * 0.66, by + 2, bw * 0.34, 18, "x_e^(τ) event", "#fde68a", st, 6.9);
              s += box(bx + bw * 0.28, by + 28, bw * 0.44, 18, "α = σ(ρ) · shared scalar", "#ffffff", st, 6.7, "700");
              s += arr(bx + bw * 0.17, by + 20, bx + bw * 0.38, by + 28, st, "", 0.85);
              s += arr(bx + bw * 0.83, by + 20, bx + bw * 0.62, by + 28, st, "", 0.85);
              s += box(bx, by + 54, bw * 0.58, 18, "m_e^(τ) = α·m + (1−α)·x", "#fcd34d", st, 6.9, "700");
              s += box(bx + bw * 0.64, by + 54, bw * 0.36, 18, "stop_grad", "#fef2f2", "#dc2626", 6.8, "700", "#dc2626", 4, "3,2");
              s += arr(x + w / 2, by + 46, bx + bw * 0.34, by + 54, st, "", 0.85);
              s += arr(bx + bw * 0.58, by + 63, bx + bw * 0.64, by + 63, "#dc2626", "3,2", 0.85);
              s += `<text x="${x + w / 2}" y="${y + h - 5.5}" text-anchor="middle" font-family="${ff}" font-size="6.9" fill="#92400e">Epoch reset m_e^(0)=0 · Chronological replay</text>`;
            }
          } else {
            // Generic semantic zoom (gate / gru / convtranse / custom)
            const stages = lvl === 2 ? ["Input", "Transform", "Output"] : lvl === 3 ? ["Concat", "Linear W", "σ / Act", "Fuse"] : ["x, h", "W_g[x∥h]", "σ Gate", "⊙ Mix", "Norm"];
            const gap = 6, sw = (bw - gap * (stages.length - 1)) / stages.length;
            const sy = by + (lvl === 4 ? 10 : bh * 0.24), sh = Math.min(34, bh * 0.44);
            stages.forEach((stLab, idx) => {
              const rx0 = bx + idx * (sw + gap);
              s += box(rx0, sy, sw, sh, stLab, idx % 2 === 1 ? "#dbeafe" : "#ffffff", st, lvl === 4 ? 6.6 : 7.8, idx % 2 === 1 ? "700" : "600");
              if (idx < stages.length - 1) s += arr(rx0 + sw, sy + sh / 2, rx0 + sw + gap, sy + sh / 2, st, "", 0.9);
            });
            if (lvl >= 3) s += `<text x="${x + w / 2}" y="${y + h - 7}" text-anchor="middle" font-family="${MATH_FONT}" font-size="7.6" fill="#475569">${esc(a.formula || "z = σ(W_g [h ∥ m]) ⊙ m + (1 − g) ⊙ h")}</text>`;
          }
          s = `<g data-prim="module">${s}</g>`;
          break;
        }
        case "rsi_atom": {
          const nm = String(a.name || "");
          const fn = _customPrimitives[nm];
          if (fn) { s = fn(a, theme); }
          else { missingAtoms.add(nm || "unknown_atom"); s = `<rect x="${num(a.x)}" y="${num(a.y)}" width="${num(a.w, 60)}" height="${num(a.h, 36)}" rx="5" fill="#fef2f2" stroke="#dc2626" stroke-dasharray="4,2"/><text x="${num(a.x)+num(a.w,60)/2}" y="${num(a.y)+num(a.h,36)/2+3}" text-anchor="middle" font-size="8.5" fill="#dc2626">RSI:${esc(nm)}</text>`; }
          break;
        }
        case "math": {
          let sz = num(a.size, 13);
          const wt = parseWeight(a.weight, "400");
          const mCol = resolveColor(a.color, theme, tokColor("math.color", "ink"));
          const mf = a.font ? (fontKeyword(String(a.font).toLowerCase()) || String(a.font)) : MATH_FONT;
          // Script metrics: LaTeX sets scripts at 0.7 of the base; a reference rendered by Word or
          // PowerPoint often sits closer to that than to the 0.64 default, so both the scale and
          // the sub/superscript offsets are per-element attributes.
          const scr = {
            scale: a.script_scale !== undefined ? num(a.script_scale, 0.64) : 0.64,
            drop: a.script_drop !== undefined ? num(a.script_drop, 0.24) : 0.24,
            raise: a.script_raise !== undefined ? num(a.script_raise, 0.42) : 0.42,
          };
          let res = layoutMathToken(a.expr || "", sz, 0, 0, mCol, wt, false, mf, scr);
          // maxw=<px>: shrink the formula so it fits the given width (never overflows its container).
          const maxw = a.maxw !== undefined ? num(a.maxw, 0) : 0;
          if (maxw > 0 && res.w > maxw) {
            sz = sz * (maxw / res.w);
            const snappedM = [12, 16, 20, 24, 28].filter((v) => v <= sz + 0.01).pop();
            if (snappedM) sz = snappedM;
            res = layoutMathToken(a.expr || "", sz, 0, 0, mCol, wt, false, mf, scr);
          }
          const ox = a.align === "middle" ? num(a.x) - res.w / 2 : a.align === "end" ? num(a.x) - res.w : num(a.x);
          const mOp = a.opacity !== undefined ? ` opacity="${num(a.opacity)}"` : "";
          const mBlur = hasBlur(a) ? ` filter="url(#${blurFilterBox(a.blur, ox, num(a.y) - sz * 1.1, ox + res.w, num(a.y) + sz * 0.5)})"` : "";
          // Same faux-bold as text: a same-colour stroke behind the fill thickens thin math glyphs.
          const mStroke = a.stroke && a.stroke !== "none"
            ? ` stroke="${resolveColor(a.stroke, theme, mCol)}" stroke-width="${num(a.sw, Math.max(0.15, sz * 0.03)).toFixed(2)}" stroke-linejoin="round" paint-order="stroke"`
            : "";
          // Halo: a stroked copy of the formula underneath the fill, matching the text atom.
          let mathInner = res.svg;
          if (a.halo && a.halo !== "none") {
            const hc = resolveColor(a.halo, theme, "#ffffff");
            const hw = a.halo_width !== undefined ? num(a.halo_width) : Math.max(1.5, sz * 0.18);
            const haloLayer = res.svg
              .replaceAll(`fill="${mCol}"`, `fill="${hc}" stroke="${hc}" stroke-width="${hw.toFixed(2)}" stroke-linejoin="round"`)
              .replaceAll(`stroke="${mCol}"`, `stroke="${hc}"`);
            mathInner = haloLayer + res.svg;
          }
          // The blur filter region is in page coordinates (userSpaceOnUse), so it must sit on a
          // group that carries no transform; on the translated group Inkscape reads the region in
          // local coordinates and clips the whole formula away.
          let mOut = `<g data-prim="math" data-size="${sz}"><g${mOp}${mBlur}${mStroke}><g transform="translate(${ox.toFixed(1)}, ${num(a.y).toFixed(1)})">${mathInner}</g></g></g>`;
          const mSh = shadowSpec(a.shadow);
          if (mSh) mOut = `<g filter="url(#${shadowFilter(mSh, ox, num(a.y) - sz * 1.1, ox + res.w, num(a.y) + sz * 0.5)})">${mOut}</g>`;
          s = mOut;
          break;
        }
        default: errors.push(`L${it.line}: unknown primitive ${it.type}`);
      }
      if (opts.fragments) opts.fragments.set(it, s);
      if (s && it.macro) s = `<g data-prim="macro">${s}</g>`;
      if (s) layers[ly].push(opts.sourceLinks ? `<g data-source-line="${it.line}"${wrapId}>${s}</g>` : it.id ? `<g${wrapId}>${s}</g>` : s);
    });

    // Edges with boundary intersection, optional white halo, and pill-backed labels
    const edgeSvgs = [], routedSegments = [];
    edges.forEach((e) => {
      const f = byId.get(e.from), t = byId.get(e.to);
      if (!f || !t) return;
      const p1 = clipToBoundary(f, getCenter(t)), p2 = clipToBoundary(t, getCenter(f));
      const st = resolveColor(e.attrs.color, theme, tokColor("edge.color", "ink")), mid = `arr_${st.replace(/[^a-zA-Z0-9]/g, "")}`;
      const sw = num(e.attrs.sw, tok("edge.sw", 1.35)), dash = e.attrs.dash ? ` stroke-dasharray="${esc(e.attrs.dash)}"` : "";
      const mk = e.attrs.arrow === "none" ? "" : ` marker-end="url(#${mid})"`;
      const curve = num(e.attrs.curve, 0);
      let d = "", lx = (p1.x + p2.x) / 2, ly = (p1.y + p2.y) / 2;
      if (e.attrs.route === 'avoid') {
        const pad=Math.max(0.01,sw,num(e.attrs.pad,6));
        const obstacles=items.filter(o=>o!==f && o!==t && o.attrs.obstacle!=='0' && (o.attrs.obstacle==='1'||['rect','module','asset','photo','circle','box3d'].includes(o.type)));
        const prior=e.attrs.avoid_edges==='1'?routedSegments:[];
        const route=routeOrthogonal(getBox(f),getBox(t),obstacles.map(getBox),canvas,pad,e.attrs.from_port,e.attrs.to_port,prior);
        if (!route) { errors.push(`L${e.line}: no feasible route ${e.from} -> ${e.to}`);return; }
        d=route.map(([x,y],i)=>`${i?'L':'M'} ${x} ${y}`).join(' ');
        let length=-1;
        for(let i=1;i<route.length;i++){
          const [x,y]=route[i-1],[u,v]=route[i],span=Math.abs(x-u)+Math.abs(y-v);
          routedSegments.push(y===v ? {dir:1,fixed:y,lo:Math.min(x,u),hi:Math.max(x,u)}
            : {dir:2,fixed:x,lo:Math.min(y,v),hi:Math.max(y,v)});
          if(span>length){length=span;lx=(x+u)/2;ly=(y+v)/2;}
        }
      } else if (e.attrs.route === "ortho") {
        const ex = p1.x + (p2.x - p1.x) * num(e.attrs.elbow, 0.5);
        d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${ex.toFixed(1)} ${p1.y.toFixed(1)} L ${ex.toFixed(1)} ${p2.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        lx = ex; ly = (p1.y + p2.y) / 2;
      } else if (e.attrs.route === "top" || e.attrs.route === "bottom") {
        const pad = num(e.attrs.pad, 20), dir = e.attrs.route === "top" ? -1 : 1;
        const c1 = getBox(f), c2 = getBox(t);
        const by = e.attrs.route === "top" ? Math.min(c1.t, c2.t) - pad : Math.max(c1.b, c2.b) + pad;
        const sy = e.attrs.route === "top" ? c1.t : c1.b, ey = e.attrs.route === "top" ? c2.t : c2.b;
        const r0 = Math.min(8, Math.abs(by - sy) / 2, Math.abs(c2.cx - c1.cx) / 2);
        const sx = c2.cx >= c1.cx ? 1 : -1;
        d = `M ${c1.cx.toFixed(1)} ${sy.toFixed(1)} L ${c1.cx.toFixed(1)} ${(by - dir * r0).toFixed(1)} Q ${c1.cx.toFixed(1)} ${by.toFixed(1)} ${(c1.cx + sx * r0).toFixed(1)} ${by.toFixed(1)} L ${(c2.cx - sx * r0).toFixed(1)} ${by.toFixed(1)} Q ${c2.cx.toFixed(1)} ${by.toFixed(1)} ${c2.cx.toFixed(1)} ${(by - dir * r0).toFixed(1)} L ${c2.cx.toFixed(1)} ${ey.toFixed(1)}`;
        lx = (c1.cx + c2.cx) / 2; ly = by;
      } else if (Math.abs(curve) > 0.1) {
        const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy) || 1;
        const cx = lx - (dy / len) * curve, cy = ly + (dx / len) * curve;
        d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        lx = 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x; ly = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y;
      } else {
        d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      }
      const edgeStart=edgeSvgs.length;
      if (e.attrs.halo) edgeSvgs.push(`<path d="${d}" fill="none" stroke="${bg}" stroke-width="${sw + 3.6}" stroke-linecap="round"/>`);
      edgeSvgs.push(`<path d="${d}" fill="none" stroke="${st}" stroke-width="${sw}"${dash}${mk} stroke-linecap="round" data-prim="edge"/>`);
      if (e.attrs.label) {
        const lw = measureW(e.attrs.label, 10.5, MATH_FONT) + 10;
        edgeSvgs.push(`<rect x="${(lx - lw / 2).toFixed(1)}" y="${(ly - 9).toFixed(1)}" width="${lw.toFixed(1)}" height="16" rx="4" fill="${bg}" fill-opacity="0.92" stroke="${st}" stroke-width="0.6"/><text x="${lx.toFixed(1)}" y="${(ly + 2.5).toFixed(1)}" text-anchor="middle" font-family="${MATH_FONT}" font-size="10.5" fill="${st}">${esc(e.attrs.label)}</text>`);
      }
      if (opts.fragments) opts.fragments.set(e,edgeSvgs.slice(edgeStart).join(''));
    });

    let gridSvg = "";
    if (showGrid && canvasValid(canvas)) {
      for (let gx = 0; gx <= canvas.w; gx += 40) gridSvg += `<line x1="${gx}" y1="0" x2="${gx}" y2="${canvas.h}" stroke="#0ea5e9" stroke-opacity="0.18" stroke-width="0.6"/>`;
      for (let gy = 0; gy <= canvas.h; gy += 40) gridSvg += `<line x1="0" y1="${gy}" x2="${canvas.w}" y2="${gy}" stroke="#0ea5e9" stroke-opacity="0.18" stroke-width="0.6"/>`;
      [14, 54, canvas.w - 14].forEach(lx => { gridSvg += `<line x1="${lx}" y1="0" x2="${lx}" y2="${canvas.h}" stroke="#dc2626" stroke-opacity="0.35" stroke-dasharray="4,3" stroke-width="1"/>`; });
    }

    // canvas blur= softens the whole drawing at once (a raster reference exported at low
    // resolution is uniformly soft); per-element blur= stays available for local softness.
    const cBlur = blurSigma(canvas.blur);
    const cBlurDef = cBlur ? `<filter id="fb_canvas" filterUnits="userSpaceOnUse" x="0" y="0" width="${canvas.w}" height="${canvas.h}"><feGaussianBlur stdDeviation="${cBlur}"/></filter>` : "";
    const cBlurOpen = cBlur ? `<g filter="url(#fb_canvas)">` : "", cBlurClose = cBlur ? "</g>" : "";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.w}" height="${canvas.h}" viewBox="0 0 ${canvas.w} ${canvas.h}" preserveAspectRatio="xMidYMid meet">
      <defs>${defs}${cBlurDef}</defs>
      <rect width="${canvas.w}" height="${canvas.h}" fill="${esc(bg)}"/>
      ${gridSvg}
      ${cBlurOpen}<g id="layer_back">${layers.back.join("")}</g>
      <g id="layer_mid">${layers.mid.join("")}</g>
      <g id="layer_edges">${edgeSvgs.join("")}</g>
      <g id="layer_front">${layers.front.join("")}</g>${cBlurClose}
    </svg>`;
    for (const atom of missingAtoms) lintWarnings.push(`Missing asset/atom: ${atom}`);
    return { svg: tidySvg(svg), canvas, doc, count: items.length + edges.length, errors, lintWarnings, missingAtoms: [...missingAtoms] };
  }

  // Export hygiene (round 27): the serializer emits every filter/marker/gradient/clipPath it might
  // need, so a finished figure carries unused <defs> entries. Drop the ones nothing references
  // (used == defined) and round serialized numbers so float tails (15.600000000000001) never ship.
  const tidySvg = (svg) => {
    let out = svg;
    const dm = /<defs>([\s\S]*?)<\/defs>/.exec(out);
    if (dm) {
      const rest = out.slice(0, dm.index) + out.slice(dm.index + dm[0].length);
      const refs = new Set([...rest.matchAll(/(?:url\(#|(?:xlink:)?href="#)([^)"]+)/g)].map((x) => x[1]));
      const kept = [];
      const re = /<(filter|marker|linearGradient|radialGradient|clipPath|pattern)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/g;
      let mm;
      while ((mm = re.exec(dm[1]))) if (refs.has(mm[2])) kept.push(mm[0]);
      out = out.replace(dm[0], kept.length ? `<defs>${kept.join("")}</defs>` : "");
    }
    const rnd = (v, d) => { const n = Number(v); return Number.isFinite(n) ? String(Number(n.toFixed(d))) : v; };
    out = out
      .replace(/(\b(?:x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|dx|dy|font-size|stroke-width|opacity|stroke-opacity|fill-opacity|stop-opacity|stdDeviation|refX|refY|markerWidth|markerHeight|offset)=")(-?\d+\.\d{3,})(")/g, (m, a, v, b) => a + rnd(v, 2) + b)
      .replace(/(\bd=")([^"]*)(")/g, (m, a, d, b) => a + d.replace(/-?\d+\.\d{3,}/g, (v) => rnd(v, 2)) + b)
      .replace(/(scale\()(-?\d+\.\d{4,})([, ]+)(-?\d+\.\d{4,})(\))/g, (m, a, v1, sep, v2, b) => a + rnd(v1, 3) + sep + rnd(v2, 3) + b);
    return out;
  };

  // ===== Studio UI, Undo/Redo & Direct Node Dragging =====
  const dslEl = document.getElementById("dslInput");
  const irEl = document.getElementById("irView");
  const vpEl = document.getElementById("viewport");
  const wrapEl = document.getElementById("canvasWrap");
  const statEl = document.getElementById("statLabel");
  const lintBtn = document.getElementById("btnLint");
  const lintPanel = document.getElementById("lintPanel");
  const zoomEl = document.getElementById("zoomLabel");
  const presetEl = document.getElementById("presetSelect");
  const themeEl = document.getElementById("themeSelect");
  const detailEl = document.getElementById("detailSelect");

  let showGrid = false, zoom = 1, panX = 0, panY = 0, lastRes = null;
  const hist = [], redoStack = [];
  const pushHist = (val) => { if (hist[hist.length - 1] !== val) { hist.push(val); if (hist.length > 60) hist.shift(); redoStack.length = 0; } };

  function applyTransform() { vpEl.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`; zoomEl.textContent = `${Math.round(zoom * 100)}%`; }
  function fitView() { zoom = 1; panX = 0; panY = 0; applyTransform(); }

  function render(saveHistory = false) {
    if (saveHistory) pushHist(dslEl.value);
    const res = compile(dslEl.value, { theme: themeEl.value, detail: (detailEl && detailEl.value) || "medium", grid: showGrid, sourceLinks:true });
    lastRes = res;
    vpEl.innerHTML = res.svg;
    statEl.textContent = `${res.count} atoms · ${res.canvas.w}×${res.canvas.h}`;
    irEl.textContent = JSON.stringify({ canvas: res.canvas, items: res.doc.items.length, edges: res.doc.edges.length, sample: res.doc.items.slice(0, 12) }, null, 2);
    const issues = [...res.errors, ...res.lintWarnings];
    if (issues.length === 0) {
      lintBtn.textContent = "0 告警"; lintBtn.className = "lint-ok";
      lintPanel.innerHTML = "当前基础检查未发现问题（不代表视觉质量已验证）。";
    } else {
      lintBtn.textContent = `${issues.length} 告警`; lintBtn.className = "lint-warn";
      lintPanel.innerHTML = issues.map(w => `• ${esc(w)}`).join("<br>");
    }
  }

  // Event bindings
  presetEl.addEventListener("change", () => { dslEl.value = PRESETS[presetEl.value] || PRESETS.transfir_v5; render(true); fitView(); });
  themeEl.addEventListener("change", () => render(false));
  if (detailEl) detailEl.addEventListener("change", () => render(false));
  dslEl.addEventListener("input", () => render(true));
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }
  const btnViewCanvas = document.getElementById("btnViewCanvas");
  const btnCodeEl = document.getElementById("btnCode");
  const editorPanelEl = document.getElementById("editorPanel");
  function setEditorOpen(open) {
    editorPanelEl.classList.toggle("open", open);
    btnCodeEl.classList.toggle("active", open);
    if (btnViewCanvas) btnViewCanvas.classList.toggle("active", !open);
  }
  btnCodeEl.addEventListener("click", () => setEditorOpen(true));
  vpEl.addEventListener('dblclick',event=>{
    const line=Number(event.target.closest('[data-source-line]')?.dataset.sourceLine);
    if(!line)return;
    const source=dslEl.value,normalized=normalizeMultiline(source).code;
    const expanded=expandLayoutContainers(expandMacros(normalized).code.split(/\r?\n/)).lines.join('\n');
    const lines=source.split('\n');
    const target=expanded.split('\n')[line-1]?.trim();
    let index=line-1;
    if (source!==expanded) {
      const matches=lines.flatMap((s,i)=>s.trim()===target?[i]:[]);
      if(matches.length!==1)return showToast(`展开后第 ${line} 行，无法唯一定位源指令`);
      index=matches[0];
    }
    const start=lines.slice(0,index).reduce((n,s)=>n+s.length+1,0);
    setEditorOpen(true);dslEl.focus();dslEl.setSelectionRange(start,start+lines[index].length);
  });
  if (btnViewCanvas) btnViewCanvas.addEventListener("click", () => setEditorOpen(false));
  const btnZoomIn = document.getElementById("btnZoomIn");
  const btnZoomOut = document.getElementById("btnZoomOut");
  if (btnZoomIn) btnZoomIn.addEventListener("click", () => { zoom = Math.min(3.5, zoom * 1.15); applyTransform(); });
  if (btnZoomOut) btnZoomOut.addEventListener("click", () => { zoom = Math.max(0.25, zoom * 0.87); applyTransform(); });
  // Dropdown menus (Insert & Export)
  const menuPairs = [
    ["btnInsertMenu", "insertMenu"],
    ["btnExportMenu", "exportMenu"]
  ].map(([bId, mId]) => [document.getElementById(bId), document.getElementById(mId)]);
  function closeAllMenus() {
    menuPairs.forEach(([b, m]) => { if (m) m.classList.remove("open"); if (b) b.setAttribute("aria-expanded", "false"); });
  }
  menuPairs.forEach(([b, m]) => {
    if (!b || !m) return;
    b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const wasOpen = m.classList.contains("open");
      closeAllMenus();
      if (!wasOpen) { m.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
    });
    m.addEventListener("click", () => closeAllMenus());
  });
  document.addEventListener("click", closeAllMenus);
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeAllMenus(); });
  const QUICK_SNIPPETS = {
    rect: (id, x, y) => `rect id=${id} x=${x} y=${y} w=128 h=46 rx=8 fill=#eff6ff stroke=#3b82f6 label="Module"`,
    zone: (id, x, y) => `zone id=${id} x=${x} y=${y} w=240 h=120 rx=10 fill=#f8fafc stroke=#94a3b8 dash=6,4 label="Stage"`,
    slab: (id, x, y) => `slab id=${id} x=${x} y=${y} w=28 h=84 tilt=0.22 fill=#bfdbfe top=#dbeafe side=#93c5fd stroke=#1e3a8a`,
    vec:  (id, x, y) => `vec id=${id} x=${x} y=${y} n=5 dir=h cw=18 ch=18`,
    math: (id, x, y) => `math id=${id} x=${x} y=${y} size=13 expr="\\hat{z}_e = \\frac{h_e}{\\|h_e\\|_2}"`,
    row:  (id, x, y) => `row x=${x} y=${y} gap=14 align=center
  rect id=${id}_a w=96 h=40 rx=6 fill=#eff6ff stroke=#3b82f6 label="Input"
  rect id=${id}_b w=96 h=40 rx=6 fill=#f0fdf4 stroke=#16a34a label="Output"
end`,
    bars: (id, x, y) => `bars id=${id} x=${x} y=${y} w=150 h=96 values=32,58,76,92 colors=#94a3b8,#60a5fa,#34d399,#2563eb`,
    radar:(id, x, y) => `radar id=${id} cx=${x + 60} cy=${y + 56} r=50 labels="MRR,H@1,H@3,H@10,Spd" values=0.88,0.79,0.85,0.92,0.81`,
    dag:  (id, x, y) => `dag x=${x} y=${y} gapx=56 gapy=20\n  node ${id}_a w=92 h=36 label="Input"\n  node ${id}_b w=92 h=36 fill=#f0fdf4 stroke=#16a34a label="Branch 1"\n  node ${id}_c w=92 h=36 fill=#fef3c7 stroke=#d97706 label="Branch 2"\n  node ${id}_d w=92 h=36 fill=#eff6ff stroke=#2563eb label="Fusion"\n  link ${id}_a -> ${id}_b\n  link ${id}_a -> ${id}_c\n  link ${id}_b -> ${id}_d\n  link ${id}_c -> ${id}_d\nend`,
    boxplot:(id, x, y)=> `boxplot id=${id} x=${x} y=${y} w=200 h=124 data="0.58,0.63,0.68,0.73,0.79;0.71,0.76,0.82,0.87,0.93" labels="Base,Ours" colors="#94a3b8,#2563eb"`,
    db:   (id, x, y) => `icon id=${id} kind=db x=${x} y=${y} size=32 color=#0284c7`,
    gpu:  (id, x, y) => `icon id=${id} kind=gpu x=${x} y=${y} size=32 color=#7c3aed`,
    server:(id, x, y)=> `icon id=${id} kind=server x=${x} y=${y} size=32 color=#334155`,
    lock: (id, x, y) => `icon id=${id} kind=lock x=${x} y=${y} size=32 color=#059669`
  };
  let quickSeq = 1;
  document.querySelectorAll("[data-insert]").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-insert");
      const fn = QUICK_SNIPPETS[key];
      if (!fn) return;
      const cw = lastRes ? lastRes.canvas.w : 900, ch = lastRes ? lastRes.canvas.h : 500;
      const ox = Math.max(40, Math.min(cw - 180, Math.round(cw * 0.42 + ((quickSeq * 23) % 70) - 35)));
      const oy = Math.max(40, Math.min(ch - 120, Math.round(ch * 0.42 + ((quickSeq * 17) % 50) - 25)));
      const snippet = fn(`n_${key}_${quickSeq++}`, ox, oy);
      dslEl.value = dslEl.value.trimEnd() + "\n" + snippet + "\n";
      render(true);
      setEditorOpen(true);
      showToast(`已插入 · ${btn.textContent.trim()}`);
    });
  });
  document.getElementById("tabDsl").addEventListener("click", (e) => { e.currentTarget.classList.add("active"); document.getElementById("tabIr").classList.remove("active"); dslEl.style.display = "block"; irEl.style.display = "none"; });
  document.getElementById("tabIr").addEventListener("click", (e) => { e.currentTarget.classList.add("active"); document.getElementById("tabDsl").classList.remove("active"); dslEl.style.display = "none"; irEl.style.display = "block"; });
  document.getElementById("btnGrid").addEventListener("click", (e) => { showGrid = !showGrid; e.currentTarget.classList.toggle("active", showGrid); render(false); });
  lintBtn.addEventListener("click", () => { setEditorOpen(true); lintPanel.classList.toggle("open"); });
  document.getElementById("btnFit").addEventListener("click", fitView);

  const undo = () => { if (hist.length > 1) { redoStack.push(hist.pop()); dslEl.value = hist[hist.length - 1]; render(false); } };
  const redo = () => { if (redoStack.length) { const v = redoStack.pop(); hist.push(v); dslEl.value = v; render(false); } };
  document.getElementById("btnUndo").addEventListener("click", undo);
  document.getElementById("btnRedo").addEventListener("click", redo);
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  });

  // Local photo upload embedding
  document.getElementById("btnPhoto").addEventListener("click", () => document.getElementById("photoInput").click());
  document.getElementById("photoInput").addEventListener("change", (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const key = "img_" + Date.now();
      window._semagramMedia[key] = reader.result;
      dslEl.value += `\nphoto id=${key} src=${key} x=80 y=80 w=140 h=100`;
      render(true);
    };
    reader.readAsDataURL(file);
  });

  // Exports
  const dl = (href, name) => { const a = document.createElement("a"); a.href = href; a.download = name; a.click(); };
  document.getElementById("btnSvg").addEventListener("click", () => { dl(URL.createObjectURL(new Blob([lastRes.svg], { type: "image/svg+xml;charset=utf-8" })), "semagram_figure.svg"); showToast("已导出 SVG 矢量图"); });
  document.getElementById("btnJson").addEventListener("click", () => { dl(URL.createObjectURL(new Blob([JSON.stringify(lastRes.doc, (k, v) => v instanceof Map ? Object.fromEntries(v) : v, 2)], { type: "application/json" })), "semagram_ir.json"); showToast("已导出 JSON IR"); });
  // Vector PDF export via dedicated print window with exact SVG artboard page size
  document.getElementById("btnPdf").addEventListener("click", () => {
    const w = lastRes.canvas.w, h = lastRes.canvas.h;
    const win = window.open("", "_blank");
    if (!win) { zoomEl.textContent = "请允许弹窗以保存矢量 PDF"; return; }
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Semagram Vector PDF</title><style>@page{size:${w}px ${h}px;margin:0}html,body{margin:0;padding:0;width:${w}px;height:${h}px;background:#fff;overflow:hidden}svg{display:block;width:${w}px;height:${h}px}</style></head><body>${lastRes.svg}<script>window.onload=()=>{window.focus();window.print();};<\/script></body></html>`);
    win.document.close();
  });

  // Zero-dependency pure-JS PPTX exporter (ZIP STORE method + CRC32)
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  // Base64 -> bytes without relying on atob (works in browser and Node shim alike)
  function b64ToBytes(b64) {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const clean = String(b64 || "").replace(/[^A-Za-z0-9+/=]/g, "");
    const idx = ch => (ch === "=" ? 64 : chars.indexOf(ch));
    const out = new Uint8Array(Math.floor(clean.length * 3 / 4) + 3);
    let p = 0, i = 0;
    while (i < clean.length) {
      const e1 = idx(clean[i++]), e2 = idx(clean[i++]), e3 = idx(clean[i++]), e4 = idx(clean[i++]);
      if (e1 < 0 || e2 < 0) break;
      out[p++] = (e1 << 2) | (e2 >> 4);
      if (e3 !== 64 && e3 >= 0) out[p++] = ((e2 & 15) << 4) | (e3 >> 2);
      if (e4 !== 64 && e4 >= 0) out[p++] = ((e3 & 3) << 6) | e4;
    }
    return out.subarray(0, p);
  }
  /* __NATIVE_GEOMETRY__ */
  function buildNativePptx(dsl, theme) {
    const fragments = new Map(), trace = [], issues = [];
    const {doc} = compile(dsl, { ...(typeof theme === 'string' ? {theme} : theme), fragments });
    if (doc.errors.length) throw Error(doc.errors.join('\n'));
    const themeKey = typeof theme === "string" ? theme : theme?.theme;
    const fontOpt = (typeof theme === "object" && theme && theme.font) || doc.canvas.font || "arial";
    theme = (typeof theme === "object" && theme && !theme.theme && theme.ink) ? theme : (THEMES[themeKey] || THEMES.original);
    const latinFont = /^(times|serif|tnr|times new roman)$/i.test(String(fontOpt)) ? "Times New Roman" : "Arial";
    const eaFont = "宋体";
    const w = doc.canvas.w, h = doc.canvas.h;
    const emu = v => Math.round(v * 9525);
    const hex6 = c => {
      const rgb=String(c).match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
      if(rgb)return rgb.slice(1).map(v=>Math.min(255,+v).toString(16).padStart(2,'0')).join('').toUpperCase();
      if(/^#[0-9a-f]{3}$/i.test(c))return c.slice(1).split('').map(v=>v+v).join('').toUpperCase();
      const r = resolveColor(c, theme, "#111827");
      const m = String(r).match(/^#([0-9a-fA-F]{6})$/);
      return m ? m[1].toUpperCase() : "111827";
    };
    const xesc = s => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    let spId = 2;
    const shapes = [];
    const lnDashXml = (dash, widthPx) => {
      if (!dash || dash === 'none' || dash === '0') return '';
      // DrawingML expresses each dash and gap as 1/1000 percent of line width.
      const parts = String(dash).trim().split(/[\s,]+/).map(Number);
      if (!(widthPx > 0) || !parts.every(v=>Number.isFinite(v) && v>=0)) return '<a:prstDash val="dash"/>';
      if (!parts.some(Boolean)) return '';
      if (parts.length%2) parts.push(...parts);
      const units = value => Math.min(2147483647,Math.round(value*100000/widthPx));
      let xml='';
      for(let i=0;i<parts.length;i+=2) xml+=`<a:ds d="${units(parts[i])}" sp="${units(parts[i+1])}"/>`;
      return `<a:custDash>${xml}</a:custDash>`;
    };
    const addBox = (name, x, y, bw, bh, fill, stroke, sw, prst, label, labelColor, lsz, bold, dash, radius) => {
      const shortSide=Math.min(bw,bh);
      const adjustments=prst==='roundRect' && radius>0 && shortSide>0
        ? `<a:avLst><a:gd name="adj" fmla="val ${Math.min(50000,Math.round(100000*radius/shortSide))}"/></a:avLst>` : '<a:avLst/>';
      const id = spId++;
      const fillXml = (!fill || fill === "none") ? `<a:noFill/>` : `<a:solidFill><a:srgbClr val="${hex6(fill)}"/></a:solidFill>`;
      const lnXml = (!stroke || stroke === "none") ? `<a:ln><a:noFill/></a:ln>` : `<a:ln w="${Math.round(num(sw, 1.2) * 12700)}"><a:solidFill><a:srgbClr val="${hex6(stroke)}"/></a:solidFill>${lnDashXml(dash,num(sw,1.2)/0.75)}</a:ln>`;
      const lines = label ? String(label).split(/\\n|\n/) : [];
      const txXml = lines.length ? `<p:txBody><a:bodyPr anchor="ctr" wrap="none" lIns="0" tIns="0" rIns="0" bIns="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>` +
        lines.map(l => `<a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="${Math.round(num(lsz, 12) * 75)}" b="${bold ? 1 : 0}"><a:solidFill><a:srgbClr val="${hex6(labelColor || "#111827")}"/></a:solidFill><a:latin typeface="${latinFont}"/><a:ea typeface="${eaFont}"/><a:cs typeface="${latinFont}"/></a:rPr><a:t>${xesc(l)}</a:t></a:r></a:p>`).join("") +
        `</p:txBody>` : `<p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody>`;
      shapes.push(`<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xesc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${Math.max(1000, emu(bw))}" cy="${Math.max(1000, emu(bh))}"/></a:xfrm><a:prstGeom prst="${prst}">${adjustments}</a:prstGeom>${fillXml}${lnXml}</p:spPr>${txXml}</p:sp>`);
    };
    // Native equation: a text box whose paragraph carries an OMML (a14:m / m:oMathPara) object,
    // so PowerPoint treats it as a real editable formula rather than plain text.
    const addMath = (name, expr, x, y, sz, color, bold, align) => {
      const id = spId++;
      const visLen = String(expr).replace(/\\[a-zA-Z]+|[{}^_\s]/g, "").length || 4;
      const tw = Math.max(24, visLen * sz * 0.58);
      const center = align === "middle" || align === "center";
      const bw = center ? tw * 2 : tw * 1.2;
      const bx = center ? x - bw / 2 : (align === 'end' ? x - bw : x);
      const jc = center ? "centerGroup" : (align === "end" ? "right" : "left");
      const omath = latexToOmml(expr, { sz, color: hex6(color), bold: !!bold });
      shapes.push(`<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xesc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${emu(bx)}" y="${emu(y - sz * 1.55)}"/><a:ext cx="${Math.max(1000, emu(bw))}" cy="${emu(sz * 2.5)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/><a:p><a:pPr algn="${center ? "ctr" : align === "end" ? "r" : "l"}"/><a14:m><m:oMathPara><m:oMathParaPr><m:jc m:val="${jc}"/></m:oMathParaPr><m:oMath>${omath}</m:oMath></m:oMathPara></a14:m><a:endParaRPr lang="en-US" sz="${Math.round(sz * 75)}"/></a:p></p:txBody></p:sp>`);
    };
    const addPoly = (name, pts, fill, stroke, sw, closePath = true) => {
      if (!pts || pts.length < 2) return;
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const minX = Math.min(...xs), minY = Math.min(...ys);
      const pw = Math.max(1, Math.max(...xs) - minX), ph = Math.max(1, Math.max(...ys) - minY);
      const id = spId++;
      const fillXml = (!closePath || !fill || fill === "none") ? `<a:noFill/>` : `<a:solidFill><a:srgbClr val="${hex6(fill)}"/></a:solidFill>`;
      const lnXml = (!stroke || stroke === "none") ? `<a:ln><a:noFill/></a:ln>` : `<a:ln w="${Math.round(num(sw, 1.2) * 12700)}"><a:solidFill><a:srgbClr val="${hex6(stroke)}"/></a:solidFill></a:ln>`;
      const pathCmds = pts.map((p, idx) => {
        const px = Math.round(((p[0] - minX) / pw) * 10000);
        const py = Math.round(((p[1] - minY) / ph) * 10000);
        return idx === 0 ? `<a:moveTo><a:pt x="${px}" y="${py}"/></a:moveTo>` : `<a:lnTo><a:pt x="${px}" y="${py}"/></a:lnTo>`;
      }).join("") + (closePath ? `<a:close/>` : ``);
      shapes.push(`<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xesc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${emu(minX)}" y="${emu(minY)}"/><a:ext cx="${Math.max(1000, emu(pw))}" cy="${Math.max(1000, emu(ph))}"/></a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="10000" b="10000"/><a:pathLst><a:path w="10000" h="10000">${pathCmds}</a:path></a:pathLst></a:custGeom>${fillXml}${lnXml}</p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody></p:sp>`);
    };
    // Raster asset (photo / sticker) embedded into the OOXML package as ppt/media/*
    const mediaParts = [];
    const mediaRels = [];
    const addPic = (name, x, y, w, h, uri) => {
      const m = /^data:image\/(png|jpe?g|gif|webp);base64,([\s\S]+)$/i.exec(String(uri || ""));
      if (!m) return false;
      const ext = m[1].toLowerCase() === "jpg" ? "jpeg" : m[1].toLowerCase();
      const bytes = b64ToBytes(m[2]);
      if (!bytes.length) return false;
      const idx = mediaParts.length + 1;
      const file = `image${idx}.${ext}`;
      mediaParts.push({ name: `ppt/media/${file}`, data: bytes });
      const rid = `rIdImg${idx}`;
      mediaRels.push({ id: rid, target: `../media/${file}` });
      const id = spId++;
      shapes.push(`<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${xesc(name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="0"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`);
      return true;
    };
    const addLine = (name, x1, y1, x2, y2, stroke, sw, arrowEnd, dash) => {
      const id = spId++;
      const lx = Math.min(x1, x2), ly = Math.min(y1, y2);
      const lw = Math.max(1000, emu(Math.abs(x2 - x1))), lh = Math.max(1000, emu(Math.abs(y2 - y1)));
      const flipH = x2 < x1 ? ' flipH="1"' : '';
      const flipV = y2 < y1 ? ' flipV="1"' : '';
      const tailXml = arrowEnd ? '<a:tailEnd type="triangle" w="med" len="med"/>' : '';
      shapes.push(`<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id}" name="${xesc(name)}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm${flipH}${flipV}><a:off x="${emu(lx)}" y="${emu(ly)}"/><a:ext cx="${lw}" cy="${lh}"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="${Math.round(num(sw, 1.3) * 12700)}"><a:solidFill><a:srgbClr val="${hex6(stroke)}"/></a:solidFill>${lnDashXml(dash)}${tailXml}</a:ln></p:spPr></p:cxnSp>`);
    };

    const radialFillXml = (c0, c1, alpha) => {
      const alphaXml = alpha !== undefined ? `<a:alpha val="${Math.round(100000*Math.max(0,Math.min(1,num(alpha,1))))}"/>` : "";
      const stop = (pos, c) => `<a:gs pos="${pos}">${alphaXml ? `<a:srgbClr val="${hex6(c)}">${alphaXml}</a:srgbClr>` : `<a:srgbClr val="${hex6(c)}"/>`}</a:gs>`;
      return `<a:gradFill><a:gsLst>${stop(0,c0)}${stop(100000,c1)}</a:gsLst><a:path path="circle"><a:fillToRect l="50000" t="50000" r="50000" b="50000"/></a:path></a:gradFill>`;
    };
    function mark(it, first, issue, before) {
      const approximations=[];
      const sh = shadowSpec(it.attrs.shadow) || (it.type==='box3d' && it.attrs.shadow!=='0' ? DEFAULT_SHADOW : null);
      if (!issue && first!==spId && sh) {
        const idx = it.type==='panel' && before!==undefined ? before : shapes.length-1;
        const last=shapes[idx], close=last.startsWith('<p:grpSp>')?'</p:grpSpPr>':'</p:spPr>';
        const dist=Math.round(Math.hypot(sh.dx,sh.dy)*9525);
        const dir=Math.round(((Math.atan2(sh.dy,sh.dx)*180/Math.PI+360)%360)*60000);
        const effect=`<a:effectLst><a:outerShdw blurRad="${Math.round(sh.blur*9525)}" dist="${dist}" dir="${dir}" algn="ctr" rotWithShape="0"><a:srgbClr val="0F172A"><a:alpha val="${Math.round(sh.opacity*100000)}"/></a:srgbClr></a:outerShdw></a:effectLst>`;
        if (last.includes(close)) shapes[idx]=last.replace(close,effect+close);
        else approximations.push('shadow');
      }
      if(it.attrs.dashoffset!==undefined && num(it.attrs.dashoffset,0)!==0) approximations.push('dashoffset');
      if(it.type==='illustration' && it.attrs.opacity!==undefined && num(it.attrs.opacity,1)!==1) approximations.push('opacity');
      if(it.type==='math' && it.attrs.halo && it.attrs.halo!=='none') approximations.push('halo');
      if(it.type==='ellipse') {
        const rg=radialGradSpec(it.attrs.fill), blurred=blurSigma(it.attrs.blur)>0;
        if(!rg && String(it.attrs.fill||'').toLowerCase()!=='none' && it.attrs.solid!=='1') approximations.push(blurred?'radial gradient and blur':'radial gradient');
        else if(blurred) approximations.push('blur');
      }
      if(it.type==='path' && /[aA]/.test(it.attrs.d||''))approximations.push('arc to cubic');
      if(it.attrs.pattern && it.attrs.pattern!=='none') approximations.push('pattern');
      const row = {line:it.line, type:it.type || 'edge', id:it.id || null,approximations,svgFragment:!!fragments.get(it),
        shapeIds:Array.from({length:spId-first},(_,i)=>first+i)};
      trace.push(row);
      if (issue || first===spId) issues.push({...row, reason:issue || 'no native geometry'});
    }
    function drawText(name,txt,x,y,size,align,color,bold,rotation=0,halo=null,haloWidth=0) {
      const tw=Math.max(1,measureW(txt,size,latinFont==='Arial'?FONT_SANS:FONT_SERIF,bold?'700':'400'));
      const ax=x-(align==='middle'?tw/2:align==='end'?tw:0);
      const rad=rotation*Math.PI/180,dx=ax+tw/2-x,dy=-size*.32;
      const px=x+dx*Math.cos(rad)-dy*Math.sin(rad)-tw/2,py=y+dx*Math.sin(rad)+dy*Math.cos(rad)-size*.8;
      addBox(name,px,py,tw,size*1.6,'none','none',0,'rect',txt,color,size,bold);
      if(halo && halo!=='none') {
        const hw=Math.round(Math.max(0.5,haloWidth||Math.max(1.5,size*0.18))*12700);
        shapes[shapes.length-1]=shapes.at(-1).replace(/(<a:rPr[^>]*>)/,`$1<a:ln w="${hw}"><a:solidFill><a:srgbClr val="${hex6(halo)}"/></a:solidFill></a:ln>`);
      }
      if(rotation) shapes[shapes.length-1]=shapes.at(-1).replace('<a:xfrm>',`<a:xfrm rot="${Math.round(rotation*60000)}">`);
      const alignment=align==='middle'?'ctr':align==='end'?'r':'l';
      shapes[shapes.length-1]=shapes.at(-1).replaceAll('algn="ctr"',`algn="${alignment}"`);
    }
    function drawFragment(it) {
      const parts=nativeFragments(fragments.get(it) || '');
      const base=it.id || `${it.type}_L${it.line}`;
      const start=shapes.length;
      for (const [index,p] of parts.entries()) {
        const a=p.a, name=`${base}_${index}`, sw=num(a['stroke-width'],1)*p.k;
        if (a['data-prim']==='pattern') continue;
        const stroke=a.stroke || 'none', fill=a.fill || 'none';
        if (p.commands) {
          const pts=p.commands.flatMap(c=>c[1]);
          if (!pts.length || !pts.flat().every(Number.isFinite)) throw Error('invalid geometry');
          const xs=pts.map(v=>v[0]), ys=pts.map(v=>v[1]);
          const left=Math.min(...xs),top=Math.min(...ys),bw=Math.max(1,Math.max(...xs)-left),bh=Math.max(1,Math.max(...ys)-top);
          const commands=p.commands.map(([op,coords])=>op==='close'?'<a:close/>':`<a:${op}>${coords.map(([u,v])=>`<a:pt x="${Math.round((u-left)*10000/bw)}" y="${Math.round((v-top)*10000/bh)}"/>`).join('')}</a:${op}>`).join('');
          const ink=(c,alpha)=>`<a:srgbClr val="${hex6(c)}"><a:alpha val="${Math.round(100000*Math.max(0,Math.min(1,num(alpha,1))))}"/></a:srgbClr>`;
          let paint=fill==='none'?'<a:noFill/>':`<a:solidFill>${ink(fill,a['fill-opacity'])}</a:solidFill>`;
          if (it.type==='block_arrow') {
            const b=it.attrs, angle=({up:270,left:180,down:90})[b.dir]||0;
            paint=`<a:gradFill><a:gsLst><a:gs pos="0">${ink(b.c0||b.fill||'#d9ead3',b.alpha)}</a:gs><a:gs pos="100000">${ink(b.c1||b.fill||'#93c47d',b.alpha)}</a:gs></a:gsLst><a:lin ang="${angle*60000}" scaled="0"/></a:gradFill>`;
          }
          const ln=stroke==='none'?'<a:ln><a:noFill/></a:ln>':`<a:ln w="${emu(sw)}" cap="rnd"><a:solidFill>${ink(stroke,a['stroke-opacity'])}</a:solidFill>${lnDashXml(a['stroke-dasharray'],sw)}<a:round/>${a['marker-start']?'<a:headEnd type="triangle"/>':''}${a['marker-end']?'<a:tailEnd type="triangle"/>':''}</a:ln>`;
          shapes.push(`<p:sp><p:nvSpPr><p:cNvPr id="${spId++}" name="${xesc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${emu(left)}" y="${emu(top)}"/><a:ext cx="${emu(bw)}" cy="${emu(bh)}"/></a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="10000" b="10000"/><a:pathLst><a:path w="10000" h="10000">${commands}</a:path></a:pathLst></a:custGeom>${paint}${ln}</p:spPr></p:sp>`);
        } else if (p.box) {
          if (!p.box.every(Number.isFinite)) throw Error('invalid box');
          const grad = /^(.+?)->(.+)$/.exec(String(it.attrs.fill || ''));
          addBox(name,...p.box,grad?'#ffffff':fill,stroke,sw*.75,p.tag==='rect'?(+a.rx?'roundRect':'rect'):'ellipse','',null,0,false,a['stroke-dasharray'],+a.rx);
          if (grad) {
            const ang = ({ right: 0, down: 90, left: 180, up: 270 })[String(it.attrs.dir || 'right').toLowerCase()] ?? 0;
            const g0 = resolveColor(grad[1], theme, theme.bg), g1 = resolveColor(grad[2], theme, theme.bg);
            const gx = `<a:gradFill><a:gsLst><a:gs pos="0"><a:srgbClr val="${hex6(g0)}"/></a:gs><a:gs pos="100000"><a:srgbClr val="${hex6(g1)}"/></a:gs></a:gsLst><a:lin ang="${ang * 60000}" scaled="0"/></a:gradFill>`;
            shapes[shapes.length-1] = shapes.at(-1).replace(/<a:solidFill><a:srgbClr val="FFFFFF"\/><\/a:solidFill>/, gx);
          }
          if(a['fill-opacity']!==undefined && fill!=='none') {
            const alpha=Math.round(100000*Math.max(0,Math.min(1,num(a['fill-opacity'],1))));
            shapes[shapes.length-1]=shapes.at(-1).replace(/<a:srgbClr val="([A-F0-9]+)"\/>/,`<a:srgbClr val="$1"><a:alpha val="${alpha}"/></a:srgbClr>`);
          }
          if (p.rotation) shapes[shapes.length-1]=shapes.at(-1).replace('<a:xfrm>',`<a:xfrm rot="${Math.round(p.rotation*60000)}">`);
        } else if (p.text) drawText(name,p.text,...p.origin,num(a['font-size'],12)*p.k,a['text-anchor'],fill,+a['font-weight']>=600,p.rotation,it.attrs.halo,it.attrs.halo_width!==undefined?num(it.attrs.halo_width):0);
        else if (p.image) { if (!addPic(name,p.image.x,p.image.y,p.image.w,p.image.h,p.image.href)) throw Error('unsupported image'); }
      }
      if (shapes.length-start>1) groupShapes(start,base);
    }
    function groupShapes(start,base) {
        const children=shapes.splice(start).join('');
        const boxes=[...children.matchAll(/<a:off x="(-?\d+)" y="(-?\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>/g)].map(m=>m.slice(1).map(Number));
        const x=Math.min(...boxes.map(b=>b[0])),y=Math.min(...boxes.map(b=>b[1]));
        const cx=Math.max(...boxes.map(b=>b[0]+b[2]))-x,cy=Math.max(...boxes.map(b=>b[1]+b[3]))-y;
        const off=`x="${x}" y="${y}"`,ext=`cx="${cx}" cy="${cy}"`;
        shapes.push(`<p:grpSp><p:nvGrpSpPr><p:cNvPr id="${spId++}" name="${xesc(base)}"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off ${off}/><a:ext ${ext}/><a:chOff ${off}/><a:chExt ${ext}/></a:xfrm></p:grpSpPr>${children}</p:grpSp>`);
    }
    const shared=new Set(['icon','illustration','logo','block_arrow','brace','legend','path','line','box3d','heatmap','scatter','hop_graph','edge','rsi_atom','slab','vec','module','banner','bars','grouped_bars','curve','timeline','radar','boxplot','bubble','donut','pie','tokens','badge','dot_row','chip_row','code','table','zoom_callout','status_badge']);
    const drawItem=it=>{
      const a = it.attrs;
      const first=spId, before=shapes.length;
      if (it.type==='rsi_atom' && !_customPrimitives[a.name]) return mark(it,first,'unregistered atom',before);
      if (shared.has(it.type) || (it.type==='circle' && a.alpha && !a.label && !radialGradSpec(a.fill)) || (it.type==='rect' && (a.rot || a.sub || /->/.test(String(a.fill||''))))) {
        try {drawFragment(it);mark(it,first,null,before);}
        catch (err) {shapes.length=before;spId=first;mark(it,first,err.message,before);}
        return;
      }
      if (it.type === "rect" || it.type === "zone" || it.type === "banner") {
        const zone = it.type === 'zone', radius = num(a.rx, zone ? num(doc.canvas.zone_rx, 12) : num(doc.canvas.rect_rx, 8));
        addBox(it.id || it.type, num(a.x), num(a.y), num(a.w,80), num(a.h,40),
          resolveColor(a.fill,theme,theme.bg), resolveColor(a.stroke,theme,zone?theme.muted:theme.ink),
          num(a.sw,zone?1.4:1.3)*0.75, radius>0?'roundRect':'rect', a.label, a.label_color || '#111827',
          a.label_size || 12, parseWeight(a.weight,'700') >= '600', a.dash, radius);
      } else if (it.type === "panel") {
        const x = num(a.x), y = num(a.y), pw = num(a.w, 220), ph = num(a.h, 120), rx = num(a.rx, 12);
        const fl = resolveColor(a.fill, theme, "#f8fafc"), st = resolveColor(a.stroke, theme, "#cbd5e1");
        addBox(it.id || "panel", x, y, pw, ph, fl, st,
          num(a.sw, 1.2) * 0.75, rx > 0 ? "roundRect" : "rect", "", "#111827", 8, false, a.dash, rx);
        if (a.opacity !== undefined) {
          const alpha = Math.round(100000 * Math.max(0, Math.min(1, num(a.opacity))));
          shapes[shapes.length - 1] = shapes.at(-1).replace(/<a:srgbClr val="([A-F0-9]+)"\/>/, `<a:srgbClr val="$1"><a:alpha val="${alpha}"/></a:srgbClr>`);
        }
        if (a.title) {
          const tsz = num(a.title_size, num(a.size, 13.5)), pad = num(a.pad, 12), center = a.title_align === "center";
          const tstyle = String(a.title_style || "bar").toLowerCase();
          const tcol = resolveColor(a.title_color, theme, "#1e293b");
          const titleX = center ? x + pw / 2 : x + pad, align = center ? "middle" : "start";
          const titleW = measureW(String(a.title), tsz, latinFont === "Arial" ? FONT_SANS : FONT_SERIF, parseWeight(a.weight, "700"));
          const derivedAccent = () => {
            if (a.accent) return resolveColor(a.accent, theme, "#1d4ed8");
            const srgb = hexRgb(st);
            if (srgb) {
              const chroma = (Math.max(...srgb) - Math.min(...srgb)) / 255;
              const lum = (0.299 * srgb[0] + 0.587 * srgb[1] + 0.114 * srgb[2]) / 255;
              if (chroma >= 0.25 && lum < 0.85) return st;
            }
            return saturateHex(fl);
          };
          if (tstyle === "bar") {
            const barH = Math.max(24, num(a.bar_h, tsz * 1.9));
            const barFill = a.bar_color ? resolveColor(a.bar_color, theme, "#1d4ed8") : (a.accent ? resolveColor(a.accent, theme, "#1d4ed8") : saturateHex(fl));
            const rgb = hexRgb(barFill) || [30, 64, 175];
            const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
            const barTcol = a.title_color ? tcol : (lum < 0.62 ? "#ffffff" : "#111827");
            addBox(`${it.id || "panel"}_bar`, x, y, pw, barH, barFill, "none", 0, rx > 0 ? "roundRect" : "rect", "", "#111827", 8, false, undefined, rx);
            addBox(`${it.id || "panel"}_bar2`, x, y + barH / 2, pw, barH / 2, barFill, "none", 0, "rect", "", "#111827", 8, false);
            drawText(`${it.id || "panel"}_title`, String(a.title), titleX, y + barH / 2 + tsz * 0.35, tsz, align, barTcol, parseWeight(a.weight, "700") >= "600");
          } else if (tstyle === "line") {
            const accent = derivedAccent();
            const lineW = Math.max(8, pw - rx * 2);
            addBox(`${it.id || "panel"}_line`, x + rx, y + 1.5, lineW, 3.5, accent, "none", 0, "roundRect", "", "#111827", 8, false, undefined, 1.75);
            drawText(`${it.id || "panel"}_title`, String(a.title), titleX, y + pad + tsz * 0.82 + 2, tsz, align, tcol, parseWeight(a.weight, "700") >= "600");
          } else {
            drawText(`${it.id || "panel"}_title`, String(a.title), titleX, y + pad + tsz * 0.82, tsz, align, tcol, parseWeight(a.weight, "700") >= "600");
            if (a.accent) {
              const aw = Math.min(Math.max(16, num(a.accent_w, titleW)), Math.max(8, pw - pad * 2));
              const ax = center ? x + pw / 2 - aw / 2 : x + pad;
              addBox(`${it.id || "panel"}_accent`, ax, y + pad + tsz * 0.82 + 5, aw, 2, resolveColor(a.accent, theme, "#1d4ed8"), "none", 0, "roundRect", "", "#111827", 8, false, undefined, 1);
            }
          }
        }
      } else if (it.type === "asset" || it.type === "photo") {
        const ax = num(a.x), ay = num(a.y), aw = num(a.w, 120), ah = num(a.h, 90);
        const uri = String(a.src || "");
        if (!addPic(it.id || it.type, ax, ay, aw, ah, uri)) {
          mark(it,first,'missing or unsupported image',before);
          return;
        }
      } else if (it.type === "circle" || it.type === "dot") {
        const r = num(a.r, 12);
        const rg = radialGradSpec(a.fill);
        addBox(it.id || it.type, num(a.cx) - r, num(a.cy) - r, r * 2, r * 2, rg ? '#ffffff' : (a.fill || "#93c5fd"), a.stroke || "#111827", a.sw, "ellipse", a.label, a.label_color || "#111827", a.label_size || 12, true, a.dash);
        if (rg) {
          const g0 = resolveColor(rg.c0, theme, theme.bg), g1 = resolveColor(rg.c1, theme, theme.bg);
          shapes[shapes.length-1] = shapes.at(-1).replace(/<a:solidFill><a:srgbClr val="FFFFFF"\/><\/a:solidFill>/, radialFillXml(g0, g1, a.alpha));
        }
      } else if (it.type === "ellipse") {
        const rx = num(a.rx, 40), ry = num(a.ry, 30), c=hex6(a.fill||theme.query);
        const rg = radialGradSpec(a.fill);
        if (rg) {
          addBox(it.id || it.type, num(a.cx) - rx, num(a.cy) - ry, rx * 2, ry * 2, '#ffffff', a.stroke || 'none', num(a.sw,.8)*.75, 'ellipse', '', '#111827', 11, false, a.dash);
          const g0 = resolveColor(rg.c0, theme, theme.bg), g1 = resolveColor(rg.c1, theme, theme.bg);
          shapes[shapes.length-1] = shapes.at(-1).replace(/<a:solidFill><a:srgbClr val="FFFFFF"\/><\/a:solidFill>/, radialFillXml(g0, g1, a.opacity));
        } else if (String(a.fill || '').toLowerCase() === 'none') {
          addBox(it.id || it.type, num(a.cx) - rx, num(a.cy) - ry, rx * 2, ry * 2, 'none', a.stroke || 'none', num(a.sw,.8)*.75, 'ellipse', '', '#111827', 11, false, a.dash);
        } else if (a.solid === "1") {
          addBox(it.id || it.type, num(a.cx) - rx, num(a.cy) - ry, rx * 2, ry * 2, a.fill || theme.query, a.stroke || 'none', num(a.sw,.8)*.75, 'ellipse', '', '#111827', 11, false, a.dash);
          if (a.opacity !== undefined) {
            const alpha = Math.round(100000 * Math.max(0, Math.min(1, num(a.opacity))));
            shapes[shapes.length-1] = shapes.at(-1).replace(/<a:srgbClr val="([A-F0-9]+)"\/>/, `<a:srgbClr val="$1"><a:alpha val="${alpha}"/></a:srgbClr>`);
          }
        } else {
          addBox(it.id || it.type, num(a.cx) - rx, num(a.cy) - ry, rx * 2, ry * 2, 'none', a.stroke || 'none', num(a.sw,.8)*.75, 'ellipse', '', '#111827', 11, false, a.dash);
          const stop=(pos,v)=>`<a:gs pos="${pos}"><a:srgbClr val="${c}"><a:alpha val="${Math.round(Math.min(1,Math.max(0,v))*100000)}"/></a:srgbClr></a:gs>`;
          shapes[shapes.length-1]=shapes.at(-1).replace('<a:noFill/>',`<a:gradFill><a:gsLst>${stop(0,num(a.alpha,.45))}${stop(100000,.03)}</a:gsLst><a:path path="circle"><a:fillToRect l="50000" t="50000" r="50000" b="50000"/></a:path></a:gradFill>`);
        }
        if (num(a.rot, 0)) shapes[shapes.length-1] = shapes.at(-1).replace('<a:xfrm>', `<a:xfrm rot="${Math.round(num(a.rot) * 60000)}">`);
      } else if (it.type === "math") {
        const sz = num(a.size, 12.5);
        addMath(it.id || "math", a.expr || "", num(a.x), num(a.y), sz, a.color || theme.ink, parseWeight(a.weight, "400") >= "600", a.align);
      } else if (it.type === "text") {
        const txt = String(a.text || "");
        drawText(it.id || it.type,txt,num(a.x),num(a.y),num(a.size,12.5),a.align,a.color || theme.ink,parseWeight(a.weight,'400') >= '600',num(a.rot),a.halo,a.halo_width!==undefined?num(a.halo_width):0);
      } else if (it.type === "poly" && a.pts) {
        const pts = String(a.pts).trim().split(/\s+/).map(pair => pair.split(",").map(Number)).filter(p => p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));
        addPoly(it.id || "poly", pts, a.fill || "#e0e7ff", a.stroke || "#111827", a.sw || 1.1, true);
      } else if (it.type === "star") {
        const cx = num(a.cx), cy = num(a.cy), rOut = num(a.r, 12), rIn = rOut * 0.44, nPts = Math.max(4, Math.round(num(a.points, 5)));
        const pts = [];
        for (let k = 0; k < nPts * 2; k++) {
          const ang = -Math.PI / 2 + (k * Math.PI) / nPts;
          const rr = k % 2 === 0 ? rOut : rIn;
          pts.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr]);
        }
        addPoly(it.id || "star", pts, a.fill || "#fef08a", a.stroke || "#92400e", a.sw || 1.1, true);
      } else if (it.type === "bars") {
        const x = num(a.x), y = num(a.y), bw = num(a.w, 160), bh = num(a.h, 100);
        const vals = String(a.values || "40,70,55,90").split(",").map(Number).filter(Number.isFinite);
        const maxV = Math.max(1e-6, ...vals);
        const cols = String(a.colors || a.fill || "#3b82f6").split(",");
        addLine(`${it.id || "bars"}_ax`, x, y + bh, x + bw, y + bh, "#64748b", 1.0, false);
        addLine(`${it.id || "bars"}_ay`, x, y, x, y + bh, "#64748b", 1.0, false);
        const slot = bw / Math.max(1, vals.length), barW = slot * 0.62;
        vals.forEach((v, k) => {
          const vh = (v / maxV) * (bh - 6);
          addBox(`${it.id || "bar"}_${k}`, x + k * slot + (slot - barW) / 2, y + bh - vh, barW, vh, cols[k % cols.length].trim(), "#334155", 0.5, "rect", "", "#111827", 8, false);
        });
      } else if (it.type === "curve") {
        const x = num(a.x), y = num(a.y), cw = num(a.w, 160), ch = num(a.h, 100);
        const vals = String(a.values || "10,30,25,65,80").split(",").map(Number).filter(Number.isFinite);
        if (vals.length >= 2) {
          const maxV = Math.max(...vals), minV = Math.min(...vals), span = Math.max(1e-6, maxV - minV);
          const pts = vals.map((v, k) => [x + (k / (vals.length - 1)) * cw, y + ch - ((v - minV) / span) * (ch - 8) - 4]);
          addLine(`${it.id || "curve"}_ax`, x, y + ch, x + cw, y + ch, "#64748b", 0.9, false);
          addPoly(`${it.id || "curve"}_ln`, pts, "none", a.stroke || a.color || "#2563eb", a.sw || 1.8, false);
        }
      } else if (it.type === "boxplot") {
        const x = num(a.x), y = num(a.y), bw = num(a.w, 220), bh = num(a.h, 130);
        const rawGroups = String(a.data || "0.62,0.68,0.72,0.78,0.84;0.70,0.75,0.81,0.86,0.92").split(";").map(g => g.split(",").map(Number).filter(Number.isFinite).sort((p, q) => p - q)).filter(g => g.length >= 3);
        if (rawGroups.length) {
          const cols = String(a.colors || "#64748b,#2563eb").split(",");
          const allV = rawGroups.flat(), vMin = Math.min(...allV), vMax = Math.max(...allV);
          const padV = Math.max(1e-4, (vMax - vMin) * 0.14), yLo = vMin - padV, yHi = vMax + padV, span = yHi - yLo;
          const ox = x + 32, oy = y + bh - 22, pw = bw - 42, ph = bh - 32;
          const mapY = (val) => oy - ((val - yLo) / span) * ph;
          const quantile = (arr, q) => {
            const pos = (arr.length - 1) * q, base = Math.floor(pos), rest = pos - base;
            return arr[base + 1] !== undefined ? arr[base] + rest * (arr[base + 1] - arr[base]) : arr[base];
          };
          addLine(`${it.id || "bp"}_ay`, ox, y + 8, ox, oy, "#334155", 1.1, false);
          addLine(`${it.id || "bp"}_ax`, ox, oy, ox + pw, oy, "#334155", 1.1, false);
          const slot = pw / rawGroups.length, boxW = Math.min(36, slot * 0.52);
          rawGroups.forEach((arr, idx) => {
            const cx = ox + slot * (idx + 0.5);
            const q1 = quantile(arr, 0.25), med = quantile(arr, 0.5), q3 = quantile(arr, 0.75);
            const col = cols[idx % cols.length].trim();
            addLine(`${it.id || "bp"}_w_${idx}`, cx, mapY(arr[arr.length - 1]), cx, mapY(arr[0]), col, 1.1, false);
            addBox(`${it.id || "bp"}_box_${idx}`, cx - boxW / 2, mapY(q3), boxW, Math.max(2, mapY(q1) - mapY(q3)), "#eff6ff", col, 1.2, "rect", "", "#111827", 8, false);
            addLine(`${it.id || "bp"}_med_${idx}`, cx - boxW / 2, mapY(med), cx + boxW / 2, mapY(med), col, 2.0, false);
          });
        }
      } else if (it.type === "bubble") {
        addBox(it.id || "bubble", num(a.x), num(a.y), num(a.w, 260), num(a.h, 54), a.fill || "#ffffff", a.stroke || "#0284c7", a.sw || 2.0, "roundRect", a.label || a.text || "", a.label_color || "#111827", a.label_size || a.size || 12, false, a.dash || "");
      } else if (it.type === "timeline") {
        const x = num(a.x), y = num(a.y), tw = num(a.w, 420), barH = num(a.bar_h, 14);
        const rawSegs = String(a.segments || "2022-5|Apply|#fb923c;2024-1|Approve|#fde68a;2024-3|Deposit|#86efac").split(";").map(g => g.trim()).filter(Boolean);
        const segW = tw / Math.max(1, rawSegs.length);
        rawSegs.forEach((seg, idx) => {
          const parts = seg.split("|");
          addBox(`${it.id || "tl"}_${idx}`, x + idx * segW, y, segW, barH, (parts[2] || "#93c5fd").trim(), "none", 0, "rect", "", "#111827", 8, false);
          if (parts[0]) addBox(`${it.id || "tl"}_d_${idx}`, x + idx * segW, y + barH + 4, segW, 14, "none", "none", 0, "rect", parts[0].trim(), "#111827", 9.5, true);
        });
        addLine(`${it.id || "tl"}_ax`, x, y + barH + 22, x + tw + 10, y + barH + 22, a.color || "#111827", 1.4, true);
      } else if (it.type === "op") {
        const rx = num(a.rx, num(a.r, 13)), ry = num(a.ry, num(a.r, 13));
        addBox(it.id || "op", num(a.cx) - rx, num(a.cy) - ry, rx * 2, ry * 2, a.fill || "#ffffff", a.stroke || "#111827", a.sw || 1.4, "ellipse", a.sym || a.label || "+", a.color || "#111827", a.size || 13, true);
      } else if (it.type === "wave") {
        const x = num(a.x), y = num(a.y), ww = num(a.w, 64), wh = num(a.h, 36);
        if (waveFramed(a)) addBox(it.id || "wave", x, y, ww, wh, a.fill || "#f8fafc", a.stroke || "#64748b", num(a.sw, 1.3), num(a.rx, 8) > 2 ? "roundRect" : "rect", "", "#111827", 9, false);
        const wPts = wavePoints(a, x, y, ww, wh);
        if (/^(1|true|yes|on)$/i.test(String(a.area ?? ""))) {
          const g = waveGeom(a, x, y, ww, wh);
          const base = (a.area_base !== undefined && a.area_base !== "") ? num(a.area_base) : g.cy;
          addPoly(`${it.id || "wave"}_area`, wPts.concat([[wPts[wPts.length - 1][0], base], [wPts[0][0], base]]), a.area_fill || a.color || "#16a34a", "none", 0, true);
        }
        addPoly(`${it.id || "wave"}_sin`, wPts, "none", a.color || "#16a34a", num(a.wave_sw, num(a.lw, 2.0)), false);
        if (a.label) addBox(`${it.id || "wave"}_label`, x, y + wh + 2, ww, 14, "none", "none", 0, "rect", a.label, a.label_color || theme.ink, num(a.label_size, 10), false);
      } else if (it.type === "vec_col") {
        const x = num(a.x), y = num(a.y), n = Math.max(2, Math.round(num(a.n, 5))), r = num(a.r, 5.5), gap = num(a.gap, 14);
        const h = (n - 1) * gap + r * 2 + 8, w = r * 2 + 8;
        addBox(it.id || "vcol", x - w / 2, y, w, h, "#f8fafc", a.stroke || "#1e293b", 1.1, "roundRect", "", "#111827", 8, false);
        for (let k = 0; k < n; k++) addBox(`${it.id || "vcol"}_${k}`, x - r, y + 4 + k * gap, r * 2, r * 2, a.fill || "#4ade80", a.stroke || "#1e293b", 0.8, "ellipse", "", "#111827", 7, false);
      } else if (it.type === "radar") {
        const cx = num(a.cx), cy = num(a.cy), r = num(a.r, 56);
        const labels = String(a.labels || "A,B,C,D,E").split(",");
        const vals = String(a.values || "0.8,0.6,0.9,0.7,0.85").split(",").map(Number).filter(Number.isFinite);
        const n = Math.max(3, labels.length);
        const ringPts = [];
        for (let k = 0; k < n; k++) {
          const ang = -Math.PI / 2 + (k * 2 * Math.PI) / n;
          ringPts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
          addLine(`${it.id || "radar"}_sp_${k}`, cx, cy, ringPts[k][0], ringPts[k][1], "#cbd5e1", 0.7, false);
        }
        addPoly(`${it.id || "radar"}_grid`, ringPts, "none", "#94a3b8", 0.9, true);
        if (vals.length) {
          const dataPts = [];
          for (let k = 0; k < n; k++) {
            const ang = -Math.PI / 2 + (k * 2 * Math.PI) / n;
            const rr = r * Math.max(0, Math.min(1, vals[k % vals.length] || 0));
            dataPts.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr]);
          }
          addPoly(`${it.id || "radar"}_data`, dataPts, a.fill || "#dbeafe", a.stroke || "#2563eb", 1.5, true);
        }
      }
      mark(it,first,null,before);
    };
    // Only join consecutive siblings. Regrouping across unrelated shapes would change z-order.
    function drawLayer(layer) {
      const entries=doc.items.filter(it=>(['front','back'].includes(it.attrs.layer)?it.attrs.layer:'mid')===layer);
      const stack=[];
      const close=()=>{
        const {start,name,row}=stack.pop();
        if(shapes.length===start)return;
        const id=spId;
        groupShapes(start,name);
        trace[row].shapeIds.push(id);
        for(let i=row;i<trace.length;i++) (trace[i].groups??=[]).unshift({name,id});
      };
      for(const item of entries){
        const names=String(item.attrs.pptx_group||'').split('/').filter(Boolean);
        if(names.length>12)throw Error(`L${item.line}: group nesting exceeds 12`);
        let i=0;
        while(i<stack.length && stack[i].name===names[i])i++;
        while(stack.length>i)close();
        for(;i<names.length;i++)stack.push({start:shapes.length,name:names[i],row:trace.length});
        drawItem(item);
      }
      while(stack.length)close();
    }
    for(const layer of ['back','mid'])drawLayer(layer);
    doc.edges.forEach((e,idx)=>{
      const item={...e,type:'edge',id:`edge_${e.from}_${e.to}_${idx}`};
      fragments.set(item,fragments.get(e));
      drawItem(item);
    });
    drawLayer('front');
    const cxEmu = emu(w), cyEmu = emu(h);
    const hdr = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`;
    const nsA = `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`;
    const slideXml = hdr + `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a14="http://schemas.microsoft.com/office/drawing/2010/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${shapes.join("")}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
    // A valid OOXML presentation must reference a slide master, a layout and a theme;
    // without them PowerPoint/WPS rejects the package ("文档打开失败" / error 13010).
    const themeXml = hdr + `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Semagram"><a:themeElements><a:clrScheme name="Semagram"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F497D"/></a:dk2><a:lt2><a:srgbClr val="EEECE1"/></a:lt2><a:accent1><a:srgbClr val="4F81BD"/></a:accent1><a:accent2><a:srgbClr val="C0504D"/></a:accent2><a:accent3><a:srgbClr val="9BBB59"/></a:accent3><a:accent4><a:srgbClr val="8064A2"/></a:accent4><a:accent5><a:srgbClr val="4BACC6"/></a:accent5><a:accent6><a:srgbClr val="F79646"/></a:accent6><a:hlink><a:srgbClr val="0000FF"/></a:hlink><a:folHlink><a:srgbClr val="800080"/></a:folHlink></a:clrScheme><a:fontScheme name="Semagram"><a:majorFont><a:latin typeface="${latinFont}"/><a:ea typeface="${eaFont}"/><a:cs typeface="${latinFont}"/><a:font script="Hans" typeface="${eaFont}"/></a:majorFont><a:minorFont><a:latin typeface="${latinFont}"/><a:ea typeface="${eaFont}"/><a:cs typeface="${latinFont}"/><a:font script="Hans" typeface="${eaFont}"/></a:minorFont></a:fontScheme><a:fmtScheme name="Semagram"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln><a:ln w="28575"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;
    const masterXml = hdr + `<p:sldMaster ${nsA}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr algn="l"><a:defRPr sz="4400"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="${latinFont}"/><a:ea typeface="${eaFont}"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr algn="l"><a:defRPr sz="1800"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="${latinFont}"/><a:ea typeface="${eaFont}"/></a:defRPr></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr algn="l"><a:defRPr sz="1800"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="${latinFont}"/><a:ea typeface="${eaFont}"/></a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>`;
    const layoutXml = hdr + `<p:sldLayout ${nsA} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
    const presPropsXml = hdr + `<p:presentationPr ${nsA}/>`;
    const viewPropsXml = hdr + `<p:viewPr ${nsA} lastView="sldThumbnailView"><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:slideViewPr><p:cSldViewPr snapToGrid="0" snapToObjects="1"><p:cViewPr varScale="1"><p:scale><a:sx n="100" d="100"/><a:sy n="100" d="100"/></p:scale><p:origin x="0" y="0"/></p:cViewPr><p:guideLst/></p:cSldViewPr></p:slideViewPr><p:notesTextViewPr><p:cViewPr><p:scale><a:sx n="100" d="100"/><a:sy n="100" d="100"/></p:scale><p:origin x="0" y="0"/></p:cViewPr></p:notesTextViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>`;
    const tableStylesXml = hdr + `<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`;
    const files = [
      { name: "[Content_Types].xml", data: hdr + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Default Extension="webp" ContentType="image/webp"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/><Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/></Types>` },
      { name: "_rels/.rels", data: hdr + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>` },
      { name: "ppt/presentation.xml", data: hdr + `<p:presentation ${nsA}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst><p:sldSz cx="${cxEmu}" cy="${cyEmu}"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:defPPr><a:defRPr lang="en-US"/></a:defPPr><a:lvl1pPr marL="0" algn="l" defTabSz="457200" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1800" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="${latinFont}"/><a:ea typeface="${eaFont}"/><a:cs typeface="${latinFont}"/></a:defRPr></a:lvl1pPr></p:defaultTextStyle></p:presentation>` },
      { name: "ppt/_rels/presentation.xml.rels", data: hdr + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/><Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/><Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles" Target="tableStyles.xml"/></Relationships>` },
      { name: "ppt/slides/slide1.xml", data: slideXml },
      { name: "ppt/slides/_rels/slide1.xml.rels", data: hdr + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>${mediaRels.map(r => `<Relationship Id="${r.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${r.target}"/>`).join("")}</Relationships>` },
      { name: "ppt/slideMasters/slideMaster1.xml", data: masterXml },
      { name: "ppt/slideMasters/_rels/slideMaster1.xml.rels", data: hdr + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>` },
      { name: "ppt/slideLayouts/slideLayout1.xml", data: layoutXml },
      { name: "ppt/slideLayouts/_rels/slideLayout1.xml.rels", data: hdr + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>` },
      { name: "ppt/theme/theme1.xml", data: themeXml },
      { name: "ppt/presProps.xml", data: presPropsXml },
      { name: "ppt/viewProps.xml", data: viewPropsXml },
      { name: "ppt/tableStyles.xml", data: tableStylesXml },
      ...mediaParts
    ];
    return { bytes: makeZip(files), trace, issues, shapeCount: spId-2, fonts: { latin: latinFont, eastAsia: eaFont } };
  }
  function makeZip(files) {
    const enc = new TextEncoder(), locals = [], centrals = [];
    let offset = 0;
    const u16 = (v) => [v & 255, (v >>> 8) & 255];
    const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const f of files) {
      const name = enc.encode(f.name);
      const data = typeof f.data === "string" ? enc.encode(f.data) : f.data;
      const crc = crc32(data), len = data.length;
      const lh = new Uint8Array([0x50,0x4b,0x03,0x04,20,0,0,0,0,0,0,0,0,0,...u32(crc),...u32(len),...u32(len),...u16(name.length),0,0]);
      locals.push(lh, name, data);
      const ch = new Uint8Array([0x50,0x4b,0x01,0x02,20,0,20,0,0,0,0,0,0,0,0,0,...u32(crc),...u32(len),...u32(len),...u16(name.length),0,0,0,0,0,0,0,0,0,0,0,0,...u32(offset)]);
      centrals.push(ch, name);
      offset += lh.length + name.length + len;
    }
    const cdSize = centrals.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array([0x50,0x4b,0x05,0x06,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cdSize),...u32(offset),0,0]);
    return new Blob([...locals, ...centrals, eocd], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  }
  document.getElementById("btnPptx").addEventListener("click", () => {
    if (!lastRes) return;
    try {
      const out = buildNativePptx(dslEl.value, { theme: themeEl.value });
      if (out.issues.length) throw Error(out.issues.map(i=>`L${i.line} ${i.type} ${i.reason}`).join(', '));
      dl(URL.createObjectURL(out.bytes), "semagram_editable.pptx");
      showToast(`已导出原生矢量 PPTX（${out.shapeCount} 个可编辑对象）`);
    } catch (err) {
      showToast("PPTX 导出失败：" + err.message);
    }
  });

  document.getElementById("btnPng").addEventListener("click", () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = lastRes.canvas.w * 2; c.height = lastRes.canvas.h * 2;
      const ctx = c.getContext("2d"); ctx.scale(2, 2); ctx.drawImage(img, 0, 0); dl(c.toDataURL("image/png"), "semagram_figure@2x.png"); showToast("已导出 2× PNG 高清图");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(lastRes.svg);
  });

  // Direct Canvas Node Dragging (writes x/y or cx/cy straight back into DSL!) + Pan/Zoom
  let panDrag = false, nodeDrag = null, sx = 0, sy = 0;
  wrapEl.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.max(0.25, Math.min(3.5, zoom * (e.deltaY < 0 ? 1.1 : 0.91))); applyTransform(); }, { passive: false });
  wrapEl.addEventListener("pointerdown", (e) => {
    const g = e.target.closest("[data-id]");
    if (g && lastRes) {
      const id = g.getAttribute("data-id"), item = lastRes.doc.byId.get(id);
      if (item?.attrs.locked==='1') return;
      if (item && item.type !== "banner" && item.type !== "zone") {
        const a=item.attrs,coords=a.cx!==undefined?[a.cx,a.cy]:[a.x,a.y];
        if(coords.some(v=>!Number.isFinite(Number(v))) || a.avoid==='1')return;
        const svgEl = vpEl.querySelector("svg"), rect = svgEl.getBoundingClientRect();
        nodeDrag = { id, item, scaleX: lastRes.canvas.w / rect.width, scaleY: lastRes.canvas.h / rect.height, ox: e.clientX, oy: e.clientY, startX: num(item.attrs.x !== undefined ? item.attrs.x : item.attrs.cx), startY: num(item.attrs.y !== undefined ? item.attrs.y : item.attrs.cy), isCenter: item.attrs.cx !== undefined };
        return;
      }
    }
    panDrag = true; sx = e.clientX - panX; sy = e.clientY - panY; wrapEl.classList.add("dragging");
  });
  window.addEventListener("pointermove", (e) => {
    if (nodeDrag) {
      const nx = Math.round(nodeDrag.startX + (e.clientX - nodeDrag.ox) * nodeDrag.scaleX);
      const ny = Math.round(nodeDrag.startY + (e.clientY - nodeDrag.oy) * nodeDrag.scaleY);
      const kx = nodeDrag.isCenter ? "cx" : "x", ky = nodeDrag.isCenter ? "cy" : "y";
      const lines = dslEl.value.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (new RegExp(`\\bid=${nodeDrag.id}\\b`).test(lines[i])) {
          lines[i] = lines[i].replace(new RegExp(`\\b${kx}=\\S+`), `${kx}=${nx}`).replace(new RegExp(`\\b${ky}=\\S+`), `${ky}=${ny}`);
          break;
        }
      }
      dslEl.value = lines.join("\n"); render(false); return;
    }
    if (!panDrag) return;
    panX = e.clientX - sx; panY = e.clientY - sy; applyTransform();
  });
  window.addEventListener("pointerup", () => { if (nodeDrag) { pushHist(dslEl.value); nodeDrag = null; } panDrag = false; wrapEl.classList.remove("dragging"); });

  // Headless Plugin API
  function parseCSVRows(text) {
    return text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith("#"))
      .map(l => l.split(/[,\t]+/).map(v => v.trim()))
      .filter(cols => cols.length >= 2 && Number.isFinite(Number(cols[0])) && Number.isFinite(Number(cols[1])))
      .map(cols => [Number(cols[0]), Number(cols[1]), cols.length >= 3 ? Number(cols[2]) || 0 : 0]);
  }
  const btnDataEl = document.getElementById("btnData");
  const dataFileEl = document.getElementById("dataFile");
  if (btnDataEl && dataFileEl) {
    btnDataEl.addEventListener("click", () => dataFileEl.click());
    dataFileEl.addEventListener("change", (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const key = f.name.replace(/\.(csv|json)$/i, "").replace(/[^a-zA-Z0-9_]/g, "_") || "dataset";
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const raw = String(reader.result || "");
          const rows = f.name.toLowerCase().endsWith(".json") ? JSON.parse(raw) : parseCSVRows(raw);
          if (Array.isArray(rows) && rows.length) {
            _datasets[key] = rows;
            const z = document.getElementById("zoomLabel");
            showToast(`已导入数据 ${key}（${rows.length} 点）`);
            render(true);
          }
        } catch (err) {
          const z = document.getElementById("zoomLabel");
          if (z) z.textContent = `数据解析失败: ${err.message}`;
        }
      };
      reader.readAsText(f);
      dataFileEl.value = "";
    });
  }

  // Registry is bundled by build.mjs and shared by browser and CLI.
  const bundledRegistry = /* __SEMAGRAM_REGISTRY__ */ {};
  for (const [name, spec] of Object.entries(bundledRegistry.installed || {})) {
    _customPrimitives[name] = (attrs) => {
      const x = num(attrs.x), y = num(attrs.y), w = num(attrs.w, spec.default?.w || 60), h = num(attrs.h, spec.default?.h || 40);
      const dw = spec.default?.w || 60, dh = spec.default?.h || 40;
      const color = esc(attrs.color || spec.default?.color || "#2563eb");
      const svg = String(spec.svg_template || "")
        .replace(/\{x\+([\d.]+)\}/g, (_, d) => String(Number(d)))
        .replace(/\{y\+([\d.]+)\}/g, (_, d) => String(Number(d)))
        .replace(/\{x\}/g, "0").replace(/\{y\}/g, "0")
        .replace(/\{w\}/g, String(dw)).replace(/\{h\}/g, String(dh)).replace(/\{color\}/g, color);
      return `<g transform="translate(${x} ${y}) scale(${w/dw} ${h/dh})">${svg}</g>`;
    };
  }
  window.Semagram = {
    version: "__SEMAGRAM_VERSION__",
    exportNativePptx: typeof buildNativePptx === "function" ? buildNativePptx : null,
    mathToOmml: latexToOmml,
    parse: parseDSL,
    compile,
    lint: (code, themeName) => { const d = parseDSL(code); solveConstraints(d); return [...d.errors, ...runLint(d, THEMES[themeName] || THEMES.original)]; },
    registerPrimitive: (name, fn) => { _customPrimitives[name] = fn; },
    registerTheme: (name, palette) => { THEMES[name] = { ...THEMES.original, ...palette }; },
    registerTokens: (tokens) => { Object.assign(STYLE_TOKENS, tokens || {}); },
    tokens: STYLE_TOKENS,
    profiles: STYLE_PROFILES,
    registerData: (name, rows) => { _datasets[name] = rows; },
    datasets: _datasets,
    detailLevels: ['low', 'medium', 'high', 'ultra'],
    rsi: { primitives: _customPrimitives, register: (name, fn) => { _customPrimitives[name] = fn; } },
    presets: PRESETS,
    themes: THEMES
  };

  dslEl.value = PRESETS.mer_tkgr;
  render(true);
  fitView();
})();
